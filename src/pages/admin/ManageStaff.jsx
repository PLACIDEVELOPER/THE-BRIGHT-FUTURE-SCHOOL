import { useState, useEffect, useMemo } from 'react';
import { ref, onValue, push, set, update, remove, serverTimestamp } from 'firebase/database';
import {
  Briefcase,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Search,
  X,
  Save,
  Upload,
} from 'lucide-react';
import { db } from '../../firebase/config';
import './ManageStaff.css';

const EMPTY_STAFF = {
  name: '',
  role: '',
  category: 'Administration',
  qualification: '',
  bio: '',
  photo: '',
  published: true,
};

function resolveCleanString(value, fallback = '') {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim() || fallback;
  if (!value || typeof value !== 'object') return fallback;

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

function normalizeStaffRecord(id, raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const photo = resolveCleanString(
    data.photo || data.imageUrl || data.image || data.url || ''
  );

  return {
    id,
    name: resolveCleanString(data.name || data.fullName),
    role: resolveCleanString(data.role || data.position || data.title),
    category: resolveCleanString(data.category || data.department || data.group, 'Administration'),
    qualification: resolveCleanString(data.qualification || data.education),
    bio: resolveCleanString(data.bio || data.description || data.message),
    photo,
    published: data.published !== false,
    createdAt: data.createdAt || 0,
  };
}

export default function ManageStaff() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState(EMPTY_STAFF);
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  useEffect(() => {
    const staffRef = ref(db, 'staff');
    const unsubscribe = onValue(
      staffRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setStaffList([]);
          setLoading(false);
          return;
        }

        const val = snapshot.val();
        const parsed = Array.isArray(val)
          ? val
              .map((item, idx) => (item ? normalizeStaffRecord(String(idx), item) : null))
              .filter(Boolean)
          : Object.entries(val).map(([id, item]) => normalizeStaffRecord(id, item));

        parsed.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setStaffList(parsed);
        setLoading(false);
      },
      (err) => {
        console.error('ManageStaff RTDB read error:', err);
        setStatusBanner({
          type: 'error',
          text: 'Could not load staff records from database.',
        });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (person) =>
        person.name.toLowerCase().includes(q) ||
        person.role.toLowerCase().includes(q) ||
        person.category.toLowerCase().includes(q) ||
        person.qualification.toLowerCase().includes(q) ||
        person.bio.toLowerCase().includes(q)
    );
  }, [staffList, searchQuery]);

  const publishedCount = useMemo(
    () => staffList.filter((person) => person.published !== false).length,
    [staffList]
  );

  const showNotice = (type, text) => {
    setStatusBanner({ type, text });
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData(EMPTY_STAFF);
    setIsFormOpen(true);
    setStatusBanner({ type: '', text: '' });
  };

  const openEditForm = (person) => {
    setEditingId(person.id);
    setFormData({
      name: person.name || '',
      role: person.role || '',
      category: person.category || 'Administration',
      qualification: person.qualification || '',
      bio: person.bio || '',
      photo: person.photo || '',
      published: person.published !== false,
    });
    setIsFormOpen(true);
    setStatusBanner({ type: '', text: '' });
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormData(EMPTY_STAFF);
  };

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotice('error', 'Please select a valid image file.');
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      showNotice('error', 'Photo must be under 1.5 MB or provided as a URL.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, photo: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    const cleanRole = formData.role.trim();
    const cleanCategory = formData.category.trim() || 'Administration';
    const cleanQualification = formData.qualification.trim();
    const cleanBio = formData.bio.trim();
    const cleanPhoto = formData.photo.trim();

    if (!cleanName) {
      showNotice('error', 'Staff member name is required.');
      return;
    }

    if (!cleanRole) {
      showNotice('error', 'Staff role or position is required.');
      return;
    }

    setSaving(true);
    setStatusBanner({ type: '', text: '' });

    const recordPayload = {
      name: cleanName,
      role: cleanRole,
      category: cleanCategory,
      qualification: cleanQualification,
      bio: cleanBio,
      photo: cleanPhoto,
      published: Boolean(formData.published),
    };

    try {
      if (editingId) {
        await update(ref(db, `staff/${editingId}`), {
          ...recordPayload,
          updatedAt: Date.now(),
          serverUpdatedAt: serverTimestamp(),
        });
        showNotice('success', `Updated "${cleanName}".`);
      } else {
        const newRef = push(ref(db, 'staff'));
        await set(newRef, {
          ...recordPayload,
          createdAt: Date.now(),
          serverCreatedAt: serverTimestamp(),
        });
        showNotice('success', `Added "${cleanName}" to school staff.`);
      }

      closeForm();
    } catch (err) {
      console.error('Save staff error:', err);
      showNotice('error', 'Failed to save staff record.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (person) => {
    try {
      await update(ref(db, `staff/${person.id}`), {
        published: !person.published,
        updatedAt: Date.now(),
      });
      showNotice(
        'success',
        `"${person.name || 'Staff member'}" is now ${
          !person.published ? 'published' : 'hidden'
        }.`
      );
    } catch (err) {
      console.error('Toggle staff publish error:', err);
      showNotice('error', 'Could not update publish status.');
    }
  };

  const handleDeleteStaff = async (person) => {
    const confirmed = window.confirm(
      `Remove "${person.name || 'this staff member'}" from /staff?`
    );
    if (!confirmed) return;

    try {
      await remove(ref(db, `staff/${person.id}`));
      if (editingId === person.id) {
        closeForm();
      }
      showNotice('success', `Removed "${person.name || 'staff member'}".`);
    } catch (err) {
      console.error('Delete staff error:', err);
      showNotice('error', 'Failed to delete staff member.');
    }
  };

  return (
    <div className="manage-staff-page">
      <div className="ms-top-bar">
        <div>
          <h2>Manage Staff</h2>
          <p className="ms-subtitle">
            Manage school leadership, administration, and support staff shown in the first section of the Staff &amp; Teachers page.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={openCreateForm}>
          <Plus size={16} /> Add Staff Member
        </button>
      </div>

      <div className="ms-stats-row">
        <div className="card ms-stat-card">
          <span className="ms-stat-label">Total Staff</span>
          <strong className="ms-stat-value">{staffList.length}</strong>
        </div>
        <div className="card ms-stat-card">
          <span className="ms-stat-label">Published</span>
          <strong className="ms-stat-value success">{publishedCount}</strong>
        </div>
        <div className="card ms-stat-card">
          <span className="ms-stat-label">Hidden</span>
          <strong className="ms-stat-value muted">{staffList.length - publishedCount}</strong>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`ms-banner ${statusBanner.type}`}>
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="ms-banner-close"
            aria-label="Dismiss notice"
            onClick={() => setStatusBanner({ type: '', text: '' })}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {isFormOpen && (
        <div className="card ms-form-card">
          <div className="ms-form-header">
            <h3>{editingId ? 'Edit Staff Member' : 'Add Staff Member'}</h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={closeForm}>
              <X size={15} /> Cancel
            </button>
          </div>

          <form onSubmit={handleSaveStaff}>
            <div className="grid-2 ms-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="staff-name">
                  Full Name *
                </label>
                <input
                  id="staff-name"
                  name="name"
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={handleFieldChange}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="staff-role">
                  Role / Position *
                </label>
                <input
                  id="staff-role"
                  name="role"
                  type="text"
                  className="form-control"
                  value={formData.role}
                  onChange={handleFieldChange}
                  placeholder="e.g. School Principal, Bursar, Secretary"
                  required
                />
              </div>
            </div>

            <div className="grid-2 ms-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="staff-category">
                  Department / Group
                </label>
                <input
                  id="staff-category"
                  name="category"
                  type="text"
                  className="form-control"
                  value={formData.category}
                  onChange={handleFieldChange}
                  placeholder="e.g. Administration, Operations, Support"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="staff-qualification">
                  Qualification / Background
                </label>
                <input
                  id="staff-qualification"
                  name="qualification"
                  type="text"
                  className="form-control"
                  value={formData.qualification}
                  onChange={handleFieldChange}
                  placeholder="e.g. Bachelor in Education Administration"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="staff-bio">
                Bio / Responsibilities
              </label>
              <textarea
                id="staff-bio"
                name="bio"
                rows="3"
                className="form-control"
                value={formData.bio}
                onChange={handleFieldChange}
                placeholder="Brief summary of responsibilities and experience..."
              />
            </div>

            <div className="grid-2 ms-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="staff-photo">
                  Photo URL
                </label>
                <input
                  id="staff-photo"
                  name="photo"
                  type="text"
                  className="form-control"
                  value={formData.photo}
                  onChange={handleFieldChange}
                  placeholder="https://..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="staff-photo-upload">
                  Or Upload Photo
                </label>
                <label htmlFor="staff-photo-upload" className="btn btn-outline btn-sm ms-upload-btn">
                  <Upload size={15} /> Choose Photo File
                </label>
                <input
                  id="staff-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="ms-hidden-input"
                />
              </div>
            </div>

            {formData.photo && (
              <div className="ms-preview-box">
                <img
                  src={formData.photo}
                  alt={formData.name || 'Staff preview'}
                  className="ms-preview-img"
                />
              </div>
            )}

            <div className="ms-form-footer">
              <label className="ms-checkbox-label">
                <input
                  type="checkbox"
                  name="published"
                  checked={Boolean(formData.published)}
                  onChange={handleFieldChange}
                />
                <span>Publish in first section of Staff &amp; Teachers page</span>
              </label>

              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Save size={15} />
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Staff Member'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="ms-toolbar">
        <div className="ms-search-wrap">
          <Search size={16} className="ms-search-icon" />
          <input
            type="search"
            className="form-control ms-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by name, role, or department..."
          />
        </div>
      </div>

      {loading ? (
        <div className="card ms-empty-card">
          <p>Loading staff directory...</p>
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="card ms-empty-card">
          <Briefcase size={24} className="ms-empty-icon" />
          <p>No staff members found in `/staff`.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateForm}>
            <Plus size={15} /> Add First Staff Member
          </button>
        </div>
      ) : (
        <div className="grid-4 ms-list-grid">
          {filteredStaff.map((person) => (
            <article
              key={person.id}
              className={`card ms-item-card ${person.published === false ? 'unpublished' : ''}`}
            >
              {person.photo && (
                <div className="ms-item-img-wrap">
                  <img
                    src={person.photo}
                    alt={person.name || 'Staff member'}
                    className="ms-item-img"
                    loading="lazy"
                  />
                </div>
              )}

              <div className="ms-item-body">
                <div className="ms-item-badges">
                  {person.category && (
                    <span className="badge badge-primary">{person.category}</span>
                  )}
                  <span
                    className={`badge ${
                      person.published !== false ? 'badge-success' : 'badge-accent'
                    }`}
                  >
                    {person.published !== false ? 'Published' : 'Hidden'}
                  </span>
                </div>

                <h3>{person.name || 'Unnamed Staff Member'}</h3>
                {person.role && <p className="ms-role-text">{person.role}</p>}
                {person.qualification && (
                  <p className="ms-qual-text">{person.qualification}</p>
                )}
                {person.bio && <p className="ms-bio-text">{person.bio}</p>}
              </div>

              <div className="ms-item-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleTogglePublish(person)}
                  title={person.published !== false ? 'Hide member' : 'Publish member'}
                >
                  {person.published !== false ? <EyeOff size={14} /> : <Eye size={14} />}
                  {person.published !== false ? 'Hide' : 'Publish'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => openEditForm(person)}
                >
                  <Pencil size={14} /> Edit
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm ms-delete-btn"
                  onClick={() => handleDeleteStaff(person)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}