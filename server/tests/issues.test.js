import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let app;
let request;
let User;
let Issue;
let createToken;
let authRateLimiter;

const validIssue = {
  title: 'Broken water fountain',
  description: 'The public water fountain has been leaking since yesterday morning.',
  category: 'water',
  location: 'Central library',
};

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  const [appModule, userModule, issueModule, authModule, limiterModule, supertest] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/User.js'),
    import('../src/models/Issue.js'),
    import('../src/auth/service.js'),
    import('../src/middleware/rateLimiters.js'),
    import('supertest'),
  ]);
  app = appModule.createApp();
  User = userModule.User;
  Issue = issueModule.Issue;
  createToken = authModule.createToken;
  authRateLimiter = limiterModule.authRateLimiter;
  request = supertest.default;
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

beforeEach(async () => {
  await authRateLimiter.resetKey('127.0.0.1');
  await Promise.all([Issue.deleteMany({}), User.deleteMany({})]);
});

async function makeUser({ name = 'Issue Reporter', email = 'reporter@example.test', role = 'user' } = {}) {
  return User.create({ name, email, role, passwordHash: 'test-hash' });
}

function withAuth(user, method, path) {
  const token = createToken(user);
  return request(app)[method](path)
    .set('Cookie', `resolvex_auth=${token}`)
    .set('Origin', 'http://localhost:5173');
}

function createDirectIssue(reporter, overrides = {}) {
  return Issue.create({ ...validIssue, reporter: reporter._id, ...overrides });
}

test('1. authenticated issue creation derives reporter and applies defaults', async () => {
  const user = await makeUser();
  const response = await withAuth(user, 'post', '/api/v1/issues').send(validIssue);
  assert.equal(response.status, 201);
  assert.equal(response.body.data.issue.reporter.name, user.name);
  assert.equal(response.body.data.issue.status, 'open');
  assert.equal(response.body.data.issue.priority, 'medium');
  assert.equal(response.body.data.issue.isDeleted, false);
});

test('2. issue creation without authentication returns 401', async () => {
  const response = await request(app).post('/api/v1/issues').send(validIssue);
  assert.equal(response.status, 401);
});

test('3. issue creation rejects an invalid title', async () => {
  const user = await makeUser();
  const response = await withAuth(user, 'post', '/api/v1/issues').send({ ...validIssue, title: 'Short' });
  assert.equal(response.status, 400);
});

test('4. issue creation rejects an invalid category', async () => {
  const user = await makeUser();
  const response = await withAuth(user, 'post', '/api/v1/issues').send({ ...validIssue, category: 'other-category' });
  assert.equal(response.status, 400);
});

test('5. issue creation rejects missing required fields and mass-assigned identity', async () => {
  const user = await makeUser();
  const missing = await withAuth(user, 'post', '/api/v1/issues').send({ title: validIssue.title });
  const escalated = await withAuth(user, 'post', '/api/v1/issues').send({ ...validIssue, reporter: new mongoose.Types.ObjectId(), role: 'admin' });
  assert.equal(missing.status, 400);
  assert.equal(escalated.status, 400);
});

test('6. public issue listing returns pagination metadata and newest-first order', async () => {
  const reporter = await makeUser();
  const oldIssue = await createDirectIssue(reporter, { title: 'Old broken street light', createdAt: new Date('2025-01-01') });
  const newIssue = await createDirectIssue(reporter, { title: 'New broken street light', createdAt: new Date('2026-01-01') });
  const response = await request(app).get('/api/v1/issues');
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.deepEqual(response.body.data.issues.map(issue => issue._id), [String(newIssue._id), String(oldIssue._id)]);
  assert.deepEqual(response.body.data.pagination, { page: 1, limit: 10, total: 2, pages: 1 });
});

test('7. issue search matches title or description safely', async () => {
  const reporter = await makeUser();
  await createDirectIssue(reporter);
  await createDirectIssue(reporter, { title: 'Damaged sidewalk section', description: 'A surface concern near the community garden that began recently.' });
  const titleMatch = await request(app).get('/api/v1/issues?search=fountain');
  const descriptionMatch = await request(app).get('/api/v1/issues?search=community%20garden');
  const escaped = await request(app).get('/api/v1/issues?search=.*');
  assert.equal(titleMatch.body.data.pagination.total, 1);
  assert.equal(descriptionMatch.body.data.pagination.total, 1);
  assert.equal(escaped.body.data.pagination.total, 0);
});

test('8. issue filters match category, status, priority, and location', async () => {
  const reporter = await makeUser();
  await createDirectIssue(reporter, { category: 'water', status: 'open', priority: 'high', location: 'North Campus Hall' });
  await createDirectIssue(reporter, { category: 'water', status: 'resolved', priority: 'high', location: 'North Campus Annex' });
  await createDirectIssue(reporter, { category: 'electrical', status: 'open', priority: 'high', location: 'North Campus Hall' });
  const response = await request(app).get('/api/v1/issues?category=water&status=open&priority=high&location=campus%20hall');
  assert.equal(response.body.data.pagination.total, 1);
  assert.equal(response.body.data.issues[0].location, 'North Campus Hall');
});

test('9. pagination enforces page size and rejects unknown query parameters', async () => {
  const reporter = await makeUser();
  await Promise.all(Array.from({ length: 3 }, (_, index) => createDirectIssue(reporter, { title: `Issue number ${index} title` })));
  const page = await request(app).get('/api/v1/issues?page=2&limit=2');
  const tooLarge = await request(app).get('/api/v1/issues?limit=51');
  const unknown = await request(app).get('/api/v1/issues?sort=oldest');
  assert.equal(page.body.data.issues.length, 1);
  assert.deepEqual(page.body.data.pagination, { page: 2, limit: 2, total: 3, pages: 2 });
  assert.equal(tooLarge.status, 400);
  assert.equal(unknown.status, 400);
});

test('10. issue details safely populate reporter display name', async () => {
  const reporter = await makeUser({ name: 'Visible Reporter' });
  const issue = await createDirectIssue(reporter);
  const response = await request(app).get(`/api/v1/issues/${issue.id}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.issue.reporter.name, 'Visible Reporter');
  assert.equal(response.body.data.issue.reporter.email, undefined);
  assert.equal(JSON.stringify(response.body).includes('passwordHash'), false);
});

test('11. issue details return 404 for missing issues and 400 for invalid ids', async () => {
  const missing = await request(app).get(`/api/v1/issues/${new mongoose.Types.ObjectId()}`);
  const invalid = await request(app).get('/api/v1/issues/not-an-object-id');
  assert.equal(missing.status, 404);
  assert.equal(invalid.status, 400);
});

test('12. an owner can edit their own open issue', async () => {
  const user = await makeUser();
  const issue = await createDirectIssue(user);
  const response = await withAuth(user, 'patch', `/api/v1/issues/${issue.id}`).send({ title: 'Updated water fountain issue' });
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.equal(response.body.data.issue.title, 'Updated water fountain issue');
});

test('13. a user cannot edit another reporter issue', async () => {
  const owner = await makeUser();
  const other = await makeUser({ name: 'Other Reporter', email: 'other@example.test' });
  const issue = await createDirectIssue(owner);
  const response = await withAuth(other, 'patch', `/api/v1/issues/${issue.id}`).send({ title: 'Unauthorized issue update' });
  assert.equal(response.status, 403, JSON.stringify(response.body));
});

test('14. a regular user cannot modify status or other protected fields', async () => {
  const user = await makeUser();
  const issue = await createDirectIssue(user);
  const response = await withAuth(user, 'patch', `/api/v1/issues/${issue.id}`).send({ status: 'resolved' });
  assert.equal(response.status, 400);
  assert.equal((await Issue.findById(issue.id)).status, 'open');
});

test('15. owner deletion is soft and records deletedAt', async () => {
  const user = await makeUser();
  const issue = await createDirectIssue(user);
  const response = await withAuth(user, 'delete', `/api/v1/issues/${issue.id}`).send();
  const stored = await Issue.findById(issue.id);
  assert.equal(response.status, 200);
  assert.equal(stored.isDeleted, true);
  assert.ok(stored.deletedAt instanceof Date);
});

test('16. soft-deleted issues are absent from list and detail queries', async () => {
  const reporter = await makeUser();
  const issue = await createDirectIssue(reporter, { isDeleted: true, deletedAt: new Date() });
  const list = await request(app).get('/api/v1/issues');
  const detail = await request(app).get(`/api/v1/issues/${issue.id}`);
  assert.equal(list.body.data.pagination.total, 0);
  assert.equal(detail.status, 404);
  assert.ok(await Issue.exists({ _id: issue.id }));
});

test('17. admins can access and moderate issues owned by another user', async () => {
  const owner = await makeUser();
  const admin = await makeUser({ name: 'Issue Admin', email: 'admin@example.test', role: 'admin' });
  const issue = await createDirectIssue(owner);
  const detail = await withAuth(admin, 'get', `/api/v1/issues/${issue.id}`);
  const update = await withAuth(admin, 'patch', `/api/v1/issues/${issue.id}`).send({ priority: 'urgent', status: 'under_review' });
  assert.equal(detail.status, 200);
  assert.equal(update.status, 200);
  assert.equal(update.body.data.issue.priority, 'urgent');
  assert.equal(update.body.data.issue.status, 'under_review');
});
