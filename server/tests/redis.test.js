const {
  buildReportCacheKey,
  getCachedReport,
  setCachedReport,
  invalidateUserReports,
} = require('../src/services/reportCache.service');
const { createRateLimiter } = require('../src/middleware/rateLimit');

function createMockRedis() {
  const store = new Map();
  const ttls = new Map();

  return {
    store,
    ttls,
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value, opts) {
      store.set(key, value);
      if (opts?.ex) ttls.set(key, opts.ex);
      return 'OK';
    },
    async scan(cursor, { match }) {
      const prefix = match.replace('*', '');
      const keys = Array.from(store.keys()).filter((k) => k.startsWith(prefix));
      return ['0', keys];
    },
    async del(...keys) {
      let count = 0;
      for (const k of keys) {
        if (store.delete(k)) count += 1;
        ttls.delete(k);
      }
      return count;
    },
    async incr(key) {
      const next = (store.get(key) || 0) + 1;
      store.set(key, next);
      return next;
    },
    async expire(key, seconds) {
      ttls.set(key, seconds);
      return 1;
    },
    async ttl(key) {
      return ttls.get(key) ?? -1;
    },
  };
}

describe('Redis Report Cache & Auth Rate Limiter', () => {
  it('caches reports and invalidates only the target user keys', async () => {
    const mockRedis = createMockRedis();

    const user1DailyKey = buildReportCacheKey(1, 'daily', '2026-12-06', true);
    const user1MonthlyKey = buildReportCacheKey(1, 'monthly', '2026-12-06', false);
    const user2DailyKey = buildReportCacheKey(2, 'daily', '2026-12-06', true);

    expect(await getCachedReport(user1DailyKey, mockRedis)).toBeNull();

    await setCachedReport(user1DailyKey, { count: 2 }, 300, mockRedis);
    await setCachedReport(user1MonthlyKey, { count: 10 }, 300, mockRedis);
    await setCachedReport(user2DailyKey, { count: 5 }, 300, mockRedis);

    expect(await getCachedReport(user1DailyKey, mockRedis)).toEqual({ count: 2 });
    expect(mockRedis.ttls.get(user1DailyKey)).toBe(300);

    await invalidateUserReports(1, mockRedis);

    expect(await getCachedReport(user1DailyKey, mockRedis)).toBeNull();
    expect(await getCachedReport(user1MonthlyKey, mockRedis)).toBeNull();
    expect(await getCachedReport(user2DailyKey, mockRedis)).toEqual({ count: 5 });
  });

  it('fails open on cache errors without throwing', async () => {
    const brokenRedis = {
      async get() {
        throw new Error('network down');
      },
      async set() {
        throw new Error('network down');
      },
      async scan() {
        throw new Error('network down');
      },
    };

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await getCachedReport('report:1:daily:2026-12-06:full', brokenRedis)).toBeNull();
    await expect(
      setCachedReport('report:1:daily:2026-12-06:full', { count: 1 }, 300, brokenRedis)
    ).resolves.toBeUndefined();
    await expect(invalidateUserReports(1, brokenRedis)).resolves.toBeUndefined();
    warnSpy.mockRestore();
  });

  it('rate limits requests per IP after maxRequests and sets headers', async () => {
    const mockRedis = createMockRedis();
    const limiter = createRateLimiter({
      prefix: 'auth:login',
      windowSeconds: 900,
      maxRequests: 2,
      message: 'Too many login attempts.',
      getClient: () => mockRedis,
    });

    const makeRes = () => {
      const headers = {};
      return {
        headers,
        set(k, v) {
          headers[k] = v;
        },
      };
    };

    const next1 = jest.fn();
    const res1 = makeRes();
    await limiter({ ip: '1.2.3.4' }, res1, next1);
    expect(next1).toHaveBeenCalledWith();
    expect(res1.headers['X-RateLimit-Limit']).toBe('2');
    expect(res1.headers['X-RateLimit-Remaining']).toBe('1');

    const next2 = jest.fn();
    const res2 = makeRes();
    await limiter({ ip: '1.2.3.4' }, res2, next2);
    expect(next2).toHaveBeenCalledWith();
    expect(res2.headers['X-RateLimit-Remaining']).toBe('0');

    const next3 = jest.fn();
    const res3 = makeRes();
    await limiter({ ip: '1.2.3.4' }, res3, next3);
    const err = next3.mock.calls[0][0];
    expect(err.statusCode).toBe(429);
    expect(err.message).toBe('Too many login attempts.');
    expect(res3.headers['Retry-After']).toBe('900');

    // Different IP is unaffected
    const nextOtherIp = jest.fn();
    await limiter({ ip: '9.9.9.9' }, makeRes(), nextOtherIp);
    expect(nextOtherIp).toHaveBeenCalledWith();
  });
});

