const readingsService = require('../services/readings.service');
const {
  validateReadingInput,
  validateDateQuery,
  parsePaginationQuery,
  parseReadingId,
} = require('../validators/reading.validator');

async function create(req, res) {
  const input = validateReadingInput(req.body);
  const reading = await readingsService.createReading(req.userId, input);
  res.status(201).json({ reading });
}

async function list(req, res) {
  const dateString = validateDateQuery(req.query.date);
  const { page, limit } = parsePaginationQuery(req.query);
  const result = await readingsService.listReadings(req.userId, {
    dateString,
    page,
    limit,
  });
  res.status(200).json(result);
}

async function getOne(req, res) {
  const readingId = parseReadingId(req.params.id);
  const reading = await readingsService.getReadingById(req.userId, readingId);
  res.status(200).json({ reading });
}

async function update(req, res) {
  const readingId = parseReadingId(req.params.id);
  const input = validateReadingInput(req.body);
  const reading = await readingsService.updateReading(req.userId, readingId, input);
  res.status(200).json({ reading });
}

async function remove(req, res) {
  const readingId = parseReadingId(req.params.id);
  const result = await readingsService.deleteReading(req.userId, readingId);
  res.status(200).json(result);
}

module.exports = {
  create,
  list,
  getOne,
  update,
  remove,
};

