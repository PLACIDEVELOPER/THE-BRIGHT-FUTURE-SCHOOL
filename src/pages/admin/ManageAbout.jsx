import { useState, useEffect } from 'react';
import { ref, onValue, set, update, serverTimestamp } from 'firebase/database';
import {
  BookOpenCheck,
  Target,
  Compass,
  Users,
  Award,
  Plus,
  Trash2,
  Save,
  X,
} from 'lucide-react';
import { db } from '../../firebase/config';
import './ManageAbout.css';

const EMPTY_ABOUT = {
  history: '',
  philosophy: '',
  vision: '',
  mission: '',
  coreValues: [],
  leadership: [],
  achievements: [],
};

function resolveCleanString(value, fallback = '') {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim() || fallback;
  if (!value || typeof value !== 'object') return fallback;

  if (typeof value.motto === 'string' && value.motto.trim()) return value.motto.trim();
  if (typeof value.text === 'string' && value.text.trim()) return value.text.trim();
  if (typeof value.value === 'string' && value.value.trim()) return value.value.trim();

  const numericKeys = Object.keys(value)
    .filter((key) => /^\d+$/.test(key))
    .sort((a, b) => Number(a) - Number(b));

  if (numericKeys.length > 0) {
    const joined = numericKeys.map((key) => String(value[key] ?? '')).join('').trim();
    if (joined) return joined;
  }

  return fallback;
}

function normalizeArray(raw) {
  if (Array.isArray(raw)) return raw.filter((item) => item !== null && item !== undefined);
  if (raw && typeof raw === 'object') {
    return Object.values(raw).filter((item) => item !== null && item !== undefined);
  }
  return [];
}

function normalizeAboutForm(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};

  const coreValues = normalizeArray(data.coreValues)
    .map((item, idx) => ({
      id: item?.id || `cv-${idx}`,
      title: resolveCleanString(item?.title),
      description: resolveCleanString(item?.description),
    }))
    .filter((item) => item.title || item.description);

  const leadership = normalizeArray(data.leadership)
    .map((item, idx) => ({
      id: item?.id || `lead-${idx}`,
      name: resolveCleanString(item?.name),
      role: resolveCleanString(item?.role),
      message: resolveCleanString(item?.message),
    }))
    .filter((item) => item.name || item.role || item.message);

  const achievements = normalizeArray(data.achievements)
    .map((item) =>
      resolveCleanString(typeof item === 'string' ? item : item?.title || item?.text)
    )
    .filter(Boolean);

  return {
    history: resolveCleanString(data.history),
    philosophy: resolveCleanString(data.philosophy),
    vision: resolveCleanString(data.vision),
    mission: resolveCleanString(data.mission),
    coreValues: Array.isArray(coreValues) ? coreValues : [],
    leadership: Array.isArray(leadership) ? leadership : [],
    achievements: Array.isArray(achievements) ? achievements : [],
  };
}

export default function ManageAbout() {
  const [formData, setFormData] = useState(EMPTY_ABOUT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  useEffect(() => {
    const aboutRef = ref(db, 'about');
    const unsubscribe = onValue(
      aboutRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setFormData({ ...EMPTY_ABOUT });
          setLoading(false);
          return;
        }
        setFormData(normalizeAboutForm(snapshot.val()));
        setLoading(false);
      },
      (err) => {
        console.error('ManageAbout RTDB read error:', err);
        setStatusBanner({
          type: 'error',
          text: 'Could not load About Us data from database.',
        });
        setFormData({ ...EMPTY_ABOUT });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const coreValues = Array.isArray(formData?.coreValues) ? formData.coreValues : [];
  const leadership = Array.isArray(formData?.leadership) ? formData.leadership : [];
  const achievements = Array.isArray(formData?.achievements) ? formData.achievements : [];

  const showNotice = (type, text) => {
    setStatusBanner({ type, text });
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...(prev || EMPTY_ABOUT), [name]: value }));
  };

  // Core Values handlers
  const handleAddCoreValue = () => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.coreValues) ? prev.coreValues : [];
      return {
        ...(prev || EMPTY_ABOUT),
        coreValues: [
          ...current,
          { id: `cv-${Date.now()}-${current.length}`, title: '', description: '' },
        ],
      };
    });
  };

  const handleCoreValueChange = (index, field, value) => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.coreValues) ? [...prev.coreValues] : [];
      if (!current[index]) return prev;
      current[index] = { ...current[index], [field]: value };
      return { ...(prev || EMPTY_ABOUT), coreValues: current };
    });
  };

  const handleRemoveCoreValue = (index) => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.coreValues) ? prev.coreValues : [];
      return {
        ...(prev || EMPTY_ABOUT),
        coreValues: current.filter((_, idx) => idx !== index),
      };
    });
  };

  // Leadership handlers
  const handleAddLeader = () => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.leadership) ? prev.leadership : [];
      return {
        ...(prev || EMPTY_ABOUT),
        leadership: [
          ...current,
          { id: `lead-${Date.now()}-${current.length}`, name: '', role: '', message: '' },
        ],
      };
    });
  };

  const handleLeaderChange = (index, field, value) => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.leadership) ? [...prev.leadership] : [];
      if (!current[index]) return prev;
      current[index] = { ...current[index], [field]: value };
      return { ...(prev || EMPTY_ABOUT), leadership: current };
    });
  };

  const handleRemoveLeader = (index) => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.leadership) ? prev.leadership : [];
      return {
        ...(prev || EMPTY_ABOUT),
        leadership: current.filter((_, idx) => idx !== index),
      };
    });
  };

  // Achievements handlers
  const handleAddAchievement = () => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.achievements) ? prev.achievements : [];
      return {
        ...(prev || EMPTY_ABOUT),
        achievements: [...current, ''],
      };
    });
  };

  const handleAchievementChange = (index, value) => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.achievements) ? [...prev.achievements] : [];
      current[index] = value;
      return { ...(prev || EMPTY_ABOUT), achievements: current };
    });
  };

  const handleRemoveAchievement = (index) => {
    setFormData((prev) => {
      const current = Array.isArray(prev?.achievements) ? prev.achievements : [];
      return {
        ...(prev || EMPTY_ABOUT),
        achievements: current.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusBanner({ type: '', text: '' });

    const cleanCoreValues = coreValues
      .map((item) => ({
        title: (item?.title || '').trim(),
        description: (item?.description || '').trim(),
      }))
      .filter((item) => item.title || item.description);

    const cleanLeadership = leadership
      .map((item) => ({
        name: (item?.name || '').trim(),
        role: (item?.role || '').trim(),
        message: (item?.message || '').trim(),
      }))
      .filter((item) => item.name || item.role || item.message);

    const cleanAchievements = achievements
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);

    const payload = {
      history: (formData?.history || '').trim(),
      philosophy: (formData?.philosophy || '').trim(),
      vision: (formData?.vision || '').trim(),
      mission: (formData?.mission || '').trim(),
      coreValues: cleanCoreValues,
      leadership: cleanLeadership,
      achievements: cleanAchievements,
      updatedAt: Date.now(),
      serverUpdatedAt: serverTimestamp(),
    };

    try {
      await update(ref(db, 'about'), payload);
      showNotice('success', 'About Us saved to /about.');
    } catch (err) {
      console.error('ManageAbout update error, falling back to set:', err);
      try {
        await set(ref(db, 'about'), payload);
        showNotice('success', 'About Us saved to /about.');
      } catch (setErr) {
        console.error('ManageAbout save failed:', setErr);
        showNotice('error', 'Failed to save About Us changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manage-about-page">
      <div className="ma-top-bar">
        <div>
          <h2>Manage About Us</h2>
          <p className="ma-subtitle">
            Edit history, educational philosophy, vision, mission, core values, leadership, and achievements in `/about`.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleSave}
          disabled={saving || loading}
        >
          <Save size={15} />
          {saving ? 'Saving...' : 'Save About Us'}
        </button>
      </div>

      {statusBanner.text && (
        <div className={`ma-banner ${statusBanner.type}`}>
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="ma-banner-close"
            aria-label="Dismiss notice"
            onClick={() => setStatusBanner({ type: '', text: '' })}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="card ma-loading-card">
          <p>Loading About Us data...</p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="ma-stack">
          {/* 1. History & Philosophy */}
          <div className="card ma-card">
            <h3>
              <BookOpenCheck size={17} /> History &amp; Educational Philosophy
            </h3>

            <div className="form-group">
              <label className="form-label" htmlFor="ma-history">
                History &amp; Background
              </label>
              <textarea
                id="ma-history"
                name="history"
                rows="4"
                className="form-control"
                value={formData?.history || ''}
                onChange={handleFieldChange}
                placeholder="Write the school's history and background..."
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ma-philosophy">
                Educational Philosophy
              </label>
              <textarea
                id="ma-philosophy"
                name="philosophy"
                rows="3"
                className="form-control"
                value={formData?.philosophy || ''}
                onChange={handleFieldChange}
                placeholder="Describe the school's educational philosophy..."
              />
            </div>
          </div>

          {/* 2. Vision & Mission */}
          <div className="card ma-card">
            <h3>
              <Target size={17} /> Vision &amp; Mission
            </h3>

            <div className="grid-2 ma-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="ma-vision">
                  <Compass size={14} className="ma-inline-icon" /> Our Vision
                </label>
                <textarea
                  id="ma-vision"
                  name="vision"
                  rows="3"
                  className="form-control"
                  value={formData?.vision || ''}
                  onChange={handleFieldChange}
                  placeholder="Enter our vision..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="ma-mission">
                  Our Mission
                </label>
                <textarea
                  id="ma-mission"
                  name="mission"
                  rows="3"
                  className="form-control"
                  value={formData?.mission || ''}
                  onChange={handleFieldChange}
                  placeholder="Enter our mission..."
                />
              </div>
            </div>
          </div>

          {/* 3. Core Values */}
          <div className="card ma-card">
            <div className="ma-section-head">
              <div>
                <h3>Core Values</h3>
                <p className="ma-hint">Shown in the 4-column Core Values grid on the About page.</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleAddCoreValue}
              >
                <Plus size={14} /> Add Value
              </button>
            </div>

            {coreValues.length === 0 ? (
              <p className="ma-empty-hint">No core values added yet.</p>
            ) : (
              <div className="ma-items-list">
                {coreValues.map((item, idx) => (
                  <div key={item?.id || idx} className="ma-subcard">
                    <div className="grid-2 ma-two-col">
                      <div className="form-group">
                        <label className="form-label" htmlFor={`cv-title-${idx}`}>
                          Title
                        </label>
                        <input
                          id={`cv-title-${idx}`}
                          type="text"
                          className="form-control"
                          value={item?.title || ''}
                          onChange={(e) => handleCoreValueChange(idx, 'title', e.target.value)}
                          placeholder="e.g. Discipline"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor={`cv-desc-${idx}`}>
                          Description
                        </label>
                        <input
                          id={`cv-desc-${idx}`}
                          type="text"
                          className="form-control"
                          value={item?.description || ''}
                          onChange={(e) => handleCoreValueChange(idx, 'description', e.target.value)}
                          placeholder="Short description..."
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm ma-remove-btn"
                      onClick={() => handleRemoveCoreValue(idx)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Leadership */}
          <div className="card ma-card">
            <div className="ma-section-head">
              <div>
                <h3>
                  <Users size={17} /> School Leadership
                </h3>
                <p className="ma-hint">Displayed with name, role, and leadership quote/message.</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleAddLeader}
              >
                <Plus size={14} /> Add Leader
              </button>
            </div>

            {leadership.length === 0 ? (
              <p className="ma-empty-hint">No leadership entries added yet.</p>
            ) : (
              <div className="ma-items-list">
                {leadership.map((leader, idx) => (
                  <div key={leader?.id || idx} className="ma-subcard">
                    <div className="grid-2 ma-two-col">
                      <div className="form-group">
                        <label className="form-label" htmlFor={`leader-name-${idx}`}>
                          Name
                        </label>
                        <input
                          id={`leader-name-${idx}`}
                          type="text"
                          className="form-control"
                          value={leader?.name || ''}
                          onChange={(e) => handleLeaderChange(idx, 'name', e.target.value)}
                          placeholder="Full name"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor={`leader-role-${idx}`}>
                          Role
                        </label>
                        <input
                          id={`leader-role-${idx}`}
                          type="text"
                          className="form-control"
                          value={leader?.role || ''}
                          onChange={(e) => handleLeaderChange(idx, 'role', e.target.value)}
                          placeholder="e.g. Head Teacher / Director"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor={`leader-msg-${idx}`}>
                        Message
                      </label>
                      <textarea
                        id={`leader-msg-${idx}`}
                        rows="2"
                        className="form-control"
                        value={leader?.message || ''}
                        onChange={(e) => handleLeaderChange(idx, 'message', e.target.value)}
                        placeholder="Leadership quote or note..."
                      />
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm ma-remove-btn"
                      onClick={() => handleRemoveLeader(idx)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Achievements */}
          <div className="card ma-card">
            <div className="ma-section-head">
              <div>
                <h3>
                  <Award size={17} /> School Highlights &amp; Achievements
                </h3>
                <p className="ma-hint">Listed under key milestones on the About page.</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleAddAchievement}
              >
                <Plus size={14} /> Add Milestone
              </button>
            </div>

            {achievements.length === 0 ? (
              <p className="ma-empty-hint">No achievements added yet.</p>
            ) : (
              <div className="ma-items-list">
                {achievements.map((ach, idx) => (
                  <div key={`ach-${idx}`} className="ma-achievement-row">
                    <input
                      type="text"
                      className="form-control"
                      value={ach || ''}
                      onChange={(e) => handleAchievementChange(idx, e.target.value)}
                      placeholder="Enter a school milestone or achievement..."
                      aria-label={`Achievement ${idx + 1}`}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm ma-remove-btn"
                      onClick={() => handleRemoveAchievement(idx)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="ma-footer-actions">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                <Save size={15} />
                {saving ? 'Saving...' : 'Save About Us'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}