const prisma = require('../config/prisma');
const {
  toUtcDate,
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../utils/dates');
const { formatReading } = require('./readings.service');
const { SLOT_LABELS } = require('../constants/slots');
const targets = require('../config/glucoseTargets');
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

async function getInsightsFacts(userId, type, dateString) {
  const report = type === 'daily'
    ? await getDailyReport(userId, dateString)
    : type === 'month-to-date'
      ? await getMonthToDateReport(userId, dateString)
      : await getMonthlyReport(userId, dateString);
  if (!report.count) return { ...report, belowTarget: 0, aboveTarget: 0, highestAverageSlot: null, veryLow: false, veryHigh: false };

  const range = report.range;
  const rows = await prisma.reading.findMany({
    where: { userId, date: { gte: toUtcDate(range.from), lte: toUtcDate(range.to) } },
    select: { slot: true, value: true },
  });
  const slots = new Map();
  let belowTarget = 0;
  let aboveTarget = 0;
  for (const reading of rows) {
    const current = slots.get(reading.slot) || { sum: 0, count: 0 };
    current.sum += reading.value;
    current.count += 1;
    slots.set(reading.slot, current);
    if (reading.value < targets.FASTING_LOW) belowTarget += 1;
    const highLimit = reading.slot === 'MORNING_FASTING' ? targets.FASTING_HIGH : targets.AFTER_MEAL_HIGH;
    if (reading.value > highLimit) aboveTarget += 1;
  }
  const highest = [...slots.entries()].sort((a, b) => b[1].sum / b[1].count - a[1].sum / a[1].count)[0];
  return {
    range, count: report.count, highest: report.highest, lowest: report.lowest, average: report.average,
    belowTarget, aboveTarget,
    highestAverageSlot: highest ? SLOT_LABELS[highest[0]] : null,
    veryLow: report.lowest < targets.VERY_LOW,
    veryHigh: report.highest > targets.VERY_HIGH,
  };
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  getInsightsFacts,
};

