'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Pill,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/context/AppContext';
import { computeDailySummary } from '@/lib/analytics';
import { getRDA, MICRONUTRIENT_LIST } from '@/lib/micronutrients';
import { Badge, Button } from '@/components/ui/primitives';

export function MicronutrientView() {
  const { state, selectedDate } = useApp();
  const profile = state.profile!;
  const summary = useMemo(
    () => computeDailySummary(state, selectedDate),
    [state, selectedDate]
  );

  const dayMeals = useMemo(
    () => state.meals.filter((m) => m.date === selectedDate),
    [state.meals, selectedDate]
  );
  const hasEstimatedItems = dayMeals.some((m) =>
    m.items.some((it) => it.isEstimated || it.dataSource === 'User Custom Food')
  );

  const rows = useMemo(() => {
    return MICRONUTRIENT_LIST.map((meta) => {
      const rda = getRDA(meta, profile.gender);
      const raw = summary.micronutrients[meta.key];
      const intake = typeof raw === 'number' ? raw : null;
      const pct = intake !== null && rda > 0 ? Math.round((intake / rda) * 100) : 0;
      const exceedsUpper =
        intake !== null &&
        typeof meta.upperLimit === 'number' &&
        intake > meta.upperLimit;
      const isLow = dayMeals.length > 0 && intake !== null && pct < 40;
      return {
        ...meta,
        rda,
        intake,
        pct,
        hasData: intake !== null,
        exceedsUpper,
        isLow,
      };
    });
  }, [profile.gender, summary.micronutrients, dayMeals.length]);

  const chartData = rows.map((r) => ({
    name: r.label.replace('Vitamin ', 'Vit ').replace('Dietary ', ''),
    pct: Math.min(160, r.pct),
  }));

  return (
    <div className="space-y-10">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div>
          <Link href="/food" className="inline-block mb-3">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Food
            </Button>
          </Link>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
            Vitamins &amp; Minerals · {selectedDate}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase leading-[0.95] text-[var(--foreground)] mt-2">
            MICRO <span className="text-[var(--accent-brand)]">DETAIL.</span>
          </h1>
        </div>
        <Badge variant="green">
          <Pill className="h-3 w-3" />
          Non-Diagnostic Reference
        </Badge>
      </section>

      <div className="border-l-2 border-[#111111] pl-4 py-1 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[var(--accent-brand)] shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--muted-foreground)] space-y-1 leading-relaxed">
          <p>
            Micronutrients are calculated from verified USDA FoodData Central,
            ICMR-NIN Indian Food Composition, and standardized Indian recipe values.
            Unavailable values are shown as &ldquo;Data unavailable&rdquo; instead of
            zero.
          </p>
          {hasEstimatedItems && (
            <p className="text-amber-300">
              Note: Some meals logged today include recipe estimates or custom foods
              whose micronutrient coverage may be partial.
            </p>
          )}
        </div>
      </div>

      <div className="border border-[var(--border-subtle)] rounded-2xl p-6 bg-[var(--surface)]">
        <h2 className="font-display text-xl font-bold uppercase text-[var(--foreground)] mb-4">
          % Daily Recommended Intake (Capped at 160%)
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
            >
              <CartesianGrid vertical={false} stroke="#262626" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#8E8E8E', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#8E8E8E', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit="%"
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
              <Bar dataKey="pct" fill="var(--accent-brand)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {rows.map((r) => (
          <div
            key={r.key}
            className="border border-[var(--border-subtle)] rounded-2xl p-5 bg-[var(--surface)] space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  {r.category}
                </div>
                <div className="text-base font-bold text-[var(--foreground)] mt-0.5">
                  {r.label}
                </div>
              </div>
              {!r.hasData ? (
                <Badge variant="muted">Data unavailable</Badge>
              ) : r.exceedsUpper ? (
                <Badge variant="danger">
                  <AlertTriangle className="h-3 w-3" />
                  High Intake
                </Badge>
              ) : r.pct >= 90 ? (
                <Badge variant="green">
                  <CheckCircle2 className="h-3 w-3" />
                  Goal Met
                </Badge>
              ) : r.isLow ? (
                <Badge variant="warning">Low Today</Badge>
              ) : (
                <Badge variant="muted">{r.pct}% RDA</Badge>
              )}
            </div>

            <div className="flex items-baseline justify-between">
              <div className="font-display text-2xl font-bold text-[var(--foreground)]">
                {r.hasData ? `${r.intake} ${r.unit}` : 'Data unavailable'}
              </div>
              <div className="text-xs text-[var(--muted-foreground)]">
                RDA: {r.rda} {r.unit}
                {r.upperLimit ? ` · UL: ${r.upperLimit}` : ''}
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-[var(--surface-hover)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  r.exceedsUpper ? 'bg-rose-500' : 'bg-[var(--accent-brand)]'
                }`}
                style={{ width: `${Math.min(100, r.pct)}%` }}
              />
            </div>

            <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">{r.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
