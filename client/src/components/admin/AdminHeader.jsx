import { useAuth } from '../../auth/AuthContext.jsx';

export default function AdminHeader({ title, subtitle, onToggleSidebar, actions }) {
  const { user } = useAuth();
  return (
    <header className="admin-header">
      <div className="admin-header-main">
        <button
          type="button"
          className="admin-menu-button button-outline"
          aria-label="Toggle admin menu"
          onClick={onToggleSidebar}
        >
          ☰
        </button>
        <div>
          <span className="eyebrow"><span />ADMIN CONSOLE</span>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      <div className="admin-header-actions">
        {actions}
        {user && (
          <div className="admin-user-pill" aria-label="Signed in administrator">
            <span className="admin-user-avatar" aria-hidden="true">{user.name?.charAt(0)?.toUpperCase() || 'A'}</span>
            <span>{user.name}</span>
          </div>
        )}
      </div>
    </header>
  );
}
