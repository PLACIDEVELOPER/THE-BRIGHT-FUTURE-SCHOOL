import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  School,
  Info,
  Home,
  Megaphone,
  CalendarDays,
  Users,
  Briefcase,
  Building2,
  Images,
  BookOpen,
  FileText,
  MessageSquareQuote,
  Mail,
  Settings,
  UserCheck,
  ExternalLink,
} from 'lucide-react';
import SchoolLogo from '../common/SchoolLogo';
import './AdminSidebar.css';

export const ADMIN_NAV_ITEMS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'School Info', to: '/admin/school-info', icon: School },
  { label: 'About Us', to: '/admin/about', icon: Info },
  { label: 'Homepage Content', to: '/admin/homepage', icon: Home },
  { label: 'Announcements & News', to: '/admin/news', icon: Megaphone },
  { label: 'Upcoming Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Staff', to: '/admin/staff', icon: Briefcase },
  { label: 'Teachers', to: '/admin/teachers', icon: Users },
  { label: 'Facilities', to: '/admin/facilities', icon: Building2 },
  { label: 'Gallery', to: '/admin/gallery', icon: Images },
  { label: 'Academic Programs', to: '/admin/academics', icon: BookOpen },
  { label: 'Admissions Info', to: '/admin/admissions', icon: FileText },
  { label: 'Testimonials', to: '/admin/testimonials', icon: MessageSquareQuote },
  { label: 'Messages & Inquiries', to: '/admin/messages', icon: Mail },
  { label: 'Website Settings', to: '/admin/settings', icon: Settings },
  { label: 'Admin Profile', to: '/admin/profile', icon: UserCheck },
];

export default function AdminSidebar({ open, onClose }) {
  return (
    <aside className={`admin-sidebar ${open ? 'open' : ''}`} aria-label="Admin Navigation">
      <div className="admin-sidebar-header">
        <SchoolLogo compact lightText />
      </div>

      <ul className="admin-nav-list">
        {ADMIN_NAV_ITEMS.map((item) => {
          const IconComp = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
              >
                <IconComp size={17} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>

      <div className="admin-sidebar-footer">
        <Link
          to="/"
          onClick={onClose}
          className="btn btn-white btn-sm admin-public-site-btn"
        >
          <span>View Public Site</span>
          <ExternalLink size={15} />
        </Link>
      </div>
    </aside>
  );
}