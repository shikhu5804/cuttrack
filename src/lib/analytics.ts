import { addDaysISO, getTodayISO } from '@/lib/utils';
import { estimateStepCalories } from '@/lib/exercise-library';
import { getDayOfWeekKey, sumMicronutrients } from '@/lib/nutrition';
import type {
  AppState,
  DailyGoalKey,
  Micronutrients,
  NutritionTargets,
  UserProfile,
} from '@/types/cuttrack';

export interface DailySummary {
  date: string;
  caloriesConsumed: number;
  proteinConsumed: number;
  carbsConsumed: number;
  fatConsumed: number;
  micronutrients: Micronutrients;
  workoutCaloriesBurned: number;
  runningCaloriesBurned: number;
  stepsCount: number;
  stepCaloriesBurned: number;
  totalExerciseCalories: number;
  /**
   * Remaining calorie budget is calculated from the user's daily calorie target
   * minus food calories consumed. Exercise calories are displayed separately so
   * users do not accidentally double-count TDEE activity multipliers.
   */
  remainingCalorieBudget: number;
  netEnergyVsTarget: number;
  waterMl: number;
  waterTargetMl: number;
  loggedWeightKg: number | null;
  mealsCount: number;
  workoutsCount: number;
  runsCount: number;
  runningDistanceKm: number;
  isRunScheduled: boolean;
  isRestDay: boolean;
  goals: {
    key: DailyGoalKey;
    label: string;
    completed: boolean;
    applicable: boolean;
  }[];
  completionPct: number;
  status: 'green' | 'yellow' | 'red' | 'grey';
}

export function computeDailySummary(
  state: AppState,
  date: string
): DailySummary {
  const profile = state.profile;
  const targets = state.targets;
  const calorieTarget = targets?.dailyCalorieTarget ?? 2000;
  const proteinTarget = targets?.proteinGrams ?? 150;
  const waterTargetMl = targets?.waterMl ?? 2800;

  const dayMeals = state.meals.filter((m) => m.date === date);
  const dayWorkouts = state.workouts.filter((w) => w.date === date);
  const dayRuns = state.runningSessions.filter((r) => r.date === date);
  const dayWeight = state.weightEntries.find((w) => w.date === date);
  const dayLog = state.dailyLogs[date];

  const caloriesConsumed = dayMeals.reduce((sum, m) => sum + m.totalCalories, 0);
  const proteinConsumed = Number(
    dayMeals.reduce((sum, m) => sum + m.totalProtein, 0).toFixed(1)
  );
  const carbsConsumed = Number(
    dayMeals.reduce((sum, m) => sum + m.totalCarbs, 0).toFixed(1)
  );
  const fatConsumed = Number(
    dayMeals.reduce((sum, m) => sum + m.totalFat, 0).toFixed(1)
  );

  const allItems = dayMeals.flatMap((m) => m.items);
  const micronutrients = sumMicronutrients(allItems);

  const workoutCaloriesBurned = dayWorkouts.reduce(
    (sum, w) => sum + w.estimatedCaloriesBurned,
    0
  );
  const runningCaloriesBurned = dayRuns.reduce(
    (sum, r) => sum + r.estimatedCaloriesBurned,
    0
  );

  const sortedWeights = [...state.weightEntries].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const effectiveWeightKg =
    dayWeight?.weightKg ??
    sortedWeights[sortedWeights.length - 1]?.weightKg ??
    profile?.currentWeightKg ??
    null;

  const stepEntriesForDay = dayLog?.stepEntries ?? [];
  const stepsCount =
    stepEntriesForDay.length > 0
      ? stepEntriesForDay.reduce((sum, s) => sum + s.steps, 0)
      : dayLog?.steps ?? 0;
  const stepCaloriesBurned =
    stepsCount > 0
      ? estimateStepCalories(stepsCount, effectiveWeightKg).calories
      : 0;

  // Combine gym, running, and walking step calories into total daily burn
  const totalExerciseCalories =
    workoutCaloriesBurned + runningCaloriesBurned + stepCaloriesBurned;
  const runningDistanceKm = Number(
    dayRuns.reduce((sum, r) => sum + r.distanceKm, 0).toFixed(2)
  );

  // Do NOT add exercise calories back to budget automatically to prevent double-counting
  const remainingCalorieBudget = calorieTarget - caloriesConsumed;
  const netEnergyVsTarget = caloriesConsumed - totalExerciseCalories;

  const waterMl = dayLog?.waterMl ?? 0;
  const loggedWeightKg = dayWeight?.weightKg ?? null;

  const dayKey = getDayOfWeekKey(date);
  const splitDay = profile?.weeklySplit.find((d) => d.day === dayKey);
  const isRestDay = splitDay?.isRest ?? false;
  const isRunScheduled = splitDay?.hasRunning ?? false;

  const hasAnyLog =
    dayMeals.length > 0 ||
    dayWorkouts.length > 0 ||
    dayRuns.length > 0 ||
    stepsCount > 0 ||
    loggedWeightKg !== null ||
    waterMl > 0;

  // Goal checks
  const withinCalories =
    dayMeals.length > 0 && caloriesConsumed <= calorieTarget + 100 && caloriesConsumed >= calorieTarget * 0.55;
  const hitProtein = proteinConsumed >= proteinTarget * 0.9;
  const completeWorkout = dayWorkouts.length > 0;
  const completeRun = dayRuns.length > 0;
  const sufficientWater = waterMl >= waterTargetMl * 0.85;
  const logWeight = loggedWeightKg !== null;
  const completeDiary = dayMeals.length >= 2;

  const goals: DailySummary['goals'] = [
    {
      key: 'within_calories',
      label: 'Stay within calorie target',
      completed: withinCalories,
      applicable: true,
    },
    {
      key: 'hit_protein',
      label: 'Hit protein target (90%+)',
      completed: hitProtein,
      applicable: true,
    },
    {
      key: 'complete_workout',
      label: isRestDay ? 'Active recovery / Rest' : 'Complete gym workout',
      completed: isRestDay ? true : completeWorkout,
      applicable: !isRestDay,
    },
    {
      key: 'complete_run',
      label: 'Complete scheduled run',
      completed: completeRun,
      applicable: isRunScheduled,
    },
    {
      key: 'sufficient_water',
      label: 'Drink sufficient water',
      completed: sufficientWater,
      applicable: true,
    },
    {
      key: 'log_weight',
      label: 'Log body weight',
      completed: logWeight,
      applicable: true,
    },
    {
      key: 'complete_diary',
      label: 'Complete food diary (2+ meals)',
      completed: completeDiary,
      applicable: true,
    },
  ];

  const applicableGoals = goals.filter((g) => g.applicable);
  const completedCount = applicableGoals.filter((g) => g.completed).length;
  const completionPct =
    applicableGoals.length > 0
      ? Math.round((completedCount / applicableGoals.length) * 100)
      : 0;

  let status: DailySummary['status'] = 'grey';
  if (hasAnyLog) {
    if (completionPct >= 75) status = 'green';
    else if (completionPct >= 40) status = 'yellow';
    else status = 'red';
  }

  return {
    date,
    caloriesConsumed,
    proteinConsumed,
    carbsConsumed,
    fatConsumed,
    micronutrients,
    workoutCaloriesBurned,
    runningCaloriesBurned,
    stepsCount,
    stepCaloriesBurned,
    totalExerciseCalories,
    remainingCalorieBudget,
    netEnergyVsTarget,
    waterMl,
    waterTargetMl,
    loggedWeightKg,
    mealsCount: dayMeals.length,
    workoutsCount: dayWorkouts.length,
    runsCount: dayRuns.length,
    runningDistanceKm,
    isRunScheduled,
    isRestDay,
    goals,
    completionPct,
    status,
  };
}

export interface WeightTrendPoint {
  date: string;
  shortDate: string;
  weightKg: number;
  movingAvg7d: number;
  targetWeightKg: number;
}

export function buildWeightTrendSeries(
  weightEntries: AppState['weightEntries'],
  targetWeightKg: number
): WeightTrendPoint[] {
  const sorted = [...weightEntries].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((entry, idx) => {
    const windowStart = Math.max(0, idx - 6);
    const slice = sorted.slice(windowStart, idx + 1);
    const avg =
      slice.reduce((sum, item) => sum + item.weightKg, 0) / slice.length;
    return {
      date: entry.date,
      shortDate: entry.date.slice(5),
      weightKg: Number(entry.weightKg.toFixed(2)),
      movingAvg7d: Number(avg.toFixed(2)),
      targetWeightKg,
    };
  });
}

export function getEstimatedWeeksToTarget(
  profile: UserProfile | null,
  weightEntries: AppState['weightEntries']
): number | null {
  if (!profile) return null;
  const sorted = [...weightEntries].sort((a, b) => a.date.localeCompare(b.date));
  const current = sorted[sorted.length - 1]?.weightKg ?? profile.currentWeightKg;
  const diff = Math.abs(current - profile.targetWeightKg);
  if (diff < 0.2) return 0;
  const rate = Math.max(0.25, profile.weeklyWeightChangeKg || 0.5);
  return Math.ceil(diff / rate);
}

export function generateGroundedInsights(
  state: AppState,
  targets: NutritionTargets | null
): string[] {
  const insights: string[] = [];
  const today = getTodayISO();
  const last7Dates = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i));
  const prev7Dates = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -13 + i));

  const last7Meals = state.meals.filter((m) => last7Dates.includes(m.date));
  const trackedMealDays = new Set(last7Meals.map((m) => m.date));

  if (trackedMealDays.size > 0 && targets) {
    const totalProtein = last7Meals.reduce((s, m) => s + m.totalProtein, 0);
    const avgProtein = Math.round(totalProtein / trackedMealDays.size);
    const totalCalories = last7Meals.reduce((s, m) => s + m.totalCalories, 0);
    const avgCalories = Math.round(totalCalories / trackedMealDays.size);

    if (avgProtein < targets.proteinGrams * 0.9) {
      insights.push(
        `Your average protein intake across ${trackedMealDays.size} logged day(s) this week is ${avgProtein}g/day, below your ${targets.proteinGrams}g target.`
      );
    } else {
      insights.push(
        `Strong protein consistency: averaging ${avgProtein}g/day across ${trackedMealDays.size} logged day(s) vs your ${targets.proteinGrams}g target.`
      );
    }

    const calDiff = avgCalories - targets.dailyCalorieTarget;
    if (Math.abs(calDiff) <= 120) {
      insights.push(
        `Your 7-day average intake (${avgCalories} kcal) is dialed right onto your ${targets.dailyCalorieTarget} kcal target.`
      );
    } else if (calDiff > 120) {
      insights.push(
        `Your 7-day average intake is ${avgCalories} kcal (+${calDiff} kcal above target). Review evening snacks or liquid calories.`
      );
    } else {
      insights.push(
        `Your 7-day average intake is ${avgCalories} kcal (${Math.abs(calDiff)} kcal under target). Ensure you aren't under-fueling recovery.`
      );
    }
  } else {
    insights.push('Log meals for at least 2 days to unlock calorie and macro trend insights.');
  }

  const last7Workouts = state.workouts.filter((w) => last7Dates.includes(w.date)).length;
  const prev7Workouts = state.workouts.filter((w) => prev7Dates.includes(w.date)).length;
  if (last7Workouts > 0 || prev7Workouts > 0) {
    const planned = state.profile?.gymDaysPerWeek ?? 5;
    if (last7Workouts > prev7Workouts) {
      insights.push(
        `Your workout consistency improved: ${last7Workouts} workouts in the last 7 days vs ${prev7Workouts} the prior week (plan: ${planned}/wk).`
      );
    } else {
      insights.push(
        `You completed ${last7Workouts} out of ${planned} planned gym workouts over the last 7 days.`
      );
    }
  }

  const trend = buildWeightTrendSeries(
    state.weightEntries,
    state.profile?.targetWeightKg ?? 70
  );
  if (trend.length >= 4) {
    const latest = trend[trend.length - 1];
    const earlier = trend[Math.max(0, trend.length - 7)];
    const delta = Number((latest.movingAvg7d - earlier.movingAvg7d).toFixed(2));
    if (delta < -0.1) {
      insights.push(
        `Your 7-day rolling weight average is trending downward (${delta} kg change, now ${latest.movingAvg7d} kg).`
      );
    } else if (delta > 0.1) {
      insights.push(
        `Your 7-day rolling weight average shifted by +${delta} kg (now ${latest.movingAvg7d} kg). Evaluate weekly calorie adherence rather than single-day scale spikes.`
      );
    } else {
      insights.push(
        `Your 7-day rolling weight average is holding steady around ${latest.movingAvg7d} kg.`
      );
    }
  }

  return insights;
}

