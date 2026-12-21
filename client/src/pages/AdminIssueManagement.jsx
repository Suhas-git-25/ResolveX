import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/admin/AdminLayout.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Pagination from '../components/Pagination.jsx';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES, formatLabel } from '../admin/adminState.js';
import { listAdminIssues } from '../services/adminApi.js';
import { getApiError } from '../services/authApi.js';

const initialFilters = {
  page: 1,
  limit: 10,
  search: '',
  category: '',
  status: '',
  priority: '',
  department: '',
  sort: 'newest',
};

export default function AdminIssueManagement() {
  const [filters, setFilters] = useState(initialFilters);
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    listAdminIssues(filters, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) {
          setIssues(result.issues);
          setPagination(result.pagination);
        }
      })
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, revision]);

  function updateFilter(key, value) {
    setFilters(current => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }));
  }

  function resetFilters() {
    setFilters(initialFilters);
  }

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.status || filters.priority || filters.department || filters.sort !== 'newest',
  );

  return (
    <AdminLayout
      title="Issue Management"
      subtitle="Search, filter, sort, prioritize, and assign reported community issues."
      actions={hasActiveFilters && (
        <button type="button" className="button button-outline" onClick={resetFilters}>Clear filters</button>
      )}
    >
      <section className="feed-controls admin-controls" aria-label="Admin issue filters">
        <SearchBar
          key={filters.search}
          value={filters.search}
          onSearch={search => updateFilter('search', search)}
          disabled={loading}
        />
        <div className="admin-filters-grid">
          <label htmlFor="admin-filter-category">
            Category
            <select
              id="admin-filter-category"
              value={filters.category}
              onChange={event => updateFilter('category', event.target.value)}
              disabled={loading}
            >
              <option value="">All categories</option>
              {ISSUE_CATEGORIES.map(value => <option key={value} value={value}>{formatLabel(value)}</option>)}
            </select>
          </label>
          <label htmlFor="admin-filter-status">
            Status
            <select
              id="admin-filter-status"
              value={filters.status}
              onChange={event => updateFilter('status', event.target.value)}
              disabled={loading}
            >
              <option value="">All statuses</option>
              {ISSUE_STATUSES.map(value => <option key={value} value={value}>{formatLabel(value)}</option>)}
            </select>
          </label>
          <label htmlFor="admin-filter-priority">
            Priority
            <select
              id="admin-filter-priority"
              value={filters.priority}
              onChange={event => updateFilter('priority', event.target.value)}
              disabled={loading}
            >
              <option value="">All priorities</option>
              {ISSUE_PRIORITIES.map(value => <option key={value} value={value}>{formatLabel(value)}</option>)}
            </select>
          </label>
          <label htmlFor="admin-filter-department">
            Department
            <input
              id="admin-filter-department"
              type="search"
              maxLength="100"
              value={filters.department}
              onChange={event => updateFilter('department', event.target.value)}
              placeholder="Any department"
              disabled={loading}
            />
          </label>
          <label htmlFor="admin-filter-sort">
            Sort by
            <select
              id="admin-filter-sort"
              value={filters.sort}
              onChange={event => updateFilter('sort', event.target.value)}
              disabled={loading}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">Highest priority</option>
            </select>
          </label>
        </div>
      </section>

      <div className="feed-results" aria-live="polite">
        {loading && <p className="feed-message" role="status">Loading issues…</p>}
        {!loading && error && (
          <div className="feed-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => setRevision(value => value + 1)}>Try again</button>
          </div>
        )}
        {!loading && !error && !issues.length && (
          <div className="feed-empty">
            <h2>No matching issues</h2>
            <p>Try adjusting your search or filter criteria.</p>
          </div>
        )}
        {!loading && !error && issues.length > 0 && (
          <>
            <p className="feed-count">{pagination.total} {pagination.total === 1 ? 'issue' : 'issues'}</p>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Department</th>
                    <th>Assignee</th>
                    <th>Reported</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {issues.map(issue => (
                    <tr key={issue._id}>
                      <td>
                        <Link className="admin-table-title" to={`/admin/issues/${issue._id}`}>{issue.title}</Link>
                        <small className="admin-table-sub">{issue.location} · by {issue.reporter?.name || 'Community member'}</small>
                      </td>
                      <td>{formatLabel(issue.category)}</td>
                      <td><span className={`feed-status status-${issue.status}`}>{formatLabel(issue.status)}</span></td>
                      <td><span className={`feed-priority priority-${issue.priority}`}>{formatLabel(issue.priority)}</span></td>
                      <td>{issue.department || '—'}</td>
                      <td>{issue.assignedTo?.name || 'Unassigned'}</td>
                      <td><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleDateString()}</time></td>
                      <td><Link className="admin-text-link" to={`/admin/issues/${issue._id}`}>Manage →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onChange={page => updateFilter('page', page)}
              disabled={loading}
            />
          </>
        )}
      </div>
    </AdminLayout>
  );
}
