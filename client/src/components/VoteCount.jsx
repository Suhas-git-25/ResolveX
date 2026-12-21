export default function VoteCount({ count }) {
  return <span aria-live="polite">{count} {count === 1 ? 'vote' : 'votes'}</span>;
}
