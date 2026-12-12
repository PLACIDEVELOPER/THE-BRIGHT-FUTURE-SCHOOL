import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import './HeroSection.css';

const FALLBACK_SLIDES = [
  'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1600&q=85',
  'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1600&q=85',
  'https://images.unsplash.com/photo-1588072432836-e10032774350?auto=format&fit=crop&w=1600&q=85',
  'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1600&q=85',
];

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

function resolveImageUrl(entry) {
  if (typeof entry === 'string') return entry.trim();
  if (!entry || typeof entry !== 'object') return '';
  return resolveText(entry.url || entry.imageUrl || entry.image || '');
}

export default function HeroSection({ data = {}, schoolInfo = {}, motto = '' }) {
  const safeData = data && typeof data === 'object' ? data : {};
  const safeInfo = schoolInfo && typeof schoolInfo === 'object' ? schoolInfo : {};

  const slides = useMemo(() => {
    if (Array.isArray(safeData.heroImages) && safeData.heroImages.length > 0) {
      const parsed = safeData.heroImages.map(resolveImageUrl).filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    if (safeData.heroImages && typeof safeData.heroImages === 'object') {
      const parsed = Object.values(safeData.heroImages).map(resolveImageUrl).filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    const primarySlide = resolveImageUrl(safeData.heroImage);
    if (primarySlide) {
      return [primarySlide, ...FALLBACK_SLIDES.slice(1)];
    }
    return FALLBACK_SLIDES;
  }, [safeData.heroImages, safeData.heroImage]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setCurrentIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return undefined;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5500);

    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const goPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const schoolName = resolveText(safeInfo.name, 'The Bright Future School');
  const schoolAddress = resolveText(safeInfo.address, 'Musanze District');
  const schoolMotto =
    resolveText(motto) ||
    resolveText(safeData.motto) ||
    resolveText(safeInfo.motto, 'Giving Hope For Success');

  const eyebrowText =
    resolveText(safeData.heroEyebrow) || `${schoolName} • ${schoolAddress}`;
  const heroTitle = resolveText(safeData.heroTitle, schoolName);
  const heroSubtitle =
    resolveText(safeData.heroSubtitle) ||
    schoolMotto ||
    'Giving Hope For Success';
  const primaryCtaText =
    resolveText(safeData.heroPrimaryCta, 'Register Your Child for Better Future Now');
  const secondaryCtaText =
    resolveText(safeData.heroSecondaryCta, 'Explore Academics');

  return (
    <section
      className="hero-section"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Background Image Slides */}
      <div className="hero-slides" aria-hidden="true">
        {slides.map((imgUrl, idx) => (
          <div
            key={`${imgUrl}-${idx}`}
            className={`hero-slide ${idx === currentIndex ? 'active' : ''}`}
            style={{ backgroundImage: `url("${imgUrl}")` }}
          />
        ))}
      </div>

      {/* Subtle Readability Gradient */}
      <div className="hero-overlay" aria-hidden="true" />

      {/* Foreground Content */}
      <div className="container hero-content-wrap">
        <div className="hero-grid animate-fade-in">
          <div>
            <div className="hero-badge">
              <MapPin size={15} />
              <span>{eyebrowText}</span>
            </div>

            <h1 className="hero-title">{heroTitle}</h1>

            <p className="hero-subtitle">{heroSubtitle}</p>

            <div className="hero-actions">
              <Link to="/admissions" className="btn btn-accent">
                {primaryCtaText}
                <ArrowRight size={18} />
              </Link>
              <Link to="/academics" className="btn btn-white">
                <BookOpen size={18} />
                {secondaryCtaText}
              </Link>
            </div>
          </div>

          <aside className="hero-side-card" aria-label="Educational Programs Overview">
            <h3>{schoolName}</h3>
            <p className="hero-side-motto">Motto: &ldquo;{schoolMotto}&rdquo;</p>

            <div className="hero-level-item">
              <strong>Nursery School</strong>
              <p>
                Play-based early learning, language readiness, motor skills, and gentle social care.
              </p>
            </div>

            <div className="hero-level-item">
              <strong>Primary School</strong>
              <p>
                Structured academic mastery in literacy, mathematics, science, and positive character.
              </p>
            </div>

            <div className="hero-level-item" style={{ paddingBottom: 0 }}>
              <Link
                to="/contact"
                style={{
                  color: 'var(--color-primary)',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                Visit Us in {schoolAddress} <ArrowRight size={15} />
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Slide Indicators & Arrows */}
      {slides.length > 1 && (
        <div className="hero-controls">
          <div className="container hero-controls-inner">
            <div className="hero-dots" role="tablist" aria-label="Hero background slides">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === currentIndex}
                  aria-label={`Show slide ${idx + 1}`}
                  className={`hero-dot ${idx === currentIndex ? 'active' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                />
              ))}
            </div>

            <div className="hero-arrows">
              <button
                type="button"
                className="hero-arrow-btn"
                onClick={goPrev}
                aria-label="Previous slide"
              >
                <ChevronLeft size={19} />
              </button>
              <button
                type="button"
                className="hero-arrow-btn"
                onClick={goNext}
                aria-label="Next slide"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}