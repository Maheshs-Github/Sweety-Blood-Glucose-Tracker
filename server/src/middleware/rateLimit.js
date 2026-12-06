const redis = require('../config/redis');
const AppError = require('../utils/AppError');

/**
 * Redis-backed fixed-window rate limiter per client IP.
 * Fails open when Redis is unconfigured or unreachable.
 */
function createRateLimiter({
  prefix,
  windowSeconds,
  maxRequests,
  message = 'Too many attempts. Please try again later.',
  getClient = () => redis,
}) {
  return async function rateLimitMiddleware(req, res, next) {
    const client = getClient();
    if (!client) {
      return next();
    }

    const identifier = req.ip || 'unknown';
    const key = `rl:${prefix}:${identifier}`;

    try {
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, windowSeconds);
      }

      res.set('X-RateLimit-Limit', String(maxRequests));
      res.set('X-RateLimit-Remaining', String(Math.max(0, maxRequests - count)));

      if (count > maxRequests) {
        const retryAfter = await client.ttl(key);
        if (retryAfter > 0) {
          res.set('Retry-After', String(retryAfter));
        }
        return next(new AppError(message, 429));
      }
    } catch (err) {
      console.warn('Redis rate-limit error:', err.message);
    }

    return next();
  };
}

module.exports = {
  createRateLimiter,
};

