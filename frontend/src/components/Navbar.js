import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate  = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname.startsWith(path);

  const navLinks = [
    { to: '/matches',  label: '✨ Matches' },
    { to: '/browse',   label: '🔍 Browse'  },
    { to: '/requests', label: '📬 Requests' },
    { to: '/chat',     label: '💬 Chat'    },
  ];

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        {/* Logo */}
        <Link to="/matches" style={styles.logo}>
          <span style={styles.logoIcon}>⚡</span>
          <span>SkillSwap</span>
        </Link>

        {/* Desktop Links */}
        <div style={styles.links}>
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              style={{
                ...styles.link,
                ...(isActive(link.to) ? styles.linkActive : {})
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* User Menu */}
        <div style={styles.userMenu}>
          <div style={styles.userInfo} onClick={() => navigate('/profile')}>
            <div style={styles.avatar}>
              {user?.profilePicture
                ? <img src={user.profilePicture} alt={user.name} style={styles.avatarImg} />
                : <span>{user?.name?.[0]?.toUpperCase()}</span>
              }
            </div>
            <span style={styles.userName}>{user?.name?.split(' ')[0]}</span>
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn} title="Logout">
            🚪
          </button>
        </div>

        {/* Mobile Hamburger */}
        <button style={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div style={styles.mobileMenu}>
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              style={styles.mobileLink}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link to="/profile" style={styles.mobileLink} onClick={() => setMenuOpen(false)}>
            👤 My Profile
          </Link>
          <button onClick={handleLogout} style={styles.mobileLinkBtn}>
            🚪 Logout
          </button>
        </div>
      )}
    </nav>
  );
}

const styles = {
  nav: {
    background: '#fff',
    boxShadow: '0 2px 15px rgba(108,99,255,0.1)',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
  },
  container: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '0 20px',
    height: 65,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: '1.4rem',
    fontWeight: 800,
    color: '#6C63FF',
    textDecoration: 'none',
  },
  logoIcon: { fontSize: '1.5rem' },
  links: {
    display: 'flex',
    gap: 4,
    '@media (max-width: 768px)': { display: 'none' },
  },
  link: {
    padding: '8px 14px',
    borderRadius: 8,
    color: '#6b7280',
    fontWeight: 600,
    fontSize: '0.9rem',
    textDecoration: 'none',
    transition: 'all 0.2s',
  },
  linkActive: {
    background: '#e8e6ff',
    color: '#6C63FF',
  },
  userMenu: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
    padding: '6px 10px',
    borderRadius: 8,
    transition: 'background 0.2s',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #6C63FF, #FF6584)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: 700,
    fontSize: '0.95rem',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%', objectFit: 'cover' },
  userName: { fontWeight: 600, color: '#374151', fontSize: '0.9rem' },
  logoutBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '1.1rem',
    padding: 6,
    borderRadius: 6,
  },
  hamburger: {
    display: 'none',
    background: 'none',
    border: 'none',
    fontSize: '1.4rem',
    cursor: 'pointer',
    color: '#374151',
    '@media (max-width: 768px)': { display: 'block' },
  },
  mobileMenu: {
    display: 'flex',
    flexDirection: 'column',
    padding: '12px 20px',
    borderTop: '1px solid #f3f4f6',
    background: '#fff',
  },
  mobileLink: {
    padding: '12px 4px',
    color: '#374151',
    fontWeight: 600,
    textDecoration: 'none',
    borderBottom: '1px solid #f3f4f6',
  },
  mobileLinkBtn: {
    padding: '12px 4px',
    background: 'none',
    border: 'none',
    color: '#e74c3c',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: '1rem',
  },
};
