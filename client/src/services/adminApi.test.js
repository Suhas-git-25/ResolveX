import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminIssueParams } from './adminApi.js';

test('buildAdminIssueParams keeps only whitelisted non-empty admin filters', () => {
  assert.deepEqual(
    buildAdminIssueParams({
      page: 2,
      limit: 10,
      search: 'wifi',
      category: 'network',
      status: '',
      priority: 'high',
      department: 'IT Support',
      sort: 'priority',
      extra: 'ignored',
    }),
    {
      page: 2,
      limit: 10,
      search: 'wifi',
      category: 'network',
      priority: 'high',
      department: 'IT Support',
      sort: 'priority',
    },
  );
});
