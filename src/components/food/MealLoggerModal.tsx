'use client';

import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { scaleFoodItem } from '@/lib/nutrition';
import { customFoodToTemplate, templateToFoodItem } from '@/lib/food-database';
import { Badge, Button, Modal, Select } from '@/components/ui/primitives';
import { FoodSearchDropdown } from '@/components/food/FoodSearchDropdown';
import { CustomFoodModal } from '@/components/food/CustomFoodModal';
import type { FoodItem, MealCategory } from '@/types/cuttrack';

export const MEAL_CATEGORY_LABELS: Record<MealCategory, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  evening_snacks: 'Snacks',
  dinner: 'Dinner',
  pre_workout: 'Pre-workout',
  post_workout: 'Post-workout',
  other: 'Other',
};

interface MealLoggerModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate: string;
  defaultMealType?: MealCategory;
}

export function MealLoggerModal({
  open,
  onClose,
  defaultDate,
  defaultMealType = 'lunch',
}: MealLoggerModalProps) {
  const { addMeal, saveFoodOrRecipe } = useApp();
  const [mealType, setMealType] = useState<MealCategory>(defaultMealType);
  const [draftItems, setDraftItems] = useState<FoodItem[]>([]);
  const [saveToFavorites, setSaveToFavorites] = useState(false);
  const [customFoodOpen, setCustomFoodOpen] = useState(false);

  const totals = {
    calories: draftItems.reduce((s, i) => s + i.calories, 0),
    protein: Number(draftItems.reduce((s, i) => s + i.protein, 0).toFixed(1)),
    carbs: Number(draftItems.reduce((s, i) => s + i.carbs, 0).toFixed(1)),
    fat: Number(draftItems.reduce((s, i) => s + i.fat, 0).toFixed(1)),
  };

  const handleConfirm = async () => {
    if (!draftItems.length) return;
    const title = draftItems
      .slice(0, 2)
      .map((i) => i.name.split('(')[0].trim())
      .join(' + ');

    await addMeal({
      date: defaultDate,
      mealType,
      title,
      items: draftItems,
    });

    if (saveToFavorites) {
      await saveFoodOrRecipe({
        kind: 'saved_meal',
        name: title,
        mealType,
        items: draftItems,
        totalCalories: totals.calories,
        totalProtein: totals.protein,
        totalCarbs: totals.carbs,
        totalFat: totals.fat,
      });
    }

    setDraftItems([]);
    setSaveToFavorites(false);
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Add Food to Meal"
        subtitle={`Logging for ${defaultDate} using local Indian & staple food database`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="w-52">
              <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                Meal Section
              </label>
              <Select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealCategory)}
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="evening_snacks">Snacks</option>
                <option value="dinner">Dinner</option>
                <option value="pre_workout">Pre-workout</option>
                <option value="post_workout">Post-workout</option>
              </Select>
            </div>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setCustomFoodOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Custom Food
            </Button>
          </div>

          <FoodSearchDropdown
            onAddFoodItem={(item) => setDraftItems((prev) => [...prev, item])}
            onOpenCustomFood={() => setCustomFoodOpen(true)}
          />

          {draftItems.length > 0 && (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--foreground)]">
                <span>Selected Items ({draftItems.length})</span>
                <span className="text-[var(--accent-brand)]">
                  {totals.calories} kcal · P {totals.protein}g · C {totals.carbs}g ·
                  F {totals.fat}g
                </span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {draftItems.map((it) => (
                  <div
                    key={it.id}
                    className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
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
                            prev.map((x) =>
                              x.id === it.id ? scaleFoodItem(x, q) : x
                            )
                          );
                        }}
                        className="w-14 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-right"
                      />
                      <span className="text-[var(--muted-foreground)] w-10">{it.unit}</span>
                      <span className="font-semibold text-[var(--accent-brand)] w-14 text-right">
                        {it.calories} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftItems((prev) =>
                            prev.filter((x) => x.id !== it.id)
                          )
                        }
                        className="text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--muted-foreground)] cursor-pointer">
              <input
                type="checkbox"
                checked={saveToFavorites}
                onChange={(e) => setSaveToFavorites(e.target.checked)}
                className="accent-[var(--accent-brand)]"
              />
              Save as Favourite Meal
            </label>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={() => void handleConfirm()}
                disabled={draftItems.length === 0}
              >
                <Check className="h-4 w-4" />
                Save Meal
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <CustomFoodModal
        open={customFoodOpen}
        onClose={() => setCustomFoodOpen(false)}
        onSaved={(cf) => {
          const item = templateToFoodItem(
            customFoodToTemplate(cf),
            undefined,
            undefined,
            true
          );
          setDraftItems((prev) => [...prev, item]);
        }}
      />
    </>
  );
}
