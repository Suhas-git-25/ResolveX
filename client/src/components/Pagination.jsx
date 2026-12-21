export default function Pagination({ page, pages, onChange, disabled = false }) {
  if (pages <= 1) return null;
  return <nav className="issue-pagination" aria-label="Issue pages">
    <button type="button" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1}>Previous</button>
    <span aria-live="polite">Page {page} of {pages}</span>
    <button type="button" onClick={() => onChange(page + 1)} disabled={disabled || page >= pages}>Next</button>
  </nav>;
}
