'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import confetti from 'canvas-confetti';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import { buildDemoState } from '@/lib/demo-data';
import {
  clearLocalState,
  createEmptyAppState,
  deleteUserSubdocFromFirestore,
  ensureUserDocumentInFirestore,
  getStoredSessionMode,
  loadFirestoreAllHistory,
  loadFirestoreDateRecords,
  loadInitialFirestoreSession,
  loadLocalState,
  saveLocalState,
  setStoredSessionMode,
  syncHeroBannerToFirestore,
  syncUserRootDocToFirestore,
  syncUserSubdocToFirestore,
  type UserSubcollection,
} from '@/lib/storage';
import {
  calculateNutritionTargets,
  sumMicronutrients,
} from '@/lib/nutrition';
import { computeLevelFromXP, evaluateUnlockedBadges } from '@/lib/gamification';
import { addDaysISO, generateId, getTodayISO } from '@/lib/utils';
import { blobToDataUrl } from '@/lib/hero-image';
import {
  clearLocalHeroPreview,
  deleteHeroImageFromStorage,
  isStorageFallbackEligibleError,
  saveLocalHeroPreview,
  uploadHeroImageToStorage,
} from '@/lib/hero-storage';
import { estimateStepCalories } from '@/lib/exercise-library';
import type {
  AppState,
  CustomFoodItem,
  DailyLog,
  ExerciseDefinition,
  FoodItem,
  HeroBannerConfig,
  MealCategory,
  MealEntry,
  NutritionTargets,
  RunningSession,
  SavedFoodOrRecipe,
  StepEntry,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from '@/types/cuttrack';

export interface NotificationToast {
  id: string;
  title: string;
  description: string;
  type: 'xp' | 'badge' | 'info' | 'warning';
}

interface AppContextValue {
  ready: boolean;
  dataLoading: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  authMode: 'firebase' | 'local' | 'demo' | null;
  firebaseUser: FirebaseUser | null;
  isFirebaseConfigured: boolean;
  state: AppState;
  today: string;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  ensureHistoryLoaded: () => Promise<void>;
  toasts: NotificationToast[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<NotificationToast, 'id'>) => void;

  // Auth actions
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  continueLocally: (email?: string) => void;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;

  // Profile & Targets
  completeOnboarding: (
    profile: Omit<
      UserProfile,
      'uid' | 'email' | 'createdAt' | 'updatedAt' | 'onboardingCompleted'
    >
  ) => Promise<void>;
  updateProfile: (
    partial: Partial<UserProfile>,
    customTargets?: Partial<NutritionTargets>
  ) => Promise<void>;
  saveHeroPersonalization: (params: {
    headline: string;
    headlineMode: 'preset' | 'custom';
    presetId?: string;
    objectPositionX: number;
    objectPositionY: number;
    zoom: number;
    imageBlob?: Blob | null;
    removeImage?: boolean;
  }) => Promise<{ heroBanner: HeroBannerConfig; warning?: string }>;
  resetHeroPersonalization: () => Promise<void>;

  // Meals & Saved Foods
  addMeal: (meal: {
    date: string;
    mealType: MealCategory;
    title: string;
    items: FoodItem[];
  }) => Promise<void>;
  updateMeal: (mealId: string, updated: Partial<MealEntry>) => Promise<void>;
  deleteMeal: (mealId: string) => Promise<void>;
  saveFoodOrRecipe: (
    entry: Omit<SavedFoodOrRecipe, 'id' | 'userId' | 'createdAt'>
  ) => Promise<void>;
  deleteSavedFood: (id: string) => Promise<void>;
  repeatYesterdayMeal: (
    targetDate: string,
    mealType: MealCategory
  ) => Promise<boolean>;
  copyMealToDate: (
    mealId: string,
    targetDate: string,
    targetMealType?: MealCategory
  ) => Promise<void>;

  // Custom Personal Foods
  addCustomFood: (
    food: Omit<CustomFoodItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => Promise<CustomFoodItem>;
  updateCustomFood: (
    id: string,
    updated: Partial<CustomFoodItem>
  ) => Promise<void>;
  deleteCustomFood: (id: string) => Promise<void>;

  // Water & Daily Goals
  addWater: (date: string, deltaMl: number) => Promise<void>;

  // Workouts & Exercises
  addWorkout: (
    workout: Omit<WorkoutLog, 'id' | 'userId' | 'createdAt'>
  ) => Promise<void>;
  updateWorkout: (
    id: string,
    updates: Partial<Omit<WorkoutLog, 'id' | 'userId' | 'createdAt'>>
  ) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  addCustomExercise: (
    exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>
  ) => Promise<void>;

  // Running
  addRunningSession: (
    run: Omit<RunningSession, 'id' | 'userId' | 'createdAt'>
  ) => Promise<void>;
  updateRunningSession: (
    id: string,
    updates: Partial<Omit<RunningSession, 'id' | 'userId' | 'createdAt'>>
  ) => Promise<void>;
  deleteRunningSession: (id: string) => Promise<void>;

  // Steps / Walking
  addStepEntry: (input: {
    date: string;
    steps: number;
    note?: string;
  }) => Promise<void>;
  updateStepEntry: (
    date: string,
    id: string,
    updates: { steps: number; note?: string }
  ) => Promise<void>;
  deleteStepEntry: (date: string, id: string) => Promise<void>;

  // Weight
  logWeight: (
    entry: Omit<WeightEntry, 'id' | 'userId' | 'createdAt'>
  ) => Promise<void>;
  deleteWeightEntry: (id: string) => Promise<void>;

  // Export
  exportHistoryCSV: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function fireCelebration() {
  try {
    confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.72 },
      colors: ['#93FC04', '#22d3ee', '#ffffff'],
    });
  } catch {
    // ignore in non-browser
  }
}

function buildUpdatedDailyLog(
  uid: string,
  date: string,
  nextState: AppState
): DailyLog {
  const existing = nextState.dailyLogs[date];
  const dayMeals = nextState.meals.filter((m) => m.date === date);
  const dayWorkouts = nextState.workouts.filter((w) => w.date === date);
  const dayRuns = nextState.runningSessions.filter((r) => r.date === date);

  const caloriesConsumed = dayMeals.reduce((s, m) => s + m.totalCalories, 0);
  const proteinConsumed = Number(
    dayMeals.reduce((s, m) => s + m.totalProtein, 0).toFixed(1)
  );
  const carbsConsumed = Number(
    dayMeals.reduce((s, m) => s + m.totalCarbs, 0).toFixed(1)
  );
  const fatConsumed = Number(
    dayMeals.reduce((s, m) => s + m.totalFat, 0).toFixed(1)
  );
  const exerciseCaloriesBurned =
    dayWorkouts.reduce((s, w) => s + w.estimatedCaloriesBurned, 0) +
    dayRuns.reduce((s, r) => s + r.estimatedCaloriesBurned, 0);

  return {
    id: date,
    userId: uid,
    date,
    waterMl: existing?.waterMl ?? 0,
    ...(existing?.steps !== undefined ? { steps: existing.steps } : {}),
    ...(existing?.stepCaloriesBurned !== undefined
      ? { stepCaloriesBurned: existing.stepCaloriesBurned }
      : {}),
    ...(existing?.stepEntries !== undefined
      ? { stepEntries: existing.stepEntries }
      : {}),
    caloriesConsumed,
    proteinConsumed,
    carbsConsumed,
    fatConsumed,
    exerciseCaloriesBurned,
    completedGoals: existing?.completedGoals ?? [],
    xpAwardedKeys: existing?.xpAwardedKeys ?? [],
    updatedAt: new Date().toISOString(),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'firebase' | 'local' | 'demo' | null>(
    null
  );
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [state, setState] = useState<AppState>(() => createEmptyAppState());
  const [today, setToday] = useState<string>('2026-01-01');
  const [selectedDate, setSelectedDateState] = useState<string>('2026-01-01');
  const [toasts, setToasts] = useState<NotificationToast[]>([]);

  // Synchronously accessible refs updated via handlers + effect (never mutated during render)
  const stateRef = useRef<AppState>(state);
  const authModeRef = useRef(authMode);
  const firebaseUserRef = useRef(firebaseUser);

  useEffect(() => {
    stateRef.current = state;
    authModeRef.current = authMode;
    firebaseUserRef.current = firebaseUser;
  }, [state, authMode, firebaseUser]);

  const loadedUidRef = useRef<string | null>(null);
  const loadingUidPromiseRef = useRef<{ uid: string; promise: Promise<void> } | null>(
    null
  );
  const pendingAuthSetupRef = useRef<Promise<void> | null>(null);
  const loadedDatesRef = useRef<Set<string>>(new Set());
  const inFlightDatesRef = useRef<Set<string>>(new Set());
  const historyLoadedRef = useRef<boolean>(false);
  const historyPromiseRef = useRef<Promise<void> | null>(null);

  const clearSyncError = useCallback(() => setSyncError(null), []);

  const pushToast = useCallback((toast: Omit<NotificationToast, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reportSyncError = useCallback(
    (action: string, err: unknown) => {
      const msg =
        err instanceof Error ? err.message : 'Unable to sync data right now.';
      console.error(`Firestore error (${action}):`, err);
      setSyncError(`${action}: ${msg}`);
      pushToast({
        title: 'Cloud Sync Error',
        description: msg,
        type: 'warning',
      });
    },
    [pushToast]
  );

  const activeUid = useMemo(() => {
    if (authMode === 'demo') return 'demo_user_cuttrack';
    if (authMode === 'firebase' && firebaseUser) return firebaseUser.uid;
    if (authMode === 'local') return state.profile?.uid || 'local_user';
    return 'local_user';
  }, [authMode, firebaseUser, state.profile?.uid]);

  const hydrateFirebaseUserSession = useCallback(
    async (user: FirebaseUser, initialDate: string) => {
      if (loadedUidRef.current === user.uid) return;
      if (loadingUidPromiseRef.current?.uid === user.uid) {
        await loadingUidPromiseRef.current.promise;
        return;
      }

      const task = (async () => {
        setDataLoading(true);
        setSyncError(null);
        try {
          if (pendingAuthSetupRef.current) {
            await pendingAuthSetupRef.current;
          }
          await ensureUserDocumentInFirestore(user.uid, user.email);
          const remote = await loadInitialFirestoreSession(user.uid, initialDate);
          const local = loadLocalState(user.uid);
          const resolved = remote || local || createEmptyAppState(user.uid);

          loadedUidRef.current = user.uid;
          loadedDatesRef.current = new Set([initialDate]);
          historyLoadedRef.current = false;

          stateRef.current = resolved;
          setState(resolved);
          saveLocalState(user.uid, resolved);
        } catch (err) {
          reportSyncError('Loading user data', err);
          const fallback = loadLocalState(user.uid) || createEmptyAppState(user.uid);
          stateRef.current = fallback;
          setState(fallback);
        } finally {
          setDataLoading(false);
          loadingUidPromiseRef.current = null;
        }
      })();

      loadingUidPromiseRef.current = { uid: user.uid, promise: task };
      await task;
    },
    [reportSyncError]
  );

  // Initialize auth listener once on mount
  useEffect(() => {
    const clientToday = getTodayISO();
    queueMicrotask(() => {
      setToday(clientToday);
      setSelectedDateState(clientToday);
    });

    if (isFirebaseConfigured && auth) {
      const storedMode = getStoredSessionMode();
      if (storedMode === 'demo') {
        queueMicrotask(() => {
          const cached = loadLocalState('demo_user_cuttrack');
          const next = cached || buildDemoState();
          stateRef.current = next;
          setState(next);
          setAuthMode('demo');
          setReady(true);
        });
        return;
      }

      const unsub = onAuthStateChanged(auth, async (user) => {
        if (user) {
          setDataLoading(true);
          setFirebaseUser(user);
          firebaseUserRef.current = user;
          setAuthMode('firebase');
          authModeRef.current = 'firebase';
          setStoredSessionMode('firebase');
          await hydrateFirebaseUserSession(user, clientToday);
          setReady(true);
        } else if (storedMode === 'local') {
          const local =
            loadLocalState('local_user') || createEmptyAppState('local_user');
          stateRef.current = local;
          setState(local);
          setAuthMode('local');
          authModeRef.current = 'local';
          setReady(true);
        } else {
          loadedUidRef.current = null;
          loadedDatesRef.current.clear();
          historyLoadedRef.current = false;
          setFirebaseUser(null);
          firebaseUserRef.current = null;
          setAuthMode(null);
          authModeRef.current = null;
          setReady(true);
        }
      });

      return () => unsub();
    }

    queueMicrotask(() => {
      const storedMode = getStoredSessionMode();
      if (storedMode === 'demo') {
        const cached = loadLocalState('demo_user_cuttrack');
        const next = cached || buildDemoState();
        stateRef.current = next;
        setState(next);
        setAuthMode('demo');
      } else if (storedMode === 'local') {
        const local =
          loadLocalState('local_user') || createEmptyAppState('local_user');
        stateRef.current = local;
        setState(local);
        setAuthMode('local');
      }
      setReady(true);
    });
  }, [hydrateFirebaseUserSession]);

  // Date-scoped Firestore fetching when user switches dates
  const fetchDateIfNeeded = useCallback(
    async (date: string) => {
      const user = firebaseUserRef.current;
      if (
        authModeRef.current !== 'firebase' ||
        !user ||
        historyLoadedRef.current ||
        loadedDatesRef.current.has(date) ||
        inFlightDatesRef.current.has(date)
      ) {
        return;
      }

      inFlightDatesRef.current.add(date);
      setDataLoading(true);
      try {
        const recs = await loadFirestoreDateRecords(user.uid, date);
        loadedDatesRef.current.add(date);

        setState((prev) => {
          const nextMeals = [
            ...recs.meals,
            ...prev.meals.filter((m) => m.date !== date),
          ];
          const nextWorkouts = [
            ...recs.workouts,
            ...prev.workouts.filter((w) => w.date !== date),
          ];
          const nextRuns = [
            ...recs.runningSessions,
            ...prev.runningSessions.filter((r) => r.date !== date),
          ];
          const nextLogs = recs.dailyLog
            ? { ...prev.dailyLogs, [date]: recs.dailyLog }
            : prev.dailyLogs;

          const merged: AppState = {
            ...prev,
            meals: nextMeals,
            workouts: nextWorkouts,
            runningSessions: nextRuns,
            dailyLogs: nextLogs,
          };
          stateRef.current = merged;
          saveLocalState(user.uid, merged);
          return merged;
        });
      } catch (err) {
        reportSyncError(`Loading logs for ${date}`, err);
      } finally {
        inFlightDatesRef.current.delete(date);
        setDataLoading(false);
      }
    },
    [reportSyncError]
  );

  const setSelectedDate = useCallback(
    (date: string) => {
      setSelectedDateState(date);
      void fetchDateIfNeeded(date);
    },
    [fetchDateIfNeeded]
  );

  const ensureHistoryLoaded = useCallback(async () => {
    const user = firebaseUserRef.current;
    if (
      authModeRef.current !== 'firebase' ||
      !user ||
      historyLoadedRef.current
    ) {
      return;
    }
    if (historyPromiseRef.current) {
      await historyPromiseRef.current;
      return;
    }

    const promise = (async () => {
      setDataLoading(true);
      try {
        const archive = await loadFirestoreAllHistory(user.uid);
        if (archive) {
          historyLoadedRef.current = true;
          setState((prev) => {
            const merged: AppState = {
              ...prev,
              meals: archive.meals,
              workouts: archive.workouts,
              runningSessions: archive.runningSessions,
              dailyLogs: archive.dailyLogs,
            };
            stateRef.current = merged;
            saveLocalState(user.uid, merged);
            return merged;
          });
        }
      } catch (err) {
        reportSyncError('Loading history archive', err);
      } finally {
        setDataLoading(false);
        historyPromiseRef.current = null;
      }
    })();

    historyPromiseRef.current = promise;
    await promise;
  }, [reportSyncError]);

  // Synchronous state updater + XP/badges/streak + local cache + Firestore achievements
  const commitState = useCallback(
    (
      updater: (prev: AppState) => AppState,
      xpDelta = 0,
      xpReason?: string,
      activityDate?: string
    ): AppState => {
      const prev = stateRef.current;
      const next = updater(prev);
      const uid = firebaseUserRef.current?.uid || next.profile?.uid || activeUid;

      let currentStreak = next.gamification.currentStreak;
      let longestStreak = next.gamification.longestStreak;
      let lastActiveDate = next.gamification.lastActiveDate;

      if (activityDate) {
        if (!lastActiveDate) {
          currentStreak = 1;
          lastActiveDate = activityDate;
        } else if (activityDate > lastActiveDate) {
          const yesterdayOfActivity = addDaysISO(activityDate, -1);
          currentStreak =
            lastActiveDate === yesterdayOfActivity ? currentStreak + 1 : 1;
          lastActiveDate = activityDate;
        }
        longestStreak = Math.max(longestStreak, currentStreak);
      }

      const prevLevel = next.gamification.level;
      const baseXp = next.gamification.xp + xpDelta;
      const levelInfo = computeLevelFromXP(baseXp);

      const trackedDaysSet = new Set<string>([
        ...next.meals.map((m) => m.date),
        ...next.workouts.map((w) => w.date),
        ...next.runningSessions.map((r) => r.date),
        ...next.weightEntries.map((wt) => wt.date),
      ]);

      const proteinByDay = new Map<string, number>();
      next.meals.forEach((m) => {
        proteinByDay.set(m.date, (proteinByDay.get(m.date) || 0) + m.totalProtein);
      });
      const proteinTarget = next.targets?.proteinGrams ?? 140;
      let proteinHitDays = 0;
      proteinByDay.forEach((p) => {
        if (p >= proteinTarget * 0.9) proteinHitDays += 1;
      });

      const evaluated = evaluateUnlockedBadges({
        currentGamification: {
          ...next.gamification,
          userId: uid,
          xp: baseXp,
          level: levelInfo.level,
          currentStreak,
          longestStreak,
          lastActiveDate,
        },
        profile: next.profile,
        workouts: next.workouts,
        runningSessions: next.runningSessions,
        weightEntries: next.weightEntries,
        proteinHitDays,
        distinctTrackedDays: trackedDaysSet.size,
      });

      const badgesJustUnlocked = evaluated.newlyUnlocked;
      const leveledUpTo =
        evaluated.updated.level !== prevLevel ? evaluated.updated.level : null;

      let updatedDailyLogs = next.dailyLogs;
      if (activityDate) {
        const refreshedLog = buildUpdatedDailyLog(uid, activityDate, {
          ...next,
          gamification: evaluated.updated,
        });
        updatedDailyLogs = {
          ...next.dailyLogs,
          [activityDate]: refreshedLog,
        };
      }

      const finalState: AppState = {
        ...next,
        dailyLogs: updatedDailyLogs,
        gamification: evaluated.updated,
      };

      stateRef.current = finalState;
      setState(finalState);
      saveLocalState(uid, finalState);

      if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
        const fbUid = firebaseUserRef.current.uid;
        void syncUserSubdocToFirestore(fbUid, 'achievements', 'summary', {
          ...finalState.gamification,
        }).catch((err) => reportSyncError('Syncing progress XP', err));
      }

      if (xpDelta > 0 && xpReason) {
        pushToast({
          title: `+${xpDelta} XP`,
          description: xpReason,
          type: 'xp',
        });
      }

      if (badgesJustUnlocked.length > 0) {
        fireCelebration();
        badgesJustUnlocked.forEach((b) => {
          pushToast({
            title: `Badge Unlocked: ${b.title}`,
            description: `${b.description} (+${b.xpReward} XP)`,
            type: 'badge',
          });
        });
      }

      if (leveledUpTo) {
        fireCelebration();
        pushToast({
          title: `Level Up: ${leveledUpTo}!`,
          description: 'Your consistency is paying off.',
          type: 'badge',
        });
      }

      return finalState;
    },
    [activeUid, pushToast, reportSyncError]
  );

  const persistSubdoc = useCallback(
    async (
      subcollection: UserSubcollection,
      docId: string,
      payload: Record<string, unknown>,
      actionLabel: string
    ) => {
      const user = firebaseUserRef.current;
      if (authModeRef.current !== 'firebase' || !user) return;
      try {
        await syncUserSubdocToFirestore(user.uid, subcollection, docId, payload);
      } catch (err) {
        reportSyncError(actionLabel, err);
      }
    },
    [reportSyncError]
  );

  const persistDailyLog = useCallback(
    async (date: string, nextState: AppState) => {
      const user = firebaseUserRef.current;
      if (authModeRef.current !== 'firebase' || !user) return;
      const log =
        nextState.dailyLogs[date] || buildUpdatedDailyLog(user.uid, date, nextState);
      try {
        await syncUserSubdocToFirestore(user.uid, 'dailyLogs', date, { ...log });
      } catch (err) {
        reportSyncError(`Syncing daily log (${date})`, err);
      }
    },
    [reportSyncError]
  );

  // Auth actions
  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    const cred = await signInWithEmailAndPassword(auth, email, password);
    setDataLoading(true);
    setFirebaseUser(cred.user);
    firebaseUserRef.current = cred.user;
    setStoredSessionMode('firebase');
    setAuthMode('firebase');
    authModeRef.current = 'firebase';
    await hydrateFirebaseUserSession(cred.user, selectedDate);
  };

  const signUpWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    let setupResolve: () => void = () => {};
    pendingAuthSetupRef.current = new Promise<void>((res) => {
      setupResolve = res;
    });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await ensureUserDocumentInFirestore(cred.user.uid, cred.user.email);
      setFirebaseUser(cred.user);
      firebaseUserRef.current = cred.user;
      setStoredSessionMode('firebase');
      setAuthMode('firebase');
      authModeRef.current = 'firebase';
      loadedUidRef.current = cred.user.uid;
      loadedDatesRef.current = new Set([selectedDate]);
      historyLoadedRef.current = false;

      const fresh = createEmptyAppState(cred.user.uid);
      stateRef.current = fresh;
      setState(fresh);
      saveLocalState(cred.user.uid, fresh);
    } finally {
      setupResolve();
      pendingAuthSetupRef.current = null;
    }
  };

  const signInWithGoogle = async () => {
    if (!auth || !googleProvider)
      throw new Error('Firebase Auth is not configured.');
    let setupResolve: () => void = () => {};
    pendingAuthSetupRef.current = new Promise<void>((res) => {
      setupResolve = res;
    });
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setDataLoading(true);
      await ensureUserDocumentInFirestore(cred.user.uid, cred.user.email);
      setupResolve();
      pendingAuthSetupRef.current = null;
      setFirebaseUser(cred.user);
      firebaseUserRef.current = cred.user;
      setStoredSessionMode('firebase');
      setAuthMode('firebase');
      authModeRef.current = 'firebase';
      await hydrateFirebaseUserSession(cred.user, selectedDate);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        throw new Error(
          `Google Sign-In is blocked for "${host}" (auth/unauthorized-domain). Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains, or open the app via http://localhost:3000.`
        );
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error(
          'Google Sign-In is not enabled yet. Enable Google under Firebase Console → Authentication → Sign-in method.'
        );
      }
      throw err;
    } finally {
      setupResolve();
      pendingAuthSetupRef.current = null;
    }
  };

  const continueLocally = (email?: string) => {
    const uid = 'local_user';
    const existing = loadLocalState(uid);
    const next = existing || createEmptyAppState(uid);
    if (email && next.profile) {
      next.profile.email = email;
    }
    stateRef.current = next;
    setStoredSessionMode('local');
    setAuthMode('local');
    authModeRef.current = 'local';
    setState(next);
  };

  const enterDemoMode = () => {
    const demo = buildDemoState();
    saveLocalState('demo_user_cuttrack', demo);
    stateRef.current = demo;
    setStoredSessionMode('demo');
    setAuthMode('demo');
    authModeRef.current = 'demo';
    setState(demo);
  };

  const signOut = async () => {
    if (authMode === 'firebase' && auth) {
      await firebaseSignOut(auth);
    }
    if (authMode === 'demo') {
      clearLocalState('demo_user_cuttrack');
    }
    loadedUidRef.current = null;
    loadedDatesRef.current.clear();
    inFlightDatesRef.current.clear();
    historyLoadedRef.current = false;
    historyPromiseRef.current = null;
    setStoredSessionMode(null);
    setAuthMode(null);
    authModeRef.current = null;
    setFirebaseUser(null);
    firebaseUserRef.current = null;
    const empty = createEmptyAppState();
    stateRef.current = empty;
    setState(empty);
  };

  // Onboarding
  const completeOnboarding = async (
    input: Omit<
      UserProfile,
      'uid' | 'email' | 'createdAt' | 'updatedAt' | 'onboardingCompleted'
    >
  ) => {
    const uid =
      firebaseUserRef.current?.uid ||
      (authModeRef.current === 'demo' ? 'demo_user_cuttrack' : 'local_user');
    const now = new Date().toISOString();
    const todayIso = getTodayISO();

    const profile: UserProfile = {
      ...input,
      uid,
      email: firebaseUserRef.current?.email || 'athlete@cuttrack.local',
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now,
    };

    const targets = calculateNutritionTargets(profile);
    const initialWeight: WeightEntry = {
      id: generateId('wt'),
      userId: uid,
      date: todayIso,
      weightKg: profile.currentWeightKg,
      note: 'Initial onboarding weigh-in',
      createdAt: now,
    };

    const nextState = commitState(
      (prev) => ({
        ...prev,
        profile,
        targets,
        weightEntries: prev.weightEntries.length
          ? prev.weightEntries
          : [initialWeight],
      }),
      100,
      'Completed CUTTRACK Onboarding',
      todayIso
    );

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await syncUserRootDocToFirestore(uid, {
          uid,
          email: profile.email,
          onboardingCompleted: true,
          profile,
          fitnessGoals: {
            primaryGoal: profile.primaryGoal,
            targetWeightKg: profile.targetWeightKg,
            weeklyWeightChangeKg: profile.weeklyWeightChangeKg,
          },
          nutritionTargets: targets,
          workoutPreferences: {
            gymDaysPerWeek: profile.gymDaysPerWeek,
            weeklySplit: profile.weeklySplit,
            runningDaysPerWeek: profile.runningDaysPerWeek,
          },
        });
        const weightToSave = nextState.weightEntries[0] || initialWeight;
        await syncUserSubdocToFirestore(uid, 'weightEntries', weightToSave.id, {
          ...weightToSave,
        });
        await persistDailyLog(todayIso, nextState);
      } catch (err) {
        reportSyncError('Saving profile setup', err);
      }
    }
  };

  const updateProfile = async (
    partial: Partial<UserProfile>,
    customTargets?: Partial<NutritionTargets>
  ) => {
    const prev = stateRef.current;
    if (!prev.profile) return;

    const uid = firebaseUserRef.current?.uid || prev.profile.uid || activeUid;
    const updatedProfile: UserProfile = {
      ...prev.profile,
      ...partial,
      updatedAt: new Date().toISOString(),
    };
    const recalc = calculateNutritionTargets(updatedProfile);
    const updatedTargets: NutritionTargets = customTargets
      ? { ...recalc, ...customTargets }
      : recalc;

    commitState((curr) => ({
      ...curr,
      profile: updatedProfile,
      targets: updatedTargets,
    }));

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await syncUserRootDocToFirestore(uid, {
          profile: updatedProfile,
          fitnessGoals: {
            primaryGoal: updatedProfile.primaryGoal,
            targetWeightKg: updatedProfile.targetWeightKg,
            weeklyWeightChangeKg: updatedProfile.weeklyWeightChangeKg,
          },
          nutritionTargets: updatedTargets,
          workoutPreferences: {
            gymDaysPerWeek: updatedProfile.gymDaysPerWeek,
            weeklySplit: updatedProfile.weeklySplit,
            runningDaysPerWeek: updatedProfile.runningDaysPerWeek,
          },
        });
      } catch (err) {
        reportSyncError('Updating profile', err);
      }
    }

    pushToast({
      title: 'Profile Updated',
      description: 'Your targets and preferences have been saved.',
      type: 'info',
    });
  };

  const saveHeroPersonalization = async (params: {
    headline: string;
    headlineMode: 'preset' | 'custom';
    presetId?: string;
    objectPositionX: number;
    objectPositionY: number;
    zoom: number;
    imageBlob?: Blob | null;
    removeImage?: boolean;
  }): Promise<{ heroBanner: HeroBannerConfig; warning?: string }> => {
    const prev = stateRef.current;
    if (!prev.profile) {
      throw new Error('Complete onboarding before personalizing your hero.');
    }

    const uid = firebaseUserRef.current?.uid || prev.profile.uid || activeUid;
    const prevHero = prev.profile.heroBanner;
    let imageUrl = params.removeImage ? undefined : prevHero?.imageUrl;
    let storagePath = params.removeImage ? undefined : prevHero?.storagePath;
    let storageWarning: string | undefined;

    if (params.removeImage) {
      clearLocalHeroPreview(uid);
      if (prevHero?.storagePath && authModeRef.current === 'firebase') {
        await deleteHeroImageFromStorage(prevHero.storagePath);
      }
    }

    if (params.imageBlob) {
      if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
        try {
          const uploaded = await uploadHeroImageToStorage(
            uid,
            params.imageBlob,
            prevHero?.storagePath
          );
          imageUrl = uploaded.imageUrl;
          storagePath = uploaded.storagePath;
          clearLocalHeroPreview(uid);
        } catch (err) {
          if (isStorageFallbackEligibleError(err)) {
            // Firebase Storage bucket isn't provisioned yet: keep B&W photo locally in browser cache
            // and never write raw image binaries into Firestore.
            const localDataUrl = await blobToDataUrl(params.imageBlob);
            saveLocalHeroPreview(uid, localDataUrl);
            imageUrl = localDataUrl;
            storagePath = undefined;
            storageWarning =
              err instanceof Error
                ? err.message
                : 'Firebase Storage is not enabled yet; saved photo locally in this browser.';
          } else {
            throw err;
          }
        }
      } else {
        // Local-first / demo mode stores compressed preview in localStorage only
        const localDataUrl = await blobToDataUrl(params.imageBlob);
        saveLocalHeroPreview(uid, localDataUrl);
        imageUrl = localDataUrl;
        storagePath = undefined;
      }
    }

    const heroBanner: HeroBannerConfig = {
      ...(imageUrl ? { imageUrl } : {}),
      ...(storagePath ? { storagePath } : {}),
      headline: params.headline.trim() || 'THERE ARE\nNO SHORTCUTS.\nONLY WORK.',
      headlineMode: params.headlineMode,
      ...(params.presetId ? { presetId: params.presetId } : {}),
      objectPositionX: Math.max(0, Math.min(100, Math.round(params.objectPositionX))),
      objectPositionY: Math.max(0, Math.min(100, Math.round(params.objectPositionY))),
      zoom: Number(Math.max(1, Math.min(1.8, params.zoom)).toFixed(2)),
      updatedAt: new Date().toISOString(),
    };

    const updatedProfile: UserProfile = {
      ...prev.profile,
      heroBanner,
      updatedAt: heroBanner.updatedAt,
    };

    commitState((curr) => ({
      ...curr,
      profile: updatedProfile,
    }));

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      await syncHeroBannerToFirestore(uid, heroBanner);
    }

    pushToast({
      title: 'Hero Updated',
      description: storageWarning
        ? 'Your headline, framing, and photo have been saved.'
        : 'Your personalized homepage banner is live.',
      type: storageWarning ? 'warning' : 'info',
    });

    return { heroBanner, warning: storageWarning };
  };

  const resetHeroPersonalization = async () => {
    const prev = stateRef.current;
    if (!prev.profile) return;
    const uid = firebaseUserRef.current?.uid || prev.profile.uid || activeUid;
    const prevStoragePath = prev.profile.heroBanner?.storagePath;

    clearLocalHeroPreview(uid);
    if (prevStoragePath && authModeRef.current === 'firebase') {
      await deleteHeroImageFromStorage(prevStoragePath);
    }

    const updatedProfile: UserProfile = {
      ...prev.profile,
      heroBanner: undefined,
      updatedAt: new Date().toISOString(),
    };

    commitState((curr) => ({
      ...curr,
      profile: updatedProfile,
    }));

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      await syncHeroBannerToFirestore(uid, null);
    }

    pushToast({
      title: 'Default Hero Restored',
      description: 'Reverted to the default editorial CUTTRACK banner.',
      type: 'info',
    });
  };

  // Meals
  const addMeal = async (mealInput: {
    date: string;
    mealType: MealCategory;
    title: string;
    items: FoodItem[];
  }) => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const now = new Date().toISOString();
    const totalCalories = mealInput.items.reduce((s, i) => s + i.calories, 0);
    const totalProtein = Number(
      mealInput.items.reduce((s, i) => s + i.protein, 0).toFixed(1)
    );
    const totalCarbs = Number(
      mealInput.items.reduce((s, i) => s + i.carbs, 0).toFixed(1)
    );
    const totalFat = Number(
      mealInput.items.reduce((s, i) => s + i.fat, 0).toFixed(1)
    );

    const entry: MealEntry = {
      id: generateId('meal'),
      userId: uid,
      date: mealInput.date,
      mealType: mealInput.mealType,
      title: mealInput.title,
      items: mealInput.items,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalMicronutrients: sumMicronutrients(mealInput.items),
      createdAt: now,
      updatedAt: now,
    };

    const trackedSourceIds = mealInput.items
      .map((it) => it.sourceFoodId)
      .filter((id): id is string => Boolean(id));

    const nextState = commitState(
      (prev) => {
        const mergedRecent = Array.from(
          new Set([...trackedSourceIds, ...(prev.recentFoodIds || [])])
        ).slice(0, 12);
        return {
          ...prev,
          meals: [entry, ...prev.meals],
          recentFoodIds: mergedRecent,
        };
      },
      25,
      `Logged ${entry.title}`,
      entry.date
    );

    await persistSubdoc('meals', entry.id, { ...entry }, 'Saving meal');
    await persistDailyLog(entry.date, nextState);
    if (
      authModeRef.current === 'firebase' &&
      firebaseUserRef.current &&
      trackedSourceIds.length > 0
    ) {
      void syncUserRootDocToFirestore(firebaseUserRef.current.uid, {
        recentFoodIds: nextState.recentFoodIds,
      }).catch((err) => reportSyncError('Updating recent foods', err));
    }
  };

  const updateMeal = async (mealId: string, updated: Partial<MealEntry>) => {
    const existing = stateRef.current.meals.find((m) => m.id === mealId);
    if (!existing) return;

    const items = updated.items ?? existing.items;
    const totalCalories = items.reduce((s, i) => s + i.calories, 0);
    const totalProtein = Number(items.reduce((s, i) => s + i.protein, 0).toFixed(1));
    const totalCarbs = Number(items.reduce((s, i) => s + i.carbs, 0).toFixed(1));
    const totalFat = Number(items.reduce((s, i) => s + i.fat, 0).toFixed(1));

    const savedMeal: MealEntry = {
      ...existing,
      ...updated,
      items,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalMicronutrients: sumMicronutrients(items),
      updatedAt: new Date().toISOString(),
    };

    const nextState = commitState(
      (prev) => ({
        ...prev,
        meals: prev.meals.map((m) => (m.id === mealId ? savedMeal : m)),
      }),
      0,
      undefined,
      savedMeal.date
    );

    await persistSubdoc('meals', mealId, { ...savedMeal }, 'Updating meal');
    await persistDailyLog(savedMeal.date, nextState);
  };

  const deleteMeal = async (mealId: string) => {
    const existing = stateRef.current.meals.find((m) => m.id === mealId);
    const nextState = commitState(
      (prev) => ({
        ...prev,
        meals: prev.meals.filter((m) => m.id !== mealId),
      }),
      0,
      undefined,
      existing?.date
    );

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await deleteUserSubdocFromFirestore(
          firebaseUserRef.current.uid,
          'meals',
          mealId
        );
        if (existing) {
          await persistDailyLog(existing.date, nextState);
        }
      } catch (err) {
        reportSyncError('Deleting meal', err);
      }
    }
  };

  const saveFoodOrRecipe = async (
    entry: Omit<SavedFoodOrRecipe, 'id' | 'userId' | 'createdAt'>
  ) => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const item: SavedFoodOrRecipe = {
      ...entry,
      id: generateId('saved'),
      userId: uid,
      createdAt: new Date().toISOString(),
    };
    commitState((prev) => ({
      ...prev,
      savedFoods: [item, ...prev.savedFoods],
    }));
    await persistSubdoc('savedFoods', item.id, { ...item }, 'Saving favorite meal');
    pushToast({
      title: entry.kind === 'recipe' ? 'Recipe Saved' : 'Meal Saved',
      description: `"${entry.name}" added to your saved library.`,
      type: 'info',
    });
  };

  const deleteSavedFood = async (id: string) => {
    commitState((prev) => ({
      ...prev,
      savedFoods: prev.savedFoods.filter((f) => f.id !== id),
    }));
    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await deleteUserSubdocFromFirestore(
          firebaseUserRef.current.uid,
          'savedFoods',
          id
        );
      } catch (err) {
        reportSyncError('Deleting saved meal', err);
      }
    }
  };

  const copyMealToDate = async (
    mealId: string,
    targetDate: string,
    targetMealType?: MealCategory
  ) => {
    const source = stateRef.current.meals.find((m) => m.id === mealId);
    if (!source) return;
    await addMeal({
      date: targetDate,
      mealType: targetMealType ?? source.mealType,
      title: source.title,
      items: source.items.map((it) => ({ ...it, id: generateId('copy') })),
    });
  };

  const repeatYesterdayMeal = async (
    targetDate: string,
    mealType: MealCategory
  ): Promise<boolean> => {
    const yesterday = addDaysISO(targetDate, -1);
    await fetchDateIfNeeded(yesterday);

    const yesterdayMeals = stateRef.current.meals.filter(
      (m) => m.date === yesterday && m.mealType === mealType
    );
    if (yesterdayMeals.length === 0) return false;
    for (const ym of yesterdayMeals) {
      await addMeal({
        date: targetDate,
        mealType,
        title: ym.title,
        items: ym.items.map((it) => ({ ...it, id: generateId('rep') })),
      });
    }
    return true;
  };

  // Custom Personal Foods
  const addCustomFood = async (
    foodInput: Omit<CustomFoodItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<CustomFoodItem> => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const now = new Date().toISOString();
    const item: CustomFoodItem = {
      ...foodInput,
      id: generateId('cfood'),
      userId: uid,
      createdAt: now,
      updatedAt: now,
    };
    commitState((prev) => ({
      ...prev,
      customFoods: [item, ...(prev.customFoods || [])],
    }));
    await persistSubdoc('customFoods', item.id, { ...item }, 'Saving custom food');
    pushToast({
      title: 'Custom Food Saved',
      description: `"${item.name}" is now available in your food search.`,
      type: 'info',
    });
    return item;
  };

  const updateCustomFood = async (
    id: string,
    updated: Partial<CustomFoodItem>
  ) => {
    const existing = (stateRef.current.customFoods || []).find((cf) => cf.id === id);
    if (!existing) return;

    const saved: CustomFoodItem = {
      ...existing,
      ...updated,
      updatedAt: new Date().toISOString(),
    };

    commitState((prev) => ({
      ...prev,
      customFoods: (prev.customFoods || []).map((cf) => (cf.id === id ? saved : cf)),
    }));

    await persistSubdoc('customFoods', id, { ...saved }, 'Updating custom food');
    pushToast({
      title: 'Custom Food Updated',
      description: 'Changes saved to your food library.',
      type: 'info',
    });
  };

  const deleteCustomFood = async (id: string) => {
    commitState((prev) => ({
      ...prev,
      customFoods: (prev.customFoods || []).filter((cf) => cf.id !== id),
    }));
    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await deleteUserSubdocFromFirestore(
          firebaseUserRef.current.uid,
          'customFoods',
          id
        );
      } catch (err) {
        reportSyncError('Deleting custom food', err);
      }
    }
  };

  // Water
  const addWater = async (date: string, deltaMl: number) => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const prevLog = stateRef.current.dailyLogs[date];
    const nextWaterMl = Math.max(0, (prevLog?.waterMl ?? 0) + deltaMl);

    const nextState = commitState(
      (prev) => {
        const existing = prev.dailyLogs[date] || {
          id: date,
          userId: uid,
          date,
          waterMl: 0,
          completedGoals: [],
          xpAwardedKeys: [],
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...existing,
              waterMl: nextWaterMl,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      },
      deltaMl > 0 ? 5 : 0,
      deltaMl > 0 ? `Logged +${deltaMl}ml water` : undefined,
      date
    );

    await persistDailyLog(date, nextState);
  };

  // Workouts
  const addWorkout = async (
    workoutInput: Omit<WorkoutLog, 'id' | 'userId' | 'createdAt'>
  ) => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const entry: WorkoutLog = {
      ...workoutInput,
      id: generateId('wo'),
      userId: uid,
      createdAt: new Date().toISOString(),
    };
    const nextState = commitState(
      (prev) => ({
        ...prev,
        workouts: [entry, ...prev.workouts],
      }),
      60,
      `Completed ${entry.title}`,
      entry.date
    );

    await persistSubdoc('workouts', entry.id, { ...entry }, 'Saving workout');
    await persistDailyLog(entry.date, nextState);
  };

  const updateWorkout = async (
    id: string,
    updates: Partial<Omit<WorkoutLog, 'id' | 'userId' | 'createdAt'>>
  ) => {
    const existing = stateRef.current.workouts.find((w) => w.id === id);
    if (!existing) return;
    const updated: WorkoutLog = { ...existing, ...updates };
    const nextState = commitState((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) => (w.id === id ? updated : w)),
    }));
    await persistSubdoc('workouts', id, { ...updated }, 'Updating workout');
    await persistDailyLog(updated.date, nextState);
  };

  const deleteWorkout = async (id: string) => {
    const existing = stateRef.current.workouts.find((w) => w.id === id);
    const nextState = commitState(
      (prev) => ({
        ...prev,
        workouts: prev.workouts.filter((w) => w.id !== id),
      }),
      0,
      undefined,
      existing?.date
    );

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await deleteUserSubdocFromFirestore(
          firebaseUserRef.current.uid,
          'workouts',
          id
        );
        if (existing) {
          await persistDailyLog(existing.date, nextState);
        }
      } catch (err) {
        reportSyncError('Deleting workout', err);
      }
    }
  };

  const addCustomExercise = async (
    exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>
  ) => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const entry: ExerciseDefinition = {
      ...exercise,
      id: generateId('ex'),
      isCustom: true,
    };
    commitState((prev) => ({
      ...prev,
      customExercises: [entry, ...prev.customExercises],
    }));
    await persistSubdoc(
      'customExercises',
      entry.id,
      { ...entry, userId: uid },
      'Saving custom exercise'
    );
  };

  // Running
  const addRunningSession = async (
    runInput: Omit<RunningSession, 'id' | 'userId' | 'createdAt'>
  ) => {
    const uid = firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const entry: RunningSession = {
      ...runInput,
      id: generateId('run'),
      userId: uid,
      createdAt: new Date().toISOString(),
    };
    const nextState = commitState(
      (prev) => ({
        ...prev,
        runningSessions: [entry, ...prev.runningSessions],
      }),
      55,
      `Logged ${entry.distanceKm} km run`,
      entry.date
    );

    await persistSubdoc(
      'runningSessions',
      entry.id,
      { ...entry },
      'Saving running session'
    );
    await persistDailyLog(entry.date, nextState);
  };

  const updateRunningSession = async (
    id: string,
    updates: Partial<Omit<RunningSession, 'id' | 'userId' | 'createdAt'>>
  ) => {
    const existing = stateRef.current.runningSessions.find((r) => r.id === id);
    if (!existing) return;
    const updated: RunningSession = { ...existing, ...updates };
    const nextState = commitState((prev) => ({
      ...prev,
      runningSessions: prev.runningSessions.map((r) =>
        r.id === id ? updated : r
      ),
    }));
    await persistSubdoc(
      'runningSessions',
      id,
      { ...updated },
      'Updating running session'
    );
    await persistDailyLog(updated.date, nextState);
  };

  const deleteRunningSession = async (id: string) => {
    const existing = stateRef.current.runningSessions.find((r) => r.id === id);
    const nextState = commitState(
      (prev) => ({
        ...prev,
        runningSessions: prev.runningSessions.filter((r) => r.id !== id),
      }),
      0,
      undefined,
      existing?.date
    );

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await deleteUserSubdocFromFirestore(
          firebaseUserRef.current.uid,
          'runningSessions',
          id
        );
        if (existing) {
          await persistDailyLog(existing.date, nextState);
        }
      } catch (err) {
        reportSyncError('Deleting running session', err);
      }
    }
  };

  // Steps / Walking (persisted inside dailyLogs/{date} for zero-rule-friction sync)
  const getEffectiveWeightKg = (date: string): number | null => {
    const curr = stateRef.current;
    const forDate = curr.weightEntries.find((w) => w.date === date);
    if (forDate?.weightKg) return forDate.weightKg;
    const latest = [...curr.weightEntries].sort((a, b) =>
      b.date.localeCompare(a.date)
    )[0];
    return latest?.weightKg ?? curr.profile?.currentWeightKg ?? null;
  };

  const addStepEntry = async (input: {
    date: string;
    steps: number;
    note?: string;
  }) => {
    const safeSteps = Math.max(1, Math.round(input.steps));
    const uid =
      firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const est = estimateStepCalories(safeSteps, getEffectiveWeightKg(input.date));
    const now = new Date().toISOString();
    const newEntry: StepEntry = {
      id: generateId('step'),
      date: input.date,
      steps: safeSteps,
      estimatedCaloriesBurned: est.calories,
      isEstimated: true,
      weightKgUsed: est.weightKgUsed,
      usedFallbackWeight: est.usedFallbackWeight,
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      createdAt: now,
      updatedAt: now,
    };

    const nextState = commitState(
      (prev) => {
        const existingLog =
          prev.dailyLogs[input.date] || buildUpdatedDailyLog(uid, input.date, prev);
        const nextEntries = [...(existingLog.stepEntries || []), newEntry];
        const totalSteps = nextEntries.reduce((s, e) => s + e.steps, 0);
        const totalCals = nextEntries.reduce(
          (s, e) => s + e.estimatedCaloriesBurned,
          0
        );
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [input.date]: {
              ...existingLog,
              steps: totalSteps,
              stepCaloriesBurned: totalCals,
              stepEntries: nextEntries,
              updatedAt: now,
            },
          },
        };
      },
      20,
      `Logged ${safeSteps.toLocaleString()} steps`,
      input.date
    );

    await persistDailyLog(input.date, nextState);
  };

  const updateStepEntry = async (
    date: string,
    id: string,
    updates: { steps: number; note?: string }
  ) => {
    const safeSteps = Math.max(1, Math.round(updates.steps));
    const uid =
      firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const est = estimateStepCalories(safeSteps, getEffectiveWeightKg(date));
    const now = new Date().toISOString();

    const nextState = commitState((prev) => {
      const existingLog =
        prev.dailyLogs[date] || buildUpdatedDailyLog(uid, date, prev);
      const nextEntries = (existingLog.stepEntries || []).map((e) =>
        e.id === id
          ? {
              ...e,
              steps: safeSteps,
              estimatedCaloriesBurned: est.calories,
              weightKgUsed: est.weightKgUsed,
              usedFallbackWeight: est.usedFallbackWeight,
              ...(updates.note?.trim() ? { note: updates.note.trim() } : {}),
              updatedAt: now,
            }
          : e
      );
      const totalSteps = nextEntries.reduce((s, e) => s + e.steps, 0);
      const totalCals = nextEntries.reduce(
        (s, e) => s + e.estimatedCaloriesBurned,
        0
      );
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...existingLog,
            steps: totalSteps,
            stepCaloriesBurned: totalCals,
            stepEntries: nextEntries,
            updatedAt: now,
          },
        },
      };
    });

    await persistDailyLog(date, nextState);
  };

  const deleteStepEntry = async (date: string, id: string) => {
    const uid =
      firebaseUserRef.current?.uid || stateRef.current.profile?.uid || activeUid;
    const now = new Date().toISOString();

    const nextState = commitState((prev) => {
      const existingLog =
        prev.dailyLogs[date] || buildUpdatedDailyLog(uid, date, prev);
      const nextEntries = (existingLog.stepEntries || []).filter(
        (e) => e.id !== id
      );
      const totalSteps = nextEntries.reduce((s, e) => s + e.steps, 0);
      const totalCals = nextEntries.reduce(
        (s, e) => s + e.estimatedCaloriesBurned,
        0
      );
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...existingLog,
            steps: totalSteps,
            stepCaloriesBurned: totalCals,
            stepEntries: nextEntries,
            updatedAt: now,
          },
        },
      };
    });

    await persistDailyLog(date, nextState);
  };

  // Weight
  const logWeight = async (
    entryInput: Omit<WeightEntry, 'id' | 'userId' | 'createdAt'>
  ) => {
    const prev = stateRef.current;
    const uid = firebaseUserRef.current?.uid || prev.profile?.uid || activeUid;
    const now = new Date().toISOString();
    const existingIdx = prev.weightEntries.findIndex(
      (w) => w.date === entryInput.date
    );

    const savedEntry: WeightEntry =
      existingIdx >= 0
        ? {
            ...prev.weightEntries[existingIdx],
            ...entryInput,
          }
        : {
            ...entryInput,
            id: generateId('wt'),
            userId: uid,
            createdAt: now,
          };

    const nextWeights =
      existingIdx >= 0
        ? prev.weightEntries.map((w, i) => (i === existingIdx ? savedEntry : w))
        : [...prev.weightEntries, savedEntry];

    const sorted = [...nextWeights].sort((a, b) => a.date.localeCompare(b.date));
    const latestWeight = sorted[sorted.length - 1]?.weightKg;

    const updatedProfile: UserProfile | null = prev.profile
      ? {
          ...prev.profile,
          currentWeightKg: latestWeight ?? prev.profile.currentWeightKg,
          updatedAt: now,
        }
      : null;

    const nextTargets = updatedProfile
      ? calculateNutritionTargets(updatedProfile)
      : prev.targets;

    commitState(
      (curr) => ({
        ...curr,
        weightEntries: nextWeights,
        profile: updatedProfile,
        targets: nextTargets,
      }),
      20,
      `Logged weight: ${entryInput.weightKg.toFixed(1)} kg`,
      entryInput.date
    );

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await syncUserSubdocToFirestore(uid, 'weightEntries', savedEntry.id, {
          ...savedEntry,
        });
        if (updatedProfile) {
          await syncUserRootDocToFirestore(uid, {
            profile: updatedProfile,
            nutritionTargets: nextTargets,
          });
        }
      } catch (err) {
        reportSyncError('Saving weight log', err);
      }
    }
  };

  const deleteWeightEntry = async (id: string) => {
    const prev = stateRef.current;
    const uid = firebaseUserRef.current?.uid || prev.profile?.uid || activeUid;
    const remaining = prev.weightEntries.filter((w) => w.id !== id);
    const sorted = [...remaining].sort((a, b) => a.date.localeCompare(b.date));
    const latestWeight =
      sorted[sorted.length - 1]?.weightKg ?? prev.profile?.startingWeightKg;

    const updatedProfile: UserProfile | null =
      prev.profile && latestWeight !== undefined
        ? {
            ...prev.profile,
            currentWeightKg: latestWeight,
            updatedAt: new Date().toISOString(),
          }
        : prev.profile;

    commitState((curr) => ({
      ...curr,
      weightEntries: remaining,
      profile: updatedProfile,
      targets: updatedProfile
        ? calculateNutritionTargets(updatedProfile)
        : curr.targets,
    }));

    if (authModeRef.current === 'firebase' && firebaseUserRef.current) {
      try {
        await deleteUserSubdocFromFirestore(uid, 'weightEntries', id);
        if (updatedProfile) {
          await syncUserRootDocToFirestore(uid, { profile: updatedProfile });
        }
      } catch (err) {
        reportSyncError('Deleting weight entry', err);
      }
    }
  };

  // Export CSV
  const exportHistoryCSV = async () => {
    await ensureHistoryLoaded();
    const currentState = stateRef.current;
    const rows: string[] = [
      'Type,Date,Title_or_Category,Primary_Value,Secondary_Value,Calories,Protein_g,Carbs_g,Fat_g,Notes',
    ];
    currentState.meals.forEach((m) => {
      rows.push(
        `Meal,${m.date},"${m.mealType} - ${m.title.replace(/"/g, '""')}",${m.items.length} items,,${m.totalCalories},${m.totalProtein},${m.totalCarbs},${m.totalFat},""`
      );
    });
    currentState.workouts.forEach((w) => {
      const detail = w.musclesTrained?.length
        ? w.musclesTrained.join(' + ')
        : `${w.exercises.length} exercises`;
      rows.push(
        `Workout,${w.date},"${w.title.replace(/"/g, '""')}",${w.durationMinutes} min,${detail},${w.estimatedCaloriesBurned},,,,"${(w.notes || '').replace(/"/g, '""')}"`
      );
    });
    currentState.runningSessions.forEach((r) => {
      rows.push(
        `Run,${r.date},${r.runningType},${r.distanceKm} km,${r.durationMinutes} min,${r.estimatedCaloriesBurned},,,,"${(r.notes || '').replace(/"/g, '""')}"`
      );
    });
    currentState.weightEntries.forEach((wt) => {
      rows.push(
        `Weight,${wt.date},Weigh-in,${wt.weightKg} kg,,,,,"${(wt.note || '').replace(/"/g, '""')}"`
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cuttrack-history-${getTodayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppContext.Provider
      value={{
        ready,
        dataLoading,
        syncError,
        clearSyncError,
        authMode,
        firebaseUser,
        isFirebaseConfigured,
        state,
        today,
        selectedDate,
        setSelectedDate,
        ensureHistoryLoaded,
        toasts,
        dismissToast,
        pushToast,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        continueLocally,
        enterDemoMode,
        signOut,
        completeOnboarding,
        updateProfile,
        saveHeroPersonalization,
        resetHeroPersonalization,
        addMeal,
        updateMeal,
        deleteMeal,
        saveFoodOrRecipe,
        deleteSavedFood,
        repeatYesterdayMeal,
        copyMealToDate,
        addCustomFood,
        updateCustomFood,
        deleteCustomFood,
        addWater,
        addWorkout,
        updateWorkout,
        deleteWorkout,
        addCustomExercise,
        addRunningSession,
        updateRunningSession,
        deleteRunningSession,
        addStepEntry,
        updateStepEntry,
        deleteStepEntry,
        logWeight,
        deleteWeightEntry,
        exportHistoryCSV,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
