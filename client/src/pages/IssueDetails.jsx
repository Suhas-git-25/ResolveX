import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { deleteIssue, getIssue, updateIssue } from '../services/issueApi.js';
import { getApiError } from '../services/authApi.js';
import VoteButton from '../components/VoteButton.jsx';
import CommentForm from '../components/CommentForm.jsx';
import CommentList from '../components/CommentList.jsx';
import ActivityTimeline from '../components/ActivityTimeline.jsx';

const categories = ['infrastructure', 'network', 'cleanliness', 'electrical', 'water', 'safety', 'other'];
const statuses = ['open', 'under_review', 'in_progress', 'resolved', 'rejected'];
const priorities = ['low', 'medium', 'high', 'urgent'];
const pretty = value => value?.replaceAll('_', ' ') || '';

function IssueEditForm({ issue, admin, onSave, onCancel, pending }) {
  const [form, setForm] = useState({ title: issue.title, description: issue.description, category: issue.category, location: issue.location, ...(admin ? { status: issue.status, priority: issue.priority, department: issue.department || '', assignedTo: issue.assignedTo?._id || issue.assignedTo || '' } : {}) });
  const update = event => setForm({ ...form, [event.target.name]: event.target.value });
  return <form className="issue-form" onSubmit={event => { event.preventDefault(); onSave(form); }}>
    <label htmlFor="edit-title">Title<input id="edit-title" name="title" required minLength="8" maxLength="120" value={form.title} onChange={update} /></label>
    <label htmlFor="edit-description">Description<textarea id="edit-description" name="description" required minLength="20" maxLength="2000" rows="5" value={form.description} onChange={update} /></label>
    <label htmlFor="edit-category">Category<select id="edit-category" name="category" value={form.category} onChange={update}>{categories.map(value => <option value={value} key={value}>{pretty(value)}</option>)}</select></label>
    <label htmlFor="edit-location">Location<input id="edit-location" name="location" required minLength="2" maxLength="120" value={form.location} onChange={update} /></label>
    {admin && <>
      <label htmlFor="edit-status">Status<select id="edit-status" name="status" value={form.status} onChange={update}>{statuses.map(value => <option value={value} key={value}>{pretty(value)}</option>)}</select></label>
      <label htmlFor="edit-priority">Priority<select id="edit-priority" name="priority" value={form.priority} onChange={update}>{priorities.map(value => <option value={value} key={value}>{pretty(value)}</option>)}</select></label>
      <label htmlFor="edit-department">Department<input id="edit-department" name="department" maxLength="100" value={form.department} onChange={update} /></label>
      <label htmlFor="edit-assigned-to">Assigned user ID<input id="edit-assigned-to" name="assignedTo" maxLength="24" value={form.assignedTo} onChange={update} /><small>Leave blank to unassign.</small></label>
    </>}
    <div className="form-actions"><button className="button button-dark" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button><button type="button" className="button button-outline" onClick={onCancel} disabled={pending}>Cancel</button></div>
  </form>;
}

export default function IssueDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, status: authStatus } = useAuth();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState(location.search.includes('edit=1'));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [communityRevision, setCommunityRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getIssue(id, { signal: controller.signal }).then(setIssue).catch(requestError => {
      if (!controller.signal.aborted) setError(getApiError(requestError));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, revision]);

  async function save(form) {
    const trimmed = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
    };
    if (trimmed.title.length < 8 || trimmed.title.length > 120) {
      setError('Title must be between 8 and 120 characters.');
      return;
    }
    if (trimmed.description.length < 20 || trimmed.description.length > 2000) {
      setError('Description must be between 20 and 2,000 characters.');
      return;
    }
    if (trimmed.location.length < 2 || trimmed.location.length > 120) {
      setError('Location must be between 2 and 120 characters.');
      return;
    }
    setPending(true);
    setError('');
    setNotice('');
    try {
      setIssue(await updateIssue(id, user?.role === 'admin' ? { ...trimmed, assignedTo: trimmed.assignedTo || null } : trimmed));
      setCommunityRevision(value => value + 1);
      setNotice('Issue updated.');
      setEditing(false);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setPending(false); }
  }

  async function remove() {
    if (!window.confirm('Delete this issue report?')) return;
    setPending(true);
    setError('');
    try {
      await deleteIssue(id);
      navigate(user?.id === issue.reporter?._id ? '/my-issues' : '/issues', { replace: true, state: { notice: 'The report was deleted.' } });
    } catch (requestError) { setError(getApiError(requestError)); setPending(false); }
  }

  if (loading) return <main className="page-shell" role="status">Loading issue…</main>;
  if (error && !issue) return <main className="page-shell"><p className="auth-error" role="alert">{error}</p><button onClick={() => { setError(''); setRevision(value => value + 1); }}>Try again</button></main>;
  if (!issue) return null;

  const isOwner = user && String(issue.reporter?._id) === String(user.id);
  const canEdit = Boolean(user && (user.role === 'admin' || (isOwner && issue.status === 'open')));
  const canDelete = canEdit;
  return <main className="page-shell issue-details">
    <Link to="/issues">← Back to issues</Link>
    {(notice || location.state?.notice) && <p className="success-message" role="status">{notice || location.state?.notice}</p>}
    <div className="detail-heading"><div><span className={`feed-status status-${issue.status}`}>{pretty(issue.status)}</span><span className={`feed-priority priority-${issue.priority}`}>{pretty(issue.priority)} priority</span><h1>{issue.title}</h1></div>
      {!editing && (canEdit || canDelete) && <div className="form-actions">{canEdit && <button className="button button-outline" onClick={() => setEditing(true)}>Edit issue</button>}{canDelete && <button className="button button-danger" onClick={() => void remove()} disabled={pending}>Delete</button>}</div>}
    </div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    {editing ? <IssueEditForm issue={issue} admin={user?.role === 'admin'} onSave={save} onCancel={() => setEditing(false)} pending={pending} /> : <>
      <p className="detail-description">{issue.description}</p>
      <dl className="issue-detail-meta"><div><dt>Category</dt><dd>{pretty(issue.category)}</dd></div><div><dt>Location</dt><dd>{issue.location}</dd></div><div><dt>Reporter</dt><dd>{issue.reporter?.name || 'Community member'}</dd></div><div><dt>Status</dt><dd>{pretty(issue.status)}</dd></div><div><dt>Priority</dt><dd>{pretty(issue.priority)}</dd></div><div><dt>Assigned to</dt><dd>{issue.assignedTo?.name || 'Unassigned'}</dd></div><div><dt>Department</dt><dd>{issue.department || 'Unassigned'}</dd></div><div><dt>Reported</dt><dd><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleString()}</time></dd></div>{issue.resolvedAt && <div><dt>Resolved</dt><dd><time dateTime={issue.resolvedAt}>{new Date(issue.resolvedAt).toLocaleString()}</time></dd></div>}</dl>
    </>}
    {authStatus === 'unauthenticated' && <p><Link to="/login">Sign in</Link> to report or manage an issue.</p>}
    <section className="community-section" aria-labelledby="issue-support-heading">
      <div className="community-section-heading"><div><span className="eyebrow">COMMUNITY</span><h2 id="issue-support-heading">Support this report</h2></div><VoteButton issueId={id} authenticated={authStatus === 'authenticated'} onToggled={() => setCommunityRevision(value => value + 1)} /></div>
    </section>
    <section className="community-section" aria-labelledby="issue-comments-heading">
      <div className="community-section-heading"><div><span className="eyebrow">DISCUSSION</span><h2 id="issue-comments-heading">Comments</h2></div></div>
      <CommentForm issueId={id} authenticated={authStatus === 'authenticated'} onCreated={() => setCommunityRevision(value => value + 1)} />
      <CommentList issueId={id} user={user} refreshKey={communityRevision} />
    </section>
    {authStatus === 'authenticated' && <section className="community-section" aria-labelledby="issue-activity-heading">
      <div className="community-section-heading"><div><span className="eyebrow">RECORD</span><h2 id="issue-activity-heading">Activity</h2></div></div>
      <ActivityTimeline issueId={id} key={`${id}-${communityRevision}`} />
    </section>}
  </main>;
}
