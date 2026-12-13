'use client';

import React, { useMemo, useState } from 'react';
import { Check, Dumbbell, Flame } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { estimateMuscleWorkoutCalories } from '@/lib/exercise-library';
import { Badge, Button, Input } from '@/components/ui/primitives';
import type { MuscleGroup } from '@/types/cuttrack';

const SIMPLE_MUSCLES: MuscleGroup[] = [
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

export function SimpleGymCard({
  date,
  title = 'Log Gym Session',
  onSaved,
}: {
  date: string;
  title?: string;
  onSaved?: () => void;
}) {
  const { state, addWorkout } = useApp();
  const weightKg = state.profile?.currentWeightKg ?? 75;

  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>([
    'Chest',
    'Triceps',
  ]);
  const [durationMinutes, setDurationMinutes] = useState(50);
  const [notes, setNotes] = useState('');

  const estimatedCalories = useMemo(
    () =>
      estimateMuscleWorkoutCalories(selectedMuscles, durationMinutes, weightKg),
    [selectedMuscles, durationMinutes, weightKg]
  );

  const toggleMuscle = (m: MuscleGroup) => {
    setSelectedMuscles((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMuscles.length === 0 || durationMinutes <= 0) return;

    await addWorkout({
      date,
      title: selectedMuscles.join(' + '),
      musclesTrained: selectedMuscles,
      exercises: [],
      durationMinutes,
      estimatedCaloriesBurned: estimatedCalories,
      isApproximateCalories: true,
      notes: notes.trim() || undefined,
    });
    setNotes('');
    onSaved?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
          <Dumbbell className="h-4 w-4 text-[var(--accent-brand)]" />
          <span>{title}</span>
        </div>
        <Badge variant="green">
          <Flame className="h-3 w-3" />~{estimatedCalories} kcal
        </Badge>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs text-[var(--muted-foreground)] mb-2">
            Muscles Trained ({date})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {SIMPLE_MUSCLES.map((m) => {
              const active = selectedMuscles.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMuscle(m)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                      : 'bg-[var(--surface)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:border-[var(--accent-brand)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1.5">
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
            <label className="block text-xs text-[var(--muted-foreground)] mb-1.5">
              Notes (optional)
            </label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Heavy bench + incline"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={selectedMuscles.length === 0 || durationMinutes <= 0}
          >
            <Check className="h-3.5 w-3.5" />
            Save Session
          </Button>
        </div>
      </form>
    </div>
  );
}
