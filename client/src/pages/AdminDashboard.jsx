import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/admin/AdminLayout.jsx';
import DashboardStatistics from '../components/admin/DashboardStatistics.jsx';
import RecentIssues from '../components/admin/RecentIssues.jsx';
import { getAdminDashboard } from '../services/adminApi.js';
import { getApiError } from '../services/authApi.js';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminDashboard({ signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  return (
    <AdminLayout
      title="Admin Dashboard"
      subtitle="Live overview of community reports, priorities, and resolution progress."
      actions={<Link className="button button-dark" to="/admin/issues">Manage issues</Link>}
    >
      {loading && <p className="feed-message" role="status">Loading dashboard statistics…</p>}
      {!loading && error && (
        <div className="feed-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRevision(value => value + 1)}>Try again</button>
        </div>
      )}
      {!loading && !error && data && (
        <div className="admin-stack">
          <DashboardStatistics summary={data.summary} breakdowns={data.breakdowns} />
          {data.summary?.total === 0 ? (
            <div className="feed-empty">
              <h2>No issues reported yet</h2>
              <p>Statistics and charts will populate automatically once community members submit reports.</p>
            </div>
          ) : (
            <RecentIssues
              recentlyReported={data.recentlyReported}
              recentlyResolved={data.recentlyResolved}
            />
          )}
        </div>
      )}
    </AdminLayout>
  );
}
