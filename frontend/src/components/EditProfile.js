import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../App';

export default function EditProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name:     user?.name || '',
    bio:      user?.bio  || '',
    location: user?.location || '',
    profilePicture: user?.profilePicture || '',
  });
  const [teachInput, setTeachInput] = useState('');
  const [learnInput, setLearnInput] = useState('');
  const [teach, setTeach] = useState(user?.skillsToTeach || []);
  const [learn, setLearn] = useState(user?.skillsToLearn || []);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [success, setSuccess] = useState('');
  const fileRef = useRef(null);

  // ─── Skill Tag helpers ─────────────────────────────────────────────────────
  const addSkill = (list, setList, input, setInput) => {
    const trimmed = input.trim();
    if (trimmed && !list.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
      setList([...list, trimmed]);
    }
    setInput('');
  };

  const removeSkill = (list, setList, skill) =>
    setList(list.filter(s => s !== skill));

  const handleKeyDown = (e, list, setList, input, setInput) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(list, setList, input, setInput);
    }
  };

  // ─── Profile picture ───────────────────────────────────────────────────────
  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setForm({ ...form, profilePicture: reader.result });
    reader.readAsDataURL(file);
  };

  // ─── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const { data } = await axios.put('/users/profile', {
        ...form,
        skillsToTeach: teach,
        skillsToLearn: learn
      });
      updateUser(data.user);
      setSuccess('Profile updated successfully!');
      setTimeout(() => navigate('/profile'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const POPULAR_SKILLS = [
    'JavaScript', 'Python', 'React', 'Node.js', 'UI/UX Design',
    'Photoshop', 'Guitar', 'Piano', 'Spanish', 'French',
    'English', 'Photography', 'Video Editing', 'Machine Learning',
    'Excel', 'Data Analysis', 'Public Speaking', 'Writing'
  ];

  return (
    <div className="page">
      <div style={{ maxWidth: 660, margin: '0 auto' }}>
        <div className="page-header">
          <h1>✏️ Edit Profile</h1>
          <p>Complete your profile to get better skill matches</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Profile Picture */}
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={s.cardTitle}>Profile Picture</h3>
            <div style={s.picWrap}>
              <div style={s.picAvatar}>
                {form.profilePicture
                  ? <img src={form.profilePicture} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                  : <span style={{ fontSize: '2.5rem' }}>{user?.name?.[0]?.toUpperCase()}</span>
                }
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileRef.current?.click()}
                >
                  📷 Choose Photo
                </button>
                <p style={{ color: '#6b7280', fontSize: '0.8rem', marginTop: 6 }}>Max 2MB · JPG, PNG</p>
                {form.profilePicture && (
                  <button type="button" className="btn btn-danger btn-sm" style={{ marginTop: 6 }}
                    onClick={() => setForm({...form, profilePicture: ''})}>
                    Remove
                  </button>
                )}
              </div>
              <input type="file" accept="image/*" ref={fileRef} style={{ display: 'none' }} onChange={handleImage} />
            </div>
          </div>

          {/* Basic Info */}
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={s.cardTitle}>Basic Information</h3>

            <div className="form-group" style={{ marginTop: 16 }}>
              <label>Full Name *</label>
              <input type="text" className="form-control" value={form.name}
                onChange={e => setForm({...form, name: e.target.value})} required />
            </div>

            <div className="form-group">
              <label>Location</label>
              <input type="text" className="form-control" placeholder="City, Country"
                value={form.location} onChange={e => setForm({...form, location: e.target.value})} />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Bio</label>
              <textarea className="form-control" rows={3} maxLength={500}
                placeholder="Tell others about yourself, your experience, and what you love to do..."
                value={form.bio} onChange={e => setForm({...form, bio: e.target.value})}
                style={{ resize: 'vertical' }}
              />
              <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{form.bio.length}/500</span>
            </div>
          </div>

          {/* Skills to Teach */}
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={s.cardTitle}>🎓 Skills I Can Teach</h3>
            <p style={s.cardDesc}>What can you teach others? These appear in others' matches.</p>

            <div style={s.tagInput}>
              <input
                type="text" className="form-control" placeholder="Type a skill and press Enter..."
                value={teachInput} onChange={e => setTeachInput(e.target.value)}
                onKeyDown={e => handleKeyDown(e, teach, setTeach, teachInput, setTeachInput)}
              />
              <button type="button" className="btn btn-primary btn-sm"
                onClick={() => addSkill(teach, setTeach, teachInput, setTeachInput)}>
                + Add
              </button>
            </div>

            <div style={s.tagList}>
              {teach.map(skill => (
                <span key={skill} style={s.tag}>
                  {skill}
                  <button type="button" style={s.tagRemove}
                    onClick={() => removeSkill(teach, setTeach, skill)}>✕</button>
                </span>
              ))}
            </div>

            {/* Quick-add popular skills */}
            <div style={s.popular}>
              <span style={s.popularLabel}>Quick add:</span>
              {POPULAR_SKILLS.filter(s => !teach.includes(s)).slice(0, 8).map(skill => (
                <button type="button" key={skill} style={s.popularBtn}
                  onClick={() => setTeach([...teach, skill])}>
                  + {skill}
                </button>
              ))}
            </div>
          </div>

          {/* Skills to Learn */}
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={s.cardTitle}>📚 Skills I Want to Learn</h3>
            <p style={s.cardDesc}>What do you want to learn? We'll match you with people who can teach these.</p>

            <div style={s.tagInput}>
              <input
                type="text" className="form-control" placeholder="Type a skill and press Enter..."
                value={learnInput} onChange={e => setLearnInput(e.target.value)}
                onKeyDown={e => handleKeyDown(e, learn, setLearn, learnInput, setLearnInput)}
              />
              <button type="button" className="btn btn-secondary btn-sm"
                onClick={() => addSkill(learn, setLearn, learnInput, setLearnInput)}>
                + Add
              </button>
            </div>

            <div style={s.tagList}>
              {learn.map(skill => (
                <span key={skill} style={{ ...s.tag, background: 'rgba(255,101,132,0.12)', color: '#c0004e' }}>
                  {skill}
                  <button type="button" style={s.tagRemove}
                    onClick={() => removeSkill(learn, setLearn, skill)}>✕</button>
                </span>
              ))}
            </div>

            <div style={s.popular}>
              <span style={s.popularLabel}>Quick add:</span>
              {POPULAR_SKILLS.filter(s => !learn.includes(s)).slice(0, 8).map(skill => (
                <button type="button" key={skill} style={s.popularBtn}
                  onClick={() => setLearn([...learn, skill])}>
                  + {skill}
                </button>
              ))}
            </div>
          </div>

          {error   && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn btn-secondary"
              onClick={() => navigate('/profile')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? '⏳ Saving...' : '💾 Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const s = {
  cardTitle: { fontWeight: 700, color: '#2c3e50', fontSize: '1.05rem' },
  cardDesc: { color: '#6b7280', fontSize: '0.88rem', marginTop: 4 },
  tagInput: { display: 'flex', gap: 8, marginTop: 12 },
  tagList: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12, minHeight: 32 },
  tag: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: 'rgba(108,99,255,0.12)', color: '#5a52d5',
    padding: '5px 12px', borderRadius: 999, fontSize: '0.85rem', fontWeight: 600,
  },
  tagRemove: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: 'inherit', fontSize: '0.8rem', padding: 0, lineHeight: 1,
  },
  popular: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' },
  popularLabel: { fontSize: '0.78rem', color: '#9ca3af', fontWeight: 600 },
  popularBtn: {
    background: 'none', border: '1px dashed #d1d5db', borderRadius: 999,
    padding: '3px 10px', fontSize: '0.78rem', cursor: 'pointer', color: '#6b7280',
    transition: 'all 0.2s',
  },
  picWrap: { display: 'flex', alignItems: 'center', gap: 20, marginTop: 16 },
  picAvatar: {
    width: 80, height: 80, borderRadius: '50%', flexShrink: 0,
    background: 'linear-gradient(135deg,#6C63FF,#FF6584)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 700, overflow: 'hidden',
  },
};
