import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Sparkles } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase/config';
import { useToast } from '../../context/ToastContext';
import {
  createListItem,
  updateListItem,
  deleteListItem,
} from '../../services/firebaseService';
import ImageUploadField from '../../components/admin/ImageUploadField';

export const DEFAULT_TEACHERS = [
  {
    id: 'default-teacher-1',
    name: 'Uwimana Jean Claude',
    role: 'Headteacher & Primary Coordinator',
    qualification: 'B.Ed in Educational Leadership',
    bio: 'Leads academic quality, student mentorship, and parent partnerships in Musanze District.',
    photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=700&q=80',
    published: true,
    isDefaultSeed: true,
  },
  {
    id: 'default-teacher-2',
    name: 'Mukamana Grace',
    role: 'Nursery Section Lead Teacher',
    qualification: 'Diploma in Early Childhood Education',
    bio: 'Creates a warm, play-based learning environment for young learners building foundational language and motor skills.',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=700&q=80',
    published: true,
    isDefaultSeed: true,
  },
  {
    id: 'default-teacher-3',
    name: 'Habimana Patrick',
    role: 'Upper Primary Mathematics & Science Teacher',
    qualification: 'B.Sc with Education (Mathematics & Science)',
    bio: 'Helps primary students build confidence in problem-solving, numeracy, and everyday scientific inquiry.',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80',
    published: true,
    isDefaultSeed: true,
  },
];

const EMPTY_TEACHER = {
  name: '',
  role: '',
  qualification: '',
  bio: '',
  photo: '',
  published: true,
};

function normalizeTeacher(id, raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    id,
    name: data.name || data.fullName || 'Teacher',
    role: data.role || data.position || data.title || 'Teaching Staff',
    qualification: data.qualification || data.education || '',
    bio: data.bio || data.description || '',
    photo: data.photo || data.imageUrl || data.image || '',
    published: data.published !== false,
    isDefaultSeed: Boolean(data.isDefaultSeed),
  };
}

export default function ManageTeachers() {
  const { showToast } = useToast();
  const [dbTeachers, setDbTeachers] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [form, setForm] = useState(EMPTY_TEACHER);
  const [editingId, setEditingId] = useState(null);
  const [editingFromDefault, setEditingFromDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const teachersRef = ref(db, 'teachers');
    const unsubscribe = onValue(
      teachersRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setDbTeachers([]);
          setLoadingList(false);
          return;
        }

        const val = snapshot.val();
        const items = Array.isArray(val)
          ? val
              .map((item, index) => (item ? normalizeTeacher(String(index), item) : null))
              .filter(Boolean)
          : Object.entries(val).map(([id, item]) => normalizeTeacher(id, item));

        setDbTeachers(items);
        setLoadingList(false);
      },
      (error) => {
        console.error('Error reading /teachers from Firebase:', error);
        showToast(error?.message || 'Failed to load teachers from database.', 'error');
        setLoadingList(false);
      }
    );

    return () => unsubscribe();
  }, [showToast]);

  const displayedTeachers =
    dbTeachers.length > 0 ? dbTeachers : DEFAULT_TEACHERS;

  const handleEdit = (teacher) => {
    const isStarter =
      Boolean(teacher.isDefaultSeed) || String(teacher.id).startsWith('default-teacher-');
    setEditingId(isStarter ? null : teacher.id);
    setEditingFromDefault(isStarter);
    setForm({
      name: teacher.name || '',
      role: teacher.role || '',
      qualification: teacher.qualification || '',
      bio: teacher.bio || '',
      photo: teacher.photo || '',
      published: teacher.published !== false,
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditingFromDefault(false);
    setForm(EMPTY_TEACHER);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter the teacher’s full name.', 'error');
      return;
    }

    setSaving(true);
    try {
      const cleanPhoto = (form.photo || '').trim();
      const payload = {
        name: form.name.trim(),
        role: (form.role || '').trim(),
        qualification: (form.qualification || '').trim(),
        bio: (form.bio || '').trim(),
        photo: cleanPhoto,
        imageUrl: cleanPhoto,
        published: form.published !== false,
        isDefaultSeed: false,
      };

      if (editingId) {
        await updateListItem('teachers', editingId, payload);
        showToast('Teacher profile updated in database.', 'success');
      } else {
        await createListItem('teachers', payload);
        showToast(
          editingFromDefault
            ? 'Starter teacher profile saved to Firebase database!'
            : 'Teacher profile added to database!',
          'success'
        );
      }
      handleCancel();
    } catch (err) {
      console.error('Teacher save error:', err);
      showToast(err?.message || 'Failed to save teacher profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (teacher) => {
    if (teacher.isDefaultSeed || String(teacher.id).startsWith('default-teacher-')) {
      showToast('Starter defaults only display while /teachers is empty.', 'error');
      return;
    }

    try {
      await deleteListItem('teachers', teacher.id);
      if (editingId === teacher.id) handleCancel();
      showToast('Teacher profile deleted from database.', 'success');
    } catch (err) {
      console.error('Teacher delete error:', err);
      showToast(err?.message || 'Failed to delete teacher profile.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)' }}>
          Manage Teachers&apos; Profiles ({dbTeachers.length} in DB)
        </h1>
        {dbTeachers.length === 0 && !loadingList && (
          <span className="badge badge-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Sparkles size={14} /> Showing starter defaults (click Edit &amp; Save to store in Firebase)
          </span>
        )}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>
            {editingId
              ? 'Edit Teacher Profile'
              : editingFromDefault
              ? 'Save Starter Teacher to Database'
              : 'Add Teacher Profile'}
          </h3>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                className="form-control"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Uwimana Jean Claude"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Position / Role</label>
              <input
                className="form-control"
                placeholder="e.g. Primary 4 Class Teacher"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input
                className="form-control"
                placeholder="e.g. B.Ed in Primary Education"
                value={form.qualification}
                onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Short Biography</label>
              <textarea
                rows="3"
                className="form-control"
                value={form.bio}
                onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>

            <ImageUploadField
              label="Teacher Portrait"
              value={form.photo}
              onChange={(url) => setForm((p) => ({ ...p, photo: url }))}
            />

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.published !== false}
                  onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                />
                <span>Published on Public Teachers Page</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Update Teacher'
                  : editingFromDefault
                  ? 'Save to Database'
                  : 'Add Teacher'}
              </button>
              {(editingId || editingFromDefault) && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleCancel}>
                  <X size={15} /> Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {loadingList ? (
            <div className="card" style={{ padding: '1.5rem', color: 'var(--color-text-secondary)' }}>
              Loading teachers from Firebase...
            </div>
          ) : (
            displayedTeachers.map((t) => (
              <div key={t.id} className="card" style={{ padding: '1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                  {t.photo ? (
                    <img
                      src={t.photo}
                      alt={t.name}
                      style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-primary-light)',
                        color: 'var(--color-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {(t.name || 'T').charAt(0)}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ color: 'var(--color-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.name}
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                      {t.role} {t.published === false ? '• Hidden' : ''}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleEdit(t)}
                    title="Edit teacher"
                  >
                    <Pencil size={14} />
                  </button>
                  {!t.isDefaultSeed && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(t)}
                      title="Delete teacher"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}