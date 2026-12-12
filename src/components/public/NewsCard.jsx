import { Link } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';
import './NewsCard.css';

export default function NewsCard({ item }) {
  return (
    <article className="card card-hover news-card">
      <div className="news-card-media">
        <img
          src={
            item.image ||
            'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=80'
          }
          alt={item.title}
          loading="lazy"
        />
      </div>
      <div className="news-card-body">
        <div className="news-card-meta">
          <span className="badge badge-primary">{item.category || 'School News'}</span>
          <span className="news-card-date">
            <Calendar size={14} />
            {item.date}
          </span>
        </div>
        <h3 className="news-card-title">{item.title}</h3>
        <p className="news-card-summary">{item.summary}</p>
        <Link to="/news-events" className="news-card-link">
          Read More <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}