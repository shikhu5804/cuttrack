import type {
  AchievementBadge,
  GamificationState,
  RunningSession,
  UserLevelName,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from '@/types/cuttrack';

export const LEVEL_THRESHOLDS: { level: UserLevelName; minXp: number }[] = [
  { level: 'Beginner', minXp: 0 },
  { level: 'Consistent', minXp: 400 },
  { level: 'Disciplined', minXp: 1100 },
  { level: 'Athlete', minXp: 2400 },
  { level: 'Elite', minXp: 4500 },
];

export function computeLevelFromXP(xp: number): {
  level: UserLevelName;
  nextLevel: UserLevelName | null;
  currentMinXp: number;
  nextMinXp: number;
  progressPct: number;
} {
  let idx = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) idx = i;
  }
  const current = LEVEL_THRESHOLDS[idx];
  const next = LEVEL_THRESHOLDS[idx + 1] ?? null;
  if (!next) {
    return {
      level: current.level,
      nextLevel: null,
      currentMinXp: current.minXp,
      nextMinXp: current.minXp,
      progressPct: 100,
    };
  }
  const span = next.minXp - current.minXp;
  const progressPct = Math.min(100, Math.round(((xp - current.minXp) / span) * 100));
  return {
    level: current.level,
    nextLevel: next.level,
    currentMinXp: current.minXp,
    nextMinXp: next.minXp,
    progressPct,
  };
}

export const BADGE_CATALOG: Omit<AchievementBadge, 'unlockedAt'>[] = [
  {
    id: 'first_workout',
    title: 'First Workout',
    description: 'Logged your first strength training session.',
    icon: 'Dumbbell',
    xpReward: 75,
  },
  {
    id: 'first_5k',
    title: 'First 5K',
    description: 'Completed a running session of 5 km or more.',
    icon: 'Footprints',
    xpReward: 120,
  },
  {
    id: 'streak_7',
    title: '7-Day Streak',
    description: 'Tracked activity for 7 consecutive days.',
    icon: 'Flame',
    xpReward: 150,
  },
  {
    id: 'protein_champion',
    title: 'Protein Champion',
    description: 'Hit your daily protein target at least 5 times.',
    icon: 'Beef',
    xpReward: 120,
  },
  {
    id: 'consistency_king',
    title: 'Consistency King',
    description: 'Logged meals across 14+ distinct days.',
    icon: 'Crown',
    xpReward: 200,
  },
  {
    id: 'workouts_10',
    title: '10 Workouts Completed',
    description: 'Completed 10 gym workouts.',
    icon: 'Trophy',
    xpReward: 200,
  },
  {
    id: 'tracking_30',
    title: '30 Days of Tracking',
    description: 'Tracked nutrition or activity across 30 days.',
    icon: 'CalendarCheck',
    xpReward: 350,
  },
  {
    id: 'first_2kg_lost',
    title: 'First 2 KG Lost',
    description: 'Reduced rolling average weight by 2.0 kg from starting weight.',
    icon: 'TrendingDown',
    xpReward: 250,
  },
];

export function evaluateUnlockedBadges(params: {
  currentGamification: GamificationState;
  profile: UserProfile | null;
  workouts: WorkoutLog[];
  runningSessions: RunningSession[];
  weightEntries: WeightEntry[];
  proteinHitDays: number;
  distinctTrackedDays: number;
}): { updated: GamificationState; newlyUnlocked: AchievementBadge[] } {
  const existingMap = new Map(
    params.currentGamification.badges.map((b) => [b.id, b])
  );
  const now = new Date().toISOString();
  const newlyUnlocked: AchievementBadge[] = [];

  const sortedWeights = [...params.weightEntries].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const startWeight = params.profile?.startingWeightKg ?? sortedWeights[0]?.weightKg;
  const latestWeight = sortedWeights[sortedWeights.length - 1]?.weightKg;
  const lostKg =
    startWeight && latestWeight ? Number((startWeight - latestWeight).toFixed(2)) : 0;

  const checks: Record<string, boolean> = {
    first_workout: params.workouts.length >= 1,
    first_5k: params.runningSessions.some((r) => r.distanceKm >= 5),
    streak_7: params.currentGamification.longestStreak >= 7,
    protein_champion: params.proteinHitDays >= 5,
    consistency_king: params.distinctTrackedDays >= 14,
    workouts_10: params.workouts.length >= 10,
    tracking_30: params.distinctTrackedDays >= 30,
    first_2kg_lost:
      params.profile?.primaryGoal === 'cutting' && lostKg >= 2,
  };

  let bonusXp = 0;
  const nextBadges: AchievementBadge[] = BADGE_CATALOG.map((catalogBadge) => {
    const prev = existingMap.get(catalogBadge.id);
    if (prev?.unlockedAt) return prev;
    if (checks[catalogBadge.id]) {
      const unlocked: AchievementBadge = { ...catalogBadge, unlockedAt: now };
      newlyUnlocked.push(unlocked);
      bonusXp += catalogBadge.xpReward;
      return unlocked;
    }
    return { ...catalogBadge };
  });

  const nextXp = params.currentGamification.xp + bonusXp;
  const { level } = computeLevelFromXP(nextXp);

  return {
    updated: {
      ...params.currentGamification,
      xp: nextXp,
      level,
      badges: nextBadges,
    },
    newlyUnlocked,
  };
}

