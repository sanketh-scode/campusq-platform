import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { campusqApi } from '../api/apiClient';
import {
  BellIcon,
  BuildingIcon,
  LogoutIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
} from './Icons';

export default function DashboardShell({
  navItems,
  activeKey,
  onSelectNav,
  greeting,
  subtitle,
  roleLabel,
  extraHeaderSlot = null,
  globalSearchProps = null,
  children,
}) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openNotifs, setOpenNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const loadUnread = async () => {
    if (!user) return;
    try {
      const res = await campusqApi.getUnreadNotificationCount();
      setUnreadCount(res?.unreadCount || 0);
    } catch {
      // Ignore background polling errors
    }
  };

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const list = await campusqApi.getNotifications();
      setNotifications(list || []);
      setUnreadCount((list || []).filter((n) => !n.read).length);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (!user) return;
    loadUnread();
    const timer = setInterval(() => {
      if (!document.hidden) loadUnread();
    }, 25000);
    return () => clearInterval(timer);
  }, [user]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setOpenNotifs(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleToggleNotifs = () => {
    const next = !openNotifs;
    setOpenNotifs(next);
    if (next) loadNotifications();
  };

  const handleMarkRead = async (id) => {
    try {
      await campusqApi.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await campusqApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const mobileQuickItems = navItems.slice(0, 4);

  return (
    <div className="app-shell">
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-logo">Q</div>
            <div>
              <div className="sidebar-brand-title">CampusQ</div>
              <div className="sidebar-brand-sub">Campus Commerce OS</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`sidebar-item ${activeKey === item.key ? 'active' : ''}`}
                onClick={() => {
                  onSelectNav(item.key);
                  setMobileOpen(false);
                }}
              >
                <span className="sidebar-item-left">
                  <span className="sidebar-item-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                  <span className="sidebar-badge">{item.badge}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          {user?.collegeCode && (
            <div className="sidebar-college-card">
              <div className="sidebar-college-code">
                <BuildingIcon size={14} />
                <span>{user.collegeCode}</span>
              </div>
              <div className="sidebar-college-name">
                {user.collegeName || 'Campus Services'}
              </div>
            </div>
          )}
          <button type="button" className="sidebar-item" onClick={handleLogout}>
            <span className="sidebar-item-left">
              <LogoutIcon size={17} />
              <span>Log Out</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="shell-main">
        <header className="top-header">
          <div className="row-gap" style={{ flex: 1, minWidth: 220 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              <MenuIcon size={18} />
            </button>
            <div className="top-greeting">
              <h1>{greeting}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>

          {globalSearchProps && (
            <div className="header-search-wrap">
              <SearchIcon size={15} className="header-search-icon" />
              <input
                type="search"
                className="header-search-input"
                placeholder={globalSearchProps.placeholder || 'Search...'}
                value={globalSearchProps.value}
                onChange={(e) => globalSearchProps.onChange(e.target.value)}
                aria-label={globalSearchProps.placeholder || 'Search'}
              />
            </div>
          )}

          <div className="top-actions">
            {extraHeaderSlot}

            <span className="role-pill">
              {roleLabel || (user?.role === 'STAFF' ? 'Staff Priority' : user?.role)}
            </span>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>

            <div className="notif-wrap" ref={notifRef}>
              <button
                type="button"
                className="notif-btn"
                onClick={handleToggleNotifs}
                aria-label="Notifications"
                aria-expanded={openNotifs}
              >
                <BellIcon size={17} />
                {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
              </button>

              {openNotifs && (
                <div className="notif-dropdown">
                  <div className="row-between" style={{ marginBottom: 10 }}>
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="admin-subtle-link"
                        onClick={handleMarkAllRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="muted" style={{ margin: '10px 0' }}>
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`notif-item ${!n.read ? 'unread' : ''}`}
                        onClick={() => !n.read && handleMarkRead(n.id)}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{n.title}</div>
                        <div className="muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>
                          {n.message}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="avatar-pill">
              <span className="avatar-circle">{initials}</span>
              <span className="avatar-name">{user?.fullName}</span>
            </div>
          </div>
        </header>

        <main className="shell-content">{children}</main>

        <nav className="mobile-bottom-nav" aria-label="Quick mobile navigation">
          {mobileQuickItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`mobile-bottom-item ${activeKey === item.key ? 'active' : ''}`}
              onClick={() => onSelectNav(item.key)}
            >
              <span className="mobile-bottom-icon">
                {item.icon}
                {item.badge > 0 && <span className="mobile-bottom-dot">{item.badge}</span>}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
