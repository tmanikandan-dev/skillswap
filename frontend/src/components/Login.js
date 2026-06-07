import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../App';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [form, setForm]       = useState({ email: '', password: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post('/auth/login', form);
      login(data.user, data.token);
      navigate('/matches');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Logo */}
        <div style={styles.logoWrap}>
          <span style={styles.logoIcon}>⚡</span>
          <h1 style={styles.logoText}>SkillSwap</h1>
          <p style={styles.tagline}>Teach what you know. Learn what you love.</p>
        </div>

        <h2 style={styles.title}>Welcome back!</h2>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email address</label>
            <input
              type="email" name="email" className="form-control"
              placeholder="you@example.com"
              value={form.email} onChange={handleChange} required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password" name="password" className="form-control"
              placeholder="Enter your password"
              value={form.password} onChange={handleChange} required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? '⏳ Logging in...' : '🚀 Login'}
          </button>
        </form>

        <p style={styles.switchText}>
          Don't have an account? <Link to="/register"><strong>Sign up free</strong></Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #e8e6ff 0%, #fce4ec 100%)',
    padding: 20,
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    padding: '40px 36px',
    width: '100%',
    maxWidth: 420,
    boxShadow: '0 20px 60px rgba(108,99,255,0.18)',
  },
  logoWrap: { textAlign: 'center', marginBottom: 32 },
  logoIcon: { fontSize: '3rem', display: 'block', marginBottom: 8 },
  logoText: { fontSize: '2rem', fontWeight: 800, color: '#6C63FF', margin: 0 },
  tagline: { color: '#6b7280', fontSize: '0.9rem', marginTop: 6 },
  title: { fontSize: '1.4rem', fontWeight: 700, color: '#2c3e50', marginBottom: 24 },
  switchText: { textAlign: 'center', marginTop: 24, color: '#6b7280', fontSize: '0.9rem' },
};
