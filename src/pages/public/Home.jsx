import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import {
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  HeartHandshake,
  Bell,
  ArrowRight,
  Quote,
  Sparkles,
  Building2,
  X,
} from 'lucide-react';
import { db } from '../../firebase/config';
import HeroSection from '../../components/public/HeroSection';
import SectionTitle from '../../components/common/SectionTitle';
import NewsCard from '../../components/public/NewsCard';
import EventCard from '../../components/public/EventCard';
import GalleryCard from '../../components/public/GalleryCard';
import './Home.css';

const ICON_MAP = {
  GraduationCap,
  ShieldCheck,
  BookOpen,
  HeartHandshake,
  Sparkles,
};

function resolveCleanString(value, fallback = '') {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim() || fallback;
  if (!value || typeof value !== 'object') return fallback;

  if (typeof value.motto === 'string' && value.motto.trim()) return value.motto.trim();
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

function parseRtdbList(snapshot) {
  if (!snapshot || !snapshot.exists()) return [];
  const val = snapshot.val();
  if (Array.isArray(val)) {
    return val.filter(Boolean).reverse();
  }
  if (val && typeof val === 'object') {
    return Object.entries(val)
      .map(([id, item]) => ({ ...(item && typeof item === 'object' ? item : {}), id }))
      .reverse();
  }
  return [];
}

function normalizeSlides(data) {
  if (!data || typeof data !== 'object') return [];
  if (Array.isArray(data.heroImages)) {
    return data.heroImages
      .map((entry) =>
        typeof entry === 'string'
          ? entry.trim()
          : resolveCleanString(entry?.url || entry?.imageUrl || entry?.image || '')
      )
      .filter(Boolean);
  }
  if (data.heroImages && typeof data.heroImages === 'object') {
    return Object.values(data.heroImages)
      .map((entry) =>
        typeof entry === 'string'
          ? entry.trim()
          : resolveCleanString(entry?.url || entry?.imageUrl || entry?.image || '')
      )
      .filter(Boolean);
  }
  const single = resolveCleanString(data.heroImage);
  return single ? [single] : [];
}

function normalizeGalleryPreviewItem(item, index) {
  const data = item && typeof item === 'object' ? item : {};
  const firstAlbumImage =
    Array.isArray(data.images) && data.images.length > 0
      ? typeof data.images[0] === 'string'
        ? data.images[0]
        : resolveCleanString(data.images[0]?.url || data.images[0]?.imageUrl || '')
      : '';
  const imageUrl =
    resolveCleanString(data.coverImage) ||
    resolveCleanString(data.imageUrl) ||
    resolveCleanString(data.image) ||
    resolveCleanString(data.url) ||
    firstAlbumImage ||
    '';
  return {
    ...data,
    id: data.id || `home-gallery-${index}`,
    title: resolveCleanString(data.title || data.caption),
    category: resolveCleanString(data.category),
    imageUrl,
    image: data.image || imageUrl,
    published: data.published !== false,
  };
}

function normalizeWhyChooseList(source) {
  const raw = Array.isArray(source?.whyChooseUs)
    ? source.whyChooseUs
    : Array.isArray(source?.whyChooseItems)
    ? source.whyChooseItems
    : source?.whyChooseUs && typeof source.whyChooseUs === 'object'
    ? Object.values(source.whyChooseUs)
    : source?.whyChooseItems && typeof source.whyChooseItems === 'object'
    ? Object.values(source.whyChooseItems)
    : [];

  return raw
    .map((item, idx) => ({
      id: item?.id || `why-${idx + 1}`,
      title: resolveCleanString(item?.title),
      description: resolveCleanString(item?.description),
      icon: resolveCleanString(item?.icon, 'Sparkles'),
    }))
    .filter((item) => item.title || item.description);
}

export default function Home({
  schoolInfo = null,
  homepage = null,
  announcements = [],
  news = [],
  events = [],
  gallery = [],
  testimonials = [],
}) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveHomepage, setLiveHomepage] = useState(null);
  const [liveAnnouncements, setLiveAnnouncements] = useState(null);
  const [liveNews, setLiveNews] = useState(null);
  const [liveEvents, setLiveEvents] = useState(null);
  const [liveGallery, setLiveGallery] = useState(null);
  const [liveTestimonials, setLiveTestimonials] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Home schoolInfo listener error:', err)
    );

    const unsubHome = onValue(
      ref(db, 'homepage'),
      (snap) => {
        setLiveHomepage(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Home homepage listener error:', err)
    );

    const unsubAnn = onValue(
      ref(db, 'announcements'),
      (snap) => setLiveAnnouncements(parseRtdbList(snap)),
      (err) => console.error('Home announcements listener error:', err)
    );

    const unsubNews = onValue(
      ref(db, 'news'),
      (snap) => setLiveNews(parseRtdbList(snap)),
      (err) => console.error('Home news listener error:', err)
    );

    const unsubEvents = onValue(
      ref(db, 'events'),
      (snap) => setLiveEvents(parseRtdbList(snap)),
      (err) => console.error('Home events listener error:', err)
    );

    const unsubGallery = onValue(
      ref(db, 'gallery'),
      (snap) => setLiveGallery(parseRtdbList(snap)),
      (err) => console.error('Home gallery listener error:', err)
    );

    const unsubTestimonials = onValue(
      ref(db, 'testimonials'),
      (snap) => setLiveTestimonials(parseRtdbList(snap)),
      (err) => console.error('Home testimonials listener error:', err)
    );

    return () => {
      unsubInfo();
      unsubHome();
      unsubAnn();
      unsubNews();
      unsubEvents();
      unsubGallery();
      unsubTestimonials();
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
      shortName: resolveCleanString(combined.shortName),
      address: resolveCleanString(combined.address),
      motto: resolveCleanString(combined.motto),
      tagline: resolveCleanString(combined.tagline),
    };
  }, [schoolInfo, liveSchoolInfo]);

  const activeAnnouncements = useMemo(() => {
    const src = Array.isArray(liveAnnouncements)
      ? liveAnnouncements
      : Array.isArray(announcements)
      ? announcements
      : [];
    return src.filter((item) => item && item.published !== false);
  }, [liveAnnouncements, announcements]);

  const topTwoAnnouncements = useMemo(
    () => activeAnnouncements.slice(0, 2),
    [activeAnnouncements]
  );

  const activeHomepage = useMemo(() => {
    const merged = {
      ...(homepage && typeof homepage === 'object' ? homepage : {}),
      ...(liveHomepage && typeof liveHomepage === 'object' ? liveHomepage : {}),
    };

    const singleMotto =
      resolveCleanString(liveHomepage?.motto) ||
      resolveCleanString(liveSchoolInfo?.motto) ||
      resolveCleanString(homepage?.motto) ||
      resolveCleanString(schoolInfo?.motto) ||
      '';

    const rawSubtitle =
      liveHomepage && Object.prototype.hasOwnProperty.call(liveHomepage, 'heroSubtitle')
        ? liveHomepage.heroSubtitle
        : Object.prototype.hasOwnProperty.call(merged, 'heroSubtitle')
        ? merged.heroSubtitle
        : '';

    const resolvedSubtitle = resolveCleanString(rawSubtitle) || singleMotto;
    const resolvedTitle = resolveCleanString(merged.heroTitle) || activeSchoolInfo.name;
    const resolvedSlides = normalizeSlides(merged);
    const resolvedHeroImage = resolvedSlides[0] || resolveCleanString(merged.heroImage) || '';

    const heroAnnouncementCards = topTwoAnnouncements.map((ann) => ({
      id: ann.id,
      title: ann.title,
      description: ann.summary || ann.description || '',
      date: ann.date || '',
      onClick: () => setSelectedDetail({ ...ann, _type: 'Announcement' }),
    }));

    const rawHighlights = Array.isArray(merged.welcomeHighlights)
      ? merged.welcomeHighlights
      : merged.welcomeHighlights && typeof merged.welcomeHighlights === 'object'
      ? Object.values(merged.welcomeHighlights)
      : [];

    const highlights = rawHighlights
      .map((point) => resolveCleanString(point))
      .filter(Boolean);

    const whyChooseItems = normalizeWhyChooseList(merged);
    const resolvedWhyChooseTitle =
      resolveCleanString(merged.whyChooseTitle) ||
      (activeSchoolInfo.name ? `Why Choose ${activeSchoolInfo.name}` : '');
    const resolvedWhyChooseSubtitle =
      resolveCleanString(merged.whyChooseSubtitle) ||
      [singleMotto, activeSchoolInfo.address].filter(Boolean).join(' • ');

    return {
      ...merged,
      motto: singleMotto,
      heroTitle: resolvedTitle,
      heroSubtitle: resolvedSubtitle,
      heroPrimaryCta: resolveCleanString(merged.heroPrimaryCta),
      heroSecondaryCta: resolveCleanString(merged.heroSecondaryCta),
      heroBadge: '',
      heroTagline: '',
      badge: '',
      tagline: '',
      heroImages: resolvedSlides,
      heroImage: resolvedHeroImage,
      heroCards: heroAnnouncementCards,
      heroHighlights: heroAnnouncementCards,
      heroAnnouncements: topTwoAnnouncements,
      welcomeTitle: resolveCleanString(merged.welcomeTitle),
      welcomeText: resolveCleanString(merged.welcomeText),
      principalName: resolveCleanString(merged.principalName),
      principalRole: resolveCleanString(merged.principalRole),
      welcomeImage: resolveCleanString(merged.welcomeImage) || resolvedHeroImage,
      welcomeHighlights: highlights,
      nurseryTitle: resolveCleanString(merged.nurseryTitle),
      nurseryDescription: resolveCleanString(merged.nurseryDescription),
      primaryTitle: resolveCleanString(merged.primaryTitle),
      primaryDescription: resolveCleanString(merged.primaryDescription),
      whyChooseTitle: resolvedWhyChooseTitle,
      whyChooseSubtitle: resolvedWhyChooseSubtitle,
      whyChooseUs: whyChooseItems,
      announcementsHeading: resolveCleanString(merged.announcementsHeading),
      announcementsSubtitle: resolveCleanString(merged.announcementsSubtitle),
      eventsHeading: resolveCleanString(merged.eventsHeading),
      eventsSubtitle: resolveCleanString(merged.eventsSubtitle),
      galleryHeading: resolveCleanString(merged.galleryHeading),
      gallerySubtitle: resolveCleanString(merged.gallerySubtitle),
      testimonialsHeading: resolveCleanString(merged.testimonialsHeading),
      testimonialsSubtitle: resolveCleanString(merged.testimonialsSubtitle),
      ctaTitle: resolveCleanString(merged.ctaTitle),
      ctaSubtitle: resolveCleanString(merged.ctaSubtitle),
      ctaPrimaryLabel: resolveCleanString(merged.ctaPrimaryLabel),
      ctaSecondaryLabel: resolveCleanString(merged.ctaSecondaryLabel),
    };
  }, [
    homepage,
    liveHomepage,
    schoolInfo?.motto,
    liveSchoolInfo?.motto,
    activeSchoolInfo.name,
    activeSchoolInfo.address,
    topTwoAnnouncements,
  ]);

  const activeNews = useMemo(() => {
    const src = Array.isArray(liveNews) ? liveNews : Array.isArray(news) ? news : [];
    return src
      .filter((item) => item && item.published !== false)
      .map((item) => {
        const img = resolveCleanString(item.image || item.imageUrl || item.url || '');
        return { ...item, image: img, imageUrl: item.imageUrl || img };
      });
  }, [liveNews, news]);

  const activeEvents = useMemo(() => {
    const src = Array.isArray(liveEvents) ? liveEvents : Array.isArray(events) ? events : [];
    return src.filter((item) => item && item.published !== false);
  }, [liveEvents, events]);

  const activeGallery = useMemo(() => {
    const src = Array.isArray(liveGallery) ? liveGallery : Array.isArray(gallery) ? gallery : [];
    return src
      .map((item, idx) => normalizeGalleryPreviewItem(item, idx))
      .filter((item) => item.published !== false && Boolean(item.imageUrl));
  }, [liveGallery, gallery]);

  const activeTestimonials = useMemo(() => {
    const src = Array.isArray(liveTestimonials)
      ? liveTestimonials
      : Array.isArray(testimonials)
      ? testimonials
      : [];
    return src.filter((item) => item && item.published !== false);
  }, [liveTestimonials, testimonials]);

  return (
    <div className="home-page">
      {/* 1. Hero Section */}
      <HeroSection
        data={{ ...activeHomepage, motto: activeHomepage.motto }}
        schoolInfo={{ ...activeSchoolInfo, motto: activeHomepage.motto }}
        motto={activeHomepage.motto}
        announcements={topTwoAnnouncements}
        heroCards={activeHomepage.heroCards}
        showBadge={false}
        onSelectAnnouncement={(ann) => setSelectedDetail({ ...ann, _type: 'Announcement' })}
      />

      {/* 2. Welcome & Message from the Principal */}
      {(activeHomepage.welcomeTitle ||
        activeHomepage.welcomeText ||
        activeHomepage.welcomeImage ||
        activeHomepage.welcomeHighlights.length > 0) && (
        <section className="section section-alt welcome-section">
          <div className="container welcome-grid">
            {activeHomepage.welcomeImage && (
              <div className="welcome-image-wrap">
                <img
                  src={activeHomepage.welcomeImage}
                  alt={activeSchoolInfo.name || 'School Campus'}
                  loading="lazy"
                />
                {(activeHomepage.principalName || activeHomepage.principalRole) && (
                  <div className="welcome-caption-bar">
                    {activeHomepage.principalName && <span>{activeHomepage.principalName}</span>}
                    {activeHomepage.principalRole && <small>{activeHomepage.principalRole}</small>}
                  </div>
                )}
              </div>
            )}

            <div className="welcome-content">
              {(activeHomepage.principalName || activeHomepage.principalRole) && (
                <span className="welcome-kicker">Message from the Principal</span>
              )}

              {activeHomepage.welcomeTitle && (
                <h2 className="welcome-heading">{activeHomepage.welcomeTitle}</h2>
              )}

              {activeHomepage.welcomeText && (
                <blockquote className="principal-quote">
                  &ldquo;{activeHomepage.welcomeText}&rdquo;
                </blockquote>
              )}

              {activeHomepage.welcomeHighlights.length > 0 && (
                <ul className="welcome-checklist">
                  {activeHomepage.welcomeHighlights.map((point, index) => (
                    <li key={index}>
                      <CheckCircle2
                        size={16}
                        color="var(--color-primary)"
                        style={{ flexShrink: 0, marginTop: '2px' }}
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="welcome-actions">
                <Link to="/about" className="btn btn-primary btn-sm">
                  About <ArrowRight size={15} />
                </Link>
                <Link to="/facilities" className="btn btn-outline btn-sm">
                  <Building2 size={15} /> Facilities
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Academic Programs */}
      {(activeHomepage.nurseryTitle ||
        activeHomepage.nurseryDescription ||
        activeHomepage.primaryTitle ||
        activeHomepage.primaryDescription) && (
        <section className="section section-tint">
          <div className="container">
            <SectionTitle title="Academic Programs" />

            <div className="grid-2">
              {(activeHomepage.nurseryTitle || activeHomepage.nurseryDescription) && (
                <div className="card program-card">
                  <div>
                    {activeHomepage.nurseryTitle && <h3>{activeHomepage.nurseryTitle}</h3>}
                    {activeHomepage.nurseryDescription && <p>{activeHomepage.nurseryDescription}</p>}
                  </div>
                  <div>
                    <Link to="/academics" className="btn btn-outline btn-sm">
                      Academics <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              )}

              {(activeHomepage.primaryTitle || activeHomepage.primaryDescription) && (
                <div className="card program-card primary-level">
                  <div>
                    {activeHomepage.primaryTitle && <h3>{activeHomepage.primaryTitle}</h3>}
                    {activeHomepage.primaryDescription && <p>{activeHomepage.primaryDescription}</p>}
                  </div>
                  <div>
                    <Link to="/academics" className="btn btn-primary btn-sm">
                      Academics <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. Why Choose Us */}
      {activeHomepage.whyChooseUs.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <SectionTitle
              title={activeHomepage.whyChooseTitle}
              subtitle={activeHomepage.whyChooseSubtitle}
            />

            <div className="grid-4">
              {activeHomepage.whyChooseUs.map((item, idx) => {
                const IconComponent = ICON_MAP[item.icon] || Sparkles;
                return (
                  <div key={item.id || idx} className="card card-hover why-card">
                    <div className="why-icon-box">
                      <IconComponent size={20} />
                    </div>
                    {item.title && <h3>{item.title}</h3>}
                    {item.description && <p>{item.description}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. Announcements & News */}
      {(topTwoAnnouncements.length > 0 || activeNews.length > 0) && (
        <section className="section">
          <div className="container">
            <SectionTitle
              title={activeHomepage.announcementsHeading || 'Announcements & News'}
              subtitle={activeHomepage.announcementsSubtitle}
            />

            {topTwoAnnouncements.length > 0 && (
              <div className="announcements-stack">
                {topTwoAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    role="button"
                    tabIndex={0}
                    className="announcement-banner"
                    onClick={() => setSelectedDetail({ ...ann, _type: 'Announcement' })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDetail({ ...ann, _type: 'Announcement' });
                      }
                    }}
                  >
                    <div>
                      <div className="announcement-meta">
                        <Bell size={15} color="var(--color-primary)" />
                        {ann.date && <span>{ann.date}</span>}
                      </div>
                      <h3>{ann.title}</h3>
                      {ann.summary && <p>{ann.summary}</p>}
                    </div>
                    <Link
                      to="/news-events"
                      className="btn btn-outline btn-sm announcement-action"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Details
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {activeNews.length > 0 && (
              <div className="grid-3">
                {activeNews.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="clickable-card-wrap"
                    onClick={() => setSelectedDetail({ ...item, _type: 'News' })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDetail({ ...item, _type: 'News' });
                      }
                    }}
                  >
                    <NewsCard
                      item={item}
                      onSelect={() => setSelectedDetail({ ...item, _type: 'News' })}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 6. Events */}
      {activeEvents.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-row-header">
              <SectionTitle
                align="left"
                title={activeHomepage.eventsHeading || 'Events'}
                subtitle={activeHomepage.eventsSubtitle}
              />
              <Link to="/news-events" className="btn btn-outline btn-sm">
                News &amp; Events <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid-3">
              {activeEvents.slice(0, 3).map((event) => (
                <div
                  key={event.id}
                  role="button"
                  tabIndex={0}
                  className="clickable-card-wrap"
                  onClick={() => setSelectedDetail({ ...event, _type: 'Event' })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDetail({ ...event, _type: 'Event' });
                    }
                  }}
                >
                  <EventCard
                    event={event}
                    onSelect={() => setSelectedDetail({ ...event, _type: 'Event' })}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Gallery */}
      {activeGallery.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionTitle
              title={activeHomepage.galleryHeading || 'Gallery'}
              subtitle={activeHomepage.gallerySubtitle}
            />

            <div className="grid-4 gallery-preview-grid">
              {activeGallery.slice(0, 4).map((item) => (
                <Link key={item.id} to="/gallery" className="gallery-preview-link">
                  <GalleryCard item={item} />
                </Link>
              ))}
            </div>

            <div className="section-center-action">
              <Link to="/gallery" className="btn btn-primary btn-sm">
                Gallery <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 8. Testimonials */}
      {activeTestimonials.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <SectionTitle
              title={activeHomepage.testimonialsHeading || 'Testimonials'}
              subtitle={activeHomepage.testimonialsSubtitle}
            />

            <div className="grid-3">
              {activeTestimonials.slice(0, 3).map((item) => (
                <div key={item.id} className="card testimonial-card">
                  <div>
                    <Quote size={20} color="var(--color-accent)" className="testimonial-quote-icon" />
                    <p className="testimonial-quote">
                      &ldquo;{item.quote || item.message || item.text}&rdquo;
                    </p>
                  </div>
                  <div className="testimonial-footer">
                    <strong>{item.parentName || item.name || ''}</strong>
                    <span>{item.studentGrade || item.relation || ''}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Callout */}
      {(activeHomepage.ctaTitle || activeHomepage.ctaSubtitle) && (
        <section className="section">
          <div className="container">
            <div className="cta-banner">
              <div className="cta-copy">
                {activeHomepage.ctaTitle && <h2>{activeHomepage.ctaTitle}</h2>}
                {activeHomepage.ctaSubtitle && <p>{activeHomepage.ctaSubtitle}</p>}
              </div>
              <div className="cta-actions">
                <Link to="/admissions" className="btn btn-accent btn-sm">
                  {activeHomepage.ctaPrimaryLabel || 'Admissions'}
                </Link>
                <Link to="/contact" className="btn btn-white btn-sm">
                  {activeHomepage.ctaSecondaryLabel || 'Contact'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {selectedDetail && (
        <div className="detail-modal-backdrop" onClick={() => setSelectedDetail(null)}>
          <div className="card detail-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="detail-modal-header">
              <div>
                <h3>{selectedDetail.title}</h3>
                {selectedDetail.date && (
                  <p className="detail-modal-meta">
                    {selectedDetail.date}
                    {selectedDetail.time ? ` • ${selectedDetail.time}` : ''}
                    {selectedDetail.location ? ` • ${selectedDetail.location}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedDetail(null)}
              >
                <X size={14} /> Close
              </button>
            </div>

            {(selectedDetail.image || selectedDetail.imageUrl) && (
              <img
                src={selectedDetail.image || selectedDetail.imageUrl}
                alt={selectedDetail.title}
                className="detail-modal-image"
              />
            )}

            <p className="detail-modal-body">
              {selectedDetail.summary || selectedDetail.description || ''}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}