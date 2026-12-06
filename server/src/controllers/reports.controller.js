const reportsService = require('../services/reports.service');
const { validateDateQuery } = require('../validators/reading.validator');
const { getTodayDateString } = require('../utils/dates');

function resolveTargetDate(rawDate) {
  return validateDateQuery(rawDate) || getTodayDateString();
}

async function daily(req, res) {
  const dateString = resolveTargetDate(req.query.date);
  const report = await reportsService.getDailyReport(req.userId, dateString);
  res.status(200).json(report);
}

async function monthToDate(req, res) {
  const dateString = resolveTargetDate(req.query.date);
  const includeReadings = req.query.includeReadings === 'true';
  const report = await reportsService.getMonthToDateReport(
    req.userId,
    dateString,
    includeReadings
  );
  res.status(200).json(report);
}

async function monthly(req, res) {
  const dateString = resolveTargetDate(req.query.date);
  const includeReadings = req.query.includeReadings === 'true';
  const report = await reportsService.getMonthlyReport(
    req.userId,
    dateString,
    includeReadings
  );
  res.status(200).json(report);
}

module.exports = {
  daily,
  monthToDate,
  monthly,
};

