const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { SLOT_LABELS, getDuplicateSlotMessage } = require('../constants/slots');
const { toUtcDate, formatDateOnly } = require('../utils/dates');
const { invalidateUserReports } = require('./reportCache.service');

function formatReading(reading) {
  return {
    id: reading.id,
    userId: reading.userId,
    date: formatDateOnly(reading.date),
    slot: reading.slot,
    slotLabel: SLOT_LABELS[reading.slot],
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

async function createReading(userId, { date, slot, value }) {
  const utcDate = toUtcDate(date);

  const dayCount = await prisma.reading.count({
    where: { userId, date: utcDate },
  });
  if (dayCount >= 4) {
    throw new AppError('You can add only 4 readings per day.', 400);
  }

  const duplicate = await prisma.reading.findFirst({
    where: { userId, date: utcDate, slot },
    select: { id: true },
  });
  if (duplicate) {
    throw new AppError(getDuplicateSlotMessage(slot), 409, 'slot');
  }

  const created = await prisma.reading.create({
    data: {
      userId,
      date: utcDate,
      slot,
      value,
    },
  });

  await invalidateUserReports(userId);
  return formatReading(created);
}

async function listReadings(userId, { dateString = null, page = 1, limit = 20 } = {}) {
  const where = { userId };
  if (dateString) {
    where.date = toUtcDate(dateString);
  }

  const skip = (page - 1) * limit;

  const [readings, total] = await Promise.all([
    prisma.reading.findMany({
      where,
      orderBy: [{ date: 'desc' }, { slot: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.reading.count({ where }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data: readings.map(formatReading),
    page,
    limit,
    total,
    totalPages,
  };
}

async function getReadingById(userId, readingId) {
  const reading = await prisma.reading.findFirst({
    where: { id: readingId, userId },
  });

  if (!reading) {
    throw new AppError('Reading not found.', 404);
  }

  return formatReading(reading);
}

async function updateReading(userId, readingId, { date, slot, value }) {
  const existing = await prisma.reading.findFirst({
    where: { id: readingId, userId },
  });
  if (!existing) {
    throw new AppError('Reading not found.', 404);
  }

  const utcDate = toUtcDate(date);
  const existingDateString = formatDateOnly(existing.date);

  if (date !== existingDateString) {
    const targetDayCount = await prisma.reading.count({
      where: {
        userId,
        date: utcDate,
        id: { not: readingId },
      },
    });
    if (targetDayCount >= 4) {
      throw new AppError('You can add only 4 readings per day.', 400);
    }
  }

  const duplicate = await prisma.reading.findFirst({
    where: {
      userId,
      date: utcDate,
      slot,
      id: { not: readingId },
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new AppError(getDuplicateSlotMessage(slot), 409, 'slot');
  }

  const updated = await prisma.reading.update({
    where: { id: readingId },
    data: {
      date: utcDate,
      slot,
      value,
    },
  });

  await invalidateUserReports(userId);
  return formatReading(updated);
}

async function deleteReading(userId, readingId) {
  const existing = await prisma.reading.findFirst({
    where: { id: readingId, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Reading not found.', 404);
  }

  await prisma.reading.delete({
    where: { id: readingId },
  });

  await invalidateUserReports(userId);
  return { deletedId: readingId, message: 'Reading deleted.' };
}

module.exports = {
  formatReading,
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
};

