// Small in-memory limiter. One process only — good enough for a single
// Render instance. Swap for Redis if the API is ever scaled horizontally.

const WINDOW_MS = 15 * 60 * 1000;
const MAX_BUCKETS = 5000;
const buckets = new Map();

function prune(now) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit({ name, max, windowMs = WINDOW_MS, message }) {
  return function limit(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const key = `${name}:${ip}`;
    const now = Date.now();

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
      if (buckets.size > MAX_BUCKETS) prune(now);
    }

    bucket.count += 1;
    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.set("Retry-After", String(retryAfter));
      res.status(429).json({ error: message ?? "Too many attempts. Try again later." });
      return;
    }

    next();
  };
}

export function resetRateLimits() {
  buckets.clear();
}