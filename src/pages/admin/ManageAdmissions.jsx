import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useSchoolData } from '../../context/SchoolContext';
import { useToast } from '../../context/ToastContext';
import { setNodeData } from '../../services/firebaseService';

export default function ManageAdmissions() {
  const { admissions } = useSchoolData();
  const { showToast } = useToast();
  const [academicYear, setAcademicYear] = useState('2026–2027');
  const [openStatus, setOpenStatus] = useState(true);
  const [requirementsText, setRequirementsText] = useState('');
  const [documentsText, setDocumentsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (admissions) {
      setAcademicYear(admissions.academicYear || '2026–2027');
      setOpenStatus(admissions.openStatus !== false);
      setRequirementsText(Array.isArray(admissions.requirements) ? admissions.requirements.join('\n') : '');
      setDocumentsText(Array.isArray(admissions.documents) ? admissions.documents.join('\n') : '');
    }
  }, [admissions]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setNodeData('admissions', {
        ...(admissions || {}),
        academicYear: academicYear.trim(),
        openStatus,
        requirements: requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        documents: documentsText.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      showToast('Admissions information updated live.', 'success');
    } catch (err) {
      console.error('Save admissions error:', err);
      showToast(err?.message || 'Failed to update admissions details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ padding: '2rem', maxWidth: '820px' }}>
      <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', marginBottom: '0.35rem' }}>
        Manage Admissions Information
      </h1>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
        Edit one requirement or document per line.
      </p>

      <form onSubmit={handleSave} noValidate>
        <div className="grid-2" style={{ gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Academic Year</label>
            <input className="form-control" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
          </div>
          <div className="form-group" style={{ justifyContent: 'flex-end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer', paddingTop: '1.5rem' }}>
              <input type="checkbox" checked={openStatus} onChange={(e) => setOpenStatus(e.target.checked)} />
              <span>Admissions Currently Open</span>
            </label>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Admission Requirements (one per line)</label>
          <textarea rows="4" className="form-control" value={requirementsText} onChange={(e) => setRequirementsText(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Required Documents (one per line)</label>
          <textarea rows="4" className="form-control" value={documentsText} onChange={(e) => setDocumentsText(e.target.value)} />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={17} />
          {saving ? 'Saving...' : 'Save Admissions Info'}
        </button>
      </form>
    </div>
  );
}