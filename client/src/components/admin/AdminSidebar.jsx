import { NavLink, Link } from 'react-router-dom';

export default function AdminSidebar({ open = false, onClose }) {
  return (
    <>
      {open && <div className="admin-sidebar-backdrop" aria-hidden="true" onClick={onClose} />}
      <aside className={`admin-sidebar ${open ? 'is-open' : ''}`} aria-label="Admin navigation">
        <div className="admin-sidebar-brand">
          <Link className="brand" to="/" onClick={onClose}>
            <span className="brand-mark">R</span>resolve<span className="brand-x">x</span>
          </Link>
          <span className="admin-badge">Admin</span>
        </div>
        <nav className="admin-sidebar-nav">
          <NavLink to="/admin" end onClick={onClose} className={({ isActive }) => isActive ? 'is-active' : ''}>
            Overview
          </NavLink>
          <NavLink to="/admin/issues" onClick={onClose} className={({ isActive }) => isActive ? 'is-active' : ''}>
            Manage Issues
          </NavLink>
          <Link to="/issues" onClick={onClose}>
            Public Issue Feed
          </Link>
          <Link to="/" onClick={onClose}>
            Back to Home
          </Link>
        </nav>
      </aside>
    </>
  );
}
