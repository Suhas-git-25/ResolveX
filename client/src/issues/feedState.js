export function feedViewState({ loading, error, issues }) {
  if (loading) return 'loading';
  if (error) return 'error';
  return issues.length === 0 ? 'empty' : 'ready';
}
