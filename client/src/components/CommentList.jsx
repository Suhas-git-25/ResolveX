import { useEffect, useState } from 'react';
import { getApiError } from '../services/authApi.js';
import { listIssueComments } from '../services/issueApi.js';
import CommentCard from './CommentCard.jsx';

export default function CommentList({ issueId, user, refreshKey = 0 }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true; setLoading(true); setError('');
    listIssueComments(issueId).then(result => { if (active) setComments(result.comments); })
      .catch(requestError => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [issueId, refreshKey]);
  if (loading) return <p className="community-state" role="status">Loading comments…</p>;
  if (error) return <p className="community-error" role="alert">{error}</p>;
  if (!comments.length) return <p className="community-state">No comments yet. Add the first one.</p>;
  return <div className="community-comment-list">{comments.map(comment => <CommentCard key={comment._id} comment={comment} user={user} onDeleted={id => setComments(items => items.filter(item => item._id !== id))} />)}</div>;
}
