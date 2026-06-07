import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../App';

export default function ReviewModal({ session, onClose, onSuccess }) {
  const { user } = useAuth();
  const isSender = session.sender?._id === user._id || session.sender === user._id;
  const reviewee = isSender ? session.receiver : session.sender;

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await axios.post('/reviews', {
        sessionId: session._id,
        rating,
        comment
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={ms.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={ms.modal}>
        <div style={ms.header}>
          <h2 style={ms.title}>⭐ Leave a Review</h2>
          <button style={ms.closeBtn} onClick={onClose}>✕</button>
        </div>

        <p style={{ color: '#6b7280', marginBottom: 20 }}>
          How was your session with <strong>{reviewee?.name}</strong>?
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Rating</label>
            <div style={ms.stars}>
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  style={{
                    ...ms.star,
                    color: star <= rating ? '#f59e0b' : '#d1d5db',
                  }}
                  onClick={() => setRating(star)}
                >
                  ★
                </button>
              ))}
              <span style={{ color: '#6b7280', fontSize: '0.9rem', marginLeft: 8 }}>
                {['', '😞 Poor', '😐 Fair', '🙂 Good', '😄 Great', '🤩 Excellent!'][rating]}
              </span>
            </div>
          </div>

          <div className="form-group">
            <label>Comment (optional)</label>
            <textarea
              className="form-control" rows={3}
              placeholder="Share your experience..."
              value={comment} onChange={e => setComment(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? '⏳ Submitting...' : '⭐ Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const ms = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 20,
  },
  modal: {
    background: '#fff', borderRadius: 16, padding: 32, width: '100%', maxWidth: 460,
    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: '1.3rem', fontWeight: 700, color: '#2c3e50' },
  closeBtn: { background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#6b7280' },
  stars: { display: 'flex', alignItems: 'center', gap: 4, marginTop: 8 },
  star: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '2rem', padding: 2, transition: 'transform 0.1s' },
};