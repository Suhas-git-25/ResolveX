import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/resolvex-test';
const [{ createApp }, { default: request }] = await Promise.all([
  import('../src/app.js'),
  import('supertest'),
]);

test('health route exposes safe API and database status metadata', async () => {
  const app = createApp({ getDatabaseStatus: () => 'connected' });
  const response = await request(app).get('/api/v1/health');

  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(response.body).sort(), ['api', 'database', 'status', 'success', 'timestamp', 'uptime']);
  assert.equal(response.body.api, 'ok');
  assert.equal(response.body.database, 'connected');
  assert.equal(response.body.success, true);
  assert.equal(Number.isNaN(Date.parse(response.body.timestamp)), false);
  assert.equal(typeof response.body.uptime, 'number');
  assert.equal(JSON.stringify(response.body).includes('mongodb://'), false);
});

test('health route returns 503 with a safe payload while the database is disconnected', async () => {
  const app = createApp({ getDatabaseStatus: () => 'disconnected' });
  const response = await request(app).get('/api/v1/health');

  assert.equal(response.status, 503);
  assert.equal(response.body.api, 'ok');
  assert.equal(response.body.status, 'unavailable');
  assert.equal(response.body.database, 'disconnected');
  assert.equal(response.body.success, false);
  assert.equal(JSON.stringify(response.body).includes('error'), false);
});

test('unknown API routes return a consistent 404 response', async () => {
  const app = createApp({ getDatabaseStatus: () => 'connected' });
  const response = await request(app).get('/api/v1/not-a-route');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { success: false, message: 'Route not found' });
});
