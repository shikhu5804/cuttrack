'use client';

import React, { useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  ACTIVITY_LABELS,
  calculateNutritionTargets,
  DEFAULT_WEEKLY_SPLIT,
  GOAL_LABELS,
} from '@/lib/nutrition';
import { Button, Input, Select } from '@/components/ui/primitives';
import type {
  ActivityLevel,
  DietaryPreference,
  GenderOption,
  PrimaryGoal,
  WeightUnit,
} from '@/types/cuttrack';

export function OnboardingWizard() {
  const router = useRouter();
  const pathname = usePathname();
  const { completeOnboarding, signOut } = useApp();
  const [step, setStep] = useState<0 | 1>(0);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState(25);
  const [gender, setGender] = useState<GenderOption>('male');
  const [heightCm, setHeightCm] = useState(175);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [currentWeightInput, setCurrentWeightInput] = useState(78);
  const [targetWeightInput, setTargetWeightInput] = useState(72);
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>('cutting');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [dietaryPreference, setDietaryPreference] =
    useState<DietaryPreference>('non_vegetarian');

  const currentWeightKg = useMemo(
    () =>
      weightUnit === 'lbs'
        ? Number((currentWeightInput / 2.20462).toFixed(1))
        : currentWeightInput,
    [weightUnit, currentWeightInput]
  );

  const targetWeightKg = useMemo(
    () =>
      weightUnit === 'lbs'
        ? Number((targetWeightInput / 2.20462).toFixed(1))
        : targetWeightInput,
    [weightUnit, targetWeightInput]
  );

  const previewTargets = useMemo(
    () =>
      calculateNutritionTargets({
        age,
        gender,
        heightCm,
        currentWeightKg,
        targetWeightKg,
        activityLevel,
        primaryGoal,
        weeklyWeightChangeKg: 0.5,
        gymDaysPerWeek: 4,
      }),
    [age, gender, heightCm, currentWeightKg, targetWeightKg, activityLevel, primaryGoal]
  );

  const handleFinish = async () => {
    setSaving(true);
    try {
      await completeOnboarding({
        fullName: fullName.trim() || 'Athlete',
        age,
        gender,
        heightCm,
        startingWeightKg: currentWeightKg,
        currentWeightKg,
        targetWeightKg,
        activityLevel,
        workoutExperience: 'intermediate',
        primaryGoal,
        weeklyWeightChangeKg: 0.5,
        gymDaysPerWeek: 4,
        weeklySplit: DEFAULT_WEEKLY_SPLIT,
        runningDaysPerWeek: 2,
        dietaryPreference,
        allergies: 'None',
        preferredWeightUnit: weightUnit,
        preferredHeightUnit: 'cm',
      });
      if (pathname !== '/') {
        router.replace('/');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--foreground)] flex flex-col justify-between px-4 sm:px-8 py-6">
      <div className="max-w-[1440px] w-full mx-auto bg-[var(--surface)] text-[var(--foreground)] border border-[var(--border-subtle)] h-12 sm:h-14 px-5 sm:px-7 flex items-center justify-between">
        <span className="font-hero-wide text-xl font-black uppercase tracking-[-0.04em] leading-none">
          CUTTRACK
        </span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
        >
          Back
        </button>
      </div>

      <div className="max-w-2xl w-full mx-auto py-8">
        <AnimatePresence mode="wait">
          {step === 0 ? (
            <motion.div
              key="s0"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-8"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-brand)]">
                  STEP 1 OF 2
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[var(--foreground)] mt-2 leading-[0.98]">
                  SET YOUR{' '}
                  <span className="text-[var(--accent-brand)]">BASELINE.</span>
                </h1>
                <p className="text-sm text-[var(--muted-foreground)] mt-2">
                  Tell us where you are today. We&apos;ll calculate conservative,
                  science-backed targets.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Your Name
                  </label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Shikhar"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Primary Goal
                  </label>
                  <Select
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value as PrimaryGoal)}
                  >
                    {Object.entries(GOAL_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Age
                  </label>
                  <Input
                    type="number"
                    min={14}
                    max={90}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value) || 25)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Gender
                  </label>
                  <Select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as GenderOption)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="non_binary">Non-binary</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Height (cm)
                  </label>
                  <Input
                    type="number"
                    min={120}
                    max={230}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value) || 175)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Diet Preference
                  </label>
                  <Select
                    value={dietaryPreference}
                    onChange={(e) =>
                      setDietaryPreference(e.target.value as DietaryPreference)
                    }
                  >
                    <option value="non_vegetarian">Non-Vegetarian</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="vegetarian">Vegetarian</option>
                    <option value="vegan">Vegan</option>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">
                      Current Weight ({weightUnit})
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = weightUnit === 'kg' ? 'lbs' : 'kg';
                        setWeightUnit(next);
                        setCurrentWeightInput(
                          next === 'lbs'
                            ? Number((currentWeightInput * 2.20462).toFixed(1))
                            : Number((currentWeightInput / 2.20462).toFixed(1))
                        );
                        setTargetWeightInput(
                          next === 'lbs'
                            ? Number((targetWeightInput * 2.20462).toFixed(1))
                            : Number((targetWeightInput / 2.20462).toFixed(1))
                        );
                      }}
                      className="text-[11px] font-medium text-[var(--accent-brand)] hover:underline cursor-pointer"
                    >
                      Switch to {weightUnit === 'kg' ? 'lbs' : 'kg'}
                    </button>
                  </div>
                  <Input
                    type="number"
                    step="0.1"
                    value={currentWeightInput}
                    onChange={(e) =>
                      setCurrentWeightInput(Number(e.target.value) || 75)
                    }
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Target Weight ({weightUnit})
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    value={targetWeightInput}
                    onChange={(e) =>
                      setTargetWeightInput(Number(e.target.value) || 70)
                    }
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Activity Level
                  </label>
                  <Select
                    value={activityLevel}
                    onChange={(e) =>
                      setActivityLevel(e.target.value as ActivityLevel)
                    }
                  >
                    {Object.entries(ACTIVITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label} — {v.desc}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[var(--border-subtle)]">
                <Button size="lg" onClick={() => setStep(1)}>
                  Calculate My Plan
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="s1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-8"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-brand)]">
                  STEP 2 OF 2 · {GOAL_LABELS[primaryGoal]}
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[var(--foreground)] mt-2 leading-[0.98]">
                  YOUR DAILY{' '}
                  <span className="text-[var(--accent-brand)]">TARGETS.</span>
                </h1>
                <p className="text-sm text-[var(--muted-foreground)] mt-2">
                  BMI {previewTargets.bmi} ({previewTargets.bmiCategory}) · BMR{' '}
                  {previewTargets.bmr} · TDEE {previewTargets.tdee} kcal
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-6 border-y border-[var(--border-subtle)]">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--muted-foreground)]">
                    Daily Target
                  </div>
                  <div className="font-display text-3xl font-extrabold text-[var(--accent-brand)] mt-1">
                    {previewTargets.dailyCalorieTarget}
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)]">kcal / day</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--muted-foreground)]">
                    Protein
                  </div>
                  <div className="font-display text-3xl font-extrabold text-[var(--foreground)] mt-1">
                    {previewTargets.proteinGrams}g
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)]">daily</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--muted-foreground)]">
                    Carbs / Fat
                  </div>
                  <div className="font-display text-2xl font-bold text-[var(--foreground)] mt-2">
                    {previewTargets.carbsGrams}g / {previewTargets.fatGrams}g
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--muted-foreground)]">
                    Water
                  </div>
                  <div className="font-display text-3xl font-extrabold text-[var(--foreground)] mt-1">
                    {(previewTargets.waterMl / 1000).toFixed(1)}L
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)]">daily goal</div>
                </div>
              </div>

              {previewTargets.safetyWarnings.length > 0 && (
                <div className="rounded-sm bg-amber-500/10 border border-amber-500/30 p-4 space-y-1.5">
                  {previewTargets.safetyWarnings.map((w, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 text-xs text-amber-300"
                    >
                      <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(0)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button size="lg" onClick={() => void handleFinish()} disabled={saving}>
                  {saving ? 'Launching...' : 'Start Tracking'}
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div />
    </div>
  );
}
