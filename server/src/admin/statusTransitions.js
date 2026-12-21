export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  open: Object.freeze(['under_review', 'rejected']),
  under_review: Object.freeze(['in_progress', 'rejected', 'open']),
  in_progress: Object.freeze(['resolved', 'under_review']),
  resolved: Object.freeze(['in_progress']),
  rejected: Object.freeze(['open']),
});

export function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus] ?? [];
}

export function canTransitionStatus(fromStatus, toStatus) {
  if (fromStatus === toStatus) return true;
  return getAllowedNextStatuses(fromStatus).includes(toStatus);
}

export function assertValidStatusTransition(fromStatus, toStatus) {
  if (canTransitionStatus(fromStatus, toStatus)) return;
  const allowed = getAllowedNextStatuses(fromStatus);
  const suffix = allowed.length ? ` Allowed transitions: ${allowed.join(', ')}.` : '';
  const error = new Error(`Invalid status transition from "${fromStatus}" to "${toStatus}".${suffix}`);
  error.statusCode = 400;
  throw error;
}
