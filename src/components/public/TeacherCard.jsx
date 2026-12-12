import { Award } from 'lucide-react';
import './TeacherCard.css';

export default function TeacherCard({ teacher }) {
  return (
    <article className="card card-hover teacher-card">
      <div className="teacher-photo-wrap">
        <img
          src={
            teacher.photo ||
            'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80'
          }
          alt={teacher.name}
          loading="lazy"
        />
      </div>
      <div className="teacher-body">
        <h3 className="teacher-name">{teacher.name}</h3>
        <div className="teacher-role">{teacher.role}</div>
        {teacher.qualification && (
          <div className="teacher-qual">
            <Award size={15} color="var(--color-primary)" />
            <span>{teacher.qualification}</span>
          </div>
        )}
        <p className="teacher-bio">{teacher.bio}</p>
      </div>
    </article>
  );
}