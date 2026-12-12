import { useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useSchoolData } from '../../context/SchoolContext';
import { useToast } from '../../context/ToastContext';
import {
  createListItem,
  updateListItem,
  deleteListItem,
} from '../../services/firebaseService';

const EMPTY_PROGRAM = {
  level: 'Primary',
  title: '',
  ageOrGrade: '',
  description: '',
  subjectsText: '',
  published: true,
};

export default function ManageAcademics() {
  const { academics } = useSchoolData();
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY_PROGRAM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleEdit = (prog) => {
    setEditingId(prog.id);
    setForm({
      level: prog.level || 'Primary',
      title: prog.title || '',
      ageOrGrade: prog.ageOrGrade || '',
      description: prog.description || '',
      subjectsText: Array.isArray(prog.subjects) ? prog.subjects.join(', ') : '',
      published: prog.published !== false,
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(EMPTY_PROGRAM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter a program title.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      level: form.level,
      title: form.title.trim(),
      ageOrGrade: (form.ageOrGrade || '').trim(),
      description: (form.description || '').trim(),
      subjects: (form.subjectsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      published: form.published !== false,
    };

    try {
      if (editingId) {
        await updateListItem('academics', editingId, payload);
        showToast('Academic program updated live.', 'success');
      } else {
        await createListItem('academics', payload);
        showToast('Academic program added live.', 'success');
      }
      handleCancel();
    } catch (err) {
      console.error('Save academic program error:', err);
      showToast(err?.message || 'Failed to save academic program.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteListItem('academics', id);
      if (editingId === id) handleCancel();
      showToast('Academic program deleted.', 'success');
    } catch (err) {
      console.error('Delete academic program error:', err);
      showToast(err?.message || 'Failed to delete academic program.', 'error');
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', marginBottom: '1.5rem' }}>
        Manage Academic Programs
      </h1>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>
            {editingId ? 'Edit Academic Program' : 'Add Academic Program'}
          </h3>
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Section Level</label>
                <select
                  className="form-control"
                  value={form.level}
                  onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
                >
                  <option value="Nursery">Nursery</option>
                  <option value="Primary">Primary</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Age or Grade Range</label>
                <input
                  className="form-control"
                  placeholder="e.g. Ages 3–5 or P1–P6"
                  value={form.ageOrGrade}
                  onChange={(e) => setForm((p) => ({ ...p, ageOrGrade: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Program Title *</label>
              <input
                className="form-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                rows="3"
                className="form-control"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Core Subjects (comma-separated)</label>
              <input
                className="form-control"
                placeholder="English, Kinyarwanda, Mathematics, Science"
                value={form.subjectsText}
                onChange={(e) => setForm((p) => ({ ...p, subjectsText: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {saving ? 'Saving...' : editingId ? 'Update Program' : 'Add Program'}
              </button>
              {editingId && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleCancel}>
                  <X size={15} /> Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {(academics || []).map((prog) => (
            <div key={prog.id} className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <span className="badge badge-primary" style={{ marginBottom: '0.35rem' }}>
                    {prog.level} {prog.ageOrGrade ? `• ${prog.ageOrGrade}` : ''}
                  </span>
                  <h4 style={{ color: 'var(--color-primary)' }}>{prog.title}</h4>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(prog)}>
                    <Pencil size={14} />
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(prog.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {prog.description && (
                <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: '0.45rem' }}>
                  {prog.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}