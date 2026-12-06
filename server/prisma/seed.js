require('dotenv/config');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const {
  getTodayDateString,
  getPreviousMonthRange,
  toUtcDate,
} = require('../src/utils/dates');

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function formatYmd(year, month, day) {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function buildSampleReadings(userId) {
  const todayStr = getTodayDateString();
  const [curYear, curMonth, curDay] = todayStr.split('-').map(Number);

  const prevRange = getPreviousMonthRange(todayStr);
  const [prevYear, prevMonth] = prevRange.from.split('-').map(Number);
  const prevLastDay = Number(prevRange.to.split('-')[2]);

  const rows = [];

  const prevMonthDays = [
    { day: 2, slots: [['MORNING_FASTING', 94], ['AFTER_BREAKFAST', 138], ['AFTER_DINNER', 152]] },
    { day: 6, slots: [['MORNING_FASTING', 89], ['AFTER_LUNCH', 144]] },
    { day: 10, slots: [['MORNING_FASTING', 98], ['AFTER_BREAKFAST', 149], ['AFTER_LUNCH', 162], ['AFTER_DINNER', 155]] },
    { day: 15, slots: [['MORNING_FASTING', 92], ['AFTER_LUNCH', 131], ['AFTER_DINNER', 141]] },
    { day: 20, slots: [['AFTER_BREAKFAST', 176], ['AFTER_LUNCH', 184], ['AFTER_DINNER', 168]] },
    { day: 24, slots: [['MORNING_FASTING', 86], ['AFTER_BREAKFAST', 124], ['AFTER_DINNER', 136]] },
    { day: 28, slots: [['MORNING_FASTING', 95], ['AFTER_LUNCH', 142]] },
  ];

  for (const entry of prevMonthDays) {
    if (entry.day <= prevLastDay) {
      const dateStr = formatYmd(prevYear, prevMonth, entry.day);
      for (const [slot, value] of entry.slots) {
        rows.push({ userId, date: toUtcDate(dateStr), slot, value });
      }
    }
  }

  // Current month days up to today (no future dates)
  const curMonthCandidates = [
    { day: 1, slots: [['MORNING_FASTING', 91], ['AFTER_BREAKFAST', 134], ['AFTER_DINNER', 146]] },
    { day: Math.max(1, curDay - 4), slots: [['MORNING_FASTING', 88], ['AFTER_LUNCH', 139]] },
    { day: Math.max(1, curDay - 2), slots: [['MORNING_FASTING', 96], ['AFTER_BREAKFAST', 151], ['AFTER_LUNCH', 165], ['AFTER_DINNER', 148]] },
    { day: Math.max(1, curDay - 1), slots: [['MORNING_FASTING', 93], ['AFTER_LUNCH', 129], ['AFTER_DINNER', 137]] },
    { day: curDay, slots: [['MORNING_FASTING', 97], ['AFTER_BREAKFAST', 136], ['AFTER_LUNCH', 143]] },
  ];

  const seenDays = new Set();
  for (const entry of curMonthCandidates) {
    if (entry.day <= curDay && !seenDays.has(entry.day)) {
      seenDays.add(entry.day);
      const dateStr = formatYmd(curYear, curMonth, entry.day);
      for (const [slot, value] of entry.slots) {
        rows.push({ userId, date: toUtcDate(dateStr), slot, value });
      }
    }
  }

  return rows;
}

async function main() {
  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@sweety.com' },
    update: {
      name: 'Demo Patient',
      passwordHash,
    },
    create: {
      name: 'Demo Patient',
      email: 'demo@sweety.com',
      passwordHash,
    },
  });

  await prisma.reading.deleteMany({
    where: { userId: demoUser.id },
  });

  const readings = buildSampleReadings(demoUser.id);
  await prisma.reading.createMany({
    data: readings,
  });

  console.log(`Seeded demo user (${demoUser.email}) with ${readings.length} readings.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

