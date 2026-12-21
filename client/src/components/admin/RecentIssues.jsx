import { Link } from 'react-router-dom';
import { formatLabel } from '../../admin/adminState.js';

function IssueMiniList({ title, emptyText, issues = [], dateField = 'createdAt', datePrefix = 'Reported' }) {
  return (
    <article className="admin-recent-card">
      <div className="admin-chart-header">
        <h2>{title}</h2>
        <Link to="/admin/issues" className="admin-text-link">View all →</Link>
      </div>
      {!issues.length ? (
        <p className="admin-empty-inline">{emptyText}</p>
      ) : (
        <ul className="admin-recent-list">
          {issues.map(issue => {
            const rawDate = issue[dateField] || issue.updatedAt || issue.createdAt;
            return (
              <li key={issue._id}>
                <div className="admin-recent-main">
                  <Link to={`/admin/issues/${issue._id}`}>{issue.title}</Link>
                  <small>
                    {formatLabel(issue.category)} · {issue.reporter?.name || 'Community member'} · {datePrefix}{' '}
                    <time dateTime={rawDate}>{new Date(rawDate).toLocaleDateString()}</time>
                  </small>
                </div>
                <div className="admin-recent-badges">
                  <span className={`feed-status status-${issue.status}`}>{formatLabel(issue.status)}</span>
                  <span className={`feed-priority priority-${issue.priority}`}>{formatLabel(issue.priority)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

export default function RecentIssues({ recentlyReported = [], recentlyResolved = [] }) {
  return (
    <section className="admin-recent-grid" aria-label="Recent issues">
      <IssueMiniList
        title="Recently Reported Issues"
        emptyText="No reported issues yet."
        issues={recentlyReported}
        dateField="createdAt"
        datePrefix="Reported"
      />
      <IssueMiniList
        title="Recently Resolved Issues"
        emptyText="No issues have been resolved yet."
        issues={recentlyResolved}
        dateField="resolvedAt"
        datePrefix="Resolved"
      />
    </section>
  );
}
