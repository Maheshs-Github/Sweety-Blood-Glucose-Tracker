const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');
const { getTodayDateString } = require('../src/utils/dates');
const { findUsersNeedingReminder, runReminderJob } = require('../src/jobs/reminderCheck');
const { resetDatabase, registerUser } = require('./helpers');

describe('Daily Reminder Job (BullMQ task)', () => {
  const today = getTodayDateString();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('finds only users with fewer than 4 readings today', async () => {
    const userFull = await registerUser({ name: 'Full User', email: 'full@example.com' });
    const userPartial = await registerUser({ name: 'Partial User', email: 'partial@example.com' });
    const userZero = await registerUser({ name: 'Zero User', email: 'zero@example.com' });

    const slots = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
    for (const slot of slots) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userFull.token}`)
        .send({ date: today, slot, value: 110 });
    }

    for (const slot of ['MORNING_FASTING', 'AFTER_LUNCH']) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userPartial.token}`)
        .send({ date: today, slot, value: 125 });
    }

    const result = await findUsersNeedingReminder(today);

    expect(result.date).toBe(today);
    expect(result.reminders).toEqual([
      {
        userId: userPartial.user.id,
        name: 'Partial User',
        email: 'partial@example.com',
        readingsCount: 2,
        remaining: 2,
      },
      {
        userId: userZero.user.id,
        name: 'Zero User',
        email: 'zero@example.com',
        readingsCount: 0,
        remaining: 4,
      },
    ]);
  });

  it('logs reminder lines when runReminderJob runs', async () => {
    await registerUser({ name: 'Demo', email: 'remind@example.com' });
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    const result = await runReminderJob(today);

    expect(result.reminders).toHaveLength(1);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('[Reminder] remind@example.com (Demo): 0/4 readings today')
    );

    logSpy.mockRestore();
  });
});

