import { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Star, RotateCcw } from 'lucide-react';
import { ref, onValue, set } from 'firebase/database';
import { db } from '../../firebase/config';
import { useSchoolData } from '../../context/SchoolContext';
import { useToast } from '../../context/ToastContext';
import { setNodeData } from '../../services/firebaseService';
import {
  DEFAULT_HOMEPAGE,
  DEFAULT_SCHOOL_INFO,
  DEFAULT_WHY_CHOOSE_US,
} from '../../utils/defaultSchoolData';
import ImageUploadField from '../../components/admin/ImageUploadField';

const ICON_OPTIONS = ['GraduationCap', 'ShieldCheck', 'BookOpen', 'HeartHandshake', 'Sparkles'];

function resolveMottoString(value) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  if (!value || typeof value !== 'object') return '';

  if (typeof value.motto === 'string') return value.motto.trim();
  if (typeof value.text === 'string') return value.text.trim();
  if (typeof value.value === 'string') return value.value.trim();

  const numericKeys = Object.keys(value)
    .filter((key) => /^\d+$/.test(key))
    .sort((a, b) => Number(a) - Number(b));

  if (numericKeys.length > 0) {
    return numericKeys.map((key) => String(value[key] ?? '')).join('').trim();
  }

  return '';
}

function normalizeSlides(data) {
  if (!data || typeof data !== 'object') return [];
  if (Array.isArray(data.heroImages)) {
    return data.heroImages
      .map((entry) => (typeof entry === 'string' ? entry.trim() : entry?.url || entry?.imageUrl || ''))
      .filter(Boolean);
  }
  if (data.heroImages && typeof data.heroImages === 'object') {
    return Object.values(data.heroImages)
      .map((entry) => (typeof entry === 'string' ? entry.trim() : entry?.url || entry?.imageUrl || ''))
      .filter(Boolean);
  }
  if (data.heroImage && String(data.heroImage).trim()) {
    return [String(data.heroImage).trim()];
  }
  return [];
}

function normalizeWhyChooseItems(source) {
  const raw =
    Array.isArray(source?.whyChooseUs) && source.whyChooseUs.length > 0
      ? source.whyChooseUs
      : Array.isArray(source?.whyChooseItems) && source.whyChooseItems.length > 0
      ? source.whyChooseItems
      : DEFAULT_WHY_CHOOSE_US;

  return raw.map((item, index) => ({
    id: item?.id || `why-${index + 1}`,
    title: item?.title || '',
    description: item?.description || '',
    icon: item?.icon || ICON_OPTIONS[index % ICON_OPTIONS.length] || 'GraduationCap',
  }));
}

function buildFormState(source = {}, schoolInfoSource = {}) {
  const merged = { ...DEFAULT_HOMEPAGE, ...(source || {}) };
  const slides = normalizeSlides(merged);
  const highlights = Array.isArray(merged.welcomeHighlights)
    ? merged.welcomeHighlights.filter((item) => typeof item === 'string')
    : Array.isArray(DEFAULT_HOMEPAGE.welcomeHighlights)
    ? [...DEFAULT_HOMEPAGE.welcomeHighlights]
    : [];

  const schoolName = schoolInfoSource?.name || DEFAULT_SCHOOL_INFO.name || 'The Bright Future School';
  const rawMotto =
    source && Object.prototype.hasOwnProperty.call(source, 'motto')
      ? source.motto
      : merged.motto ?? schoolInfoSource?.motto ?? DEFAULT_SCHOOL_INFO.motto;
  const resolvedMotto =
    resolveMottoString(rawMotto) ||
    resolveMottoString(DEFAULT_SCHOOL_INFO.motto) ||
    'Giving Hope For Success';

  return {
    ...merged,
    motto: resolvedMotto,
    heroBadge: '',
    heroTagline: '',
    heroTitle: merged.heroTitle || schoolName,
    heroSubtitle:
      resolveMottoString(merged.heroSubtitle) ||
      resolvedMotto ||
      'Giving Hope For Success — Nursery & Primary Education in Musanze District.',
    heroPrimaryCta: merged.heroPrimaryCta || 'Apply for Admission',
    heroSecondaryCta: merged.heroSecondaryCta || 'Explore Academics',
    heroImage: slides[0] || merged.heroImage || '',
    heroImages: slides,
    welcomeTitle: merged.welcomeTitle || `Welcome to ${schoolName}`,
    welcomeText: merged.welcomeText || '',
    welcomeImage: merged.welcomeImage || '',
    welcomeHighlights: highlights,
    whyChooseTitle: merged.whyChooseTitle || `Why Choose ${schoolName}?`,
    whyChooseSubtitle:
      merged.whyChooseSubtitle ||
      `${resolvedMotto || DEFAULT_SCHOOL_INFO.motto} — ${schoolInfoSource?.address || DEFAULT_SCHOOL_INFO.address}.`,
    whyChooseUs: normalizeWhyChooseItems(merged),
  };
}

export default function ManageHomepage() {
  const { homepage, schoolInfo } = useSchoolData();
  const { showToast } = useToast();

  const [form, setForm] = useState(() => buildFormState(homepage, schoolInfo));
  const [liveHomepage, setLiveHomepage] = useState(null);
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [newHighlight, setNewHighlight] = useState('');
  const [newWhyItem, setNewWhyItem] = useState({
    title: '',
    description: '',
    icon: 'GraduationCap',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubHome = onValue(
      ref(db, 'homepage'),
      (snapshot) => {
        if (snapshot.exists() && typeof snapshot.val() === 'object') {
          setLiveHomepage(snapshot.val());
        } else {
          setLiveHomepage(null);
        }
      },
      (err) => {
        console.error('Error reading /homepage from Firebase:', err);
        showToast(err?.message || 'Failed to load homepage settings.', 'error');
      }
    );

    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snapshot) => {
        if (snapshot.exists() && typeof snapshot.val() === 'object') {
          setLiveSchoolInfo(snapshot.val());
        }
      },
      (err) => console.error('Error reading /schoolInfo from Firebase:', err)
    );

    return () => {
      unsubHome();
      unsubInfo();
    };
  }, [showToast]);

  useEffect(() => {
    const source = liveHomepage || homepage;
    const infoSource = liveSchoolInfo || schoolInfo;
    if (source && typeof source === 'object') {
      setForm(buildFormState(source, infoSource));
    }
  }, [liveHomepage, homepage, liveSchoolInfo, schoolInfo]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddSlide = () => {
    const trimmed = newSlideUrl.trim();
    if (!trimmed) {
      showToast('Enter or upload an image URL before adding a slide.', 'error');
      return;
    }
    setForm((prev) => {
      const nextSlides = [...(prev.heroImages || []), trimmed];
      return {
        ...prev,
        heroImages: nextSlides,
        heroImage: nextSlides[0] || '',
      };
    });
    setNewSlideUrl('');
    showToast('Slide added. Click "Save Homepage Changes" to publish.', 'success');
  };

  const handleMakePrimarySlide = (index) => {
    if (index <= 0) return;
    setForm((prev) => {
      const list = [...(prev.heroImages || [])];
      const [chosen] = list.splice(index, 1);
      const nextSlides = [chosen, ...list];
      return {
        ...prev,
        heroImages: nextSlides,
        heroImage: nextSlides[0] || '',
      };
    });
    showToast('Moved slide to first position.', 'success');
  };

  const handleRemoveSlide = (index) => {
    setForm((prev) => {
      const updated = (prev.heroImages || []).filter((_, i) => i !== index);
      return {
        ...prev,
        heroImages: updated,
        heroImage: updated[0] || '',
      };
    });
    showToast('Slide removed. Click "Save Homepage Changes" to apply.', 'success');
  };

  const handleAddHighlight = () => {
    const trimmed = newHighlight.trim();
    if (!trimmed) {
      showToast('Enter a highlight point first.', 'error');
      return;
    }
    setForm((prev) => ({
      ...prev,
      welcomeHighlights: [...(prev.welcomeHighlights || []), trimmed],
    }));
    setNewHighlight('');
  };

  const handleUpdateHighlight = (index, value) => {
    setForm((prev) => ({
      ...prev,
      welcomeHighlights: (prev.welcomeHighlights || []).map((item, idx) =>
        idx === index ? value : item
      ),
    }));
  };

  const handleRemoveHighlight = (index) => {
    setForm((prev) => ({
      ...prev,
      welcomeHighlights: (prev.welcomeHighlights || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleAddWhyItem = () => {
    const title = newWhyItem.title.trim();
    const description = newWhyItem.description.trim();
    if (!title || !description) {
      showToast('Enter both a title and description for the reason card.', 'error');
      return;
    }
    setForm((prev) => ({
      ...prev,
      whyChooseUs: [
        ...(prev.whyChooseUs || []),
        {
          id: `why-${Date.now()}`,
          title,
          description,
          icon: newWhyItem.icon || 'GraduationCap',
        },
      ],
    }));
    setNewWhyItem({ title: '', description: '', icon: 'GraduationCap' });
  };

  const handleUpdateWhyItem = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      whyChooseUs: (prev.whyChooseUs || []).map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleRemoveWhyItem = (index) => {
    setForm((prev) => ({
      ...prev,
      whyChooseUs: (prev.whyChooseUs || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleResetFromSaved = () => {
    const source = liveHomepage || homepage || DEFAULT_HOMEPAGE;
    const infoSource = liveSchoolInfo || schoolInfo || DEFAULT_SCHOOL_INFO;
    setForm(buildFormState(source, infoSource));
    setNewSlideUrl('');
    setNewHighlight('');
    setNewWhyItem({ title: '', description: '', icon: 'GraduationCap' });
    showToast('Reverted unsaved edits.', 'success');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!(form.heroTitle || '').trim()) {
      showToast('Please enter a hero main title.', 'error');
      return;
    }

    setSaving(true);
    try {
      const cleanedSlides = (form.heroImages || [])
        .map((url) => String(url || '').trim())
        .filter(Boolean);
      const primaryImage = cleanedSlides[0] || (form.heroImage || '').trim();
      const cleanedHighlights = (form.welcomeHighlights || [])
        .map((point) => String(point || '').trim())
        .filter(Boolean);
      const cleanMotto = resolveMottoString(form.motto);
      const cleanSubtitle = (form.heroSubtitle || '').trim() || cleanMotto;
      const schoolName =
        (liveSchoolInfo || schoolInfo)?.name || DEFAULT_SCHOOL_INFO.name || 'The Bright Future School';
      const cleanedWhyChoose = (form.whyChooseUs || [])
        .map((item, idx) => ({
          id: item?.id || `why-${idx + 1}`,
          title: String(item?.title || '').trim(),
          description: String(item?.description || '').trim(),
          icon: item?.icon || 'GraduationCap',
        }))
        .filter((item) => item.title || item.description);

      const payload = {
        ...form,
        motto: cleanMotto,
        heroBadge: '',
        heroTagline: '',
        heroTitle: (form.heroTitle || '').trim(),
        heroSubtitle: cleanSubtitle,
        heroPrimaryCta: (form.heroPrimaryCta || '').trim(),
        heroSecondaryCta: (form.heroSecondaryCta || '').trim(),
        heroImages: cleanedSlides,
        heroImage: primaryImage,
        welcomeTitle: (form.welcomeTitle || '').trim(),
        welcomeText: (form.welcomeText || '').trim(),
        welcomeImage: (form.welcomeImage || '').trim(),
        welcomeHighlights: cleanedHighlights,
        whyChooseTitle: (form.whyChooseTitle || '').trim() || `Why Choose ${schoolName}?`,
        whyChooseSubtitle: (form.whyChooseSubtitle || '').trim(),
        whyChooseUs: cleanedWhyChoose,
      };

      await setNodeData('homepage', payload);
      await set(ref(db, 'schoolInfo/motto'), cleanMotto);
      showToast('Homepage hero section and content updated live.', 'success');
    } catch (err) {
      console.error('Save homepage error:', err);
      showToast(err?.message || 'Failed to save homepage changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ padding: '2rem', maxWidth: '860px' }}>
      <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', marginBottom: '0.35rem' }}>
        Manage Homepage &amp; Hero Section
      </h1>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
        Control the Hero Section, Welcome section, and Why Choose The Bright Future School? cards.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        {/* Hero Section Group */}
        <div className="card" style={{ padding: '1.35rem', backgroundColor: 'var(--color-bg-page)', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary)', marginBottom: '0.85rem' }}>
            Hero Section Details
          </h3>

          <div className="form-group">
            <label className="form-label">School Motto (Single Motto)</label>
            <input
              name="motto"
              className="form-control"
              placeholder="e.g. Giving Hope For Success"
              value={form.motto || ''}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Hero Main Title</label>
            <input
              name="heroTitle"
              className="form-control"
              value={form.heroTitle || ''}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Hero Subtitle</label>
            <textarea
              name="heroSubtitle"
              rows="3"
              className="form-control"
              value={form.heroSubtitle || ''}
              onChange={handleChange}
            />
          </div>

          <div className="grid-2" style={{ gap: '1rem', marginBottom: '0.5rem' }}>
            <div className="form-group">
              <label className="form-label">Primary Button Label</label>
              <input
                name="heroPrimaryCta"
                className="form-control"
                value={form.heroPrimaryCta || ''}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Secondary Button Label</label>
              <input
                name="heroSecondaryCta"
                className="form-control"
                value={form.heroSecondaryCta || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <div style={{ marginTop: '0.75rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border)' }}>
            <h4 style={{ fontSize: '0.98rem', color: 'var(--color-primary)', marginBottom: '0.6rem' }}>
              Hero Sliding Background Photos ({(form.heroImages || []).length})
            </h4>

            <ImageUploadField
              label="Upload or Paste New Hero Slide Image"
              value={newSlideUrl}
              onChange={setNewSlideUrl}
            />

            <button type="button" onClick={handleAddSlide} className="btn btn-accent btn-sm" style={{ marginBottom: '0.9rem' }}>
              <Plus size={15} /> Add Slide to Hero
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {(form.heroImages || []).map((imgUrl, idx) => (
                <div
                  key={`${imgUrl}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    backgroundColor: '#ffffff',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: idx === 0 ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    <img
                      src={imgUrl}
                      alt={`Slide ${idx + 1}`}
                      style={{
                        width: '56px',
                        height: '38px',
                        objectFit: 'contain',
                        backgroundColor: '#f8fafc',
                        borderRadius: '4px',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: idx === 0 ? 'var(--color-primary)' : 'var(--color-text-muted)', display: 'block' }}>
                        {idx === 0 ? 'Main / First Slide' : `Slide ${idx + 1}`}
                      </span>
                      <span style={{ fontSize: '0.83rem', color: 'var(--color-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                        {imgUrl}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMakePrimarySlide(idx)}
                        className="btn btn-outline btn-sm"
                        title="Make first slide"
                      >
                        <Star size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveSlide(idx)}
                      className="btn btn-danger btn-sm"
                      aria-label={`Remove slide ${idx + 1}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Welcome Section Group */}
        <div className="form-group">
          <label className="form-label">Welcome Section Title</label>
          <input name="welcomeTitle" className="form-control" value={form.welcomeTitle || ''} onChange={handleChange} />
        </div>

        <div className="form-group">
          <label className="form-label">Welcome Message</label>
          <textarea name="welcomeText" rows="4" className="form-control" value={form.welcomeText || ''} onChange={handleChange} />
        </div>

        <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--color-bg-page)', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.05rem', color: 'var(--color-primary)', marginBottom: '0.65rem' }}>
            Welcome Checklist Highlights
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <input
              className="form-control"
              placeholder="Add a key highlight point..."
              value={newHighlight}
              onChange={(e) => setNewHighlight(e.target.value)}
            />
            <button type="button" onClick={handleAddHighlight} className="btn btn-outline btn-sm" style={{ flexShrink: 0 }}>
              <Plus size={14} /> Add
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {(form.welcomeHighlights || []).map((point, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  className="form-control"
                  value={point}
                  onChange={(e) => handleUpdateHighlight(idx, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveHighlight(idx)}
                  className="btn btn-danger btn-sm"
                  aria-label={`Remove highlight ${idx + 1}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <ImageUploadField
          label="Welcome Section Photo"
          value={form.welcomeImage || ''}
          onChange={(url) => setForm((prev) => ({ ...prev, welcomeImage: url }))}
        />

        {/* Why Choose The Bright Future School? Section */}
        <div className="card" style={{ padding: '1.35rem', backgroundColor: 'var(--color-bg-page)', marginTop: '1.25rem', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary)', marginBottom: '0.85rem' }}>
            Why Choose The Bright Future School?
          </h3>

          <div className="form-group">
            <label className="form-label">Section Heading</label>
            <input
              name="whyChooseTitle"
              className="form-control"
              placeholder="Why Choose The Bright Future School?"
              value={form.whyChooseTitle || ''}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Section Subtitle</label>
            <input
              name="whyChooseSubtitle"
              className="form-control"
              placeholder="Care, structure, and dedicated teaching in Musanze District."
              value={form.whyChooseSubtitle || ''}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
            {(form.whyChooseUs || []).map((item, idx) => (
              <div
                key={item.id || idx}
                style={{
                  backgroundColor: '#ffffff',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    className="form-control"
                    placeholder="Reason title"
                    value={item.title || ''}
                    onChange={(e) => handleUpdateWhyItem(idx, 'title', e.target.value)}
                  />
                  <select
                    className="form-control"
                    style={{ maxWidth: '175px' }}
                    value={item.icon || 'GraduationCap'}
                    onChange={(e) => handleUpdateWhyItem(idx, 'icon', e.target.value)}
                  >
                    {ICON_OPTIONS.map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveWhyItem(idx)}
                    className="btn btn-danger btn-sm"
                    aria-label={`Remove reason ${idx + 1}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <input
                  className="form-control"
                  placeholder="Short description"
                  value={item.description || ''}
                  onChange={(e) => handleUpdateWhyItem(idx, 'description', e.target.value)}
                />
              </div>
            ))}
          </div>

          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '0.75rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px dashed var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                className="form-control"
                placeholder="New reason title..."
                value={newWhyItem.title}
                onChange={(e) => setNewWhyItem((prev) => ({ ...prev, title: e.target.value }))}
              />
              <select
                className="form-control"
                style={{ maxWidth: '175px' }}
                value={newWhyItem.icon}
                onChange={(e) => setNewWhyItem((prev) => ({ ...prev, icon: e.target.value }))}
              >
                {ICON_OPTIONS.map((iconName) => (
                  <option key={iconName} value={iconName}>
                    {iconName}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                className="form-control"
                placeholder="New reason description..."
                value={newWhyItem.description}
                onChange={(e) => setNewWhyItem((prev) => ({ ...prev, description: e.target.value }))}
              />
              <button
                type="button"
                onClick={handleAddWhyItem}
                className="btn btn-outline btn-sm"
                style={{ flexShrink: 0 }}
              >
                <Plus size={14} /> Add Reason
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={17} />
            {saving ? 'Saving...' : 'Save Homepage Changes'}
          </button>
          <button type="button" onClick={handleResetFromSaved} className="btn btn-outline" disabled={saving}>
            <RotateCcw size={16} /> Reset Edits
          </button>
        </div>
      </form>
    </div>
  );
}