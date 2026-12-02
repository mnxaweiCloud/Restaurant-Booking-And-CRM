import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import HostCommandCenter from './pages/HostCommandCenter';
import TableManagementPage from './pages/TableManagementPage';
import GuestCrmPage from './pages/GuestCrmPage';
import WaitlistPage from './pages/WaitlistPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PublicBookingPage from './pages/PublicBookingPage';
import PublicLookupPage from './pages/PublicLookupPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="auth-page">
        <div className="panel-surface">Loading TablePulse Bistro CRM...</div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/book" element={<PublicBookingPage />} />
          <Route path="/lookup" element={<PublicLookupPage />} />

          <Route
            path="/host"
            element={
              <ProtectedRoute>
                <HostCommandCenter />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tables"
            element={
              <ProtectedRoute>
                <TableManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/guests"
            element={
              <ProtectedRoute>
                <GuestCrmPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/waitlist"
            element={
              <ProtectedRoute>
                <WaitlistPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <AnalyticsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/host" replace />} />
          <Route path="*" element={<Navigate to="/host" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
