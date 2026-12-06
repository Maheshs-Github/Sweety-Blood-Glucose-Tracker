const IORedis = require('ioredis');
const { Queue, Worker } = require('bullmq');
const env = require('../config/env');
const { runReminderJob } = require('./reminderCheck');

const QUEUE_NAME = 'daily-reminders';
const SCHEDULER_ID = 'daily-glucose-reminder';
const DAILY_CRON = '0 20 * * *'; // 8:00 PM daily

let connection = null;
let queue = null;
let worker = null;

async function startReminderQueue() {
  if (!env.REDIS_URL || process.env.NODE_ENV === 'test') {
    return null;
  }

  connection = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
  });
  connection.on('error', (err) => {
    console.warn('BullMQ Redis connection error:', err.message);
  });

  queue = new Queue(QUEUE_NAME, { connection });
  worker = new Worker(
    QUEUE_NAME,
    async () => runReminderJob(),
    { connection }
  );

  worker.on('failed', (job, err) => {
    console.warn(`BullMQ reminder job ${job?.id} failed:`, err.message);
  });
  worker.on('error', (err) => {
    console.warn('BullMQ worker error:', err.message);
  });

  await queue.upsertJobScheduler(
    SCHEDULER_ID,
    { pattern: DAILY_CRON },
    { name: 'check-daily-readings' }
  );

  console.log(`BullMQ daily reminder scheduler active (${DAILY_CRON}).`);
  return { queue, worker };
}

async function stopReminderQueue() {
  if (worker) {
    await worker.close();
    worker = null;
  }
  if (queue) {
    await queue.close();
    queue = null;
  }
  if (connection) {
    await connection.quit();
    connection = null;
  }
}

module.exports = {
  QUEUE_NAME,
  DAILY_CRON,
  startReminderQueue,
  stopReminderQueue,
};

