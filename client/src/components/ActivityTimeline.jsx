import { useEffect, useState } from 'react';
import { getApiError } from '../services/authApi.js';
import { listIssueActivity } from '../services/issueApi.js';

const label = value => value?.replaceAll('_', ' ') || 'Activity';
export default function ActivityTimeline({ issueId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    listIssueActivity(issueId).then(result => { if (active) setActivities(result.activities); })
      .catch(requestError => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [issueId]);
  if (loading) return <p className="community-state" role="status">Loading activity…</p>;
  if (error) return <p className="community-error" role="alert">{error}</p>;
  if (!activities.length) return <p className="community-state">No activity recorded yet.</p>;
  return <ol className="activity-timeline">{activities.map(item => <li key={item._id}>
    <span className="activity-marker" aria-hidden="true" />
    <div><div className="activity-heading"><strong>{label(item.action)}</strong><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time></div>
      <p>{item.message}</p><small>by {item.actor?.name || 'System'}</small>
      {item.changes && Object.keys(item.changes).length > 0 && <dl className="activity-changes">{Object.entries(item.changes).map(([key, change]) => <div key={key}><dt>{label(key)}</dt><dd>{String(change?.from ?? '—')} → {String(change?.to ?? '—')}</dd></div>)}</dl>}
    </div>
  </li>)}</ol>;
}
