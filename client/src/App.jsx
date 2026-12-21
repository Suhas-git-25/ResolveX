import { useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import ApiConnectionStatus from './components/ApiConnectionStatus.jsx';
import { ProtectedRoute, AdminRoute } from './components/AuthRoutes.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { useAuth } from './auth/AuthContext.jsx';
import IssueFeed from './components/IssueFeed.jsx';
import CreateIssue from './pages/CreateIssue.jsx';
import IssueDetails from './pages/IssueDetails.jsx';
import MyIssues from './pages/MyIssues.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminIssueManagement from './pages/AdminIssueManagement.jsx';
import AdminIssueDetails from './pages/AdminIssueDetails.jsx';

const issues = [
  { category: 'Roads & transport', title: 'Pothole on Oak Street near the library', place: 'Oak Street · North District', status: 'In progress', votes: 28, icon: '↗', color: 'peach' },
  { category: 'Parks & public spaces', title: 'Broken lights along Riverside Park path', place: 'Riverside Park · Central', status: 'Under review', votes: 16, icon: '✳', color: 'mint' },
  { category: 'Waste & sanitation', title: 'Overflowing recycling bins at Market Square', place: 'Market Square · Downtown', status: 'Resolved', votes: 42, icon: '♻', color: 'lilac' },
];

function Header() {
  const { status, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  const navClass = ({ isActive }) => isActive ? 'nav-current' : '';

  return (
    <header className="topbar">
      <Link className="brand" to="/" onClick={close}>
        <span className="brand-mark">R</span>resolve<span className="brand-x">x</span>
      </Link>
      <button
        type="button"
        className="topbar-menu-toggle button-outline"
        aria-label="Toggle navigation menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(value => !value)}
      >
        ☰
      </button>
      <div className={`topbar-collapse ${menuOpen ? 'is-open' : ''}`}>
        <nav aria-label="Primary navigation">
          <NavLink className={navClass} to="/" end onClick={close}>Explore</NavLink>
          <NavLink className={navClass} to="/issues" onClick={close}>Issues</NavLink>
          {status === 'authenticated' && (
            <NavLink className={navClass} to="/my-issues" onClick={close}>My issues</NavLink>
          )}
          {status === 'authenticated' && user?.role === 'admin' && (
            <NavLink className={navClass} to="/admin" onClick={close}>Admin</NavLink>
          )}
        </nav>
        <div className="account">
          <ApiConnectionStatus />
          {status === 'authenticated' ? (
            <>
              <span className="account-name">{user.name}</span>
              <button
                type="button"
                className="button button-outline topbar-action"
                onClick={() => { close(); void logout(); }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link className="signin" to="/login" onClick={close}>Sign in</Link>
              <Link className="button button-dark topbar-action" to="/register" onClick={close}>
                Create account <span>↗</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function IssueCard({ issue }) {
  return <article className="issue-card"><div className={`issue-art ${issue.color}`}><span>{issue.icon}</span><small>{issue.category}</small></div><div className="issue-content"><div className="issue-meta"><span className={`status status-${issue.status.toLowerCase().replaceAll(' ', '-')}`}><i />{issue.status}</span><button className="more" aria-label="More issue actions">···</button></div><h3>{issue.title}</h3><p className="location"><span>⌖</span>{issue.place}</p><div className="card-footer"><button className="support"><span>↑</span> Support <b>{issue.votes}</b></button><span className="updates"><i />Updated today</span></div></div></article>;
}

function Home() {
  return <><main><section className="hero"><div className="hero-copy"><div className="eyebrow"><span /> YOUR NEIGHBORHOOD, BETTER</div><h1>See a problem?<br /><em>Let’s solve it.</em></h1><p>One small report can make a big difference. Bring your community together to fix what matters.</p><div className="hero-actions"><Link className="button button-dark" to="/report">Report an issue <span>↗</span></Link><Link className="text-link" to="/issues">Explore issues <span>→</span></Link></div><div className="community-proof"><div className="avatars"><span>A</span><span>M</span><span>J</span><span>+</span></div><p><strong>Built together</strong> for responsive communities</p></div></div><div className="hero-visual" aria-label="Illustration of a thriving neighborhood"><div className="sun"/><div className="cloud cloud-one"/><div className="cloud cloud-two"/><div className="hill hill-back"/><div className="hill hill-front"/><div className="house"><div className="roof"/><div className="house-body"><span/><span/></div></div><div className="tree tree-one"><i/><b/></div><div className="tree tree-two"><i/><b/></div><div className="path"/><div className="pin"><span>✓</span></div><div className="note note-one"><span>✳</span> Issue resolved!</div><div className="note note-two"><span>♡</span> Track progress live</div></div></section>
      <section className="stats"><div><strong>Report</strong><small>Submit issues in minutes</small></div><div><strong>Support</strong><small>Upvote shared concerns</small></div><div><strong>Track</strong><small>Full activity timeline</small></div><div className="stats-note"><span>✳</span><p>Better together, one neighborhood at a time.</p></div></section>
      <section className="issues-section" id="issues"><div className="section-heading"><div><div className="eyebrow">COMMUNITY IMPACT</div><h2>What’s happening <em>near you</em></h2><p>Small actions add up. Preview common report categories or browse live community issues.</p></div><Link className="view-all" to="/issues">View all issues <span>↗</span></Link></div><div className="issue-grid">{issues.map(issue => <IssueCard key={issue.title} issue={issue}/>)}</div><div className="browse-more"><Link to="/issues">See all community issues <span>→</span></Link></div></section>
      <section id="how-it-works" className="bottom-cta"><span className="cta-spark">✳</span><div><h2>Your neighborhood needs <em>your voice.</em></h2><p>It only takes a minute to report an issue and start making a change.</p></div><Link className="button button-light" to="/report">Make a report <span>↗</span></Link></section>
    </main><footer><Link className="brand" to="/"><span className="brand-mark">R</span>resolve<span className="brand-x">x</span></Link><span>© 2026 ResolveX. Built for better neighborhoods.</span><Link to="/issues">Made for communities <span>✳</span></Link></footer></>;
}

function Placeholder({ title }) { return <main className="placeholder"><div className="eyebrow">RESOLVEX</div><h1>{title}</h1><p>This page is part of the ResolveX foundation. Sign in and issue workflows will be added in a later phase.</p><Link className="button button-dark" to="/">Back to community <span>↗</span></Link></main>; }

export default function App() {
  const location = useLocation();
  const inAdminArea = location.pathname.startsWith('/admin');
  return <>{!inAdminArea && <Header/>}<Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/issues" element={<IssueFeed/>}/>
    <Route path="/issues/:id" element={<IssueDetails/>}/>
    <Route element={<ProtectedRoute/>}><Route path="/report" element={<CreateIssue/>}/><Route path="/issues/new" element={<CreateIssue/>}/><Route path="/my-issues" element={<MyIssues/>}/></Route>
    <Route element={<AdminRoute/>}>
      <Route path="/admin" element={<AdminDashboard/>}/>
      <Route path="/admin/issues" element={<AdminIssueManagement/>}/>
      <Route path="/admin/issues/:id" element={<AdminIssueDetails/>}/>
    </Route>
    <Route path="/login" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/>
    <Route path="*" element={<Placeholder title="Page not found"/>}/>
  </Routes></>;
}
