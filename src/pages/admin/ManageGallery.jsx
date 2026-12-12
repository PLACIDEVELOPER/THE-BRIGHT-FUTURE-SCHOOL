import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Sparkles, Images, Star } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase/config';
import { useToast } from '../../context/ToastContext';
import {
  createListItem,
  updateListItem,
  deleteListItem,
} from '../../services/firebaseService';
import ImageUploadField from '../../components/admin/ImageUploadField';

export const DEFAULT_GALLERY_ITEMS = [
  {
    id: 'default-gallery-1',
    title: 'Morning Assembly at The Bright Future School',
    category: 'Students',
    coverImage: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80',
    imageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80',
        caption: 'Morning assembly line-up',
      },
      {
        url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=900&q=80',
        caption: 'Students heading to classrooms',
      },
    ],
    published: true,
    isDefaultSeed: true,
  },
  {
    id: 'default-gallery-2',
    title: 'Interactive Primary Classroom in Musanze',
    category: 'Classrooms',
    coverImage: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=900&q=80',
    imageUrl: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=900&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=900&q=80',
        caption: 'Group learning session',
      },
    ],
    published: true,
    isDefaultSeed: true,
  },
  {
    id: 'default-gallery-3',
    title: 'School Reading Corner & Library',
    category: 'Library',
    coverImage: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=900&q=80',
    imageUrl: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=900&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=900&q=80',
        caption: 'Reading books in the library',
      },
    ],
    published: true,
    isDefaultSeed: true,
  },
  {
    id: 'default-gallery-4',
    title: 'Outdoor Play & Physical Activities',
    category: 'Activities',
    coverImage: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=80',
    imageUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=80',
        caption: 'Outdoor games and sports',
      },
    ],
    published: true,
    isDefaultSeed: true,
  },
];

const CATEGORIES = [
  'Classrooms',
  'Students',
  'Activities',
  'Facilities',
  'Library',
  'Events',
];

function normalizeAlbumImages(raw, fallbackTitle = 'Photo') {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = [];

  if (Array.isArray(data.images)) {
    data.images.forEach((entry, idx) => {
      if (typeof entry === 'string' && entry.trim()) {
        list.push({
          id: `img-${idx}-${entry.slice(-8)}`,
          url: entry.trim(),
          caption: `${fallbackTitle} (${idx + 1})`,
        });
      } else if (entry && typeof entry === 'object') {
        const url = entry.url || entry.imageUrl || entry.image || '';
        if (url.trim()) {
          list.push({
            id: entry.id || `img-${idx}-${url.slice(-8)}`,
            url: url.trim(),
            caption: entry.caption || entry.title || `${fallbackTitle} (${idx + 1})`,
          });
        }
      }
    });
  }

  const singleUrl = data.coverImage || data.imageUrl || data.image || data.url || '';
  if (list.length === 0 && singleUrl.trim()) {
    list.push({
      id: 'img-cover',
      url: singleUrl.trim(),
      caption: data.caption || fallbackTitle,
    });
  }

  return list;
}

function normalizeGalleryItem(id, raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const title = data.title || data.caption || 'Untitled Album';
  const images = normalizeAlbumImages(data, title);
  const coverImage =
    data.coverImage || data.imageUrl || data.image || data.url || images[0]?.url || '';

  return {
    id,
    title,
    category: data.category || 'Classrooms',
    coverImage,
    imageUrl: coverImage,
    images,
    published: data.published !== false,
    isDefaultSeed: Boolean(data.isDefaultSeed),
  };
}

function cleanFileNameTitle(fileName = '') {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const spaced = withoutExt.replace(/[-_]+/g, ' ').trim();
  return spaced || 'Album Photo';
}

async function uploadToCloudinary(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('Missing VITE_CLOUDINARY_CLOUD_NAME or VITE_CLOUDINARY_UPLOAD_PRESET in .env.local.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  const data = await response.json();
  if (!response.ok || !data.secure_url) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed.');
  }

  return data.secure_url;
}

const EMPTY_ALBUM_FORM = {
  title: '',
  category: 'Events',
  published: true,
};

export default function ManageGallery() {
  const { showToast } = useToast();
  const [dbGalleryItems, setDbGalleryItems] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [form, setForm] = useState(EMPTY_ALBUM_FORM);
  const [albumPhotos, setAlbumPhotos] = useState([]); // { id, url, caption, file? }
  const [singlePhotoUrl, setSinglePhotoUrl] = useState('');
  const [singlePhotoCaption, setSinglePhotoCaption] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editingFromDefault, setEditingFromDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const galleryRef = ref(db, 'gallery');
    const unsubscribe = onValue(
      galleryRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setDbGalleryItems([]);
          setLoadingList(false);
          return;
        }

        const val = snapshot.val();
        const items = Array.isArray(val)
          ? val
              .map((item, index) => (item ? normalizeGalleryItem(String(index), item) : null))
              .filter(Boolean)
          : Object.entries(val).map(([id, item]) => normalizeGalleryItem(id, item));

        setDbGalleryItems(items.reverse());
        setLoadingList(false);
      },
      (error) => {
        console.error('Error reading /gallery from Firebase:', error);
        showToast(error?.message || 'Failed to load gallery albums from database.', 'error');
        setLoadingList(false);
      }
    );

    return () => unsubscribe();
  }, [showToast]);

  const displayedItems =
    dbGalleryItems.length > 0 ? dbGalleryItems : DEFAULT_GALLERY_ITEMS;

  const handleEdit = (item) => {
    const isStarter = Boolean(item.isDefaultSeed) || String(item.id).startsWith('default-gallery-');
    setEditingId(isStarter ? null : item.id);
    setEditingFromDefault(isStarter);
    setForm({
      title: item.title || '',
      category: item.category || 'Classrooms',
      published: item.published !== false,
    });
    const normalizedPhotos = normalizeAlbumImages(item, item.title);
    setAlbumPhotos(
      normalizedPhotos.map((p, idx) => ({
        id: p.id || `photo-${idx}`,
        url: p.url,
        caption: p.caption || '',
      }))
    );
    setSinglePhotoUrl('');
    setSinglePhotoCaption('');
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditingFromDefault(false);
    setForm(EMPTY_ALBUM_FORM);
    setAlbumPhotos([]);
    setSinglePhotoUrl('');
    setSinglePhotoCaption('');
  };

  const handleAddUrlPhotoToAlbum = () => {
    const trimmedUrl = singlePhotoUrl.trim();
    if (!trimmedUrl) {
      showToast('Upload or paste a photo URL first.', 'error');
      return;
    }
    const nextPhoto = {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: trimmedUrl,
      caption: singlePhotoCaption.trim() || form.title.trim() || 'Album photo',
    };
    setAlbumPhotos((prev) => [...prev, nextPhoto]);
    setSinglePhotoUrl('');
    setSinglePhotoCaption('');
    showToast('Photo added to this album.', 'success');
  };

  const handleSelectMultipleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const entries = files.map((file, idx) => ({
      id: `file-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      url: URL.createObjectURL(file),
      caption: cleanFileNameTitle(file.name),
    }));

    setAlbumPhotos((prev) => [...prev, ...entries]);
    e.target.value = '';
    showToast(`${entries.length} photo${entries.length === 1 ? '' : 's'} grouped into this album.`, 'success');
  };

  const handleUpdatePhotoCaption = (photoId, caption) => {
    setAlbumPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, caption } : p))
    );
  };

  const handleMakeCover = (photoId) => {
    setAlbumPhotos((prev) => {
      const idx = prev.findIndex((p) => p.id === photoId);
      if (idx <= 0) return prev;
      const copy = [...prev];
      const [chosen] = copy.splice(idx, 1);
      return [chosen, ...copy];
    });
    showToast('Set as main album cover photo.', 'success');
  };

  const handleRemovePhotoFromAlbum = (photoId) => {
    setAlbumPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target?.url?.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((p) => p.id !== photoId);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter an album / event title (e.g. "Today\'s Meeting").', 'error');
      return;
    }

    // If user pasted a URL into singlePhotoUrl without clicking "Add to Album", include it automatically
    const combinedPhotos = [...albumPhotos];
    if (singlePhotoUrl.trim()) {
      combinedPhotos.push({
        id: `pending-${Date.now()}`,
        url: singlePhotoUrl.trim(),
        caption: singlePhotoCaption.trim() || form.title.trim(),
      });
    }

    if (combinedPhotos.length === 0) {
      showToast('Add at least one photo to this album before saving.', 'error');
      return;
    }

    setSaving(true);
    try {
      const finalizedImages = [];
      for (let i = 0; i < combinedPhotos.length; i += 1) {
        const entry = combinedPhotos[i];
        const finalUrl = entry.file ? await uploadToCloudinary(entry.file) : entry.url.trim();
        if (entry.url?.startsWith('blob:')) {
          URL.revokeObjectURL(entry.url);
        }
        finalizedImages.push({
          url: finalUrl,
          caption: (entry.caption || '').trim() || `${form.title.trim()} (${i + 1})`,
        });
      }

      const coverUrl = finalizedImages[0].url;
      const payload = {
        title: form.title.trim(),
        caption: form.title.trim(),
        category: form.category || 'Events',
        coverImage: coverUrl,
        imageUrl: coverUrl,
        image: coverUrl,
        images: finalizedImages,
        photoCount: finalizedImages.length,
        published: form.published !== false,
        isDefaultSeed: false,
      };

      if (editingId) {
        await updateListItem('gallery', editingId, payload);
        showToast(`Album "${payload.title}" updated with ${finalizedImages.length} photo(s).`, 'success');
      } else {
        await createListItem('gallery', payload);
        showToast(`Album "${payload.title}" saved with ${finalizedImages.length} photo(s) together.`, 'success');
      }
      handleCancel();
    } catch (err) {
      console.error('Gallery album save error:', err);
      showToast(err?.message || 'Failed to save gallery album.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (item.isDefaultSeed || String(item.id).startsWith('default-gallery-')) {
      showToast('Starter defaults only display while /gallery is empty.', 'error');
      return;
    }

    try {
      await deleteListItem('gallery', item.id);
      if (editingId === item.id) handleCancel();
      showToast('Gallery album removed from database.', 'success');
    } catch (err) {
      console.error('Gallery album delete error:', err);
      showToast(err?.message || 'Failed to delete gallery album.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)' }}>
          Manage Gallery Albums ({dbGalleryItems.length} in DB)
        </h1>
        {dbGalleryItems.length === 0 && !loadingList && (
          <span className="badge badge-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Sparkles size={14} /> Showing starter defaults (click Edit &amp; Save to store in Firebase)
          </span>
        )}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--color-primary)', marginBottom: '0.4rem' }}>
            {editingId
              ? 'Edit Photo Album'
              : editingFromDefault
              ? 'Save Starter Album to Database'
              : 'Create Grouped Photo Album'}
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
            Group multiple photos under one event or session (such as &ldquo;Today&apos;s Meeting&rdquo;). Visitors click the cover card on the website to view all photos in the set together.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Album / Event Title *</label>
              <input
                className="form-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Today's Meeting — Staff & Parents"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--color-bg-page)', marginBottom: '1rem' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Images size={15} /> Select Multiple Photos at Once for This Album
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                className="form-control"
                onChange={handleSelectMultipleFiles}
                disabled={saving}
              />

              <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border)' }}>
                <ImageUploadField
                  label="Or Upload / Paste a Single Photo to Append"
                  value={singlePhotoUrl}
                  onChange={setSinglePhotoUrl}
                />
                <input
                  className="form-control"
                  style={{ marginBottom: '0.5rem', fontSize: '0.85rem' }}
                  placeholder="Optional photo caption"
                  value={singlePhotoCaption}
                  onChange={(e) => setSinglePhotoCaption(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleAddUrlPhotoToAlbum}
                  disabled={saving}
                >
                  <Plus size={14} /> Add Photo to Album
                </button>
              </div>
            </div>

            {albumPhotos.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.15rem', maxHeight: '320px', overflowY: 'auto' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                  Photos in This Album ({albumPhotos.length}) — First photo is the cover
                </span>
                {albumPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem',
                      border: index === 0 ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `Photo ${index + 1}`}
                      style={{ width: '54px', height: '42px', objectFit: 'cover', borderRadius: '4px', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <input
                        className="form-control"
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.82rem' }}
                        value={photo.caption}
                        onChange={(e) => handleUpdatePhotoCaption(photo.id, e.target.value)}
                        placeholder={`Photo ${index + 1} caption`}
                      />
                      <span style={{ fontSize: '0.72rem', color: index === 0 ? 'var(--color-primary)' : 'var(--color-text-muted)' }}>
                        {index === 0 ? 'Cover Photo' : `Photo ${index + 1}`}
                      </span>
                    </div>
                    {index > 0 && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleMakeCover(photo.id)}
                        title="Set as cover photo"
                      >
                        <Star size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemovePhotoFromAlbum(photo.id)}
                      title="Remove photo from album"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.published !== false}
                  onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                />
                <span>Published on Public Gallery</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {saving
                  ? 'Saving Album...'
                  : editingId
                  ? 'Update Album'
                  : editingFromDefault
                  ? 'Save Album to Database'
                  : 'Save Grouped Album'}
              </button>
              {(editingId || editingFromDefault || albumPhotos.length > 0) && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleCancel} disabled={saving}>
                  <X size={15} /> Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="grid-2" style={{ gap: '1rem' }}>
          {loadingList ? (
            <div className="card" style={{ padding: '1.5rem', color: 'var(--color-text-secondary)', gridColumn: '1 / -1' }}>
              Loading gallery albums from Firebase...
            </div>
          ) : (
            displayedItems.map((g) => {
              const count = Array.isArray(g.images) && g.images.length > 0 ? g.images.length : 1;
              return (
                <div key={g.id} className="card" style={{ overflow: 'hidden' }}>
                  {g.coverImage ? (
                    <img
                      src={g.coverImage}
                      alt={g.title}
                      style={{ width: '100%', height: '130px', objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '130px',
                        backgroundColor: 'var(--color-bg-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.82rem',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      No cover image
                    </div>
                  )}
                  <div style={{ padding: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: '0.9rem', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {g.title}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                        {g.category} • {count} {count === 1 ? 'photo' : 'photos'} {g.published === false ? '• Hidden' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleEdit(g)}
                        title="Edit album"
                      >
                        <Pencil size={14} />
                      </button>
                      {!g.isDefaultSeed && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(g)}
                          title="Delete album"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}