import { SESSION_TTL_DAYS } from "./config.js";
import { sessions, users } from "./db.js";
import { HttpError } from "./http.js";
import { newSessionToken } from "./security.js";

export async function createSession(userId) {
  const token = newSessionToken();
  const now = new Date();
  await sessions().insertOne({
    token,
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  return token;
}

export async function destroySession(token) {
  if (token) await sessions().deleteOne({ token });
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.get("authorization") ?? "";
    const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
    if (!token) throw new HttpError(401, "Sign in to continue.");

    const session = await sessions().findOne({ token });
    if (!session) throw new HttpError(401, "Your session expired. Sign in again.");

    const user = await users().findOne({ _id: session.userId });
    if (!user) throw new HttpError(401, "Your session expired. Sign in again.");

    req.authToken = token;
    req.userDoc = user;
    next();
  } catch (error) {
    next(error);
  }
}
