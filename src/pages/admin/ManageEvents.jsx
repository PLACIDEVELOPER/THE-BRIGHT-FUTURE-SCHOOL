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
import { DEFAULT_EVENTS } from '../../utils/defaultSchoolData';

const EMPTY_EVENT = {
  title: '',
  date: '',
  time: '8:30 AM – 1:00 PM',
  location: 'BFS Main Campus, Musanze',
  description: '',
  published: true,
};

function normalizeEventItem(id, raw, idx = 0) {
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    ...data,
    id: id || `default-event-${idx}`,
    title: data.title || 'Untitled Event',
    date: data.date || '',
    time: data.time || '8:30 AM – 1:00 PM',
    location: data.location || 'BFS Main Campus, Musanze',
    description: data.description || data.summary || '',
    published: data.published !== false,
    isDefaultSeed: Boolean(data.isDefaultSeed),
  };
}

export default function ManageEvents() {
  const { showToast } = useToast();
  const [dbEvents, setDbEvents] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [editingId, setEditingId] = useState(null);
  const [editingFromDefault, setEditingFromDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const eventsRef = ref(db, 'events');
    const unsubscribe = onValue(
      eventsRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setDbEvents([]);
        } else {
          const val = snapshot.val();
          const parsed = Array.isArray(val)
            ? val.map((item, idx) => (item ? normalizeEventItem(String(idx), item, idx) : null)).filter(Boolean)
            : Object.entries(val).map(([id, item], idx) => normalizeEventItem(id, item, idx));
          setDbEvents(parsed.reverse());
        }
        setLoadingList(false);
      },
      (err) => {
        console.error('Error reading /events:', err);
        showToast(err?.message || 'Failed to load events.', 'error');
        setLoadingList(false);
      }
    );

    return () => unsubscribe();
  }, [showToast]);

  const fallbackEvents = (DEFAULT_EVENTS || []).map((item, idx) =>
    normalizeEventItem(item.id || `default-event-${idx}`, { ...item, isDefaultSeed: true }, idx)
  );
  const displayedEvents = dbEvents.length > 0 ? dbEvents : fallbackEvents;

  const handleEdit = (evt) => {
    const isStarter = Boolean(evt.isDefaultSeed) || String(evt.id).startsWith('default-event-');
    setEditingId(isStarter ? null : evt.id);
    setEditingFromDefault(isStarter);
    setForm({
      title: evt.title || '',
      date: evt.date || '',
      time: evt.time || '8:30 AM – 1:00 PM',
      location: evt.location || 'BFS Main Campus, Musanze',
      description: evt.description || evt.summary || '',
      published: evt.published !== false,
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditingFromDefault(false);
    setForm(EMPTY_EVENT);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter an event title.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      title: form.title.trim(),
      date: (form.date || '').trim(),
      time: (form.time || '').trim(),
      location: (form.location || '').trim(),
      description: (form.description || '').trim(),
      published: form.published !== false,
      isDefaultSeed: false,
    };

    try {
      if (editingId) {
        await updateListItem('events', editingId, payload);
        showToast('Event updated successfully.', 'success');
      } else {
        await createListItem('events', payload);
        showToast('Event added successfully.', 'success');
      }
      handleCancel();
    } catch (err) {
      console.error('Event save error:', err);
      showToast(err?.message || 'Failed to save event.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (evt) => {
    if (evt.isDefaultSeed || String(evt.id).startsWith('default-event-')) {
      showToast('Starter defaults only display while /events is empty.', 'error');
      return;
    }
    try {
      await deleteListItem('events', evt.id);
      if (editingId === evt.id) handleCancel();
      showToast('Event deleted.', 'success');
    } catch (err) {
      console.error('Event delete error:', err);
      showToast(err?.message || 'Failed to delete event.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)' }}>
          Manage Upcoming Events ({dbEvents.length} in DB)
        </h1>
        {dbEvents.length === 0 && !loadingList && (
          <span className="badge badge-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Sparkles size={14} /> Starter defaults
          </span>
        )}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>
            {editingId
              ? 'Edit Event'
              : editingFromDefault
              ? 'Save Starter Event to Database'
              : 'Add School Event'}
          </h3>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Event Title *</label>
              <input
                className="form-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  className="form-control"
                  placeholder="e.g. Feb 19, 2027"
                  value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Time</label>
                <input
                  className="form-control"
                  value={form.time}
                  onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                className="form-control"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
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
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Save Changes'
                  : editingFromDefault
                  ? 'Save to Database'
                  : 'Add Event'}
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
              Loading events from Firebase...
            </div>
          ) : (
            displayedEvents.map((evt) => (
              <div key={evt.id} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div>
                    <h4 style={{ color: 'var(--color-primary)', fontSize: '1.03rem' }}>{evt.title}</h4>
                    <p style={{ fontSize: '0.83rem', color: 'var(--color-text-muted)' }}>
                      {evt.date} • {evt.location}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(evt)}>
                      <Pencil size={14} />
                    </button>
                    {!evt.isDefaultSeed && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(evt)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: '0.45rem' }}>
                  {evt.description}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}