import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../App';

export default function RequestModal({ targetUser, onClose, onSuccess }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    skillOffered: user?.skillsToTeach?.[0] || '',
    skillRequested: targetUser?.skillsToTeach?.[0] || '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axios.post('/requests', {
        receiverId: targetUser._id,
        ...form
      });
      setSuccess(true);
      setTimeout(() => { onClose(); onSuccess?.(); }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={modalStyles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={modalStyles.modal}>
        <div style={modalStyles.header}>
          <h2 style={modalStyles.title}>📬 Request a Session</h2>
          <button style={modalStyles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={modalStyles.target}>
          <div style={modalStyles.targetAvatar}>
            {targetUser.profilePicture
              ? <img src={targetUser.profilePicture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <span style={{ color: '#fff', fontWeight: 700 }}>{targetUser.name?.[0]}</span>
            }
          </div>
          <div>
            <strong>{targetUser.name}</strong>
            <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: 0 }}>
              ⭐ {targetUser.rating || 0} · {targetUser.totalReviews || 0} reviews
            </p>
          </div>
        </div>

        {success ? (
          <div className="alert alert-success" style={{ textAlign: 'center', fontSize: '1.1rem' }}>
            ✅ Request sent successfully!
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label>Skill you're offering</label>
              {user?.skillsToTeach?.length > 0 ? (
                <select
                  className="form-control"
                  value={form.skillOffered}
                  onChange={e => setForm({...form, skillOffered: e.target.value})}
                >
                  {user.skillsToTeach.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              ) : (
                <input
                  type="text" className="form-control"
                  placeholder="What skill can you offer?"
                  value={form.skillOffered}
                  onChange={e => setForm({...form, skillOffered: e.target.value})}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label>Skill you want to learn from them</label>
              {targetUser?.skillsToTeach?.length > 0 ? (
                <select
                  className="form-control"
                  value={form.skillRequested}
                  onChange={e => setForm({...form, skillRequested: e.target.value})}
                >
                  {targetUser.skillsToTeach.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              ) : (
                <input
                  type="text" className="form-control"
                  placeholder="What do you want to learn?"
                  value={form.skillRequested}
                  onChange={e => setForm({...form, skillRequested: e.target.value})}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label>Message (optional)</label>
              <textarea
                className="form-control" rows={3}
                placeholder="Introduce yourself and explain what you'd like to swap..."
                value={form.message}
                onChange={e => setForm({...form, message: e.target.value})}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                {loading ? '⏳ Sending...' : '📬 Send Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const modalStyles = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 2000, padding: 20,
  },
  modal: {
    background: '#fff', borderRadius: 16, padding: 32, width: '100%', maxWidth: 480,
    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: '1.3rem', fontWeight: 700, color: '#2c3e50' },
  closeBtn: {
    background: 'none', border: 'none', fontSize: '1.2rem',
    cursor: 'pointer', color: '#6b7280',
  },
  target: {
    display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
    background: '#f7f8fc', borderRadius: 10, marginBottom: 20,
  },
  targetAvatar: {
    width: 44, height: 44, borderRadius: '50%', overflow: 'hidden',
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
};
