import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildIssueParams, listIssues } from '../services/issueApi.js';
import { getApiError } from '../services/authApi.js';
import IssueCard from './IssueCard.jsx';
import FilterBar from './FilterBar.jsx';
import SearchBar from './SearchBar.jsx';
import Pagination from './Pagination.jsx';
import { feedViewState } from '../issues/feedState.js';

const initialFilters = { page: 1, limit: 10, search: '', category: '', status: '', priority: '', location: '' };

export default function IssueFeed({ mine = false }) {
  const [filters, setFilters] = useState(initialFilters);
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = buildIssueParams(filters);
    setLoading(true);
    setError('');
    listIssues(params, { signal: controller.signal, mine }).then(result => {
      setIssues(result.issues);
      setPagination(result.pagination);
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(getApiError(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [filters, mine]);

  function updateFilters(next) {
    setFilters({ ...next, page: next.page ?? 1 });
  }

  const view = feedViewState({ loading, error, issues });

  return <main className="issue-feed page-shell">
    <div className="feed-heading"><div><div className="eyebrow">{mine ? 'YOUR REPORTS' : 'COMMUNITY REPORTS'}</div><h1>{mine ? 'My issues' : 'Issues near you'}</h1><p>{mine ? 'Track the reports you have submitted.' : 'Find a report, follow its progress, or let your neighbors know what needs attention.'}</p></div>{!mine && <Link className="button button-dark" to="/issues/new">Report an issue</Link>}</div>
    <section aria-label="Search and filter reports" className="feed-controls">
      <SearchBar value={filters.search} onSearch={search => updateFilters({ ...filters, search, page: 1 })} disabled={loading} />
      <FilterBar filters={filters} onChange={updateFilters} disabled={loading} />
    </section>
    <div className="feed-results" aria-live="polite">
      {view === 'loading' && <p className="feed-message" role="status">Loading issues…</p>}
      {view === 'error' && <div className="feed-error" role="alert"><p>{error}</p><button type="button" onClick={() => setFilters({ ...filters })}>Try again</button></div>}
      {view === 'empty' && <div className="feed-empty"><h2>No issues found</h2><p>Try changing your search or filters.</p></div>}
      {view === 'ready' && <><p className="feed-count">{pagination.total} {pagination.total === 1 ? 'issue' : 'issues'}</p><div className="feed-issue-grid">{issues.map(issue => <IssueCard issue={issue} mine={mine} key={issue._id} />)}</div><Pagination page={pagination.page} pages={pagination.pages} onChange={page => setFilters({ ...filters, page })} disabled={loading} /></>}
    </div>
  </main>;
}
