'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Clock,
  Flame,
  Gauge,
  Info,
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
import { estimateRunningCalories } from '@/lib/exercise-library';
import { addDaysISO, formatPace } from '@/lib/utils';
import { Badge, Button, Input, Select } from '@/components/ui/primitives';
import type { RunningType } from '@/types/cuttrack';

export function RunningTrackerView() {
  const {
    state,
    today,
    selectedDate,
    ensureHistoryLoaded,
    addRunningSession,
    deleteRunningSession,
  } = useApp();

  useEffect(() => {
    void ensureHistoryLoaded();
  }, [ensureHistoryLoaded]);
  const profile = state.profile!;

  const [runningType, setRunningType] = useState<RunningType>('outdoor');
  const [distanceKm, setDistanceKm] = useState(5.0);
  const [durationMinutes, setDurationMinutes] = useState(28.5);
  const [time, setTime] = useState('06:45');
  const [inclinePercent, setInclinePercent] = useState(1.0);
  const [treadmillSpeedKmh, setTreadmillSpeedKmh] = useState(10.5);
  const [notes, setNotes] = useState('');

  const paceMinPerKm = useMemo(
    () => (distanceKm > 0 ? Number((durationMinutes / distanceKm).toFixed(2)) : 0),
    [distanceKm, durationMinutes]
  );
  const speedKmh = useMemo(
    () =>
      durationMinutes > 0
        ? Number((distanceKm / (durationMinutes / 60)).toFixed(2))
        : 0,
    [distanceKm, durationMinutes]
  );
  const estimatedCalories = useMemo(
    () =>
      estimateRunningCalories(
        distanceKm,
        durationMinutes,
        profile.currentWeightKg,
        runningType === 'treadmill' ? inclinePercent : 0
      ),
    [
      distanceKm,
      durationMinutes,
      profile.currentWeightKg,
      runningType,
      inclinePercent,
    ]
  );

  const last7 = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i)),
    [today]
  );
  const last30 = useMemo(
    () => Array.from({ length: 30 }, (_, i) => addDaysISO(today, -29 + i)),
    [today]
  );

  const stats = useMemo(() => {
    const runs = state.runningSessions;
    const weeklyDistance = runs
      .filter((r) => last7.includes(r.date))
      .reduce((s, r) => s + r.distanceKm, 0);
    const monthlyDistance = runs
      .filter((r) => last30.includes(r.date))
      .reduce((s, r) => s + r.distanceKm, 0);
    const totalTime = runs.reduce((s, r) => s + r.durationMinutes, 0);
    const totalDist = runs.reduce((s, r) => s + r.distanceKm, 0);
    const avgPace = totalDist > 0 ? totalTime / totalDist : 0;
    const bestPace =
      runs.length > 0 ? Math.min(...runs.map((r) => r.paceMinPerKm)) : 0;
    return {
      weeklyDistance: Number(weeklyDistance.toFixed(1)),
      monthlyDistance: Number(monthlyDistance.toFixed(1)),
      totalTime: Math.round(totalTime),
      avgPace,
      bestPace,
    };
  }, [state.runningSessions, last7, last30]);

  const chartData = useMemo(() => {
    return [...state.runningSessions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({
        date: r.date.slice(5),
        distance: r.distanceKm,
      }));
  }, [state.runningSessions]);

  const handleLogRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (distanceKm <= 0 || durationMinutes <= 0) return;
    await addRunningSession({
      date: selectedDate,
      time,
      runningType,
      distanceKm: Number(distanceKm.toFixed(2)),
      durationMinutes: Number(durationMinutes.toFixed(1)),
      paceMinPerKm,
      speedKmh,
      estimatedCaloriesBurned: estimatedCalories,
      isApproximateCalories: true,
      treadmillInclinePercent:
        runningType === 'treadmill' ? inclinePercent : undefined,
      treadmillSpeedKmh:
        runningType === 'treadmill' ? treadmillSpeedKmh : undefined,
      notes: notes.trim() || undefined,
    });
    setNotes('');
  };

  return (
    <div className="space-y-10">
      <section className="border-b border-[var(--border-subtle)] pb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
          Cardio &amp; Endurance
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase leading-[0.95] text-[var(--foreground)] mt-2">
          OWN EVERY <span className="text-[var(--accent-brand)]">MILE.</span>
        </h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-3">
          Outdoor runs, treadmill incline sessions, split pace &amp; weekly volume.
        </p>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Weekly Distance
          </div>
          <div className="font-display text-3xl font-bold text-[var(--accent-brand)] mt-1">
            {stats.weeklyDistance} km
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Monthly Distance
          </div>
          <div className="font-display text-3xl font-bold text-[var(--foreground)] mt-1">
            {stats.monthlyDistance} km
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Total Run Time
          </div>
          <div className="font-display text-3xl font-bold text-[var(--foreground)] mt-1">
            {stats.totalTime} min
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Average Pace
          </div>
          <div className="font-display text-3xl font-bold text-[var(--foreground)] mt-1">
            {formatPace(stats.avgPace)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Best Pace
          </div>
          <div className="font-display text-3xl font-bold text-[var(--accent-brand)] mt-1">
            {formatPace(stats.bestPace)}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        <div className="xl:col-span-5 border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
              Log Run
            </h2>
            <Badge variant="muted">{selectedDate}</Badge>
          </div>

          <form onSubmit={handleLogRun} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                  Running Type
                </label>
                <Select
                  value={runningType}
                  onChange={(e) => setRunningType(e.target.value as RunningType)}
                >
                  <option value="outdoor">Outdoor Run</option>
                  <option value="treadmill">Treadmill</option>
                  <option value="interval">Interval / Tempo</option>
                  <option value="jogging">Easy Jogging</option>
                </Select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                  Time
                </label>
                <Input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                  Distance (km)
                </label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.1"
                  required
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(Number(e.target.value) || 0)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                  Duration (min)
                </label>
                <Input
                  type="number"
                  step="0.5"
                  min="1"
                  required
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            {runningType === 'treadmill' && (
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[var(--accent-tint)] border border-[var(--accent-border)] p-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brand)] mb-1">
                    Incline (%)
                  </label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    max="15"
                    value={inclinePercent}
                    onChange={(e) =>
                      setInclinePercent(Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brand)] mb-1">
                    Speed (km/h)
                  </label>
                  <Input
                    type="number"
                    step="0.2"
                    min="3"
                    max="25"
                    value={treadmillSpeedKmh}
                    onChange={(e) =>
                      setTreadmillSpeedKmh(Number(e.target.value) || 0)
                    }
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 border-y border-[var(--border-subtle)] py-3 text-center">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" /> Pace
                </div>
                <div className="text-sm font-bold text-[var(--accent-brand)] mt-0.5">
                  {formatPace(paceMinPerKm)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center justify-center gap-1">
                  <Gauge className="h-3 w-3" /> Speed
                </div>
                <div className="text-sm font-bold text-[var(--foreground)] mt-0.5">
                  {speedKmh} km/h
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center justify-center gap-1">
                  <Flame className="h-3 w-3" /> Burn
                </div>
                <div className="text-sm font-bold text-[var(--foreground)] mt-0.5">
                  ~{estimatedCalories} kcal
                </div>
              </div>
            </div>

            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Session notes..."
            />

            <div className="flex items-start gap-1.5 text-[11px] text-[var(--muted-foreground)]">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>
                Calorie burn is an approximate body-weight &amp; distance estimate.
              </span>
            </div>

            <Button type="submit" className="w-full">
              <Plus className="h-4 w-4" />
              Save Running Session
            </Button>
          </form>
        </div>

        <div className="xl:col-span-7 space-y-8">
          <div className="border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)]">
            <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)] mb-4">
              Distance Trend (km)
            </h2>
            {chartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-[var(--muted-foreground)]">
                Log your first run to see your chart.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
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
                      unit=" km"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid #2C2C2C',
                        borderRadius: 12,
                        fontSize: 12,
                        color: 'var(--foreground)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="distance"
                      stroke="var(--accent-brand)"
                      strokeWidth={2.5}
                      fill="var(--accent-brand)"
                      fillOpacity={0.16}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)]">
              Running History ({state.runningSessions.length})
            </h2>
            <div className="divide-y divide-[#282828] border-t border-[var(--border-subtle)]">
              {state.runningSessions
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((r) => (
                  <div
                    key={r.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[var(--accent-brand)]" />
                        <span className="text-sm font-bold text-[var(--foreground)]">
                          {r.distanceKm} km · {r.durationMinutes} min
                        </span>
                        <Badge variant="muted" className="capitalize">
                          {r.runningType}
                        </Badge>
                        {r.paceMinPerKm === stats.bestPace && (
                          <Badge variant="green">
                            <Award className="h-3 w-3" /> Best Pace
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-[var(--muted-foreground)]">
                        {r.date} · Pace {formatPace(r.paceMinPerKm)} · {r.speedKmh}{' '}
                        km/h · ~{r.estimatedCaloriesBurned} kcal
                      </div>
                    </div>
                    <button
                      onClick={() => void deleteRunningSession(r.id)}
                      className="p-1.5 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
