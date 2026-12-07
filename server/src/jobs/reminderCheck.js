const prisma = require('../config/prisma');
const { getTodayDateString, toUtcDate } = require('../utils/dates');
const { sendDailyReadingReminder } = require('../services/email.service');

const DAILY_TARGET_READINGS = 4;

async function findUsersNeedingReminder(dateString = getTodayDateString()) {
  const [users, groupedCounts] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { id: 'asc' },
    }),
    prisma.reading.groupBy({
      by: ['userId'],
      where: { date: toUtcDate(dateString) },
      _count: { _all: true },
    }),
  ]);

  const countByUser = new Map(
    groupedCounts.map((row) => [row.userId, row._count._all])
  );

  const reminders = [];
  for (const user of users) {
    const readingsCount = countByUser.get(user.id) || 0;
    if (readingsCount < DAILY_TARGET_READINGS) {
      reminders.push({
        userId: user.id,
        name: user.name,
        email: user.email,
        readingsCount,
        remaining: DAILY_TARGET_READINGS - readingsCount,
      });
    }
  }

  return { date: dateString, reminders };
}

async function runReminderJob(dateString = getTodayDateString()) {
  const result = await findUsersNeedingReminder(dateString);
  console.log(
    `[BullMQ reminder] Date ${result.date}: ${result.reminders.length} user(s) with < ${DAILY_TARGET_READINGS} readings.`
  );

  for (const item of result.reminders) {
    console.log(
      `[Reminder] ${item.email} (${item.name}): ${item.readingsCount}/${DAILY_TARGET_READINGS} readings today (${item.remaining} remaining).`
    );
  }

  if (process.env.NODE_ENV !== 'test' && result.reminders.length > 0) {
    const deliveries = await Promise.allSettled(
      result.reminders.map((item) =>
        sendDailyReadingReminder({ ...item, date: result.date })
      )
    );
    const failures = deliveries
      .map((delivery, index) => ({ delivery, reminder: result.reminders[index] }))
      .filter(({ delivery }) => delivery.status === 'rejected');

    for (const { reminder, delivery } of failures) {
      console.error(`[Reminder] Failed to email ${reminder.email}: ${delivery.reason.message}`);
    }
    if (failures.length > 0) {
      throw new Error(`${failures.length} of ${deliveries.length} reminder email(s) failed.`);
    }

    console.log(`[BullMQ reminder] Sent ${deliveries.length} reminder email(s).`);
  }

  return result;
}

module.exports = {
  DAILY_TARGET_READINGS,
  findUsersNeedingReminder,
  runReminderJob,
};



// so i wanted to 