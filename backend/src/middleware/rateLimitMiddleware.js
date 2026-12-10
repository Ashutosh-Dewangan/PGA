/**
 * Lightweight per-user in-memory rate limiter middleware.
 * Intended to run after requireAuth so limits are keyed by authenticated user ID.
 */
export function createRateLimiter({
  windowMs = 60 * 1000,
  maxRequests = 20,
  message = 'Too many AI Companion requests. Please wait a moment before trying again.',
} = {}) {
  const buckets = new Map();

  // Periodically prune expired buckets so memory remains bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  }, windowMs);

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    const key = req.user?.id ? `user:${req.user.id}` : `ip:${req.ip || 'unknown'}`;
    const now = Date.now();
    let entry = buckets.get(key);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, maxRequests - entry.count);
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > maxRequests) {
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: message,
        retryAfterSeconds: retryAfterSec,
      });
    }

    return next();
  };
}
