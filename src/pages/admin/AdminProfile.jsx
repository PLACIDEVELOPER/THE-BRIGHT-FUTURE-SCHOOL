import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminProfile() {
  const { currentUser, adminProfile, logoutAdmin } = useAuth();

  return (
    <div className="card" style={{ padding: '2rem', maxWidth: '640px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
        <ShieldCheck size={24} color="var(--color-primary)" />
        <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)' }}>
          Admin Profile & Session
        </h1>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', margin: '1.25rem 0 1.75rem', fontSize: '0.94rem' }}>
        <div>
          <strong>Name:</strong> {adminProfile?.name || 'School Administrator'}
        </div>
        <div>
          <strong>Email:</strong> {currentUser?.email}
        </div>
        <div>
          <strong>Role:</strong> <span className="badge badge-primary">{adminProfile?.role || 'admin'}</span>
        </div>
        <div>
          <strong>User UID:</strong> <code style={{ fontSize: '0.82rem' }}>{currentUser?.uid}</code>
        </div>
      </div>

      <button type="button" onClick={logoutAdmin} className="btn btn-danger">
        <LogOut size={16} />
        Sign Out of Admin Session
      </button>
    </div>
  );
}