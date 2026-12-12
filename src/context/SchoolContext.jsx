import { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';
import { useRealtimeObject, useRealtimeList } from '../hooks/useRealtimeData';
import {
  DEFAULT_SCHOOL_INFO,
  DEFAULT_HOMEPAGE,
  DEFAULT_ABOUT_DATA,
  DEFAULT_ADMISSIONS_DATA,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_NEWS,
  DEFAULT_EVENTS,
  DEFAULT_TEACHERS,
  DEFAULT_ACADEMICS,
  DEFAULT_FACILITIES,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_TESTIMONIALS,
} from '../utils/defaultSchoolData';

const SchoolContext = createContext(null);

export function SchoolProvider({ children }) {
  const { user } = useAuth();

  const schoolInfo = useRealtimeObject('schoolInfo', DEFAULT_SCHOOL_INFO);
  const homepage = useRealtimeObject('homepage', DEFAULT_HOMEPAGE);
  const about = useRealtimeObject('about', DEFAULT_ABOUT_DATA);
  const admissions = useRealtimeObject('admissions', DEFAULT_ADMISSIONS_DATA);
  const websiteSettings = useRealtimeObject('websiteSettings', {
    admissionsOpen: true,
    academicYear: '2026–2027',
    showAnnouncements: true,
  });

  // Published views for public website
  const announcements = useRealtimeList('announcements', DEFAULT_ANNOUNCEMENTS, { onlyPublished: true });
  const news = useRealtimeList('news', DEFAULT_NEWS, { onlyPublished: true });
  const events = useRealtimeList('events', DEFAULT_EVENTS, { onlyPublished: true });
  const staff = useRealtimeList('staff', [], { onlyPublished: true });
  const teachers = useRealtimeList('teachers', DEFAULT_TEACHERS, { onlyPublished: true });
  const academics = useRealtimeList('academics', DEFAULT_ACADEMICS);
  const facilities = useRealtimeList('facilities', DEFAULT_FACILITIES);
  const gallery = useRealtimeList('gallery', DEFAULT_GALLERY_ITEMS, { onlyPublished: true });
  const testimonials = useRealtimeList('testimonials', DEFAULT_TESTIMONIALS, { onlyPublished: true });

  // Unfiltered lists for Admin Dashboard management
  const allAnnouncements = useRealtimeList('announcements', []);
  const allNews = useRealtimeList('news', []);
  const allEvents = useRealtimeList('events', []);
  const allStaff = useRealtimeList(user ? 'staff' : null, []);
  const allTeachers = useRealtimeList('teachers', []);
  const allGallery = useRealtimeList('gallery', []);
  const allTestimonials = useRealtimeList('testimonials', []);
  const contactMessages = useRealtimeList(user ? 'contactMessages' : null, []);

  const value = {
    schoolInfo: schoolInfo.data,
    homepage: homepage.data,
    about: about.data,
    admissions: admissions.data,
    websiteSettings: websiteSettings.data,
    announcements: announcements.items,
    news: news.items,
    events: events.items,
    staff: staff.items,
    teachers: teachers.items,
    academics: academics.items,
    facilities: facilities.items,
    gallery: gallery.items,
    testimonials: testimonials.items,
    // Admin full lists
    allAnnouncements: allAnnouncements.items,
    allNews: allNews.items,
    allEvents: allEvents.items,
    allStaff: allStaff.items,
    allTeachers: allTeachers.items,
    allGallery: allGallery.items,
    allTestimonials: allTestimonials.items,
    contactMessages: contactMessages.items,
    isLoading: schoolInfo.loading || homepage.loading || about.loading,
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}

export function useSchoolData() {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchoolData must be used within a SchoolProvider');
  }
  return ctx;
}