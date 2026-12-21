import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

const origin = 'http://localhost:5173';
let mongod;
let app;
let User;
let Issue;
let Comment;
let IssueVote;
let ActivityLog;
let seedAdmin;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.JWT_SECRET = 'phase5-integration-test-secret-with-32-plus-chars';
  process.env.CLIENT_ORIGIN = origin;
  process.env.NODE_ENV = 'test';
  const [appModule, userModule, issueModule, commentModule, voteModule, activityModule, seedModule] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/User.js'),
    import('../src/models/Issue.js'),
    import('../src/models/Comment.js'),
    import('../src/models/IssueVote.js'),
    import('../src/models/ActivityLog.js'),
    import('../scripts/seedAdmin.js'),
  ]);
  app = appModule.default;
  User = userModule.User;
  Issue = issueModule.Issue;
  Comment = commentModule.Comment;
  IssueVote = voteModule.IssueVote;
  ActivityLog = activityModule.ActivityLog;
  seedAdmin = seedModule.seedAdmin;
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Issue.deleteMany({}),
    Comment.deleteMany({}),
    IssueVote.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

test('full user workflow (register -> login -> browse -> create -> view -> vote -> comment -> activity -> edit -> logout) and admin workflow (login -> dashboard -> list/filter -> status -> priority -> assign -> comments/activity -> verify)', async () => {
  // 1. Seed admin (never registers publicly)
  const adminEmail = 'admin@resolvex.test';
  const adminPassword = 'AdminPassword123!';
  assert.equal(await seedAdmin({ email: adminEmail, password: adminPassword }), 'created');

  // --- USER WORKFLOW ---
  const userAgent = request.agent(app);

  // 1. Register
  const reg = await userAgent
    .post('/api/v1/auth/register')
    .set('Origin', origin)
    .send({ name: 'Maya Resident', email: 'maya@resolvex.test', password: 'Password123!' });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.data.user.role, 'user');
  assert.equal(Object.hasOwn(reg.body.data.user, 'passwordHash'), false);

  // Logout & 2. Log in
  assert.equal((await userAgent.post('/api/v1/auth/logout').set('Origin', origin)).status, 200);
  const login = await userAgent
    .post('/api/v1/auth/login')
    .set('Origin', origin)
    .send({ email: 'maya@resolvex.test', password: 'Password123!' });
  assert.equal(login.status, 200);

  // 3. View issue feed
  const feedBefore = await userAgent.get('/api/v1/issues');
  assert.equal(feedBefore.status, 200);
  assert.equal(feedBefore.body.data.issues.length, 0);

  // 4. Create an issue
  const created = await userAgent
    .post('/api/v1/issues')
    .set('Origin', origin)
    .send({
      title: 'Broken footpath tiles outside Library',
      description: 'Several loose tiles near the north entrance pose a tripping hazard during busy hours.',
      category: 'infrastructure',
      location: 'Central Library North Entrance',
    });
  assert.equal(created.status, 201);
  const issueId = created.body.data.issue._id;

  // 5. Open issue details
  const detail = await userAgent.get(`/api/v1/issues/${issueId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.issue.status, 'open');

  // 6. Vote on the issue
  const voted = await userAgent.post(`/api/v1/issues/${issueId}/vote`).set('Origin', origin);
  assert.equal(voted.status, 200);
  assert.deepEqual(voted.body.data, { count: 1, voted: true });

  // 7. Add a comment
  const commented = await userAgent
    .post(`/api/v1/issues/${issueId}/comments`)
    .set('Origin', origin)
    .send({ body: 'Someone almost tripped here this morning.' });
  assert.equal(commented.status, 201);

  // 8. View activity timeline
  const activity = await userAgent.get(`/api/v1/issues/${issueId}/activity`);
  assert.equal(activity.status, 200);
  assert.deepEqual(activity.body.data.activities.map(item => item.action), ['created', 'voted', 'commented']);

  // 9. Edit eligible open issue
  const edited = await userAgent
    .patch(`/api/v1/issues/${issueId}`)
    .set('Origin', origin)
    .send({ location: 'Central Library Main Steps' });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.data.issue.location, 'Central Library Main Steps');

  // Unauthorized check: user cannot hit admin dashboard or change status
  assert.equal((await userAgent.get('/api/v1/admin/dashboard')).status, 403);
  assert.equal(
    (await userAgent.patch(`/api/v1/admin/issues/${issueId}/status`).set('Origin', origin).send({ status: 'under_review' })).status,
    403,
  );

  // 10. Log out
  assert.equal((await userAgent.post('/api/v1/auth/logout').set('Origin', origin)).status, 200);
  assert.equal((await userAgent.get('/api/v1/auth/me')).status, 401);

  // --- ADMIN WORKFLOW ---
  const adminAgent = request.agent(app);

  // 1. Log in as admin
  const adminLogin = await adminAgent
    .post('/api/v1/auth/login')
    .set('Origin', origin)
    .send({ email: adminEmail, password: adminPassword });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.data.user.role, 'admin');

  // 2 & 3. Open dashboard & verify real stats
  const dashboard = await adminAgent.get('/api/v1/admin/dashboard');
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.body.data.summary.total, 1);
  assert.equal(dashboard.body.data.summary.open, 1);

  // 4 & 5. Browse, search, filter reported issues
  const list = await adminAgent.get('/api/v1/admin/issues?category=infrastructure&search=footpath&sort=priority');
  assert.equal(list.status, 200);
  assert.equal(list.body.data.issues.length, 1);

  // 6. Update status cleanly (invalid jump rejected first)
  assert.equal(
    (await adminAgent.patch(`/api/v1/admin/issues/${issueId}/status`).set('Origin', origin).send({ status: 'resolved' })).status,
    400,
  );
  assert.equal(
    (await adminAgent.patch(`/api/v1/admin/issues/${issueId}/status`).set('Origin', origin).send({ status: 'under_review' })).status,
    200,
  );
  assert.equal(
    (await adminAgent.patch(`/api/v1/admin/issues/${issueId}/status`).set('Origin', origin).send({ status: 'in_progress' })).status,
    200,
  );

  // 7. Change priority
  const prio = await adminAgent
    .patch(`/api/v1/admin/issues/${issueId}/priority`)
    .set('Origin', origin)
    .send({ priority: 'high' });
  assert.equal(prio.status, 200);
  assert.equal(prio.body.data.issue.priority, 'high');

  // 8. Assign issue and department
  const assign = await adminAgent
    .patch(`/api/v1/admin/issues/${issueId}/assign`)
    .set('Origin', origin)
    .send({ assignedTo: adminLogin.body.data.user.id, department: 'Facilities' });
  assert.equal(assign.status, 200);
  assert.equal(assign.body.data.issue.department, 'Facilities');

  // 9. Review comments & activity
  const comments = await adminAgent.get(`/api/v1/issues/${issueId}/comments`);
  assert.equal(comments.status, 200);
  assert.equal(comments.body.data.comments.length, 1);

  const finalActivity = await adminAgent.get(`/api/v1/issues/${issueId}/activity`);
  assert.equal(finalActivity.status, 200);
  const actions = finalActivity.body.data.activities.map(item => item.action);
  assert.ok(actions.includes('status_changed'));
  assert.ok(actions.includes('priority_changed'));
  assert.ok(actions.includes('assigned'));

  // 10. Resolve and verify dashboard reflects updated state
  assert.equal(
    (await adminAgent.patch(`/api/v1/admin/issues/${issueId}/status`).set('Origin', origin).send({ status: 'resolved' })).status,
    200,
  );
  const updatedDashboard = await adminAgent.get('/api/v1/admin/dashboard');
  assert.equal(updatedDashboard.body.data.summary.resolved, 1);
  assert.equal(updatedDashboard.body.data.summary.open, 0);
  assert.equal(updatedDashboard.body.data.summary.highAndUrgent, 1);
  assert.equal(updatedDashboard.body.data.recentlyResolved[0]._id, issueId);
});

test('security checks: rejects oversized JSON payloads and returns specific auth validation messages', async () => {
  const hugeBody = { name: 'A'.repeat(120 * 1024), email: 'big@example.com', password: 'Password123!' };
  const oversized = await request(app)
    .post('/api/v1/auth/register')
    .set('Origin', origin)
    .send(hugeBody);
  assert.equal(oversized.status, 413);

  const badReg = await request(app)
    .post('/api/v1/auth/register')
    .set('Origin', origin)
    .send({ name: 'A', email: 'not-an-email', password: '123' });
  assert.equal(badReg.status, 400);
  assert.notEqual(badReg.body.message, 'Request validation failed');
});
