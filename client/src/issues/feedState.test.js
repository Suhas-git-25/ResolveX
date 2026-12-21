import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIssueParams } from '../services/issueApi.js';
import { feedViewState } from './feedState.js';

test('issue feed maps loading, error, empty, and result states for rendering', () => {
  assert.equal(feedViewState({ loading: true, error: '', issues: [] }), 'loading');
  assert.equal(feedViewState({ loading: false, error: 'Offline', issues: [] }), 'error');
  assert.equal(feedViewState({ loading: false, error: '', issues: [] }), 'empty');
  assert.equal(feedViewState({ loading: false, error: '', issues: [{ _id: 'issue-1' }] }), 'ready');
});

test('issue search sends search and only whitelisted active filters', () => {
  assert.deepEqual(buildIssueParams({ page: 1, limit: 10, search: 'broken light', category: 'electrical', location: '', isDeleted: false }), {
    page: 1, limit: 10, search: 'broken light', category: 'electrical',
  });
});
