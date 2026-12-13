'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  Dumbbell,
  Footprints,
  Pencil,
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
  estimateStepCalories,
  estimateWorkoutCalories,
  EXERCISE_LIBRARY,
} from '@/lib/exercise-library';
import { computeDailySummary } from '@/lib/analytics';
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
    updateWorkout,
    deleteWorkout,
    addRunningSession,
    updateRunningSession,
    deleteRunningSession,
    addStepEntry,
    updateStepEntry,
    deleteStepEntry,
  } = useApp();

  useEffect(() => {
    void ensureHistoryLoaded();
  }, [ensureHistoryLoaded]);

  const profile = state.profile!;
  const allExercises = useMemo(
    () => [...state.customExercises, ...EXERCISE_LIBRARY],
    [state.customExercises]
  );

  // Clean section switcher: GYM vs RUNNING vs STEPS / WALKING
  const [section, setSection] = useState<'gym' | 'running' | 'steps'>('gym');

  // Steps / Walking state
  const [stepCountInput, setStepCountInput] = useState(8000);
  const [stepNote, setStepNote] = useState('');
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editingStepCount, setEditingStepCount] = useState(0);
  const [editingStepNote, setEditingStepNote] = useState('');

  // Dedicated Gym Logging Interface toggle (hidden until user clicks "Start Workout")
  const [workoutActive, setWorkoutActive] = useState(false);
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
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
  const [editingRunId, setEditingRunId] = useState<string | null>(null);
  const [runType, setRunType] = useState<RunningType>('outdoor');
  const [distanceInput, setDistanceInput] = useState('5');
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

    const payload = {
      title: workoutTitle.trim() || derivedMuscles.join(' + ') || 'Gym Session',
      musclesTrained: derivedMuscles,
      exercises: loggedExercises,
      durationMinutes: Math.max(5, durationMinutes),
      estimatedCaloriesBurned: estimatedGymCalories,
      isApproximateCalories: true as const,
      notes: workoutNotes.trim() || undefined,
    };

    if (editingWorkoutId) {
      await updateWorkout(editingWorkoutId, payload);
    } else {
      await addWorkout({
        date: selectedDate,
        ...payload,
      });
    }

    setWorkoutActive(false);
    setEditingWorkoutId(null);
    setLoggedExercises([]);
    setWorkoutTitle('');
    setWorkoutNotes('');
  };

  // Running derived values: on treadmill, auto-calculate distance from speed * duration when km is omitted
  const parsedDistanceKm = parseFloat(distanceInput);
  const effectiveDistanceKm = useMemo(() => {
    if (Number.isFinite(parsedDistanceKm) && parsedDistanceKm > 0) {
      return Number(parsedDistanceKm.toFixed(2));
    }
    if (runType === 'treadmill' && treadmillSpeed > 0 && runDuration > 0) {
      return Number(((treadmillSpeed * runDuration) / 60).toFixed(2));
    }
    return 0;
  }, [parsedDistanceKm, runType, treadmillSpeed, runDuration]);

  const runPace = useMemo(
    () =>
      effectiveDistanceKm > 0
        ? Number((runDuration / effectiveDistanceKm).toFixed(2))
        : 0,
    [effectiveDistanceKm, runDuration]
  );
  const runSpeed = useMemo(() => {
    if (runType === 'treadmill' && (!Number.isFinite(parsedDistanceKm) || parsedDistanceKm <= 0)) {
      return Number(treadmillSpeed.toFixed(2));
    }
    return runDuration > 0
      ? Number((effectiveDistanceKm / (runDuration / 60)).toFixed(2))
      : 0;
  }, [runType, parsedDistanceKm, treadmillSpeed, runDuration, effectiveDistanceKm]);

  const runCalories = useMemo(
    () =>
      estimateRunningCalories(
        effectiveDistanceKm,
        runDuration,
        profile.currentWeightKg,
        runType === 'treadmill' ? inclinePercent : 0
      ),
    [effectiveDistanceKm, runDuration, profile.currentWeightKg, runType, inclinePercent]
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
    if (runDuration <= 0 || effectiveDistanceKm <= 0) return;
    const payload = {
      time: '07:00',
      runningType: runType,
      distanceKm: effectiveDistanceKm,
      durationMinutes: runDuration,
      paceMinPerKm: runPace,
      speedKmh: runSpeed,
      treadmillInclinePercent:
        runType === 'treadmill' ? inclinePercent : undefined,
      treadmillSpeedKmh:
        runType === 'treadmill' ? treadmillSpeed : undefined,
      estimatedCaloriesBurned: runCalories,
      isApproximateCalories: true as const,
      notes: runNotes.trim() || undefined,
    };

    if (editingRunId) {
      await updateRunningSession(editingRunId, payload);
    } else {
      await addRunningSession({
        date: selectedDate,
        ...payload,
      });
    }

    setEditingRunId(null);
    setRunNotes('');
    setRunLoggingOpen(false);
  };

  const dailySummary = useMemo(
    () => computeDailySummary(state, selectedDate),
    [state, selectedDate]
  );
  const dayWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date === selectedDate),
    [state.workouts, selectedDate]
  );
  const dayRuns = useMemo(
    () => state.runningSessions.filter((r) => r.date === selectedDate),
    [state.runningSessions, selectedDate]
  );
  const dayGymMinutes = dayWorkouts.reduce((s, w) => s + w.durationMinutes, 0);
  const dayRunMinutes = dayRuns.reduce((s, r) => s + r.durationMinutes, 0);

  const latestWeightKg = useMemo(() => {
    const forDay = state.weightEntries.find((w) => w.date === selectedDate);
    if (forDay?.weightKg) return forDay.weightKg;
    const latest = [...state.weightEntries].sort((a, b) =>
      b.date.localeCompare(a.date)
    )[0];
    return latest?.weightKg ?? profile.currentWeightKg ?? null;
  }, [state.weightEntries, selectedDate, profile.currentWeightKg]);

  const stepPreview = useMemo(
    () => estimateStepCalories(stepCountInput, latestWeightKg),
    [stepCountInput, latestWeightKg]
  );

  const dayStepEntries = useMemo(
    () => state.dailyLogs[selectedDate]?.stepEntries ?? [],
    [state.dailyLogs, selectedDate]
  );

  const stepHistoryLogs = useMemo(() => {
    return Object.values(state.dailyLogs)
      .filter((l) => (l.steps ?? 0) > 0 || (l.stepEntries?.length ?? 0) > 0)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.dailyLogs]);

  const handleSaveSteps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stepCountInput <= 0) return;
    await addStepEntry({
      date: selectedDate,
      steps: stepCountInput,
      note: stepNote,
    });
    setStepNote('');
  };

  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
            TRAINING · {formatDateDisplay(selectedDate).toUpperCase()}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase leading-[0.95] tracking-tight text-[var(--foreground)]">
            TRAIN HARD.
            <br />
            RECOVER <span className="text-[var(--accent-brand)]">SMART.</span>
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Your training. Your consistency. Your results.
          </p>
        </div>

        {/* Clean GYM / RUNNING / STEPS Switcher */}
        <div className="flex items-center border-b border-[var(--border-subtle)] gap-6">
          <button
            type="button"
            onClick={() => setSection('gym')}
            className={`pb-2.5 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer ${
              section === 'gym'
                ? 'border-[#111111] text-[var(--foreground)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            GYM
          </button>
          <button
            type="button"
            onClick={() => setSection('running')}
            className={`pb-2.5 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer ${
              section === 'running'
                ? 'border-[#111111] text-[var(--foreground)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            RUNNING
          </button>
          <button
            type="button"
            onClick={() => setSection('steps')}
            className={`pb-2.5 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition cursor-pointer ${
              section === 'steps'
                ? 'border-[#111111] text-[var(--foreground)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            STEPS / WALKING
          </button>
        </div>
      </section>

      {/* Daily Activity Summary across Gym, Running, and Steps / Walking */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setSection('gym')}
          className={`text-left rounded-xl border p-4 transition cursor-pointer ${
            section === 'gym'
              ? 'border-[#111111] bg-[var(--surface)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            <span>1. Gym</span>
            <Dumbbell className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
          </div>
          <div className="font-display text-2xl font-bold text-[var(--foreground)] mt-1.5">
            {dayWorkouts.length > 0 ? `${dayGymMinutes} min` : 'No session'}
          </div>
          <div className="text-xs text-[var(--accent-brand)] mt-0.5">
            ~{dailySummary.workoutCaloriesBurned} kcal burned (est.)
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSection('running')}
          className={`text-left rounded-xl border p-4 transition cursor-pointer ${
            section === 'running'
              ? 'border-[#111111] bg-[var(--surface)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            <span>2. Running</span>
            <Activity className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
          </div>
          <div className="font-display text-2xl font-bold text-[var(--foreground)] mt-1.5">
            {dayRuns.length > 0
              ? `${dailySummary.runningDistanceKm} km · ${dayRunMinutes} min`
              : 'No run logged'}
          </div>
          <div className="text-xs text-[var(--accent-brand)] mt-0.5">
            ~{dailySummary.runningCaloriesBurned} kcal burned (est.)
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSection('steps')}
          className={`text-left rounded-xl border p-4 transition cursor-pointer ${
            section === 'steps'
              ? 'border-[#111111] bg-[var(--surface)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            <span>3. Steps / Walking</span>
            <Footprints className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
          </div>
          <div className="font-display text-2xl font-bold text-[var(--foreground)] mt-1.5">
            {dailySummary.stepsCount.toLocaleString()} steps
          </div>
          <div className="text-xs text-[var(--accent-brand)] mt-0.5">
            ~{dailySummary.stepCaloriesBurned} kcal burned (est.)
          </div>
        </button>
      </section>

      {/* SECTION 1: GYM */}
      {section === 'gym' && (
        <div className="space-y-10">
          {!workoutActive ? (
            <>
              {/* Clean Workout Overview First */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-brand)]">
                    TODAY&apos;S FOCUS
                  </div>
                  <div className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[var(--foreground)]">
                    {todaySplit?.focus || 'STRENGTH SESSION'}
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)] flex flex-wrap gap-4 pt-1">
                    <span>
                      <strong className="text-[var(--foreground)]">
                        {workoutsThisWeek}
                      </strong>{' '}
                      workouts this week
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[var(--foreground)]">
                        {state.workouts.length}
                      </strong>{' '}
                      total sessions
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[var(--foreground)]">
                        {totalWorkoutMinutes}
                      </strong>{' '}
                      total minutes
                    </span>
                  </div>
                </div>

                <Button
                  size="lg"
                  onClick={() => {
                    setEditingWorkoutId(null);
                    setWorkoutTitle('');
                    setWorkoutNotes('');
                    setLoggedExercises([]);
                    setDurationMinutes(50);
                    setSelectedMuscles(['Chest', 'Triceps']);
                    setWorkoutActive(true);
                  }}
                >
                  <Play className="h-4 w-4" />
                  Start Workout
                </Button>
              </div>

              {/* Recent Gym History */}
              <div className="space-y-4">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                  WORKOUT HISTORY
                </div>

                {state.workouts.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    No workouts logged yet. Click &ldquo;Start Workout&rdquo; when
                    ready.
                  </p>
                ) : (
                  <div className="divide-y divide-[#282828] border-t border-[var(--border-subtle)]">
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
                              <Dumbbell className="h-4 w-4 text-[var(--accent-brand)]" />
                              <span className="font-display text-lg font-bold uppercase text-[var(--foreground)]">
                                {wo.musclesTrained?.length
                                  ? wo.musclesTrained.join(' + ')
                                  : wo.title}
                              </span>
                              <Badge variant="muted">{wo.date}</Badge>
                            </div>
                            <div className="text-xs text-[var(--muted-foreground)]">
                              {wo.durationMinutes} min · ~
                              {wo.estimatedCaloriesBurned} kcal burned (approx.)
                              {wo.exercises.length > 0 &&
                                ` · ${wo.exercises.length} exercise(s)`}
                              {wo.notes ? ` · ${wo.notes}` : ''}
                            </div>
                            {wo.exercises.length > 0 && (
                              <div className="text-xs text-[var(--foreground)] pt-1 space-y-0.5">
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

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWorkoutId(wo.id);
                                setWorkoutTitle(wo.title || '');
                                setSelectedMuscles(
                                  wo.musclesTrained?.length
                                    ? wo.musclesTrained
                                    : ['Chest']
                                );
                                setDurationMinutes(wo.durationMinutes);
                                setLoggedExercises(wo.exercises || []);
                                setWorkoutNotes(wo.notes || '');
                                setWorkoutActive(true);
                              }}
                              className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                              title="Edit workout"
                              aria-label="Edit workout"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteWorkout(wo.id)}
                              className="p-1.5 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                              title="Delete workout"
                              aria-label="Delete workout"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Dedicated Active Workout Logging Interface */
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWorkoutActive(false)}
                    className="p-2 rounded-full border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-brand)]">
                      ACTIVE SESSION · {selectedDate}
                    </div>
                    <h2 className="font-display text-2xl font-bold uppercase text-[var(--foreground)]">
                      {editingRunId ? 'EDIT RUNNING' : editingWorkoutId ? 'EDIT WORKOUT' : 'LOG YOUR WORKOUT'}
                    </h2>
                  </div>
                </div>

                <Badge variant="green">
                  ~{estimatedGymCalories} kcal burned (approx.)
                </Badge>
              </div>

              {/* Step 1: Select Muscle Groups */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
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
                            ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                            : 'bg-[var(--surface)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:border-[var(--accent-brand)]'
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
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Session Title (optional)
                  </label>
                  <Input
                    value={workoutTitle}
                    onChange={(e) => setWorkoutTitle(e.target.value)}
                    placeholder={selectedMuscles.join(' + ') || 'Push Day'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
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
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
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
              <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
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
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1 text-xs text-[var(--foreground)] hover:border-[var(--accent-brand)] cursor-pointer"
                    >
                      <Plus className="h-3 w-3 text-[var(--accent-brand)]" />
                      {ex.name}
                    </button>
                  ))}
                </div>

                {loggedExercises.length > 0 && (
                  <div className="space-y-3 pt-2">
                    {loggedExercises.map((ex, exIdx) => (
                      <div
                        key={ex.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[var(--foreground)]">
                            {ex.name}{' '}
                            <span className="text-xs font-normal text-[var(--muted-foreground)]">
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
                            className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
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
                              <span className="col-span-2 text-[var(--muted-foreground)] font-mono">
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
                                className="col-span-2 text-right text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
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

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setWorkoutActive(false);
                    setEditingWorkoutId(null);
                  }}
                >
                  Cancel
                </Button>
                <Button size="lg" onClick={() => void handleSaveWorkout()}>
                  <Check className="h-4 w-4" />
                  {editingWorkoutId ? 'Save Changes' : 'Save Gym Session'}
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
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="grid grid-cols-3 gap-8">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Weekly Distance
                </div>
                <div className="font-display text-3xl font-extrabold text-[var(--accent-brand)] mt-1">
                  {weeklyRunKm} km
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Best Pace
                </div>
                <div className="font-display text-3xl font-extrabold text-[var(--foreground)] mt-1">
                  {formatPace(bestPace)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Total Runs
                </div>
                <div className="font-display text-3xl font-extrabold text-[var(--foreground)] mt-1">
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
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
                  {editingRunId
                    ? 'EDIT RUNNING SESSION'
                    : `LOG RUNNING SESSION (${selectedDate})`}
                </h2>
                <Badge variant="green">
                  {formatPace(runPace)} · {runSpeed} km/h · ~{runCalories} kcal
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[var(--muted-foreground)] mb-1">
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
                  <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                    {runType === 'treadmill'
                      ? 'Distance (km, optional — auto from speed × duration)'
                      : 'Distance (km)'}
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    min={runType === 'treadmill' ? '0' : '0.1'}
                    value={distanceInput}
                    placeholder={
                      runType === 'treadmill'
                        ? `Auto (${effectiveDistanceKm} km)`
                        : '5.0'
                    }
                    onChange={(e) => setDistanceInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--muted-foreground)] mb-1">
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
                    <label className="block text-xs text-[var(--muted-foreground)] mb-1">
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
                    <label className="block text-xs text-[var(--muted-foreground)] mb-1">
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
                  onClick={() => {
                    setRunLoggingOpen(false);
                    setEditingRunId(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  <Check className="h-4 w-4" />
                  {editingRunId ? 'Save Changes' : 'Save Run'}
                </Button>
              </div>
            </form>
          )}

          {/* Clean Running Chart + History */}
          {runChartData.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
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
                        backgroundColor: 'var(--surface)',
                        border: '1px solid #2C2C2C',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="distance"
                      stroke="var(--accent-brand)"
                      strokeWidth={2}
                      fill="var(--accent-brand)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
              RUNNING HISTORY
            </div>
            {state.runningSessions.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">No runs logged yet.</p>
            ) : (
              <div className="divide-y divide-[#282828] border-t border-[var(--border-subtle)]">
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
                          <Activity className="h-4 w-4 text-[var(--accent-brand)]" />
                          <span className="font-display text-lg font-bold text-[var(--foreground)]">
                            {r.distanceKm} KM · {r.durationMinutes} MIN
                          </span>
                          <Badge variant="muted" className="capitalize">
                            {r.runningType}
                          </Badge>
                        </div>
                        <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {r.date} · Pace {formatPace(r.paceMinPerKm)} ·{' '}
                          {r.speedKmh} km/h · ~{r.estimatedCaloriesBurned} kcal
                          {r.treadmillInclinePercent !== undefined &&
                            ` · Incline ${r.treadmillInclinePercent}%`}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRunId(r.id);
                            setRunType(r.runningType);
                            setDistanceInput(String(r.distanceKm));
                            setRunDuration(r.durationMinutes);
                            setTreadmillSpeed(r.treadmillSpeedKmh ?? r.speedKmh ?? 10);
                            setInclinePercent(r.treadmillInclinePercent ?? 1);
                            setRunNotes(r.notes || '');
                            setRunLoggingOpen(true);
                          }}
                          className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                          title="Edit run"
                          aria-label="Edit run"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteRunningSession(r.id)}
                          className="p-1.5 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                          title="Delete run"
                          aria-label="Delete run"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* SECTION 3: STEPS / WALKING */}
      {section === 'steps' && (
        <div className="space-y-10">
          {/* Steps Overview & Logger */}
          <form
            onSubmit={handleSaveSteps}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-brand)]">
                  DAILY STEPS · {selectedDate}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[var(--foreground)] mt-1">
                  Steps / Walking Tracker
                </h2>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Tracked separately from gym and running sessions so activity calories are never double-counted.
                </p>
              </div>
              <Badge variant="green">
                ~{stepPreview.calories} kcal (est. @ {stepPreview.weightKgUsed} kg)
              </Badge>
            </div>

            {stepPreview.usedFallbackWeight && (
              <div className="rounded-sm border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Body weight is unavailable in your profile — using a {stepPreview.weightKgUsed} kg fallback for step calorie estimates. Update your weight in Profile/Settings for a personalized estimate.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                  Step Count
                </label>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  value={stepCountInput}
                  onChange={(e) =>
                    setStepCountInput(Math.max(0, Number(e.target.value) || 0))
                  }
                  aria-label="Daily step count"
                />
              </div>

              <div className="md:col-span-7 flex flex-wrap items-center gap-2">
                {[-1000, -500, 500, 1000].map((delta) => (
                  <Button
                    key={delta}
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setStepCountInput((prev) => Math.max(0, prev + delta))
                    }
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <Input
                value={stepNote}
                onChange={(e) => setStepNote(e.target.value)}
                placeholder="Note (e.g. Morning walk, evening stroll)..."
                className="flex-1"
              />
              <Button type="submit" disabled={stepCountInput <= 0}>
                <Check className="h-4 w-4" />
                Save Steps
              </Button>
            </div>
          </form>

          {/* Recorded Steps for Selected Date */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                RECORDED STEPS FOR {selectedDate}
              </div>
              <span className="text-xs font-bold text-[var(--accent-brand)]">
                Total: {dailySummary.stepsCount.toLocaleString()} steps · ~{dailySummary.stepCaloriesBurned} kcal (est.)
              </span>
            </div>

            {dayStepEntries.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                No step entries logged for {selectedDate} yet.
              </p>
            ) : (
              <div className="divide-y divide-[#282828] border-t border-[var(--border-subtle)]">
                {dayStepEntries.map((entry) => {
                  const isEditing = editingStepId === entry.id;
                  return (
                    <div
                      key={entry.id}
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      {isEditing ? (
                        <div className="flex flex-wrap items-center gap-2 flex-1">
                          <Input
                            type="number"
                            min={1}
                            step={1}
                            value={editingStepCount}
                            onChange={(e) =>
                              setEditingStepCount(
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-36"
                            aria-label="Edit step count"
                          />
                          <Input
                            value={editingStepNote}
                            onChange={(e) => setEditingStepNote(e.target.value)}
                            placeholder="Note..."
                            className="w-48"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={async () => {
                              if (editingStepCount <= 0) return;
                              await updateStepEntry(selectedDate, entry.id, {
                                steps: editingStepCount,
                                note: editingStepNote,
                              });
                              setEditingStepId(null);
                            }}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingStepId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="flex items-center gap-2.5">
                              <Footprints className="h-4 w-4 text-[var(--accent-brand)]" />
                              <span className="font-display text-lg font-bold text-[var(--foreground)]">
                                {entry.steps.toLocaleString()} STEPS
                              </span>
                              <Badge variant="muted">
                                ~{entry.estimatedCaloriesBurned} kcal (est.)
                              </Badge>
                            </div>
                            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                              {entry.date}
                              {entry.weightKgUsed
                                ? ` · Estimated at ${entry.weightKgUsed} kg`
                                : ''}
                              {entry.note ? ` · ${entry.note}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStepId(entry.id);
                                setEditingStepCount(entry.steps);
                                setEditingStepNote(entry.note || '');
                              }}
                              className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                              aria-label="Edit step entry"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void deleteStepEntry(selectedDate, entry.id)
                              }
                              className="p-1.5 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                              aria-label="Delete step entry"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step History across Logged Days */}
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
              STEP HISTORY
            </div>
            {stepHistoryLogs.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">No step history yet.</p>
            ) : (
              <div className="divide-y divide-[#282828] border-t border-[var(--border-subtle)]">
                {stepHistoryLogs.map((log) => {
                  const total =
                    log.stepEntries?.reduce((s, e) => s + e.steps, 0) ??
                    log.steps ??
                    0;
                  const estCals = estimateStepCalories(total, latestWeightKg).calories;
                  return (
                    <div
                      key={log.date}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-[var(--foreground)] font-medium">
                        {log.date}
                      </span>
                      <div className="flex items-center gap-4">
                        <span className="font-bold text-[var(--foreground)]">
                          {total.toLocaleString()} steps
                        </span>
                        <span className="text-xs text-[var(--accent-brand)]">
                          ~{estCals} kcal (est.)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
