export default function LoadingSpinner({ message = 'Loading...', fullScreen = false }) {
  const wrapperStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
    padding: fullScreen ? '0' : '3.5rem 1rem',
    minHeight: fullScreen ? '100vh' : '220px',
    width: '100%',
  };

  return (
    <div style={wrapperStyle} role="status" aria-live="polite">
      <div className="spinner-ring" />
      <p style={{ color: 'var(--color-text-secondary)', fontWeight: 500, fontSize: '0.95rem' }}>
        {message}
      </p>
    </div>
  );
}