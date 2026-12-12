import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import { Bell, X, ArrowRight, CalendarDays, Newspaper } from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import NewsCard from '../../components/public/NewsCard';
import EventCard from '../../components/public/EventCard';
import './NewsEvents.css';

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

function parseListSnapshot(snapshot, prefix) {
  if (!snapshot || !snapshot.exists()) return [];
  const val = snapshot.val();
  if (Array.isArray(val)) {
    return val
      .map((item, idx) => (item ? { ...item, id: item.id || `${prefix}-${idx}` } : null))
      .filter(Boolean)
      .reverse();
  }
  if (val && typeof val === 'object') {
    return Object.entries(val)
      .map(([id, item]) => ({ ...(item && typeof item === 'object' ? item : {}), id }))
      .reverse();
  }
  return [];
}

function normalizeArray(raw, prefix) {
  if (Array.isArray(raw)) {
    return raw
      .map((item, idx) => (item ? { ...item, id: item.id || `${prefix}-${idx}` } : null))
      .filter(Boolean);
  }
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([id, item]) => ({
      ...(item && typeof item === 'object' ? item : {}),
      id,
    }));
  }
  return [];
}

export default function NewsEvents({
  schoolInfo = null,
  announcements = [],
  news = [],
  events = [],
}) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveAnnouncements, setLiveAnnouncements] = useState(null);
  const [liveNews, setLiveNews] = useState(null);
  const [liveEvents, setLiveEvents] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('NewsEvents schoolInfo listener error:', err)
    );

    const unsubAnn = onValue(
      ref(db, 'announcements'),
      (snap) => setLiveAnnouncements(parseListSnapshot(snap, 'ann')),
      (err) => {
        console.error('Public announcements read error:', err);
        setLiveAnnouncements([]);
      }
    );

    const unsubNews = onValue(
      ref(db, 'news'),
      (snap) => setLiveNews(parseListSnapshot(snap, 'news')),
      (err) => {
        console.error('Public news read error:', err);
        setLiveNews([]);
      }
    );

    const unsubEvents = onValue(
      ref(db, 'events'),
      (snap) => setLiveEvents(parseListSnapshot(snap, 'evt')),
      (err) => {
        console.error('Public events read error:', err);
        setLiveEvents([]);
      }
    );

    return () => {
      unsubInfo();
      unsubAnn();
      unsubNews();
      unsubEvents();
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

  const visibleAnnouncements = useMemo(() => {
    const src = Array.isArray(liveAnnouncements)
      ? liveAnnouncements
      : normalizeArray(announcements, 'ann');
    return src
      .filter((item) => item && item.published !== false)
      .map((item, idx) => ({
        ...item,
        id: item.id || `ann-${idx}`,
        title: resolveCleanString(item.title),
        summary: resolveCleanString(item.summary || item.description),
        date: resolveCleanString(item.date),
        priority: resolveCleanString(item.priority),
      }))
      .filter((item) => item.title || item.summary);
  }, [liveAnnouncements, announcements]);

  const visibleEvents = useMemo(() => {
    const src = Array.isArray(liveEvents)
      ? liveEvents
      : normalizeArray(events, 'evt');
    return src
      .filter((item) => item && item.published !== false)
      .map((item, idx) => ({
        ...item,
        id: item.id || `evt-${idx}`,
        title: resolveCleanString(item.title),
        summary: resolveCleanString(item.summary || item.description),
        date: resolveCleanString(item.date),
        time: resolveCleanString(item.time),
        location: resolveCleanString(item.location),
      }))
      .filter((item) => item.title || item.summary);
  }, [liveEvents, events]);

  const visibleNews = useMemo(() => {
    const src = Array.isArray(liveNews)
      ? liveNews
      : normalizeArray(news, 'news');
    return src
      .filter((item) => item && item.published !== false)
      .map((item, idx) => {
        const img = resolveCleanString(
          item.image || item.imageUrl || item.coverImage || item.url || ''
        );
        return {
          ...item,
          id: item.id || `news-${idx}`,
          title: resolveCleanString(item.title),
          summary: resolveCleanString(item.summary || item.description),
          category: resolveCleanString(item.category),
          date: resolveCleanString(item.date),
          image: img,
          imageUrl: resolveCleanString(item.imageUrl) || img,
        };
      })
      .filter((item) => item.title || item.summary || item.image);
  }, [liveNews, news]);

  const pageSubtitle = [
    activeSchoolInfo.name ? `Updates and activities at ${activeSchoolInfo.name}` : '',
    activeSchoolInfo.address,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="news-events-page">
      <PageHeader
        title="News, Announcements & Events"
        subtitle={pageSubtitle}
        currentLabel="News & Events"
      />

      {/* 1. Announcements */}
      <section className="section section-alt">
        <div className="container">
          <div className="ne-section-header">
            <SectionTitle
              align="left"
              title="Official Announcements"
              subtitle="Key notices for parents, guardians, and the school community."
            />
            {visibleAnnouncements.length > 0 && (
              <span className="ne-count-pill">
                <Bell size={14} />
                <span>{visibleAnnouncements.length}</span>
              </span>
            )}
          </div>

          {visibleAnnouncements.length > 0 ? (
            <div className="announcements-list">
              {visibleAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  role="button"
                  tabIndex={0}
                  className="card card-hover announcement-item-card"
                  onClick={() => setSelectedItem({ ...ann, _type: 'Announcement' })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedItem({ ...ann, _type: 'Announcement' });
                    }
                  }}
                >
                  <div className="announcement-item-body">
                    <div className="announcement-item-meta">
                      <Bell size={15} color="var(--color-primary)" />
                      {ann.priority && <span className="badge badge-accent">{ann.priority}</span>}
                      {ann.date && <span className="announcement-date">{ann.date}</span>}
                    </div>
                    {ann.title && <h3>{ann.title}</h3>}
                    {ann.summary && <p>{ann.summary}</p>}
                  </div>
                  <span className="btn btn-outline btn-sm announcement-read-btn">
                    View <ArrowRight size={14} />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="card ne-empty-state">
              <p>No announcements published in the database yet.</p>
            </div>
          )}
        </div>
      </section>

      {/* 2. Upcoming Events */}
      <section className="section">
        <div className="container">
          <div className="ne-section-header">
            <SectionTitle
              align="left"
              title="Upcoming School Events"
              subtitle="School gatherings, academic showcases, and community activities."
            />
            {visibleEvents.length > 0 && (
              <span className="ne-count-pill accent">
                <CalendarDays size={14} />
                <span>{visibleEvents.length}</span>
              </span>
            )}
          </div>

          {visibleEvents.length > 0 ? (
            <div className="grid-3">
              {visibleEvents.map((evt) => (
                <div
                  key={evt.id}
                  role="button"
                  tabIndex={0}
                  className="ne-card-wrap"
                  onClick={() => setSelectedItem({ ...evt, _type: 'Event' })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedItem({ ...evt, _type: 'Event' });
                    }
                  }}
                >
                  <EventCard
                    event={evt}
                    onSelect={() => setSelectedItem({ ...evt, _type: 'Event' })}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="card ne-empty-state">
              <p>Upcoming school events will appear here once added to the database.</p>
            </div>
          )}
        </div>
      </section>

      {/* 3. Latest News */}
      <section className="section section-alt">
        <div className="container">
          <div className="ne-section-header">
            <SectionTitle
              align="left"
              title="Recent News & Classroom Stories"
              subtitle="Highlights from daily teaching, student learning, and campus life."
            />
            {visibleNews.length > 0 && (
              <span className="ne-count-pill">
                <Newspaper size={14} />
                <span>{visibleNews.length}</span>
              </span>
            )}
          </div>

          {visibleNews.length > 0 ? (
            <div className="grid-3">
              {visibleNews.map((item) => (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  className="ne-card-wrap"
                  onClick={() => setSelectedItem({ ...item, _type: 'News' })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedItem({ ...item, _type: 'News' });
                    }
                  }}
                >
                  <NewsCard
                    item={item}
                    onSelect={() => setSelectedItem({ ...item, _type: 'News' })}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="card ne-empty-state">
              <p>News updates will appear here once published in the database.</p>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Callout */}
      <section className="section">
        <div className="container">
          <div className="ne-cta-bar">
            <div>
              <h3>Have Questions About Dates or Enrollment?</h3>
              <p>
                Reach out to our school office or start an admission inquiry for your child.
              </p>
            </div>
            <div className="ne-cta-actions">
              <Link to="/admissions" className="btn btn-primary btn-sm">
                Admissions <ArrowRight size={15} />
              </Link>
              <Link to="/contact" className="btn btn-outline btn-sm">
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>

      {selectedItem && (
        <div
          className="ne-modal-backdrop"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="card ne-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ne-modal-header">
              <div>
                {(selectedItem.category || selectedItem.priority || selectedItem._type) && (
                  <span className="badge badge-primary ne-modal-badge">
                    {selectedItem.category || selectedItem.priority || selectedItem._type}
                  </span>
                )}
                {selectedItem.title && <h3>{selectedItem.title}</h3>}
                {(selectedItem.date || selectedItem.time || selectedItem.location) && (
                  <p className="ne-modal-meta">
                    {selectedItem.date}
                    {selectedItem.time ? ` • ${selectedItem.time}` : ''}
                    {selectedItem.location ? ` • ${selectedItem.location}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedItem(null)}
              >
                <X size={15} /> Close
              </button>
            </div>

            {(selectedItem.image || selectedItem.imageUrl) && (
              <img
                src={selectedItem.image || selectedItem.imageUrl}
                alt={selectedItem.title || 'Update'}
                className="ne-modal-image"
              />
            )}

            {(selectedItem.summary || selectedItem.description) && (
              <p className="ne-modal-body">
                {selectedItem.summary || selectedItem.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}