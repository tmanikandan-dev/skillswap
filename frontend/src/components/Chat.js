import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../App';

export default function Chat() {
  const { userId }   = useParams();
  const { user: me } = useAuth();
  const navigate     = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [messages,  setMessages]  = useState([]);
  const [newMsg,    setNewMsg]    = useState('');
  const [activeUser, setActiveUser] = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [sending,   setSending]   = useState(false);
  const messagesEndRef = useRef(null);
  const pollRef        = useRef(null);

  // Auto-scroll to latest message
  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(() => { scrollToBottom(); }, [messages]);

  // Load conversations list
  const loadConversations = useCallback(async () => {
    try {
      const { data } = await axios.get('/messages');
      setConversations(data.conversations || []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { loadConversations(); }, []);

  // Load specific conversation
  const loadMessages = useCallback(async (targetId) => {
    if (!targetId) return;
    setLoading(true);
    try {
      const [msgRes, userRes] = await Promise.all([
        axios.get(`/messages/${targetId}`),
        axios.get(`/users/${targetId}`)
      ]);
      setMessages(msgRes.data.messages);
      setActiveUser(userRes.data.user);
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  }, []);

  // If userId in URL, open that conversation
  useEffect(() => {
    if (userId) loadMessages(userId);
  }, [userId]);

  // Poll for new messages every 3 seconds when a chat is open
  useEffect(() => {
    if (!userId) return;
    pollRef.current = setInterval(() => {
      axios.get(`/messages/${userId}`)
        .then(res => setMessages(res.data.messages))
        .catch(() => {});
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, [userId]);

  const sendMessage = async e => {
    e.preventDefault();
    if (!newMsg.trim() || !activeUser) return;
    const content = newMsg.trim();
    setNewMsg('');
    setSending(true);

    // Optimistic update
    const tempMsg = {
      _id: `temp_${Date.now()}`,
      sender: { _id: me._id, name: me.name },
      content,
      createdAt: new Date().toISOString(),
      isTemp: true
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      const { data } = await axios.post('/messages', {
        receiverId: activeUser._id,
        content
      });
      setMessages(prev => prev.map(m => m._id === tempMsg._id ? data.message : m));
      loadConversations();
    } catch {
      setMessages(prev => prev.filter(m => m._id !== tempMsg._id));
      setNewMsg(content);
    } finally {
      setSending(false);
    }
  };

  const openConversation = (conv) => {
    navigate(`/chat/${conv.otherUser._id}`);
  };

  return (
    <div style={cs.wrapper}>
      {/* ── Sidebar ── */}
      <div style={cs.sidebar}>
        <div style={cs.sidebarHeader}>
          <h2 style={cs.sidebarTitle}>💬 Messages</h2>
        </div>
        <div style={cs.convList}>
          {conversations.length === 0 ? (
            <div style={cs.emptyConv}>
              <p>No conversations yet.</p>
              <a href="/browse" style={{ color: '#6C63FF', fontWeight: 600, fontSize: '0.85rem' }}>
                Browse users →
              </a>
            </div>
          ) : (
            conversations.map(conv => (
              <div
                key={conv.conversationId}
                onClick={() => openConversation(conv)}
                style={{
                  ...cs.convItem,
                  background: userId === conv.otherUser?._id ? '#e8e6ff' : 'transparent',
                }}
              >
                <div style={cs.convAvatar}>
                  {conv.otherUser?.profilePicture
                    ? <img src={conv.otherUser.profilePicture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ color: '#fff', fontWeight: 700 }}>{conv.otherUser?.name?.[0]}</span>
                  }
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={cs.convName}>{conv.otherUser?.name}</div>
                  <div style={cs.convLastMsg}>
                    {conv.lastMessage?.content?.slice(0, 30)}
                    {conv.lastMessage?.content?.length > 30 ? '…' : ''}
                  </div>
                </div>
                {conv.unreadCount > 0 && (
                  <span style={cs.unreadBadge}>{conv.unreadCount}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Chat Area ── */}
      <div style={cs.chatArea}>
        {!activeUser ? (
          <div style={cs.emptyChatArea}>
            <span style={{ fontSize: '4rem' }}>💬</span>
            <h3>Select a conversation</h3>
            <p>Choose someone from the left to start chatting</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div style={cs.chatHeader}>
              <div style={cs.chatHeaderAvatar}>
                {activeUser.profilePicture
                  ? <img src={activeUser.profilePicture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <span style={{ color: '#fff', fontWeight: 700 }}>{activeUser.name?.[0]}</span>
                }
              </div>
              <div>
                <strong style={{ color: '#2c3e50' }}>{activeUser.name}</strong>
                <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: 0 }}>
                  ⭐ {activeUser.rating || 0} ·
                  {activeUser.skillsToTeach?.slice(0, 2).join(', ')}
                </p>
              </div>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => navigate(`/profile/${activeUser._id}`)}
                style={{ marginLeft: 'auto' }}
              >
                View Profile
              </button>
            </div>

            {/* Messages */}
            <div style={cs.messages}>
              {loading ? (
                <div className="spinner-wrapper"><div className="spinner" /></div>
              ) : messages.length === 0 ? (
                <div style={cs.noMessages}>
                  <p>No messages yet. Say hello! 👋</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isMine = msg.sender?._id === me._id || msg.sender === me._id;
                  return (
                    <div
                      key={msg._id}
                      style={{
                        ...cs.msgRow,
                        justifyContent: isMine ? 'flex-end' : 'flex-start',
                      }}
                    >
                      {!isMine && (
                        <div style={cs.msgAvatar}>
                          {activeUser.name?.[0]}
                        </div>
                      )}
                      <div style={{
                        ...cs.bubble,
                        background: isMine
                          ? 'linear-gradient(135deg,#6C63FF,#5a52d5)'
                          : '#f3f4f6',
                        color: isMine ? '#fff' : '#374151',
                        opacity: msg.isTemp ? 0.7 : 1,
                      }}>
                        <p style={{ margin: 0, lineHeight: 1.5 }}>{msg.content}</p>
                        <span style={{
                          fontSize: '0.72rem', display: 'block', marginTop: 4,
                          color: isMine ? 'rgba(255,255,255,0.7)' : '#9ca3af',
                          textAlign: 'right',
                        }}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} style={cs.inputRow}>
              <input
                type="text"
                className="form-control"
                placeholder="Type a message..."
                value={newMsg}
                onChange={e => setNewMsg(e.target.value)}
                style={{ flex: 1 }}
                disabled={sending}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={sending || !newMsg.trim()}
              >
                {sending ? '⏳' : '➤ Send'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

const cs = {
  wrapper: {
    display: 'flex', height: 'calc(100vh - 65px)',
    maxWidth: 1200, margin: '0 auto',
    background: '#fff', borderRadius: 12,
    boxShadow: '0 4px 20px rgba(108,99,255,0.1)',
    overflow: 'hidden',
  },
  sidebar: { width: 300, borderRight: '1px solid #f3f4f6', display: 'flex', flexDirection: 'column', flexShrink: 0 },
  sidebarHeader: { padding: '20px 16px', borderBottom: '1px solid #f3f4f6' },
  sidebarTitle: { fontSize: '1.2rem', fontWeight: 700, color: '#2c3e50', margin: 0 },
  convList: { flex: 1, overflowY: 'auto' },
  convItem: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '12px 16px', cursor: 'pointer', transition: 'background 0.15s',
  },
  convAvatar: {
    width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  convName: { fontWeight: 600, color: '#2c3e50', fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  convLastMsg: { color: '#9ca3af', fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  unreadBadge: {
    background: '#6C63FF', color: '#fff', borderRadius: '50%',
    width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '0.7rem', fontWeight: 700, flexShrink: 0,
  },
  emptyConv: { padding: 24, textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' },
  chatArea: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  emptyChatArea: {
    flex: 1, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', color: '#9ca3af', gap: 8,
  },
  chatHeader: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '14px 20px', borderBottom: '1px solid #f3f4f6',
    background: '#fff',
  },
  chatHeaderAvatar: {
    width: 40, height: 40, borderRadius: '50%',
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0,
  },
  messages: { flex: 1, overflowY: 'auto', padding: '20px 20px 8px', display: 'flex', flexDirection: 'column', gap: 8 },
  noMessages: { textAlign: 'center', color: '#9ca3af', marginTop: 40 },
  msgRow: { display: 'flex', alignItems: 'flex-end', gap: 8 },
  msgAvatar: {
    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 700, fontSize: '0.75rem',
  },
  bubble: {
    maxWidth: '70%', padding: '10px 14px', borderRadius: 16,
    wordBreak: 'break-word',
  },
  inputRow: {
    display: 'flex', gap: 10, padding: '14px 20px',
    borderTop: '1px solid #f3f4f6', background: '#fff',
  },
};
