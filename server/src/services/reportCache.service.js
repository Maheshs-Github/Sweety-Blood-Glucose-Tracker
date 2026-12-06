const redis = require('../config/redis');

const REPORT_TTL_SECONDS = 300;

function buildReportCacheKey(userId, type, dateString, includeReadings = false) {
  const mode = includeReadings ? 'full' : 'summary';
  return `report:${userId}:${type}:${dateString}:${mode}`;
}

async function getCachedReportWithStatus(key, client = redis) {
  if (!client) return { value: null, status: 'BYPASS' };

  try {
    const cached = await client.get(key);
    return cached == null
      ? { value: null, status: 'MISS' }
      : { value: cached, status: 'HIT' };
  } catch (err) {
    console.warn('Redis cache read error:', err.message);
    return { value: null, status: 'MISS' };
  }
}

async function getCachedReport(key, client = redis) {
  const result = await getCachedReportWithStatus(key, client);
  return result.value;
}

async function setCachedReport(
  key,
  data,
  ttlSeconds = REPORT_TTL_SECONDS,
  client = redis
) {
  if (!client) return;

  try {
    await client.set(key, data, { ex: ttlSeconds });
  } catch (err) {
    console.warn('Redis cache write error:', err.message);
  }
}

async function invalidateUserReports(userId, client = redis) {
  if (!client) return;

  const pattern = `report:${userId}:*`;
  try {
    let cursor = 0;
    do {
      const [nextCursor, keys] = await client.scan(cursor, {
        match: pattern,
        count: 100,
      });
      if (Array.isArray(keys) && keys.length > 0) {
        await client.del(...keys);
      }
      cursor = nextCursor;
    } while (String(cursor) !== '0');
  } catch (err) {
    console.warn('Redis cache invalidation error:', err.message);
  }
}

module.exports = {
  REPORT_TTL_SECONDS,
  buildReportCacheKey,
  getCachedReport,
  getCachedReportWithStatus,
  setCachedReport,
  invalidateUserReports,
};

