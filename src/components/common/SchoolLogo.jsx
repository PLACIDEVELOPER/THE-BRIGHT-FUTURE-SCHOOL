import { Link } from 'react-router-dom';
import bfsLogo from '../../assets/images/logo.jpeg';

export default function SchoolLogo({ compact = false, lightText = false }) {
  return (
    <Link
      to="/"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.75rem',
        textDecoration: 'none',
      }}
    >
      <img
        src={bfsLogo}
        alt="The Bright Future School Logo"
        style={{
          width: compact ? '44px' : '54px',
          height: compact ? '44px' : '54px',
          borderRadius: '50%',
          objectFit: 'cover',
          backgroundColor: '#ffffff',
          border: '2px solid var(--color-accent)',
          flexShrink: 0,
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span
          style={{
            fontFamily: 'var(--font-heading)',
            fontWeight: 800,
            fontSize: compact ? '1rem' : '1.12rem',
            lineHeight: 1.15,
            color: lightText ? '#ffffff' : 'var(--color-primary)',
            letterSpacing: '-0.01em',
          }}
        >
          THE BRIGHT FUTURE SCHOOL
        </span>
        <span
          style={{
            fontSize: '0.74rem',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: lightText ? 'var(--color-accent-bright)' : 'var(--color-warning)',
          }}
        >
          Giving Hope For Success
        </span>
      </div>
    </Link>
  );
}