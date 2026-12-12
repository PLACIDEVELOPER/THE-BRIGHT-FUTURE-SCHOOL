import './GalleryCard.css';

export default function GalleryCard({ item }) {
  return (
    <div className="gallery-card">
      <img src={item.imageUrl} alt={item.title} loading="lazy" />
      <div className="gallery-card-overlay">
        <span className="gallery-card-cat">{item.category || 'Campus Life'}</span>
        <h4 className="gallery-card-title">{item.title}</h4>
      </div>
    </div>
  );
}