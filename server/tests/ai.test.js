jest.mock('../src/services/reports.service', () => ({ getInsightsFacts: jest.fn() }));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const env = require('../src/config/env');
const reports = require('../src/services/reports.service');

describe('AI Helper API', () => {
  let token;
  let originalKey;
  let originalFetch;
  const facts = {
    range: { from: '2026-10-14', to: '2026-10-14' }, count: 2, highest: 310, lowest: 70, average: 190,
    aboveTarget: 1, belowTarget: 1, highestAverageSlot: 'After dinner', veryLow: true, veryHigh: true,
  };

  beforeEach(() => {
    token = jwt.sign({ userId: 247 }, env.JWT_SECRET);
    originalKey = env.AI_API_KEY;
    originalFetch = global.fetch;
    env.AI_API_KEY = 'test-key';
    reports.getInsightsFacts.mockReset().mockResolvedValue(facts);
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '- A short summary.\n- Another observation.\n- One more note.\n- Take a gentle walk after meals.' }] } }] }) });
  });
  afterEach(() => { env.AI_API_KEY = originalKey; global.fetch = originalFetch; });

  it('sends only aggregated anonymous facts to the model', async () => {
    const response = await request(app).post('/api/ai/insights').set('Authorization', `Bearer ${token}`).send({ type: 'daily', date: '2026-10-14' });
    expect(response.status).toBe(200);
    const prompt = JSON.parse(global.fetch.mock.calls[0][1].body).contents[0].parts[0].text;
    expect(prompt).toContain('"count":2');
    expect(prompt).not.toContain('name');
    expect(prompt).not.toContain('email');
    expect(prompt).not.toContain('userId');
    expect(prompt).not.toContain('range');
    expect(response.body.emergency).toBe(true);
  });

  it('uses a rule-based summary when the AI call fails', async () => {
    global.fetch.mockRejectedValueOnce(new Error('provider unavailable'));
    const response = await request(app).post('/api/ai/insights').set('Authorization', `Bearer ${token}`).send({ type: 'daily', date: '2026-10-14' });
    expect(response.status).toBe(200);
    expect(response.body.bullets.length).toBeGreaterThanOrEqual(2);
    expect(response.body.tip).toBeTruthy();
  });

  it('does not call AI for an empty report', async () => {
    reports.getInsightsFacts.mockResolvedValueOnce({ count: 0 });
    const response = await request(app).post('/api/ai/insights').set('Authorization', `Bearer ${token}`).send({ type: 'daily', date: '2026-10-14' });
    expect(response.body).toMatchObject({ empty: true, bullets: [] });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('rejects questions over 300 characters and requires login', async () => {
    const tooLong = await request(app).post('/api/ai/ask').set('Authorization', `Bearer ${token}`).send({ question: 'a'.repeat(301) });
    expect(tooLong.status).toBe(400);
    const unauthenticated = await request(app).post('/api/ai/ask').send({ question: 'What is glucose?' });
    expect(unauthenticated.status).toBe(401);
  });
});
