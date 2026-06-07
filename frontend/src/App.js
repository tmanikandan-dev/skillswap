import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import Profile from './components/Profile';
import EditProfile from './components/EditProfile';
import BrowseUsers from './components/BrowseUsers';
import Matches from './components/Matches';
import Requests from './components/Requests';
import Chat from './components/Chat';
import Reviews from './components/Reviews';

// ─── Global Auth Context ───────────────────────────────────────────────────────
export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// ─── Axios defaults ───────────────────────────────────────────────────────────
axios.defaults.baseURL = 'http://localhost:5000/api';
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('skillswap_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
axios.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('skillswap_token');
      localStorage.removeItem('skillswap_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Protected Route wrapper ──────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

// ─── App Root ─────────────────────────────────────────────────────────────────
function AppContent() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser  = localStorage.getItem('skillswap_user');
    const storedToken = localStorage.getItem('skillswap_token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      // Silently refresh user data
      axios.get('/auth/me').then(res => {
        setUser(res.data.user);
        localStorage.setItem('skillswap_user', JSON.stringify(res.data.user));
      }).catch(() => {
        localStorage.removeItem('skillswap_token');
        localStorage.removeItem('skillswap_user');
        setUser(null);
      });
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('skillswap_token', token);
    localStorage.setItem('skillswap_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('skillswap_token');
    localStorage.removeItem('skillswap_user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('skillswap_user', JSON.stringify(updatedUser));
  };

  if (loading) {
    return (
      <div className="spinner-wrapper" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      <Router>
        {user && <Navbar />}
        <Routes>
          {/* Public */}
          <Route path="/login"    element={!user ? <Login />    : <Navigate to="/matches" />} />
          <Route path="/register" element={!user ? <Register /> : <Navigate to="/matches" />} />

          {/* Protected */}
          <Route path="/matches"       element={<ProtectedRoute><Matches /></ProtectedRoute>} />
          <Route path="/browse"        element={<ProtectedRoute><BrowseUsers /></ProtectedRoute>} />
          <Route path="/profile"       element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/profile/edit"  element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
          <Route path="/profile/:id"   element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/requests"      element={<ProtectedRoute><Requests /></ProtectedRoute>} />
          <Route path="/chat"          element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/chat/:userId"  element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/reviews/:userId" element={<ProtectedRoute><Reviews /></ProtectedRoute>} />

          {/* Default */}
          <Route path="/" element={<Navigate to={user ? '/matches' : '/login'} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthContext.Provider>
  );
}

export default function App() { return <AppContent />; }
