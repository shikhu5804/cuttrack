'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  searchIndianFoods,
  templateToFoodItem,
  type SearchFoodOption,
} from '@/lib/food-database';
import { scaleFoodItem } from '@/lib/nutrition';
import { Badge, Button, Select } from '@/components/ui/primitives';
import type { FoodItem, Micronutrients } from '@/types/cuttrack';

const MICRO_DISPLAY_KEYS: {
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

export function FoodSearchDropdown({
  onAddFoodItem,
  onOpenCustomFood,
  placeholder = 'Search Indian foods (e.g. "roti", "dal", "paneer", "boiled egg")...',
  addLabel = 'Add to Meal',
}: {
  onAddFoodItem: (item: FoodItem) => void;
  onOpenCustomFood: () => void;
  placeholder?: string;
  addLabel?: string;
}) {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Immutable base item (at template default quantity/unit) prevents cumulative rounding drift
  const [baseItem, setBaseItem] = useState<FoodItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [quantityInput, setQuantityInput] = useState('');
  const [showMicros, setShowMicros] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(
    () => searchIndianFoods(query, state.customFoods, 20),
    [query, state.customFoods]
  );

  const handleSelectOption = (opt: SearchFoodOption) => {
    const qMatch = query
      .trim()
      .toLowerCase()
      .match(/^(\d+(?:\.\d+)?)\s*(g|gm|grams|ml|pcs|pieces|piece|bowl|bowls|cup|cups|slice|slices|scoop|tbsp|tsp)?\s+/);
    const parsedQty = qMatch ? parseFloat(qMatch[1]) : undefined;
    const rawUnit = qMatch?.[2];
    const mappedUnit = rawUnit
      ? rawUnit.startsWith('g') && rawUnit !== 'glass'
        ? 'g'
        : rawUnit.replace(/s$/, '')
      : undefined;

    const unitSupported =
      mappedUnit &&
      opt.template.supportedUnits.some((u) => u.unit === mappedUnit)
        ? mappedUnit
        : undefined;

    const templateBase = templateToFoodItem(
      opt.template,
      undefined,
      undefined,
      opt.isCustom
    );
    const initialSelected =
      parsedQty && parsedQty > 0
        ? scaleFoodItem(templateBase, parsedQty, unitSupported)
        : templateBase;

    setBaseItem(templateBase);
    setSelectedItem(initialSelected);
    setQuantityInput(String(initialSelected.quantity));
    setOpenDropdown(false);
    setShowMicros(false);
  };

  const handleCancelCurrentSelection = () => {
    setSelectedItem(null);
    setBaseItem(null);
    setQuantityInput('');
    setShowMicros(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!openDropdown && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpenDropdown(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && openDropdown && results[activeIndex]) {
      e.preventDefault();
      handleSelectOption(results[activeIndex]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      if (openDropdown) {
        setOpenDropdown(false);
      } else if (selectedItem) {
        handleCancelCurrentSelection();
      }
    }
  };

  const applyQuantity = (nextQty: number, nextUnit?: string) => {
    const source = baseItem || selectedItem;
    if (!source || !selectedItem) return;
    const unitToUse = nextUnit ?? selectedItem.unit;
    const scaled = scaleFoodItem(source, nextQty, unitToUse);
    setSelectedItem(scaled);
    setQuantityInput(String(scaled.quantity));
  };

  const adjustQuantity = (delta: number) => {
    if (!selectedItem) return;
    const step = selectedItem.unit === 'g' || selectedItem.unit === 'ml' ? 25 : 0.5;
    const minQty = selectedItem.unit === 'g' || selectedItem.unit === 'ml' ? 5 : 0.5;
    const nextQty = Math.max(
      minQty,
      Number((selectedItem.quantity + delta * step).toFixed(2))
    );
    applyQuantity(nextQty);
  };

  const handleManualQuantityChange = (raw: string) => {
    setQuantityInput(raw);
    const val = parseFloat(raw);
    if (!Number.isFinite(val) || val <= 0 || !selectedItem) return;
    const source = baseItem || selectedItem;
    setSelectedItem(scaleFoodItem(source, val, selectedItem.unit));
  };

  const handleManualQuantityBlur = () => {
    if (!selectedItem) return;
    const val = parseFloat(quantityInput);
    if (!Number.isFinite(val) || val <= 0) {
      setQuantityInput(String(selectedItem.quantity));
    } else {
      applyQuantity(val);
    }
  };

  return (
    <div className="space-y-3">
      {/* Pinned Search Input */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setOpenDropdown(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setOpenDropdown(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] pl-10 pr-28 py-2.5 text-sm text-[var(--foreground)] placeholder:text-neutral-400 focus:outline-none focus:border-[var(--accent-brand)] focus:ring-2 focus:ring-[var(--accent-tint)] transition"
          />
          <div className="absolute right-2 flex items-center gap-1">
            {(query || openDropdown) && (
              <button
                type="button"
                onClick={() => {
                  if (query) {
                    setQuery('');
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  } else {
                    setOpenDropdown(false);
                  }
                }}
                className="p-1 rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
                aria-label="Clear or close search"
                title={query ? 'Clear search' : 'Close search results'}
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCustomFood}
              className="text-[11px] font-medium text-[var(--accent-brand)] hover:bg-[var(--accent-cta-hover)]/12 px-2 py-1 rounded-lg cursor-pointer"
            >
              + Custom
            </button>
          </div>
        </div>

        {/* In-flow Scrollable Results Container (avoids modal clipping, keeps search bar visible) */}
        {openDropdown && (
          <div
            role="listbox"
            aria-label="Food search results"
            className="mt-2 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] shadow-xl max-h-72 sm:max-h-80 overflow-y-auto divide-y divide-[#242424]"
          >
            {results.length === 0 ? (
              <div className="p-4 text-center space-y-2">
                <div className="text-xs text-[var(--muted-foreground)]">
                  No matching foods found for &ldquo;{query}&rdquo;.
                </div>
                <Button size="sm" variant="secondary" onClick={onOpenCustomFood}>
                  <Plus className="h-3.5 w-3.5" />
                  Add &ldquo;{query || 'Custom Food'}&rdquo; as Custom Food
                </Button>
              </div>
            ) : (
              results.map((opt, idx) => (
                <div
                  key={opt.template.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelectOption(opt)}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                    idx === activeIndex ? 'bg-[var(--accent-tint)]' : 'hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[var(--foreground)] truncate">
                        {opt.template.name}
                      </span>
                      {opt.isCustom ? (
                        <Badge variant="green">Custom</Badge>
                      ) : opt.template.isEstimated ? (
                        <Badge variant="muted">Est.</Badge>
                      ) : null}
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{opt.previewLabel}</span>
                      <span>·</span>
                      <span className="text-[var(--accent-brand)] font-semibold">
                        {opt.previewCalories} kcal
                      </span>
                      <span>·</span>
                      <span>P {opt.previewProtein}g</span>
                      <span>C {opt.previewCarbs}g</span>
                      <span>F {opt.previewFat}g</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectOption(opt);
                    }}
                    className="shrink-0 inline-flex items-center gap-1 rounded-sm bg-[var(--accent-cta)] hover:bg-[var(--accent-cta-hover)] text-[var(--accent-cta-fg)] font-bold text-[11px] uppercase tracking-wider px-2.5 py-1.5 transition cursor-pointer"
                  >
                    <Plus className="h-3 w-3 stroke-[2.5]" />
                    Add
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected Food Quantity & Live Nutrition Card */}
      {selectedItem && (
        <div className="rounded-sm bg-[var(--surface)] border border-[var(--border-subtle)] p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-[var(--foreground)]">
                  {selectedItem.name}
                </span>
                <Badge variant={selectedItem.isEstimated ? 'warning' : 'green'}>
                  {selectedItem.isEstimated ? 'Recipe Estimate' : selectedItem.dataSource}
                </Badge>
              </div>
              {selectedItem.gramsEquivalent !== undefined && (
                <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                  Approx. weight: {selectedItem.gramsEquivalent}g
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleCancelCurrentSelection}
              aria-label="Cancel current food selection"
              title="Cancel this food selection"
              className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer px-1.5 py-0.5 rounded-sm hover:bg-[var(--surface-hover)] transition"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
          </div>

          {/* Quantity Stepper & Unit Selector */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--muted-foreground)] mr-1">Quantity:</span>
              <button
                type="button"
                onClick={() => adjustQuantity(-1)}
                className="h-8 w-8 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={quantityInput}
                onChange={(e) => handleManualQuantityChange(e.target.value)}
                onBlur={handleManualQuantityBlur}
                aria-label="Food quantity"
                className="w-20 h-8 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-sm font-semibold text-[var(--foreground)] focus:outline-none focus:border-[var(--accent-brand)]"
              />
              <button
                type="button"
                onClick={() => adjustQuantity(1)}
                className="h-8 w-8 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedItem.supportedUnits && selectedItem.supportedUnits.length > 0 && (
              <div className="w-32">
                <Select
                  value={selectedItem.unit}
                  onChange={(e) => {
                    const nextUnit = e.target.value;
                    const defaultQty =
                      nextUnit === 'g' || nextUnit === 'ml' ? 100 : 1;
                    applyQuantity(defaultQty, nextUnit);
                  }}
                  className="py-1.5 text-xs"
                >
                  {selectedItem.supportedUnits.map((u) => (
                    <option key={u.unit} value={u.unit}>
                      {u.unit}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          {/* Instant Calculated Macros */}
          <div className="grid grid-cols-5 gap-2 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-3 text-center">
            <div>
              <div className="text-[11px] text-[var(--muted-foreground)]">Calories</div>
              <div className="text-sm font-bold text-[var(--accent-brand)]">
                {selectedItem.calories}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--muted-foreground)]">Protein</div>
              <div className="text-sm font-semibold text-[var(--foreground)]">
                {selectedItem.protein}g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--muted-foreground)]">Carbs</div>
              <div className="text-sm font-semibold text-[var(--foreground)]">
                {selectedItem.carbs}g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--muted-foreground)]">Fat</div>
              <div className="text-sm font-semibold text-[var(--foreground)]">
                {selectedItem.fat}g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--muted-foreground)]">Fiber</div>
              <div className="text-sm font-semibold text-[var(--foreground)]">
                {selectedItem.micronutrients.fiber !== undefined
                  ? `${selectedItem.micronutrients.fiber}g`
                  : 'N/A'}
              </div>
            </div>
          </div>

          {/* Expandable Micronutrients */}
          <div>
            <button
              type="button"
              onClick={() => setShowMicros((s) => !s)}
              className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] inline-flex items-center gap-1 cursor-pointer"
            >
              {showMicros ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              {showMicros ? 'Hide detailed nutrients' : 'View detailed micronutrients'}
            </button>

            {showMicros && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 pt-2 border-t border-[var(--border-subtle)]">
                {MICRO_DISPLAY_KEYS.map((mk) => {
                  const val = selectedItem.micronutrients[mk.key];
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
            )}
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onAddFoodItem(selectedItem);
                handleCancelCurrentSelection();
                setQuery('');
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              {addLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
