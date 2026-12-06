const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');
const { resetDatabase, registerUser } = require('./helpers');

describe('Auth API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers a user, hashes the password in DB, and omits passwordHash in response', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice',
        email: 'ALICE@Example.com',
        password: 'Password123',
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();

    const dbUser = await prisma.user.findUnique({
      where: { email: 'alice@example.com' },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser.passwordHash).not.toBe('Password123');
    expect(dbUser.passwordHash.startsWith('$2')).toBe(true);
  });

  it('returns 409 when registering a duplicate email', async () => {
    await registerUser({ email: 'dup@example.com' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'Password123',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Email already registered.');
  });

  it('logs in with valid credentials and returns 401 on wrong password', async () => {
    await registerUser({ email: 'login@example.com', password: 'Password123' });

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'WrongPassword' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.message).toBe('Invalid email or password.');

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'Password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    expect(ok.body.user.passwordHash).toBeUndefined();
  });

  it('returns current user on GET /api/auth/me when authenticated and 401 otherwise', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const { token } = await registerUser({ email: 'me@example.com' });
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('me@example.com');
    expect(me.body.user.passwordHash).toBeUndefined();
  });
});

