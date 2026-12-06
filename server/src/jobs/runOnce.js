const prisma = require('../config/prisma');
const { runReminderJob } = require('./reminderCheck');

runReminderJob()
  .catch((err) => {
    console.error('Reminder check failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

