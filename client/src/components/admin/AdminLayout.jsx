import { useState } from 'react';
import AdminSidebar from './AdminSidebar.jsx';
import AdminHeader from './AdminHeader.jsx';

export default function AdminLayout({ title, subtitle, actions, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="admin-shell">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="admin-content">
        <AdminHeader
          title={title}
          subtitle={subtitle}
          actions={actions}
          onToggleSidebar={() => setSidebarOpen(value => !value)}
        />
        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
