import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import UserCard from './UserCard';
import RequestModal from './RequestModal';

export default function BrowseUsers() {
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [filter,   setFilter]   = useState({ teachSkill: '', learnSkill: '' });
  const [page,     setPage]     = useState(1);
  const [pagination, setPagination] = useState({});
  const [selected, setSelected] = useState(null);

  const fetchUsers = useCallback(async (pg = 1) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: 12 };
      if (search)               params.search     = search;
      if (filter.teachSkill)    params.teachSkill = filter.teachSkill;
      if (filter.learnSkill)    params.learnSkill = filter.learnSkill;
      const { data } = await axios.get('/users', { params });
      setUsers(data.users);
      setPagination(data.pagination);
      setPage(pg);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => { fetchUsers(1); }, []);

  const handleSearch = e => {
    e.preventDefault();
    fetchUsers(1);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>🔍 Browse Users</h1>
        <p>Find people to exchange skills with</p>
      </div>

      {/* Search & Filter Bar */}
      <div style={s.filterBar}>
        <form onSubmit={handleSearch} style={s.searchRow}>
          <input
            type="text" className="form-control" placeholder="Search by name or skill..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary">🔍 Search</button>
        </form>

        <div style={s.filterRow}>
          <input
            type="text" className="form-control" placeholder="Filter by skill they teach..."
            value={filter.teachSkill}
            onChange={e => setFilter({...filter, teachSkill: e.target.value})}
            style={{ flex: 1 }}
          />
          <input
            type="text" className="form-control" placeholder="Filter by skill they want to learn..."
            value={filter.learnSkill}
            onChange={e => setFilter({...filter, learnSkill: e.target.value})}
            style={{ flex: 1 }}
          />
          <button className="btn btn-secondary btn-sm" onClick={() => {
            setSearch(''); setFilter({ teachSkill: '', learnSkill: '' });
            setTimeout(() => fetchUsers(1), 50);
          }}>
            Clear
          </button>
        </div>
      </div>

      {/* Results Count */}
      {!loading && (
        <p style={s.resultCount}>
          Showing {users.length} of {pagination.total || 0} users
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="spinner-wrapper"><div className="spinner" /></div>
      ) : users.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>No users found</h3>
          <p>Try a different search or filter.</p>
        </div>
      ) : (
        <div className="grid grid-3">
          {users.map(user => (
            <UserCard
              key={user._id}
              user={user}
              onRequest={u => setSelected(u)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div style={s.pagination}>
          <button className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => fetchUsers(page - 1)}>
            ← Prev
          </button>
          <span style={{ fontWeight: 600, color: '#374151' }}>
            Page {page} of {pagination.pages}
          </span>
          <button className="btn btn-secondary btn-sm"
            disabled={page >= pagination.pages}
            onClick={() => fetchUsers(page + 1)}>
            Next →
          </button>
        </div>
      )}

      {selected && (
        <RequestModal
          targetUser={selected}
          onClose={() => setSelected(null)}
          onSuccess={() => setSelected(null)}
        />
      )}
    </div>
  );
}

const s = {
  filterBar: { background: '#fff', borderRadius: 12, padding: 20, marginBottom: 24, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' },
  searchRow: { display: 'flex', gap: 10, marginBottom: 12 },
  filterRow: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  resultCount: { color: '#6b7280', fontSize: '0.9rem', marginBottom: 20 },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 36 },
};
