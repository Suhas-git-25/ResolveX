import { useEffect, useState } from 'react';
import { ISSUE_PRIORITIES, formatLabel } from '../../admin/adminState.js';
import { updateAdminIssuePriority } from '../../services/adminApi.js';
import { getApiError } from '../../services/authApi.js';

export default function IssuePrioritySelector({ issue, onUpdated }) {
  const [selected, setSelected] = useState(issue.priority);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setSelected(issue.priority);
  }, [issue.priority]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (selected === issue.priority) return;

    if (selected === 'urgent') {
      const confirmed = window.confirm('Mark this issue as Urgent priority?');
      if (!confirmed) return;
    }

    setPending(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateAdminIssuePriority(issue._id, selected);
      setNotice(`Priority updated to ${formatLabel(updated.priority)}.`);
      onUpdated?.(updated);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="admin-control-card" onSubmit={handleSubmit} aria-label="Update issue priority">
      <div className="admin-control-heading">
        <h3>Priority</h3>
        <span className={`feed-priority priority-${issue.priority}`}>{formatLabel(issue.priority)}</span>
      </div>
      <label htmlFor="admin-priority-select">
        Priority level
        <select
          id="admin-priority-select"
          value={selected}
          onChange={event => setSelected(event.target.value)}
          disabled={pending}
        >
          {ISSUE_PRIORITIES.map(priority => (
            <option key={priority} value={priority}>{formatLabel(priority)}</option>
          ))}
        </select>
      </label>
      {error && <p className="community-error" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
      <button className="button button-dark" type="submit" disabled={pending || selected === issue.priority}>
        {pending ? 'Updating…' : 'Update priority'}
      </button>
    </form>
  );
}
