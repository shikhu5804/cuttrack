'use client';

import React, { useState } from 'react';
import { Scale } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { toDisplayWeightValue, toKgFromUnit } from '@/lib/utils';
import { Button, Input, Modal } from '@/components/ui/primitives';

export function QuickWeightModal({
  open,
  onClose,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  defaultDate: string;
}) {
  const { state, logWeight } = useApp();
  const unit = state.profile?.preferredWeightUnit ?? 'kg';
  const currentKg = state.profile?.currentWeightKg ?? 75;

  const [weightInput, setWeightInput] = useState<number>(() =>
    toDisplayWeightValue(currentKg, unit)
  );
  const [waistCm, setWaistCm] = useState<string>('');
  const [chestCm, setChestCm] = useState<string>('');
  const [armsCm, setArmsCm] = useState<string>('');
  const [thighsCm, setThighsCm] = useState<string>('');
  const [hipsCm, setHipsCm] = useState<string>('');
  const [note, setNote] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const weightKg = toKgFromUnit(weightInput, unit);
    const measurements =
      waistCm || chestCm || armsCm || thighsCm || hipsCm
        ? {
            waistCm: waistCm ? Number(waistCm) : undefined,
            chestCm: chestCm ? Number(chestCm) : undefined,
            armsCm: armsCm ? Number(armsCm) : undefined,
            thighsCm: thighsCm ? Number(thighsCm) : undefined,
            hipsCm: hipsCm ? Number(hipsCm) : undefined,
          }
        : undefined;

    await logWeight({
      date: defaultDate,
      weightKg,
      measurements,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Body Weight"
      subtitle={`Recording weigh-in for ${defaultDate}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs text-[var(--muted-foreground)] mb-1.5">
            Body Weight ({unit})
          </label>
          <Input
            type="number"
            step="0.1"
            min="25"
            max="500"
            required
            value={weightInput}
            onChange={(e) => setWeightInput(Number(e.target.value) || 0)}
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--foreground)]">
            Optional Body Measurements (cm)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Input
              type="number"
              step="0.1"
              placeholder="Waist cm"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Chest cm"
              value={chestCm}
              onChange={(e) => setChestCm(e.target.value)}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Arms cm"
              value={armsCm}
              onChange={(e) => setArmsCm(e.target.value)}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Thighs cm"
              value={thighsCm}
              onChange={(e) => setThighsCm(e.target.value)}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Hips cm"
              value={hipsCm}
              onChange={(e) => setHipsCm(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--muted-foreground)] mb-1.5">
            Note (optional)
          </label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Morning fasted"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            <Scale className="h-4 w-4" />
            Save Weigh-In
          </Button>
        </div>
      </form>
    </Modal>
  );
}
