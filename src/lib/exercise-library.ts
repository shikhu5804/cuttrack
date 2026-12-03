import type { ExerciseDefinition, MuscleGroup } from '@/types/cuttrack';

export const EXERCISE_LIBRARY: ExerciseDefinition[] = [
  // Chest
  { id: 'bench-press', name: 'Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', met: 6.0 },
  { id: 'incline-db-press', name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbells', met: 5.5 },
  { id: 'cable-chest-fly', name: 'Cable Chest Fly', muscleGroup: 'Chest', equipment: 'Cable', met: 4.5 },
  { id: 'push-ups', name: 'Push-Ups', muscleGroup: 'Chest', equipment: 'Bodyweight', met: 5.0 },
  { id: 'chest-dips', name: 'Weighted Chest Dips', muscleGroup: 'Chest', equipment: 'Bodyweight', met: 5.5 },
  // Back
  { id: 'pull-ups', name: 'Pull-Ups', muscleGroup: 'Back', equipment: 'Bodyweight', met: 6.0 },
  { id: 'lat-pulldown', name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable', met: 5.0 },
  { id: 'barbell-row', name: 'Bent-Over Barbell Row', muscleGroup: 'Back', equipment: 'Barbell', met: 6.0 },
  { id: 'seated-cable-row', name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable', met: 5.0 },
  { id: 'db-row', name: 'Single-Arm Dumbbell Row', muscleGroup: 'Back', equipment: 'Dumbbells', met: 5.2 },
  { id: 'deadlift', name: 'Conventional Deadlift', muscleGroup: 'Back', equipment: 'Barbell', met: 6.5 },
  // Legs
  { id: 'barbell-squat', name: 'Barbell Back Squat', muscleGroup: 'Legs', equipment: 'Barbell', met: 6.5 },
  { id: 'leg-press', name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine', met: 5.5 },
  { id: 'romanian-deadlift', name: 'Romanian Deadlift', muscleGroup: 'Legs', equipment: 'Barbell', met: 6.0 },
  { id: 'walking-lunges', name: 'Dumbbell Walking Lunges', muscleGroup: 'Legs', equipment: 'Dumbbells', met: 5.8 },
  { id: 'leg-curl', name: 'Seated Leg Curl', muscleGroup: 'Legs', equipment: 'Machine', met: 4.5 },
  { id: 'leg-extension', name: 'Leg Extension', muscleGroup: 'Legs', equipment: 'Machine', met: 4.5 },
  { id: 'calf-raise', name: 'Standing Calf Raise', muscleGroup: 'Legs', equipment: 'Machine', met: 4.0 },
  // Shoulders
  { id: 'ohp', name: 'Overhead Barbell Press', muscleGroup: 'Shoulders', equipment: 'Barbell', met: 5.8 },
  { id: 'db-shoulder-press', name: 'Seated Dumbbell Shoulder Press', muscleGroup: 'Shoulders', equipment: 'Dumbbells', met: 5.5 },
  { id: 'lateral-raise', name: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Dumbbells', met: 4.2 },
  { id: 'face-pull', name: 'Cable Face Pull', muscleGroup: 'Shoulders', equipment: 'Cable', met: 4.2 },
  { id: 'rear-delt-fly', name: 'Rear Delt Pec Deck Fly', muscleGroup: 'Shoulders', equipment: 'Machine', met: 4.0 },
  // Biceps
  { id: 'barbell-curl', name: 'Barbell Bicep Curl', muscleGroup: 'Biceps', equipment: 'Barbell', met: 4.5 },
  { id: 'incline-db-curl', name: 'Incline Dumbbell Curl', muscleGroup: 'Biceps', equipment: 'Dumbbells', met: 4.2 },
  { id: 'hammer-curl', name: 'Hammer Curl', muscleGroup: 'Biceps', equipment: 'Dumbbells', met: 4.2 },
  { id: 'preacher-curl', name: 'EZ-Bar Preacher Curl', muscleGroup: 'Biceps', equipment: 'Barbell', met: 4.2 },
  // Triceps
  { id: 'tricep-pushdown', name: 'Rope Tricep Pushdown', muscleGroup: 'Triceps', equipment: 'Cable', met: 4.2 },
  { id: 'overhead-tricep-ext', name: 'Overhead Cable Tricep Extension', muscleGroup: 'Triceps', equipment: 'Cable', met: 4.2 },
  { id: 'skull-crushers', name: 'EZ-Bar Skull Crushers', muscleGroup: 'Triceps', equipment: 'Barbell', met: 4.5 },
  // Core
  { id: 'hanging-leg-raise', name: 'Hanging Leg Raises', muscleGroup: 'Core', equipment: 'Bodyweight', met: 4.8 },
  { id: 'cable-crunch', name: 'Kneeling Cable Crunch', muscleGroup: 'Core', equipment: 'Cable', met: 4.5 },
  { id: 'plank', name: 'Weighted Plank', muscleGroup: 'Core', equipment: 'Bodyweight', met: 4.0 },
  // Cardio
  { id: 'stair-climber', name: 'Stair Climber', muscleGroup: 'Cardio', equipment: 'Machine', met: 7.5 },
  { id: 'cycling', name: 'Stationary Cycling (Moderate)', muscleGroup: 'Cardio', equipment: 'Machine', met: 7.0 },
  { id: 'jump-rope', name: 'Jump Rope', muscleGroup: 'Cardio', equipment: 'Bodyweight', met: 9.5 },
];

export const MUSCLE_GROUP_MET: Record<MuscleGroup, number> = {
  Legs: 6.5,
  'Full Body': 6.4,
  Cardio: 7.2,
  Back: 5.8,
  Chest: 5.6,
  Shoulders: 5.0,
  Biceps: 4.3,
  Triceps: 4.3,
  Core: 4.5,
};

export function estimateMuscleWorkoutCalories(
  muscles: MuscleGroup[],
  durationMinutes: number,
  weightKg: number
): number {
  const avgMet =
    muscles.length > 0
      ? muscles.reduce((sum, m) => sum + (MUSCLE_GROUP_MET[m] ?? 5.5), 0) /
        muscles.length
      : 5.5;
  return estimateWorkoutCalories(durationMinutes, weightKg, avgMet);
}

export function estimateWorkoutCalories(
  durationMinutes: number,
  weightKg: number,
  avgMet = 5.5
): number {
  const safeDuration = Math.max(5, durationMinutes);
  const safeWeight = Math.max(40, weightKg);
  // Standard MET formula: kcal/min = (MET * 3.5 * weightKg) / 200
  return Math.round(((avgMet * 3.5 * safeWeight) / 200) * safeDuration);
}

export function estimateRunningCalories(
  distanceKm: number,
  durationMinutes: number,
  weightKg: number,
  inclinePercent = 0
): number {
  const safeWeight = Math.max(40, weightKg);
  const safeDist = Math.max(0.1, distanceKm);
  const baseKcal = safeDist * safeWeight * 1.036;
  const inclineMultiplier = 1 + Math.max(0, inclinePercent) * 0.045;
  const timeFloor = durationMinutes * 3.5;
  return Math.round(Math.max(timeFloor, baseKcal * inclineMultiplier));
}

export const STEP_FALLBACK_WEIGHT_KG = 70;

export function estimateStepCalories(
  steps: number,
  weightKg?: number | null
): {
  calories: number;
  weightKgUsed: number;
  usedFallbackWeight: boolean;
} {
  const safeSteps = Math.max(0, Math.round(steps));
  const hasWeight = typeof weightKg === 'number' && Number.isFinite(weightKg) && weightKg > 0;
  const weightKgUsed = hasWeight ? weightKg : STEP_FALLBACK_WEIGHT_KG;
  // Walking energy expenditure scales linearly with body weight (~0.0005 kcal per step per kg)
  const calories = Math.round(safeSteps * weightKgUsed * 0.0005);
  return {
    calories,
    weightKgUsed,
    usedFallbackWeight: !hasWeight,
  };
}

