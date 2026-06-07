import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

export default function Reviews() {
  const { userId }  = useParams();
  const [reviews, setReviews] = useState([]);
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [rRes, uRes] = await Promise.all([
          axios.get(`/reviews/user/${userId}`),
          axios.get(`/users/${userId}`)
        ]);
        setReviews(rRes.data.reviews);
        setUser(uRes.data.user);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    fetch();
  }, [userId]);

  if (loading) return <div className="spinner-wrapper"><div className="spinner"/></div>;

  const avgRating = reviews.length
    ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)
    : 0;

  return (
    <div className="page">
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div className="page-header">
          <h1>⭐ Reviews for {user?.name}</h1>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 8 }}>
            <span style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>{avgRating}</span>
            <div>
              <div style={{ color: '#f59e0b', fontSize: '1.3rem' }}>
                {'★'.repeat(Math.round(avgRating))}{'☆'.repeat(5 - Math.round(avgRating))}
              </div>
              <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>{reviews.length} reviews</span>
            </div>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">⭐</div>
            <h3>No reviews yet</h3>
            <p>This user hasn't received any reviews yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {reviews.map(review => (
              <div key={review._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%',
                      background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontWeight: 700
                    }}>
                      {review.reviewer?.name?.[0]}
                    </div>
                    <div>
                      <strong style={{ color: '#2c3e50' }}>{review.reviewer?.name}</strong>
                      <p style={{ color: '#9ca3af', fontSize: '0.8rem', margin: 0 }}>
                        {new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div style={{ color: '#f59e0b', fontSize: '1.1rem' }}>
                    {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                  </div>
                </div>

                {review.comment && (
                  <p style={{ color: '#374151', lineHeight: 1.6, margin: '10px 0' }}>
                    {review.comment}
                  </p>
                )}

                <span className="badge badge-primary">{review.skillReviewed}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
