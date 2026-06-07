import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../App';

export default function Register() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [form, setForm]       = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim() || form.name.length < 2) errs.name = 'Name must be at least 2 characters';
    if (!form.email.includes('@'))                  errs.email = 'Please enter a valid email';
    if (form.password.length < 6)                   errs.password = 'Password must be at least 6 characters';
    if (!/\d/.test(form.password))                  errs.password = 'Password must contain at least one number';
    if (form.password !== form.confirmPassword)     errs.confirmPassword = 'Passwords do not match';
    return errs;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setApiError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      const { data } = await axios.post('/auth/register', {
        name: form.name, email: form.email, password: form.password
      });
      login(data.user, data.token);
      navigate('/profile/edit');  // prompt new users to fill their profile
    } catch (err) {
      setApiError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logoWrap}>
          <span style={{ fontSize: '2.5rem' }}>⚡</span>
          <h1 style={styles.logoText}>SkillSwap</h1>
          <p style={styles.tagline}>Join the skill exchange community</p>
        </div>

        <h2 style={styles.title}>Create your account</h2>

        {apiError && <div className="alert alert-error">{apiError}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text" name="name" className="form-control"
              placeholder="John Doe"
              value={form.name} onChange={handleChange} required
            />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label>Email address</label>
            <input
              type="email" name="email" className="form-control"
              placeholder="you@example.com"
              value={form.email} onChange={handleChange} required
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password" name="password" className="form-control"
              placeholder="At least 6 characters with a number"
              value={form.password} onChange={handleChange} required
            />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password" name="confirmPassword" className="form-control"
              placeholder="Repeat your password"
              value={form.confirmPassword} onChange={handleChange} required
            />
            {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? '⏳ Creating account...' : '🎉 Create Account'}
          </button>
        </form>

        <p style={styles.switchText}>
          Already have an account? <Link to="/login"><strong>Login</strong></Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh', display: 'flex', alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #e8e6ff 0%, #fce4ec 100%)',
    padding: '30px 20px',
  },
  card: {
    background: '#fff', borderRadius: 16, padding: '40px 36px',
    width: '100%', maxWidth: 440,
    boxShadow: '0 20px 60px rgba(108,99,255,0.18)',
  },
  logoWrap: { textAlign: 'center', marginBottom: 28 },
  logoText: { fontSize: '1.8rem', fontWeight: 800, color: '#6C63FF', margin: '4px 0 0' },
  tagline: { color: '#6b7280', fontSize: '0.85rem', marginTop: 4 },
  title: { fontSize: '1.3rem', fontWeight: 700, color: '#2c3e50', marginBottom: 24 },
  switchText: { textAlign: 'center', marginTop: 20, color: '#6b7280', fontSize: '0.9rem' },
};
