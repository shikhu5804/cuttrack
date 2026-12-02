'use client';

import React, { useMemo, useState } from 'react';
import { Info, Plus, Scale, Trash2, TrendingDown } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/context/AppContext';
import {
  buildWeightTrendSeries,
  getEstimatedWeeksToTarget,
} from '@/lib/analytics';
import { formatWeight, toDisplayWeightValue } from '@/lib/utils';
import { Button } from '@/components/ui/primitives';
import { QuickWeightModal } from '@/components/modals/QuickWeightModal';

export function WeightTrackerView() {
  const { state, selectedDate, deleteWeightEntry } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  const profile = state.profile!;
  const unit = profile.preferredWeightUnit;

  const trendSeries = useMemo(
    () => buildWeightTrendSeries(state.weightEntries, profile.targetWeightKg),
    [state.weightEntries, profile.targetWeightKg]
  );

  const chartData = useMemo(
    () =>
      trendSeries.map((pt) => ({
        date: pt.shortDate,
        weight: toDisplayWeightValue(pt.weightKg, unit),
        avg7d: toDisplayWeightValue(pt.movingAvg7d, unit),
      })),
    [trendSeries, unit]
  );

  const startKg = profile.startingWeightKg;
  const latest = trendSeries[trendSeries.length - 1];
  const currentKg = latest?.weightKg ?? profile.currentWeightKg;
  const lostKg = Number((startKg - currentKg).toFixed(2));
  const remainingKg = Number(
    Math.max(0, currentKg - profile.targetWeightKg).toFixed(2)
  );
  const weeklyAvgKg = latest?.movingAvg7d ?? currentKg;
  const estWeeks = getEstimatedWeeksToTarget(profile, state.weightEntries);

  return (
    <div className="space-y-10">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[#282828] pb-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#949494]">
            Body Composition
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase leading-[0.95] text-[#F5F5F5] mt-2">
            TRACK EVERY <span className="text-[#93FC04]">GRAM.</span>
          </h1>
          <p className="text-sm text-[#949494] mt-3">
            Daily scale weight, 7-day rolling trend &amp; optional body measurements.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Log Weight
        </Button>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 border-b border-[#282828] pb-8">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
            Starting
          </div>
          <div className="font-display text-3xl font-bold text-[#F5F5F5] mt-1">
            {formatWeight(startKg, unit)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
            Current
          </div>
          <div className="font-display text-3xl font-bold text-[#93FC04] mt-1">
            {formatWeight(currentKg, unit)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
            Target
          </div>
          <div className="font-display text-3xl font-bold text-[#F5F5F5] mt-1">
            {formatWeight(profile.targetWeightKg, unit)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
            Total Change
          </div>
          <div className="font-display text-3xl font-bold text-[#93FC04] mt-1">
            {lostKg >= 0
              ? `-${formatWeight(lostKg, unit)}`
              : `+${formatWeight(Math.abs(lostKg), unit)}`}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
            7-Day Avg
          </div>
          <div className="font-display text-3xl font-bold text-[#F5F5F5] mt-1">
            {formatWeight(weeklyAvgKg, unit)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#949494]">
            Projection
          </div>
          <div className="font-display text-3xl font-bold text-[#F5F5F5] mt-1">
            {estWeeks !== null ? `${estWeeks}w` : '—'}
          </div>
          <div className="text-[11px] text-[#949494] mt-0.5">
            {formatWeight(remainingKg, unit)} left
          </div>
        </div>
      </section>

      <div className="border-l-2 border-[#93FC04] pl-4 py-1 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[#93FC04] shrink-0 mt-0.5" />
        <p className="text-xs text-[#949494] leading-relaxed">
          Individual daily weight fluctuations reflect hydration, sodium, and
          digestion. Focus on your 7-day rolling average curve below.
        </p>
      </div>

      <div className="border border-[#282828] rounded-2xl p-6 bg-[#181818]">
        <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5] mb-4">
          Daily Scale Weight vs 7-Day Average ({unit})
        </h2>
        {chartData.length === 0 ? (
          <div className="h-60 flex items-center justify-center text-xs text-[#949494]">
            Log your first weigh-in to view your trend chart.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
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
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#181818',
                    border: '1px solid #2C2C2C',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#F5F5F5',
                  }}
                />
                <ReferenceLine
                  y={toDisplayWeightValue(profile.targetWeightKg, unit)}
                  stroke="#93FC04"
                  strokeDasharray="4 4"
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name={`Daily (${unit})`}
                  stroke="#8E8E8E"
                  strokeWidth={1.5}
                  dot={{ r: 3, fill: '#111111' }}
                />
                <Line
                  type="monotone"
                  dataKey="avg7d"
                  name={`7-Day Avg (${unit})`}
                  stroke="#93FC04"
                  strokeWidth={3}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <section className="border-t border-[#282828] pt-8 space-y-4">
        <div className="flex items-center gap-2 font-display text-xl font-bold uppercase text-[#F5F5F5]">
          <TrendingDown className="h-5 w-5 text-[#93FC04]" />
          Weigh-In History ({state.weightEntries.length})
        </div>
        <div className="divide-y divide-[#282828]">
          {state.weightEntries
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((entry) => (
              <div
                key={entry.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Scale className="h-4 w-4 text-[#93FC04]" />
                  <div>
                    <div className="text-sm font-bold text-[#F5F5F5]">
                      {formatWeight(entry.weightKg, unit)}{' '}
                      <span className="text-xs font-normal text-[#949494]">
                        · {entry.date}
                      </span>
                    </div>
                    {entry.note && (
                      <div className="text-xs text-[#949494]">{entry.note}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-[#949494]">
                    {entry.date}
                  </span>
                  <button
                    onClick={() => void deleteWeightEntry(entry.id)}
                    className="p-1 text-[#949494] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </section>

      <QuickWeightModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultDate={selectedDate}
      />
    </div>
  );
}
