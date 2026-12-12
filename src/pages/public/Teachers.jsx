import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import { X, GraduationCap, ArrowRight, Briefcase, Users } from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import TeacherCard from '../../components/public/TeacherCard';
import './Teachers.css';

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

function parseRtdbCollection(snapshot) {
  if (!snapshot || !snapshot.exists()) return [];
  const val = snapshot.val();
  if (Array.isArray(val)) {
    return val
      .map((item, idx) => (item ? { ...item, id: item.id || String(idx) } : null))
      .filter(Boolean);
  }
  if (val && typeof val === 'object') {
    return Object.entries(val).map(([id, item]) => ({
      ...(item && typeof item === 'object' ? item : {}),
      id,
    }));
  }
  return [];
}

function normalizePerson(item, index, defaultCategory = 'Staff') {
  const data = item && typeof item === 'object' ? item : {};
  const photo = resolveCleanString(
    data.photo || data.imageUrl || data.image || data.url || ''
  );
  const name = resolveCleanString(data.name || data.fullName);
  const role = resolveCleanString(data.role || data.position || data.title);
  const qualification = resolveCleanString(data.qualification || data.education);
  const bio = resolveCleanString(data.bio || data.description || data.message);
  const category = resolveCleanString(data.category || data.department || data.group, defaultCategory);

  return {
    ...data,
    id: data.id || `${defaultCategory.toLowerCase()}-${index}`,
    name,
    role,
    qualification,
    bio,
    category,
    photo,
    imageUrl: resolveCleanString(data.imageUrl) || photo,
    published: data.published !== false,
  };
}

export default function Teachers({
  schoolInfo = null,
  staff = [],
  teachers = [],
}) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveStaff, setLiveStaff] = useState(null);
  const [liveTeachers, setLiveTeachers] = useState(null);
  const [selectedPerson, setSelectedPerson] = useState(null);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Teachers schoolInfo listener error:', err)
    );

    const unsubStaff = onValue(
      ref(db, 'staff'),
      (snapshot) => {
        setLiveStaff(parseRtdbCollection(snapshot));
      },
      (err) => {
        console.error('Staff public read error:', err);
        setLiveStaff([]);
      }
    );

    const unsubTeachers = onValue(
      ref(db, 'teachers'),
      (snapshot) => {
        setLiveTeachers(parseRtdbCollection(snapshot));
      },
      (err) => {
        console.error('Teachers public read error:', err);
        setLiveTeachers([]);
      }
    );

    return () => {
      unsubInfo();
      unsubStaff();
      unsubTeachers();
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

  const visibleStaff = useMemo(() => {
    const sourceList = Array.isArray(liveStaff)
      ? liveStaff
      : Array.isArray(staff)
      ? staff
      : [];

    return sourceList
      .map((item, idx) => normalizePerson(item, idx, 'Staff'))
      .filter((person) => person.published !== false && (person.name || person.role || person.bio || person.photo));
  }, [liveStaff, staff]);

  const visibleTeachers = useMemo(() => {
    const sourceList = Array.isArray(liveTeachers)
      ? liveTeachers
      : Array.isArray(teachers)
      ? teachers
      : [];

    return sourceList
      .map((item, idx) => normalizePerson(item, idx, 'Teacher'))
      .filter((person) => person.published !== false && (person.name || person.role || person.bio || person.photo));
  }, [liveTeachers, teachers]);

  const pageSubtitle = [
    activeSchoolInfo.name
      ? `School staff and educators guiding learners at ${activeSchoolInfo.name}`
      : '',
    activeSchoolInfo.address,
  ]
    .filter(Boolean)
    .join(' — ');

  const renderPersonCard = (person) => (
    <div
      key={person.id}
      role="button"
      tabIndex={0}
      className="teacher-card-wrap"
      onClick={() => setSelectedPerson(person)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelectedPerson(person);
        }
      }}
    >
      <TeacherCard
        teacher={person}
        onSelect={() => setSelectedPerson(person)}
      />
    </div>
  );

  return (
    <div className="teachers-page">
      <PageHeader
        title="Staff & Teachers"
        subtitle={pageSubtitle}
        currentLabel="Staff & Teachers"
      />

      {/* First Section: School Staff & Administration */}
      <section className="section section-alt staff-first-section">
        <div className="container">
          <div className="staff-section-header">
            <SectionTitle
              align="left"
              title="School Staff & Administration"
              subtitle="Dedicated leadership, administration, and support staff keeping campus operations safe and organized."
            />
            <span className="staff-count-pill">
              <Briefcase size={14} />
              <span>{visibleStaff.length} {visibleStaff.length === 1 ? 'Staff Member' : 'Staff Members'}</span>
            </span>
          </div>

          {visibleStaff.length > 0 ? (
            <div className="grid-4">
              {visibleStaff.map(renderPersonCard)}
            </div>
          ) : (
            <div className="card teachers-empty-state">
              <p>School staff profiles will appear here once added in the database under /staff.</p>
            </div>
          )}
        </div>
      </section>

      {/* Second Section: Teaching & Mentorship Team */}
      <section className="section">
        <div className="container">
          <div className="staff-section-header">
            <SectionTitle
              align="left"
              title="Teaching & Mentorship Team"
              subtitle="Educators focused on clear instruction, patience, discipline, and student progress."
            />
            <span className="staff-count-pill accent">
              <Users size={14} />
              <span>{visibleTeachers.length} {visibleTeachers.length === 1 ? 'Teacher' : 'Teachers'}</span>
            </span>
          </div>

          {visibleTeachers.length > 0 ? (
            <div className="grid-4">
              {visibleTeachers.map(renderPersonCard)}
            </div>
          ) : (
            <div className="card teachers-empty-state">
              <p>Teacher profiles will appear here once added in the database under /teachers.</p>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Callout */}
      <section className="section section-alt">
        <div className="container">
          <div className="teachers-cta-bar">
            <div>
              <h3>Interested in Joining Our School?</h3>
              <p>
                Explore our academic programs or submit an admission inquiry for your child.
              </p>
            </div>
            <div className="teachers-cta-actions">
              <Link to="/admissions" className="btn btn-primary btn-sm">
                Admissions <ArrowRight size={15} />
              </Link>
              <Link to="/academics" className="btn btn-outline btn-sm">
                Academics
              </Link>
            </div>
          </div>
        </div>
      </section>

      {selectedPerson && (
        <div
          className="teacher-modal-backdrop"
          onClick={() => setSelectedPerson(null)}
        >
          <div
            className="card teacher-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="teacher-modal-header">
              <div>
                {selectedPerson.name && <h3>{selectedPerson.name}</h3>}
                <div className="teacher-modal-badges">
                  {selectedPerson.role && (
                    <span className="badge badge-primary teacher-role-badge">
                      {selectedPerson.role}
                    </span>
                  )}
                  {selectedPerson.category && (
                    <span className="badge badge-accent teacher-role-badge">
                      {selectedPerson.category}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedPerson(null)}
              >
                <X size={15} /> Close
              </button>
            </div>

            {selectedPerson.photo && (
              <img
                src={selectedPerson.photo}
                alt={selectedPerson.name || 'Team Member'}
                className="teacher-modal-photo"
              />
            )}

            {selectedPerson.qualification && (
              <p className="teacher-modal-qualification">
                <GraduationCap size={16} />
                <span>{selectedPerson.qualification}</span>
              </p>
            )}

            {selectedPerson.bio && (
              <p className="teacher-modal-bio">{selectedPerson.bio}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}