export const ISSUE_CATEGORIES = ['infrastructure', 'network', 'cleanliness', 'electrical', 'water', 'safety', 'other'];
export const ISSUE_STATUSES = ['open', 'under_review', 'in_progress', 'resolved', 'rejected'];
export const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  open: ['under_review', 'rejected'],
  under_review: ['in_progress', 'rejected', 'open'],
  in_progress: ['resolved', 'under_review'],
  resolved: ['in_progress'],
  rejected: ['open'],
});

export function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus] ?? [];
}

export function formatLabel(value) {
  if (!value) return '';
  return value.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase());
}

export function toPercentage(count, total) {
  if (!total || total <= 0) return 0;
  return Math.round((count / total) * 100);
}

export function buildChartSeries(map = {}, keys = [], total = 0) {
  return keys.map(key => {
    const count = Number(map[key] ?? 0);
    return { key, label: formatLabel(key), count, percent: toPercentage(count, total) };
  });
}

export function needsStatusConfirmation(fromStatus, toStatus) {
  return toStatus === 'resolved' || toStatus === 'rejected' || fromStatus === 'resolved' || fromStatus === 'rejected';
}
