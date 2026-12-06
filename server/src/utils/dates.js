const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks whether a value is a valid calendar date string in YYYY-MM-DD format.
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Converts a YYYY-MM-DD string to a UTC midnight Date for Prisma @db.Date columns.
 */
function toUtcDate(dateString) {
  return new Date(`${dateString}T00:00:00.000Z`);
}

/**
 * Formats a Prisma @db.Date (Date object) or YYYY-MM-DD string as YYYY-MM-DD.
 */
function formatDateOnly(date) {
  if (typeof date === 'string') {
    return date.slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Returns today's calendar date in YYYY-MM-DD according to the server's local date.
 */
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isFutureDate(dateString) {
  return dateString > getTodayDateString();
}

function getDailyRange(dateString) {
  return { from: dateString, to: dateString };
}

function getMonthToDateRange(dateString) {
  const [year, month] = dateString.split('-');
  return { from: `${year}-${month}-01`, to: dateString };
}

/**
 * Returns the full previous calendar month range relative to dateString.
 * Handles January -> December of the previous year.
 */
function getPreviousMonthRange(dateString) {
  const [year, month] = dateString.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const mm = String(prevMonth).padStart(2, '0');
  const dd = String(lastDay).padStart(2, '0');

  return {
    from: `${prevYear}-${mm}-01`,
    to: `${prevYear}-${mm}-${dd}`,
  };
}

module.exports = {
  isValidDateString,
  toUtcDate,
  formatDateOnly,
  getTodayDateString,
  isFutureDate,
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
};

