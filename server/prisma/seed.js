require('dotenv/config');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { getTodayDateString, toUtcDate } = require('../src/utils/dates');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Demo credentials for reviewers (synthetic data only, never use real patient data).
const SEED_PASSWORD = 'Demo@1234';
const USERS_TO_SEED = [
  { name: 'Demo User', email: 'demo@sweety.com', valueOffset: 0 },
];
const SEED_CLEANUP_EMAILS = USERS_TO_SEED.map(({ email }) => email);

function buildSampleReadings(valueOffset) {
  const today = getTodayDateString();
  const [year, month, day] = today.split('-').map(Number);
  const rows = [];

  // Add two sample readings for each of the previous 25 days.
  for (let daysAgo = 25; daysAgo >= 1; daysAgo -= 1) {
    const date = new Date(Date.UTC(year, month - 1, day - daysAgo));
    const dateString = date.toISOString().slice(0, 10);
    const dayIndex = 25 - daysAgo;
    rows.push(
      {
        date: toUtcDate(dateString),
        slot: 'MORNING_FASTING',
        value: 88 + ((dayIndex * 7 + valueOffset * 3) % 24),
      },
      {
        date: toUtcDate(dateString),
        slot: 'AFTER_BREAKFAST',
        value: 118 + ((dayIndex * 11 + valueOffset * 5) % 49),
      }
    );
  }

  // Keep today's count at two so both seeded users qualify for a reminder.
  const todayIndex = 25;
  rows.push(
    {
      date: toUtcDate(today),
      slot: 'MORNING_FASTING',
      value: 88 + ((todayIndex * 7 + valueOffset * 3) % 24),
    },
    {
      date: toUtcDate(today),
      slot: 'AFTER_BREAKFAST',
      value: 118 + ((todayIndex * 11 + valueOffset * 5) % 49),
    }
  );

  return rows;
}

async function main() {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  const seeded = await prisma.$transaction(async (tx) => {
    // Remove only prior demo seed accounts and these two target accounts.
    // All unrelated users and readings are preserved.
    await tx.user.deleteMany({
      where: { email: { in: SEED_CLEANUP_EMAILS } },
    });

    const results = [];
    for (const userData of USERS_TO_SEED) {
      const user = await tx.user.create({
        data: {
          name: userData.name,
          email: userData.email,
          passwordHash,
        },
      });
      const readings = buildSampleReadings(userData.valueOffset).map((reading) => ({
        ...reading,
        userId: user.id,
      }));
      await tx.reading.createMany({ data: readings });
      results.push({ email: user.email, readingsAdded: readings.length });
    }

    return results;
  });

  console.log('Seed complete. These are sample readings for development, not actual medical measurements.');
  console.log(`Password for both accounts: ${SEED_PASSWORD}`);
  console.log('Data: 52 readings per account (two per day for the last 25 days plus two today: MORNING_FASTING and AFTER_BREAKFAST).');
  for (const user of seeded) {
    console.log(`${user.email} | password: ${SEED_PASSWORD} | ${user.readingsAdded} sample readings`);
  }
  console.log('Cleanup: removed prior demo@sweety.com records; unrelated database records were preserved.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
