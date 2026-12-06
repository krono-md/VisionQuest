import { SESSION_TTL_DAYS } from "./config.js";
import { sessions, users } from "./db.js";
import { HttpError } from "./http.js";
import { newSessionToken } from "./security.js";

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

export async function createSession(req, res, userId) {
  const token = newSessionToken();
  const csrf = newSessionToken();
  const now = new Date();
  await sessions().insertOne({
    token,
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000),
  });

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
    req.userDoc = user;
    next();
  } catch (error) {
    next(error);
  }
}