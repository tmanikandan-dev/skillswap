import React, { useState, useEffect } from 'react';
import axios from 'axios';
import UserCard from './UserCard';
import RequestModal from './RequestModal';

export default function Matches() {
  const [matches, setMatches]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [filter, setFilter]           = useState('all'); // all | mutual | high

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const { data } = await axios.get('/matches');
        setMatches(data.matches || []);
      } catch {
        setError('Failed to load matches. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchMatches();
  }, []);

  const filtered = matches.filter(m => {
    if (filter === 'mutual') return m.isMutual;
    if (filter === 'high')   return m.matchScore >= 70;
    return true;
  });

  if (loading) return (
    <div className="spinner-wrapper"><div className="spinner" /></div>
  );

  return (
    <div className="page">
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>✨ Your Skill Matches</h1>
          <p style={styles.subtitle}>
            AI-powered matches based on your skills — {matches.length} found
          </p>
        </div>
        {/* Filter Pills */}
        <div style={styles.filters}>
          {[
            { key: 'all',    label: `All (${matches.length})` },
            { key: 'mutual', label: `🔄 Mutual (${matches.filter(m => m.isMutual).length})` },
            { key: 'high',   label: `🔥 High Match (${matches.filter(m => m.matchScore >= 70).length})` },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              style={{
                ...styles.filterBtn,
                ...(filter === f.key ? styles.filterBtnActive : {})
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Algorithm explainer */}
      <div style={styles.explainer}>
        <div style={styles.explainerGrid}>
          {[
            { icon: '🔄', label: 'Mutual Match', desc: 'Both of you can teach each other' },
            { icon: '📊', label: 'Match Score', desc: 'Based on skill overlap + rating + reviews' },
            { icon: '🧠', label: 'Fuzzy Logic', desc: 'JS matches JavaScript, ML matches Machine Learning' },
          ].map(item => (
            <div key={item.label} style={styles.explainerItem}>
              <span style={{ fontSize: '1.5rem' }}>{item.icon}</span>
              <div>
                <strong style={{ fontSize: '0.85rem' }}>{item.label}</strong>
                <p style={{ fontSize: '0.78rem', color: '#6b7280', margin: 0 }}>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Match Cards */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>No matches found</h3>
          <p>
            {matches.length === 0
              ? 'Update your profile with skills to teach and skills to learn to find your matches!'
              : 'Try adjusting the filter above.'
            }
          </p>
          <a href="/profile/edit" className="btn btn-primary" style={{ marginTop: 16, display: 'inline-flex' }}>
            ✏️ Update My Skills
          </a>
        </div>
      ) : (
        <div className="grid grid-3">
          {filtered.map(match => (
            <UserCard
              key={match.user._id}
              user={match.user}
              matchScore={match.matchScore}
              isMutual={match.isMutual}
              skillsICanLearn={match.skillsICanLearn}
              skillsTheyCanLearn={match.skillsTheyCanLearn}
              onRequest={(user) => setSelectedUser(user)}
            />
          ))}
        </div>
      )}

      {/* Request Modal */}
      {selectedUser && (
        <RequestModal
          targetUser={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
}

const styles = {
  header: { marginBottom: 28 },
  title: { fontSize: '1.9rem', fontWeight: 700, color: '#2c3e50' },
  subtitle: { color: '#6b7280', marginTop: 6 },
  filters: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 },
  filterBtn: {
    padding: '8px 16px', borderRadius: 999, border: '2px solid #e5e7eb',
    background: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem',
    color: '#6b7280', transition: 'all 0.2s',
  },
  filterBtnActive: {
    background: '#6C63FF', borderColor: '#6C63FF', color: '#fff',
  },
  explainer: {
    background: 'linear-gradient(135deg,#e8e6ff,#fce4ec)',
    borderRadius: 12, padding: '16px 20px', marginBottom: 28,
  },
  explainerGrid: { display: 'flex', gap: 24, flexWrap: 'wrap' },
  explainerItem: { display: 'flex', alignItems: 'flex-start', gap: 10 },
};
