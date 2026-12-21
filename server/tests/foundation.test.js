import test from 'node:test';
import assert from 'node:assert/strict';
import { validateClientOrigin, validateMongoUri, validatePort } from '../src/config/validation.js';
import { healthResponse } from '../src/controllers/healthResponse.js';

test('accepts MongoDB connection URLs with supported protocols', () => {
  assert.equal(validateMongoUri('mongodb://127.0.0.1:27017/resolve_x'), 'mongodb://127.0.0.1:27017/resolve_x');
  assert.equal(validateMongoUri('mongodb+srv://cluster.example.test/resolve_x'), 'mongodb+srv://cluster.example.test/resolve_x');
  assert.equal(validateMongoUri('mongodb+srv://user:pass%40word@cluster.example.test/resolve_x'), 'mongodb+srv://user:pass%40word@cluster.example.test/resolve_x');
});

test('rejects missing, malformed, or non-MongoDB connection URLs', () => {
  assert.throws(() => validateMongoUri(undefined), /MONGODB_URI is required/);
  assert.throws(() => validateMongoUri('not a url'), /valid MongoDB connection URL/);
  assert.throws(() => validateMongoUri('https://example.test/db'), /mongodb:\/\/ or mongodb\+srv:\/\//);
  assert.throws(() => validateMongoUri('mongodb:///missing-host'), /include a host/);
  assert.throws(() => validateMongoUri('mongodb+srv://user:pass@word@cluster.example.test/'), /unencoded "@"/);
  assert.throws(() => validateMongoUri('mongodb+srv://user:<password>@cluster.example.test/'), /"<" or ">"/);
});

test('accepts only valid TCP port numbers', () => {
  assert.equal(validatePort('5000'), 5000);
  assert.equal(validatePort(65535), 65535);
  for (const invalid of ['0', '-1', '65536', '5000.5', 'not-a-number']) {
    assert.throws(() => validatePort(invalid), /PORT must be an integer/);
  }
});

test('reports database availability with matching health status and HTTP code', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z');
  const connected = healthResponse('connected', { now, uptime: 2 });
  assert.deepEqual(connected, {
    statusCode: 200,
    body: {
      success: true,
      api: 'ok',
      status: 'ok',
      database: 'connected',
      timestamp: new Date(now).toISOString(),
      uptime: 2,
    },
  });
  const disconnected = healthResponse('disconnected', { now, uptime: 12.5 });
  assert.deepEqual(disconnected, {
    statusCode: 503,
    body: {
      success: false,
      api: 'ok',
      status: 'unavailable',
      database: 'disconnected',
      timestamp: new Date(now).toISOString(),
      uptime: 12.5,
    },
  });
  assert.equal(typeof healthResponse('connected', { now, uptime: 2 }).body.uptime, 'number');
});

test('validates and normalizes CLIENT_ORIGIN for development and production', () => {
  assert.equal(validateClientOrigin(undefined, 'development'), 'http://localhost:5173');
  assert.equal(validateClientOrigin('https://resolvex.example.com/', 'production'), 'https://resolvex.example.com');
  assert.equal(validateClientOrigin('https://resolvex.example.com/subpath', 'production'), 'https://resolvex.example.com');
  assert.throws(() => validateClientOrigin(undefined, 'production'), /CLIENT_ORIGIN is required/);
  assert.throws(() => validateClientOrigin('ftp://resolvex.example.com', 'production'), /http:\/\/ or https:\/\//);
  assert.throws(() => validateClientOrigin('https://user:pass@resolvex.example.com', 'production'), /credentials/);
});
