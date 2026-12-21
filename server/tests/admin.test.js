import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';

const origin = 'http://localhost:5173';
let mongod;
let app;
let AUTH_COOKIE;
let ActivityLog;
let Issue;
let User;
let createToken;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.JWT_SECRET = 'admin-test-secret-with-at-least-32-characters';
  process.env.CLIENT_ORIGIN = origin;
  process.env.NODE_ENV = 'test';
  const [appModule, cookieModule, activityModule, issueModule, userModule, authService] = await Promise.all([
    import('../src/app.js'),
    import('../src/auth/cookies.js'),
    import('../src/models/ActivityLog.js'),
    import('../src/models/Issue.js'),
    import('../src/models/User.js'),
    import('../src/auth/service.js'),
  ]);
  app = appModule.default;
  AUTH_COOKIE = cookieModule.AUTH_COOKIE;
  ActivityLog = activityModule.ActivityLog;
  Issue = issueModule.Issue;
  User = userModule.User;
  createToken = authService.createToken;
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Issue.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

async function createUser(role = 'user', suffix = '1') {
  return User.create({
    name: `${role} ${suffix}`,
    email: `${role}${suffix}@example.com`,
    passwordHash: await bcrypt.hash('Password123!', 4),
    role,
  });
}

function withAuth(user, method, path) {
  const token = createToken(user);
  const req = request(app)[method](path).set('Cookie', `${AUTH_COOKIE}=${token}`);
  return method === 'get' ? req : req.set('Origin', origin);
}

async function createIssueDoc(reporter, overrides = {}) {
  return Issue.create({
    title: overrides.title ?? 'Broken streetlight near main gate',
    description: overrides.description ?? 'The streetlight outside the main entrance has been out for three days.',
    category: overrides.category ?? 'electrical',
    location: overrides.location ?? 'Main gate',
    status: overrides.status ?? 'open',
    priority: overrides.priority ?? 'medium',
    reporter: reporter._id,
    assignedTo: overrides.assignedTo ?? null,
    department: overrides.department ?? null,
    resolvedAt: overrides.resolvedAt ?? null,
    isDeleted: overrides.isDeleted ?? false,
    deletedAt: overrides.isDeleted ? new Date() : null,
  });
}

test('1. admin dashboard returns accurate real database statistics and excludes soft-deleted issues', async () => {
  const admin = await createUser('admin', 'dash');
  const reporter = await createUser('user', 'rep');
  const resolvedOld = new Date('2026-01-01T10:00:00.000Z');
  const resolvedNew = new Date('2026-01-02T10:00:00.000Z');

  await Promise.all([
    createIssueDoc(reporter, { title: 'Open water leak in block A', category: 'water', status: 'open', priority: 'low' }),
    createIssueDoc(reporter, { title: 'Review network outage hall B', category: 'network', status: 'under_review', priority: 'high' }),
    createIssueDoc(reporter, { title: 'Fixing electrical panel C', category: 'electrical', status: 'in_progress', priority: 'urgent' }),
    createIssueDoc(reporter, { title: 'Resolved older safety sign', category: 'safety', status: 'resolved', priority: 'medium', resolvedAt: resolvedOld }),
    createIssueDoc(reporter, { title: 'Resolved newer road pothole', category: 'infrastructure', status: 'resolved', priority: 'high', resolvedAt: resolvedNew }),
    createIssueDoc(reporter, { title: 'Rejected duplicate cleaning', category: 'cleanliness', status: 'rejected', priority: 'low' }),
    createIssueDoc(reporter, { title: 'Deleted issue must be excluded', status: 'open', priority: 'urgent', isDeleted: true }),
  ]);

  const response = await withAuth(admin, 'get', '/api/v1/admin/dashboard');
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const { summary, breakdowns, recentlyReported, recentlyResolved } = response.body.data;
  assert.deepEqual(summary, {
    total: 6,
    open: 1,
    underReview: 1,
    inProgress: 1,
    resolved: 2,
    rejected: 1,
    highAndUrgent: 3,
  });
  assert.equal(breakdowns.byStatus.resolved, 2);
  assert.equal(breakdowns.byPriority.urgent, 1);
  assert.equal(breakdowns.byCategory.water, 1);
  assert.equal(recentlyReported.length, 5);
  assert.equal(recentlyResolved.length, 2);
  assert.equal(recentlyResolved[0].title, 'Resolved newer road pothole');
});

test('2. unauthenticated requests get 401 and normal users get 403 on all admin endpoints', async () => {
  const user = await createUser('user', 'norm');
  const fakeId = new mongoose.Types.ObjectId().toString();

  const endpoints = [
    ['get', '/api/v1/admin/dashboard'],
    ['get', '/api/v1/admin/issues'],
    ['get', `/api/v1/admin/issues/${fakeId}`],
    ['patch', `/api/v1/admin/issues/${fakeId}/status`, { status: 'under_review' }],
    ['patch', `/api/v1/admin/issues/${fakeId}/priority`, { priority: 'high' }],
    ['patch', `/api/v1/admin/issues/${fakeId}/assign`, { assignedTo: null }],
    ['patch', `/api/v1/admin/issues/${fakeId}/department`, { department: 'IT' }],
    ['get', '/api/v1/admin/users'],
  ];

  for (const [method, path, body] of endpoints) {
    const unauthReq = request(app)[method](path);
    if (method !== 'get') unauthReq.set('Origin', origin).send(body);
    assert.equal((await unauthReq).status, 401, `Expected 401 for unauth ${method.toUpperCase()} ${path}`);

    const userReq = withAuth(user, method, path);
    if (body) userReq.send(body);
    assert.equal((await userReq).status, 403, `Expected 403 for user ${method.toUpperCase()} ${path}`);
  }
});

test('3. administrators can retrieve, search, filter by department, sort by priority, and paginate issues', async () => {
  const admin = await createUser('admin', 'list');
  const reporter = await createUser('user', 'rlist');
  const assignee = await createUser('user', 'staff');

  await createIssueDoc(reporter, { title: 'Low priority gate hinge', department: 'Facilities', priority: 'low', status: 'open' });
  await createIssueDoc(reporter, { title: 'Urgent firewall outage', department: 'IT Support', priority: 'urgent', status: 'in_progress', assignedTo: assignee._id });
  await createIssueDoc(reporter, { title: 'High priority router fault', department: 'IT Support', priority: 'high', status: 'open' });

  const sorted = await withAuth(admin, 'get', '/api/v1/admin/issues?sort=priority&limit=2&page=1');
  assert.equal(sorted.status, 200, JSON.stringify(sorted.body));
  assert.equal(sorted.body.data.pagination.total, 3);
  assert.equal(sorted.body.data.pagination.pages, 2);
  assert.equal(sorted.body.data.issues[0].priority, 'urgent');
  assert.equal(sorted.body.data.issues[0].assignedTo.name, assignee.name);
  assert.equal(sorted.body.data.issues[1].priority, 'high');

  const deptFiltered = await withAuth(admin, 'get', '/api/v1/admin/issues?department=IT%20Support&search=firewall');
  assert.equal(deptFiltered.status, 200);
  assert.equal(deptFiltered.body.data.issues.length, 1);
  assert.equal(deptFiltered.body.data.issues[0].title, 'Urgent firewall outage');
});

test('4 & 10. administrators can update status through valid transitions, manage resolvedAt, and log activity', async () => {
  const admin = await createUser('admin', 'stat');
  const reporter = await createUser('user', 'rstat');
  const issue = await createIssueDoc(reporter, { status: 'open' });

  const r1 = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/status`).send({ status: 'under_review' });
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  assert.equal(r1.body.data.issue.status, 'under_review');

  const r2 = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/status`).send({ status: 'in_progress' });
  assert.equal(r2.status, 200);

  const r3 = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/status`).send({ status: 'resolved' });
  assert.equal(r3.status, 200);
  assert.ok(r3.body.data.issue.resolvedAt, 'resolvedAt should be set when resolved');

  const r4 = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/status`).send({ status: 'in_progress' });
  assert.equal(r4.status, 200);
  assert.equal(r4.body.data.issue.resolvedAt, null, 'resolvedAt should clear when reopened');

  const logs = await ActivityLog.find({ issue: issue._id, action: 'status_changed' }).sort({ createdAt: 1, _id: 1 }).lean();
  assert.equal(logs.length, 4);
  assert.deepEqual(logs[0].changes.status, { from: 'open', to: 'under_review' });
  assert.deepEqual(logs[2].changes.status, { from: 'in_progress', to: 'resolved' });
  assert.equal(String(logs[2].actor), String(admin._id));
  assert.match(logs[2].message, /in progress.*resolved/i);
});

test('5. invalid status transitions are rejected on both admin endpoint and generic issue PATCH', async () => {
  const admin = await createUser('admin', 'inv');
  const reporter = await createUser('user', 'rinv');
  const issue = await createIssueDoc(reporter, { status: 'open' });

  const directJump = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/status`).send({ status: 'resolved' });
  assert.equal(directJump.status, 400);
  assert.match(directJump.body.message, /Invalid status transition/);

  const bypassAttempt = await withAuth(admin, 'patch', `/api/v1/issues/${issue.id}`).send({ status: 'in_progress' });
  assert.equal(bypassAttempt.status, 400);
  assert.match(bypassAttempt.body.message, /Invalid status transition/);

  assert.equal((await Issue.findById(issue.id)).status, 'open');
  assert.equal(await ActivityLog.countDocuments({ issue: issue._id, action: 'status_changed' }), 0);
});

test('6. administrators can update priority and record priority activity', async () => {
  const admin = await createUser('admin', 'prio');
  const reporter = await createUser('user', 'rprio');
  const issue = await createIssueDoc(reporter, { priority: 'low' });

  const response = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/priority`).send({ priority: 'urgent' });
  assert.equal(response.status, 200);
  assert.equal(response.body.data.issue.priority, 'urgent');

  const log = await ActivityLog.findOne({ issue: issue._id, action: 'priority_changed' }).lean();
  assert.ok(log);
  assert.deepEqual(log.changes.priority, { from: 'low', to: 'urgent' });
  assert.equal(String(log.actor), String(admin._id));
});

test('7 & 9. administrators can assign, reassign, unassign, and update department with activity logs', async () => {
  const admin = await createUser('admin', 'asgn');
  const reporter = await createUser('user', 'rasgn');
  const staffA = await createUser('user', 'staffa');
  const staffB = await createUser('user', 'staffb');
  const issue = await createIssueDoc(reporter);

  const assignA = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/assign`).send({
    assignedTo: staffA.id,
    department: 'Electrical',
  });
  assert.equal(assignA.status, 200);
  assert.equal(String(assignA.body.data.issue.assignedTo._id), staffA.id);
  assert.equal(assignA.body.data.issue.department, 'Electrical');

  const assignB = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/assign`).send({ assignedTo: staffB.id });
  assert.equal(assignB.status, 200);
  assert.equal(String(assignB.body.data.issue.assignedTo._id), staffB.id);

  const unassign = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/assign`).send({ assignedTo: null });
  assert.equal(unassign.status, 200);
  assert.equal(unassign.body.data.issue.assignedTo, null);

  const deptUpdate = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/department`).send({ department: 'Facilities' });
  assert.equal(deptUpdate.status, 200);
  assert.equal(deptUpdate.body.data.issue.department, 'Facilities');

  const logs = await ActivityLog.find({ issue: issue._id, action: 'assigned' }).sort({ createdAt: 1, _id: 1 }).lean();
  assert.equal(logs.length, 4);
  assert.deepEqual(logs[0].changes.assignee, { from: 'Unassigned', to: staffA.name });
  assert.deepEqual(logs[1].changes.assignee, { from: staffA.name, to: staffB.name });
  assert.deepEqual(logs[2].changes.assignee, { from: staffB.name, to: 'Unassigned' });
  assert.deepEqual(logs[3].changes.department, { from: 'Electrical', to: 'Facilities' });
});

test('8. invalid assigned user IDs and nonexistent users are rejected cleanly', async () => {
  const admin = await createUser('admin', 'badu');
  const reporter = await createUser('user', 'rbadu');
  const issue = await createIssueDoc(reporter);
  const missingUserId = new mongoose.Types.ObjectId().toString();

  const malformed = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/assign`).send({ assignedTo: 'not-an-id' });
  assert.equal(malformed.status, 400);

  const nonexistent = await withAuth(admin, 'patch', `/api/v1/admin/issues/${issue.id}/assign`).send({ assignedTo: missingUserId });
  assert.equal(nonexistent.status, 400);
  assert.match(nonexistent.body.message, /does not exist/i);

  assert.equal((await Issue.findById(issue.id)).assignedTo, null);
});

test('admin users directory returns safe fields without passwordHash', async () => {
  const admin = await createUser('admin', 'dir');
  await createUser('user', 'diru');

  const response = await withAuth(admin, 'get', '/api/v1/admin/users');
  assert.equal(response.status, 200);
  assert.equal(response.body.data.users.length, 2);
  for (const entry of response.body.data.users) {
    assert.ok(entry.name);
    assert.ok(entry.email);
    assert.ok(entry.role);
    assert.equal(Object.hasOwn(entry, 'passwordHash'), false);
    assert.equal(Object.hasOwn(entry, 'password'), false);
  }
});
