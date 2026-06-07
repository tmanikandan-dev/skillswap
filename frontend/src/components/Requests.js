import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import ReviewModal from './ReviewModal';

const STATUS_COLORS = {
  pending:   { bg: '#fef9c3', color: '#854d0e', label: '⏳ Pending' },
  accepted:  { bg: '#dcfce7', color: '#065f46', label: '✅ Accepted' },
  rejected:  { bg: '#fee2e2', color: '#b91c1c', label: '❌ Rejected' },
  completed: { bg: '#e0e7ff', color: '#3730a3', label: '🏆 Completed' },
};

function RequestCard({ request, isSent, onAction }) {
  const navigate = useNavigate();
  const other = isSent ? request.receiver : request.sender;
  const statusStyle = STATUS_COLORS[request.status];

  return (
    <div className="card" style={{ position: 'relative' }}>
      {/* Status */}
      <span style={{
        ...cardS.statusBadge,
        background: statusStyle.bg,
        color: statusStyle.color,
      }}>
        {statusStyle.label}
      </span>

      {/* User Info */}
      <div style={cardS.header}>
        <div style={cardS.avatar}>
          {other?.profilePicture
            ? <img src={other.profilePicture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span style={{ color: '#fff', fontWeight: 700 }}>{other?.name?.[0]}</span>
          }
        </div>
        <div>
          <strong>{other?.name}</strong>
          <p style={{ color: '#6b7280', fontSize: '0.82rem', margin: 0 }}>
            ⭐ {other?.rating || 0} · {new Date(request.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Skill Swap Visual */}
      <div style={cardS.swapRow}>
        <div style={cardS.swapItem}>
          <span style={cardS.swapLabel}>📤 Offering</span>
          <span className="skill-tag skill-tag-teach">{request.skillOffered}</span>
        </div>
        <span style={cardS.swapArrow}>⇄</span>
        <div style={cardS.swapItem}>
          <span style={cardS.swapLabel}>📥 Requesting</span>
          <span className="skill-tag skill-tag-learn">{request.skillRequested}</span>
        </div>
      </div>

      {request.message && (
        <p style={cardS.message}>"{request.message}"</p>
      )}

      {/* Action Buttons */}
      <div style={cardS.actions}>
        <button className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/profile/${other?._id}`)}>
          View Profile
        </button>
        <button className="btn btn-sm" style={{ background: '#6C63FF', color: '#fff' }}
          onClick={() => navigate(`/chat/${other?._id}`)}>
          💬 Chat
        </button>

        {/* Receiver actions */}
        {!isSent && request.status === 'pending' && (
          <>
            <button className="btn btn-success btn-sm"
              onClick={() => onAction(request._id, 'accepted')}>
              ✅ Accept
            </button>
            <button className="btn btn-danger btn-sm"
              onClick={() => onAction(request._id, 'rejected')}>
              ❌ Reject
            </button>
          </>
        )}

        {/* Mark complete (either party) */}
        {request.status === 'accepted' && (
          <button className="btn btn-primary btn-sm"
            onClick={() => onAction(request._id, 'completed')}>
            🏆 Mark Complete
          </button>
        )}

        {/* Leave Review */}
        {request.status === 'completed' && (
          <button className="btn btn-outline btn-sm"
            onClick={() => onAction(request._id, 'review', request)}>
            ⭐ Leave Review
          </button>
        )}

        {/* Cancel (sender, pending only) */}
        {isSent && request.status === 'pending' && (
          <button className="btn btn-secondary btn-sm"
            onClick={() => onAction(request._id, 'cancel')}>
            🗑 Cancel
          </button>
        )}
      </div>
    </div>
  );
}

export default function Requests() {
  const { user } = useAuth();
  const [tab, setTab]           = useState('received');
  const [sent, setSent]         = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [reviewSession, setReviewSession] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([
        axios.get('/requests/sent'),
        axios.get('/requests/received')
      ]);
      setSent(s.data.requests);
      setReceived(r.data.requests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAction = async (id, action, sessionData) => {
    if (action === 'review') {
      setReviewSession(sessionData);
      return;
    }
    try {
      if (action === 'cancel') {
        await axios.delete(`/requests/${id}`);
      } else {
        await axios.patch(`/requests/${id}/status`, { status: action });
      }
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    }
  };

  const current = tab === 'sent' ? sent : received;

  return (
    <div className="page">
      <div className="page-header">
        <h1>📬 Session Requests</h1>
        <p>Manage your skill exchange sessions</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
        {[
          { key: 'received', label: `📥 Received (${received.length})` },
          { key: 'sent',     label: `📤 Sent (${sent.length})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="spinner-wrapper"><div className="spinner" /></div>
      ) : current.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">{tab === 'sent' ? '📤' : '📥'}</div>
          <h3>No {tab} requests yet</h3>
          <p>{tab === 'sent' ? 'Browse users and send a session request!' : 'Requests from other users will appear here.'}</p>
          {tab === 'sent' && (
            <a href="/browse" className="btn btn-primary" style={{ marginTop: 16, display: 'inline-flex' }}>
              Browse Users
            </a>
          )}
        </div>
      ) : (
        <div className="grid grid-2">
          {current.map(req => (
            <RequestCard
              key={req._id}
              request={req}
              isSent={tab === 'sent'}
              onAction={handleAction}
            />
          ))}
        </div>
      )}

      {reviewSession && (
        <ReviewModal
          session={reviewSession}
          onClose={() => setReviewSession(null)}
          onSuccess={() => { setReviewSession(null); load(); }}
        />
      )}
    </div>
  );
}

const cardS = {
  statusBadge: {
    position: 'absolute', top: 16, right: 16,
    padding: '3px 10px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 700,
  },
  header: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 },
  avatar: {
    width: 44, height: 44, borderRadius: '50%',
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0,
  },
  swapRow: {
    display: 'flex', alignItems: 'center', gap: 12, background: '#f7f8fc',
    borderRadius: 10, padding: '10px 14px', marginBottom: 10,
  },
  swapItem: { display: 'flex', flexDirection: 'column', gap: 4, flex: 1 },
  swapLabel: { fontSize: '0.75rem', color: '#9ca3af', fontWeight: 600 },
  swapArrow: { fontSize: '1.4rem', color: '#6C63FF', fontWeight: 700 },
  message: {
    color: '#6b7280', fontSize: '0.88rem', fontStyle: 'italic',
    background: '#f7f8fc', padding: '8px 12px', borderRadius: 8, borderLeft: '3px solid #6C63FF',
  },
  actions: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 },
};
