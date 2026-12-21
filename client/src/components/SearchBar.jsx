import { useEffect, useState } from 'react';

export default function SearchBar({ value, onSearch, disabled = false }) {
  const [query, setQuery] = useState(value);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  function submit(event) {
    event.preventDefault();
    onSearch(query.trim());
  }

  return <form className="issue-search" role="search" onSubmit={submit}>
    <label htmlFor="issue-search-query">Search reports</label>
    <div><input id="issue-search-query" type="search" maxLength="120" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title or description" />
      <button className="button button-dark" type="submit" disabled={disabled}>Search</button></div>
  </form>;
}
