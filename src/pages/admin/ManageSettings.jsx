import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useSchoolData } from '../../context/SchoolContext';
import { useToast } from '../../context/ToastContext';
import { setNodeData } from '../../services/firebaseService';

export default function ManageSettings() {
  const { websiteSettings } = useSchoolData();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    academicYear: '2026–2027',
    admissionsOpen: true,
    showAnnouncements: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (websiteSettings) {
      setForm({
        academicYear: websiteSettings.academicYear || '2026–2027',
        admissionsOpen: websiteSettings.admissionsOpen !== false,
        showAnnouncements: websiteSettings.showAnnouncements !== false,
      });
    }
  }, [websiteSettings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setNodeData('websiteSettings', {
        ...form,
        academicYear: (form.academicYear || '').trim(),
      });
      showToast('Website settings updated live.', 'success');
    } catch (err) {
      console.error('Save settings error:', err);
      showToast(err?.message || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ padding: '2rem', maxWidth: '680px' }}>
      <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', marginBottom: '0.35rem' }}>
        Manage Website Settings
      </h1>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
        Control global school year labels and visibility switches.
      </p>

      <form onSubmit={handleSave} noValidate>
        <div className="form-group">
          <label className="form-label">Active Academic Year</label>
          <input
            className="form-control"
            value={form.academicYear}
            onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
          />
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.admissionsOpen}
              onChange={(e) => setForm((p) => ({ ...p, admissionsOpen: e.target.checked }))}
            />
            <span>Show Admissions Open Status</span>
          </label>
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.showAnnouncements}
              onChange={(e) => setForm((p) => ({ ...p, showAnnouncements: e.target.checked }))}
            />
            <span>Display Announcements on Home & News Pages</span>
          </label>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={17} />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}