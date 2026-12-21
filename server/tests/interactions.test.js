import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let app;
let request;
let User;
let Issue;
let IssueVote;
let Comment;
let ActivityLog;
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
  const [appModule, userModule, issueModule, voteModule, commentModule, activityModule, authModule, limiterModule, supertest] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/User.js'),
    import('../src/models/Issue.js'),
    import('../src/models/IssueVote.js'),
    import('../src/models/Comment.js'),
    import('../src/models/ActivityLog.js'),
    import('../src/auth/service.js'),
    import('../src/middleware/rateLimiters.js'),
    import('supertest'),
  ]);
  app = appModule.createApp();
  User = userModule.User;
  Issue = issueModule.Issue;
  IssueVote = voteModule.IssueVote;
  Comment = commentModule.Comment;
  ActivityLog = activityModule.ActivityLog;
  createToken = authModule.createToken;
  authRateLimiter = limiterModule.authRateLimiter;
  request = supertest.default;
  await mongoose.connect(mongod.getUri());
  await Promise.all([IssueVote.init(), ActivityLog.init()]);
});

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

beforeEach(async () => {
  await authRateLimiter.resetKey('127.0.0.1');
  await Promise.all([Issue.deleteMany({}), IssueVote.deleteMany({}), Comment.deleteMany({}), ActivityLog.deleteMany({}), User.deleteMany({})]);
});

async function makeUser({ name = 'Community Member', email = 'member@example.test', role = 'user' } = {}) {
  return User.create({ name, email, role, passwordHash: 'test-hash' });
}

function authenticated(user, method, path) {
  return request(app)[method](path)
    .set('Cookie', `resolvex_auth=${createToken(user)}`)
    .set('Origin', 'http://localhost:5173');
}

async function makeIssue(user, overrides = {}) {
  return Issue.create({ ...validIssue, reporter: user._id, ...overrides });
}

async function createIssueThroughApi(user) {
  const response = await authenticated(user, 'post', '/api/v1/issues').send(validIssue);
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return response.body.data.issue;
}

test('1. a user can vote once and gets the server vote state', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  const vote = await authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({});
  const state = await authenticated(user, 'get', `/api/v1/issues/${issue.id}/votes`);
  assert.equal(vote.status, 200);
  assert.deepEqual(vote.body.data, { count: 1, voted: true });
  assert.deepEqual(state.body.data, { count: 1, voted: true });
});

test('2. a repeated vote toggles the vote off', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  await authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({});
  const removed = await authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({});
  assert.deepEqual(removed.body.data, { count: 0, voted: false });
});

test('3. the compound unique index prevents duplicate votes', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  await IssueVote.create({ issue: issue._id, user: user._id });
  await assert.rejects(IssueVote.create({ issue: issue._id, user: user._id }), error => error.code === 11000);
});

test('4. concurrent vote requests never create duplicate vote documents', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  const responses = await Promise.all([
    authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({}),
    authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({}),
  ]);
  assert.ok(responses.every(response => response.status === 200));
  assert.ok(await IssueVote.countDocuments({ issue: issue._id, user: user._id }) <= 1);
  for (const response of responses) assert.ok(response.body.data.count <= 1);
});

test('5. voting requires authentication', async () => {
  const owner = await makeUser();
  const issue = await makeIssue(owner);
  assert.equal((await request(app).post(`/api/v1/issues/${issue.id}/vote`).send({})).status, 401);
});

test('6. deleted issues reject votes and vote-state reads', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user, { isDeleted: true, deletedAt: new Date() });
  assert.equal((await authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({})).status, 404);
  assert.equal((await authenticated(user, 'get', `/api/v1/issues/${issue.id}/votes`)).status, 404);
});

test('7. public comments return the safe author name and timestamp', async () => {
  const author = await makeUser({ name: 'Comment Writer' });
  const issue = await makeIssue(author);
  const response = await authenticated(author, 'post', `/api/v1/issues/${issue.id}/comments`).send({ body: 'The leak has spread to the floor.' });
  assert.equal(response.status, 201);
  assert.equal(response.body.data.comment.author.name, 'Comment Writer');
  assert.equal(response.body.data.comment.body, 'The leak has spread to the floor.');
  assert.ok(response.body.data.comment.createdAt);
});

test('8. empty and whitespace-only comments are rejected', async () => {
  const author = await makeUser();
  const issue = await makeIssue(author);
  for (const body of ['', '   ']) {
    const response = await authenticated(author, 'post', `/api/v1/issues/${issue.id}/comments`).send({ body });
    assert.equal(response.status, 400);
  }
});

test('9. comments over 800 characters are rejected', async () => {
  const author = await makeUser();
  const issue = await makeIssue(author);
  const response = await authenticated(author, 'post', `/api/v1/issues/${issue.id}/comments`).send({ body: 'x'.repeat(801) });
  assert.equal(response.status, 400);
});

test('10. comment creation requires authentication', async () => {
  const owner = await makeUser();
  const issue = await makeIssue(owner);
  assert.equal((await request(app).post(`/api/v1/issues/${issue.id}/comments`).send({ body: 'A valid comment body.' })).status, 401);
});

test('11. a comment author can delete their comment', async () => {
  const author = await makeUser();
  const issue = await makeIssue(author);
  const comment = await Comment.create({ issue: issue._id, author: author._id, body: 'Please inspect this location.' });
  const response = await authenticated(author, 'delete', `/api/v1/comments/${comment.id}`).send({});
  assert.equal(response.status, 200);
  assert.equal(await Comment.exists({ _id: comment._id }), null);
});

test('12. another user cannot delete a comment', async () => {
  const author = await makeUser();
  const other = await makeUser({ email: 'other@example.test' });
  const issue = await makeIssue(author);
  const comment = await Comment.create({ issue: issue._id, author: author._id, body: 'Please inspect this location.' });
  const response = await authenticated(other, 'delete', `/api/v1/comments/${comment.id}`).send({});
  assert.equal(response.status, 403);
  assert.ok(await Comment.exists({ _id: comment._id }));
});

test('13. an admin can moderate another user comment', async () => {
  const author = await makeUser();
  const admin = await makeUser({ name: 'Moderator', email: 'admin@example.test', role: 'admin' });
  const issue = await makeIssue(author);
  const comment = await Comment.create({ issue: issue._id, author: author._id, body: 'Please inspect this location.' });
  assert.equal((await authenticated(admin, 'delete', `/api/v1/comments/${comment.id}`).send({})).status, 200);
});

test('14. deleted issues reject comment creation and listing', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user, { isDeleted: true, deletedAt: new Date() });
  assert.equal((await authenticated(user, 'post', `/api/v1/issues/${issue.id}/comments`).send({ body: 'This should not post.' })).status, 404);
  assert.equal((await request(app).get(`/api/v1/issues/${issue.id}/comments`)).status, 404);
});

test('15. normal comment reads hide internal comments and public creation rejects visibility', async () => {
  const author = await makeUser();
  const issue = await makeIssue(author);
  await Comment.create({ issue: issue._id, author: author._id, body: 'Public note.', visibility: 'public' });
  await Comment.create({ issue: issue._id, author: author._id, body: 'Internal note.', visibility: 'internal' });
  const list = await request(app).get(`/api/v1/issues/${issue.id}/comments`);
  const attempt = await authenticated(author, 'post', `/api/v1/issues/${issue.id}/comments`).send({ body: 'Try setting internal.', visibility: 'internal' });
  assert.equal(list.body.data.comments.length, 1);
  assert.equal(list.body.data.comments[0].body, 'Public note.');
  assert.equal(attempt.status, 400);
});

test('16. issue creation writes a single created activity record', async () => {
  const user = await makeUser();
  const issue = await createIssueThroughApi(user);
  const activity = await ActivityLog.find({ issue: issue._id });
  assert.equal(activity.length, 1);
  assert.equal(activity[0].action, 'created');
  assert.equal(String(activity[0].actor), String(user._id));
});

test('17. votes add voted and vote_removed activity only on actual state changes', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  await authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({});
  await authenticated(user, 'post', `/api/v1/issues/${issue.id}/vote`).send({});
  const events = await ActivityLog.find({ issue: issue._id }).sort({ createdAt: 1, _id: 1 });
  assert.deepEqual(events.map(event => event.action), ['voted', 'vote_removed']);
});

test('18. a comment creates one server-authored commented activity', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  await authenticated(user, 'post', `/api/v1/issues/${issue.id}/comments`).send({ body: 'A public comment for the activity timeline.' });
  const event = await ActivityLog.findOne({ issue: issue._id });
  assert.equal(event.action, 'commented');
  assert.equal(event.message, 'Comment added');
  assert.equal(String(event.actor), String(user._id));
});

test('19. activity is returned chronologically with safe actor information', async () => {
  const user = await makeUser({ name: 'Timeline Author' });
  const issue = await createIssueThroughApi(user);
  await authenticated(user, 'patch', `/api/v1/issues/${issue._id}`).send({ title: 'Updated issue title' });
  await authenticated(user, 'post', `/api/v1/issues/${issue._id}/comments`).send({ body: 'A note for the activity timeline.' });
  const response = await authenticated(user, 'get', `/api/v1/issues/${issue._id}/activity`);
  const activities = response.body.data.activities;
  assert.deepEqual(activities.map(event => event.action), ['created', 'updated', 'commented']);
  assert.ok(activities.every(event => event.actor.name === 'Timeline Author'));
  assert.ok(activities.every((event, index) => index === 0 || new Date(activities[index - 1].createdAt) <= new Date(event.createdAt)));
});

test('20. activity access requires authentication', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  assert.equal((await request(app).get(`/api/v1/issues/${issue.id}/activity`)).status, 401);
});

test('21. activity has no public create, update, or delete endpoints', async () => {
  const user = await makeUser();
  const issue = await makeIssue(user);
  const event = await ActivityLog.create({ issue: issue._id, actor: user._id, action: 'created', message: 'Issue reported' });
  const patch = await authenticated(user, 'patch', `/api/v1/issues/${issue.id}/activity/${event.id}`).send({ message: 'Forged' });
  const deleteResponse = await authenticated(user, 'delete', `/api/v1/issues/${issue.id}/activity/${event.id}`).send({});
  const createResponse = await authenticated(user, 'post', `/api/v1/issues/${issue.id}/activity`).send({ actor: user.id, action: 'voted', message: 'Forged' });
  assert.equal(patch.status, 404);
  assert.equal(deleteResponse.status, 404);
  assert.equal(createResponse.status, 404);
  assert.equal((await ActivityLog.findById(event.id)).message, 'Issue reported');
});
