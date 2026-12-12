import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X, Phone, Mail, MapPin } from 'lucide-react';
import SchoolLogo from '../common/SchoolLogo';
import './Navbar.css';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Academics', to: '/academics' },
  { label: 'Admissions', to: '/admissions' },
  { label: 'Staff & Teachers', to: '/teachers' },
  { label: 'Facilities', to: '/facilities' },
  { label: 'News & Events', to: '/news-events' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
];

export default function Navbar({ schoolInfo }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-group">
            <span className="topbar-item">
              <MapPin size={13} color="#FACC15" />
              {schoolInfo.address}
            </span>
            <span className="topbar-item">
              <Phone size={13} color="#FACC15" />
              {schoolInfo.phone}
            </span>
          </div>
          <div className="topbar-group">
            <span className="topbar-item">
              <Mail size={13} color="#FACC15" />
              {schoolInfo.email}
            </span>
          </div>
        </div>
      </div>

      <header className="navbar">
        <div className="container navbar-inner">
          <SchoolLogo compact />

          <nav aria-label="Main Navigation">
            <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={closeMenu}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li className="nav-mobile-cta">
                <Link
                  to="/admissions"
                  onClick={closeMenu}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%' }}
                >
                  Register Your Child for Better Future Now
                </Link>
              </li>
            </ul>
          </nav>

          <div className="nav-actions">
            <Link to="/admissions" className="btn btn-primary btn-sm nav-cta-desktop">
              Register Your Child for Better Future Now
            </Link>
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}