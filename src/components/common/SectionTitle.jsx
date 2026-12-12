import './SectionTitle.css';

export default function SectionTitle({ title, subtitle, align = 'center' }) {
  return (
    <div className={`section-header ${align}`}>
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
}