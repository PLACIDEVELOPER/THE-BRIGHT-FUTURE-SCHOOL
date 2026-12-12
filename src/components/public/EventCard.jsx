import { Clock, MapPin } from 'lucide-react';
import './EventCard.css';

export default function EventCard({ event }) {
  return (
    <article className="card card-hover event-card">
      <div className="event-card-top">
        <div>
          <span className="badge badge-accent" style={{ marginBottom: '0.5rem' }}>
            Upcoming Event
          </span>
          <h3 className="event-card-title">{event.title}</h3>
        </div>
        <div className="event-date-pill">
          <span>{event.date}</span>
        </div>
      </div>

      <p className="event-card-desc">{event.description}</p>

      <div className="event-card-details">
        {event.time && (
          <span className="event-detail-row">
            <Clock size={15} color="var(--color-primary)" />
            {event.time}
          </span>
        )}
        {event.location && (
          <span className="event-detail-row">
            <MapPin size={15} color="var(--color-accent)" />
            {event.location}
          </span>
        )}
      </div>
    </article>
  );
}