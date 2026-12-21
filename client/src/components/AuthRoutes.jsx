import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { canVisitRoute } from '../auth/authState.js';

export function ProtectedRoute() {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <main className="auth-page" aria-live="polite">Checking your session…</main>;
  return status === 'authenticated' && canVisitRoute(user, location.pathname) ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export function AdminRoute() {
  const { status, user } = useAuth();
  if (status === 'loading') return <main className="auth-page" aria-live="polite">Checking your session…</main>;
  if (status !== 'authenticated') return <Navigate to="/login" replace />;
  return canVisitRoute(user, '/admin') ? <Outlet /> : <Navigate to="/" replace />;
}
