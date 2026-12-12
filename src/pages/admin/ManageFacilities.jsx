import { useState, useEffect, useMemo } from 'react';
import { ref, onValue, push, set, update, remove, serverTimestamp } from 'firebase/database';
import {
  Building2,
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
import './ManageFacilities.css';

const EMPTY_FORM = {
  name: '',
  category: '',
  description: '',
  image: '',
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

function normalizeFacilityRecord(id, raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const image = resolveCleanString(
    data.image || data.imageUrl || data.coverImage || data.url || ''
  );

  return {
    id,
    name: resolveCleanString(data.name || data.title),
    category: resolveCleanString(data.category),
    description: resolveCleanString(data.description || data.summary),
    image,
    published: data.published !== false,
    createdAt: data.createdAt || 0,
  };
}

export default function ManageFacilities() {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  useEffect(() => {
    const facilitiesRef = ref(db, 'facilities');
    const unsubscribe = onValue(
      facilitiesRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setFacilities([]);
          setLoading(false);
          return;
        }

        const val = snapshot.val();
        const list = Array.isArray(val)
          ? val
              .map((item, idx) => (item ? normalizeFacilityRecord(String(idx), item) : null))
              .filter(Boolean)
          : Object.entries(val).map(([id, item]) => normalizeFacilityRecord(id, item));

        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setFacilities(list);
        setLoading(false);
      },
      (err) => {
        console.error('ManageFacilities RTDB read error:', err);
        setStatusBanner({
          type: 'error',
          text: 'Could not load facilities from database.',
        });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(facilities.map((item) => item.category).filter(Boolean))
    );
    return ['All', ...unique];
  }, [facilities]);

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return facilities.filter((item) => {
      const matchesCategory =
        categoryFilter === 'All' ||
        item.category.toLowerCase() === categoryFilter.toLowerCase();
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [facilities, searchQuery, categoryFilter]);

  const showNotice = (type, text) => {
    setStatusBanner({ type, text });
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setIsFormOpen(true);
    setStatusBanner({ type: '', text: '' });
  };

  const openEditForm = (facility) => {
    setEditingId(facility.id);
    setFormData({
      name: facility.name || '',
      category: facility.category || '',
      description: facility.description || '',
      image: facility.image || '',
      published: facility.published !== false,
    });
    setIsFormOpen(true);
    setStatusBanner({ type: '', text: '' });
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
  };

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotice('error', 'Please select a valid image file.');
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      showNotice('error', 'Image file must be smaller than 1.5 MB or use an image URL.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveFacility = async (e) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    const cleanCategory = formData.category.trim();
    const cleanDescription = formData.description.trim();
    const cleanImage = formData.image.trim();

    if (!cleanName) {
      showNotice('error', 'Facility name is required.');
      return;
    }

    setSaving(true);
    setStatusBanner({ type: '', text: '' });

    try {
      if (editingId) {
        const targetRef = ref(db, `facilities/${editingId}`);
        await update(targetRef, {
          name: cleanName,
          category: cleanCategory,
          description: cleanDescription,
          image: cleanImage,
          published: Boolean(formData.published),
          updatedAt: Date.now(),
          serverUpdatedAt: serverTimestamp(),
        });
        showNotice('success', `Updated "${cleanName}".`);
      } else {
        const newRef = push(ref(db, 'facilities'));
        await set(newRef, {
          name: cleanName,
          category: cleanCategory,
          description: cleanDescription,
          image: cleanImage,
          published: Boolean(formData.published),
          createdAt: Date.now(),
          serverCreatedAt: serverTimestamp(),
        });
        showNotice('success', `Added "${cleanName}" to facilities.`);
      }

      closeForm();
    } catch (err) {
      console.error('Save facility error:', err);
      showNotice('error', 'Failed to save facility to database.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (facility) => {
    try {
      await update(ref(db, `facilities/${facility.id}`), {
        published: !facility.published,
        updatedAt: Date.now(),
      });
      showNotice(
        'success',
        `"${facility.name || 'Facility'}" is now ${
          !facility.published ? 'published' : 'hidden'
        }.`
      );
    } catch (err) {
      console.error('Toggle publish error:', err);
      showNotice('error', 'Could not update publish status.');
    }
  };

  const handleDeleteFacility = async (facility) => {
    const confirmed = window.confirm(
      `Delete "${facility.name || 'this facility'}"? This removes it from the database.`
    );
    if (!confirmed) return;

    try {
      await remove(ref(db, `facilities/${facility.id}`));
      if (editingId === facility.id) {
        closeForm();
      }
      showNotice('success', `Deleted "${facility.name || 'facility'}".`);
    } catch (err) {
      console.error('Delete facility error:', err);
      showNotice('error', 'Failed to delete facility.');
    }
  };

  const publishedCount = useMemo(
    () => facilities.filter((f) => f.published !== false).length,
    [facilities]
  );

  return (
    <div className="manage-facilities-page">
      <div className="mf-top-bar">
        <div>
          <h2>Manage Facilities</h2>
          <p className="mf-subtitle">
            Add, edit, or publish school classrooms, learning spaces, and campus facilities.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={openCreateForm}>
          <Plus size={16} /> Add Facility
        </button>
      </div>

      {/* Summary Strip */}
      <div className="mf-stats-row">
        <div className="card mf-stat-card">
          <span className="mf-stat-label">Total Facilities</span>
          <strong className="mf-stat-value">{facilities.length}</strong>
        </div>
        <div className="card mf-stat-card">
          <span className="mf-stat-label">Published</span>
          <strong className="mf-stat-value success">{publishedCount}</strong>
        </div>
        <div className="card mf-stat-card">
          <span className="mf-stat-label">Hidden</span>
          <strong className="mf-stat-value muted">{facilities.length - publishedCount}</strong>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`mf-banner ${statusBanner.type}`}>
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="mf-banner-close"
            aria-label="Dismiss notice"
            onClick={() => setStatusBanner({ type: '', text: '' })}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Create / Edit Form Panel */}
      {isFormOpen && (
        <div className="card mf-form-card">
          <div className="mf-form-header">
            <h3>{editingId ? 'Edit Facility' : 'Add New Facility'}</h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={closeForm}>
              <X size={15} /> Cancel
            </button>
          </div>

          <form onSubmit={handleSaveFacility}>
            <div className="grid-2 mf-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="facility-name">
                  Facility Name *
                </label>
                <input
                  id="facility-name"
                  name="name"
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={handleFieldChange}
                  placeholder="Enter facility name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="facility-category">
                  Category
                </label>
                <input
                  id="facility-category"
                  name="category"
                  type="text"
                  className="form-control"
                  value={formData.category}
                  onChange={handleFieldChange}
                  placeholder="e.g. Classrooms, Library, Play Area"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="facility-description">
                Description
              </label>
              <textarea
                id="facility-description"
                name="description"
                rows="3"
                className="form-control"
                value={formData.description}
                onChange={handleFieldChange}
                placeholder="Describe how students use this space..."
              />
            </div>

            <div className="grid-2 mf-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="facility-image">
                  Photo URL
                </label>
                <input
                  id="facility-image"
                  name="image"
                  type="text"
                  className="form-control"
                  value={formData.image}
                  onChange={handleFieldChange}
                  placeholder="https://..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="facility-upload">
                  Or Upload Image
                </label>
                <label htmlFor="facility-upload" className="btn btn-outline btn-sm mf-upload-btn">
                  <Upload size={15} /> Choose Image File
                </label>
                <input
                  id="facility-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="mf-hidden-input"
                />
              </div>
            </div>

            {formData.image && (
              <div className="mf-preview-box">
                <img
                  src={formData.image}
                  alt={formData.name || 'Facility preview'}
                  className="mf-preview-img"
                />
              </div>
            )}

            <div className="mf-form-footer">
              <label className="mf-checkbox-label">
                <input
                  type="checkbox"
                  name="published"
                  checked={Boolean(formData.published)}
                  onChange={handleFieldChange}
                />
                <span>Publish on public Facilities page</span>
              </label>

              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Save size={15} />
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Facility'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="mf-toolbar">
        <div className="mf-search-wrap">
          <Search size={16} className="mf-search-icon" />
          <input
            type="search"
            className="form-control mf-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search facilities by name or category..."
          />
        </div>

        {categories.length > 1 && (
          <div className="mf-filter-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`mf-pill-btn ${categoryFilter === cat ? 'active' : ''}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Facilities List */}
      {loading ? (
        <div className="card mf-empty-card">
          <p>Loading facilities...</p>
        </div>
      ) : filteredFacilities.length === 0 ? (
        <div className="card mf-empty-card">
          <Building2 size={24} className="mf-empty-icon" />
          <p>No matching facilities found in the database.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateForm}>
            <Plus size={15} /> Add First Facility
          </button>
        </div>
      ) : (
        <div className="grid-3 mf-list-grid">
          {filteredFacilities.map((facility) => (
            <article
              key={facility.id}
              className={`card mf-item-card ${facility.published === false ? 'unpublished' : ''}`}
            >
              {facility.image && (
                <div className="mf-item-img-wrap">
                  <img
                    src={facility.image}
                    alt={facility.name || 'Facility'}
                    className="mf-item-img"
                    loading="lazy"
                  />
                </div>
              )}

              <div className="mf-item-body">
                <div className="mf-item-badges">
                  {facility.category && (
                    <span className="badge badge-primary">{facility.category}</span>
                  )}
                  <span
                    className={`badge ${
                      facility.published !== false ? 'badge-success' : 'badge-accent'
                    }`}
                  >
                    {facility.published !== false ? 'Published' : 'Hidden'}
                  </span>
                </div>

                <h3>{facility.name || 'Untitled Facility'}</h3>
                {facility.description && <p>{facility.description}</p>}
              </div>

              <div className="mf-item-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleTogglePublish(facility)}
                  title={facility.published !== false ? 'Hide facility' : 'Publish facility'}
                >
                  {facility.published !== false ? <EyeOff size={14} /> : <Eye size={14} />}
                  {facility.published !== false ? 'Hide' : 'Publish'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => openEditForm(facility)}
                >
                  <Pencil size={14} /> Edit
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm mf-delete-btn"
                  onClick={() => handleDeleteFacility(facility)}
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