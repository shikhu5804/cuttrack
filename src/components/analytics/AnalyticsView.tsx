'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, Scale } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/context/AppContext';
import {
  computeDailySummary,
  generateGroundedInsights,
} from '@/lib/analytics';
import { computeLevelFromXP } from '@/lib/gamification';
import { addDaysISO, formatWeight, toDisplayWeightValue } from '@/lib/utils';
import { Button } from '@/components/ui/primitives';
import { QuickWeightModal } from '@/components/modals/QuickWeightModal';

type TimeRange = '7d' | '30d' | '90d' | '180d' | 'all';

export function AnalyticsView() {
  const { state, today, selectedDate, ensureHistoryLoaded } = useApp();
  const profile = state.profile!;
  const targets = state.targets!;
  const unit = profile.preferredWeightUnit;

  useEffect(() => {
    void ensureHistoryLoaded();
  }, [ensureHistoryLoaded]);

  const [range, setRange] = useState<TimeRange>('30d');
  const [weightModalOpen, setWeightModalOpen] = useState(false);

  const datesWindow = useMemo(() => {
    const allDates = new Set<string>([
      ...state.meals.map((m) => m.date),
      ...state.workouts.map((w) => w.date),
      ...state.runningSessions.map((r) => r.date),
      ...state.weightEntries.map((wt) => wt.date),
    ]);
    if (range === 'all') {
      const sorted = Array.from(allDates).sort();
      return sorted.length ? sorted : [today];
    }
    const count =
      range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 180;
    return Array.from({ length: count }, (_, i) =>
      addDaysISO(today, -(count - 1) + i)
    );
  }, [
    range,
    state.meals,
    state.workouts,
    state.runningSessions,
    state.weightEntries,
    today,
  ]);

  const series = useMemo(() => {
    const weightMap = new Map(
      state.weightEntries.map((w) => [w.date, w.weightKg])
    );
    return datesWindow.map((d) => {
      const s = computeDailySummary(state, d);
      const wt = weightMap.get(d);
      return {
        date: d.slice(5),
        calories: s.caloriesConsumed,
        protein: s.proteinConsumed,
        burned: s.totalExerciseCalories,
        runKm: s.runningDistanceKm,
        goalPct: s.completionPct,
        weight: wt ? toDisplayWeightValue(wt, unit) : null,
      };
    });
  }, [datesWindow, state, unit]);

  const weightChartData = useMemo(
    () => series.filter((pt) => pt.weight !== null),
    [series]
  );

  const sortedWeights = useMemo(
    () => [...state.weightEntries].sort((a, b) => a.date.localeCompare(b.date)),
    [state.weightEntries]
  );

  const startingWeightKg = sortedWeights[0]?.weightKg ?? profile.currentWeightKg;
  const latestWeightKg =
    sortedWeights[sortedWeights.length - 1]?.weightKg ?? profile.currentWeightKg;
  const totalDeltaKg = +(latestWeightKg - startingWeightKg).toFixed(1);
  const remainingKg = +(latestWeightKg - profile.targetWeightKg).toFixed(1);

  const weeklyAvgCalories = useMemo(() => {
    const last7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i));
    const logged = last7
      .map((d) => computeDailySummary(state, d))
      .filter((s) => s.mealsCount > 0);
    if (!logged.length) return 0;
    return Math.round(
      logged.reduce((sum, s) => sum + s.caloriesConsumed, 0) / logged.length
    );
  }, [state, today]);

  const weeklyConsistencyPct = useMemo(() => {
    const last7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i));
    const active = last7.filter((d) => {
      const s = computeDailySummary(state, d);
      return s.mealsCount > 0 || s.workoutsCount > 0 || s.runsCount > 0;
    }).length;
    return Math.round((active / 7) * 100);
  }, [state, today]);

  const insights = useMemo(
    () => generateGroundedInsights(state, targets),
    [state, targets]
  );

  const levelInfo = computeLevelFromXP(state.gamification.xp);

  const tooltipStyle = {
    backgroundColor: 'var(--surface)',
    border: '1px solid #2C2C2C',
    borderRadius: 12,
    fontSize: 12,
    color: 'var(--foreground)',
    boxShadow: 'none',
  };

  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
            Performance &amp; Weight Trends
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase leading-[0.94] text-[var(--foreground)] mt-2">
            PROGRESS YOU{' '}
            <span className="text-[var(--accent-brand)]">CAN SEE.</span>
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-3">
            {formatWeight(latestWeightKg, unit)} current ·{' '}
            {formatWeight(profile.targetWeightKg, unit)} target · {levelInfo.level} (
            {state.gamification.xp} XP)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="primary"
            onClick={() => setWeightModalOpen(true)}
          >
            <Scale className="h-3.5 w-3.5" />
            Log Weight
          </Button>

          <div className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] p-1">
            {(
              [
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: '90d', label: '90D' },
                { id: '180d', label: '6M' },
                { id: 'all', label: 'All' },
              ] as { id: TimeRange; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setRange(f.id)}
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
                  range === f.id
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Weight & Consistency Metric Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Current
          </div>
          <div className="font-display text-3xl font-bold text-[var(--foreground)] mt-1">
            {formatWeight(latestWeightKg, unit)}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Starting
          </div>
          <div className="font-display text-3xl font-bold text-[var(--foreground)] mt-1">
            {formatWeight(startingWeightKg, unit)}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Target
          </div>
          <div className="font-display text-3xl font-bold text-[var(--accent-brand)] mt-1">
            {formatWeight(profile.targetWeightKg, unit)}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Total Change
          </div>
          <div
            className={`font-display text-3xl font-bold mt-1 ${
              totalDeltaKg <= 0 ? 'text-[var(--accent-brand)]' : 'text-[var(--foreground)]'
            }`}
          >
            {totalDeltaKg > 0 ? '+' : ''}
            {toDisplayWeightValue(totalDeltaKg, unit)} {unit}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            7D Avg Intake
          </div>
          <div className="font-display text-3xl font-bold text-[var(--foreground)] mt-1">
            {weeklyAvgCalories > 0 ? `${weeklyAvgCalories}` : '—'}
            {weeklyAvgCalories > 0 && (
              <span className="text-sm font-normal text-[var(--muted-foreground)] ml-1">kcal</span>
            )}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Weekly Adherence
          </div>
          <div className="font-display text-3xl font-bold text-[var(--accent-brand)] mt-1">
            {weeklyConsistencyPct}%
          </div>
        </div>
      </section>

      {/* Minimal Editorial Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)]">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
                Weight Progress
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {Math.abs(toDisplayWeightValue(remainingKg, unit))} {unit} remaining to
                goal
              </p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brand)]">
              {unit}
            </span>
          </div>
          <div className="h-56 w-full">
            {weightChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--muted-foreground)]">
                Log weight entries to view trend curve
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid vertical={false} stroke="#262626" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8E8E8E', fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    domain={['dataMin - 1', 'dataMax + 1']}
                    tick={{ fill: '#8E8E8E', fontSize: 11 }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name={`Weight (${unit})`}
                    stroke="var(--foreground)"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: 'var(--accent-brand)', stroke: 'var(--foreground)', strokeWidth: 1.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)]">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
                Calorie Trends
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                Daily food intake vs exercise burn
              </p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
              kcal
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid vertical={false} stroke="#262626" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E8E', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E8E', fontSize: 11 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="calories"
                  name="Intake (kcal)"
                  fill="var(--foreground)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="burned"
                  name="Burned (kcal)"
                  fill="var(--accent-brand)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)]">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
                Protein Intake
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                Target: {targets.proteinGrams}g daily
              </p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brand)]">
              grams
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid vertical={false} stroke="#262626" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E8E', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E8E', fontSize: 11 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="protein"
                  name="Protein (g)"
                  stroke="var(--accent-brand)"
                  strokeWidth={2}
                  fill="var(--accent-brand)"
                  fillOpacity={0.16}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)]">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
                Workout &amp; Running Output
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                Daily adherence (%) and running distance (km)
              </p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
              % / km
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid vertical={false} stroke="#262626" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E8E', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E8E', fontSize: 11 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="goalPct"
                  name="Goal Score (%)"
                  fill="var(--accent-brand)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="runKm"
                  name="Run Distance (km)"
                  fill="var(--foreground)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Local Data Insights */}
      <section className="border-t border-[var(--border-subtle)] pt-8 space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-bold uppercase text-[var(--foreground)]">
            Training &amp; Nutrition Notes
          </h2>
          <span className="text-xs text-[var(--muted-foreground)]">Computed locally from logs</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((ins, i) => (
            <div
              key={i}
              className="border-l-2 border-[#111111] pl-4 py-1 text-sm text-[var(--foreground)] leading-relaxed"
            >
              {ins}
            </div>
          ))}
        </div>
      </section>

      {/* Milestones & Streaks */}
      <section className="border-t border-[var(--border-subtle)] pt-8 space-y-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-bold uppercase text-[var(--foreground)]">
            Milestones
          </h2>
          <span className="text-xs font-semibold text-[var(--muted-foreground)]">
            Longest Streak: {state.gamification.longestStreak}d ·{' '}
            {state.gamification.badges.filter((b) => b.unlockedAt).length}/
            {state.gamification.badges.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.gamification.badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl border p-4 transition ${
                b.unlockedAt
                  ? 'border-[#111111] bg-[var(--accent-tint)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface)] opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <Award
                  className={`h-4 w-4 ${
                    b.unlockedAt ? 'text-[var(--accent-brand)]' : 'text-[var(--muted-foreground)]'
                  }`}
                />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brand)]">
                  +{b.xpReward} XP
                </span>
              </div>
              <div className="text-sm font-bold text-[var(--foreground)] mt-3">
                {b.title}
              </div>
              <div className="text-xs text-[var(--muted-foreground)] mt-1">{b.description}</div>
            </div>
          ))}
        </div>
      </section>

      <QuickWeightModal
        open={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        defaultDate={selectedDate}
      />
    </div>
  );
}
