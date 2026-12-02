'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { computeDailySummary } from '@/lib/analytics';
import { addDaysISO, formatPace, formatWeight } from '@/lib/utils';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { EditorialHeroBanner } from '@/components/dashboard/EditorialHeroBanner';
import { HeroPhotoModal } from '@/components/dashboard/HeroPhotoModal';
import { Button } from '@/components/ui/primitives';
import { MealLoggerModal } from '@/components/food/MealLoggerModal';
import { QuickWeightModal } from '@/components/modals/QuickWeightModal';
import type { MealCategory } from '@/types/cuttrack';

const PREVIEW_CATEGORIES: { key: MealCategory; label: string }[] = [
  { key: 'breakfast', label: 'BREAKFAST' },
  { key: 'lunch', label: 'LUNCH' },
  { key: 'evening_snacks', label: 'SNACKS' },
  { key: 'dinner', label: 'DINNER' },
];

export function DashboardView() {
  const {
    state,
    selectedDate,
    setSelectedDate,
    addWater,
  } = useApp();

  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [mealModalCat, setMealModalCat] = useState<MealCategory>('lunch');
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [heroPhotoModalOpen, setHeroPhotoModalOpen] = useState(false);

  const profile = state.profile!;
  const targets = state.targets!;
  const unit = profile.preferredWeightUnit;

  const summary = useMemo(
    () => computeDailySummary(state, selectedDate),
    [state, selectedDate]
  );

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDaysISO(selectedDate, -3 + i));
  }, [selectedDate]);

  const sortedWeights = useMemo(
    () => [...state.weightEntries].sort((a, b) => a.date.localeCompare(b.date)),
    [state.weightEntries]
  );
  const currentKg =
    sortedWeights[sortedWeights.length - 1]?.weightKg ?? profile.currentWeightKg;
  const remainingLossKg = Number(
    Math.max(0, currentKg - profile.targetWeightKg).toFixed(1)
  );

  const dayMeals = useMemo(
    () => state.meals.filter((m) => m.date === selectedDate),
    [state.meals, selectedDate]
  );
  const dayWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date === selectedDate),
    [state.workouts, selectedDate]
  );
  const dayRuns = useMemo(
    () => state.runningSessions.filter((r) => r.date === selectedDate),
    [state.runningSessions, selectedDate]
  );

  const firstName = profile.fullName.split(' ')[0].toUpperCase();
  const calPct =
    targets.dailyCalorieTarget > 0
      ? Math.min(
          100,
          Math.round((summary.caloriesConsumed / targets.dailyCalorieTarget) * 100)
        )
      : 0;
  const overBudget = summary.remainingCalorieBudget < 0;

  const dotColor: Record<string, string> = {
    green: 'bg-[#93FC04]',
    yellow: 'bg-amber-400',
    red: 'bg-rose-400',
    grey: 'bg-[#404040]',
  };

  return (
    <div className="space-y-12">
      {/* A. Personalized Black & White Split Editorial Hero */}
      <EditorialHeroBanner
        heroConfig={profile.heroBanner}
        eyebrowLeft={firstName}
        eyebrowRight={`${state.gamification.currentStreak}D STREAK`}
        onCameraClick={() => setHeroPhotoModalOpen(true)}
      />

      {/* Key Weight, Budget & Quick Actions Strip */}
      <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-b border-[#282828] pb-8">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#949494]">
            Current Weight
          </div>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="font-display text-3xl sm:text-4xl font-bold text-[#F5F5F5]">
              {formatWeight(currentKg, unit)}
            </span>
            <button
              type="button"
              onClick={() => setWeightModalOpen(true)}
              className="text-xs font-bold uppercase tracking-wider text-[#93FC04] hover:underline cursor-pointer"
            >
              Update
            </button>
          </div>
        </div>

        <div className="h-9 w-px bg-[#282828] hidden sm:block" />

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#949494]">
            Target Weight
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-[#F5F5F5] mt-1">
            {formatWeight(profile.targetWeightKg, unit)}
          </div>
        </div>

        <div className="h-9 w-px bg-[#282828] hidden sm:block" />

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#949494]">
            Remaining
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-[#93FC04] mt-1">
            {formatWeight(remainingLossKg, unit)}
          </div>
        </div>

        <div className="h-9 w-px bg-[#282828] hidden sm:block" />

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#949494]">
            Daily Budget
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-[#F5F5F5] mt-1">
            {targets.dailyCalorieTarget.toLocaleString()} KCAL
          </div>
        </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="md"
            onClick={() => {
              setMealModalCat('lunch');
              setMealModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Log Today&apos;s Meal
          </Button>
          <Link href="/workout">
            <Button variant="secondary" size="md">
              Open Training
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Compact Horizontal Date Selector */}
      <section className="border-y border-[#282828] py-3">
        <div className="flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center divide-x divide-[#282828]">
            {weekDays.map((iso) => {
              const s = computeDailySummary(state, iso);
              const active = iso === selectedDate;
              const [y, m, d] = iso.split('-').map(Number);
              const dt = new Date(y, m - 1, d);
              const dayShort = dt
                .toLocaleDateString('en-US', { weekday: 'short' })
                .toUpperCase();

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`relative px-3.5 sm:px-5 py-1.5 flex items-center gap-2 shrink-0 transition cursor-pointer ${
                    active
                      ? 'text-[#93FC04] font-bold'
                      : 'text-[#8E8E8E] hover:text-[#F5F5F5]'
                  }`}
                >
                  <span className="text-xs tracking-[0.1em]">
                    {dayShort} {d}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${dotColor[s.status]}`}
                  />
                  {active && (
                    <span className="absolute -bottom-3 left-3 right-3 h-[2px] bg-[#93FC04]" />
                  )}
                </button>
              );
            })}
          </div>

          <Link
            href="/calendar"
            className="text-xs font-bold uppercase tracking-[0.12em] text-[#949494] hover:text-[#93FC04] shrink-0 pl-4"
          >
            Full Calendar →
          </Link>
        </div>
      </section>

      {/* Daily Nutrition Section */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#949494]">
              DAILY NUTRITION
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase text-[#F5F5F5] mt-1">
              FUEL YOUR <span className="text-[#93FC04]">BODY.</span>
            </h2>
          </div>

          <Button
            size="sm"
            onClick={() => {
              setMealModalCat('lunch');
              setMealModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Food
          </Button>
        </div>

        {/* Dominant Calorie Readout + Progress Bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-display text-4xl sm:text-6xl font-bold text-[#F5F5F5]">
              <AnimatedCounter value={summary.caloriesConsumed} />{' '}
              <span className="text-[#8E8E8E] font-normal text-3xl sm:text-4xl">
                / {targets.dailyCalorieTarget.toLocaleString()} KCAL
              </span>
            </div>
            <div
              className={`text-xs sm:text-sm font-bold uppercase tracking-[0.14em] ${
                overBudget ? 'text-rose-400' : 'text-[#93FC04]'
              }`}
            >
              {Math.abs(summary.remainingCalorieBudget).toLocaleString()} KCAL{' '}
              {overBudget ? 'OVER TARGET' : 'REMAINING'}
            </div>
          </div>

          <div className="h-2.5 w-full bg-[#242424] overflow-hidden">
            <motion.div
              className={`h-full ${overBudget ? 'bg-rose-500' : 'bg-[#93FC04]'}`}
              initial={{ width: 0 }}
              animate={{ width: `${calPct}%` }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Clean Macro Horizontal Progress Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
          {[
            {
              label: 'PROTEIN',
              val: summary.proteinConsumed,
              max: targets.proteinGrams,
              barColor: 'bg-[#93FC04]',
            },
            {
              label: 'CARBS',
              val: summary.carbsConsumed,
              max: targets.carbsGrams,
              barColor: 'bg-[#F5F5F5]',
            },
            {
              label: 'FAT',
              val: summary.fatConsumed,
              max: targets.fatGrams,
              barColor: 'bg-[#6E6E6E]',
            },
          ].map((m) => {
            const pct =
              m.max > 0 ? Math.min(100, Math.round((m.val / m.max) * 100)) : 0;
            return (
              <div key={m.label} className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-bold tracking-[0.14em] text-[#949494]">
                    {m.label}
                  </span>
                  <span className="font-semibold text-[#F5F5F5]">
                    {m.val} / {m.max}g
                  </span>
                </div>
                <div className="h-1.5 bg-[#242424] overflow-hidden">
                  <motion.div
                    className={`h-full ${m.barColor}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Column Editorial Split: Today's Training & What You Ate */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 border-t border-[#282828]">
        {/* Left: Today's Training Summary */}
        <div className="lg:col-span-5 space-y-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#949494]">
            TODAY&apos;S TRAINING
          </div>

          {dayWorkouts.length === 0 && dayRuns.length === 0 ? (
            <div className="space-y-4">
              <div className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#F5F5F5] leading-tight">
                NO SESSION LOGGED YET.
              </div>
              <p className="text-sm text-[#949494]">
                Log your strength session or run when you&apos;re ready to train.
              </p>
              <Link href="/workout" className="inline-block">
                <Button variant="secondary" size="sm">
                  Start Workout
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {dayWorkouts.map((wo) => (
                <div key={wo.id} className="space-y-1.5">
                  <div className="font-display text-3xl font-bold uppercase text-[#F5F5F5]">
                    {wo.musclesTrained?.length
                      ? wo.musclesTrained.join(' + ')
                      : wo.title}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#949494]">
                    {wo.durationMinutes} MINUTES ·{' '}
                    <span className="text-[#93FC04]">
                      ~{wo.estimatedCaloriesBurned} KCAL BURNED
                    </span>
                  </div>
                </div>
              ))}

              {dayRuns.map((r) => (
                <div
                  key={r.id}
                  className="pt-3 border-t border-[#282828] space-y-1"
                >
                  <div className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                    {r.distanceKm} KM {r.runningType.toUpperCase()} RUN
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#949494]">
                    {r.durationMinutes} MIN · {formatPace(r.paceMinPerKm)} · ~
                    {r.estimatedCaloriesBurned} KCAL
                  </div>
                </div>
              ))}

              <Link href="/workout" className="inline-block pt-1">
                <Button variant="secondary" size="sm">
                  View Workout
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Right: What You Ate Today */}
        <div className="lg:col-span-7 lg:border-l lg:border-[#282828] lg:pl-10 space-y-5">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#949494]">
              WHAT YOU ATE TODAY
            </div>
            <Link
              href="/food"
              className="text-xs font-bold uppercase tracking-wider text-[#93FC04] hover:underline"
            >
              Open Food Diary →
            </Link>
          </div>

          <div className="divide-y divide-[#282828]">
            {PREVIEW_CATEGORIES.map(({ key, label }) => {
              const mealsInCat = dayMeals.filter((m) => m.mealType === key);
              const itemsText = mealsInCat
                .flatMap((m) => m.items.map((it) => it.name.split('(')[0].trim()))
                .slice(0, 4)
                .join(', ');
              const catCals = mealsInCat.reduce((s, m) => s + m.totalCalories, 0);

              return (
                <div
                  key={key}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
                      {label}
                    </div>
                    <div
                      className={`text-sm mt-0.5 truncate ${
                        itemsText
                          ? 'text-[#F5F5F5] font-medium'
                          : 'text-[#666666]'
                      }`}
                    >
                      {itemsText || 'Not logged yet'}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {catCals > 0 && (
                      <span className="text-xs font-bold text-[#93FC04]">
                        {catCals} kcal
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMealModalCat(key);
                        setMealModalOpen(true);
                      }}
                      className="text-xs font-bold uppercase tracking-wider text-[#949494] hover:text-[#93FC04] cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Daily Consistency Strip */}
      <section className="pt-8 border-t border-[#282828]">
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#949494] mb-4">
          DAILY CONSISTENCY
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-[#949494]">Goal Completion</div>
            <div className="font-display text-3xl font-bold text-[#93FC04] mt-0.5">
              {summary.completionPct}%
            </div>
          </div>

          <div>
            <div className="text-xs text-[#949494]">Water Intake</div>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="font-display text-3xl font-bold text-[#F5F5F5]">
                {(summary.waterMl / 1000).toFixed(2)}L
              </span>
              <button
                type="button"
                onClick={() => void addWater(selectedDate, 250)}
                className="text-xs font-bold text-[#93FC04] hover:underline cursor-pointer"
              >
                +250ml
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs text-[#949494]">Training Status</div>
            <div className="font-display text-3xl font-bold text-[#F5F5F5] mt-0.5 uppercase">
              {dayWorkouts.length > 0 || dayRuns.length > 0
                ? 'Completed'
                : 'Pending'}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#949494]">Current Streak</div>
            <div className="font-display text-3xl font-bold text-[#F5F5F5] mt-0.5 uppercase">
              {state.gamification.currentStreak} Days
            </div>
          </div>
        </div>
      </section>

      <MealLoggerModal
        key={`meal-${mealModalCat}-${mealModalOpen}`}
        open={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        defaultDate={selectedDate}
        defaultMealType={mealModalCat}
      />
      <QuickWeightModal
        open={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        defaultDate={selectedDate}
      />
      <HeroPhotoModal
        key={`hero-${heroPhotoModalOpen}`}
        open={heroPhotoModalOpen}
        onClose={() => setHeroPhotoModalOpen(false)}
      />
    </div>
  );
}
