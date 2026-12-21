import { useEffect, useState } from 'react';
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
import { listIssues } from './services/issueApi.js';

const pretty = value => value?.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase()) || '';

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
                Get Started <span>↗</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function LandingIssueCard({ issue }) {
  return (
    <article className="feed-issue-card landing-preview-card">
      <div className="feed-issue-top">
        <span className={`feed-status status-${issue.status}`}>{pretty(issue.status)}</span>
        <span className={`feed-priority priority-${issue.priority}`}>{pretty(issue.priority)} priority</span>
      </div>
      <h3><Link to={`/issues/${issue._id}`}>{issue.title}</Link></h3>
      <p className="feed-issue-description">{issue.description}</p>
      <div className="card-footer">
        <span className="location"><span>⌖</span>{issue.location}</span>
        <Link className="admin-text-link" to={`/issues/${issue._id}`}>View →</Link>
      </div>
    </article>
  );
}

function Home() {
  const { status } = useAuth();
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    listIssues({ page: 1, limit: 3 }, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setRecentIssues(result.issues || []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRecentIssues([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span /> COMMUNITY ISSUE TRACKING</div>
            <h1>See a problem?<br /><em>Let’s solve it.</em></h1>
            <p>Report maintenance, safety, or utility issues in minutes. Upvote shared concerns, discuss updates, and track every step until resolution.</p>
            <div className="hero-cta-group">
              {status === 'authenticated' ? (
                <>
                  <Link className="button button-dark" to="/report">Report an Issue <span>↗</span></Link>
                  <Link className="button button-outline" to="/issues">Browse Issues</Link>
                </>
              ) : (
                <>
                  <Link className="button button-dark" to="/register">Get Started <span>↗</span></Link>
                  <Link className="button button-outline" to="/login">Sign in</Link>
                  <Link className="text-link" to="/issues">Browse issues <span>→</span></Link>
                </>
              )}
            </div>
            <div className="community-proof">
              <div className="avatars"><span>A</span><span>M</span><span>J</span><span>+</span></div>
              <p><strong>Transparent workflow</strong> from report to resolution</p>
            </div>
          </div>
          <div className="hero-visual" aria-label="Illustration of a thriving neighborhood">
            <div className="sun" /><div className="cloud cloud-one" /><div className="cloud cloud-two" />
            <div className="hill hill-back" /><div className="hill hill-front" />
            <div className="house"><div className="roof" /><div className="house-body"><span /><span /></div></div>
            <div className="tree tree-one"><i /><b /></div><div className="tree tree-two"><i /><b /></div>
            <div className="path" /><div className="pin"><span>✓</span></div>
            <div className="note note-one"><span>✳</span> Issue resolved!</div>
            <div className="note note-two"><span>♡</span> Live activity timeline</div>
          </div>
        </section>

        <section className="stats" aria-label="Key platform capabilities">
          <div><strong>Report</strong><small>Submit issues in minutes</small></div>
          <div><strong>Support</strong><small>Upvote shared concerns</small></div>
          <div><strong>Track</strong><small>Full activity timeline</small></div>
          <div className="stats-note"><span>✳</span><p>Better together, one neighborhood at a time.</p></div>
        </section>

        <section id="how-it-works" className="how-grid" aria-label="How ResolveX works">
          <article className="how-card">
            <span className="how-step">1</span>
            <h3>Report an issue</h3>
            <p>Share the title, category, location, and details so administrators can act quickly.</p>
          </article>
          <article className="how-card">
            <span className="how-step">2</span>
            <h3>Vote &amp; discuss</h3>
            <p>Neighbors support existing reports and add updates directly in the comment thread.</p>
          </article>
          <article className="how-card">
            <span className="how-step">3</span>
            <h3>Track resolution</h3>
            <p>Follow status, priority, assignment, and every change in the chronological timeline.</p>
          </article>
        </section>

        <section className="issues-section" id="issues">
          <div className="section-heading">
            <div>
              <div className="eyebrow">LIVE FROM THE COMMUNITY</div>
              <h2>Recent reports <em>near you</em></h2>
              <p>Latest issues loaded directly from the ResolveX database.</p>
            </div>
            <Link className="view-all" to="/issues">View all issues <span>↗</span></Link>
          </div>
          {loading ? (
            <p className="feed-message" role="status">Loading recent reports…</p>
          ) : recentIssues.length > 0 ? (
            <div className="issue-grid">
              {recentIssues.map(issue => <LandingIssueCard key={issue._id} issue={issue} />)}
            </div>
          ) : (
            <div className="landing-empty">
              <p>No reports have been submitted yet. Be the first to share an issue with your community.</p>
              <Link className="button button-dark" to={status === 'authenticated' ? '/report' : '/register'}>
                {status === 'authenticated' ? 'Report first issue' : 'Get Started'}
              </Link>
            </div>
          )}
          <div className="browse-more"><Link to="/issues">See all community issues <span>→</span></Link></div>
        </section>

        <section className="bottom-cta">
          <span className="cta-spark">✳</span>
          <div>
            <h2>Your neighborhood needs <em>your voice.</em></h2>
            <p>Sign up in seconds to report issues, vote on priorities, and follow resolutions.</p>
          </div>
          <Link className="button button-light" to={status === 'authenticated' ? '/report' : '/register'}>
            {status === 'authenticated' ? 'Make a report' : 'Get Started'} <span>↗</span>
          </Link>
        </section>
      </main>
      <footer>
        <Link className="brand" to="/"><span className="brand-mark">R</span>resolve<span className="brand-x">x</span></Link>
        <span>© 2026 ResolveX. Built for better neighborhoods.</span>
        <Link to="/issues">Made for communities <span>✳</span></Link>
      </footer>
    </>
  );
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
