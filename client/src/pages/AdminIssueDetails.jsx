import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import AdminLayout from '../components/admin/AdminLayout.jsx';
import IssueStatusSelector from '../components/admin/IssueStatusSelector.jsx';
import IssuePrioritySelector from '../components/admin/IssuePrioritySelector.jsx';
import IssueAssignment from '../components/admin/IssueAssignment.jsx';
import CommentList from '../components/CommentList.jsx';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import { formatLabel } from '../admin/adminState.js';
import { getAdminIssue, listAdminUsers } from '../services/adminApi.js';
import { getApiError } from '../services/authApi.js';

export default function AdminIssueDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [issue, setIssue] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [activityRevision, setActivityRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminIssue(id, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setIssue(result);
      })
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, revision]);

  useEffect(() => {
    const controller = new AbortController();
    setUsersLoading(true);
    setUsersError('');
    listAdminUsers({ signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setUsers(result);
      })
      .catch(requestError => {
        if (!controller.signal.aborted) setUsersError(getApiError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setUsersLoading(false);
      });
    return () => controller.abort();
  }, []);

  function handleIssueUpdated(updatedIssue) {
    setIssue(updatedIssue);
    setActivityRevision(value => value + 1);
  }

  return (
    <AdminLayout
      title={issue ? issue.title : 'Issue Details'}
      subtitle={issue ? `${formatLabel(issue.category)} · ${issue.location}` : 'Review and administer this report.'}
      actions={<Link className="button button-outline" to="/admin/issues">← Back to issues</Link>}
    >
      {loading && <p className="feed-message" role="status">Loading issue details…</p>}
      {!loading && error && !issue && (
        <div className="feed-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRevision(value => value + 1)}>Try again</button>
        </div>
      )}
      {!loading && issue && (
        <div className="admin-detail-grid">
          <div className="admin-detail-primary">
            <article className="admin-panel">
              <div className="feed-issue-top">
                <span className={`feed-status status-${issue.status}`}>{formatLabel(issue.status)}</span>
                <span className={`feed-priority priority-${issue.priority}`}>{formatLabel(issue.priority)} priority</span>
              </div>
              <p className="admin-detail-description">{issue.description}</p>
              <dl className="admin-detail-meta">
                <div><dt>Reporter</dt><dd>{issue.reporter?.name || 'Community member'}</dd></div>
                <div><dt>Category</dt><dd>{formatLabel(issue.category)}</dd></div>
                <div><dt>Location</dt><dd>{issue.location}</dd></div>
                <div><dt>Department</dt><dd>{issue.department || 'Unassigned'}</dd></div>
                <div><dt>Assigned To</dt><dd>{issue.assignedTo?.name || 'Unassigned'}</dd></div>
                <div><dt>Reported</dt><dd><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleString()}</time></dd></div>
                {issue.resolvedAt && (
                  <div><dt>Resolved</dt><dd><time dateTime={issue.resolvedAt}>{new Date(issue.resolvedAt).toLocaleString()}</time></dd></div>
                )}
              </dl>
              <div className="admin-public-link">
                <Link className="admin-text-link" to={`/issues/${issue._id}`}>Open public issue view →</Link>
              </div>
            </article>

            <section className="admin-panel" aria-labelledby="admin-comments-heading">
              <div className="admin-chart-header">
                <h2 id="admin-comments-heading">Comments & Moderation</h2>
              </div>
              <CommentList issueId={issue._id} user={user} refreshKey={activityRevision} />
            </section>

            <section className="admin-panel" aria-labelledby="admin-activity-heading">
              <div className="admin-chart-header">
                <h2 id="admin-activity-heading">Activity Timeline</h2>
              </div>
              <ActivityTimeline issueId={issue._id} key={`${issue._id}-${activityRevision}`} />
            </section>
          </div>

          <aside className="admin-detail-controls" aria-label="Administrative actions">
            <IssueStatusSelector issue={issue} onUpdated={handleIssueUpdated} />
            <IssuePrioritySelector issue={issue} onUpdated={handleIssueUpdated} />
            <IssueAssignment
              issue={issue}
              users={users}
              usersLoading={usersLoading}
              usersError={usersError}
              onUpdated={handleIssueUpdated}
            />
          </aside>
        </div>
      )}
    </AdminLayout>
  );
}
