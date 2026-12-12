import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Newspaper,
  CalendarDays,
  Users,
  Images,
  Mail,
  Database,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useSchoolData } from '../../context/SchoolContext';
import { seedDatabaseIfEmpty } from '../../services/firebaseService';

function resolveText(value, fallback = '') {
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

export default function DashboardOverview() {
  const {
    schoolInfo,
    allNews,
    allEvents,
    allTeachers,
    allGallery,
    contactMessages,
  } = useSchoolData();

  const [seeding, setSeeding] = useState(false);
  const [seedStatus, setSeedStatus] = useState('');

  const safeSchoolName = resolveText(schoolInfo?.name, 'The Bright Future School');
  const safeSchoolAddress = resolveText(schoolInfo?.address, 'Musanze District');
  const safeSchoolMotto = resolveText(schoolInfo?.motto, 'Giving Hope For Success');

  const unreadMessages = contactMessages.filter((m) => !m.read).length;

  const stats = [
    { label: 'News & Announcements', value: allNews.length, icon: Newspaper, to: '/admin/news' },
    { label: 'Upcoming Events', value: allEvents.length, icon: CalendarDays, to: '/admin/events' },
    { label: 'Teachers Listed', value: allTeachers.length, icon: Users, to: '/admin/teachers' },
    { label: 'Gallery Photos', value: allGallery.length, icon: Images, to: '/admin/gallery' },
    { label: 'Unread Inquiries/Msgs', value: unreadMessages, icon: Mail, to: '/admin/messages' },
  ];

  const handleSeedData = async () => {
    setSeeding(true);
    setSeedStatus('');
    try {
      const created = await seedDatabaseIfEmpty();
      if (created) {
        setSeedStatus(
          'Default data for The Bright Future School (Musanze) has been initialized in Firebase Realtime Database!'
        );
      } else {
        setSeedStatus(
          'Your Firebase Realtime Database already contains school records—nothing was overwritten.'
        );
      }
    } catch (err) {
      console.error('Seed failed:', err);
      setSeedStatus('Could not seed database. Check your Firebase Realtime Database rules and config.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', marginBottom: '0.2rem' }}>
            Dashboard Overview
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem' }}>
            {safeSchoolName} • {safeSchoolAddress} • &ldquo;{safeSchoolMotto}&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={handleSeedData}
          disabled={seeding}
          className="btn btn-accent btn-sm"
        >
          <Database size={16} />
          {seeding ? 'Initializing...' : 'Seed Default School Data'}
        </button>
      </div>

      {seedStatus && (
        <div
          className="card"
          style={{
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            backgroundColor: 'var(--color-success-bg)',
            color: 'var(--color-success)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontWeight: 500,
            fontSize: '0.92rem',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{seedStatus}</span>
        </div>
      )}

      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        {stats.map((st) => {
          const IconComp = st.icon;
          return (
            <Link
              key={st.label}
              to={st.to}
              className="card card-hover"
              style={{ padding: '1.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
                  {st.label}
                </p>
                <strong style={{ fontSize: '1.75rem', fontFamily: 'var(--font-heading)', color: 'var(--color-primary)' }}>
                  {st.value}
                </strong>
              </div>
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-primary-light)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconComp size={22} />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="card" style={{ padding: '1.75rem' }}>
        <h3 style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
          Real-Time Content Management
        </h3>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.93rem', marginBottom: '1.15rem' }}>
          Select a module on the left sidebar to create, edit, publish/unpublish, or remove school
          content. All updates sync live with the public website.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/admin/school-info" className="btn btn-primary btn-sm">
            Edit School Info <ArrowRight size={15} />
          </Link>
          <Link to="/admin/homepage" className="btn btn-outline btn-sm">
            Edit Homepage &amp; Hero Slides
          </Link>
          <Link to="/admin/messages" className="btn btn-outline btn-sm">
            View Parent Messages
          </Link>
        </div>
      </div>
    </div>
  );
}