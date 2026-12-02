import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ShieldCheck, CalendarPlus, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('host');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password, role);
      }
      navigate('/host');
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (demoRole) => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin(demoRole);
      navigate('/host');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand-block">
          <div className="brand-mark">TP</div>
          <div>
            <div className="brand-title-row">
              <span className="brand-title">TablePulse Bistro CRM</span>
              <span className="brand-tag">MERN</span>
            </div>
            <p className="brand-subtitle">Main St. Bistro · Host Stand &amp; Table Operations</p>
          </div>
        </div>

        {/* One-Click Portfolio Demo Box */}
        <div className="demo-box">
          <div className="panel-header">
            <span className="field-label">Instant Portfolio Demo Access</span>
            <Sparkles size={15} color="var(--color-primary)" />
          </div>
          <p className="brand-subtitle">
            Explore live floor seating, reservations, waitlist SMS, guest CRM, and shift analytics without registering.
          </p>
          <div className="demo-btn-grid">
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => handleDemo('host')}
            >
              Demo Host Login
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={() => handleDemo('admin')}
            >
              <ShieldCheck size={15} />
              Demo Manager
            </button>
          </div>
        </div>

        <div className="segmented-control" role="tablist">
          <button
            type="button"
            className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Staff Sign In
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Staff Account
          </button>
        </div>

        {error && <div className="alert-banner alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="field-group">
          {mode === 'register' && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="staff-name">Full Name</label>
                <input
                  id="staff-name"
                  className="input"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jordan Rivera"
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="staff-role">Role</label>
                <select
                  id="staff-role"
                  className="select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="host">Floor Host</option>
                  <option value="manager">Floor Manager</option>
                </select>
              </div>
            </>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="staff-email">Staff Email</label>
            <input
              id="staff-email"
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="host@tablepulse.io"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="staff-password">Password</label>
            <input
              id="staff-password"
              className="input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : mode === 'login' ? 'Sign In to Command Center' : 'Register & Enter'}
          </button>
        </form>

        <div className="inspector-divider" />

        <div className="demo-btn-grid">
          <Link to="/book" className="btn btn-outline btn-sm">
            <CalendarPlus size={14} />
            Customer Booking
          </Link>
          <Link to="/lookup" className="btn btn-outline btn-sm">
            <Search size={14} />
            Booking Lookup
          </Link>
        </div>
      </div>
    </div>
  );
}
