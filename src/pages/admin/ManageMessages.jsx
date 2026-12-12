import { Check, Trash2 } from 'lucide-react';
import { useSchoolData } from '../../context/SchoolContext';
import { updateListItem, deleteListItem } from '../../services/firebaseService';

export default function ManageMessages() {
  const { contactMessages } = useSchoolData();

  const markRead = async (msg) => {
    await updateListItem('contactMessages', msg.id, { read: true });
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', marginBottom: '1.5rem' }}>
        Contact Messages & Admission Inquiries ({contactMessages.length})
      </h1>

      {contactMessages.length === 0 ? (
        <div className="card" style={{ padding: '2rem', color: 'var(--color-text-secondary)' }}>
          No messages or admission inquiries received yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {contactMessages.map((msg) => (
            <div
              key={msg.id}
              className="card"
              style={{
                padding: '1.35rem',
                borderLeft: `4px solid ${msg.read ? 'var(--color-border-strong)' : 'var(--color-accent)'}`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                    <span className="badge badge-primary">
                      {msg.type === 'admission_inquiry' ? 'Admission Inquiry' : 'Contact Message'}
                    </span>
                    <span className={`badge ${msg.read ? 'badge-success' : 'badge-accent'}`}>
                      {msg.read ? 'Read' : 'Unread'}
                    </span>
                    <strong style={{ fontSize: '1rem', color: 'var(--color-primary)' }}>{msg.name}</strong>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                    Phone: {msg.phone || 'N/A'} • Email: {msg.email || 'N/A'}
                    {msg.childName ? ` • Child: ${msg.childName} (${msg.levelApplying})` : ''}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {!msg.read && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => markRead(msg)}>
                      <Check size={14} /> Mark Read
                    </button>
                  )}
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteListItem('contactMessages', msg.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>

              {msg.subject && (
                <p style={{ fontWeight: 600, fontSize: '0.92rem', marginTop: '0.6rem' }}>
                  Subject: {msg.subject}
                </p>
              )}
              {msg.message && (
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
                  {msg.message}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}