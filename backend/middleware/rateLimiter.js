const { redisClient } = require('../config/redis');

/**
 * Fixed-window rate limiter backed by Redis.
 *
 * Why Redis and not an in-memory Map?
 *  - In-memory counters reset when the server restarts and don't work
 *    at all once you run more than one Node instance (no shared state).
 *  - Redis gives every instance of the API a single shared counter,
 *    and its INCR/EXPIRE are atomic, so concurrent requests can't race.
 *
 * Why "fixed window" and not "sliding window"?
 *  - Fixed window (what we do below) is O(1) per request: one INCR, one
 *    EXPIRE. Good enough for a portfolio project and most real APIs.
 *  - Sliding window (log of timestamps, or sliding counter approximation)
 *    is more accurate at window boundaries but costs more memory/CPU.
 *    Worth mentioning in an interview as the trade-off you'd revisit
 *    if bursty traffic at window edges became a real problem.
 */
const rateLimiter = (options = {}) => {
  const windowSeconds = options.windowSeconds || Number(process.env.RATE_LIMIT_WINDOW_SECONDS) || 60;
  const maxRequests = options.maxRequests || Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 20;

  return async (req, res, next) => {
    if (!redisClient.isReady) return next();

    try {
      // Key by IP + route so /api/shorten and redirects have independent budgets.
      const identifier = req.ip || req.connection.remoteAddress;
      const key = `ratelimit:${req.baseUrl}${req.path}:${identifier}`;

      const currentCount = await redisClient.incr(key);

      if (currentCount === 1) {
        // First request in this window — start the countdown.
        await redisClient.expire(key, windowSeconds);
      }

      if (currentCount > maxRequests) {
        const ttl = await redisClient.ttl(key);
        res.set('Retry-After', String(ttl));
        return res.status(429).json({
          error: 'Too many requests. Please slow down.',
          retryAfterSeconds: ttl,
        });
      }

      res.set('X-RateLimit-Limit', String(maxRequests));
      res.set('X-RateLimit-Remaining', String(Math.max(0, maxRequests - currentCount)));
      next();
    } catch (err) {
      // If Redis is down, fail OPEN (let the request through) rather than
      // taking the whole API down because of a caching layer outage.
      console.error('[RateLimiter] Redis error, allowing request through:', err.message);
      next();
    }
  };
};

module.exports = rateLimiter;
