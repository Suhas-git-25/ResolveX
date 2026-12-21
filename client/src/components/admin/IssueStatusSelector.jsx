import { useEffect, useState } from 'react';
import { formatLabel, getAllowedNextStatuses, needsStatusConfirmation } from '../../admin/adminState.js';
import { updateAdminIssueStatus } from '../../services/adminApi.js';
import { getApiError } from '../../services/authApi.js';

export default function IssueStatusSelector({ issue, onUpdated }) {
  const allowedNext = getAllowedNextStatuses(issue.status);
  const [selected, setSelected] = useState(allowedNext[0] || issue.status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const next = getAllowedNextStatuses(issue.status);
    setSelected(next[0] || issue.status);
  }, [issue.status]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selected || selected === issue.status) return;

    if (needsStatusConfirmation(issue.status, selected)) {
      const confirmed = window.confirm(
        `Change issue status from "${formatLabel(issue.status)}" to "${formatLabel(selected)}"?`,
      );
      if (!confirmed) return;
    }

    setPending(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateAdminIssueStatus(issue._id, selected);
      setNotice(`Status updated to ${formatLabel(updated.status)}.`);
      onUpdated?.(updated);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="admin-control-card" onSubmit={handleSubmit} aria-label="Update issue status">
      <div className="admin-control-heading">
        <h3>Status</h3>
        <span className={`feed-status status-${issue.status}`}>{formatLabel(issue.status)}</span>
      </div>
      <label htmlFor="admin-status-select">
        Next valid status
        <select
          id="admin-status-select"
          value={selected}
          onChange={event => setSelected(event.target.value)}
          disabled={pending || !allowedNext.length}
        >
          {allowedNext.map(status => (
            <option key={status} value={status}>{formatLabel(status)}</option>
          ))}
        </select>
      </label>
      <small className="admin-control-hint">
        Allowed from {formatLabel(issue.status)}: {allowedNext.map(formatLabel).join(', ')}.
      </small>
      {error && <p className="community-error" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
      <button className="button button-dark" type="submit" disabled={pending || selected === issue.status}>
        {pending ? 'Updating…' : 'Update status'}
      </button>
    </form>
  );
}
