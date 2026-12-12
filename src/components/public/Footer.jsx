import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import SchoolLogo from '../common/SchoolLogo';
import './Footer.css';

function resolveText(value, fallback = '') {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim() || fallback;
  if (!value || typeof value !== 'object') return fallback;

  if (typeof value.motto === 'string' && value.motto.trim()) return value.motto.trim();
  if (typeof value.tagline === 'string' && value.tagline.trim()) return value.tagline.trim();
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

export default function Footer({ schoolInfo = {} }) {
  const currentYear = new Date().getFullYear();
  const info = schoolInfo && typeof schoolInfo === 'object' ? schoolInfo : {};

  const tagline = resolveText(info.tagline);
  const address = resolveText(info.address, 'Musanze District');
  const phone = resolveText(info.phone);
  const email = resolveText(info.email);
  const hours = resolveText(info.hours);
  const name = resolveText(info.name, 'The Bright Future School');
  const shortName = resolveText(info.shortName, 'TBFS');
  const motto = resolveText(info.motto, 'Giving Hope For Success');

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <SchoolLogo lightText />
            <p className="footer-desc">
              {tagline ? `${tagline} ` : ''}
              Serving families across {address} with care, discipline, and academic excellence.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/academics">Academics</Link></li>
              <li><Link to="/admissions">Admissions</Link></li>
              <li><Link to="/teachers">Our Teachers</Link></li>
              <li><Link to="/facilities">School Facilities</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">School Updates</h4>
            <ul className="footer-links">
              <li><Link to="/news-events">News & Events</Link></li>
              <li><Link to="/gallery">Photo Gallery</Link></li>
              <li><Link to="/contact">Contact & Location</Link></li>
              <li><Link to="/admissions">Enrollment Process</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Contact Information</h4>
            <ul className="footer-contact-list">
              <li className="footer-contact-item">
                <MapPin size={17} color="#FACC15" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{address}</span>
              </li>
              <li className="footer-contact-item">
                <Phone size={17} color="#FACC15" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{phone}</span>
              </li>
              <li className="footer-contact-item">
                <Mail size={17} color="#FACC15" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{email}</span>
              </li>
              <li className="footer-contact-item">
                <Clock size={17} color="#FACC15" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {currentYear} {name} ({shortName}). All rights reserved. — &ldquo;{motto}&rdquo;
          </p>
          <Link to="/admin/login" className="footer-admin-link">
            Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}