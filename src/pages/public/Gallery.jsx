import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import { ChevronLeft, ChevronRight, X, Images, ArrowRight } from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import './Gallery.css';

function resolveCleanString(value, fallback = '') {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim() || fallback;
  if (!value || typeof value !== 'object') return fallback;

  if (typeof value.text === 'string' && value.text.trim()) return value.text.trim();
  if (typeof value.value === 'string' && value.value.trim()) return value.value.trim();

  const numericKeys = Object.keys(value)
    .filter((key) => /^\d+$/.test(key))
    .sort((a, b) => Number(a) - Number(b));

  if (numericKeys.length > 0) {
    const joined = numericKeys.map((key) => String(value[key] ?? '')).join('').trim();
    if (joined) return joined;
  }

  return fallback;
}

function extractAlbumPhotos(raw, fallbackTitle) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const photos = [];

  const rawImages = Array.isArray(data.images)
    ? data.images
    : data.images && typeof data.images === 'object'
    ? Object.values(data.images)
    : [];

  rawImages.forEach((entry, idx) => {
    if (typeof entry === 'string' && entry.trim()) {
      photos.push({
        url: entry.trim(),
        caption: fallbackTitle ? `${fallbackTitle} (${idx + 1})` : `${idx + 1}`,
      });
    } else if (entry && typeof entry === 'object') {
      const url = resolveCleanString(
        entry.url || entry.imageUrl || entry.image || entry.photo || ''
      );
      if (url) {
        photos.push({
          url,
          caption: resolveCleanString(
            entry.caption || entry.title,
            fallbackTitle ? `${fallbackTitle} (${idx + 1})` : `${idx + 1}`
          ),
        });
      }
    }
  });

  const singleUrl = resolveCleanString(
    data.coverImage || data.imageUrl || data.image || data.url || data.photo || ''
  );
  if (photos.length === 0 && singleUrl) {
    photos.push({
      url: singleUrl,
      caption: resolveCleanString(data.caption || fallbackTitle),
    });
  }

  return photos;
}

function normalizePublicAlbum(item, index) {
  const data = item && typeof item === 'object' ? item : {};
  const title = resolveCleanString(data.title || data.caption || data.name);
  const photos = extractAlbumPhotos(data, title);
  const coverImage =
    resolveCleanString(data.coverImage || data.imageUrl || data.image) ||
    photos[0]?.url ||
    '';

  return {
    ...data,
    id: data.id || `album-${index}`,
    title,
    category: resolveCleanString(data.category),
    coverImage,
    imageUrl: coverImage,
    image: coverImage,
    photos,
    published: data.published !== false,
  };
}

export default function Gallery({ schoolInfo = null, gallery = [] }) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [liveGallery, setLiveGallery] = useState(null);
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Gallery schoolInfo listener error:', err)
    );

    const galleryRef = ref(db, 'gallery');
    const unsubscribe = onValue(
      galleryRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setLiveGallery([]);
          return;
        }
        const val = snapshot.val();
        const parsed = Array.isArray(val)
          ? val
              .map((item, idx) => (item ? { ...item, id: item.id || String(idx) } : null))
              .filter(Boolean)
          : Object.entries(val).map(([id, item]) => ({
              ...(item && typeof item === 'object' ? item : {}),
              id,
            }));

        setLiveGallery(parsed.reverse());
      },
      (err) => {
        console.error('Gallery public read error:', err);
        setLiveGallery([]);
      }
    );

    return () => {
      unsubInfo();
      unsubscribe();
    };
  }, []);

  const activeSchoolInfo = useMemo(() => {
    const combined = {
      ...(schoolInfo && typeof schoolInfo === 'object' ? schoolInfo : {}),
      ...(liveSchoolInfo && typeof liveSchoolInfo === 'object' ? liveSchoolInfo : {}),
    };
    return {
      ...combined,
      name: resolveCleanString(combined.name),
      address: resolveCleanString(combined.address),
    };
  }, [schoolInfo, liveSchoolInfo]);

  const activeAlbums = useMemo(() => {
    const sourceList = Array.isArray(liveGallery)
      ? liveGallery
      : Array.isArray(gallery)
      ? gallery
      : [];

    return sourceList
      .map((item, idx) => normalizePublicAlbum(item, idx))
      .filter((album) => album.published !== false && album.photos.length > 0);
  }, [liveGallery, gallery]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(activeAlbums.map((album) => album.category).filter(Boolean))
    );
    return unique.length > 1 ? ['All', ...unique] : [];
  }, [activeAlbums]);

  const filteredAlbums = useMemo(() => {
    if (selectedCategory === 'All') return activeAlbums;
    return activeAlbums.filter(
      (album) => album.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [activeAlbums, selectedCategory]);

  const openAlbum = (album) => {
    setActiveAlbum(album);
    setPhotoIndex(0);
  };

  const closeAlbum = () => {
    setActiveAlbum(null);
    setPhotoIndex(0);
  };

  const handlePrevPhoto = () => {
    if (!activeAlbum?.photos?.length) return;
    setPhotoIndex((prev) =>
      prev === 0 ? activeAlbum.photos.length - 1 : prev - 1
    );
  };

  const handleNextPhoto = () => {
    if (!activeAlbum?.photos?.length) return;
    setPhotoIndex((prev) =>
      prev === activeAlbum.photos.length - 1 ? 0 : prev + 1
    );
  };

  const currentPhoto = activeAlbum?.photos?.[photoIndex] || null;

  const pageSubtitle = [
    activeSchoolInfo.name
      ? `Moments from classrooms, learning activities, and campus life at ${activeSchoolInfo.name}`
      : '',
    activeSchoolInfo.address,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="gallery-page">
      <PageHeader
        title="School Photo Gallery"
        subtitle={pageSubtitle}
        currentLabel="Gallery"
      />

      <section className="section section-alt">
        <div className="container">
          <div className="gallery-header-row">
            <SectionTitle
              align="left"
              title="Campus & Student Activities"
              subtitle="Select any album card to browse all photos from that event or activity."
            />

            {categories.length > 0 && (
              <div className="gallery-filters" role="tablist" aria-label="Gallery categories">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat}
                    className={`gallery-filter-btn ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredAlbums.length === 0 ? (
            <div className="card gallery-empty-state">
              <p>No photo albums available in the database for this view yet.</p>
            </div>
          ) : (
            <div className="grid-4">
              {filteredAlbums.map((album) => (
                <div
                  key={album.id}
                  role="button"
                  tabIndex={0}
                  className="card card-hover gallery-album-card"
                  onClick={() => openAlbum(album)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openAlbum(album);
                    }
                  }}
                >
                  <div className="gallery-cover-wrap">
                    <img
                      src={album.coverImage}
                      alt={album.title || 'Photo Album'}
                      className="gallery-cover-img"
                      loading="lazy"
                    />
                    <span className="badge badge-primary gallery-count-badge">
                      <Images size={12} />
                      {album.photos.length} {album.photos.length === 1 ? 'photo' : 'photos'}
                    </span>
                  </div>

                  <div className="gallery-album-body">
                    {album.category && (
                      <span className="badge badge-accent gallery-category-badge">
                        {album.category}
                      </span>
                    )}
                    {album.title && <h3>{album.title}</h3>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="gallery-cta-bar">
            <div>
              <h3>See Our Campus in Person</h3>
              <p>
                Explore our school facilities or contact our admissions team to arrange a visit.
              </p>
            </div>
            <div className="gallery-cta-actions">
              <Link to="/facilities" className="btn btn-primary btn-sm">
                Facilities <ArrowRight size={15} />
              </Link>
              <Link to="/admissions" className="btn btn-outline btn-sm">
                Admissions
              </Link>
            </div>
          </div>
        </div>
      </section>

      {activeAlbum && currentPhoto && (
        <div
          className="gallery-lightbox-backdrop"
          onClick={closeAlbum}
        >
          <div
            className="card gallery-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gallery-stage">
              <img
                src={currentPhoto.url}
                alt={currentPhoto.caption || activeAlbum.title || 'Gallery Photo'}
                className="gallery-stage-img"
              />

              {activeAlbum.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevPhoto}
                    className="btn btn-outline btn-sm gallery-nav-btn prev"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPhoto}
                    className="btn btn-outline btn-sm gallery-nav-btn next"
                    aria-label="Next photo"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            <div className="gallery-lightbox-footer">
              <div className="gallery-lightbox-top">
                <div>
                  <h3>
                    {activeAlbum.title || 'Album'} ({photoIndex + 1} / {activeAlbum.photos.length})
                  </h3>
                  {currentPhoto.caption && (
                    <p className="gallery-lightbox-caption">{currentPhoto.caption}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={closeAlbum}
                >
                  <X size={15} /> Close
                </button>
              </div>

              {activeAlbum.photos.length > 1 && (
                <div className="gallery-thumbs-row">
                  {activeAlbum.photos.map((thumb, idx) => (
                    <img
                      key={`${thumb.url}-${idx}`}
                      src={thumb.url}
                      alt={thumb.caption || `Thumbnail ${idx + 1}`}
                      onClick={() => setPhotoIndex(idx)}
                      className={`gallery-thumb-img ${idx === photoIndex ? 'active' : ''}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}