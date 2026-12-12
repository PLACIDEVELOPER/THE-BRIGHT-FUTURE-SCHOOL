import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, X, Sparkles } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase/config';
import { useToast } from '../../context/ToastContext';
import {
  createListItem,
  updateListItem,
  deleteListItem,
} from '../../services/firebaseService';
import { DEFAULT_ANNOUNCEMENTS, DEFAULT_NEWS } from '../../utils/defaultSchoolData';
import ImageUploadField from '../../components/admin/ImageUploadField';

const makeEmptyNews = () => ({
  title: '',
  category: 'Academics',
  date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  summary: '',
  image: '',
  published: true,
});

const makeEmptyAnn = () => ({
  title: '',
  date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  priority: 'Important',
  summary: '',
  published: true,
});

function normalizeNewsItem(id, raw, idx = 0) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const img = data.image || data.imageUrl || data.url || '';
  return {
    ...data,
    id: id || `default-news-${idx}`,
    title: data.title || 'Untitled News Post',
    category: data.category || 'Academics',
    date: data.date || '',
    summary: data.summary || data.description || '',
    image: img,
    imageUrl: data.imageUrl || img,
    published: data.published !== false,
    isDefaultSeed: Boolean(data.isDefaultSeed),
  };
}

function normalizeAnnItem(id, raw, idx = 0) {
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    ...data,
    id: id || `default-ann-${idx}`,
    title: data.title || 'Untitled Announcement',
    date: data.date || '',
    priority: data.priority || 'Important',
    summary: data.summary || data.description || '',
    published: data.published !== false,
    isDefaultSeed: Boolean(data.isDefaultSeed),
  };
}

export default function ManageNews() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('news');
  const [dbNews, setDbNews] = useState([]);
  const [dbAnnouncements, setDbAnnouncements] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [form, setForm] = useState(makeEmptyNews);
  const [editingId, setEditingId] = useState(null);
  const [editingFromDefault, setEditingFromDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let loadedNews = false;
    let loadedAnn = false;

    const finishLoadingIfReady = () => {
      if (loadedNews && loadedAnn) setLoadingList(false);
    };

    const unsubNews = onValue(
      ref(db, 'news'),
      (snapshot) => {
        if (!snapshot.exists()) {
          setDbNews([]);
        } else {
          const val = snapshot.val();
          const parsed = Array.isArray(val)
            ? val.map((item, idx) => (item ? normalizeNewsItem(String(idx), item, idx) : null)).filter(Boolean)
            : Object.entries(val).map(([id, item], idx) => normalizeNewsItem(id, item, idx));
          setDbNews(parsed.reverse());
        }
        loadedNews = true;
        finishLoadingIfReady();
      },
      (err) => {
        console.error('Error reading /news:', err);
        showToast(err?.message || 'Failed to load news posts.', 'error');
        loadedNews = true;
        finishLoadingIfReady();
      }
    );

    const unsubAnn = onValue(
      ref(db, 'announcements'),
      (snapshot) => {
        if (!snapshot.exists()) {
          setDbAnnouncements([]);
        } else {
          const val = snapshot.val();
          const parsed = Array.isArray(val)
            ? val.map((item, idx) => (item ? normalizeAnnItem(String(idx), item, idx) : null)).filter(Boolean)
            : Object.entries(val).map(([id, item], idx) => normalizeAnnItem(id, item, idx));
          setDbAnnouncements(parsed.reverse());
        }
        loadedAnn = true;
        finishLoadingIfReady();
      },
      (err) => {
        console.error('Error reading /announcements:', err);
        showToast(err?.message || 'Failed to load announcements.', 'error');
        loadedAnn = true;
        finishLoadingIfReady();
      }
    );

    return () => {
      unsubNews();
      unsubAnn();
    };
  }, [showToast]);

  const fallbackNews = (DEFAULT_NEWS || []).map((item, idx) =>
    normalizeNewsItem(item.id || `default-news-${idx}`, { ...item, isDefaultSeed: true }, idx)
  );
  const fallbackAnn = (DEFAULT_ANNOUNCEMENTS || []).map((item, idx) =>
    normalizeAnnItem(item.id || `default-ann-${idx}`, { ...item, isDefaultSeed: true }, idx)
  );

  const activeNewsList = dbNews.length > 0 ? dbNews : fallbackNews;
  const activeAnnList = dbAnnouncements.length > 0 ? dbAnnouncements : fallbackAnn;
  const isShowingDefaults = tab === 'news' ? dbNews.length === 0 : dbAnnouncements.length === 0;
  const list = tab === 'news' ? activeNewsList : activeAnnList;

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setEditingId(null);
    setEditingFromDefault(false);
    setForm(nextTab === 'news' ? makeEmptyNews() : makeEmptyAnn());
  };

  const handleEdit = (item) => {
    const isStarter = Boolean(item.isDefaultSeed) || String(item.id).startsWith('default-');
    setEditingId(isStarter ? null : item.id);
    setEditingFromDefault(isStarter);
    if (tab === 'news') {
      const img = item.image || item.imageUrl || '';
      setForm({
        title: item.title || '',
        category: item.category || 'Academics',
        date: item.date || '',
        summary: item.summary || '',
        image: img,
        published: item.published !== false,
      });
    } else {
      setForm({
        title: item.title || '',
        date: item.date || '',
        priority: item.priority || 'Important',
        summary: item.summary || '',
        published: item.published !== false,
      });
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditingFromDefault(false);
    setForm(tab === 'news' ? makeEmptyNews() : makeEmptyAnn());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter a title.', 'error');
      return;
    }

    setSaving(true);
    const collectionName = tab === 'news' ? 'news' : 'announcements';
    const cleanImg = (form.image || '').trim();
    const payload =
      tab === 'news'
        ? {
            title: form.title.trim(),
            category: (form.category || 'Academics').trim(),
            date: (form.date || '').trim(),
            summary: (form.summary || '').trim(),
            image: cleanImg,
            imageUrl: cleanImg,
            published: form.published !== false,
            isDefaultSeed: false,
          }
        : {
            title: form.title.trim(),
            date: (form.date || '').trim(),
            priority: form.priority || 'Important',
            summary: (form.summary || '').trim(),
            published: form.published !== false,
            isDefaultSeed: false,
          };

    try {
      if (editingId) {
        await updateListItem(collectionName, editingId, payload);
        showToast(`${tab === 'news' ? 'News post' : 'Announcement'} updated live.`, 'success');
      } else {
        await createListItem(collectionName, payload);
        showToast(`${tab === 'news' ? 'News post' : 'Announcement'} published live.`, 'success');
      }
      handleCancel();
    } catch (err) {
      console.error('Save news/announcement error:', err);
      showToast(err?.message || 'Failed to save item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item) => {
    if (item.isDefaultSeed || String(item.id).startsWith('default-')) {
      showToast('Edit and save this starter item first so it lives in your database.', 'error');
      return;
    }
    const collectionName = tab === 'news' ? 'news' : 'announcements';
    const nextState = item.published === false;
    try {
      await updateListItem(collectionName, item.id, { published: nextState });
      showToast(nextState ? 'Item is now visible on the website.' : 'Item hidden from the website.', 'success');
    } catch (err) {
      console.error('Toggle publish error:', err);
      showToast(err?.message || 'Failed to update visibility.', 'error');
    }
  };

  const handleDelete = async (item) => {
    if (item.isDefaultSeed || String(item.id).startsWith('default-')) {
      showToast('Starter defaults only display while the database node is empty.', 'error');
      return;
    }
    const collectionName = tab === 'news' ? 'news' : 'announcements';
    try {
      await deleteListItem(collectionName, item.id);
      if (editingId === item.id) handleCancel();
      showToast('Item deleted.', 'success');
    } catch (err) {
      console.error('Delete news/announcement error:', err);
      showToast(err?.message || 'Failed to delete item.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)' }}>
            Manage Announcements &amp; News
          </h1>
          {isShowingDefaults && !loadingList && (
            <span className="badge badge-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Sparkles size={14} /> Starter defaults
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'news' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => switchTab('news')}
          >
            News Posts ({dbNews.length} in DB)
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'announcements' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => switchTab('announcements')}
          >
            Announcements ({dbAnnouncements.length} in DB)
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>
            {editingId
              ? `Edit ${tab === 'news' ? 'News Item' : 'Announcement'}`
              : editingFromDefault
              ? `Save Starter ${tab === 'news' ? 'News Item' : 'Announcement'} to Database`
              : `Add ${tab === 'news' ? 'News Item' : 'Announcement'}`}
          </h3>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input
                className="form-control"
                value={form.title || ''}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  className="form-control"
                  value={form.date || ''}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                />
              </div>

              {tab === 'news' ? (
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    className="form-control"
                    value={form.category || ''}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  />
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-control"
                    value={form.priority || 'Important'}
                    onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                  >
                    <option value="Important">Important</option>
                    <option value="Notice">Notice</option>
                    <option value="Reminder">Reminder</option>
                  </select>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Summary / Details</label>
              <textarea
                rows="3"
                className="form-control"
                value={form.summary || ''}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
              />
            </div>

            {tab === 'news' && (
              <ImageUploadField
                label="News Photo"
                value={form.image || ''}
                onChange={(url) => setForm((p) => ({ ...p, image: url }))}
              />
            )}

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.published !== false}
                  onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                />
                <span>Published on Public Website</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Update Item'
                  : editingFromDefault
                  ? 'Save to Database'
                  : 'Publish Item'}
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
            <div className="card" style={{ padding: '1.75rem', color: 'var(--color-text-secondary)' }}>
              Loading items from Firebase...
            </div>
          ) : list.length === 0 ? (
            <div className="card" style={{ padding: '1.75rem', color: 'var(--color-text-secondary)' }}>
              No items in Firebase yet. Add one on the left.
            </div>
          ) : (
            list.map((item) => (
              <div key={item.id} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <div>
                    <span className={`badge ${item.published !== false ? 'badge-success' : 'badge-accent'}`} style={{ marginBottom: '0.4rem' }}>
                      {item.published !== false ? 'Published' : 'Hidden'}
                    </span>
                    <h4 style={{ fontSize: '1.03rem', color: 'var(--color-primary)' }}>{item.title}</h4>
                    <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>{item.date}</p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleTogglePublish(item)}
                      title={item.published !== false ? 'Unpublish' : 'Publish'}
                    >
                      {item.published !== false ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(item)} title="Edit">
                      <Pencil size={14} />
                    </button>
                    {!item.isDefaultSeed && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(item)} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                {item.summary && (
                  <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
                    {item.summary}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}