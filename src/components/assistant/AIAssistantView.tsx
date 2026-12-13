'use client';

import React, { useMemo, useState } from 'react';
import { Bot, Send, ShieldCheck, User } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { buildWeightTrendSeries, computeDailySummary } from '@/lib/analytics';
import { getDayOfWeekKey } from '@/lib/nutrition';
import { addDaysISO, generateId } from '@/lib/utils';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import type { ChatMessage } from '@/types/cuttrack';

const SUGGESTED_PROMPTS = [
  'How many calories have I consumed today?',
  'What should I eat to complete my protein target?',
  'Suggest a high-protein vegetarian Indian dinner.',
  'Analyze my last 7 days of progress.',
  'Suggest a workout for today.',
  "Compare this week's performance with last week.",
];

export function AIAssistantView() {
  const { state, today, selectedDate } = useApp();
  const profile = state.profile!;
  const targets = state.targets!;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi ${profile.fullName.split(' ')[0]}! Ask me about your today's calories, remaining protein, Indian meal ideas, or 7-day progress — all answers use your logged CUTTRACK data locally.`,
      timestamp: '',
    },
  ]);
  const [input, setInput] = useState('');

  const localStats = useMemo(() => {
    const todaySum = computeDailySummary(state, selectedDate);
    const daySplit = profile.weeklySplit.find(
      (d) => d.day === getDayOfWeekKey(selectedDate)
    );
    const last7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i));
    const prev7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -13 + i));

    const l7Meals = state.meals.filter((m) => last7.includes(m.date));
    const l7Days = new Set(l7Meals.map((m) => m.date)).size;
    const p7Meals = state.meals.filter((m) => prev7.includes(m.date));
    const p7Days = new Set(p7Meals.map((m) => m.date)).size;

    const trend = buildWeightTrendSeries(
      state.weightEntries,
      profile.targetWeightKg
    );
    const latestAvg = trend[trend.length - 1]?.movingAvg7d ?? null;
    const priorAvg =
      trend.length > 7 ? trend[Math.max(0, trend.length - 8)].movingAvg7d : null;

    return {
      todaySum,
      daySplit,
      l7Days,
      avgCalories: l7Days
        ? Math.round(l7Meals.reduce((s, m) => s + m.totalCalories, 0) / l7Days)
        : 0,
      avgProtein: l7Days
        ? Math.round(l7Meals.reduce((s, m) => s + m.totalProtein, 0) / l7Days)
        : 0,
      workoutsL7: state.workouts.filter((w) => last7.includes(w.date)).length,
      workoutsP7: state.workouts.filter((w) => prev7.includes(w.date)).length,
      runKmL7: Number(
        state.runningSessions
          .filter((r) => last7.includes(r.date))
          .reduce((s, r) => s + r.distanceKm, 0)
          .toFixed(1)
      ),
      runKmP7: Number(
        state.runningSessions
          .filter((r) => prev7.includes(r.date))
          .reduce((s, r) => s + r.distanceKm, 0)
          .toFixed(1)
      ),
      prevAvgCalories: p7Days
        ? Math.round(p7Meals.reduce((s, m) => s + m.totalCalories, 0) / p7Days)
        : 0,
      latestAvg,
      priorAvg,
    };
  }, [state, selectedDate, profile, today]);

  const buildLocalCoachReply = (question: string): string => {
    const q = question.toLowerCase();
    const t = localStats.todaySum;

    if (q.includes('calorie') && q.includes('today')) {
      return `On ${selectedDate}, you consumed **${t.caloriesConsumed} kcal** out of your **${targets.dailyCalorieTarget} kcal** target (**${t.remainingCalorieBudget} kcal** remaining). Logged exercise burn is ~${t.totalExerciseCalories} kcal.`;
    }

    if (q.includes('protein') || q.includes('dinner') || q.includes('eat')) {
      const remP = Math.max(0, Math.round(targets.proteinGrams - t.proteinConsumed));
      const remC = Math.max(0, t.remainingCalorieBudget);
      const isVeg =
        profile.dietaryPreference === 'vegetarian' ||
        profile.dietaryPreference === 'vegan' ||
        profile.dietaryPreference === 'eggetarian';
      const ideas = isVeg
        ? '• 100g Paneer Bhurji + 1 bowl Arhar Dal + 2 Rotis (~640 kcal, 32g protein)\n• Soya Chunk Sabji (1 bowl) + 1 bowl Curd (~317 kcal, 27g protein)\n• 2 Moong Dal Chillas + 100g Greek Yogurt (~315 kcal, 25g protein)'
        : '• 150g Chicken Breast (Grilled) + 150g Cooked Rice + Bhindi Sabji (~580 kcal, 54g protein)\n• 150g Grilled Fish + 2 Rotis + 1 bowl Dal (~630 kcal, 54g protein)\n• 100g Paneer Bhurji + 2 Boiled Eggs (~386 kcal, 27g protein)';
      return `You've had **${t.proteinConsumed}g / ${targets.proteinGrams}g** protein today (**${remP}g remaining**, **${remC} kcal** budget left).\n\nHigh-protein Indian options you can log directly in Food Diary:\n${ideas}`;
    }

    if (q.includes('workout') || q.includes('gym')) {
      return `Your scheduled focus for ${selectedDate} is **${
        localStats.daySplit?.focus || 'Strength Training'
      }**.\n\nLog your muscles trained and duration in **Gym & Run** to track approximate calories burned.`;
    }

    if (q.includes('7 days') || q.includes('compare') || q.includes('week')) {
      return `**Last 7 Days Summary**:\n• Nutrition: ${localStats.l7Days}/7 days logged · Avg ${localStats.avgCalories} kcal/day · Avg ${localStats.avgProtein}g protein/day (prior week avg: ${localStats.prevAvgCalories} kcal/day)\n• Training: ${localStats.workoutsL7} gym sessions (prior week: ${localStats.workoutsP7}) · ${localStats.runKmL7} km run (prior week: ${localStats.runKmP7} km)\n• Weight 7d avg: ${localStats.latestAvg ? `${localStats.latestAvg} kg` : 'not enough weigh-ins yet'}${localStats.priorAvg ? ` (prior week: ${localStats.priorAvg} kg)` : ''}`;
    }

    return `Today (${selectedDate}): **${t.caloriesConsumed} / ${targets.dailyCalorieTarget} kcal** · P ${t.proteinConsumed}g · C ${t.carbsConsumed}g · F ${t.fatConsumed}g · Water ${t.waterMl}ml.\nLast 7 days: ${localStats.workoutsL7} workouts & ${localStats.runKmL7} km run.`;
  };

  const sendPrompt = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const userMsg: ChatMessage = {
      id: generateId('usr'),
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };
    const replyMsg: ChatMessage = {
      id: generateId('coach'),
      role: 'assistant',
      content: buildLocalCoachReply(clean),
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setInput('');
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Health Coach</h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Instant offline insights grounded strictly in your logged nutrition &amp; activity
          </p>
        </div>
        <Badge variant="green">
          <ShieldCheck className="h-3 w-3" />
          100% Local &amp; Free
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendPrompt(p)}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:border-[var(--accent-brand)] hover:bg-[var(--accent-cta-hover)]/12 transition cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <Card className="p-0 overflow-hidden flex flex-col h-[500px]">
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[var(--surface)]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="h-8 w-8 rounded-xl bg-[var(--accent-tint)] border border-[var(--accent-border)] text-[var(--accent-brand)] flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#111111] text-[#FFFFFF] font-medium'
                    : 'bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--foreground)]'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'user' && (
                <div className="h-8 w-8 rounded-xl bg-[var(--surface-hover)] text-[var(--foreground)] flex items-center justify-center shrink-0">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="border-t border-[var(--border-subtle)] p-3 sm:p-4 bg-[var(--surface)] flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your calories, protein, Indian meal ideas, or progress..."
          />
          <Button type="submit" disabled={!input.trim()}>
            <Send className="h-4 w-4" />
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
