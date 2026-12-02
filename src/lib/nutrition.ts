import type {
  ActivityLevel,
  DayOfWeek,
  FoodItem,
  Micronutrients,
  NutritionTargets,
  PrimaryGoal,
  UserProfile,
  WeeklySplitDay,
} from '@/types/cuttrack';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { label: string; desc: string }> = {
  sedentary: { label: 'Sedentary', desc: 'Desk job, minimal daily movement' },
  light: { label: 'Lightly Active', desc: '1-3 light workouts or ~6k steps/day' },
  moderate: { label: 'Moderately Active', desc: '3-5 gym/run sessions/week' },
  active: { label: 'Very Active', desc: '6-7 hard training days/week' },
  very_active: { label: 'Athlete', desc: 'Physical job + intense daily training' },
};

export const DEFAULT_WEEKLY_SPLIT: WeeklySplitDay[] = [
  { day: 'monday', label: 'Monday', focus: 'Chest + Triceps', isRest: false, hasRunning: false },
  { day: 'tuesday', label: 'Tuesday', focus: 'Back + Biceps', isRest: false, hasRunning: true },
  { day: 'wednesday', label: 'Wednesday', focus: 'Legs', isRest: false, hasRunning: false },
  { day: 'thursday', label: 'Thursday', focus: 'Shoulders + Abs', isRest: false, hasRunning: true },
  { day: 'friday', label: 'Friday', focus: 'Chest + Back', isRest: false, hasRunning: false },
  { day: 'saturday', label: 'Saturday', focus: 'Arms + Cardio', isRest: false, hasRunning: true },
  { day: 'sunday', label: 'Sunday', focus: 'Rest / Recovery', isRest: true, hasRunning: false },
];

export function getDayOfWeekKey(isoDate: string): DayOfWeek {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const map: DayOfWeek[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  return map[dt.getDay()] ?? 'monday';
}

export function calculateNutritionTargets(
  profile: Pick<
    UserProfile,
    | 'age'
    | 'gender'
    | 'heightCm'
    | 'currentWeightKg'
    | 'targetWeightKg'
    | 'activityLevel'
    | 'primaryGoal'
    | 'weeklyWeightChangeKg'
    | 'gymDaysPerWeek'
  >
): NutritionTargets {
  const safetyWarnings: string[] = [];
  const heightM = Math.max(profile.heightCm, 100) / 100;
  const bmi = Number((profile.currentWeightKg / (heightM * heightM)).toFixed(1));

  let bmiCategory = 'Healthy Weight';
  if (bmi < 18.5) bmiCategory = 'Underweight';
  else if (bmi < 25) bmiCategory = 'Healthy Weight';
  else if (bmi < 30) bmiCategory = 'Overweight';
  else bmiCategory = 'Obese';

  // Mifflin-St Jeor Equation
  const genderOffset =
    profile.gender === 'male' ? 5 : profile.gender === 'female' ? -161 : -78;
  const bmr = Math.round(
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + genderOffset
  );

  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);

  // Conservative daily caloric adjustment (7700 kcal ≈ 1 kg body tissue)
  const requestedRateKg = Math.max(0, Math.min(profile.weeklyWeightChangeKg || 0.5, 1.5));
  let dailyAdjustment = 0;

  if (profile.primaryGoal === 'cutting') {
    if (requestedRateKg > 0.75) {
      safetyWarnings.push(
        `A loss rate of ${requestedRateKg.toFixed(2)} kg/week is aggressive and increases muscle loss & fatigue risk. CUTTRACK caps recommended deficits conservatively (~0.25–0.75 kg/week).`
      );
    }
    const safeRate = Math.min(requestedRateKg || 0.5, 0.75);
    dailyAdjustment = -Math.round((safeRate * 7700) / 7);
    // Keep deficit conservative between 250 and 600 kcal
    dailyAdjustment = Math.max(-600, Math.min(-250, dailyAdjustment));

    if (profile.targetWeightKg < heightM * heightM * 18.5) {
      safetyWarnings.push(
        'Your target weight corresponds to a BMI below 18.5 (underweight). Consider setting a healthier maintenance range.'
      );
    }
  } else if (profile.primaryGoal === 'bulking') {
    const safeRate = Math.min(requestedRateKg || 0.25, 0.5);
    dailyAdjustment = Math.round((safeRate * 7700) / 7);
    dailyAdjustment = Math.max(200, Math.min(450, dailyAdjustment));
  } else if (profile.primaryGoal === 'recomposition') {
    dailyAdjustment = -150;
  } else {
    dailyAdjustment = 0;
  }

  let dailyCalorieTarget = tdee + dailyAdjustment;
  const minSafeCalories = profile.gender === 'male' ? 1500 : 1200;

  if (dailyCalorieTarget < minSafeCalories) {
    safetyWarnings.push(
      `Calculated calories (${dailyCalorieTarget} kcal) fall below the safe floor of ${minSafeCalories} kcal/day. Target adjusted to ${minSafeCalories} kcal/day to protect lean mass and hormonal health.`
    );
    dailyCalorieTarget = minSafeCalories;
  }

  if (dailyCalorieTarget < bmr && profile.primaryGoal === 'cutting') {
    safetyWarnings.push(
      'Your calorie target is close to or below your BMR. Prioritize protein, sleep, and gradual progress rather than rushing.'
    );
  }

  // Macros calculation
  const proteinPerKg =
    profile.primaryGoal === 'cutting' || profile.primaryGoal === 'recomposition' ? 2.0 : 1.8;
  const proteinGrams = Math.round(profile.currentWeightKg * proteinPerKg);
  const proteinCalories = proteinGrams * 4;

  // Fat ~27% of calories, minimum 0.7g/kg
  const minFatGrams = Math.round(profile.currentWeightKg * 0.7);
  const pctFatGrams = Math.round((dailyCalorieTarget * 0.27) / 9);
  const fatGrams = Math.max(minFatGrams, pctFatGrams);
  const fatCalories = fatGrams * 9;

  const remainingCalories = Math.max(200, dailyCalorieTarget - proteinCalories - fatCalories);
  const carbsGrams = Math.round(remainingCalories / 4);

  const fiberGrams = Math.max(25, Math.round((dailyCalorieTarget / 1000) * 14));
  const waterMl = Math.round(profile.currentWeightKg * 35 + (profile.gymDaysPerWeek >= 4 ? 300 : 0));

  return {
    bmi,
    bmiCategory,
    bmr,
    tdee,
    dailyCalorieTarget,
    proteinGrams,
    carbsGrams,
    fatGrams,
    fiberGrams,
    waterMl,
    safetyWarnings,
  };
}

export function sumMicronutrients(items: Pick<FoodItem, 'micronutrients'>[]): Micronutrients {
  const keys: (keyof Micronutrients)[] = [
    'saturatedFat',
    'fiber',
    'sugar',
    'sodium',
    'potassium',
    'calcium',
    'iron',
    'magnesium',
    'zinc',
    'vitaminA',
    'vitaminB12',
    'vitaminC',
    'vitaminD',
    'vitaminE',
  ];
  const totals: Micronutrients = {};
  for (const key of keys) {
    let sum = 0;
    let hasAny = false;
    for (const item of items) {
      const val = item.micronutrients?.[key];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        sum += val;
        hasAny = true;
      }
    }
    if (hasAny) {
      totals[key] = Number(sum.toFixed(1));
    }
  }
  return totals;
}

export function scaleFoodItem(
  item: FoodItem,
  newQuantity: number,
  newUnit?: string
): FoodItem {
  const safeBaseQty = item.quantity > 0 ? item.quantity : 1;
  let ratio = Math.max(0.05, newQuantity) / safeBaseQty;
  let nextGrams = item.gramsEquivalent ? item.gramsEquivalent * ratio : undefined;
  const targetUnit = newUnit ?? item.unit;

  if (
    newUnit &&
    newUnit !== item.unit &&
    item.supportedUnits &&
    item.gramsEquivalent
  ) {
    const oldOpt = item.supportedUnits.find((u) => u.unit === item.unit);
    const newOpt = item.supportedUnits.find((u) => u.unit === newUnit);
    if (oldOpt && newOpt && oldOpt.grams > 0) {
      const baseTotalGrams = safeBaseQty * oldOpt.grams;
      const targetTotalGrams = Math.max(0.05, newQuantity) * newOpt.grams;
      ratio = targetTotalGrams / baseTotalGrams;
      nextGrams = targetTotalGrams;
    }
  }

  const scaleMicro = (v?: number) =>
    typeof v === 'number' ? Number((v * ratio).toFixed(1)) : undefined;

  return {
    ...item,
    quantity: Number(newQuantity.toFixed(2)),
    unit: targetUnit,
    gramsEquivalent: nextGrams ? Number(nextGrams.toFixed(1)) : undefined,
    calories: Math.round(item.calories * ratio),
    protein: Number((item.protein * ratio).toFixed(1)),
    carbs: Number((item.carbs * ratio).toFixed(1)),
    fat: Number((item.fat * ratio).toFixed(1)),
    micronutrients: {
      saturatedFat: scaleMicro(item.micronutrients.saturatedFat),
      fiber: scaleMicro(item.micronutrients.fiber),
      sugar: scaleMicro(item.micronutrients.sugar),
      sodium: scaleMicro(item.micronutrients.sodium),
      potassium: scaleMicro(item.micronutrients.potassium),
      calcium: scaleMicro(item.micronutrients.calcium),
      iron: scaleMicro(item.micronutrients.iron),
      magnesium: scaleMicro(item.micronutrients.magnesium),
      zinc: scaleMicro(item.micronutrients.zinc),
      vitaminA: scaleMicro(item.micronutrients.vitaminA),
      vitaminB12: scaleMicro(item.micronutrients.vitaminB12),
      vitaminC: scaleMicro(item.micronutrients.vitaminC),
      vitaminD: scaleMicro(item.micronutrients.vitaminD),
      vitaminE: scaleMicro(item.micronutrients.vitaminE),
    },
  };
}

export const GOAL_LABELS: Record<PrimaryGoal, string> = {
  cutting: 'Weight Loss / Cutting',
  bulking: 'Muscle Gain / Bulking',
  recomposition: 'Body Recomposition',
  maintenance: 'Weight Maintenance',
};

