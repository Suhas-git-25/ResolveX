const categories = ['infrastructure', 'network', 'cleanliness', 'electrical', 'water', 'safety', 'other'];
const statuses = ['open', 'under_review', 'in_progress', 'resolved', 'rejected'];
const priorities = ['low', 'medium', 'high', 'urgent'];
const label = value => value.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase());

function Filter({ id, title, allLabel, values, value, onChange, disabled }) {
  return <label htmlFor={id}>{title}<select id={id} value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>
    <option value="">{allLabel}</option>
    {values.map(option => <option value={option} key={option}>{label(option)}</option>)}
  </select></label>;
}

export default function FilterBar({ filters, onChange, disabled = false }) {
  const setFilter = (key, value) => onChange({ ...filters, [key]: value, page: 1 });
  return <div className="issue-filters" aria-label="Filter issues">
    <Filter id="issue-category" title="Category" allLabel="All categories" values={categories} value={filters.category} onChange={value => setFilter('category', value)} disabled={disabled} />
    <Filter id="issue-status" title="Status" allLabel="All statuses" values={statuses} value={filters.status} onChange={value => setFilter('status', value)} disabled={disabled} />
    <Filter id="issue-priority" title="Priority" allLabel="All priorities" values={priorities} value={filters.priority} onChange={value => setFilter('priority', value)} disabled={disabled} />
    <label htmlFor="issue-location">Location<input id="issue-location" type="search" maxLength="120" value={filters.location} onChange={event => setFilter('location', event.target.value)} placeholder="Any location" disabled={disabled} /></label>
  </div>;
}
