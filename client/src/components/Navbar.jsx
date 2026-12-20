import { NavLink, useNavigate } from 'react-router-dom';
import { Award, ClipboardCheck, FolderKanban, LogOut, PlusCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to={user ? '/showcase' : '/'} className="brand" data-testid="nav-brand">
          <span className="brand-mark">KLE</span>
          <span>
            <span className="brand-title">Project Showcase &amp; Peer Review</span>
            <span className="brand-sub">KLE Tech · Dr. M. S. Sheshgiri Campus, Belagavi</span>
          </span>
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/showcase"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            data-testid="nav-showcase"
          >
            <Award size={16} />
            Showcase
          </NavLink>

          {user && (user.role === 'student' || user.role === 'admin') && (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                data-testid="nav-dashboard"
              >
                <FolderKanban size={16} />
                {user.role === 'admin' ? 'My Projects' : 'My Submissions'}
              </NavLink>
              <NavLink
                to="/submit"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                data-testid="nav-submit"
              >
                <PlusCircle size={16} />
                Submit &amp; Preview
              </NavLink>
            </>
          )}

          {user && (user.role === 'reviewer' || user.role === 'admin') && (
            <NavLink
              to="/reviews"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              data-testid="nav-reviews"
            >
              <ClipboardCheck size={16} />
              Review Queue
            </NavLink>
          )}

          {user && user.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              data-testid="nav-admin"
            >
              <ShieldCheck size={16} />
              Admin Portal
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          {user && (
            <>
              <span className={`role-chip ${user.role}`} data-testid="nav-user-role">
                {user.role === 'reviewer' ? 'viewer' : user.role}
              </span>
              <span style={{ fontSize: '0.86rem', fontWeight: 600 }} data-testid="nav-user-name">
                {user.name}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
                data-testid="nav-logout"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
