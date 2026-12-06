import { db } from "./db.js";

const WINDOW_MS = 15 * 60 * 1000;
const COLLECTION = "rate_limits";

function limits() {
 return db().collection(COLLECTION);
}

export async function ensureRateLimitIndexes() {
 await limits().createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 });
}

async function consume(key, windowMs) {
 const now = new Date();
 const resetAt = new Date(now.getTime() + windowMs);
 const expired = {
 $or: [{ $eq: [{ $type: "$resetAt" }, "missing"] }, { $lte: ["$resetAt", now] }],
 };

 return await limits().findOneAndUpdate(
 { _id: key },
 [
 {
 $set: {
 count: { $cond: [expired, 1, { $add: [{ $ifNull: ["$count", 0] }, 1] }] },
 resetAt: { $cond: [expired, resetAt, { $ifNull: ["$resetAt", resetAt] }] },
 },
 },
 ],
 { upsert: true, returnDocument: "after" }
 );
}

export function rateLimit({ name, max, windowMs = WINDOW_MS, message }) {
 return async function limit(req, res, next) {
 const ip = req.ip || req.socket?.remoteAddress || "unknown";
 const key = `${name}:${ip}`;

 let bucket;
 try {
 bucket = await consume(key, windowMs);
 } catch (error) {
 console.error("Rate limit check failed:", error.message);
 next();
 return;
 }

 if (!bucket) {
 next();
 return;
 }

 if (bucket.count > max) {
 const retryAfter = Math.max(1, Math.ceil((bucket.resetAt.getTime() - Date.now()) / 1000));
 res.set("Retry-After", String(retryAfter));
 res.status(429).json({ error: message ?? "Too many attempts. Try again later." });
 return;
 }

 next();
 };
}

export async function resetRateLimits() {
 await limits().deleteMany({});
}