import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AcousticFeatures,
  ClassificationResult,
  DistanceClassId,
} from './acousticClassifier';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export type FocusArea = 'researcher' | 'student' | 'engineer';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  focusArea: FocusArea;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SavedAcousticRun {
  id: string;
  ownerId: string;
  label: string;
  frequencyKhz: number;
  snrDb: number;
  delaySpreadMs: number;
  dopplerHz: number;
  depthM: number;
  temperatureC: number;
  salinityPsu: number;
  seaState: number;
  predictedClass: DistanceClassId;
  estimatedDistanceKm: number;
  createdAt?: Timestamp | null;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function sanitizeText(val: string, fallback: string, maxLen: number): string {
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export async function loadOrCreateUserProfile(
  user: User,
  focusArea: FocusArea = 'researcher',
  displayNameOverride?: string
): Promise<UserProfile | null> {
  if (!user.emailVerified) {
    return null;
  }
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return data;
    }

    const cleanName = sanitizeText(
      displayNameOverride || user.displayName || user.email?.split('@')[0] || 'OceanPulse User',
      'OceanPulse User',
      80
    );
    const cleanEmail = sanitizeText(user.email || 'unknown@oceanpulse.app', 'unknown@oceanpulse.app', 160);
    const safeFocus: FocusArea =
      focusArea === 'student' || focusArea === 'engineer' ? focusArea : 'researcher';

    await setDoc(ref, {
      uid: user.uid,
      displayName: cleanName,
      email: cleanEmail,
      focusArea: safeFocus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: user.uid,
      displayName: cleanName,
      email: cleanEmail,
      focusArea: safeFocus,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserSavedRuns(user: User): Promise<SavedAcousticRun[]> {
  if (!user.emailVerified) return [];
  const path = `users/${user.uid}/savedRuns`;
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SavedAcousticRun, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserAcousticRun(
  user: User,
  label: string,
  features: AcousticFeatures,
  result: ClassificationResult
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before saving runs to your account.');
  }
  // Ensure parent user document exists for Master Gate rule
  await loadOrCreateUserProfile(user);

  const path = `users/${user.uid}/savedRuns`;
  try {
    const cleanLabel = sanitizeText(label, `${result.meta.label} (${result.estimatedDistanceKm} km)`, 80);
    await addDoc(collection(db, path), {
      ownerId: user.uid,
      label: cleanLabel,
      frequencyKhz: clamp(Number(features.frequencyKhz), 0.2, 120),
      snrDb: clamp(Number(features.snrDb), -20, 50),
      delaySpreadMs: clamp(Number(features.delaySpreadMs), 0.5, 200),
      dopplerHz: clamp(Number(features.dopplerHz), 0, 50),
      depthM: clamp(Number(features.depthM), 1, 11000),
      temperatureC: clamp(Number(features.temperatureC), -2, 35),
      salinityPsu: clamp(Number(features.salinityPsu), 0, 45),
      seaState: clamp(Number(features.seaState), 0, 6),
      predictedClass: result.predictedClass,
      estimatedDistanceKm: clamp(Number(result.estimatedDistanceKm), 0.01, 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserSavedRun(user: User, runId: string): Promise<void> {
  const path = `users/${user.uid}/savedRuns/${runId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'savedRuns', runId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
