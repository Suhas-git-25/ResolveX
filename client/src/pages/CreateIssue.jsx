import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createIssue } from '../services/issueApi.js';
import { getApiError } from '../services/authApi.js';

const categories = ['infrastructure', 'network', 'cleanliness', 'electrical', 'water', 'safety', 'other'];
const pretty = value => value.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase());

export default function CreateIssue() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', category: '', location: '' });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (pending) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      location: form.location.trim(),
    };

    if (payload.title.length < 8 || payload.title.length > 120) {
      setError('Title must be between 8 and 120 characters.');
      return;
    }
    if (payload.description.length < 20 || payload.description.length > 2000) {
      setError('Description must be between 20 and 2,000 characters.');
      return;
    }
    if (!categories.includes(payload.category)) {
      setError('Please select a category.');
      return;
    }
    if (payload.location.length < 2 || payload.location.length > 120) {
      setError('Location must be between 2 and 120 characters.');
      return;
    }

    setPending(true);
    setError('');
    try {
      const issue = await createIssue(payload);
      navigate(`/issues/${issue._id}`, { replace: true, state: { notice: 'Your report was submitted.' } });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setPending(false);
    }
  }

  const update = event => setForm({ ...form, [event.target.name]: event.target.value });
  return <main className="page-shell form-page"><Link to="/issues">← Back to issues</Link><div className="eyebrow">COMMUNITY REPORT</div><h1>Report an issue</h1><p>Share clear details so your community can understand what needs attention.</p>
    <form className="issue-form" onSubmit={submit}>
      <label htmlFor="new-issue-title">Title<input id="new-issue-title" name="title" required minLength="8" maxLength="120" value={form.title} onChange={update} placeholder="Short, descriptive summary" /><small>{form.title.trim().length}/120 characters (minimum 8)</small></label>
      <label htmlFor="new-issue-description">Description<textarea id="new-issue-description" name="description" required minLength="20" maxLength="2000" rows="6" value={form.description} onChange={update} placeholder="Describe what happened, when it started, and any helpful context." /><small>{form.description.trim().length}/2000 characters (minimum 20)</small></label>
      <label htmlFor="new-issue-category">Category<select id="new-issue-category" name="category" required value={form.category} onChange={update}><option value="">Choose a category</option>{categories.map(category => <option value={category} key={category}>{pretty(category)}</option>)}</select></label>
      <label htmlFor="new-issue-location">Location<input id="new-issue-location" name="location" required minLength="2" maxLength="120" value={form.location} onChange={update} placeholder="Building, street, floor, or landmark" /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="button button-dark auth-submit" type="submit" disabled={pending}>{pending ? 'Submitting…' : 'Submit report'}</button>
    </form>
  </main>;
}
