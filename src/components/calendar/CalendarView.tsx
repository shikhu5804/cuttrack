'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Footprints,
  Plus,
  Scale,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { computeDailySummary } from '@/lib/analytics';
import {
  addDaysISO,
  formatDateDisplay,
  formatPace,
  formatWeight,
} from '@/lib/utils';
import { Button, Modal } from '@/components/ui/primitives';
import { SimpleMealCard } from '@/components/food/SimpleMealCard';
import { SimpleGymCard } from '@/components/workout/SimpleGymCard';
import { QuickWeightModal } from '@/components/modals/QuickWeightModal';

export function CalendarView() {
  const {
    state,
    today,
    selectedDate,
    setSelectedDate,
    ensureHistoryLoaded,
    addWater,
    deleteMeal,
    deleteWorkout,
    deleteRunningSession,
    deleteStepEntry,
  } = useApp();

  useEffect(() => {
    void ensureHistoryLoaded();
  }, [ensureHistoryLoaded]);

  const [viewMode, setViewMode] = useState<'monthly' | 'weekly'>('monthly');
  const [cursorMonth, setCursorMonth] = useState(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [gymModalOpen, setGymModalOpen] = useState(false);
  const [weightModalOpen, setWeightModalOpen] = useState(false);

  const unit = state.profile?.preferredWeightUnit ?? 'kg';

  const calendarDays = useMemo(() => {
    if (viewMode === 'weekly') {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const dayOfWeek = dt.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const startIso = addDaysISO(selectedDate, mondayOffset);
      return Array.from({ length: 7 }, (_, i) => ({
        iso: addDaysISO(startIso, i),
        inMonth: true,
      }));
    }

    const firstDay = new Date(cursorMonth.year, cursorMonth.month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(
      cursorMonth.year,
      cursorMonth.month + 1,
      0
    ).getDate();

    const cells: { iso: string; inMonth: boolean }[] = [];
    const firstIso = `${cursorMonth.year}-${String(cursorMonth.month + 1).padStart(
      2,
      '0'
    )}-01`;
    for (let i = -startWeekday; i < 0; i++) {
      cells.push({ iso: addDaysISO(firstIso, i), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: `${cursorMonth.year}-${String(cursorMonth.month + 1).padStart(
          2,
          '0'
        )}-${String(d).padStart(2, '0')}`,
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].iso;
      cells.push({ iso: addDaysISO(last, 1), inMonth: false });
    }
    return cells;
  }, [viewMode, cursorMonth, selectedDate]);

  const monthLabel = new Date(
    cursorMonth.year,
    cursorMonth.month,
    1
  ).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const selectedSummary = useMemo(
    () => computeDailySummary(state, selectedDate),
    [state, selectedDate]
  );

  const dayMeals = state.meals.filter((m) => m.date === selectedDate);
  const dayWorkouts = state.workouts.filter((w) => w.date === selectedDate);
  const dayRuns = state.runningSessions.filter((r) => r.date === selectedDate);
  const dayStepEntries = state.dailyLogs[selectedDate]?.stepEntries ?? [];

  const statusStyles: Record<string, string> = {
    green: 'bg-[var(--accent-tint)] border-[var(--accent-border)] text-[var(--accent-brand)]',
    yellow: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    red: 'bg-rose-500/10 border-rose-500/30 text-rose-300',
    grey: 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--muted-foreground)]',
  };

  const dotColors: Record<string, string> = {
    green: 'bg-[var(--accent-brand)]',
    yellow: 'bg-amber-400',
    red: 'bg-rose-400',
    grey: 'bg-[var(--surface-hover)]',
  };

  return (
    <div className="space-y-10">
      {/* Editorial Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
            Full Log Archive
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase leading-[0.94] text-[var(--foreground)] mt-2">
            CONSISTENCY <span className="text-[var(--accent-brand)]">CALENDAR.</span>
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-3">
            Select any date to inspect or edit meals, training, running, water &amp;
            weight.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] p-1 w-fit">
          <button
            onClick={() => setViewMode('monthly')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
              viewMode === 'monthly'
                ? 'bg-[#111111] text-[#FFFFFF]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setViewMode('weekly')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
              viewMode === 'weekly'
                ? 'bg-[#111111] text-[#FFFFFF]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            Weekly
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        {/* Calendar Grid */}
        <div className="xl:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (viewMode === 'weekly') {
                    setSelectedDate(addDaysISO(selectedDate, -7));
                  } else {
                    setCursorMonth((c) =>
                      c.month === 0
                        ? { year: c.year - 1, month: 11 }
                        : { year: c.year, month: c.month - 1 }
                    );
                  }
                }}
                className="h-9 w-9 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--accent-brand)] flex items-center justify-center cursor-pointer transition"
              >
                <ChevronLeft className="h-4 w-4 text-[var(--foreground)]" />
              </button>
              <span className="font-display text-lg font-bold uppercase text-[var(--foreground)] min-w-[160px] text-center">
                {viewMode === 'monthly'
                  ? monthLabel
                  : `Week of ${formatDateDisplay(calendarDays[0].iso)}`}
              </span>
              <button
                onClick={() => {
                  if (viewMode === 'weekly') {
                    setSelectedDate(addDaysISO(selectedDate, 7));
                  } else {
                    setCursorMonth((c) =>
                      c.month === 11
                        ? { year: c.year + 1, month: 0 }
                        : { year: c.year, month: c.month + 1 }
                    );
                  }
                }}
                className="h-9 w-9 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--accent-brand)] flex items-center justify-center cursor-pointer transition"
              >
                <ChevronRight className="h-4 w-4 text-[var(--foreground)]" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[var(--muted-foreground)]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-brand)]" /> Completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Partial
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-400" /> Missed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map(({ iso, inMonth }) => {
              const s = computeDailySummary(state, iso);
              const isSelected = iso === selectedDate;
              const isToday = iso === today;
              const dayNum = Number(iso.split('-')[2]);

              return (
                <button
                  key={iso}
                  onClick={() => setSelectedDate(iso)}
                  className={`rounded-2xl border p-2.5 text-left transition cursor-pointer min-h-[64px] flex flex-col justify-between ${
                    statusStyles[s.status]
                  } ${!inMonth ? 'opacity-35' : ''} ${
                    isSelected ? 'ring-2 ring-[var(--accent-brand)] border-[var(--accent-brand)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold ${
                        isToday ? 'text-[var(--accent-brand)]' : 'text-[var(--foreground)]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    <span className={`h-2 w-2 rounded-full ${dotColors[s.status]}`} />
                  </div>
                  {s.caloriesConsumed > 0 && (
                    <div className="text-[10px] font-medium text-[var(--muted-foreground)] truncate mt-1">
                      {s.caloriesConsumed} kcal
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Editorial Report */}
        <div className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-[var(--border-subtle)] pt-8 xl:pt-0 xl:pl-10 space-y-6">
          <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                Selected Day
              </div>
              <h2 className="font-display text-2xl font-bold uppercase text-[var(--foreground)] mt-1">
                {formatDateDisplay(selectedDate)}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                {selectedSummary.completionPct}% daily targets completed
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl font-bold text-[var(--foreground)]">
                {selectedSummary.caloriesConsumed}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                kcal eaten
              </div>
            </div>
          </div>

          {/* 4-cell open metric strip */}
          <div className="grid grid-cols-2 gap-5 border-b border-[var(--border-subtle)] pb-5 text-xs">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                Macros (P / C / F)
              </div>
              <div className="text-sm font-bold text-[var(--foreground)] mt-1">
                {selectedSummary.proteinConsumed}g /{' '}
                {selectedSummary.carbsConsumed}g / {selectedSummary.fatConsumed}g
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                Burned (Approx.)
              </div>
              <div className="text-sm font-bold text-[var(--accent-brand)] mt-1">
                ~{selectedSummary.totalExerciseCalories} kcal
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1">
                  <Droplets className="h-3 w-3 text-[var(--accent-brand)]" /> Water
                </div>
                <div className="text-sm font-bold text-[var(--foreground)] mt-0.5">
                  {selectedSummary.waterMl} ml
                </div>
              </div>
              <button
                onClick={() => void addWater(selectedDate, 250)}
                className="text-xs font-bold text-[var(--accent-brand)] hover:underline cursor-pointer"
              >
                +250ml
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1">
                  <Scale className="h-3 w-3 text-[var(--accent-brand)]" /> Weight
                </div>
                <div className="text-sm font-bold text-[var(--foreground)] mt-0.5">
                  {selectedSummary.loggedWeightKg
                    ? formatWeight(selectedSummary.loggedWeightKg, unit)
                    : 'Not logged'}
                </div>
              </div>
              <button
                onClick={() => setWeightModalOpen(true)}
                className="text-xs font-bold text-[var(--accent-brand)] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>

          <div className="text-xs text-[var(--muted-foreground)] border-b border-[var(--border-subtle)] pb-4">
            <span className="font-bold uppercase tracking-wider text-[var(--foreground)] mr-2">
              Micros:
            </span>
            Fiber{' '}
            {selectedSummary.micronutrients.fiber !== undefined
              ? `${selectedSummary.micronutrients.fiber}g`
              : 'Data unavailable'}{' '}
            · Calcium{' '}
            {selectedSummary.micronutrients.calcium !== undefined
              ? `${selectedSummary.micronutrients.calcium}mg`
              : 'Data unavailable'}{' '}
            · Iron{' '}
            {selectedSummary.micronutrients.iron !== undefined
              ? `${selectedSummary.micronutrients.iron}mg`
              : 'Data unavailable'}
          </div>

          {/* Meals for selected day */}
          <div className="space-y-3 border-b border-[var(--border-subtle)] pb-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)] flex items-center gap-1.5">
                <Utensils className="h-3.5 w-3.5 text-[var(--accent-brand)]" /> Meals (
                {dayMeals.length})
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setMealModalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Add Food
              </Button>
            </div>
            {dayMeals.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">No meals logged for this day.</p>
            ) : (
              <div className="divide-y divide-[#282828]">
                {dayMeals.map((m) => (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-medium text-[var(--foreground)]">
                      {m.title}{' '}
                      <span className="text-[var(--muted-foreground)] font-normal">
                        ({m.totalCalories} kcal · {m.totalProtein}g P)
                      </span>
                    </span>
                    <button
                      onClick={() => void deleteMeal(m.id)}
                      className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer ml-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Gym, Runs & Steps for selected day */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)] flex items-center gap-1.5">
                <Dumbbell className="h-3.5 w-3.5 text-[var(--accent-brand)]" /> Training (
                {dayWorkouts.length}) · Runs ({dayRuns.length})
                {selectedSummary.stepsCount > 0
                  ? ` · Walk (${selectedSummary.stepsCount.toLocaleString()})`
                  : ''}
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setGymModalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Add Gym
              </Button>
            </div>
            {dayWorkouts.length === 0 &&
            dayRuns.length === 0 &&
            selectedSummary.stepsCount === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                No training, running, or walking steps logged.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {dayWorkouts.map((w) => (
                  <div
                    key={w.id}
                    className="py-2.5 flex items-center justify-between text-xs text-[var(--foreground)]"
                  >
                    <span className="font-medium">
                      {w.musclesTrained?.length
                        ? w.musclesTrained.join(' + ')
                        : w.title}{' '}
                      <span className="text-[var(--muted-foreground)] font-normal">
                        · {w.durationMinutes} min (~{w.estimatedCaloriesBurned} kcal)
                      </span>
                    </span>
                    <button
                      onClick={() => void deleteWorkout(w.id)}
                      className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {dayRuns.map((r) => (
                  <div
                    key={r.id}
                    className="py-2.5 flex items-center justify-between text-xs text-[var(--foreground)]"
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <Activity className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
                      {r.distanceKm} km{' '}
                      <span className="text-[var(--muted-foreground)] font-normal">
                        ({formatPace(r.paceMinPerKm)})
                      </span>
                    </span>
                    <button
                      onClick={() => void deleteRunningSession(r.id)}
                      className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {dayStepEntries.length > 0
                  ? dayStepEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="py-2.5 flex items-center justify-between text-xs text-[var(--foreground)]"
                      >
                        <span className="flex items-center gap-1.5 font-medium">
                          <Footprints className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
                          {entry.steps.toLocaleString()} steps{' '}
                          <span className="text-[var(--muted-foreground)] font-normal">
                            (~{entry.estimatedCaloriesBurned} kcal)
                          </span>
                        </span>
                        <button
                          onClick={() => void deleteStepEntry(selectedDate, entry.id)}
                          className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  : selectedSummary.stepsCount > 0 && (
                      <div className="py-2.5 flex items-center justify-between text-xs text-[var(--foreground)]">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Footprints className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
                          {selectedSummary.stepsCount.toLocaleString()} steps{' '}
                          <span className="text-[var(--muted-foreground)] font-normal">
                            (~{selectedSummary.stepCaloriesBurned} kcal)
                          </span>
                        </span>
                      </div>
                    )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        title={`Add Food for ${selectedDate}`}
      >
        <SimpleMealCard
          date={selectedDate}
          title="Search & Add Food"
          onLogged={() => setMealModalOpen(false)}
        />
      </Modal>

      <Modal
        open={gymModalOpen}
        onClose={() => setGymModalOpen(false)}
        title={`Log Gym for ${selectedDate}`}
      >
        <SimpleGymCard date={selectedDate} title="Which muscles did you train?" />
      </Modal>

      <QuickWeightModal
        open={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        defaultDate={selectedDate}
      />
    </div>
  );
}
