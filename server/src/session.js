import { SESSION_TTL_DAYS } from "./config.js";
import { sessions, users } from "./db.js";
import { HttpError } from "./http.js";
import { newSessionToken } from "./security.js";

// The session lives in an httpOnly cookie so page scripts (and anything that
// manages to run in the page) cannot read it. A second, readable cookie
// carries a random CSRF token that every unsafe request must echo back in a
// header: another site can make the browser send the cookie, but it cannot
// read the token, so it cannot forge the header.
export const SESSION_COOKIE = "vq_session";
export const CSRF_COOKIE = "vq_csrf";
const CSRF_HEADER = "x-vq-csrf";
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function cookieOptions(req) {
  return {
    httpOnly: true,
    // Browsers refuse Secure cookies over plain http, so it is only set when
    // the request itself arrived over https (or through a proxy that says so).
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
  // Readable by design: the client copies it into a request header.
  res.cookie(CSRF_COOKIE, csrf, { ...cookieOptions(req), httpOnly: false });
  return csrf;
}

export function clearSession(req, res) {
  // Clearing ignores maxAge (and warns about it), so it is dropped here.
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
      // A browser left over from the older token build still holds the CSRF
      // cookie. Clearing it sends the client back to the sign-in screen
      // instead of a dashboard that cannot load.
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

    // Mongo sweeps expired sessions only about once a minute, so the deadline
    // is checked here instead of trusting the TTL index alone.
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