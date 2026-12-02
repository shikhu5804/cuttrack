import { BADGE_CATALOG, computeLevelFromXP } from '@/lib/gamification';
import { calculateNutritionTargets, DEFAULT_WEEKLY_SPLIT, sumMicronutrients } from '@/lib/nutrition';
import { addDaysISO, getTodayISO } from '@/lib/utils';
import type {
  AppState,
  DailyLog,
  MealEntry,
  RunningSession,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from '@/types/cuttrack';

export function buildDemoState(): AppState {
  const today = getTodayISO();
  const uid = 'demo_user_cuttrack';

  const profile: UserProfile = {
    uid,
    email: 'demo@cuttrack.app',
    fullName: 'Aarav Mehta (Demo)',
    age: 27,
    gender: 'male',
    heightCm: 178,
    startingWeightKg: 82.4,
    currentWeightKg: 79.8,
    targetWeightKg: 74.0,
    activityLevel: 'moderate',
    workoutExperience: 'intermediate',
    primaryGoal: 'cutting',
    weeklyWeightChangeKg: 0.5,
    targetTimelineWeeks: 16,
    gymDaysPerWeek: 5,
    weeklySplit: DEFAULT_WEEKLY_SPLIT,
    runningDaysPerWeek: 3,
    dietaryPreference: 'eggetarian',
    allergies: 'None',
    preferredWeightUnit: 'kg',
    preferredHeightUnit: 'cm',
    onboardingCompleted: true,
    isDemo: true,
    createdAt: addDaysISO(today, -14) + 'T08:00:00.000Z',
    updatedAt: new Date().toISOString(),
  };

  const targets = calculateNutritionTargets(profile);

  // 14-day realistic weight progression with natural daily water fluctuations
  const weightOffsets = [
    82.4, 82.1, 82.3, 81.9, 81.6, 81.7, 81.3,
    81.0, 81.2, 80.7, 80.5, 80.3, 80.1, 79.8,
  ];

  const weightEntries: WeightEntry[] = weightOffsets.map((wt, i) => {
    const date = addDaysISO(today, -13 + i);
    return {
      id: `demo_wt_${i}`,
      userId: uid,
      date,
      weightKg: wt,
      measurements:
        i === 0 || i === 13
          ? {
              waistCm: i === 0 ? 89.5 : 86.8,
              chestCm: i === 0 ? 104 : 103.5,
              armsCm: 37.5,
              thighsCm: 59,
              hipsCm: 97,
            }
          : undefined,
      note: i === 13 ? 'Morning fasted weigh-in' : undefined,
      createdAt: `${date}T07:15:00.000Z`,
    };
  });

  const meals: MealEntry[] = [];
  const dailyLogs: Record<string, DailyLog> = {};

  for (let i = 0; i < 14; i++) {
    const date = addDaysISO(today, -13 + i);
    // Keep today partially logged so user can actively log dinner/evening snacks!
    const isToday = i === 13;

    const breakfastItems = [
      {
        id: `demo_bf_1_${i}`,
        name: 'Boiled Egg (Whole, Large)',
        quantity: 3,
        unit: 'piece',
        gramsEquivalent: 150,
        calories: 234,
        protein: 18.9,
        carbs: 1.8,
        fat: 15.9,
        micronutrients: { sodium: 186, potassium: 189, calcium: 75, iron: 1.8, vitaminB12: 1.68, vitaminD: 3.3 },
        dataSource: 'USDA FoodData Central' as const,
        isEstimated: false,
      },
      {
        id: `demo_bf_2_${i}`,
        name: 'Rolled Oats (Dry)',
        quantity: 50,
        unit: 'g',
        gramsEquivalent: 50,
        calories: 194,
        protein: 8.4,
        carbs: 33.1,
        fat: 3.4,
        micronutrients: { fiber: 5.3, potassium: 214, magnesium: 88, iron: 2.3, zinc: 2.0 },
        dataSource: 'USDA FoodData Central' as const,
        isEstimated: false,
      },
      {
        id: `demo_bf_3_${i}`,
        name: 'Banana (Medium)',
        quantity: 1,
        unit: 'piece',
        gramsEquivalent: 118,
        calories: 105,
        protein: 1.3,
        carbs: 27.0,
        fat: 0.4,
        micronutrients: { fiber: 3.1, potassium: 422, vitaminC: 10.3, magnesium: 32 },
        dataSource: 'USDA FoodData Central' as const,
        isEstimated: false,
      },
    ];

    meals.push({
      id: `demo_meal_bf_${i}`,
      userId: uid,
      date,
      mealType: 'breakfast',
      title: 'Eggs, Oats & Banana',
      items: breakfastItems,
      totalCalories: 533,
      totalProtein: 28.6,
      totalCarbs: 61.9,
      totalFat: 19.7,
      totalMicronutrients: sumMicronutrients(breakfastItems),
      createdAt: `${date}T08:30:00.000Z`,
      updatedAt: `${date}T08:30:00.000Z`,
    });

    const lunchItems = [
      {
        id: `demo_ln_1_${i}`,
        name: 'Whole Wheat Chapati / Roti',
        quantity: 2,
        unit: 'piece',
        gramsEquivalent: 70,
        calories: 170,
        protein: 6.0,
        carbs: 35.0,
        fat: 1.0,
        micronutrients: { fiber: 5.4, iron: 2.2, magnesium: 62, sodium: 190 },
        dataSource: 'Verified Nutrition DB' as const,
        isEstimated: false,
      },
      {
        id: `demo_ln_2_${i}`,
        name: 'Dal Tadka / Cooked Lentils (1 Bowl ~200g)',
        quantity: 1,
        unit: 'bowl',
        gramsEquivalent: 200,
        calories: 190,
        protein: 10.5,
        carbs: 26.0,
        fat: 4.5,
        micronutrients: { fiber: 7.2, potassium: 410, iron: 3.3, magnesium: 56, sodium: 360 },
        dataSource: 'Verified Nutrition DB' as const,
        isEstimated: false,
      },
      {
        id: `demo_ln_3_${i}`,
        name: 'Paneer (Fresh Cottage Cheese)',
        quantity: 120,
        unit: 'g',
        gramsEquivalent: 120,
        calories: 318,
        protein: 22.0,
        carbs: 4.1,
        fat: 25.0,
        micronutrients: { calcium: 576, zinc: 2.5, vitaminA: 228, vitaminB12: 0.96 },
        dataSource: 'Verified Nutrition DB' as const,
        isEstimated: false,
      },
    ];

    meals.push({
      id: `demo_meal_ln_${i}`,
      userId: uid,
      date,
      mealType: 'lunch',
      title: 'Chapati, Dal & Paneer',
      items: lunchItems,
      totalCalories: 678,
      totalProtein: 38.5,
      totalCarbs: 65.1,
      totalFat: 30.5,
      totalMicronutrients: sumMicronutrients(lunchItems),
      createdAt: `${date}T13:15:00.000Z`,
      updatedAt: `${date}T13:15:00.000Z`,
    });

    if (!isToday) {
      const postItems = [
        {
          id: `demo_pw_1_${i}`,
          name: 'Whey Protein Isolate (1 Scoop ~30g)',
          quantity: 1.5,
          unit: 'scoop',
          gramsEquivalent: 45,
          calories: 173,
          protein: 36.8,
          carbs: 2.3,
          fat: 1.5,
          micronutrients: { calcium: 180, potassium: 240, sodium: 128, vitaminB12: 0.9 },
          dataSource: 'Verified Nutrition DB' as const,
          isEstimated: false,
        },
      ];
      meals.push({
        id: `demo_meal_pw_${i}`,
        userId: uid,
        date,
        mealType: 'post_workout',
        title: 'Post-Workout Whey Shake',
        items: postItems,
        totalCalories: 173,
        totalProtein: 36.8,
        totalCarbs: 2.3,
        totalFat: 1.5,
        totalMicronutrients: sumMicronutrients(postItems),
        createdAt: `${date}T18:30:00.000Z`,
        updatedAt: `${date}T18:30:00.000Z`,
      });

      const dinnerItems = [
        {
          id: `demo_dn_1_${i}`,
          name: 'Soya Chunks (Dry)',
          quantity: 60,
          unit: 'g',
          gramsEquivalent: 60,
          calories: 206,
          protein: 31.2,
          carbs: 19.8,
          fat: 0.4,
          micronutrients: { fiber: 7.8, iron: 11.8, potassium: 1020, calcium: 210, magnesium: 168 },
          dataSource: 'Verified Nutrition DB' as const,
          isEstimated: false,
        },
        {
          id: `demo_dn_2_${i}`,
          name: 'Cooked White Rice (Steamed)',
          quantity: 150,
          unit: 'g',
          gramsEquivalent: 150,
          calories: 195,
          protein: 4.1,
          carbs: 42.3,
          fat: 0.5,
          micronutrients: { potassium: 53, magnesium: 18 },
          dataSource: 'USDA FoodData Central' as const,
          isEstimated: false,
        },
        {
          id: `demo_dn_3_${i}`,
          name: 'Plain Curd / Dahi (1 Bowl ~150g)',
          quantity: 1,
          unit: 'bowl',
          gramsEquivalent: 150,
          calories: 92,
          protein: 5.2,
          carbs: 7.0,
          fat: 4.6,
          micronutrients: { calcium: 185, potassium: 220, vitaminB12: 0.55 },
          dataSource: 'Verified Nutrition DB' as const,
          isEstimated: false,
        },
      ];

      meals.push({
        id: `demo_meal_dn_${i}`,
        userId: uid,
        date,
        mealType: 'dinner',
        title: 'Soya Bowl, Rice & Curd',
        items: dinnerItems,
        totalCalories: 493,
        totalProtein: 40.5,
        totalCarbs: 69.1,
        totalFat: 5.5,
        totalMicronutrients: sumMicronutrients(dinnerItems),
        createdAt: `${date}T20:45:00.000Z`,
        updatedAt: `${date}T20:45:00.000Z`,
      });
    }

    dailyLogs[date] = {
      id: `${uid}_${date}`,
      userId: uid,
      date,
      waterMl: isToday ? 1750 : 3000,
      completedGoals: isToday ? ['log_weight', 'complete_diary'] : ['within_calories', 'hit_protein', 'sufficient_water', 'log_weight', 'complete_diary'],
      xpAwardedKeys: [],
      updatedAt: `${date}T21:00:00.000Z`,
    };
  }

  const workouts: WorkoutLog[] = [
    {
      id: 'demo_wo_1',
      userId: uid,
      date: addDaysISO(today, -12),
      title: 'Chest + Triceps',
      durationMinutes: 58,
      estimatedCaloriesBurned: 365,
      isApproximateCalories: true,
      exercises: [
        {
          id: 'w1_e1',
          exerciseId: 'bench-press',
          name: 'Barbell Bench Press',
          muscleGroup: 'Chest',
          restSeconds: 120,
          sets: [
            { setNumber: 1, reps: 8, weightKg: 70, completed: true },
            { setNumber: 2, reps: 8, weightKg: 70, completed: true },
            { setNumber: 3, reps: 7, weightKg: 72.5, completed: true },
          ],
        },
        {
          id: 'w1_e2',
          exerciseId: 'incline-db-press',
          name: 'Incline Dumbbell Press',
          muscleGroup: 'Chest',
          restSeconds: 90,
          sets: [
            { setNumber: 1, reps: 10, weightKg: 24, completed: true },
            { setNumber: 2, reps: 10, weightKg: 24, completed: true },
            { setNumber: 3, reps: 9, weightKg: 24, completed: true },
          ],
        },
        {
          id: 'w1_e3',
          exerciseId: 'tricep-pushdown',
          name: 'Rope Tricep Pushdown',
          muscleGroup: 'Triceps',
          restSeconds: 60,
          sets: [
            { setNumber: 1, reps: 12, weightKg: 25, completed: true },
            { setNumber: 2, reps: 12, weightKg: 25, completed: true },
            { setNumber: 3, reps: 11, weightKg: 25, completed: true },
          ],
        },
      ],
      createdAt: addDaysISO(today, -12) + 'T18:00:00.000Z',
    },
    {
      id: 'demo_wo_2',
      userId: uid,
      date: addDaysISO(today, -9),
      title: 'Back + Biceps',
      durationMinutes: 62,
      estimatedCaloriesBurned: 390,
      isApproximateCalories: true,
      exercises: [
        {
          id: 'w2_e1',
          exerciseId: 'lat-pulldown',
          name: 'Lat Pulldown',
          muscleGroup: 'Back',
          restSeconds: 90,
          sets: [
            { setNumber: 1, reps: 10, weightKg: 55, completed: true },
            { setNumber: 2, reps: 10, weightKg: 55, completed: true },
            { setNumber: 3, reps: 9, weightKg: 60, completed: true },
          ],
        },
        {
          id: 'w2_e2',
          exerciseId: 'barbell-row',
          name: 'Bent-Over Barbell Row',
          muscleGroup: 'Back',
          restSeconds: 120,
          sets: [
            { setNumber: 1, reps: 8, weightKg: 65, completed: true },
            { setNumber: 2, reps: 8, weightKg: 65, completed: true },
            { setNumber: 3, reps: 8, weightKg: 65, completed: true },
          ],
        },
      ],
      createdAt: addDaysISO(today, -9) + 'T18:00:00.000Z',
    },
    {
      id: 'demo_wo_3',
      userId: uid,
      date: addDaysISO(today, -6),
      title: 'Legs',
      durationMinutes: 65,
      estimatedCaloriesBurned: 440,
      isApproximateCalories: true,
      exercises: [
        {
          id: 'w3_e1',
          exerciseId: 'barbell-squat',
          name: 'Barbell Back Squat',
          muscleGroup: 'Legs',
          restSeconds: 150,
          sets: [
            { setNumber: 1, reps: 6, weightKg: 95, completed: true },
            { setNumber: 2, reps: 6, weightKg: 95, completed: true },
            { setNumber: 3, reps: 6, weightKg: 95, completed: true },
          ],
        },
        {
          id: 'w3_e2',
          exerciseId: 'romanian-deadlift',
          name: 'Romanian Deadlift',
          muscleGroup: 'Legs',
          restSeconds: 120,
          sets: [
            { setNumber: 1, reps: 8, weightKg: 80, completed: true },
            { setNumber: 2, reps: 8, weightKg: 80, completed: true },
          ],
        },
      ],
      createdAt: addDaysISO(today, -6) + 'T18:00:00.000Z',
    },
    {
      id: 'demo_wo_4',
      userId: uid,
      date: addDaysISO(today, -3),
      title: 'Chest + Triceps',
      durationMinutes: 55,
      estimatedCaloriesBurned: 350,
      isApproximateCalories: true,
      personalRecordsCount: 1,
      exercises: [
        {
          id: 'w4_e1',
          exerciseId: 'bench-press',
          name: 'Barbell Bench Press',
          muscleGroup: 'Chest',
          restSeconds: 120,
          sets: [
            { setNumber: 1, reps: 8, weightKg: 72.5, completed: true },
            { setNumber: 2, reps: 8, weightKg: 72.5, completed: true },
            { setNumber: 3, reps: 8, weightKg: 75, completed: true },
          ],
          notes: 'New PR 75kg x 8 on final set!',
        },
      ],
      createdAt: addDaysISO(today, -3) + 'T18:00:00.000Z',
    },
    {
      id: 'demo_wo_5',
      userId: uid,
      date: addDaysISO(today, -1),
      title: 'Shoulders + Abs',
      durationMinutes: 50,
      estimatedCaloriesBurned: 315,
      isApproximateCalories: true,
      exercises: [
        {
          id: 'w5_e1',
          exerciseId: 'db-shoulder-press',
          name: 'Seated Dumbbell Shoulder Press',
          muscleGroup: 'Shoulders',
          restSeconds: 90,
          sets: [
            { setNumber: 1, reps: 10, weightKg: 20, completed: true },
            { setNumber: 2, reps: 10, weightKg: 20, completed: true },
            { setNumber: 3, reps: 9, weightKg: 22.5, completed: true },
          ],
        },
        {
          id: 'w5_e2',
          exerciseId: 'lateral-raise',
          name: 'Dumbbell Lateral Raise',
          muscleGroup: 'Shoulders',
          restSeconds: 60,
          sets: [
            { setNumber: 1, reps: 15, weightKg: 10, completed: true },
            { setNumber: 2, reps: 15, weightKg: 10, completed: true },
            { setNumber: 3, reps: 14, weightKg: 10, completed: true },
          ],
        },
      ],
      createdAt: addDaysISO(today, -1) + 'T18:00:00.000Z',
    },
  ];

  const runningSessions: RunningSession[] = [
    {
      id: 'demo_run_1',
      userId: uid,
      date: addDaysISO(today, -11),
      time: '06:45',
      runningType: 'outdoor',
      distanceKm: 4.2,
      durationMinutes: 25.5,
      paceMinPerKm: 6.07,
      speedKmh: 9.88,
      estimatedCaloriesBurned: 356,
      isApproximateCalories: true,
      notes: 'Easy morning Zone 2 run',
      createdAt: addDaysISO(today, -11) + 'T07:15:00.000Z',
    },
    {
      id: 'demo_run_2',
      userId: uid,
      date: addDaysISO(today, -7),
      time: '07:00',
      runningType: 'treadmill',
      distanceKm: 5.1,
      durationMinutes: 29.0,
      paceMinPerKm: 5.69,
      speedKmh: 10.55,
      treadmillInclinePercent: 1.5,
      treadmillSpeedKmh: 10.5,
      estimatedCaloriesBurned: 450,
      isApproximateCalories: true,
      notes: 'Steady 5K on treadmill at 1.5% incline',
      createdAt: addDaysISO(today, -7) + 'T07:35:00.000Z',
    },
    {
      id: 'demo_run_3',
      userId: uid,
      date: addDaysISO(today, -4),
      time: '06:30',
      runningType: 'interval',
      distanceKm: 4.8,
      durationMinutes: 24.5,
      paceMinPerKm: 5.1,
      speedKmh: 11.76,
      estimatedCaloriesBurned: 405,
      isApproximateCalories: true,
      notes: '6x400m speed intervals',
      createdAt: addDaysISO(today, -4) + 'T07:00:00.000Z',
    },
    {
      id: 'demo_run_4',
      userId: uid,
      date: addDaysISO(today, -2),
      time: '06:40',
      runningType: 'outdoor',
      distanceKm: 5.5,
      durationMinutes: 30.2,
      paceMinPerKm: 5.49,
      speedKmh: 10.93,
      estimatedCaloriesBurned: 458,
      isApproximateCalories: true,
      notes: 'Strong negative split on final km',
      createdAt: addDaysISO(today, -2) + 'T07:15:00.000Z',
    },
  ];

  const xp = 1320;
  const { level } = computeLevelFromXP(xp);

  const unlockedIds = new Set([
    'first_workout',
    'first_5k',
    'streak_7',
    'protein_champion',
    'consistency_king',
    'first_2kg_lost',
  ]);

  return {
    profile,
    targets,
    meals,
    savedFoods: [
      {
        id: 'demo_saved_1',
        userId: uid,
        kind: 'saved_meal',
        name: 'Cutting Breakfast: 3 Eggs + Oats + Banana',
        mealType: 'breakfast',
        items: meals[0].items,
        totalCalories: 533,
        totalProtein: 28.6,
        totalCarbs: 61.9,
        totalFat: 19.7,
        createdAt: profile.createdAt,
      },
    ],
    customFoods: [],
    recentFoodIds: ['roti-chapati', 'arhar-toor-dal', 'paneer-fresh', 'boiled-egg', 'oats-raw'],
    workouts,
    customExercises: [],
    runningSessions,
    weightEntries,
    dailyLogs,
    gamification: {
      userId: uid,
      xp,
      level,
      currentStreak: 14,
      longestStreak: 14,
      lastActiveDate: today,
      badges: BADGE_CATALOG.map((b) => ({
        ...b,
        unlockedAt: unlockedIds.has(b.id) ? today + 'T09:00:00.000Z' : undefined,
      })),
    },
  };
}

