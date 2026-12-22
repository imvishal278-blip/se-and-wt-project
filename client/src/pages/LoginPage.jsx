import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, Building2, Database, GraduationCap, KeyRound, Shield, UserCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const PORTAL_ROLES = [
  {
    key: 'student',
    dbRole: 'student',
    label: 'Student Portal',
    short: 'Student',
    username: 'student',
    passwordHint: 'student@123',
    icon: GraduationCap,
  },
  {
    key: 'reviewer',
    dbRole: 'reviewer',
    label: 'Viewer / Reviewer',
    short: 'Viewer',
    username: 'viewer',
    passwordHint: 'veiwer@123',
    icon: UserCheck,
  },
  {
    key: 'admin',
    dbRole: 'admin',
    label: 'Admin Portal',
    short: 'Admin',
    username: 'admin',
    passwordHint: 'admin@123',
    icon: Shield,
  },
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [selectedPortal, setSelectedPortal] = useState('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState('student');
  const [regDept, setRegDept] = useState('Computer Science & Engineering');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activePortal = PORTAL_ROLES.find((p) => p.key === selectedPortal) || PORTAL_ROLES[0];

  function routeAfterAuth(userRole) {
    if (userRole === 'admin') return '/admin';
    if (userRole === 'reviewer') return '/reviews';
    return '/showcase';
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(identifier, password, activePortal.dbRole);
      navigate(routeAfterAuth(loggedIn.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await register({
        name: regName,
        username: regUsername,
        email: regEmail,
        role: regRole,
        department: regDept,
        password: regPassword,
      });
      navigate(routeAfterAuth(created.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials(portal) {
    setSelectedPortal(portal.key);
    setMode('login');
    setIdentifier(portal.username);
    setPassword(portal.passwordHint);
    setError('');
  }

  async function quickEnterDemo(portal) {
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(portal.username, portal.passwordHint, portal.dbRole);
      navigate(routeAfterAuth(loggedIn.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="campus-gate" data-testid="campus-login-gate">
      <div
        className="campus-bg-layer"
        style={{ backgroundImage: "url('/kle-campus.jpg')" }}
        aria-hidden="true"
      />
      <div className="campus-bg-overlay" aria-hidden="true" />

      <div className="campus-gate-content">
        <div className="campus-hero-copy">
          <span className="campus-pill">
            <Building2 size={15} />
            KLE Technological University · Dr. M. S. Sheshgiri Campus, Belagavi
          </span>
          <h1>Student Project Showcase &amp; Peer Review Portal</h1>
          <p>
            Publish capstone innovations aligned with UN SDG 4 &amp; SDG 9, generate verifiable QR
            &amp; PDF showcase cards, manage rubric-based peer reviews, and track versioned
            revisions.
          </p>

          <div style={{ display: 'grid', gap: 10, maxWidth: 480 }}>
            {PORTAL_ROLES.map((portal) => {
              const Icon = portal.icon;
              return (
                <div
                  key={portal.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Icon size={17} />
                    <div>
                      <strong>{portal.label}</strong>
                      <div className="mono" style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>
                        user: {portal.username} · pass: {portal.passwordHint}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fillDemoCredentials(portal)}
                      data-testid={`autofill-${portal.key}`}
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={submitting}
                      onClick={() => quickEnterDemo(portal)}
                      data-testid={`demo-login-${portal.key}`}
                    >
                      Enter
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <Link
              to="/showcase"
              className="btn btn-secondary"
              style={{ background: 'rgba(255,255,255,0.92)', color: '#0f172a' }}
              data-testid="public-showcase-link"
            >
              <Award size={16} />
              View Public Showcase (Everyone)
            </Link>
            <Link
              to="/storage"
              className="btn btn-secondary"
              style={{ background: 'rgba(15, 23, 42, 0.72)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.28)' }}
              data-testid="public-storage-link"
            >
              <Database size={16} />
              Backend &amp; DB Storage (Teacher Guide)
            </Link>
          </div>
        </div>

        <div className="floating-auth-card" data-testid="floating-auth-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>
                {mode === 'login' ? 'Portal Sign In' : 'New User Registration'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                KLE Dr. MSSCET Campus Access Gate
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`pill-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                data-testid="tab-login"
              >
                Sign In
              </button>
              <button
                type="button"
                className={`pill-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                data-testid="tab-register"
              >
                Register
              </button>
            </div>
          </div>

          {error && (
            <div className="alert alert-error" data-testid="auth-error">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit}>
              <div className="portal-role-tabs" role="tablist" aria-label="Select portal role">
                {PORTAL_ROLES.map((portal) => {
                  const Icon = portal.icon;
                  return (
                    <button
                      key={portal.key}
                      type="button"
                      role="tab"
                      aria-selected={selectedPortal === portal.key}
                      className={`portal-role-tab ${selectedPortal === portal.key ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedPortal(portal.key);
                        setError('');
                      }}
                      data-testid={`portal-tab-${portal.key}`}
                    >
                      <Icon size={16} />
                      <span>{portal.short}</span>
                    </button>
                  );
                })}
              </div>

              <div className="cred-hint-box">
                <span>
                  <strong>{activePortal.label}:</strong>{' '}
                  <code className="mono">{activePortal.username}</code> /{' '}
                  <code className="mono">{activePortal.passwordHint}</code>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemoCredentials(activePortal)}
                >
                  Use Demo
                </button>
              </div>

              <div className="field">
                <label htmlFor="auth-username">Username or Email</label>
                <input
                  id="auth-username"
                  className="input"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={`Enter "${activePortal.username}" or email`}
                  required
                  data-testid="auth-email-input"
                />
              </div>

              <div className="field">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`Enter ${activePortal.passwordHint}`}
                  required
                  data-testid="auth-password-input"
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={submitting}
                data-testid="auth-submit-btn"
              >
                <KeyRound size={16} />
                {submitting ? 'Verifying...' : `Enter ${activePortal.label}`}
              </button>

              <p style={{ margin: '14px 0 0', textAlign: 'center', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                New student or faculty reviewer?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: 'var(--primary)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  data-testid="switch-to-register-link"
                >
                  Create an account
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit}>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label htmlFor="reg-name">Full Name</label>
                  <input
                    id="reg-name"
                    className="input"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Riya Sharma"
                    required
                    data-testid="auth-name-input"
                  />
                </div>
                <div className="field">
                  <label htmlFor="reg-username">Username</label>
                  <input
                    id="reg-username"
                    className="input"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="e.g. riya26"
                    required
                    data-testid="reg-username-input"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="reg-email">University Email</label>
                <input
                  id="reg-email"
                  type="email"
                  className="input"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="riya@kletech.ac.in"
                  required
                  data-testid="reg-email-input"
                />
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label htmlFor="reg-role">Account Role</label>
                  <select
                    id="reg-role"
                    className="select"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                    data-testid="auth-role-select"
                  >
                    <option value="student">Student</option>
                    <option value="reviewer">Viewer / Peer Reviewer</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="reg-dept">Department</label>
                  <input
                    id="reg-dept"
                    className="input"
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value)}
                    data-testid="auth-dept-input"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="reg-password">Password (min 6 chars)</label>
                <input
                  id="reg-password"
                  type="password"
                  className="input"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create password"
                  required
                  data-testid="reg-password-input"
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={submitting}
                data-testid="register-submit-btn"
              >
                <UserPlus size={16} />
                {submitting ? 'Creating Account...' : 'Register & Enter Portal'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
