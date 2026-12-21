import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionLabels, createHealthApi, getHealth, loadConnectionState } from './healthApi.js';
import { resolveApiBaseUrl } from './apiClient.js';

test('health API calls the configured /api/v1/health endpoint and reports real server status', async () => {
  let requestConfig;
  const api = createHealthApi('http://localhost:5000/api/v1', async config => {
    requestConfig = config;
    return {
      data: { api: 'ok', database: 'disconnected', status: 'unavailable', success: false },
      status: 503,
      statusText: 'Service Unavailable',
      headers: {},
      config,
    };
  });

  const state = await loadConnectionState(() => getHealth(api));

  assert.equal(requestConfig.baseURL, 'http://localhost:5000/api/v1');
  assert.equal(requestConfig.url, '/health');
  assert.deepEqual(state, { state: 'connected', database: 'disconnected' });
});

test('health API failures become the disconnected UI state', async () => {
  const api = createHealthApi('http://127.0.0.1:1/api/v1', async () => {
    throw new Error('network failure');
  });

  assert.deepEqual(await loadConnectionState(() => getHealth(api)), {
    state: 'disconnected',
    database: 'unknown',
  });
});

test('connection UI provides checking, connected, and disconnected labels', () => {
  assert.deepEqual(connectionLabels, {
    checking: 'Checking connection',
    connected: 'API connected',
    disconnected: 'API disconnected',
  });
});

test('resolveApiBaseUrl supports VITE_API_BASE_URL, VITE_API_URL, trailing slashes, and fallback', () => {
  assert.equal(resolveApiBaseUrl({ VITE_API_BASE_URL: 'https://api.example.com/api/v1/' }), 'https://api.example.com/api/v1');
  assert.equal(resolveApiBaseUrl({ VITE_API_URL: 'https://alt.example.com/api/v1///' }), 'https://alt.example.com/api/v1');
  assert.equal(resolveApiBaseUrl({}), '/api/v1');
});
