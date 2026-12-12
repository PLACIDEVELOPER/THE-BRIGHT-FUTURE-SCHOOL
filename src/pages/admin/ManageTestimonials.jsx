import { useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useSchoolData } from '../../context/SchoolContext';
import { useToast } from '../../context/ToastContext';
import {
  createListItem,
  updateListItem,
  deleteListItem,
} from '../../services/firebaseService';

const EMPTY_TESTIMONIAL = {
  parentName: '',
  studentGrade: 'Primary Parent',
  quote: '',
  published: true,
};

export default function ManageTestimonials() {
  const { allTestimonials } = useSchoolData();
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY_TESTIMONIAL);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      parentName: item.parentName || '',
      studentGrade: item.studentGrade || 'Primary Parent',
      quote: item.quote || '',
      published: item.published !== false,
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(EMPTY_TESTIMONIAL);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.parentName.trim() || !form.quote.trim()) {
      showToast('Please enter both parent name and quote.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        parentName: form.parentName.trim(),
        studentGrade: form.studentGrade.trim(),
        quote: form.quote.trim(),
      };

      if (editingId) {
        await updateListItem('testimonials', editingId, payload);
        showToast('Testimonial updated.', 'success');
      } else {
        await createListItem('testimonials', payload);
        showToast('Testimonial added.', 'success');
      }
      handleCancel();
    } catch (err) {
      console.error('Testimonial save error:', err);
      showToast(err?.message || 'Failed to save testimonial.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteListItem('testimonials', id);
      if (editingId === id) handleCancel();
      showToast('Testimonial deleted.', 'success');
    } catch (err) {
      console.error('Testimonial delete error:', err);
      showToast(err?.message || 'Failed to delete testimonial.', 'error');
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', marginBottom: '1.5rem' }}>
        Manage Parent Testimonials
      </h1>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>
            {editingId ? 'Edit Testimonial' : 'Add Testimonial'}
          </h3>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Parent / Guardian Name *</label>
              <input
                className="form-control"
                value={form.parentName}
                onChange={(e) => setForm((p) => ({ ...p, parentName: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Class / Level</label>
              <input
                className="form-control"
                value={form.studentGrade}
                onChange={(e) => setForm((p) => ({ ...p, studentGrade: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Testimonial Quote *</label>
              <textarea
                rows="3"
                className="form-control"
                value={form.quote}
                onChange={(e) => setForm((p) => ({ ...p, quote: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Testimonial'}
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
          {allTestimonials.map((item) => (
            <div key={item.id} className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <strong style={{ color: 'var(--color-primary)' }}>{item.parentName}</strong>
                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {item.studentGrade}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(item)}>
                    <Pencil size={14} />
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(item.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem', fontStyle: 'italic' }}>
                &ldquo;{item.quote}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}