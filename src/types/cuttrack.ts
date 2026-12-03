export type GenderOption = 'male' | 'female' | 'non_binary' | 'prefer_not_to_say';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type WorkoutExperience = 'beginner' | 'intermediate' | 'advanced';

export type PrimaryGoal =
  | 'cutting'
  | 'bulking'
  | 'recomposition'
  | 'maintenance';

export type DietaryPreference =
  | 'non_vegetarian'
  | 'vegetarian'
  | 'eggetarian'
  | 'vegan';

export type WeightUnit = 'kg' | 'lbs';
export type HeightUnit = 'cm' | 'ft_in';

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface WeeklySplitDay {
  day: DayOfWeek;
  label: string;
  focus: string;
  isRest: boolean;
  hasRunning: boolean;
}

export interface HeroBannerConfig {
  imageUrl?: string;
  storagePath?: string;
  headline: string;
  headlineMode: 'preset' | 'custom';
  presetId?: string;
  objectPositionX: number; // 0-100 (%)
  objectPositionY: number; // 0-100 (%)
  zoom: number; // 1.0 - 1.8
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  age: number;
  gender: GenderOption;
  heightCm: number;
  startingWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  workoutExperience: WorkoutExperience;
  primaryGoal: PrimaryGoal;
  weeklyWeightChangeKg: number; // positive = rate of loss or gain target
  targetTimelineWeeks?: number;
  gymDaysPerWeek: number;
  weeklySplit: WeeklySplitDay[];
  runningDaysPerWeek: number;
  dietaryPreference: DietaryPreference;
  allergies: string;
  preferredWeightUnit: WeightUnit;
  preferredHeightUnit: HeightUnit;
  heroBanner?: HeroBannerConfig;
  onboardingCompleted: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NutritionTargets {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  tdee: number;
  dailyCalorieTarget: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  waterMl: number;
  safetyWarnings: string[];
}

export type MealCategory =
  | 'breakfast'
  | 'lunch'
  | 'evening_snacks'
  | 'dinner'
  | 'pre_workout'
  | 'post_workout'
  | 'other';

export interface Micronutrients {
  saturatedFat?: number; // g
  fiber?: number; // g
  sugar?: number; // g
  sodium?: number; // mg
  potassium?: number; // mg
  calcium?: number; // mg
  iron?: number; // mg
  magnesium?: number; // mg
  zinc?: number; // mg
  vitaminA?: number; // mcg RAE
  vitaminB12?: number; // mcg
  vitaminC?: number; // mg
  vitaminD?: number; // mcg
  vitaminE?: number; // mg
}

export interface ServingUnitOption {
  unit: string;
  grams: number;
}

export interface CustomFoodItem {
  id: string;
  userId: string;
  name: string;
  category: string;
  servingSize: number;
  servingUnit: string;
  gramsPerServing: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients: Micronutrients;
  createdAt: string;
  updatedAt: string;
}

export interface FoodItem {
  id: string;
  sourceFoodId?: string;
  name: string;
  brand?: string;
  quantity: number;
  unit: string;
  gramsEquivalent?: number;
  supportedUnits?: ServingUnitOption[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients: Micronutrients;
  dataSource:
    | 'USDA FoodData Central'
    | 'ICMR-NIN Indian Food Data'
    | 'Standardized Recipe Estimate'
    | 'User Custom Food'
    | 'User Manual Entry'
    | 'Verified Nutrition DB';
  isEstimated: boolean;
  preparation?: string;
  confidenceNote?: string;
}

export interface MealEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  mealType: MealCategory;
  title: string;
  items: FoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalMicronutrients: Micronutrients;
  createdAt: string;
  updatedAt: string;
}

export interface SavedFoodOrRecipe {
  id: string;
  userId: string;
  kind: 'saved_meal' | 'recipe';
  name: string;
  mealType?: MealCategory;
  items: FoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  createdAt: string;
}

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Legs'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Core'
  | 'Full Body'
  | 'Cardio';

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  met: number;
  isCustom?: boolean;
}

export interface WorkoutSet {
  setNumber: number;
  reps: number;
  weightKg: number;
  completed: boolean;
}

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: WorkoutSet[];
  restSeconds: number;
  durationMinutes?: number;
  notes?: string;
}

export interface WorkoutLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  title: string;
  musclesTrained?: MuscleGroup[];
  exercises: LoggedExercise[];
  durationMinutes: number;
  estimatedCaloriesBurned: number;
  isApproximateCalories: true;
  personalRecordsCount?: number;
  notes?: string;
  createdAt: string;
}

export type RunningType = 'outdoor' | 'treadmill' | 'interval' | 'jogging';

export interface RunningSession {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  runningType: RunningType;
  distanceKm: number;
  durationMinutes: number;
  paceMinPerKm: number;
  speedKmh: number;
  estimatedCaloriesBurned: number;
  isApproximateCalories: true;
  treadmillInclinePercent?: number;
  treadmillSpeedKmh?: number;
  notes?: string;
  createdAt: string;
}

export interface BodyMeasurements {
  waistCm?: number;
  chestCm?: number;
  armsCm?: number;
  thighsCm?: number;
  hipsCm?: number;
}

export interface WeightEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  measurements?: BodyMeasurements;
  note?: string;
  createdAt: string;
}

export type DailyGoalKey =
  | 'within_calories'
  | 'hit_protein'
  | 'complete_workout'
  | 'complete_run'
  | 'sufficient_water'
  | 'log_weight'
  | 'complete_diary';

export interface StepEntry {
  id: string;
  date: string; // YYYY-MM-DD
  steps: number;
  estimatedCaloriesBurned: number;
  isEstimated: true;
  weightKgUsed?: number;
  usedFallbackWeight?: boolean;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyLog {
  id: string; // `${userId}_${date}`
  userId: string;
  date: string; // YYYY-MM-DD
  waterMl: number;
  steps?: number;
  stepCaloriesBurned?: number;
  stepEntries?: StepEntry[];
  caloriesConsumed?: number;
  proteinConsumed?: number;
  carbsConsumed?: number;
  fatConsumed?: number;
  exerciseCaloriesBurned?: number;
  completedGoals: DailyGoalKey[];
  xpAwardedKeys: string[];
  updatedAt: string;
}

export type UserLevelName =
  | 'Beginner'
  | 'Consistent'
  | 'Disciplined'
  | 'Athlete'
  | 'Elite';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  xpReward: number;
}

export interface GamificationState {
  userId: string;
  xp: number;
  level: UserLevelName;
  badges: AchievementBadge[];
  currentStreak: number;
  longestStreak: number;
  lastActiveDate?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AppState {
  profile: UserProfile | null;
  targets: NutritionTargets | null;
  meals: MealEntry[];
  savedFoods: SavedFoodOrRecipe[];
  customFoods: CustomFoodItem[];
  recentFoodIds: string[];
  workouts: WorkoutLog[];
  customExercises: ExerciseDefinition[];
  runningSessions: RunningSession[];
  weightEntries: WeightEntry[];
  dailyLogs: Record<string, DailyLog>;
  gamification: GamificationState;
}

