const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

async function resetDatabase() {
  await prisma.reading.deleteMany();
  await prisma.user.deleteMany();
}

async function registerUser({
  name = 'Test User',
  email = 'user@example.com',
  password = 'Password123',
} = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  return res.body;
}

function shiftDateString(yyyyMmDd, deltaDays) {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

module.exports = {
  resetDatabase,
  registerUser,
  shiftDateString,
};

