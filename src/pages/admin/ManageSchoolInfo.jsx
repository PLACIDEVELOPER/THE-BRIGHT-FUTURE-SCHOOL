import { useState, useEffect } from 'react';
import { ref, onValue, set, update, serverTimestamp } from 'firebase/database';
import {
  School,
  Phone,
  MapPin,
  Share2,
  Save,
  RotateCcw,
  X,
} from 'lucide-react';
import { db } from '../../firebase/config';
import { DEFAULT_SCHOOL_INFO } from '../../utils/defaultSchoolData';
import './ManageSchoolInfo.css';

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

function normalizeSchoolInfo(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const rawSocials = data.socials && typeof data.socials === 'object' ? data.socials : {};

  return {
    name: resolveCleanString(data.name, DEFAULT_SCHOOL_INFO.name),
    shortName: resolveCleanString(data.shortName, DEFAULT_SCHOOL_INFO.shortName),
    motto: resolveCleanString(data.motto, DEFAULT_SCHOOL_INFO.motto),
    tagline: resolveCleanString(data.tagline, DEFAULT_SCHOOL_INFO.tagline),
    phone: resolveCleanString(data.phone, DEFAULT_SCHOOL_INFO.phone),
    secondaryPhone: resolveCleanString(data.secondaryPhone, DEFAULT_SCHOOL_INFO.secondaryPhone),
    email: resolveCleanString(data.email, DEFAULT_SCHOOL_INFO.email),
    admissionsEmail: resolveCleanString(data.admissionsEmail, DEFAULT_SCHOOL_INFO.admissionsEmail),
    address: resolveCleanString(data.address, DEFAULT_SCHOOL_INFO.address),
    hours: resolveCleanString(data.hours, DEFAULT_SCHOOL_INFO.hours),
    mapEmbedUrl: resolveCleanString(data.mapEmbedUrl, DEFAULT_SCHOOL_INFO.mapEmbedUrl),
    socials: {
      facebook: resolveCleanString(rawSocials.facebook, DEFAULT_SCHOOL_INFO.socials.facebook),
      instagram: resolveCleanString(rawSocials.instagram, DEFAULT_SCHOOL_INFO.socials.instagram),
      youtube: resolveCleanString(rawSocials.youtube, DEFAULT_SCHOOL_INFO.socials.youtube),
      x: resolveCleanString(rawSocials.x, DEFAULT_SCHOOL_INFO.socials.x),
    },
  };
}

export default function ManageSchoolInfo() {
  const [formData, setFormData] = useState(() => normalizeSchoolInfo(DEFAULT_SCHOOL_INFO));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  useEffect(() => {
    const infoRef = ref(db, 'schoolInfo');
    const unsubscribe = onValue(
      infoRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setFormData(normalizeSchoolInfo(DEFAULT_SCHOOL_INFO));
          setLoading(false);
          return;
        }
        setFormData(normalizeSchoolInfo(snapshot.val()));
        setLoading(false);
      },
      (err) => {
        console.error('ManageSchoolInfo RTDB read error:', err);
        setStatusBanner({
          type: 'error',
          text: 'Could not load School Info from database. Showing default school details.',
        });
        setFormData(normalizeSchoolInfo(DEFAULT_SCHOOL_INFO));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const showNotice = (type, text) => {
    setStatusBanner({ type, text });
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSocialChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      socials: {
        ...(prev?.socials || {}),
        [name]: value,
      },
    }));
  };

  const handleResetDefaults = () => {
    setFormData(normalizeSchoolInfo(DEFAULT_SCHOOL_INFO));
    showNotice('success', 'Restored default Bright Future School details in the form. Click Save to publish.');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanName = (formData?.name || '').trim();
    if (!cleanName) {
      showNotice('error', 'School name is required.');
      return;
    }

    setSaving(true);
    setStatusBanner({ type: '', text: '' });

    const payload = {
      name: cleanName,
      shortName: (formData?.shortName || '').trim() || DEFAULT_SCHOOL_INFO.shortName,
      motto: (formData?.motto || '').trim(),
      tagline: (formData?.tagline || '').trim(),
      phone: (formData?.phone || '').trim(),
      secondaryPhone: (formData?.secondaryPhone || '').trim(),
      email: (formData?.email || '').trim(),
      admissionsEmail: (formData?.admissionsEmail || '').trim(),
      address: (formData?.address || '').trim(),
      hours: (formData?.hours || '').trim(),
      mapEmbedUrl: (formData?.mapEmbedUrl || '').trim(),
      socials: {
        facebook: (formData?.socials?.facebook || '').trim(),
        instagram: (formData?.socials?.instagram || '').trim(),
        youtube: (formData?.socials?.youtube || '').trim(),
        x: (formData?.socials?.x || '').trim(),
      },
      updatedAt: Date.now(),
      serverUpdatedAt: serverTimestamp(),
    };

    try {
      await update(ref(db, 'schoolInfo'), payload);
      showNotice('success', 'School Info saved to /schoolInfo.');
    } catch (err) {
      console.error('ManageSchoolInfo update error, trying set:', err);
      try {
        await set(ref(db, 'schoolInfo'), payload);
        showNotice('success', 'School Info saved to /schoolInfo.');
      } catch (setErr) {
        console.error('ManageSchoolInfo save failed:', setErr);
        showNotice('error', 'Failed to save School Info changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manage-school-info-page">
      <div className="msi-top-bar">
        <div>
          <h2>Manage School Info</h2>
          <p className="msi-subtitle">
            Update identity, motto, phone/email contacts, campus hours, location map, and social links in `/schoolInfo`.
          </p>
        </div>

        <div className="msi-top-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleResetDefaults}
            disabled={saving || loading}
          >
            <RotateCcw size={14} /> Use BFS Defaults
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSave}
            disabled={saving || loading}
          >
            <Save size={15} />
            {saving ? 'Saving...' : 'Save School Info'}
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`msi-banner ${statusBanner.type}`}>
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="msi-banner-close"
            aria-label="Dismiss notice"
            onClick={() => setStatusBanner({ type: '', text: '' })}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="card msi-loading-card">
          <p>Loading school information...</p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="msi-stack">
          {/* 1. Identity & Motto */}
          <div className="card msi-card">
            <h3>
              <School size={17} /> School Identity &amp; Motto
            </h3>

            <div className="grid-2 msi-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="msi-name">
                  School Name *
                </label>
                <input
                  id="msi-name"
                  name="name"
                  type="text"
                  className="form-control"
                  value={formData?.name || ''}
                  onChange={handleFieldChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="msi-short-name">
                  Short Name / Acronym
                </label>
                <input
                  id="msi-short-name"
                  name="shortName"
                  type="text"
                  className="form-control"
                  value={formData?.shortName || ''}
                  onChange={handleFieldChange}
                  placeholder="BFS"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="msi-motto">
                School Motto
              </label>
              <input
                id="msi-motto"
                name="motto"
                type="text"
                className="form-control"
                value={formData?.motto || ''}
                onChange={handleFieldChange}
                placeholder="Giving Hope For Success"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="msi-tagline">
                Tagline
              </label>
              <textarea
                id="msi-tagline"
                name="tagline"
                rows="2"
                className="form-control"
                value={formData?.tagline || ''}
                onChange={handleFieldChange}
                placeholder="Short summary shown in headers, footers, or banners..."
              />
            </div>
          </div>

          {/* 2. Contact Details */}
          <div className="card msi-card">
            <h3>
              <Phone size={17} /> Contact Details
            </h3>

            <div className="grid-2 msi-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="msi-phone">
                  Primary Phone
                </label>
                <input
                  id="msi-phone"
                  name="phone"
                  type="text"
                  className="form-control"
                  value={formData?.phone || ''}
                  onChange={handleFieldChange}
                  placeholder="+250 783 672 575"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="msi-secondary-phone">
                  Secondary Phone
                </label>
                <input
                  id="msi-secondary-phone"
                  name="secondaryPhone"
                  type="text"
                  className="form-control"
                  value={formData?.secondaryPhone || ''}
                  onChange={handleFieldChange}
                  placeholder="+250 783 672 575"
                />
              </div>
            </div>

            <div className="grid-2 msi-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="msi-email">
                  Main Email
                </label>
                <input
                  id="msi-email"
                  name="email"
                  type="email"
                  className="form-control"
                  value={formData?.email || ''}
                  onChange={handleFieldChange}
                  placeholder="thebrightfutureschool23@gmail.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="msi-admissions-email">
                  Admissions Email
                </label>
                <input
                  id="msi-admissions-email"
                  name="admissionsEmail"
                  type="email"
                  className="form-control"
                  value={formData?.admissionsEmail || ''}
                  onChange={handleFieldChange}
                  placeholder="thebrightfutureschool23@gmail.com"
                />
              </div>
            </div>
          </div>

          {/* 3. Location, Hours & Map */}
          <div className="card msi-card">
            <h3>
              <MapPin size={17} /> Location, Hours &amp; Map Embed
            </h3>

            <div className="grid-2 msi-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="msi-address">
                  Campus Address
                </label>
                <input
                  id="msi-address"
                  name="address"
                  type="text"
                  className="form-control"
                  value={formData?.address || ''}
                  onChange={handleFieldChange}
                  placeholder="Musanze District, Northern Province, Rwanda"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="msi-hours">
                  Operating Hours
                </label>
                <input
                  id="msi-hours"
                  name="hours"
                  type="text"
                  className="form-control"
                  value={formData?.hours || ''}
                  onChange={handleFieldChange}
                  placeholder="Monday – Friday: 7:30 AM – 5:00 PM"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="msi-map-url">
                Google Maps Embed URL
              </label>
              <input
                id="msi-map-url"
                name="mapEmbedUrl"
                type="url"
                className="form-control"
                value={formData?.mapEmbedUrl || ''}
                onChange={handleFieldChange}
                placeholder="https://www.google.com/maps?q=Musanze+District,+Rwanda&output=embed"
              />
            </div>
          </div>

          {/* 4. Social Media Links */}
          <div className="card msi-card">
            <h3>
              <Share2 size={17} /> Social Media Links
            </h3>

            <div className="grid-2 msi-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="msi-facebook">
                  Facebook URL
                </label>
                <input
                  id="msi-facebook"
                  name="facebook"
                  type="url"
                  className="form-control"
                  value={formData?.socials?.facebook || ''}
                  onChange={handleSocialChange}
                  placeholder="https://facebook.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="msi-instagram">
                  Instagram URL
                </label>
                <input
                  id="msi-instagram"
                  name="instagram"
                  type="url"
                  className="form-control"
                  value={formData?.socials?.instagram || ''}
                  onChange={handleSocialChange}
                  placeholder="https://instagram.com"
                />
              </div>
            </div>

            <div className="grid-2 msi-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="msi-youtube">
                  YouTube URL
                </label>
                <input
                  id="msi-youtube"
                  name="youtube"
                  type="url"
                  className="form-control"
                  value={formData?.socials?.youtube || ''}
                  onChange={handleSocialChange}
                  placeholder="https://youtube.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="msi-x">
                  X (Twitter) URL
                </label>
                <input
                  id="msi-x"
                  name="x"
                  type="url"
                  className="form-control"
                  value={formData?.socials?.x || ''}
                  onChange={handleSocialChange}
                  placeholder="https://x.com"
                />
              </div>
            </div>

            <div className="msi-footer-actions">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                <Save size={15} />
                {saving ? 'Saving...' : 'Save School Info'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}