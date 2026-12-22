import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ShowcasePage from './pages/ShowcasePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SubmitProjectPage from './pages/SubmitProjectPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ReviewQueuePage from './pages/ReviewQueuePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import PublicProjectPage from './pages/PublicProjectPage.jsx';
import StorageGuidePage from './pages/StorageGuidePage.jsx';

function LandingGate() {
  const { user } = useAuth();
  if (!user) return <LoginPage />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'reviewer') return <Navigate to="/reviews" replace />;
  return <Navigate to="/showcase" replace />;
}

function RequireUser({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return <div className="container page">Loading portal session...</div>;
  }

  const isAuthGateRoute = ['/', '/login'].includes(location.pathname);
  const showShell = Boolean(user) || !isAuthGateRoute;

  return (
    <div className={showShell ? 'app-shell' : ''}>
      {showShell && (
        <>
          <div className="app-backdrop" aria-hidden="true">
            <div
              className="app-backdrop-campus"
              style={{ backgroundImage: "url('/kle-campus.jpg')" }}
            />
            <div className="app-backdrop-grid" />
          </div>
          <Navbar />
        </>
      )}
      <Routes>
        <Route path="/" element={<LandingGate />} />
        <Route path="/login" element={<LandingGate />} />
        <Route path="/project/:uuid" element={<PublicProjectPage />} />
        <Route path="/showcase" element={<ShowcasePage />} />
        <Route path="/storage" element={<StorageGuidePage />} />
        <Route path="/submit" element={<RequireUser><SubmitProjectPage /></RequireUser>} />
        <Route path="/dashboard" element={<RequireUser><DashboardPage /></RequireUser>} />
        <Route path="/reviews" element={<RequireUser><ReviewQueuePage /></RequireUser>} />
        <Route path="/admin" element={<RequireUser><AdminPage /></RequireUser>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
