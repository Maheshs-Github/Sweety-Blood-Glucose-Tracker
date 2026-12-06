const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');
const { resetDatabase, registerUser } = require('./helpers');

describe('Reports API', () => {
  let token;

  beforeEach(async () => {
    await resetDatabase();
    ({ token } = await registerUser({ name: 'Report User', email: 'reports@example.com' }));
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('computes daily and month-to-date max, min, average (1 decimal), and count', async () => {
    const entries = [
      { date: '2026-10-01', slot: 'MORNING_FASTING', value: 100 },
      { date: '2026-10-15', slot: 'MORNING_FASTING', value: 115 },
      { date: '2026-10-15', slot: 'AFTER_DINNER', value: 150 },
      { date: '2026-10-20', slot: 'AFTER_LUNCH', value: 210 },
    ];

    for (const entry of entries) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(entry);
      expect(res.status).toBe(201);
    }

    const daily = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(daily.status).toBe(200);
    expect(daily.body.range).toEqual({ from: '2026-10-15', to: '2026-10-15' });
    expect(daily.body.count).toBe(2);
    expect(daily.body.highest).toBe(150);
    expect(daily.body.lowest).toBe(115);
    expect(daily.body.average).toBe(132.5);
    expect(daily.body.readings).toHaveLength(2);
    expect(daily.body.readings[0].slotLabel).toBe('Morning (fasting)');

    const mtd = await request(app)
      .get('/api/reports/month-to-date?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(mtd.status).toBe(200);
    expect(mtd.body.range).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    expect(mtd.body.count).toBe(3);
    expect(mtd.body.highest).toBe(150);
    expect(mtd.body.lowest).toBe(100);
    expect(mtd.body.average).toBe(121.7);
  });

  it('returns null stats and count 0 for empty ranges', async () => {
    const emptyDaily = await request(app)
      .get('/api/reports/daily?date=2026-08-10')
      .set('Authorization', `Bearer ${token}`);

    expect(emptyDaily.status).toBe(200);
    expect(emptyDaily.body).toEqual({
      range: { from: '2026-08-10', to: '2026-08-10' },
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
  });

  it('computes monthly report from the previous calendar month including January -> December', async () => {
    const entries = [
      { date: '2025-12-05', slot: 'MORNING_FASTING', value: 90 },
      { date: '2025-12-28', slot: 'AFTER_DINNER', value: 181 },
      { date: '2026-01-03', slot: 'MORNING_FASTING', value: 110 },
      { date: '2026-09-10', slot: 'AFTER_LUNCH', value: 140 },
    ];

    for (const entry of entries) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(entry);
      expect(res.status).toBe(201);
    }

    const janMonthly = await request(app)
      .get('/api/reports/monthly?date=2026-01-15')
      .set('Authorization', `Bearer ${token}`);

    expect(janMonthly.status).toBe(200);
    expect(janMonthly.body).toEqual({
      range: { from: '2025-12-01', to: '2025-12-31' },
      count: 2,
      highest: 181,
      lowest: 90,
      average: 135.5,
    });

    const octMonthly = await request(app)
      .get('/api/reports/monthly?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(octMonthly.status).toBe(200);
    expect(octMonthly.body).toEqual({
      range: { from: '2026-09-01', to: '2026-09-30' },
      count: 1,
      highest: 140,
      lowest: 140,
      average: 140,
    });

    const withReadings = await request(app)
      .get('/api/reports/monthly?date=2026-01-15&includeReadings=true')
      .set('Authorization', `Bearer ${token}`);

    expect(withReadings.status).toBe(200);
    expect(withReadings.body.readings).toHaveLength(2);
    expect(withReadings.body.readings.map((r) => r.date)).toEqual([
      '2025-12-05',
      '2025-12-28',
    ]);
  });
});

