const express = require('express');
const { z } = require('zod');
const requireAuth = require('../middleware/auth');
const validate = require('../validators/validate');
const ai = require('../services/ai.service');
const reports = require('../services/reports.service');
const { isValidDateString } = require('../utils/dates');
const AppError = require('../utils/AppError');
const env = require('../config/env');

const router = express.Router();
const requests = new Map();
const limit = (req, res, next) => {
  const now = Date.now();
  const entry = requests.get(req.userId);
  if (!entry || now - entry.start >= 60000) requests.set(req.userId, { start: now, count: 1 });
  else if (++entry.count > 10) return next(new AppError('Too many AI requests. Please wait a minute and try again.', 429));
  return next();
};
const askSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Please enter a question.')
    .max(300, 'Question must be 300 characters or fewer.'),
});
const insightSchema = z.object({
  type: z.enum(['daily', 'month-to-date', 'monthly']),
  date: z.string().refine(isValidDateString, 'Please provide a valid date in YYYY-MM-DD format.'),
});

router.use(requireAuth, limit);
router.post('/ask', async (req, res) => {
  const { question } = validate(askSchema, req.body);
  if (!env.AI_API_KEY) {
    return res.status(200).json({
      answer: 'AI Helper is not configured yet. Add an AI_API_KEY on the server to enable answers.',
    });
  }
  try {
    return res.status(200).json({ answer: await ai.ask(question) });
  } catch (error) {
    // Keep diagnostics useful without logging the question, API key, or provider URL.
    console.error('[ai] ask failed', {
      provider: env.AI_PROVIDER,
      model: env.AI_MODEL,
      providerStatus: error.status || null,
      reason: error.status ? 'provider_rejected_request' : 'network_or_response_failure',
    });
    return res.status(503).json({ error: { message: 'AI Helper could not answer right now. Please try again shortly.' } });
  }
});
router.post('/insights', async (req, res) => {
  const { type, date } = validate(insightSchema, req.body);
  const facts = await reports.getInsightsFacts(req.userId, type, date);
  if (facts.count === 0) return res.status(200).json({ empty: true, bullets: [], tip: null, emergency: false });
  try {
    // getInsights reuses report facts; no user-identifying fields are provided to the model.
    return res.status(200).json(await ai.getInsights(req.userId, type, date, facts));
  } catch {
    const lines = ai.fallback(facts);
    const emergency = facts.veryLow || facts.veryHigh;
    return res.status(200).json({
      empty: false,
      bullets: lines.slice(0, 3),
      tip: lines[3],
      emergency,
      emergencyLine: emergency
        ? 'A very low or high reading was recorded. Follow your doctor’s emergency instructions or seek medical help if you feel unwell.'
        : null,
    });
  }
});

module.exports = router;
