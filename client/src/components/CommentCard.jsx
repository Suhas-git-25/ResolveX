import { useState } from 'react';
import { deleteIssueComment } from '../services/issueApi.js';
import { getApiError } from '../services/authApi.js';

export default function CommentCard({ comment, user, onDeleted }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const canDelete = user && (user.role === 'admin' || String(comment.author?._id) === String(user.id));
  async function remove() {
    if (!window.confirm('Delete this comment?')) return;
    setPending(true); setError('');
    try { await deleteIssueComment(comment._id); onDeleted(comment._id); }
    catch (requestError) { setError(getApiError(requestError)); setPending(false); }
  }
  return <article className="community-comment">
    <header><strong>{comment.author?.name || 'Community member'}</strong><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time></header>
    <p>{comment.body}</p>
    {canDelete && <button type="button" className="comment-delete" onClick={() => void remove()} disabled={pending}>{pending ? 'Deleting…' : 'Delete'}</button>}
    {error && <p role="alert" className="community-error">{error}</p>}
  </article>;
}
