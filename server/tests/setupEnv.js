// Safety guard: server tests delete ALL users and readings, so they must never
// run against the real/live database. Point TEST_DATABASE_URL at a separate
// (empty) database, for example a second Neon branch.
require('dotenv/config');

if (!process.env.TEST_DATABASE_URL) {
  throw new Error(
    'TEST_DATABASE_URL is not set. Server tests wipe all data, so they need their own database. ' +
      'Set TEST_DATABASE_URL in server/.env (see server/.env.example).'
  );
}
if (process.env.TEST_DATABASE_URL === process.env.DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must be different from DATABASE_URL.');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
