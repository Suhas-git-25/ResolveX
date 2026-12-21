import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiError } from '../services/authApi.js';
import { createIssueComment } from '../services/issueApi.js';

export default function CommentForm({ issueId, authenticated, onCreated }) {
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || trimmed.length > 800) { setError('Comment must be between 1 and 800 characters.'); return; }
    setPending(true); setError('');
    try { const comment = await createIssueComment(issueId, trimmed); setBody(''); onCreated(comment); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setPending(false); }
  }
  if (!authenticated) return <p className="community-signin"><Link to="/login">Sign in</Link> to join the discussion.</p>;
  return <form className="comment-form" onSubmit={submit}>
    <label htmlFor="issue-comment">Add a comment<textarea id="issue-comment" value={body} onChange={event => setBody(event.target.value)} rows="4" maxLength="800" required /></label>
    <div className="comment-form-footer"><small>{body.trim().length}/800</small><button className="button button-dark" type="submit" disabled={pending}>{pending ? 'Posting…' : 'Post comment'}</button></div>
    {error && <p className="community-error" role="alert">{error}</p>}
  </form>;
}
