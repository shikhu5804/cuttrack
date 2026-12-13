'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button, Input, Modal, Select } from '@/components/ui/primitives';
import type { CustomFoodItem, Micronutrients } from '@/types/cuttrack';

function CustomFoodFormBody({
  initialFood,
  onClose,
  onSaved,
  onSelectEdit,
}: {
  initialFood: CustomFoodItem | null;
  onClose: () => void;
  onSaved?: (food: CustomFoodItem) => void;
  onSelectEdit: (food: CustomFoodItem | null) => void;
}) {
  const { state, addCustomFood, updateCustomFood, deleteCustomFood } = useApp();

  const [name, setName] = useState(initialFood?.name ?? '');
  const [category, setCategory] = useState(
    initialFood?.category ?? 'Homemade Indian'
  );
  const [servingSize, setServingSize] = useState(initialFood?.servingSize ?? 100);
  const [servingUnit, setServingUnit] = useState(initialFood?.servingUnit ?? 'g');
  const [gramsPerServing, setGramsPerServing] = useState(
    initialFood?.gramsPerServing ?? 100
  );
  const [calories, setCalories] = useState(initialFood?.calories ?? 180);
  const [protein, setProtein] = useState(initialFood?.protein ?? 15);
  const [carbs, setCarbs] = useState(initialFood?.carbs ?? 12);
  const [fat, setFat] = useState(initialFood?.fat ?? 8);
  const [fiber, setFiber] = useState<string>(
    initialFood?.micronutrients.fiber?.toString() ?? ''
  );
  const [sugar, setSugar] = useState<string>(
    initialFood?.micronutrients.sugar?.toString() ?? ''
  );
  const [showMoreMicros, setShowMoreMicros] = useState(false);
  const [sodium, setSodium] = useState<string>(
    initialFood?.micronutrients.sodium?.toString() ?? ''
  );
  const [potassium, setPotassium] = useState<string>(
    initialFood?.micronutrients.potassium?.toString() ?? ''
  );
  const [calcium, setCalcium] = useState<string>(
    initialFood?.micronutrients.calcium?.toString() ?? ''
  );
  const [iron, setIron] = useState<string>(
    initialFood?.micronutrients.iron?.toString() ?? ''
  );
  const [magnesium, setMagnesium] = useState<string>(
    initialFood?.micronutrients.magnesium?.toString() ?? ''
  );
  const [vitaminA, setVitaminA] = useState<string>(
    initialFood?.micronutrients.vitaminA?.toString() ?? ''
  );
  const [vitaminC, setVitaminC] = useState<string>(
    initialFood?.micronutrients.vitaminC?.toString() ?? ''
  );
  const [vitaminD, setVitaminD] = useState<string>(
    initialFood?.micronutrients.vitaminD?.toString() ?? ''
  );
  const [vitaminB12, setVitaminB12] = useState<string>(
    initialFood?.micronutrients.vitaminB12?.toString() ?? ''
  );

  const optNum = (s: string): number | undefined => {
    const trimmed = s.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const micros: Micronutrients = {};
    const pairs: [keyof Micronutrients, string][] = [
      ['fiber', fiber],
      ['sugar', sugar],
      ['sodium', sodium],
      ['potassium', potassium],
      ['calcium', calcium],
      ['iron', iron],
      ['magnesium', magnesium],
      ['vitaminA', vitaminA],
      ['vitaminC', vitaminC],
      ['vitaminD', vitaminD],
      ['vitaminB12', vitaminB12],
    ];
    for (const [k, raw] of pairs) {
      const val = optNum(raw);
      if (val !== undefined) micros[k] = val;
    }

    const payload = {
      name: name.trim(),
      category,
      servingSize: Math.max(0.1, servingSize),
      servingUnit: servingUnit.trim() || 'serving',
      gramsPerServing:
        servingUnit === 'g' || servingUnit === 'ml'
          ? Math.max(1, servingSize)
          : Math.max(1, gramsPerServing),
      calories: Math.max(0, Math.round(calories)),
      protein: Math.max(0, Number(protein.toFixed(1))),
      carbs: Math.max(0, Number(carbs.toFixed(1))),
      fat: Math.max(0, Number(fat.toFixed(1))),
      micronutrients: micros,
    };

    if (initialFood) {
      await updateCustomFood(initialFood.id, payload);
      onSelectEdit(null);
    } else {
      const created = await addCustomFood(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">
              Food Name *
            </label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Homemade Soya Sabji"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">
              Category
            </label>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Homemade Indian">Homemade Indian</option>
              <option value="Indian Staples">Indian Staples</option>
              <option value="Dal & Legumes">Dal &amp; Legumes</option>
              <option value="Snacks">Snacks</option>
              <option value="Beverages">Beverages</option>
              <option value="Custom Foods">Custom Foods</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">
              Serving Size
            </label>
            <Input
              type="number"
              step="0.5"
              min="0.1"
              value={servingSize}
              onChange={(e) => setServingSize(Number(e.target.value) || 1)}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">
              Serving Unit
            </label>
            <Select
              value={servingUnit}
              onChange={(e) => setServingUnit(e.target.value)}
            >
              <option value="g">grams (g)</option>
              <option value="ml">ml</option>
              <option value="piece">piece</option>
              <option value="bowl">bowl</option>
              <option value="cup">cup</option>
              <option value="scoop">scoop</option>
              <option value="serving">serving</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">
              Approx. Grams
            </label>
            <Input
              type="number"
              min="1"
              disabled={servingUnit === 'g' || servingUnit === 'ml'}
              value={
                servingUnit === 'g' || servingUnit === 'ml'
                  ? servingSize
                  : gramsPerServing
              }
              onChange={(e) => setGramsPerServing(Number(e.target.value) || 100)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">Calories</label>
            <Input
              type="number"
              min="0"
              required
              value={calories}
              onChange={(e) => setCalories(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">Protein (g)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={protein}
              onChange={(e) => setProtein(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">Carbs (g)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={carbs}
              onChange={(e) => setCarbs(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">Fat (g)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={fat}
              onChange={(e) => setFat(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">Fiber (g)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              placeholder="Optional"
              value={fiber}
              onChange={(e) => setFiber(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--muted-foreground)] mb-1">Sugar (g)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              placeholder="Optional"
              value={sugar}
              onChange={(e) => setSugar(e.target.value)}
            />
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowMoreMicros((s) => !s)}
            className="text-xs font-medium text-[var(--accent-brand)] hover:underline cursor-pointer"
          >
            {showMoreMicros
              ? 'Hide optional micronutrients'
              : '+ Add optional micronutrients (Sodium, Potassium, Calcium, Iron, Vitamins)'}
          </button>

          {showMoreMicros && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3 p-3 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)]">
              <Input
                type="number"
                step="0.1"
                placeholder="Sodium (mg)"
                value={sodium}
                onChange={(e) => setSodium(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Potassium (mg)"
                value={potassium}
                onChange={(e) => setPotassium(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Calcium (mg)"
                value={calcium}
                onChange={(e) => setCalcium(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Iron (mg)"
                value={iron}
                onChange={(e) => setIron(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Magnesium (mg)"
                value={magnesium}
                onChange={(e) => setMagnesium(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Vitamin A (mcg)"
                value={vitaminA}
                onChange={(e) => setVitaminA(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Vitamin C (mg)"
                value={vitaminC}
                onChange={(e) => setVitaminC(e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                placeholder="Vitamin D (mcg)"
                value={vitaminD}
                onChange={(e) => setVitaminD(e.target.value)}
              />
              <Input
                type="number"
                step="0.01"
                placeholder="Vitamin B12 (mcg)"
                value={vitaminB12}
                onChange={(e) => setVitaminB12(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          {initialFood && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onSelectEdit(null)}
            >
              Create New Instead
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            {initialFood ? 'Update Custom Food' : 'Save Custom Food'}
          </Button>
        </div>
      </form>

      {state.customFoods.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
          <div className="text-xs font-semibold text-[var(--foreground)]">
            Your Saved Custom Foods ({state.customFoods.length})
          </div>
          <div className="max-h-40 overflow-y-auto space-y-1.5">
            {state.customFoods.map((cf) => (
              <div
                key={cf.id}
                className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-medium text-[var(--foreground)]">{cf.name}</span>
                  <span className="text-[var(--muted-foreground)] ml-2">
                    {cf.servingSize} {cf.servingUnit} · {cf.calories} kcal · P{' '}
                    {cf.protein}g
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectEdit(cf)}
                    className="p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                    title="Edit custom food"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteCustomFood(cf.id)}
                    className="p-1 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                    title="Delete custom food"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CustomFoodModal({
  open,
  onClose,
  editingFood = null,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editingFood?: CustomFoodItem | null;
  onSaved?: (food: CustomFoodItem) => void;
}) {
  const [selectedForEdit, setSelectedForEdit] = useState<CustomFoodItem | null>(
    editingFood
  );
  const activeFood = selectedForEdit ?? editingFood;

  return (
    <Modal
      open={open}
      onClose={() => {
        setSelectedForEdit(null);
        onClose();
      }}
      title={activeFood ? 'Edit Custom Food' : 'Add Custom Food'}
      subtitle="Save homemade dishes or packaged foods for instant dropdown search"
    >
      <CustomFoodFormBody
        key={activeFood?.id || (open ? 'new' : 'closed')}
        initialFood={activeFood}
        onClose={onClose}
        onSaved={onSaved}
        onSelectEdit={setSelectedForEdit}
      />
    </Modal>
  );
}
