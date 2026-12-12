import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import { X, Building2, ArrowRight } from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import './Facilities.css';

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

function normalizeArray(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([id, item]) =>
      item && typeof item === 'object' ? { id, ...item } : item
    );
  }
  return [];
}

function normalizeFacility(item, index) {
  const data = item && typeof item === 'object' ? item : {};
  const image = resolveCleanString(
    data.image || data.imageUrl || data.coverImage || data.url || ''
  );
  return {
    ...data,
    id: data.id || `facility-${index}`,
    name: resolveCleanString(data.name || data.title),
    category: resolveCleanString(data.category),
    description: resolveCleanString(data.description || data.summary),
    image,
    published: data.published !== false,
  };
}

export default function Facilities({ schoolInfo = null, facilities = [] }) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveFacilities, setLiveFacilities] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedFacility, setSelectedFacility] = useState(null);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Facilities schoolInfo listener error:', err)
    );

    const unsubFacilities = onValue(
      ref(db, 'facilities'),
      (snap) => {
        if (!snap.exists()) {
          setLiveFacilities([]);
          return;
        }
        setLiveFacilities(normalizeArray(snap.val()));
      },
      (err) => console.error('Facilities data listener error:', err)
    );

    return () => {
      unsubInfo();
      unsubFacilities();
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

  const activeFacilities = useMemo(() => {
    const sourceList = Array.isArray(liveFacilities)
      ? liveFacilities
      : normalizeArray(facilities);

    return sourceList
      .map((item, idx) => normalizeFacility(item, idx))
      .filter(
        (fac) =>
          fac.published !== false &&
          Boolean(fac.name || fac.description || fac.image)
      );
  }, [liveFacilities, facilities]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(activeFacilities.map((f) => f.category).filter(Boolean))
    );
    return unique.length > 1 ? ['All', ...unique] : [];
  }, [activeFacilities]);

  const filteredFacilities = useMemo(() => {
    if (selectedCategory === 'All') return activeFacilities;
    return activeFacilities.filter(
      (f) => f.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [activeFacilities, selectedCategory]);

  const pageSubtitle = [
    activeSchoolInfo.name ? `Learning & campus spaces at ${activeSchoolInfo.name}` : '',
    activeSchoolInfo.address,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="facilities-page">
      <PageHeader
        title="School Facilities & Environment"
        subtitle={pageSubtitle}
        currentLabel="Facilities"
      />

      <section className="section section-alt">
        <div className="container">
          <div className="facilities-header-row">
            <SectionTitle
              align="left"
              title="Spaces Built for Learning & Care"
              subtitle="Structured classrooms, learning resources, play spaces, and clean campus facilities."
            />

            {categories.length > 0 && (
              <div className="facilities-filter-tabs" role="tablist" aria-label="Filter facilities">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat}
                    className={`facilities-tab-btn ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredFacilities.length > 0 ? (
            <div className="grid-3">
              {filteredFacilities.map((fac) => (
                <article
                  key={fac.id}
                  role="button"
                  tabIndex={0}
                  className="card card-hover facility-card"
                  onClick={() => setSelectedFacility(fac)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedFacility(fac);
                    }
                  }}
                >
                  {fac.image && (
                    <div className="facility-img">
                      <img src={fac.image} alt={fac.name || 'School Facility'} loading="lazy" />
                    </div>
                  )}

                  <div className="facility-body">
                    {fac.category && (
                      <span className="badge badge-primary facility-badge">
                        <Building2 size={12} /> {fac.category}
                      </span>
                    )}
                    {fac.name && <h3>{fac.name}</h3>}
                    {fac.description && <p>{fac.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card facilities-empty-state">
              <p>Facility details will appear here once added in the database under /facilities.</p>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="facilities-cta-bar">
            <div>
              <h3>Want to Tour Our Campus?</h3>
              <p>
                Connect with our admissions team or reach out to schedule a school visit.
              </p>
            </div>
            <div className="facilities-cta-actions">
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

      {selectedFacility && (
        <div
          className="facility-modal-backdrop"
          onClick={() => setSelectedFacility(null)}
        >
          <div
            className="card facility-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="facility-modal-header">
              <div>
                {selectedFacility.category && (
                  <span className="badge badge-primary facility-modal-badge">
                    {selectedFacility.category}
                  </span>
                )}
                {selectedFacility.name && <h3>{selectedFacility.name}</h3>}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedFacility(null)}
              >
                <X size={15} /> Close
              </button>
            </div>

            {selectedFacility.image && (
              <img
                src={selectedFacility.image}
                alt={selectedFacility.name || 'School Facility'}
                className="facility-modal-image"
              />
            )}

            {selectedFacility.description && (
              <p className="facility-modal-desc">{selectedFacility.description}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}