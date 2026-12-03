import indianFoodsRaw from '@/data/indian-foods.json';
import type {
  CustomFoodItem,
  FoodItem,
  Micronutrients,
  ServingUnitOption,
} from '@/types/cuttrack';

export interface IndianFoodTemplate {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  preparation: string;
  defaultQuantity: number;
  unit: string;
  gramsPerUnit: number;
  servingLabel: string;
  supportedUnits: ServingUnitOption[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients: Micronutrients;
  dataSource:
    | 'USDA FoodData Central'
    | 'ICMR-NIN Indian Food Data'
    | 'Standardized Recipe Estimate';
  isEstimated: boolean;
}

export const INDIAN_FOOD_DB: IndianFoodTemplate[] =
  indianFoodsRaw as IndianFoodTemplate[];

export function customFoodToTemplate(cf: CustomFoodItem): IndianFoodTemplate {
  return {
    id: cf.id,
    name: cf.name,
    aliases: [cf.name.toLowerCase()],
    category: cf.category || 'Custom Foods',
    preparation: 'custom',
    defaultQuantity: cf.servingSize || 1,
    unit: cf.servingUnit || 'serving',
    gramsPerUnit:
      cf.servingSize > 0
        ? cf.gramsPerServing / cf.servingSize
        : cf.gramsPerServing || 100,
    servingLabel: `${cf.servingSize} ${cf.servingUnit}`,
    supportedUnits: [
      {
        unit: cf.servingUnit || 'serving',
        grams:
          cf.servingSize > 0
            ? cf.gramsPerServing / cf.servingSize
            : cf.gramsPerServing || 100,
      },
      ...(cf.servingUnit !== 'g' ? [{ unit: 'g', grams: 1 }] : []),
    ],
    calories: cf.calories,
    protein: cf.protein,
    carbs: cf.carbs,
    fat: cf.fat,
    micronutrients: cf.micronutrients || {},
    dataSource: 'ICMR-NIN Indian Food Data',
    isEstimated: false,
  };
}

function scaleMicroObj(
  micros: Micronutrients,
  ratio: number
): Micronutrients {
  const keys: (keyof Micronutrients)[] = [
    'saturatedFat',
    'fiber',
    'sugar',
    'sodium',
    'potassium',
    'calcium',
    'iron',
    'magnesium',
    'zinc',
    'vitaminA',
    'vitaminB12',
    'vitaminC',
    'vitaminD',
    'vitaminE',
  ];
  const out: Micronutrients = {};
  for (const k of keys) {
    const val = micros[k];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      out[k] = Number((val * ratio).toFixed(2));
    }
  }
  return out;
}

export function templateToFoodItem(
  tpl: IndianFoodTemplate,
  quantity?: number,
  unit?: string,
  isCustom = false
): FoodItem {
  const targetQty = quantity ?? tpl.defaultQuantity;
  const targetUnit = unit ?? tpl.unit;

  const baseTotalGrams = tpl.defaultQuantity * tpl.gramsPerUnit;
  const selectedUnitOpt = tpl.supportedUnits.find((u) => u.unit === targetUnit);
  const unitGrams = selectedUnitOpt ? selectedUnitOpt.grams : tpl.gramsPerUnit;
  const targetTotalGrams = targetQty * unitGrams;
  const ratio = baseTotalGrams > 0 ? targetTotalGrams / baseTotalGrams : 1;

  return {
    id: `${tpl.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    sourceFoodId: tpl.id,
    name: tpl.name,
    quantity: Number(targetQty.toFixed(2)),
    unit: targetUnit,
    gramsEquivalent: Number(targetTotalGrams.toFixed(1)),
    supportedUnits: tpl.supportedUnits,
    calories: Math.round(tpl.calories * ratio),
    protein: Number((tpl.protein * ratio).toFixed(1)),
    carbs: Number((tpl.carbs * ratio).toFixed(1)),
    fat: Number((tpl.fat * ratio).toFixed(1)),
    micronutrients: scaleMicroObj(tpl.micronutrients, ratio),
    dataSource: isCustom ? 'User Custom Food' : tpl.dataSource,
    isEstimated: tpl.isEstimated,
    preparation: tpl.preparation,
  };
}

export interface SearchFoodOption {
  template: IndianFoodTemplate;
  isCustom: boolean;
  previewCalories: number;
  previewProtein: number;
  previewCarbs: number;
  previewFat: number;
  previewLabel: string;
}

/**
 * Instant local search across predefined Indian Food Database + User Custom Foods.
 * Supports English names, Hindi/Indian aliases, and optional leading quantities like "2 roti" or "150g rice".
 */
export function searchIndianFoods(
  rawQuery: string,
  customFoods: CustomFoodItem[] = [],
  limit = 20
): SearchFoodOption[] {
  const customTemplates = customFoods.map((cf) => ({
    tpl: customFoodToTemplate(cf),
    isCustom: true,
  }));
  const standardTemplates = INDIAN_FOOD_DB.map((tpl) => ({
    tpl,
    isCustom: false,
  }));
  const all = [...customTemplates, ...standardTemplates];

  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return all.slice(0, limit).map(({ tpl, isCustom }) => ({
      template: tpl,
      isCustom,
      previewCalories: tpl.calories,
      previewProtein: tpl.protein,
      previewCarbs: tpl.carbs,
      previewFat: tpl.fat,
      previewLabel: tpl.servingLabel,
    }));
  }

  const match = q.match(
    /^(\d+(?:\.\d+)?)\s*(g|gm|grams|ml|pcs|pieces|piece|bowl|bowls|cup|cups|slice|slices|scoop|tbsp|tsp)?\s+(.+)$/
  );
  const term = (match ? match[3] : q).trim();

  const scored = all
    .map(({ tpl, isCustom }) => {
      const nameLower = tpl.name.toLowerCase();
      const aliasesLower = tpl.aliases.map((a) => a.toLowerCase());
      const catLower = tpl.category.toLowerCase();
      let score = 0;

      if (nameLower === term || aliasesLower.includes(term)) score += 120;
      else if (nameLower.startsWith(term) || aliasesLower.some((a) => a.startsWith(term)))
        score += 90;
      else if (nameLower.includes(term)) score += 70;
      else if (aliasesLower.some((a) => a.includes(term))) score += 60;
      else if (catLower.includes(term)) score += 25;
      else {
        const hay = `${nameLower} ${aliasesLower.join(' ')} ${catLower}`;
        const words = term.split(/\s+/).filter(Boolean);
        const hits = words.filter((w) => hay.includes(w)).length;
        if (hits === words.length && hits > 0) score += hits * 30;
        else if (hits > 0) score += hits * 15;
      }

      if (isCustom && score > 0) score += 15;

      return { tpl, isCustom, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map(({ tpl, isCustom }) => ({
    template: tpl,
    isCustom,
    previewCalories: tpl.calories,
    previewProtein: tpl.protein,
    previewCarbs: tpl.carbs,
    previewFat: tpl.fat,
    previewLabel: tpl.servingLabel,
  }));
}

export function searchLocalFoods(rawQuery: string): FoodItem[] {
  return searchIndianFoods(rawQuery, [], 15).map((opt) =>
    templateToFoodItem(opt.template, undefined, undefined, opt.isCustom)
  );
}
