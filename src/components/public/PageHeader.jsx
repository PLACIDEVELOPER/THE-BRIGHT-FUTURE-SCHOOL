import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function PageHeader({ title, subtitle, currentLabel }) {
  return (
    <section
      style={{
        background: 'linear-gradient(125deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)',
        color: '#ffffff',
        padding: '3.5rem 0',
        borderBottom: '4px solid var(--color-accent)',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.85rem',
            color: 'rgba(255,255,255,0.78)',
            marginBottom: '0.75rem',
          }}
        >
          <Link to="/" style={{ color: 'var(--color-accent-bright)', fontWeight: 600 }}>
            Home
          </Link>
          <ChevronRight size={15} />
          <span>{currentLabel || title}</span>
        </div>
        <h1 style={{ color: '#ffffff', fontSize: 'clamp(1.9rem, 3.6vw, 2.75rem)', marginBottom: '0.55rem' }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ color: 'rgba(255,255,255,0.88)', maxWidth: '680px', fontSize: '1.03rem' }}>
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}