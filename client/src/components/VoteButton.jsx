import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiError } from '../services/authApi.js';
import { getIssueVotes, toggleIssueVote } from '../services/issueApi.js';
import VoteCount from './VoteCount.jsx';

export default function VoteButton({ issueId, authenticated, onToggled }) {
  const [state, setState] = useState({ count: 0, voted: false });
  const [loading, setLoading] = useState(Boolean(authenticated));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authenticated) { setLoading(false); return undefined; }
    let active = true;
    getIssueVotes(issueId).then(result => { if (active) setState(result); })
      .catch(requestError => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [issueId, authenticated]);

  async function toggle() {
    if (pending) return;
    setPending(true); setError('');
    try { setState(await toggleIssueVote(issueId)); onToggled?.(); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setPending(false); }
  }

  return <div className="community-vote">
    {authenticated
      ? <button type="button" className={`button button-outline vote-button${state.voted ? ' vote-active' : ''}`} onClick={() => void toggle()} disabled={loading || pending} aria-pressed={state.voted}>
        {pending ? 'Updating…' : state.voted ? '▲ Supported' : '▲ Support'} <VoteCount count={state.count} />
      </button>
      : <span className="vote-signin"><Link to="/login">Sign in</Link> to vote</span>}
    {error && <p className="community-error" role="alert">{error}</p>}
  </div>;
}
