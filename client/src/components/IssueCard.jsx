import { Link } from 'react-router-dom';

const label = value => value.replaceAll('_', ' ');

export default function IssueCard({ issue, mine = false }) {
  return <article className="feed-issue-card">
    <div className="feed-issue-top"><span className={`feed-status status-${issue.status}`}>{label(issue.status)}</span><span className={`feed-priority priority-${issue.priority}`}>{label(issue.priority)} priority</span></div>
    <h2><Link to={`/issues/${issue._id}`}>{issue.title}</Link></h2>
    <p className="feed-issue-description">{issue.description}</p>
    <dl><div><dt>Category</dt><dd>{label(issue.category)}</dd></div><div><dt>Location</dt><dd>{issue.location}</dd></div><div><dt>Reported by</dt><dd>{issue.reporter?.name || 'Community member'}</dd></div></dl>
    <div className="feed-card-footer"><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleDateString()}</time><Link to={`/issues/${issue._id}${mine && issue.status === 'open' ? '?edit=1' : ''}`}>{mine && issue.status === 'open' ? 'View or edit' : 'View report'} <span aria-hidden="true">→</span></Link></div>
  </article>;
}
