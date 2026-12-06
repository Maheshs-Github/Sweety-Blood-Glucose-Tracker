const app = require('./app');
const env = require('./config/env');
const { startReminderQueue, stopReminderQueue } = require('./jobs/reminder.queue');

const server = app.listen(env.PORT, () => {
  console.log(`Sweety server listening on http://localhost:${env.PORT}`);
  startReminderQueue().catch((err) => {
    console.warn('BullMQ reminder queue not started:', err.message);
  });
});

async function shutdown() {
  await stopReminderQueue().catch(() => {});
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
