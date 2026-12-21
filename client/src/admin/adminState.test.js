import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ISSUE_STATUSES,
  buildChartSeries,
  formatLabel,
  getAllowedNextStatuses,
  needsStatusConfirmation,
  toPercentage,
} from './adminState.js';

test('returns only allowed next status transitions matching server policy', () => {
  assert.deepEqual(getAllowedNextStatuses('open'), ['under_review', 'rejected']);
  assert.deepEqual(getAllowedNextStatuses('under_review'), ['in_progress', 'rejected', 'open']);
  assert.deepEqual(getAllowedNextStatuses('in_progress'), ['resolved', 'under_review']);
  assert.deepEqual(getAllowedNextStatuses('resolved'), ['in_progress']);
  assert.deepEqual(getAllowedNextStatuses('rejected'), ['open']);
  assert.deepEqual(getAllowedNextStatuses('unknown'), []);
});

test('formats labels and calculates chart percentages safely', () => {
  assert.equal(formatLabel('under_review'), 'Under Review');
  assert.equal(toPercentage(3, 10), 30);
  assert.equal(toPercentage(1, 0), 0);
  const series = buildChartSeries({ open: 2, resolved: 2 }, ISSUE_STATUSES, 4);
  assert.equal(series.length, 5);
  assert.equal(series.find(item => item.key === 'open').percent, 50);
  assert.equal(series.find(item => item.key === 'rejected').count, 0);
});

test('flags resolving, rejecting, and reopening transitions for confirmation', () => {
  assert.equal(needsStatusConfirmation('in_progress', 'resolved'), true);
  assert.equal(needsStatusConfirmation('open', 'rejected'), true);
  assert.equal(needsStatusConfirmation('resolved', 'in_progress'), true);
  assert.equal(needsStatusConfirmation('open', 'under_review'), false);
});
