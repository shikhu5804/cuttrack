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
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [showMicros, setShowMicros] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(
    () => searchIndianFoods(query, state.customFoods, 14),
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

    const item = templateToFoodItem(
      opt.template,
      parsedQty && parsedQty > 0 ? parsedQty : undefined,
      unitSupported,
      opt.isCustom
    );
    setSelectedItem(item);
    setOpenDropdown(false);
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
      setOpenDropdown(false);
    }
  };

  const adjustQuantity = (delta: number) => {
    if (!selectedItem) return;
    const step = selectedItem.unit === 'g' || selectedItem.unit === 'ml' ? 25 : 0.5;
    const nextQty = Math.max(
      selectedItem.unit === 'g' || selectedItem.unit === 'ml' ? 5 : 0.5,
      Number((selectedItem.quantity + delta * step).toFixed(2))
    );
    setSelectedItem(scaleFoodItem(selectedItem, nextQty));
  };

  return (
    <div className="space-y-3">
      {/* Search Input + Dropdown */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-[#949494] absolute left-3.5 pointer-events-none" />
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
            className="w-full rounded-xl bg-[#181818] border border-[#282828] pl-10 pr-24 py-2.5 text-sm text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:border-[#93FC04] focus:ring-2 focus:ring-[#93FC04]/15 transition"
          />
          <div className="absolute right-2 flex items-center gap-1">
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-lg text-[#949494] hover:bg-[#1F1F1F] hover:text-[#F5F5F5] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCustomFood}
              className="text-[11px] font-medium text-[#93FC04] hover:bg-[#93FC04]/12 px-2 py-1 rounded-lg cursor-pointer"
            >
              + Custom
            </button>
          </div>
        </div>

        {/* Instant Dropdown Results */}
        {openDropdown && (
          <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-2xl bg-[#181818] border border-[#282828] shadow-xl max-h-72 overflow-y-auto divide-y divide-[#F3F4F6]">
            {results.length === 0 ? (
              <div className="p-4 text-center space-y-2">
                <div className="text-xs text-[#949494]">
                  No matching foods found for &ldquo;{query}&rdquo;.
                </div>
                <Button size="sm" variant="secondary" onClick={onOpenCustomFood}>
                  <Plus className="h-3.5 w-3.5" />
                  Add &ldquo;{query || 'Custom Food'}&rdquo; as Custom Food
                </Button>
              </div>
            ) : (
              results.map((opt, idx) => (
                <button
                  key={opt.template.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelectOption(opt)}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                    idx === activeIndex ? 'bg-[#93FC04]/12' : 'hover:bg-[#161616]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#F5F5F5] truncate">
                        {opt.template.name}
                      </span>
                      {opt.isCustom ? (
                        <Badge variant="green">Custom</Badge>
                      ) : opt.template.isEstimated ? (
                        <Badge variant="muted">Est.</Badge>
                      ) : null}
                    </div>
                    <div className="text-xs text-[#949494] mt-0.5">
                      {opt.previewLabel} · {opt.template.category}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-[#93FC04]">
                      {opt.previewCalories} kcal
                    </div>
                    <div className="text-[11px] text-[#949494]">
                      P {opt.previewProtein}g
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected Food Quantity & Live Nutrition Card */}
      {selectedItem && (
        <div className="rounded-sm bg-[#141414] border border-[#282828] p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-[#F5F5F5]">
                  {selectedItem.name}
                </span>
                <Badge variant={selectedItem.isEstimated ? 'warning' : 'green'}>
                  {selectedItem.isEstimated ? 'Recipe Estimate' : selectedItem.dataSource}
                </Badge>
              </div>
              {selectedItem.gramsEquivalent !== undefined && (
                <div className="text-[11px] text-[#949494] mt-0.5">
                  Approx. weight: {selectedItem.gramsEquivalent}g
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="text-xs text-[#949494] hover:text-[#F5F5F5] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {/* Quantity Stepper & Unit Selector */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#949494] mr-1">Quantity:</span>
              <button
                type="button"
                onClick={() => adjustQuantity(-1)}
                className="h-8 w-8 rounded-lg bg-[#181818] border border-[#282828] flex items-center justify-center text-[#F5F5F5] hover:bg-[#1F1F1F] cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={selectedItem.quantity}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!val || val <= 0) return;
                  setSelectedItem(scaleFoodItem(selectedItem, val));
                }}
                className="w-16 h-8 rounded-lg bg-[#181818] border border-[#282828] text-center text-sm font-semibold text-[#F5F5F5]"
              />
              <button
                type="button"
                onClick={() => adjustQuantity(1)}
                className="h-8 w-8 rounded-lg bg-[#181818] border border-[#282828] flex items-center justify-center text-[#F5F5F5] hover:bg-[#1F1F1F] cursor-pointer"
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
                    setSelectedItem(
                      scaleFoodItem(selectedItem, defaultQty, nextUnit)
                    );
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
          <div className="grid grid-cols-5 gap-2 rounded-xl bg-[#181818] border border-[#282828] p-3 text-center">
            <div>
              <div className="text-[11px] text-[#949494]">Calories</div>
              <div className="text-sm font-bold text-[#93FC04]">
                {selectedItem.calories}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#949494]">Protein</div>
              <div className="text-sm font-semibold text-[#F5F5F5]">
                {selectedItem.protein}g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#949494]">Carbs</div>
              <div className="text-sm font-semibold text-[#F5F5F5]">
                {selectedItem.carbs}g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#949494]">Fat</div>
              <div className="text-sm font-semibold text-[#F5F5F5]">
                {selectedItem.fat}g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#949494]">Fiber</div>
              <div className="text-sm font-semibold text-[#F5F5F5]">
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
              className="text-xs text-[#949494] hover:text-[#F5F5F5] inline-flex items-center gap-1 cursor-pointer"
            >
              {showMicros ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              {showMicros ? 'Hide detailed nutrients' : 'View detailed micronutrients'}
            </button>

            {showMicros && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 pt-2 border-t border-[#282828]">
                {MICRO_DISPLAY_KEYS.map((mk) => {
                  const val = selectedItem.micronutrients[mk.key];
                  return (
                    <div
                      key={mk.key}
                      className="text-[11px] bg-[#181818] rounded-lg border border-[#282828] px-2.5 py-1.5"
                    >
                      <div className="text-[#949494]">{mk.label}</div>
                      <div className="font-medium text-[#F5F5F5]">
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
                setSelectedItem(null);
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
