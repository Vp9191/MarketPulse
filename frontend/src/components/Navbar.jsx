import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getMarketStatus } from '../services/marketApi';
import {
  TrendingUp,
  LayoutDashboard,
  Briefcase,
  Newspaper,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [marketStatus, setMarketStatus] = useState(null);

  // Fetch market status on mount and every 60s
  useEffect(() => {
    let mounted = true;
    const fetchStatus = async () => {
      try {
        const status = await getMarketStatus();
        if (mounted) setMarketStatus(status);
      } catch {
        /* ignore */
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 60000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/portfolio', icon: Briefcase, label: 'Portfolio' },
    { to: '/news', icon: Newspaper, label: 'News' },
  ];

  const userInitial = user?.displayName
    ? user.displayName.charAt(0).toUpperCase()
    : user?.email?.charAt(0).toUpperCase() || '?';

  return (
    <>
      {/* Mobile top bar */}
      <div className="mobile-nav">
        <div className="mobile-nav-brand">
          <div
            className="sidebar-logo"
            style={{ width: 32, height: 32, fontSize: '0.8rem' }}
          >
            <TrendingUp size={16} />
          </div>
          MarketPulse
          {marketStatus && (
            <span
              className={`badge ${marketStatus.isOpen ? 'badge-success' : 'badge-danger'}`}
              style={{ marginLeft: 8, fontSize: '0.6rem', padding: '2px 6px' }}
            >
              {marketStatus.isOpen ? 'Open' : 'Closed'}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="btn btn-icon btn-ghost" onClick={toggleTheme}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Backdrop */}
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'visible' : ''}`}
        onClick={closeSidebar}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <TrendingUp size={18} />
          </div>
          <span className="sidebar-brand">MarketPulse</span>
          {marketStatus && (
            <span
              className={`badge ${marketStatus.isOpen ? 'badge-success' : 'badge-danger'}`}
              style={{ marginLeft: 8, fontSize: '0.6rem', padding: '2px 6px' }}
            >
              {marketStatus.isOpen ? 'Open' : 'Closed'}
            </span>
          )}
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Menu</div>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
              onClick={closeSidebar}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}

          <div className="sidebar-section-label" style={{ marginTop: 16 }}>
            Preferences
          </div>
          <button
            className="sidebar-link"
            onClick={toggleTheme}
            style={{ width: '100%' }}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{userInitial}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">
                {user?.displayName || 'User'}
              </div>
              <div className="sidebar-user-email">{user?.email}</div>
            </div>
            <button
              className="btn btn-icon btn-ghost"
              onClick={handleLogout}
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
