import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import { loadLocalHeroPreview } from '@/lib/hero-storage';
import { BADGE_CATALOG } from '@/lib/gamification';
import { calculateNutritionTargets } from '@/lib/nutrition';
import type {
  AppState,
  CustomFoodItem,
  DailyLog,
  ExerciseDefinition,
  GamificationState,
  HeroBannerConfig,
  MealEntry,
  RunningSession,
  SavedFoodOrRecipe,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from '@/types/cuttrack';

const STORAGE_KEY_PREFIX = 'cuttrack_state_v1_';
const ACTIVE_SESSION_KEY = 'cuttrack_active_session_v1';

export type UserSubcollection =
  | 'meals'
  | 'workouts'
  | 'runningSessions'
  | 'weightEntries'
  | 'dailyLogs'
  | 'customFoods'
  | 'savedFoods'
  | 'customExercises'
  | 'achievements';

export function createEmptyAppState(userId = 'local_user'): AppState {
  return {
    profile: null,
    targets: null,
    meals: [],
    savedFoods: [],
    customFoods: [],
    recentFoodIds: [],
    workouts: [],
    customExercises: [],
    runningSessions: [],
    weightEntries: [],
    dailyLogs: {},
    gamification: {
      userId,
      xp: 0,
      level: 'Beginner',
      badges: BADGE_CATALOG.map((b) => ({ ...b })),
      currentStreak: 0,
      longestStreak: 0,
    },
  };
}

/**
 * Recursively strips `undefined` values from objects/arrays because Firestore
 * rejects `undefined` property values on setDoc/updateDoc.
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = sanitizeForFirestore(v);
      }
    });
    return out as T;
  }
  return value;
}

export function getStoredSessionMode(): 'demo' | 'local' | 'firebase' | null {
  if (typeof window === 'undefined') return null;
  const val = window.localStorage.getItem(ACTIVE_SESSION_KEY);
  if (val === 'demo' || val === 'local' || val === 'firebase') return val;
  return null;
}

export function setStoredSessionMode(mode: 'demo' | 'local' | 'firebase' | null): void {
  if (typeof window === 'undefined') return;
  if (!mode) {
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
  } else {
    window.localStorage.setItem(ACTIVE_SESSION_KEY, mode);
  }
}

export function loadLocalState(uid: string): AppState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed.customFoods) parsed.customFoods = [];
    if (!parsed.recentFoodIds) parsed.recentFoodIds = [];
    if (parsed.profile && !parsed.targets) {
      parsed.targets = calculateNutritionTargets(parsed.profile);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalState(uid: string, state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${uid}`, JSON.stringify(state));
  } catch (err) {
    console.warn('Unable to persist state to localStorage:', err);
  }
}

export function clearLocalState(uid: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(`${STORAGE_KEY_PREFIX}${uid}`);
}

/**
 * Ensures `users/{uid}` and `users/{uid}/achievements/summary` exist in Firestore
 * immediately after registration or first social login.
 */
export async function ensureUserDocumentInFirestore(
  uid: string,
  email: string | null
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const userRef = doc(db, 'users', uid);
  const existing = await getDoc(userRef);
  if (!existing.exists()) {
    const now = new Date().toISOString();
    await setDoc(
      userRef,
      sanitizeForFirestore({
        uid,
        email: email || '',
        onboardingCompleted: false,
        profile: null,
        recentFoodIds: [],
        createdAt: now,
        updatedAt: now,
      })
    );
    await setDoc(
      doc(db, 'users', uid, 'achievements', 'summary'),
      sanitizeForFirestore({
        userId: uid,
        xp: 0,
        level: 'Beginner',
        badges: BADGE_CATALOG.map((b) => ({ ...b })),
        currentStreak: 0,
        longestStreak: 0,
      })
    );
  }
}

export interface DateScopedRecords {
  date: string;
  meals: MealEntry[];
  workouts: WorkoutLog[];
  runningSessions: RunningSession[];
  dailyLog: DailyLog | null;
}

/**
 * Fetches ONLY the Firestore records needed for a specific date (`YYYY-MM-DD`).
 */
export async function loadFirestoreDateRecords(
  uid: string,
  date: string
): Promise<DateScopedRecords> {
  if (!isFirebaseConfigured || !db) {
    return { date, meals: [], workouts: [], runningSessions: [], dailyLog: null };
  }

  const [mealsSnap, workoutsSnap, runsSnap, dailyLogSnap] = await Promise.all([
    getDocs(query(collection(db, 'users', uid, 'meals'), where('date', '==', date))),
    getDocs(query(collection(db, 'users', uid, 'workouts'), where('date', '==', date))),
    getDocs(
      query(collection(db, 'users', uid, 'runningSessions'), where('date', '==', date))
    ),
    getDoc(doc(db, 'users', uid, 'dailyLogs', date)),
  ]);

  return {
    date,
    meals: mealsSnap.docs.map((d) => d.data() as MealEntry),
    workouts: workoutsSnap.docs.map((d) => d.data() as WorkoutLog),
    runningSessions: runsSnap.docs.map((d) => d.data() as RunningSession),
    dailyLog: dailyLogSnap.exists() ? (dailyLogSnap.data() as DailyLog) : null,
  };
}

/**
 * Initial Firestore load for an authenticated user: fetches user profile, targets,
 * weight history, reusable custom food/exercise library, and ONLY the selected date's logs.
 */
export async function loadInitialFirestoreSession(
  uid: string,
  selectedDate: string
): Promise<AppState | null> {
  if (!isFirebaseConfigured || !db) return null;

  const userDocSnap = await getDoc(doc(db, 'users', uid));
  if (!userDocSnap.exists()) return null;

  const userData = userDocSnap.data() as {
    profile?: UserProfile | null;
    onboardingCompleted?: boolean;
    recentFoodIds?: string[];
  };
  const rawProfile = userData.profile
    ? {
        ...userData.profile,
        onboardingCompleted:
          userData.profile.onboardingCompleted ??
          Boolean(userData.onboardingCompleted),
      }
    : null;
  const localHeroImg = rawProfile ? loadLocalHeroPreview(uid) : undefined;
  const profile =
    rawProfile && rawProfile.heroBanner && !rawProfile.heroBanner.imageUrl && localHeroImg
      ? {
          ...rawProfile,
          heroBanner: {
            ...rawProfile.heroBanner,
            imageUrl: localHeroImg,
          },
        }
      : rawProfile;
  const targets = profile ? calculateNutritionTargets(profile) : null;

  const [
    dateRecords,
    weightsSnap,
    savedSnap,
    customFoodsSnap,
    customExSnap,
    achSnap,
  ] = await Promise.all([
    loadFirestoreDateRecords(uid, selectedDate),
    getDocs(collection(db, 'users', uid, 'weightEntries')),
    getDocs(collection(db, 'users', uid, 'savedFoods')),
    getDocs(collection(db, 'users', uid, 'customFoods')),
    getDocs(collection(db, 'users', uid, 'customExercises')),
    getDoc(doc(db, 'users', uid, 'achievements', 'summary')),
  ]);

  const dailyLogs: Record<string, DailyLog> = {};
  if (dateRecords.dailyLog) {
    dailyLogs[selectedDate] = dateRecords.dailyLog;
  }

  const gamification: GamificationState = achSnap.exists()
    ? (achSnap.data() as GamificationState)
    : {
        userId: uid,
        xp: 0,
        level: 'Beginner',
        badges: BADGE_CATALOG.map((b) => ({ ...b })),
        currentStreak: 0,
        longestStreak: 0,
      };

  return {
    profile,
    targets,
    meals: dateRecords.meals,
    savedFoods: savedSnap.docs.map((d) => d.data() as SavedFoodOrRecipe),
    customFoods: customFoodsSnap.docs.map((d) => d.data() as CustomFoodItem),
    recentFoodIds: Array.isArray(userData.recentFoodIds) ? userData.recentFoodIds : [],
    workouts: dateRecords.workouts,
    customExercises: customExSnap.docs.map((d) => d.data() as ExerciseDefinition),
    runningSessions: dateRecords.runningSessions,
    weightEntries: weightsSnap.docs.map((d) => d.data() as WeightEntry),
    dailyLogs,
    gamification,
  };
}

/**
 * Lazily fetches multi-day archive records when the user visits Analytics,
 * Calendar, Running History, or exports CSV.
 */
export async function loadFirestoreAllHistory(uid: string): Promise<{
  meals: MealEntry[];
  workouts: WorkoutLog[];
  runningSessions: RunningSession[];
  dailyLogs: Record<string, DailyLog>;
} | null> {
  if (!isFirebaseConfigured || !db) return null;

  const [mealsSnap, workoutsSnap, runsSnap, logsSnap] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'meals')),
    getDocs(collection(db, 'users', uid, 'workouts')),
    getDocs(collection(db, 'users', uid, 'runningSessions')),
    getDocs(collection(db, 'users', uid, 'dailyLogs')),
  ]);

  const dailyLogs: Record<string, DailyLog> = {};
  logsSnap.forEach((d) => {
    const data = d.data() as DailyLog;
    dailyLogs[data.date] = data;
  });

  return {
    meals: mealsSnap.docs.map((d) => d.data() as MealEntry),
    workouts: workoutsSnap.docs.map((d) => d.data() as WorkoutLog),
    runningSessions: runsSnap.docs.map((d) => d.data() as RunningSession),
    dailyLogs,
  };
}

export async function syncUserRootDocToFirestore(
  uid: string,
  data: Record<string, unknown>
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'users', uid),
    sanitizeForFirestore({
      uid,
      ...data,
      updatedAt: new Date().toISOString(),
    }),
    { merge: true }
  );
}

export async function syncUserSubdocToFirestore(
  uid: string,
  subcollection: UserSubcollection,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'users', uid, subcollection, docId),
    sanitizeForFirestore({
      ...data,
      userId: uid,
    }),
    { merge: true }
  );
}

export async function deleteUserSubdocFromFirestore(
  uid: string,
  subcollection: UserSubcollection,
  docId: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'users', uid, subcollection, docId));
}

/**
 * Updates or deletes `profile.heroBanner` in `users/{uid}` safely with `deleteField()`
 * so removing a photo or restoring the default hero removes old Firestore URL fields.
 */
export async function syncHeroBannerToFirestore(
  uid: string,
  heroBanner: HeroBannerConfig | null
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const now = new Date().toISOString();

  const payload =
    heroBanner === null
      ? {
          uid,
          updatedAt: now,
          profile: {
            heroBanner: deleteField(),
            updatedAt: now,
          },
        }
      : {
          uid,
          updatedAt: now,
          profile: {
            updatedAt: now,
            heroBanner: {
              ...sanitizeForFirestore({
                headline: heroBanner.headline,
                headlineMode: heroBanner.headlineMode,
                objectPositionX: heroBanner.objectPositionX,
                objectPositionY: heroBanner.objectPositionY,
                zoom: heroBanner.zoom,
                updatedAt: heroBanner.updatedAt,
              }),
              presetId: heroBanner.presetId ? heroBanner.presetId : deleteField(),
              imageUrl:
                heroBanner.imageUrl && !heroBanner.imageUrl.startsWith('data:')
                  ? heroBanner.imageUrl
                  : deleteField(),
              storagePath: heroBanner.storagePath
                ? heroBanner.storagePath
                : deleteField(),
            },
          },
        };

  await Promise.race([
    setDoc(doc(db, 'users', uid), payload, { merge: true }),
    new Promise<void>((_, reject) =>
      setTimeout(
        () => reject(new Error('Firestore save timed out. Check your connection.')),
        10000
      )
    ),
  ]);
}
