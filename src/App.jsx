import { Routes, Route } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { SchoolProvider, useSchoolData } from './context/SchoolContext';
import { AuthProvider } from './context/AuthContext';
import { submitContactOrAdmission } from './services/firebaseService';
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

import Home from './pages/public/Home';
import About from './pages/public/About';
import Academics from './pages/public/Academics';
import Admissions from './pages/public/Admissions';
import Teachers from './pages/public/Teachers';
import Facilities from './pages/public/Facilities';
import NewsEvents from './pages/public/NewsEvents';
import Gallery from './pages/public/Gallery';
import Contact from './pages/public/Contact';

import AdminLogin from './pages/admin/AdminLogin';
import DashboardOverview from './pages/admin/DashboardOverview';
import ManageSchoolInfo from './pages/admin/ManageSchoolInfo';
import ManageAbout from './pages/admin/ManageAbout';
import ManageHomepage from './pages/admin/ManageHomepage';
import ManageNews from './pages/admin/ManageNews';
import ManageEvents from './pages/admin/ManageEvents';
import ManageStaff from './pages/admin/ManageStaff';
import ManageTeachers from './pages/admin/ManageTeachers';
import ManageFacilities from './pages/admin/ManageFacilities';
import ManageGallery from './pages/admin/ManageGallery';
import ManageAcademics from './pages/admin/ManageAcademics';
import ManageAdmissions from './pages/admin/ManageAdmissions';
import ManageTestimonials from './pages/admin/ManageTestimonials';
import ManageMessages from './pages/admin/ManageMessages';
import ManageSettings from './pages/admin/ManageSettings';
import AdminProfile from './pages/admin/AdminProfile';

function AppRoutes() {
  const {
    schoolInfo,
    homepage,
    about,
    admissions,
    websiteSettings,
    announcements,
    news,
    events,
    staff,
    teachers,
    academics,
    facilities,
    gallery,
    testimonials,
  } = useSchoolData();

  const visibleAnnouncements =
    websiteSettings?.showAnnouncements !== false ? announcements : [];

  return (
    <Routes>
      {/* Public Website Routes */}
      <Route element={<PublicLayout schoolInfo={schoolInfo} />}>
        <Route
          path="/"
          element={
            <Home
              schoolInfo={schoolInfo}
              homepage={homepage}
              announcements={visibleAnnouncements}
              news={news}
              events={events}
              gallery={gallery}
              testimonials={testimonials}
            />
          }
        />
        <Route path="/about" element={<About schoolInfo={schoolInfo} aboutData={about} />} />
        <Route path="/academics" element={<Academics schoolInfo={schoolInfo} academics={academics} />} />
        <Route
          path="/admissions"
          element={
            <Admissions
              schoolInfo={schoolInfo}
              admissionsData={{
                ...admissions,
                openStatus: websiteSettings?.admissionsOpen ?? admissions?.openStatus,
                academicYear: websiteSettings?.academicYear || admissions?.academicYear,
              }}
              onSubmitInquiry={submitContactOrAdmission}
            />
          }
        />
        <Route
          path="/teachers"
          element={
            <Teachers
              schoolInfo={schoolInfo}
              staff={staff}
              teachers={teachers}
            />
          }
        />
        <Route path="/facilities" element={<Facilities schoolInfo={schoolInfo} facilities={facilities} />} />
        <Route
          path="/news-events"
          element={
            <NewsEvents
              schoolInfo={schoolInfo}
              announcements={visibleAnnouncements}
              news={news}
              events={events}
            />
          }
        />
        <Route path="/gallery" element={<Gallery schoolInfo={schoolInfo} gallery={gallery} />} />
        <Route
          path="/contact"
          element={<Contact schoolInfo={schoolInfo} onSubmitMessage={submitContactOrAdmission} />}
        />
      </Route>

      {/* Admin Login Route */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected Admin Dashboard Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardOverview />} />
        <Route path="school-info" element={<ManageSchoolInfo />} />
        <Route path="about" element={<ManageAbout />} />
        <Route path="homepage" element={<ManageHomepage />} />
        <Route path="news" element={<ManageNews />} />
        <Route path="events" element={<ManageEvents />} />
        <Route path="staff" element={<ManageStaff />} />
        <Route path="teachers" element={<ManageTeachers />} />
        <Route path="facilities" element={<ManageFacilities />} />
        <Route path="gallery" element={<ManageGallery />} />
        <Route path="academics" element={<ManageAcademics />} />
        <Route path="admissions" element={<ManageAdmissions />} />
        <Route path="testimonials" element={<ManageTestimonials />} />
        <Route path="messages" element={<ManageMessages />} />
        <Route path="settings" element={<ManageSettings />} />
        <Route path="profile" element={<AdminProfile />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SchoolProvider>
          <AppRoutes />
        </SchoolProvider>
      </AuthProvider>
    </ToastProvider>
  );
}