import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import { CheckCircle2, BookOpen, ArrowRight, Layers } from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import './Academics.css';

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
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([id, item]) =>
      item && typeof item === 'object' ? { id, ...item } : item
    );
  }
  return [];
}

export default function Academics({ schoolInfo = null, academics = [] }) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveAcademics, setLiveAcademics] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('All');

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Academics schoolInfo listener error:', err)
    );

    const unsubAcademics = onValue(
      ref(db, 'academics'),
      (snap) => {
        if (!snap.exists()) {
          setLiveAcademics([]);
          return;
        }
        setLiveAcademics(normalizeArray(snap.val()));
      },
      (err) => console.error('Academics data listener error:', err)
    );

    return () => {
      unsubInfo();
      unsubAcademics();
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

  const activePrograms = useMemo(() => {
    const rawList = Array.isArray(liveAcademics)
      ? liveAcademics
      : normalizeArray(academics);

    return rawList
      .filter((item) => item && item.published !== false)
      .map((prog, idx) => {
        const highlights = normalizeArray(prog.highlights)
          .map((h) => resolveCleanString(typeof h === 'string' ? h : h?.title || h?.text))
          .filter(Boolean);

        return {
          id: prog.id || `program-${idx}`,
          level: resolveCleanString(prog.level),
          ageGroup: resolveCleanString(prog.ageGroup),
          title: resolveCleanString(prog.title),
          description: resolveCleanString(prog.description),
          highlights,
          assessment: resolveCleanString(prog.assessment),
        };
      })
      .filter((prog) => prog.title || prog.description);
  }, [liveAcademics, academics]);

  const availableLevels = useMemo(() => {
    const levels = Array.from(
      new Set(activePrograms.map((p) => p.level).filter(Boolean))
    );
    return levels.length > 1 ? ['All', ...levels] : [];
  }, [activePrograms]);

  const filteredPrograms = useMemo(() => {
    if (selectedLevel === 'All') return activePrograms;
    return activePrograms.filter(
      (p) => p.level.toLowerCase() === selectedLevel.toLowerCase()
    );
  }, [activePrograms, selectedLevel]);

  const pageSubtitle = [
    activeSchoolInfo.name ? `Nursery & Primary Programs at ${activeSchoolInfo.name}` : '',
    activeSchoolInfo.address,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="academics-page">
      <PageHeader
        title="Academics & Learning Programs"
        subtitle={pageSubtitle}
        currentLabel="Academics"
      />

      <section className="section section-alt">
        <div className="container">
          <div className="academics-header-row">
            <SectionTitle
              align="left"
              title="Structured Progression From Nursery to Primary"
              subtitle="Clear learning objectives, supportive teaching methodology, and regular assessment at every stage."
            />

            {availableLevels.length > 0 && (
              <div className="academics-filter-tabs" role="tablist" aria-label="Filter academic level">
                {availableLevels.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    role="tab"
                    aria-selected={selectedLevel === lvl}
                    className={`academics-tab-btn ${selectedLevel === lvl ? 'active' : ''}`}
                    onClick={() => setSelectedLevel(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredPrograms.length > 0 ? (
            <div className="grid-3">
              {filteredPrograms.map((prog, idx) => {
                const isPrimaryLevel = prog.level.toLowerCase().includes('primary');
                return (
                  <article
                    key={prog.id}
                    className={`card card-hover academic-card ${isPrimaryLevel ? 'primary-accent' : ''}`}
                  >
                    <div className="academic-card-top">
                      <div className="academic-meta-bar">
                        {prog.level && (
                          <span className={`badge ${isPrimaryLevel ? 'badge-accent' : 'badge-primary'}`}>
                            <Layers size={12} /> {prog.level}
                          </span>
                        )}
                        {prog.ageGroup && (
                          <span className="academic-age-pill">{prog.ageGroup}</span>
                        )}
                      </div>

                      {prog.title && <h3 className="academic-card-title">{prog.title}</h3>}

                      {prog.description && (
                        <p className="academic-card-desc">{prog.description}</p>
                      )}

                      {prog.highlights.length > 0 && (
                        <ul className="academic-highlights">
                          {prog.highlights.map((item, itemIdx) => (
                            <li key={itemIdx}>
                              <CheckCircle2
                                size={16}
                                color="var(--color-primary)"
                                className="academic-check-icon"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {prog.assessment && (
                      <div className="academic-assessment">
                        <strong>
                          <BookOpen size={14} /> Assessment &amp; Progress
                        </strong>
                        <p>{prog.assessment}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card academics-empty-state">
              <p>Academic program details will be published here shortly.</p>
            </div>
          )}
        </div>
      </section>

      {/* Next-Step Callout */}
      <section className="section">
        <div className="container">
          <div className="academics-cta-bar">
            <div>
              <h3>Ready to Enroll Your Child?</h3>
              <p>
                Review admission requirements or connect with our teachers and campus team.
              </p>
            </div>
            <div className="academics-cta-actions">
              <Link to="/admissions" className="btn btn-primary btn-sm">
                Start Application <ArrowRight size={15} />
              </Link>
              <Link to="/teachers" className="btn btn-outline btn-sm">
                Meet Our Teachers
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}