import { Menu, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminNavbar({ onToggleSidebar }) {
  const { currentUser, adminProfile, logoutAdmin } = useAuth();

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <header
      style={{
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
        padding: '0.85rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        position: 'sticky',
        top: 0,
        zIndex: 90,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle admin menu"
          className="btn btn-outline btn-sm"
          style={{ padding: '0.4rem 0.55rem' }}
        >
          <Menu size={19} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Shield size={18} color="var(--color-primary)" />
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.98rem' }}>
            BFS Admin Control Panel
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ textAlign: 'right', fontSize: '0.83rem' }}>
          <strong style={{ display: 'block', color: 'var(--color-text-main)' }}>
            {adminProfile?.name || 'Administrator'}
          </strong>
          <span style={{ color: 'var(--color-text-muted)' }}>
            {currentUser?.email}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-danger btn-sm"
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}