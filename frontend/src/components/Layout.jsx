import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Layout = ({ children, totalSpent = 0 }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: 'DB' },
    { name: 'Expenses', path: '/expenses', icon: 'INR' },
    { name: 'Budgets & Goals', path: '/budgets', icon: '%' },
    { name: 'Settings', path: '/settings', icon: 'ST' }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar glass-panel">
        <div className="sidebar-logo">
          <span className="logo-mark">AV</span>
          <span className="logo-text">AetherVault</span>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} className={`nav-item ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-insight">
          <span>This month</span>
          <strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(totalSpent || 0))}</strong>
          <small>Total tracked spending</small>
        </div>

        <div className="sidebar-footer">
          <div className="user-badge">
            <div className="avatar">{user?.username?.[0]?.toUpperCase() || 'U'}</div>
            <div className="user-info">
              <span className="username">{user?.username}</span>
              <span className="email">{user?.email}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-logout" title="Log Out">
            Logout
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="main-header glass-panel">
          <div className="header-search">
            <span className="search-icon">Search</span>
            <input type="text" placeholder="Use the Expenses page to search transactions" disabled />
          </div>
          <div className="header-actions">
            <div className="date-indicator">
              {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
            <div className="avatar-header">{user?.username?.[0]?.toUpperCase() || 'U'}</div>
          </div>
        </header>

        <main className="content-container">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
