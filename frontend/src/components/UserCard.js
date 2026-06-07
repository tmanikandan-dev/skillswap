import React from 'react';
import { useNavigate } from 'react-router-dom';

function StarRating({ rating, total }) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return (
    <span style={{ fontSize: '0.9rem' }}>
      {'★'.repeat(full)}
      {half ? '½' : ''}
      {'☆'.repeat(empty)}
      <span style={{ color: '#6b7280', marginLeft: 4, fontSize: '0.8rem' }}>
        {rating > 0 ? `${rating} (${total})` : 'No reviews yet'}
      </span>
    </span>
  );
}

export default function UserCard({ user, matchScore, isMutual, skillsICanLearn, skillsTheyCanLearn, onRequest }) {
  const navigate = useNavigate();

  const pct = matchScore ? `${matchScore}%` : null;

  return (
    <div className="card" style={cardStyles.wrapper}>
      {/* Match Badge */}
      {matchScore !== undefined && (
        <div style={cardStyles.matchBadge(matchScore)}>
          {isMutual ? '🔄 ' : ''}{matchScore}% match
        </div>
      )}

      {/* Avatar + Name */}
      <div style={cardStyles.header}>
        <div style={cardStyles.avatar}>
          {user.profilePicture
            ? <img src={user.profilePicture} alt={user.name} style={cardStyles.avatarImg} />
            : <span style={cardStyles.avatarLetter}>{user.name?.[0]?.toUpperCase()}</span>
          }
        </div>
        <div>
          <h3 style={cardStyles.name}>{user.name}</h3>
          {user.location && <p style={cardStyles.location}>📍 {user.location}</p>}
          <div style={{ color: '#f59e0b' }}>
            <StarRating rating={user.rating} total={user.totalReviews} />
          </div>
        </div>
      </div>

      {/* Bio */}
      {user.bio && (
        <p style={cardStyles.bio}>
          {user.bio.length > 100 ? user.bio.slice(0, 100) + '…' : user.bio}
        </p>
      )}

      {/* Match details (if showing from Matches page) */}
      {skillsICanLearn?.length > 0 && (
        <div style={cardStyles.skillSection}>
          <span style={cardStyles.skillLabel}>📚 I can learn:</span>
          <div>
            {skillsICanLearn.slice(0, 4).map(s => (
              <span key={s} className="skill-tag skill-tag-learn">{s}</span>
            ))}
          </div>
        </div>
      )}
      {skillsTheyCanLearn?.length > 0 && (
        <div style={cardStyles.skillSection}>
          <span style={cardStyles.skillLabel}>🎓 They can learn from me:</span>
          <div>
            {skillsTheyCanLearn.slice(0, 4).map(s => (
              <span key={s} className="skill-tag skill-tag-teach">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Skills grid (if no match data) */}
      {!skillsICanLearn && (
        <>
          {user.skillsToTeach?.length > 0 && (
            <div style={cardStyles.skillSection}>
              <span style={cardStyles.skillLabel}>🎓 Can teach:</span>
              <div>
                {user.skillsToTeach.slice(0, 4).map(s => (
                  <span key={s} className="skill-tag skill-tag-teach">{s}</span>
                ))}
                {user.skillsToTeach.length > 4 && (
                  <span className="badge badge-gray">+{user.skillsToTeach.length - 4}</span>
                )}
              </div>
            </div>
          )}
          {user.skillsToLearn?.length > 0 && (
            <div style={cardStyles.skillSection}>
              <span style={cardStyles.skillLabel}>📚 Wants to learn:</span>
              <div>
                {user.skillsToLearn.slice(0, 4).map(s => (
                  <span key={s} className="skill-tag skill-tag-learn">{s}</span>
                ))}
                {user.skillsToLearn.length > 4 && (
                  <span className="badge badge-gray">+{user.skillsToLearn.length - 4}</span>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Actions */}
      <div style={cardStyles.actions}>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => navigate(`/profile/${user._id}`)}
        >
          View Profile
        </button>
        <button
          className="btn btn-sm"
          style={{ background: '#6C63FF', color: '#fff' }}
          onClick={() => navigate(`/chat/${user._id}`)}
        >
          💬 Message
        </button>
        {onRequest && (
          <button className="btn btn-success btn-sm" onClick={() => onRequest(user)}>
            + Request
          </button>
        )}
      </div>
    </div>
  );
}

const cardStyles = {
  wrapper: { position: 'relative', display: 'flex', flexDirection: 'column', gap: 12 },
  matchBadge: score => ({
    position: 'absolute',
    top: -8,
    right: 16,
    background: score >= 70
      ? 'linear-gradient(135deg,#2ecc71,#27ae60)'
      : score >= 40
        ? 'linear-gradient(135deg,#6C63FF,#FF6584)'
        : '#9ca3af',
    color: '#fff',
    padding: '4px 12px',
    borderRadius: 999,
    fontSize: '0.78rem',
    fontWeight: 700,
  }),
  header: { display: 'flex', gap: 14, alignItems: 'flex-start' },
  avatar: {
    width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%', objectFit: 'cover' },
  avatarLetter: { color: '#fff', fontWeight: 700, fontSize: '1.3rem' },
  name: { fontWeight: 700, color: '#2c3e50', fontSize: '1.05rem', margin: 0 },
  location: { color: '#6b7280', fontSize: '0.82rem', margin: '2px 0 4px' },
  bio: { color: '#6b7280', fontSize: '0.88rem', lineHeight: 1.5 },
  skillSection: { display: 'flex', flexDirection: 'column', gap: 4 },
  skillLabel: { fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' },
  actions: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 },
};
