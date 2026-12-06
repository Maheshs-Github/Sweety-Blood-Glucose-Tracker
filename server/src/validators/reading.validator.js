const { z } = require('zod');
const AppError = require('../utils/AppError');
const { SLOTS } = require('../constants/slots');
const { isValidDateString, isFutureDate } = require('../utils/dates');

const dateSchema = z
  .string()
  .refine(isValidDateString, { message: 'Please select a valid date.' });

const slotSchema = z.enum(SLOTS, {
  error: 'Please select a valid time slot.',
});

/**
 * Parses and validates glucose value:
 * 1) missing/empty -> "Please enter a glucose value."
 * 2) non-integer or outside 40..600 -> "Value must be between 40 and 600 mg/dl."
 */
function parseGlucoseValue(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    throw new AppError('Please enter a glucose value.', 400, 'value');
  }

  let parsed;
  if (typeof rawValue === 'number') {
    parsed = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (trimmed === '') {
      throw new AppError('Please enter a glucose value.', 400, 'value');
    }
    if (!/^-?\d+$/.test(trimmed)) {
      throw new AppError('Value must be between 40 and 600 mg/dl.', 400, 'value');
    }
    parsed = Number(trimmed);
  } else {
    throw new AppError('Value must be between 40 and 600 mg/dl.', 400, 'value');
  }

  if (!Number.isInteger(parsed) || parsed < 40 || parsed > 600) {
    throw new AppError('Value must be between 40 and 600 mg/dl.', 400, 'value');
  }

  return parsed;
}

/**
 * Validates reading payload in exact priority order:
 * value -> date (format + not future) -> slot.
 */
function validateReadingInput(body) {
  const payload = body ?? {};

  const value = parseGlucoseValue(payload.value);

  const dateResult = dateSchema.safeParse(payload.date);
  if (!dateResult.success) {
    throw new AppError('Please select a valid date.', 400, 'date');
  }
  const date = dateResult.data;

  if (isFutureDate(date)) {
    throw new AppError('Date cannot be in the future.', 400, 'date');
  }

  const slotResult = slotSchema.safeParse(payload.slot);
  if (!slotResult.success) {
    throw new AppError('Please select a valid time slot.', 400, 'slot');
  }

  return {
    value,
    date,
    slot: slotResult.data,
  };
}

function validateDateQuery(rawDate) {
  if (rawDate === undefined || rawDate === '') {
    return null;
  }
  const result = dateSchema.safeParse(rawDate);
  if (!result.success) {
    throw new AppError('Please select a valid date.', 400, 'date');
  }
  return result.data;
}

function parsePositiveIntQuery(raw, fieldName) {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw new AppError(`Invalid ${fieldName} parameter.`, 400, fieldName);
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num < 1) {
    throw new AppError(`Invalid ${fieldName} parameter.`, 400, fieldName);
  }
  return num;
}

function parsePaginationQuery(query = {}) {
  const page =
    query.page !== undefined && query.page !== ''
      ? parsePositiveIntQuery(query.page, 'page')
      : 1;

  const rawLimit =
    query.limit !== undefined && query.limit !== ''
      ? parsePositiveIntQuery(query.limit, 'limit')
      : 20;

  const limit = Math.min(rawLimit, 100);
  return { page, limit };
}

function parseReadingId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    throw new AppError('Invalid reading id.', 400);
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError('Invalid reading id.', 400);
  }
  return id;
}

module.exports = {
  validateReadingInput,
  validateDateQuery,
  parsePaginationQuery,
  parseReadingId,
};

