'use client';

import React, { useMemo, useState } from 'react';
import { Check, Clock, Plus, Trash2, Utensils } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { INDIAN_FOOD_DB, customFoodToTemplate, templateToFoodItem } from '@/lib/food-database';
import { scaleFoodItem, sumMicronutrients } from '@/lib/nutrition';
import { Badge, Button, Card, Select } from '@/components/ui/primitives';
import { FoodSearchDropdown } from '@/components/food/FoodSearchDropdown';
import { CustomFoodModal } from '@/components/food/CustomFoodModal';
import { MEAL_CATEGORY_LABELS } from '@/components/food/MealLoggerModal';
import type { FoodItem, MealCategory } from '@/types/cuttrack';

const MEAL_CATS: MealCategory[] = [
  'breakfast',
  'lunch',
  'evening_snacks',
  'dinner',
  'pre_workout',
  'post_workout',
];

export function SimpleMealCard({
  date,
  defaultCategory = 'lunch',
  title = 'Add Food',
  onLogged,
}: {
  date: string;
  defaultCategory?: MealCategory;
  title?: string;
  onLogged?: () => void;
}) {
  const { state, addMeal, saveFoodOrRecipe } = useApp();
  const [overrideMeal, setOverrideMeal] = useState<{
    base: MealCategory;
    value: MealCategory;
  } | null>(null);
  const mealType =
    overrideMeal && overrideMeal.base === defaultCategory
      ? overrideMeal.value
      : defaultCategory;
  const setMealType = (next: MealCategory) =>
    setOverrideMeal({ base: defaultCategory, value: next });
  const [draftItems, setDraftItems] = useState<FoodItem[]>([]);
  const [saveAsFavourite, setSaveAsFavourite] = useState(false);
  const [customFoodOpen, setCustomFoodOpen] = useState(false);

  const recentFoods = useMemo(() => {
    const ids = state.recentFoodIds || [];
    return ids
      .map((id) => {
        const cf = state.customFoods.find((c) => c.id === id);
        if (cf) return { tpl: customFoodToTemplate(cf), isCustom: true };
        const std = INDIAN_FOOD_DB.find((f) => f.id === id);
        if (std) return { tpl: std, isCustom: false };
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .slice(0, 6);
  }, [state.recentFoodIds, state.customFoods]);

  const totals = {
    calories: draftItems.reduce((s, i) => s + i.calories, 0),
    protein: Number(draftItems.reduce((s, i) => s + i.protein, 0).toFixed(1)),
    carbs: Number(draftItems.reduce((s, i) => s + i.carbs, 0).toFixed(1)),
    fat: Number(draftItems.reduce((s, i) => s + i.fat, 0).toFixed(1)),
    micros: sumMicronutrients(draftItems),
  };

  const handleSaveMeal = async () => {
    if (draftItems.length === 0) return;
    const mealTitle = draftItems
      .slice(0, 2)
      .map((i) => i.name.split('(')[0].trim())
      .join(' + ');

    await addMeal({
      date,
      mealType,
      title: mealTitle,
      items: draftItems,
    });

    if (saveAsFavourite) {
      await saveFoodOrRecipe({
        kind: 'saved_meal',
        name: mealTitle,
        mealType,
        items: draftItems,
        totalCalories: totals.calories,
        totalProtein: totals.protein,
        totalCarbs: totals.carbs,
        totalFat: totals.fat,
      });
    }

    setDraftItems([]);
    setSaveAsFavourite(false);
    onLogged?.();
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Utensils className="h-4 w-4 text-[var(--accent-brand)]" />
          <h2 className="text-base font-semibold text-[var(--foreground)]">{title}</h2>
        </div>
        <div className="w-44">
          <Select
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealCategory)}
            className="py-1.5 text-xs"
            aria-label="Meal category"
          >
            {MEAL_CATS.map((cat) => (
              <option key={cat} value={cat}>
                {MEAL_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Instant Indian Food Search Dropdown */}
      <FoodSearchDropdown
        onAddFoodItem={(item) => setDraftItems((prev) => [...prev, item])}
        onOpenCustomFood={() => setCustomFoodOpen(true)}
      />

      {/* Recently Added Foods Quick Chips */}
      {recentFoods.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--muted-foreground)] flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Recently Added
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentFoods.map(({ tpl, isCustom }) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  setDraftItems((prev) => [
                    ...prev,
                    templateToFoodItem(tpl, undefined, undefined, isCustom),
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--foreground)] hover:border-[var(--accent-brand)] hover:bg-[var(--accent-cta-hover)]/12 transition cursor-pointer"
              >
                <Plus className="h-3 w-3 text-[var(--accent-brand)]" />
                {tpl.name} ({tpl.calories} kcal)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Multi-item Meal Tray */}
      {draftItems.length > 0 && (
        <div className="rounded-2xl bg-[var(--accent-tint)] border border-[var(--accent-border)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-[var(--accent-brand)]">
                {MEAL_CATEGORY_LABELS[mealType]} · {draftItems.length} item(s)
              </div>
              <div className="text-sm font-bold text-[var(--foreground)]">
                {totals.calories} kcal · P {totals.protein}g · C {totals.carbs}g · F{' '}
                {totals.fat}g
                {totals.micros.fiber !== undefined
                  ? ` · Fiber ${totals.micros.fiber}g`
                  : ''}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setDraftItems([])}
              >
                Clear
              </Button>
              <Button size="sm" onClick={() => void handleSaveMeal()}>
                <Check className="h-3.5 w-3.5" />
                Save to {MEAL_CATEGORY_LABELS[mealType]}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--accent-border)]">
            {draftItems.map((it) => (
              <div
                key={it.id}
                className="rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-[var(--foreground)] truncate">
                    {it.name}
                  </span>
                  {it.isEstimated && <Badge variant="muted">Est.</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    value={it.quantity}
                    onChange={(e) => {
                      const q = parseFloat(e.target.value);
                      if (!q || q <= 0) return;
                      setDraftItems((prev) =>
                        prev.map((x) => (x.id === it.id ? scaleFoodItem(x, q) : x))
                      );
                    }}
                    className="w-14 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-right text-[var(--foreground)]"
                  />
                  <span className="text-[var(--muted-foreground)] w-10">{it.unit}</span>
                  <span className="font-semibold text-[var(--accent-brand)] w-16 text-right">
                    {it.calories} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftItems((prev) => prev.filter((x) => x.id !== it.id))
                    }
                    className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--accent-brand)] cursor-pointer">
            <input
              type="checkbox"
              checked={saveAsFavourite}
              onChange={(e) => setSaveAsFavourite(e.target.checked)}
              className="accent-[var(--accent-brand)]"
            />
            Save as Favourite Meal
          </label>
        </div>
      )}

      <CustomFoodModal
        open={customFoodOpen}
        onClose={() => setCustomFoodOpen(false)}
        onSaved={(cf) => {
          const item = templateToFoodItem(customFoodToTemplate(cf), undefined, undefined, true);
          setDraftItems((prev) => [...prev, item]);
        }}
      />
    </Card>
  );
}
