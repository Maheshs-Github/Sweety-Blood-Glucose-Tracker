const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');
const { getTodayDateString } = require('../src/utils/dates');
const { resetDatabase, registerUser, shiftDateString } = require('./helpers');

describe('Readings API & Validation', () => {
  let tokenA;
  let tokenB;
  const today = getTodayDateString();
  const tomorrow = shiftDateString(today, 1);

  beforeEach(async () => {
    await resetDatabase();
    ({ token: tokenA } = await registerUser({ name: 'User A', email: 'usera@example.com' }));
    ({ token: tokenB } = await registerUser({ name: 'User B', email: 'userb@example.com' }));
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects missing glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: today, slot: 'MORNING_FASTING' });

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      message: 'Please enter a glucose value.',
      field: 'value',
    });
  });

  it('rejects out-of-range (39, 601) and non-integer (100.5) glucose values', async () => {
    for (const badValue of [39, 601, 100.5, 'abc']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ value: badValue, date: today, slot: 'MORNING_FASTING' });

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual({
        message: 'Value must be between 40 and 600 mg/dl.',
        field: 'value',
      });
    }
  });

  it('rejects future dates', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: 110, date: tomorrow, slot: 'MORNING_FASTING' });

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      message: 'Date cannot be in the future.',
      field: 'date',
    });
  });

  it('rejects duplicate slot on the same date with 409', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: 130, date: today, slot: 'AFTER_LUNCH' });

    const dup = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: 145, date: today, slot: 'AFTER_LUNCH' });

    expect(dup.status).toBe(409);
    expect(dup.body.error).toEqual({
      message: 'You already have an After lunch reading for this date.',
      field: 'slot',
    });
  });

  it('rejects a 5th reading on the same date', async () => {
    const slots = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
    for (const slot of slots) {
      const created = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ value: 115, date: today, slot });
      expect(created.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: 120, date: today, slot: 'MORNING_FASTING' });

    expect(fifth.status).toBe(400);
    expect(fifth.body.error.message).toBe('You can add only 4 readings per day.');
  });

  it('isolates readings per user (user B gets 404 for user A reading)', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: 118, date: today, slot: 'MORNING_FASTING' });
    const readingId = created.body.reading.id;

    const listB = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data).toEqual([]);
    expect(listB.body.total).toBe(0);

    const getB = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getB.status).toBe(404);

    const putB = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ value: 125, date: today, slot: 'MORNING_FASTING' });
    expect(putB.status).toBe(404);

    const delB = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delB.status).toBe(404);
  });

  it('paginates GET /api/readings with page and limit (default 1/20, max 100)', async () => {
    const yesterday = shiftDateString(today, -1);
    const entries = [
      { date: today, slot: 'MORNING_FASTING', value: 95 },
      { date: today, slot: 'AFTER_BREAKFAST', value: 130 },
      { date: today, slot: 'AFTER_LUNCH', value: 142 },
      { date: yesterday, slot: 'MORNING_FASTING', value: 91 },
      { date: yesterday, slot: 'AFTER_DINNER', value: 150 },
    ];
    for (const entry of entries) {
      const created = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send(entry);
      expect(created.status).toBe(201);
    }

    const defaultRes = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(defaultRes.status).toBe(200);
    expect(defaultRes.body.data).toHaveLength(5);
    expect(defaultRes.body.page).toBe(1);
    expect(defaultRes.body.limit).toBe(20);
    expect(defaultRes.body.total).toBe(5);
    expect(defaultRes.body.totalPages).toBe(1);

    const page1 = await request(app)
      .get('/api/readings?page=1&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.total).toBe(5);
    expect(page1.body.totalPages).toBe(3);

    const page3 = await request(app)
      .get('/api/readings?page=3&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(page3.status).toBe(200);
    expect(page3.body.data).toHaveLength(1);
    expect(page3.body.page).toBe(3);

    const maxClamped = await request(app)
      .get('/api/readings?limit=250')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(maxClamped.status).toBe(200);
    expect(maxClamped.body.limit).toBe(100);

    const badPage = await request(app)
      .get('/api/readings?page=0')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(badPage.status).toBe(400);
  });
});

