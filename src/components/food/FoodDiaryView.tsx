'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Copy,
  Pill,
  Plus,
  Repeat,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { computeDailySummary } from '@/lib/analytics';
import {
  customFoodToTemplate,
  INDIAN_FOOD_DB,
  templateToFoodItem,
} from '@/lib/food-database';
import { scaleFoodItem } from '@/lib/nutrition';
import { addDaysISO, formatDateDisplay, generateId } from '@/lib/utils';
import { Badge, Button, Modal } from '@/components/ui/primitives';
import { FoodSearchDropdown } from '@/components/food/FoodSearchDropdown';
import { CustomFoodModal } from '@/components/food/CustomFoodModal';
import { MEAL_CATEGORY_LABELS } from '@/components/food/MealLoggerModal';
import type { FoodItem, MealCategory, Micronutrients } from '@/types/cuttrack';

const MEAL_SECTIONS: MealCategory[] = [
  'breakfast',
  'lunch',
  'evening_snacks',
  'dinner',
  'pre_workout',
  'post_workout',
];

const MICRO_DETAIL_KEYS: {
  key: keyof Micronutrients;
  label: string;
  unit: string;
}[] = [
  { key: 'saturatedFat', label: 'Saturated Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
  { key: 'iron', label: 'Iron', unit: 'mg' },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg' },
  { key: 'vitaminA', label: 'Vitamin A', unit: 'mcg' },
  { key: 'vitaminC', label: 'Vitamin C', unit: 'mg' },
  { key: 'vitaminD', label: 'Vitamin D', unit: 'mcg' },
  { key: 'vitaminB12', label: 'Vitamin B12', unit: 'mcg' },
];

export function FoodDiaryView() {
  const {
    state,
    selectedDate,
    addMeal,
    updateMeal,
    deleteMeal,
    saveFoodOrRecipe,
    deleteSavedFood,
    repeatYesterdayMeal,
    copyMealToDate,
    pushToast,
  } = useApp();

  const targets = state.targets!;
  const summary = useMemo(
    () => computeDailySummary(state, selectedDate),
    [state, selectedDate]
  );

  const [activeCategory, setActiveCategory] = useState<MealCategory>('lunch');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [customFoodOpen, setCustomFoodOpen] = useState(false);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copyTargetCat, setCopyTargetCat] = useState<MealCategory>('lunch');

  const dayMeals = useMemo(
    () => state.meals.filter((m) => m.date === selectedDate),
    [state.meals, selectedDate]
  );

  const yesterday = addDaysISO(selectedDate, -1);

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
      .slice(0, 8);
  }, [state.recentFoodIds, state.customFoods]);

  const previousUniqueMeals = useMemo(() => {
    return state.meals.filter((m) => m.date !== selectedDate).slice(0, 12);
  }, [state.meals, selectedDate]);

  const handleAddFoodToSection = async (
    item: FoodItem,
    category = activeCategory
  ) => {
    const existingMeal = dayMeals.find((m) => m.mealType === category);
    if (existingMeal) {
      await updateMeal(existingMeal.id, {
        items: [...existingMeal.items, item],
      });
    } else {
      await addMeal({
        date: selectedDate,
        mealType: category,
        title: MEAL_CATEGORY_LABELS[category],
        items: [item],
      });
    }
  };

  const handleDeleteFoodItem = async (mealId: string, itemId: string) => {
    const meal = dayMeals.find((m) => m.id === mealId);
    if (!meal) return;
    const remaining = meal.items.filter((i) => i.id !== itemId);
    if (remaining.length === 0) {
      await deleteMeal(mealId);
    } else {
      await updateMeal(mealId, { items: remaining });
    }
  };

  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
            FOOD DIARY · {formatDateDisplay(selectedDate).toUpperCase()}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase leading-[0.95] tracking-tight text-[var(--foreground)]">
            EAT SMART.
            <br />
            STAY <span className="text-[var(--accent-brand)]">CONSISTENT.</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCustomFoodOpen(true)}
          >
            <Plus className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
            Add Custom Food
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setCopyTargetCat(activeCategory);
              setCopyModalOpen(true);
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Meal
          </Button>
          <Link href="/food/micronutrients">
            <Button variant="secondary" size="sm">
              <Pill className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
              Micronutrients
            </Button>
          </Link>
        </div>
      </section>

      {/* Prominent Instant Food Search Section */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            ADD TO{' '}
            <span className="text-[var(--accent-brand)]">
              {MEAL_CATEGORY_LABELS[activeCategory].toUpperCase()}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MEAL_SECTIONS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'bg-[var(--surface-hover)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {MEAL_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <FoodSearchDropdown
          onAddFoodItem={(item) => void handleAddFoodToSection(item, activeCategory)}
          onOpenCustomFood={() => setCustomFoodOpen(true)}
          addLabel={`Add to ${MEAL_CATEGORY_LABELS[activeCategory]}`}
        />

        {recentFoods.length > 0 && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
              Recently Added
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentFoods.map(({ tpl, isCustom }) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    void handleAddFoodToSection(
                      templateToFoodItem(tpl, undefined, undefined, isCustom),
                      activeCategory
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--foreground)] hover:border-[var(--accent-brand)] transition cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-[var(--accent-brand)]" />
                  {tpl.name} · {tpl.calories} kcal
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Saved Favourite Meals */}
      {state.savedFoods.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
            <Bookmark className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
            Favourite Meals
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.savedFoods.map((sf) => (
              <div
                key={sf.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                    {sf.name}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                    {sf.totalCalories} kcal · P {sf.totalProtein}g · C{' '}
                    {sf.totalCarbs}g · F {sf.totalFat}g
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void addMeal({
                        date: selectedDate,
                        mealType: sf.mealType || activeCategory,
                        title: sf.name,
                        items: sf.items.map((it) => ({
                          ...it,
                          id: generateId('fav'),
                        })),
                      })
                    }
                  >
                    Add
                  </Button>
                  <button
                    onClick={() => void deleteSavedFood(sf.id)}
                    className="p-1 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Open Editorial Meal Sections */}
      <section className="divide-y divide-[#282828] border-t border-[var(--border-subtle)]">
        {MEAL_SECTIONS.map((cat) => {
          const mealsInCat = dayMeals.filter((m) => m.mealType === cat);
          const allItems = mealsInCat.flatMap((m) =>
            m.items.map((it) => ({ mealId: m.id, item: it }))
          );
          const catCalories = mealsInCat.reduce((s, m) => s + m.totalCalories, 0);
          const catProtein = Number(
            mealsInCat.reduce((s, m) => s + m.totalProtein, 0).toFixed(1)
          );
          const hasYesterdayMeal = state.meals.some(
            (m) => m.date === yesterday && m.mealType === cat
          );

          return (
            <div key={cat} className="py-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--foreground)]">
                    {MEAL_CATEGORY_LABELS[cat]}
                  </h2>
                  {catCalories > 0 && (
                    <span className="text-xs font-semibold text-[var(--accent-brand)]">
                      {catCalories} kcal · {catProtein}g protein
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasYesterdayMeal && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const ok = await repeatYesterdayMeal(selectedDate, cat);
                        if (ok) {
                          pushToast({
                            title: 'Repeated Meal',
                            description: `Copied yesterday's ${MEAL_CATEGORY_LABELS[cat]}.`,
                            type: 'info',
                          });
                        }
                      }}
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      Repeat Yesterday
                    </Button>
                  )}
                  {allItems.length > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void saveFoodOrRecipe({
                          kind: 'saved_meal',
                          name: `${MEAL_CATEGORY_LABELS[cat]} (${allItems
                            .slice(0, 2)
                            .map((x) => x.item.name.split('(')[0].trim())
                            .join(' + ')})`,
                          mealType: cat,
                          items: allItems.map((x) => x.item),
                          totalCalories: catCalories,
                          totalProtein: catProtein,
                          totalCarbs: Number(
                            mealsInCat
                              .reduce((s, m) => s + m.totalCarbs, 0)
                              .toFixed(1)
                          ),
                          totalFat: Number(
                            mealsInCat
                              .reduce((s, m) => s + m.totalFat, 0)
                              .toFixed(1)
                          ),
                        })
                      }
                    >
                      <Star className="h-3.5 w-3.5" />
                      Favourite
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setActiveCategory(cat);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Food
                  </Button>
                </div>
              </div>

              {allItems.length === 0 ? (
                <p className="text-xs text-[#6E6E6E]">No food logged yet.</p>
              ) : (
                <div className="divide-y divide-[#F3F4F6]">
                  {allItems.map(({ mealId, item }) => {
                    const isExpanded = expandedItemId === item.id;
                    return (
                      <div key={item.id} className="py-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-[var(--foreground)]">
                                {item.name}
                              </span>
                              {item.isEstimated && (
                                <Badge variant="muted">Est.</Badge>
                              )}
                            </div>
                            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                              P {item.protein}g · C {item.carbs}g · F {item.fat}g
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <input
                              type="number"
                              step="0.5"
                              min="0.1"
                              value={item.quantity}
                              onChange={(e) => {
                                const q = parseFloat(e.target.value);
                                if (!q || q <= 0) return;
                                const targetMeal = mealsInCat.find(
                                  (m) => m.id === mealId
                                );
                                if (!targetMeal) return;
                                const nextItems = targetMeal.items.map((x) =>
                                  x.id === item.id ? scaleFoodItem(x, q) : x
                                );
                                void updateMeal(mealId, { items: nextItems });
                              }}
                              className="w-14 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] px-2 py-1 text-right text-xs font-medium text-[var(--foreground)]"
                            />
                            <span className="text-xs text-[var(--muted-foreground)] w-11">
                              {item.unit}
                            </span>
                            <span className="text-xs font-bold text-[var(--foreground)] w-16 text-right">
                              {item.calories} kcal
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedItemId(isExpanded ? null : item.id)
                              }
                              className="p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                              title="Expand micronutrients"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteFoodItem(mealId, item.id)
                              }
                              className="p-1 text-[var(--muted-foreground)] hover:text-rose-600 cursor-pointer"
                              title="Delete item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-4 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
                              <span>Source: {item.dataSource}</span>
                              {item.gramsEquivalent !== undefined && (
                                <span>Weight: {item.gramsEquivalent}g</span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {MICRO_DETAIL_KEYS.map((mk) => {
                                const val = item.micronutrients[mk.key];
                                return (
                                  <div
                                    key={mk.key}
                                    className="text-[11px] bg-[var(--surface)] rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5"
                                  >
                                    <div className="text-[var(--muted-foreground)]">{mk.label}</div>
                                    <div className="font-medium text-[var(--foreground)]">
                                      {val !== undefined
                                        ? `${val} ${mk.unit}`
                                        : 'Data unavailable'}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Daily Nutrition Totals Footer */}
      <section className="pt-8 border-t border-[#111111]">
        <div className="flex flex-wrap items-baseline justify-between gap-4 mb-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
              DAILY TOTALS · {selectedDate}
            </div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--foreground)] mt-1">
              {summary.caloriesConsumed.toLocaleString()}{' '}
              <span className="text-[var(--muted-foreground)] font-semibold text-xl">
                / {targets.dailyCalorieTarget.toLocaleString()} KCAL
              </span>
            </div>
          </div>
          <Link href="/food/micronutrients">
            <Button variant="secondary" size="sm">
              Full Micronutrient Report →
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Protein</div>
            <div className="font-display text-2xl font-bold text-[var(--accent-brand)]">
              {summary.proteinConsumed}g{' '}
              <span className="text-xs font-normal text-[var(--muted-foreground)]">
                / {targets.proteinGrams}g
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Carbs</div>
            <div className="font-display text-2xl font-bold text-[var(--foreground)]">
              {summary.carbsConsumed}g{' '}
              <span className="text-xs font-normal text-[var(--muted-foreground)]">
                / {targets.carbsGrams}g
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Fat</div>
            <div className="font-display text-2xl font-bold text-[var(--foreground)]">
              {summary.fatConsumed}g{' '}
              <span className="text-xs font-normal text-[var(--muted-foreground)]">
                / {targets.fatGrams}g
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Fiber</div>
            <div className="font-display text-2xl font-bold text-[var(--foreground)]">
              {summary.micronutrients.fiber !== undefined
                ? `${summary.micronutrients.fiber}g`
                : 'Data unavailable'}
            </div>
          </div>
        </div>
      </section>

      <CustomFoodModal
        open={customFoodOpen}
        onClose={() => setCustomFoodOpen(false)}
      />

      <Modal
        open={copyModalOpen}
        onClose={() => setCopyModalOpen(false)}
        title="Copy a Previous Meal"
        subtitle={`Copy into ${MEAL_CATEGORY_LABELS[copyTargetCat]} for ${selectedDate}`}
      >
        <div className="space-y-3">
          {previousUniqueMeals.length === 0 ? (
            <div className="text-xs text-[var(--muted-foreground)] py-4 text-center">
              No previous meals available to copy yet.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-[#282828]">
              {previousUniqueMeals.map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                      {m.title} ({MEAL_CATEGORY_LABELS[m.mealType]})
                    </div>
                    <div className="text-[11px] text-[var(--muted-foreground)]">
                      {m.date} · {m.totalCalories} kcal · P {m.totalProtein}g
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await copyMealToDate(m.id, selectedDate, copyTargetCat);
                      setCopyModalOpen(false);
                    }}
                  >
                    Copy
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
