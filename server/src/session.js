import { SESSION_TTL_DAYS } from "./config.js";
import { sessions, users } from "./db.js";
import { HttpError } from "./http.js";
import { newSessionToken } from "./security.js";
import { MAX_SESSIONS, SESSION_TOUCH_MS, clientIp, sessionMeta } from "./session-meta.js";

export const SESSION_COOKIE = "vq_session";
export const CSRF_COOKIE = "vq_csrf";
const CSRF_HEADER = "x-vq-csrf";
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function cookieOptions(req) {
  return {
    httpOnly: true,
    secure: req.secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
}

function readCookie(req, name) {
  const header = req.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export async function createSession(req, res, userId, extra = {}) {
  const token = newSessionToken();
  const csrf = newSessionToken();
  const now = new Date();
  await sessions().insertOne({
    token,
    userId,
    ...sessionMeta(req),
    ...extra,
    createdAt: now.toISOString(),
    lastSeenAt: now,
    expiresAt: new Date(now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000),
  });

  const stale = await sessions()
    .find({ userId, token: { $ne: token } })
    .sort({ lastSeenAt: -1, createdAt: -1 })
    .toArray();
  const drop = stale.slice(MAX_SESSIONS - 1).map((session) => session.token);
  if (drop.length) await sessions().deleteMany({ userId, token: { $in: drop } });

  res.cookie(SESSION_COOKIE, token, cookieOptions(req));
  res.cookie(CSRF_COOKIE, csrf, { ...cookieOptions(req), httpOnly: false });
  return csrf;
}

export function clearSession(req, res) {
  const { maxAge, ...rest } = cookieOptions(req);
  res.clearCookie(SESSION_COOKIE, rest);
  res.clearCookie(CSRF_COOKIE, { ...rest, httpOnly: false });
}

export async function destroySession(token) {
  if (token) await sessions().deleteOne({ token });
}

export async function destroyOtherSessions(userId, token) {
  await sessions().deleteMany({ userId, token: { $ne: token } });
}

export async function requireAuth(req, res, next) {
  try {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token) {
      if (readCookie(req, CSRF_COOKIE)) clearSession(req, res);
      throw new HttpError(401, "Sign in to continue.");
    }

    if (UNSAFE_METHODS.has(req.method) && !req.path.startsWith("/auth/login")) {
      const sent = req.get(CSRF_HEADER) ?? "";
      const expected = readCookie(req, CSRF_COOKIE) ?? "";
      if (!sent || !expected || sent !== expected) {
        throw new HttpError(403, "That request was blocked. Reload and try again.");
      }
    }

    const session = await sessions().findOne({ token });
    if (!session) throw new HttpError(401, "Your session expired. Sign in again.");

    if (session.expiresAt && session.expiresAt.getTime() <= Date.now()) {
      await sessions().deleteOne({ token });
      throw new HttpError(401, "Your session expired. Sign in again.");
    }

    const user = await users().findOne({ _id: session.userId });
    if (!user) throw new HttpError(401, "Your session expired. Sign in again.");

    req.authToken = token;
    req.sessionDoc = session;
    req.userDoc = user;

    const seen = session.lastSeenAt instanceof Date ? session.lastSeenAt.getTime() : 0;
    if (Date.now() - seen > SESSION_TOUCH_MS) {
      sessions()
        .updateOne({ token }, { $set: { lastSeenAt: new Date(), lastIp: clientIp(req) } })
        .catch(() => {});
    }

    next();
  } catch (error) {
    next(error);
  }
}