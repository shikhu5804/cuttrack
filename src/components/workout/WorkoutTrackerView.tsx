'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  Dumbbell,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/context/AppContext';
import {
  estimateMuscleWorkoutCalories,
  estimateRunningCalories,
  estimateWorkoutCalories,
  EXERCISE_LIBRARY,
} from '@/lib/exercise-library';
import { getDayOfWeekKey } from '@/lib/nutrition';
import { addDaysISO, formatDateDisplay, formatPace, generateId } from '@/lib/utils';
import { Badge, Button, Input, Select } from '@/components/ui/primitives';
import type {
  ExerciseDefinition,
  LoggedExercise,
  MuscleGroup,
  RunningType,
} from '@/types/cuttrack';

const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Core',
  'Full Body',
  'Cardio',
];

export function WorkoutTrackerView() {
  const {
    state,
    today,
    selectedDate,
    ensureHistoryLoaded,
    addWorkout,
    deleteWorkout,
    addRunningSession,
    deleteRunningSession,
  } = useApp();

  useEffect(() => {
    void ensureHistoryLoaded();
  }, [ensureHistoryLoaded]);

  const profile = state.profile!;
  const allExercises = useMemo(
    () => [...state.customExercises, ...EXERCISE_LIBRARY],
    [state.customExercises]
  );

  // Clean section switcher: GYM vs RUNNING
  const [section, setSection] = useState<'gym' | 'running'>('gym');

  // Dedicated Gym Logging Interface toggle (hidden until user clicks "Start Workout")
  const [workoutActive, setWorkoutActive] = useState(false);
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>([
    'Chest',
    'Triceps',
  ]);
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(50);
  const [workoutNotes, setWorkoutNotes] = useState('');
  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState('');

  // Running Logger State
  const [runLoggingOpen, setRunLoggingOpen] = useState(false);
  const [runType, setRunType] = useState<RunningType>('outdoor');
  const [distanceKm, setDistanceKm] = useState(5.0);
  const [runDuration, setRunDuration] = useState(28);
  const [treadmillSpeed, setTreadmillSpeed] = useState(10.5);
  const [inclinePercent, setInclinePercent] = useState(1.0);
  const [runNotes, setRunNotes] = useState('');

  const todaySplit = profile.weeklySplit.find(
    (d) => d.day === getDayOfWeekKey(selectedDate)
  );

  // Gym Overview metrics
  const last7Dates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i)),
    [today]
  );
  const workoutsThisWeek = useMemo(
    () => state.workouts.filter((w) => last7Dates.includes(w.date)).length,
    [state.workouts, last7Dates]
  );
  const totalWorkoutMinutes = useMemo(
    () => state.workouts.reduce((s, w) => s + w.durationMinutes, 0),
    [state.workouts]
  );

  const filteredExercises = useMemo(() => {
    return allExercises.filter((ex) => {
      const matchesMuscle =
        selectedMuscles.length === 0 ||
        selectedMuscles.includes(ex.muscleGroup);
      const matchesSearch =
        !exerciseSearch.trim() ||
        ex.name.toLowerCase().includes(exerciseSearch.toLowerCase());
      return exerciseSearch.trim() ? matchesSearch : matchesMuscle;
    });
  }, [allExercises, selectedMuscles, exerciseSearch]);

  const estimatedGymCalories = useMemo(() => {
    if (loggedExercises.length > 0) {
      const avgMet =
        loggedExercises.reduce((sum, item) => {
          const def = allExercises.find((e) => e.id === item.exerciseId);
          return sum + (def?.met ?? 5.5);
        }, 0) / loggedExercises.length;
      return estimateWorkoutCalories(
        durationMinutes,
        profile.currentWeightKg,
        avgMet
      );
    }
    return estimateMuscleWorkoutCalories(
      selectedMuscles,
      durationMinutes,
      profile.currentWeightKg
    );
  }, [
    loggedExercises,
    allExercises,
    durationMinutes,
    profile.currentWeightKg,
    selectedMuscles,
  ]);

  const toggleMuscle = (m: MuscleGroup) => {
    setSelectedMuscles((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const addExerciseToLog = (def: ExerciseDefinition) => {
    setLoggedExercises((prev) => [
      ...prev,
      {
        id: generateId('lex'),
        exerciseId: def.id,
        name: def.name,
        muscleGroup: def.muscleGroup,
        restSeconds: 90,
        sets: [
          { setNumber: 1, reps: 10, weightKg: 20, completed: true },
          { setNumber: 2, reps: 10, weightKg: 20, completed: true },
          { setNumber: 3, reps: 10, weightKg: 20, completed: true },
        ],
      },
    ]);
  };

  const handleSaveWorkout = async () => {
    if (selectedMuscles.length === 0 && loggedExercises.length === 0) return;
    const derivedMuscles =
      selectedMuscles.length > 0
        ? selectedMuscles
        : Array.from(new Set(loggedExercises.map((e) => e.muscleGroup)));

    await addWorkout({
      date: selectedDate,
      title: workoutTitle.trim() || derivedMuscles.join(' + ') || 'Gym Session',
      musclesTrained: derivedMuscles,
      exercises: loggedExercises,
      durationMinutes: Math.max(5, durationMinutes),
      estimatedCaloriesBurned: estimatedGymCalories,
      isApproximateCalories: true,
      notes: workoutNotes.trim() || undefined,
    });

    setWorkoutActive(false);
    setLoggedExercises([]);
    setWorkoutTitle('');
    setWorkoutNotes('');
  };

  // Running derived values
  const runPace = useMemo(
    () => (distanceKm > 0 ? Number((runDuration / distanceKm).toFixed(2)) : 0),
    [distanceKm, runDuration]
  );
  const runSpeed = useMemo(
    () =>
      runDuration > 0
        ? Number((distanceKm / (runDuration / 60)).toFixed(2))
        : 0,
    [distanceKm, runDuration]
  );
  const runCalories = useMemo(
    () =>
      estimateRunningCalories(
        distanceKm,
        runDuration,
        profile.currentWeightKg,
        runType === 'treadmill' ? inclinePercent : 0
      ),
    [distanceKm, runDuration, profile.currentWeightKg, runType, inclinePercent]
  );

  const weeklyRunKm = useMemo(
    () =>
      Number(
        state.runningSessions
          .filter((r) => last7Dates.includes(r.date))
          .reduce((s, r) => s + r.distanceKm, 0)
          .toFixed(1)
      ),
    [state.runningSessions, last7Dates]
  );

  const bestPace = useMemo(
    () =>
      state.runningSessions.length > 0
        ? Math.min(...state.runningSessions.map((r) => r.paceMinPerKm))
        : 0,
    [state.runningSessions]
  );

  const runChartData = useMemo(
    () =>
      [...state.runningSessions]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((r) => ({
          date: r.date.slice(5),
          distance: r.distanceKm,
        })),
    [state.runningSessions]
  );

  const handleSaveRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (distanceKm <= 0 || runDuration <= 0) return;
    await addRunningSession({
      date: selectedDate,
      time: '07:00',
      runningType: runType,
      distanceKm,
      durationMinutes: runDuration,
      paceMinPerKm: runPace,
      speedKmh: runSpeed,
      treadmillInclinePercent:
        runType === 'treadmill' ? inclinePercent : undefined,
      treadmillSpeedKmh:
        runType === 'treadmill' ? treadmillSpeed : undefined,
      estimatedCaloriesBurned: runCalories,
      isApproximateCalories: true,
      notes: runNotes.trim() || undefined,
    });
    setRunNotes('');
    setRunLoggingOpen(false);
  };

  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#949494]">
            TRAINING · {formatDateDisplay(selectedDate).toUpperCase()}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#F5F5F5]">
            TRAIN HARD.
            <br />
            RECOVER <span className="text-[#93FC04]">SMART.</span>
          </h1>
          <p className="text-sm text-[#949494]">
            Your training. Your consistency. Your results.
          </p>
        </div>

        {/* Clean GYM / RUNNING Switcher */}
        <div className="flex items-center border-b border-[#282828] gap-6">
          <button
            type="button"
            onClick={() => setSection('gym')}
            className={`pb-2.5 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer ${
              section === 'gym'
                ? 'border-[#93FC04] text-[#F5F5F5]'
                : 'border-transparent text-[#949494] hover:text-[#F5F5F5]'
            }`}
          >
            GYM
          </button>
          <button
            type="button"
            onClick={() => setSection('running')}
            className={`pb-2.5 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer ${
              section === 'running'
                ? 'border-[#93FC04] text-[#F5F5F5]'
                : 'border-transparent text-[#949494] hover:text-[#F5F5F5]'
            }`}
          >
            RUNNING
          </button>
        </div>
      </section>

      {/* SECTION 1: GYM */}
      {section === 'gym' && (
        <div className="space-y-10">
          {!workoutActive ? (
            <>
              {/* Clean Workout Overview First */}
              <div className="rounded-2xl border border-[#282828] bg-[#181818] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93FC04]">
                    TODAY&apos;S FOCUS
                  </div>
                  <div className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F5F5]">
                    {todaySplit?.focus || 'STRENGTH SESSION'}
                  </div>
                  <div className="text-xs text-[#949494] flex flex-wrap gap-4 pt-1">
                    <span>
                      <strong className="text-[#F5F5F5]">
                        {workoutsThisWeek}
                      </strong>{' '}
                      workouts this week
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#F5F5F5]">
                        {state.workouts.length}
                      </strong>{' '}
                      total sessions
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#F5F5F5]">
                        {totalWorkoutMinutes}
                      </strong>{' '}
                      total minutes
                    </span>
                  </div>
                </div>

                <Button size="lg" onClick={() => setWorkoutActive(true)}>
                  <Play className="h-4 w-4" />
                  Start Workout
                </Button>
              </div>

              {/* Recent Gym History */}
              <div className="space-y-4">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#949494]">
                  WORKOUT HISTORY
                </div>

                {state.workouts.length === 0 ? (
                  <p className="text-sm text-[#949494]">
                    No workouts logged yet. Click &ldquo;Start Workout&rdquo; when
                    ready.
                  </p>
                ) : (
                  <div className="divide-y divide-[#282828] border-t border-[#282828]">
                    {state.workouts
                      .slice()
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((wo) => (
                        <div
                          key={wo.id}
                          className="py-4 flex flex-wrap items-start justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2.5">
                              <Dumbbell className="h-4 w-4 text-[#93FC04]" />
                              <span className="font-display text-lg font-bold uppercase text-[#F5F5F5]">
                                {wo.musclesTrained?.length
                                  ? wo.musclesTrained.join(' + ')
                                  : wo.title}
                              </span>
                              <Badge variant="muted">{wo.date}</Badge>
                            </div>
                            <div className="text-xs text-[#949494]">
                              {wo.durationMinutes} min · ~
                              {wo.estimatedCaloriesBurned} kcal burned (approx.)
                              {wo.exercises.length > 0 &&
                                ` · ${wo.exercises.length} exercise(s)`}
                              {wo.notes ? ` · ${wo.notes}` : ''}
                            </div>
                            {wo.exercises.length > 0 && (
                              <div className="text-xs text-[#F5F5F5] pt-1 space-y-0.5">
                                {wo.exercises.map((ex) => (
                                  <div key={ex.id}>
                                    {ex.name}: {ex.sets.length} sets (
                                    {ex.sets
                                      .map((s) => `${s.weightKg}kg×${s.reps}`)
                                      .join(', ')}
                                    )
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <button
                            onClick={() => void deleteWorkout(wo.id)}
                            className="p-1.5 text-[#949494] hover:text-rose-600 cursor-pointer"
                            title="Delete workout"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Dedicated Active Workout Logging Interface */
            <div className="rounded-2xl border border-[#282828] bg-[#181818] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#282828] pb-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWorkoutActive(false)}
                    className="p-2 rounded-full border border-[#282828] text-[#949494] hover:text-[#F5F5F5] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93FC04]">
                      ACTIVE SESSION · {selectedDate}
                    </div>
                    <h2 className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                      LOG YOUR WORKOUT
                    </h2>
                  </div>
                </div>

                <Badge variant="green">
                  ~{estimatedGymCalories} kcal burned (approx.)
                </Badge>
              </div>

              {/* Step 1: Select Muscle Groups */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#949494]">
                  1. Muscle Groups Trained
                </label>
                <div className="flex flex-wrap gap-2">
                  {MUSCLE_GROUPS.map((m) => {
                    const active = selectedMuscles.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleMuscle(m)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-[#93FC04] text-[#111111] border-[#93FC04]'
                            : 'bg-[#181818] text-[#949494] border-[#282828] hover:border-[#93FC04]'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Duration & Title/Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#949494] mb-1">
                    Session Title (optional)
                  </label>
                  <Input
                    value={workoutTitle}
                    onChange={(e) => setWorkoutTitle(e.target.value)}
                    placeholder={selectedMuscles.join(' + ') || 'Push Day'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#949494] mb-1">
                    Duration (minutes)
                  </label>
                  <Input
                    type="number"
                    min={5}
                    max={240}
                    value={durationMinutes}
                    onChange={(e) =>
                      setDurationMinutes(Math.max(5, Number(e.target.value) || 0))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#949494] mb-1">
                    Workout Notes (optional)
                  </label>
                  <Input
                    value={workoutNotes}
                    onChange={(e) => setWorkoutNotes(e.target.value)}
                    placeholder="Energy, pump, PR notes..."
                  />
                </div>
              </div>

              {/* Step 3: Optional Exercise, Sets, Reps & Weights */}
              <div className="space-y-3 pt-4 border-t border-[#282828]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#949494]">
                    2. Exercises, Sets, Reps &amp; Weight (Optional)
                  </div>
                  <div className="w-64">
                    <Input
                      value={exerciseSearch}
                      onChange={(e) => setExerciseSearch(e.target.value)}
                      placeholder="Filter exercises..."
                      className="py-1.5 text-xs"
                    />
                  </div>
                </div>

                {/* Quick Add Exercise Chips */}
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {filteredExercises.slice(0, 14).map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => addExerciseToLog(ex)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#282828] bg-[#161616] px-3 py-1 text-xs text-[#F5F5F5] hover:border-[#93FC04] cursor-pointer"
                    >
                      <Plus className="h-3 w-3 text-[#93FC04]" />
                      {ex.name}
                    </button>
                  ))}
                </div>

                {loggedExercises.length > 0 && (
                  <div className="space-y-3 pt-2">
                    {loggedExercises.map((ex, exIdx) => (
                      <div
                        key={ex.id}
                        className="rounded-xl border border-[#282828] bg-[#141414] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#F5F5F5]">
                            {ex.name}{' '}
                            <span className="text-xs font-normal text-[#949494]">
                              ({ex.muscleGroup})
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setLoggedExercises((prev) =>
                                prev.filter((_, i) => i !== exIdx)
                              )
                            }
                            className="text-[#949494] hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          {ex.sets.map((s, sIdx) => (
                            <div
                              key={sIdx}
                              className="grid grid-cols-12 gap-2 items-center text-xs"
                            >
                              <span className="col-span-2 text-[#949494] font-mono">
                                Set {s.setNumber}
                              </span>
                              <div className="col-span-4">
                                <Input
                                  type="number"
                                  step="0.5"
                                  value={s.weightKg}
                                  onChange={(e) => {
                                    const w = Number(e.target.value) || 0;
                                    setLoggedExercises((cur) =>
                                      cur.map((item, i) =>
                                        i === exIdx
                                          ? {
                                              ...item,
                                              sets: item.sets.map((st, j) =>
                                                j === sIdx
                                                  ? { ...st, weightKg: w }
                                                  : st
                                              ),
                                            }
                                          : item
                                      )
                                    );
                                  }}
                                  className="py-1 text-xs"
                                  placeholder="kg"
                                />
                              </div>
                              <div className="col-span-4">
                                <Input
                                  type="number"
                                  value={s.reps}
                                  onChange={(e) => {
                                    const r = Number(e.target.value) || 0;
                                    setLoggedExercises((cur) =>
                                      cur.map((item, i) =>
                                        i === exIdx
                                          ? {
                                              ...item,
                                              sets: item.sets.map((st, j) =>
                                                j === sIdx
                                                  ? { ...st, reps: r }
                                                  : st
                                              ),
                                            }
                                          : item
                                      )
                                    );
                                  }}
                                  className="py-1 text-xs"
                                  placeholder="reps"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setLoggedExercises((cur) =>
                                    cur.map((item, i) =>
                                      i === exIdx
                                        ? {
                                            ...item,
                                            sets: item.sets
                                              .filter((_, j) => j !== sIdx)
                                              .map((st, k) => ({
                                                ...st,
                                                setNumber: k + 1,
                                              })),
                                          }
                                        : item
                                    )
                                  )
                                }
                                className="col-span-2 text-right text-[#949494] hover:text-rose-600 cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setLoggedExercises((cur) =>
                              cur.map((item, i) => {
                                if (i !== exIdx) return item;
                                const last = item.sets[item.sets.length - 1] || {
                                  reps: 10,
                                  weightKg: 20,
                                };
                                return {
                                  ...item,
                                  sets: [
                                    ...item.sets,
                                    {
                                      setNumber: item.sets.length + 1,
                                      reps: last.reps,
                                      weightKg: last.weightKg,
                                      completed: true,
                                    },
                                  ],
                                };
                              })
                            )
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Set
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#282828]">
                <Button variant="ghost" onClick={() => setWorkoutActive(false)}>
                  Cancel
                </Button>
                <Button size="lg" onClick={() => void handleSaveWorkout()}>
                  <Check className="h-4 w-4" />
                  Save Gym Session
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: RUNNING */}
      {section === 'running' && (
        <div className="space-y-10">
          {/* Running Overview Strip */}
          <div className="rounded-2xl border border-[#282828] bg-[#181818] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="grid grid-cols-3 gap-8">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#949494]">
                  Weekly Distance
                </div>
                <div className="font-display text-3xl font-extrabold text-[#93FC04] mt-1">
                  {weeklyRunKm} km
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#949494]">
                  Best Pace
                </div>
                <div className="font-display text-3xl font-extrabold text-[#F5F5F5] mt-1">
                  {formatPace(bestPace)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#949494]">
                  Total Runs
                </div>
                <div className="font-display text-3xl font-extrabold text-[#F5F5F5] mt-1">
                  {state.runningSessions.length}
                </div>
              </div>
            </div>

            <Button
              size="lg"
              onClick={() => setRunLoggingOpen((o) => !o)}
            >
              <Plus className="h-4 w-4" />
              {runLoggingOpen ? 'Close Run Logger' : 'Log Run'}
            </Button>
          </div>

          {/* Dedicated Run Logging Form */}
          {runLoggingOpen && (
            <form
              onSubmit={handleSaveRun}
              className="rounded-2xl border border-[#282828] bg-[#181818] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
                  LOG RUNNING SESSION ({selectedDate})
                </h2>
                <Badge variant="green">
                  {formatPace(runPace)} · {runSpeed} km/h · ~{runCalories} kcal
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#949494] mb-1">
                    Environment
                  </label>
                  <Select
                    value={runType}
                    onChange={(e) => setRunType(e.target.value as RunningType)}
                  >
                    <option value="outdoor">Outdoor Running</option>
                    <option value="treadmill">Treadmill</option>
                    <option value="interval">Intervals / Tempo</option>
                    <option value="jogging">Easy Jogging</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs text-[#949494] mb-1">
                    Distance (km)
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#949494] mb-1">
                    Duration (minutes)
                  </label>
                  <Input
                    type="number"
                    step="0.5"
                    min="1"
                    value={runDuration}
                    onChange={(e) => setRunDuration(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              {runType === 'treadmill' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs text-[#949494] mb-1">
                      Treadmill Speed (km/h)
                    </label>
                    <Input
                      type="number"
                      step="0.2"
                      value={treadmillSpeed}
                      onChange={(e) =>
                        setTreadmillSpeed(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#949494] mb-1">
                      Incline (%)
                    </label>
                    <Input
                      type="number"
                      step="0.5"
                      value={inclinePercent}
                      onChange={(e) =>
                        setInclinePercent(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                </div>
              )}

              <Input
                value={runNotes}
                onChange={(e) => setRunNotes(e.target.value)}
                placeholder="Run notes (optional)..."
              />

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setRunLoggingOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  <Check className="h-4 w-4" />
                  Save Run
                </Button>
              </div>
            </form>
          )}

          {/* Clean Running Chart + History */}
          {runChartData.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#949494]">
                RUNNING DISTANCE (KM)
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={runChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#777773', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#777773', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit=" km"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#181818',
                        border: '1px solid #2C2C2C',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="distance"
                      stroke="#93FC04"
                      strokeWidth={2}
                      fill="#93FC04"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#949494]">
              RUNNING HISTORY
            </div>
            {state.runningSessions.length === 0 ? (
              <p className="text-sm text-[#949494]">No runs logged yet.</p>
            ) : (
              <div className="divide-y divide-[#282828] border-t border-[#282828]">
                {state.runningSessions
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((r) => (
                    <div
                      key={r.id}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <Activity className="h-4 w-4 text-[#93FC04]" />
                          <span className="font-display text-lg font-bold text-[#F5F5F5]">
                            {r.distanceKm} KM · {r.durationMinutes} MIN
                          </span>
                          <Badge variant="muted" className="capitalize">
                            {r.runningType}
                          </Badge>
                        </div>
                        <div className="text-xs text-[#949494] mt-0.5">
                          {r.date} · Pace {formatPace(r.paceMinPerKm)} ·{' '}
                          {r.speedKmh} km/h · ~{r.estimatedCaloriesBurned} kcal
                          {r.treadmillInclinePercent !== undefined &&
                            ` · Incline ${r.treadmillInclinePercent}%`}
                        </div>
                      </div>
                      <button
                        onClick={() => void deleteRunningSession(r.id)}
                        className="p-1.5 text-[#949494] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
