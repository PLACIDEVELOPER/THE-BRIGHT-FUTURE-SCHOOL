import { Outlet } from 'react-router-dom';
import Navbar from '../components/public/Navbar';
import Footer from '../components/public/Footer';
import { DEFAULT_SCHOOL_INFO } from '../utils/defaultSchoolData';

export default function PublicLayout({ schoolInfo = DEFAULT_SCHOOL_INFO }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar schoolInfo={schoolInfo} />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer schoolInfo={schoolInfo} />
    </div>
  );
}