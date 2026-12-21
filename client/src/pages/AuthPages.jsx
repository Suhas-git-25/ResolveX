import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { routeForUser } from '../auth/authState.js';
import { getApiError } from '../services/authApi.js';

function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    if (isRegister && (trimmedName.length < 2 || trimmedName.length > 80)) {
      setError('Name must be between 2 and 80 characters.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (isRegister && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!isRegister && !form.password) {
      setError('Please enter your password.');
      return;
    }

    setPending(true);
    setError('');
    try {
      const user = isRegister
        ? await register({ name: trimmedName, email: trimmedEmail, password: form.password })
        : await login({ email: trimmedEmail, password: form.password });
      const requested = location.state?.from?.pathname || '/';
      navigate(routeForUser(user, requested), { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setPending(false);
    }
  }

  return <main className="auth-page"><section className="auth-card" aria-labelledby="auth-title">
    <div className="eyebrow">RESOLVEX ACCOUNT</div>
    <h1 id="auth-title">{isRegister ? 'Join your community' : 'Welcome back'}</h1>
    <p>{isRegister ? 'Create an account to support your neighborhood.' : 'Sign in to continue to your community.'}</p>
    <form onSubmit={submit}>
      {isRegister && <label htmlFor="auth-name">Name<input id="auth-name" autoComplete="name" required minLength="2" maxLength="80" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>}
      <label htmlFor="auth-email">Email<input id="auth-email" type="email" autoComplete="email" required value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
      <label htmlFor="auth-password">Password<input id="auth-password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? '8' : undefined} maxLength="128" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="button button-dark auth-submit" type="submit" disabled={pending}>{pending ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to ResolveX?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
  </section></main>;
}

export function LoginPage() { return <AuthPage mode="login" />; }
export function RegisterPage() { return <AuthPage mode="register" />; }
