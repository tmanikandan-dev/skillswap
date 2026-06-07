import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../App';

function StarRating({ value }) {
  return (
    <span style={{ color: '#f59e0b', fontSize: '1.1rem' }}>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ color: i <= Math.round(value) ? '#f59e0b' : '#d1d5db' }}>★</span>
      ))}
    </span>
  );
}

export default function Profile() {
  const { id }       = useParams();
  const { user: me } = useAuth();
  const navigate     = useNavigate();
  const isOwnProfile = !id || id === me?._id;

  const [profile,  setProfile]  = useState(null);
  const [reviews,  setReviews]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [activeTab, setTab]     = useState('skills');

  useEffect(() => {
    const userId = isOwnProfile ? me._id : id;
    const fetch = async () => {
      try {
        const [profileRes, reviewsRes] = await Promise.all([
          axios.get(`/users/${userId}`),
          axios.get(`/reviews/user/${userId}`)
        ]);
        setProfile(profileRes.data.user);
        setReviews(reviewsRes.data.reviews);
      } catch {
        navigate('/browse');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  if (loading) return <div className="spinner-wrapper"><div className="spinner" /></div>;
  if (!profile) return null;

  return (
    <div className="page">
      {/* Profile Hero */}
      <div style={styles.hero}>
        <div style={styles.avatarWrap}>
          {profile.profilePicture
            ? <img src={profile.profilePicture} alt={profile.name} style={styles.avatarImg} />
            : <span style={styles.avatarLetter}>{profile.name?.[0]?.toUpperCase()}</span>
          }
        </div>

        <div style={styles.heroInfo}>
          <h1 style={styles.name}>{profile.name}</h1>
          {profile.location && <p style={styles.location}>📍 {profile.location}</p>}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <StarRating value={profile.rating} />
            <span style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              {profile.rating > 0 ? `${profile.rating}/5` : '0'} · {profile.totalReviews} reviews
            </span>
          </div>

          {profile.bio && <p style={styles.bio}>{profile.bio}</p>}
        </div>

        {isOwnProfile && (
          <Link to="/profile/edit" className="btn btn-outline btn-sm" style={{ alignSelf: 'flex-start' }}>
            ✏️ Edit Profile
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {['skills', 'reviews'].map(tab => (
          <button
            key={tab}
            onClick={() => setTab(tab)}
            style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
          >
            {tab === 'skills' ? '🎯 Skills' : `⭐ Reviews (${reviews.length})`}
          </button>
        ))}
      </div>

      {/* Skills Tab */}
      {activeTab === 'skills' && (
        <div style={styles.skillsGrid}>
          <div className="card">
            <h3 style={styles.sectionTitle}>🎓 Can Teach</h3>
            {profile.skillsToTeach?.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {profile.skillsToTeach.map(s => (
                  <span key={s} className="skill-tag skill-tag-teach" style={{ fontSize: '0.9rem' }}>{s}</span>
                ))}
              </div>
            ) : (
              <p style={{ color: '#6b7280', marginTop: 12 }}>No skills listed yet.</p>
            )}
          </div>

          <div className="card">
            <h3 style={styles.sectionTitle}>📚 Wants to Learn</h3>
            {profile.skillsToLearn?.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {profile.skillsToLearn.map(s => (
                  <span key={s} className="skill-tag skill-tag-learn" style={{ fontSize: '0.9rem' }}>{s}</span>
                ))}
              </div>
            ) : (
              <p style={{ color: '#6b7280', marginTop: 12 }}>No skills listed yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {reviews.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">⭐</div>
              <h3>No reviews yet</h3>
              <p>Complete sessions to receive reviews.</p>
            </div>
          ) : (
            reviews.map(review => (
              <div key={review._id} className="card">
                <div style={styles.reviewHeader}>
                  <div style={styles.reviewerAvatar}>
                    {review.reviewer?.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <strong>{review.reviewer?.name}</strong>
                    <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: 0 }}>
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div style={{ marginLeft: 'auto' }}>
                    <StarRating value={review.rating} />
                  </div>
                </div>
                {review.comment && <p style={styles.reviewComment}>{review.comment}</p>}
                <span className="badge badge-primary" style={{ marginTop: 8 }}>
                  {review.skillReviewed}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Action buttons for viewing others' profiles */}
      {!isOwnProfile && (
        <div style={styles.actionBar}>
          <button className="btn btn-primary" onClick={() => navigate(`/chat/${profile._id}`)}>
            💬 Message {profile.name.split(' ')[0]}
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  hero: {
    display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap',
    background: '#fff', borderRadius: 16, padding: 28, boxShadow: '0 4px 20px rgba(108,99,255,0.12)',
    marginBottom: 28,
  },
  avatarWrap: {
    width: 96, height: 96, borderRadius: '50%', flexShrink: 0,
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%', objectFit: 'cover' },
  avatarLetter: { color: '#fff', fontWeight: 700, fontSize: '2.5rem' },
  heroInfo: { flex: 1, minWidth: 200 },
  name: { fontSize: '1.7rem', fontWeight: 700, color: '#2c3e50', margin: 0 },
  location: { color: '#6b7280', margin: '4px 0 8px', fontSize: '0.9rem' },
  bio: { color: '#6b7280', marginTop: 10, lineHeight: 1.6, maxWidth: 600 },
  tabs: {
    display: 'flex', gap: 4, marginBottom: 24,
    borderBottom: '2px solid #f3f4f6', paddingBottom: 4,
  },
  tab: {
    padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer',
    fontWeight: 600, fontSize: '0.95rem', color: '#6b7280', borderRadius: '8px 8px 0 0',
    transition: 'all 0.2s',
  },
  tabActive: { color: '#6C63FF', background: '#e8e6ff' },
  skillsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 },
  sectionTitle: { fontWeight: 700, color: '#2c3e50', fontSize: '1.05rem' },
  reviewHeader: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 },
  reviewerAvatar: {
    width: 40, height: 40, borderRadius: '50%',
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 700,
  },
  reviewComment: { color: '#374151', lineHeight: 1.6, marginTop: 4 },
  actionBar: {
    position: 'fixed', bottom: 0, left: 0, right: 0,
    background: '#fff', borderTop: '1px solid #f3f4f6',
    padding: '16px 20px', display: 'flex', justifyContent: 'center', gap: 12,
    boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
  },
};
