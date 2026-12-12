import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import {
  Award,
  Compass,
  Target,
  Users,
  CheckCircle2,
  ArrowRight,
  BookOpenCheck,
} from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import './About.css';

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

function normalizeArray(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (raw && typeof raw === 'object') return Object.values(raw).filter(Boolean);
  return [];
}

export default function About({ schoolInfo = null, aboutData = null }) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveAbout, setLiveAbout] = useState(null);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('About schoolInfo listener error:', err)
    );

    const unsubAbout = onValue(
      ref(db, 'about'),
      (snap) => {
        setLiveAbout(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('About data listener error:', err)
    );

    return () => {
      unsubInfo();
      unsubAbout();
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
      motto: resolveCleanString(combined.motto),
      address: resolveCleanString(combined.address),
    };
  }, [schoolInfo, liveSchoolInfo]);

  const activeAbout = useMemo(() => {
    const combined = {
      ...(aboutData && typeof aboutData === 'object' ? aboutData : {}),
      ...(liveAbout && typeof liveAbout === 'object' ? liveAbout : {}),
    };

    const coreValues = normalizeArray(combined.coreValues)
      .map((item) => ({
        title: resolveCleanString(item?.title),
        description: resolveCleanString(item?.description),
      }))
      .filter((item) => item.title || item.description);

    const leadership = normalizeArray(combined.leadership)
      .map((item) => ({
        name: resolveCleanString(item?.name),
        role: resolveCleanString(item?.role),
        message: resolveCleanString(item?.message),
      }))
      .filter((item) => item.name || item.role || item.message);

    const achievements = normalizeArray(combined.achievements)
      .map((item) => resolveCleanString(typeof item === 'string' ? item : item?.title || item?.text))
      .filter(Boolean);

    return {
      history: resolveCleanString(combined.history),
      philosophy: resolveCleanString(combined.philosophy),
      vision: resolveCleanString(combined.vision),
      mission: resolveCleanString(combined.mission),
      coreValues,
      leadership,
      achievements,
    };
  }, [aboutData, liveAbout]);

  const pageSubtitle = [
    activeSchoolInfo.motto ? `"${activeSchoolInfo.motto}"` : '',
    activeSchoolInfo.address,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="about-page">
      <PageHeader
        title={activeSchoolInfo.name ? `About ${activeSchoolInfo.name}` : 'About Us'}
        subtitle={pageSubtitle}
        currentLabel="About Us"
      />

      {/* 1. History & Educational Philosophy */}
      {(activeAbout.history || activeAbout.philosophy) && (
        <section className="section section-alt">
          <div className="container about-intro-grid">
            {activeAbout.history && (
              <div className="about-history-block">
                <span className="about-kicker">Our Story</span>
                <SectionTitle
                  align="left"
                  title="History & Background"
                  subtitle={activeAbout.history}
                />
              </div>
            )}

            {activeAbout.philosophy && (
              <div className="card about-philosophy-card">
                <div className="about-icon-badge">
                  <BookOpenCheck size={19} />
                </div>
                <h3>Educational Philosophy</h3>
                <p>{activeAbout.philosophy}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Vision & Mission */}
      {(activeAbout.vision || activeAbout.mission) && (
        <section className="section">
          <div className="container grid-2">
            {activeAbout.vision && (
              <div className="card about-vm-card">
                <div className="about-vm-header">
                  <div className="about-icon-badge">
                    <Target size={20} />
                  </div>
                  <h3>Our Vision</h3>
                </div>
                <p>{activeAbout.vision}</p>
              </div>
            )}

            {activeAbout.mission && (
              <div className="card about-vm-card mission">
                <div className="about-vm-header">
                  <div className="about-icon-badge accent">
                    <Compass size={20} />
                  </div>
                  <h3>Our Mission</h3>
                </div>
                <p>{activeAbout.mission}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Core Values */}
      {activeAbout.coreValues.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <SectionTitle
              title="Our Core Values"
              subtitle="Principles that shape daily classroom life, relationships, and student character."
            />
            <div className="grid-4">
              {activeAbout.coreValues.map((val, idx) => (
                <div key={idx} className="card card-hover about-value-card">
                  <span className="about-value-index">0{idx + 1}</span>
                  {val.title && <h3>{val.title}</h3>}
                  {val.description && <p>{val.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. School Leadership & Achievements */}
      {(activeAbout.leadership.length > 0 || activeAbout.achievements.length > 0) && (
        <section className="section">
          <div className="container">
            <SectionTitle
              title="School Leadership & Key Milestones"
              subtitle={
                activeSchoolInfo.address
                  ? `Committed guidance and steady progress for learners in ${activeSchoolInfo.address}.`
                  : ''
              }
            />

            {activeAbout.leadership.length > 0 && (
              <div className="grid-2 about-leaders-grid">
                {activeAbout.leadership.map((leader, idx) => (
                  <div key={idx} className="card about-leader-card">
                    <div className="about-leader-top">
                      <div className="about-icon-badge sm">
                        <Users size={16} />
                      </div>
                      <div>
                        {leader.name && <h3>{leader.name}</h3>}
                        {leader.role && <span className="about-leader-role">{leader.role}</span>}
                      </div>
                    </div>
                    {leader.message && (
                      <blockquote className="about-leader-quote">
                        &ldquo;{leader.message}&rdquo;
                      </blockquote>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeAbout.achievements.length > 0 && (
              <div className="card about-achievements-card">
                <div className="about-achievements-header">
                  <div className="about-icon-badge accent sm">
                    <Award size={18} />
                  </div>
                  <h3>School Highlights &amp; Achievements</h3>
                </div>
                <ul className="about-achievements-list">
                  {activeAbout.achievements.map((ach, idx) => (
                    <li key={idx}>
                      <CheckCircle2
                        size={16}
                        color="var(--color-primary)"
                        className="about-achievement-icon"
                      />
                      <span>{ach}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Next-Step Callout */}
      <section className="section section-alt">
        <div className="container">
          <div className="about-cta-bar">
            <div>
              <h3>Explore Our Programs &amp; Campus</h3>
              <p>
                Discover our Nursery and Primary curriculum or schedule a visit with our admissions office.
              </p>
            </div>
            <div className="about-cta-actions">
              <Link to="/academics" className="btn btn-primary btn-sm">
                Explore Academics <ArrowRight size={15} />
              </Link>
              <Link to="/admissions" className="btn btn-outline btn-sm">
                Admissions Info
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}