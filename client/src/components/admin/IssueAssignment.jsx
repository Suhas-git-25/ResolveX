import { useEffect, useState } from 'react';
import { assignAdminIssue, updateAdminIssueDepartment } from '../../services/adminApi.js';
import { getApiError } from '../../services/authApi.js';

export default function IssueAssignment({ issue, users = [], usersLoading = false, usersError = '', onUpdated }) {
  const currentAssigneeId = issue.assignedTo?._id || (typeof issue.assignedTo === 'string' ? issue.assignedTo : '');
  const [assignedTo, setAssignedTo] = useState(currentAssigneeId);
  const [department, setDepartment] = useState(issue.department || '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setAssignedTo(currentAssigneeId);
  }, [currentAssigneeId]);

  useEffect(() => {
    setDepartment(issue.department || '');
  }, [issue.department]);

  const assigneeChanged = assignedTo !== currentAssigneeId;
  const departmentChanged = department.trim() !== (issue.department || '');

  async function handleAssignSubmit(event) {
    event.preventDefault();
    if (!assigneeChanged) return;

    const targetUser = users.find(user => String(user._id) === String(assignedTo));
    const message = assignedTo
      ? `Assign this issue to ${targetUser?.name || 'the selected user'}?`
      : 'Remove the current assignment from this issue?';
    if (!window.confirm(message)) return;

    setPending(true);
    setError('');
    setNotice('');
    try {
      const updated = await assignAdminIssue(issue._id, { assignedTo: assignedTo || null });
      setNotice(updated.assignedTo ? `Assigned to ${updated.assignedTo.name}.` : 'Assignment removed.');
      onUpdated?.(updated);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setPending(false);
    }
  }

  async function handleDepartmentSubmit(event) {
    event.preventDefault();
    if (!departmentChanged) return;

    setPending(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateAdminIssueDepartment(issue._id, department.trim() || null);
      setNotice(updated.department ? `Department updated to ${updated.department}.` : 'Department cleared.');
      onUpdated?.(updated);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="admin-control-card" aria-label="Issue assignment and department">
      <div className="admin-control-heading">
        <h3>Assignment</h3>
        <span className="admin-control-current">{issue.assignedTo?.name || 'Unassigned'}</span>
      </div>
      <form className="admin-control-subform" onSubmit={handleAssignSubmit}>
        <label htmlFor="admin-assignee-select">
          Assigned user / staff
          <select
            id="admin-assignee-select"
            value={assignedTo}
            onChange={event => setAssignedTo(event.target.value)}
            disabled={pending || usersLoading}
          >
            <option value="">Unassigned</option>
            {users.map(user => (
              <option key={user._id} value={user._id}>
                {user.name} ({user.role})
              </option>
            ))}
          </select>
        </label>
        {usersError && <p className="community-error" role="alert">{usersError}</p>}
        <button className="button button-dark" type="submit" disabled={pending || usersLoading || !assigneeChanged}>
          {pending ? 'Saving…' : assignedTo ? 'Save assignment' : 'Unassign'}
        </button>
      </form>

      <form className="admin-control-subform" onSubmit={handleDepartmentSubmit}>
        <label htmlFor="admin-department-input">
          Responsible department
          <input
            id="admin-department-input"
            type="text"
            maxLength="100"
            value={department}
            onChange={event => setDepartment(event.target.value)}
            placeholder="e.g. IT Support, Facilities"
            disabled={pending}
          />
        </label>
        <button className="button button-outline" type="submit" disabled={pending || !departmentChanged}>
          {pending ? 'Saving…' : 'Update department'}
        </button>
      </form>

      {error && <p className="community-error" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
    </div>
  );
}
