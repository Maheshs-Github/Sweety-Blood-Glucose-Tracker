const prisma = require('../config/prisma');
const {
  toUtcDate,
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../utils/dates');
const { formatReading } = require('./readings.service');
const {
  buildReportCacheKey,
  getCachedReportWithStatus,
  setCachedReport,
} = require('./reportCache.service');

async function summarizeRange(userId, range) {
  const agg = await prisma.reading.aggregate({
    where: {
      userId,
      date: {
        gte: toUtcDate(range.from),
        lte: toUtcDate(range.to),
      },
    },
    _count: { _all: true },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
  });

  const count = agg._count._all;
  if (count === 0) {
    return {
      range,
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  return {
    range,
    count,
    highest: agg._max.value,
    lowest: agg._min.value,
    average: Math.round(agg._avg.value * 10) / 10,
  };
}

async function getDailyReport(userId, dateString, onCacheStatus) {
  const cacheKey = buildReportCacheKey(userId, 'daily', dateString, true);
  const cached = await getCachedReportWithStatus(cacheKey);
  onCacheStatus?.(cached.status);
  if (cached.value) {
    return cached.value;
  }

  const range = getDailyRange(dateString);

  const [summary, readings] = await Promise.all([
    summarizeRange(userId, range),
    prisma.reading.findMany({
      where: {
        userId,
        date: toUtcDate(dateString),
      },
      orderBy: [{ slot: 'asc' }],
    }),
  ]);

  const result = {
    ...summary,
    readings: readings.map(formatReading),
  };

  await setCachedReport(cacheKey, result);
  return result;
}

async function getMonthToDateReport(userId, dateString, includeReadings = false, onCacheStatus) {
  const cacheKey = buildReportCacheKey(
    userId,
    'month-to-date',
    dateString,
    includeReadings
  );
  const cached = await getCachedReportWithStatus(cacheKey);
  onCacheStatus?.(cached.status);
  if (cached.value) {
    return cached.value;
  }

  const range = getMonthToDateRange(dateString);
  const result = await buildRangeReport(userId, range, includeReadings);
  await setCachedReport(cacheKey, result);
  return result;
}

async function getMonthlyReport(userId, dateString, includeReadings = false, onCacheStatus) {
  const cacheKey = buildReportCacheKey(
    userId,
    'monthly',
    dateString,
    includeReadings
  );
  const cached = await getCachedReportWithStatus(cacheKey);
  onCacheStatus?.(cached.status);
  if (cached.value) {
    return cached.value;
  }

  const range = getPreviousMonthRange(dateString);
  const result = await buildRangeReport(userId, range, includeReadings);
  await setCachedReport(cacheKey, result);
  return result;
}

async function buildRangeReport(userId, range, includeReadings) {
  if (!includeReadings) {
    return summarizeRange(userId, range);
  }

  const [summary, readings] = await Promise.all([
    summarizeRange(userId, range),
    prisma.reading.findMany({
      where: {
        userId,
        date: {
          gte: toUtcDate(range.from),
          lte: toUtcDate(range.to),
        },
      },
      orderBy: [{ date: 'asc' }, { slot: 'asc' }],
    }),
  ]);

  return {
    ...summary,
    readings: readings.map(formatReading),
  };
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
};

