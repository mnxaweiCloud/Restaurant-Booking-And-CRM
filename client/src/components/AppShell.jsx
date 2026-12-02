import { NavLink, Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  LayoutGrid,
  Clock,
  Users,
  BarChart3,
  CalendarPlus,
  Moon,
  Sun,
  LogOut,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/host', label: 'Floor Plan', mobileLabel: 'Host', icon: UtensilsCrossed },
  { to: '/tables', label: 'Floor Setup', mobileLabel: 'Setup', icon: LayoutGrid },
  { to: '/waitlist', label: 'Waitlist', mobileLabel: 'Waitlist', icon: Clock },
  { to: '/guests', label: 'Guest CRM', mobileLabel: 'Guests', icon: Users },
  { to: '/analytics', label: 'Analytics', mobileLabel: 'Shift', icon: BarChart3 },
];

export default function AppShell({
  servicePeriod,
  onServicePeriodChange,
  statusPillText,
  primaryActionLabel,
  onPrimaryAction,
  children,
}) {
  const { user, logout, theme, toggleTheme } = useAuth();

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-block">
            <Link to="/host" className="brand-mark" aria-label="TablePulse Home">
              TP
            </Link>
            <div>
              <div className="brand-title-row">
                <span className="brand-title">TablePulse</span>
                <span className="brand-tag">CRM</span>
              </div>
              <p className="brand-subtitle">Main St. Bistro · {todayFormatted}</p>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Primary workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <Link to="/book" className="nav-tab" title="Open Public Customer Booking Page">
              <CalendarPlus size={16} />
              <span>Public Book</span>
            </Link>
          </nav>

          <div className="topbar-actions">
            {onServicePeriodChange && (
              <div className="segmented-control" role="tablist" aria-label="Service period">
                <button
                  type="button"
                  role="tab"
                  aria-selected={servicePeriod === 'lunch'}
                  className={`segmented-btn ${servicePeriod === 'lunch' ? 'active' : ''}`}
                  onClick={() => onServicePeriodChange('lunch')}
                >
                  Lunch
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={servicePeriod === 'dinner'}
                  className={`segmented-btn ${servicePeriod === 'dinner' ? 'active' : ''}`}
                  onClick={() => onServicePeriodChange('dinner')}
                >
                  Dinner
                </button>
              </div>
            )}

            {statusPillText && (
              <div className="covers-pill">
                <span className="live-dot" aria-hidden="true" />
                <span>{statusPillText}</span>
              </div>
            )}

            {primaryActionLabel && onPrimaryAction && (
              <button type="button" className="btn btn-primary" onClick={onPrimaryAction}>
                <Plus size={16} />
                <span>{primaryActionLabel}</span>
              </button>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} service mode`}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            {user && (
              <div className="staff-pill">
                <span className="staff-pill-name">{user.name}</span>
                <span className="role-chip">{user.role}</span>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {children}

      <nav className="mobile-bottom-nav" aria-label="Mobile workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `mobile-bottom-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.mobileLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
