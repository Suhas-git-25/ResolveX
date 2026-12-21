import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongod;
let request;
let app;
let User;
let seedAdmin;
let requireRole;
let authRateLimiter;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  const [{ createApp }, userModel, seedModule, authMiddleware, limiterModule, supertest] = await Promise.all([
    import('../src/app.js'), import('../src/models/User.js'), import('../scripts/seedAdmin.js'), import('../src/middleware/auth.js'), import('../src/middleware/rateLimiters.js'), import('supertest'),
  ]);
  app = createApp();
  User = userModel.User;
  seedAdmin = seedModule.seedAdmin;
  requireRole = authMiddleware.requireRole;
  authRateLimiter = limiterModule.authRateLimiter;
  request = supertest.default;
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await authRateLimiter.resetKey('127.0.0.1');
});

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

test('registration normalizes email, rejects role escalation, and returns no password hash', async () => {
  const response = await request(app).post('/api/v1/auth/register').set('Origin', 'http://localhost:5173')
    .send({ name: 'Riley User', email: 'RILEY@example.test', password: 'correct-horse-42', role: 'admin' });
  assert.equal(response.status, 400);
  const created = await request(app).post('/api/v1/auth/register').set('Origin', 'http://localhost:5173')
    .send({ name: 'Riley User', email: 'RILEY@example.test', password: 'correct-horse-42' });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.user.email, 'riley@example.test');
  assert.equal(created.body.data.user.role, 'user');
  assert.equal(JSON.stringify(created.body).includes('passwordHash'), false);
  assert.match(created.headers['set-cookie'][0], /HttpOnly/i);
});

test('registration rejects malformed emails and short passwords', async () => {
  for (const body of [
    { name: 'Valid Name', email: 'not-an-email', password: 'long-enough-password' },
    { name: 'Valid Name', email: 'valid@example.test', password: 'short' },
  ]) {
    const response = await request(app).post('/api/v1/auth/register').set('Origin', 'http://localhost:5173').send(body);
    assert.equal(response.status, 400);
  }
});

test('registration rejects missing fields and unknown properties', async () => {
  const missing = await request(app).post('/api/v1/auth/register').set('Origin', 'http://localhost:5173').send({ email: 'missing@example.test' });
  const unknown = await request(app).post('/api/v1/auth/register').set('Origin', 'http://localhost:5173')
    .send({ name: 'Valid Name', email: 'extra@example.test', password: 'long-enough-password', isAdmin: true });
  assert.equal(missing.status, 400);
  assert.equal(unknown.status, 400);
});

test('registration rejects duplicate normalized email addresses', async () => {
  const response = await request(app).post('/api/v1/auth/register').set('Origin', 'http://localhost:5173')
    .send({ name: 'Riley Again', email: 'riley@example.test', password: 'correct-horse-42' });
  assert.equal(response.status, 409);
});

test('login rejects an unknown email and an incorrect password', async () => {
  for (const credentials of [
    { email: 'missing@example.test', password: 'correct-horse-42' },
    { email: 'riley@example.test', password: 'incorrect-password' },
  ]) {
    const response = await request(app).post('/api/v1/auth/login').set('Origin', 'http://localhost:5173').send(credentials);
    assert.equal(response.status, 401);
  }
});

test('current-user endpoint rejects absent and invalid cookies', async () => {
  const absent = await request(app).get('/api/v1/auth/me');
  const invalid = await request(app).get('/api/v1/auth/me').set('Cookie', 'resolvex_auth=invalid-token');
  assert.equal(absent.status, 401);
  assert.equal(invalid.status, 401);
});

test('login, current-user lookup, logout, and CSRF protection behave correctly', async () => {
  const login = await request(app).post('/api/v1/auth/login').set('Origin', 'http://localhost:5173')
    .send({ email: 'riley@example.test', password: 'correct-horse-42' });
  assert.equal(login.status, 200);
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  assert.equal((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).body.data.user.email, 'riley@example.test');
  assert.equal((await request(app).post('/api/v1/auth/logout').set('Cookie', cookie).send({})).status, 403);
  const logout = await request(app).post('/api/v1/auth/logout').set('Cookie', cookie).set('Origin', 'http://localhost:5173').send({});
  assert.equal(logout.status, 200);
  assert.match(logout.headers['set-cookie'][0], /Expires=/i);
  assert.equal((await request(app).post('/api/v1/auth/login').set('Origin', 'http://localhost:5173').send({ email: 'riley@example.test', password: 'bad' })).status, 401);
});

test('admin seed creates only a missing admin and never promotes or resets accounts', async () => {
  assert.equal(await seedAdmin({ email: 'admin@example.test', password: 'admin-password-42' }), 'created');
  const admin = await User.findOne({ email: 'admin@example.test' }).select('+passwordHash');
  const originalHash = admin.passwordHash;
  assert.equal(await seedAdmin({ email: 'ADMIN@example.test', password: 'different-password-42' }), 'unchanged');
  assert.equal((await User.findById(admin.id).select('+passwordHash')).passwordHash, originalHash);
  await User.create({ name: 'Ordinary User', email: 'ordinary@example.test', passwordHash: 'hash', role: 'user' });
  await assert.rejects(seedAdmin({ email: 'ordinary@example.test', password: 'ignored-password' }), /non-admin/);
});

test('role middleware permits admins and rejects regular users', async () => {
  const adminRequest = { user: { role: 'admin' } };
  let passed = false;
  requireRole('admin')(adminRequest, {}, error => { assert.equal(error, undefined); passed = true; });
  assert.equal(passed, true);

  let denied;
  requireRole('admin')({ user: { role: 'user' } }, {}, error => { denied = error; });
  assert.equal(denied.statusCode, 403);
});
