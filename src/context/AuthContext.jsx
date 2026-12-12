import { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { auth, db } from '../firebase/config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (!user) {
        setAdminProfile(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);

      const fallbackProfile = {
        email: user.email,
        name: user.displayName || 'School Administrator',
        role: 'admin',
      };

      // Safety timer so a slow or blocked RTDB read never spins forever
      const timeoutId = setTimeout(() => {
        setAdminProfile((prev) => prev || fallbackProfile);
        setAuthLoading(false);
      }, 4000);

      try {
        const adminSnap = await get(ref(db, `admins/${user.uid}`));
        clearTimeout(timeoutId);
        if (adminSnap.exists()) {
          setAdminProfile({ ...fallbackProfile, ...adminSnap.val() });
        } else {
          setAdminProfile(fallbackProfile);
        }
      } catch (err) {
        clearTimeout(timeoutId);
        console.error('Admin profile lookup error:', err);
        setAdminProfile(fallbackProfile);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const loginAdmin = (email, password) => {
    return signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const logoutAdmin = () => {
    return signOut(auth);
  };

  const value = {
    currentUser,
    adminProfile,
    authLoading,
    isAuthenticated: Boolean(currentUser),
    loginAdmin,
    logoutAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}