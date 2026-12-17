import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  listUserSavedRuns,
  loadOrCreateUserProfile,
  removeUserSavedRun,
  saveUserAcousticRun,
  type FocusArea,
  type SavedAcousticRun,
  type UserProfile,
} from '../lib/firebase';
import type { AcousticFeatures, ClassificationResult } from '../lib/acousticClassifier';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  savedRuns: SavedAcousticRun[];
  loadingRuns: boolean;
  signInWithGoogle: (focusArea?: FocusArea) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    displayName: string,
    email: string,
    password: string,
    focusArea: FocusArea
  ) => Promise<{ verificationSent: boolean }>;
  logOut: () => Promise<void>;
  saveRun: (
    label: string,
    features: AcousticFeatures,
    result: ClassificationResult
  ) => Promise<void>;
  deleteRun: (runId: string) => Promise<void>;
  refreshRuns: () => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedRuns, setSavedRuns] = useState<SavedAcousticRun[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(false);

  const loadAccountData = useCallback(async (u: User) => {
    if (!u.emailVerified) {
      setProfile(null);
      setSavedRuns([]);
      return;
    }
    setLoadingRuns(true);
    try {
      const prof = await loadOrCreateUserProfile(u);
      setProfile(prof);
      const runs = await listUserSavedRuns(u);
      setSavedRuns(runs);
    } finally {
      setLoadingRuns(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await loadAccountData(nextUser);
        } catch (err) {
          console.error('Failed loading user workspace data:', err);
        }
      } else {
        setProfile(null);
        setSavedRuns([]);
      }
    });
    return unsubscribe;
  }, [loadAccountData]);

  const signInWithGoogle = async (focusArea: FocusArea = 'researcher') => {
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await loadOrCreateUserProfile(cred.user, focusArea);
    setProfile(prof);
    const runs = await listUserSavedRuns(cred.user);
    setSavedRuns(runs);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (cred.user.emailVerified) {
      await loadAccountData(cred.user);
    }
  };

  const signUpWithEmail = async (
    displayName: string,
    email: string,
    password: string,
    focusArea: FocusArea
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
    if (cred.user.emailVerified) {
      const prof = await loadOrCreateUserProfile(cred.user, focusArea, displayName);
      setProfile(prof);
      return { verificationSent: false };
    }
    let verificationSent = false;
    try {
      await sendEmailVerification(cred.user);
      verificationSent = true;
    } catch (err) {
      console.warn('Verification email could not be sent immediately:', err);
    }
    return { verificationSent };
  };

  const logOut = async () => {
    await signOut(auth);
    setProfile(null);
    setSavedRuns([]);
  };

  const saveRun = async (
    label: string,
    features: AcousticFeatures,
    result: ClassificationResult
  ) => {
    if (!user) {
      throw new Error('Please log in to save classification runs.');
    }
    await saveUserAcousticRun(user, label, features, result);
    const runs = await listUserSavedRuns(user);
    setSavedRuns(runs);
  };

  const deleteRun = async (runId: string) => {
    if (!user) return;
    await removeUserSavedRun(user, runId);
    setSavedRuns((prev) => prev.filter((r) => r.id !== runId));
  };

  const refreshRuns = async () => {
    if (!user) return;
    await loadAccountData(user);
  };

  const resendVerification = async () => {
    if (!auth.currentUser || auth.currentUser.emailVerified) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthUser = async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed.emailVerified) {
      await loadAccountData(refreshed);
      return true;
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        savedRuns,
        loadingRuns,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        logOut,
        saveRun,
        deleteRun,
        refreshRuns,
        resendVerification,
        refreshAuthUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
