import { NextResponse } from 'next/server';
import { searchLocalFoods } from '@/lib/food-database';
import type { FoodItem, Micronutrients } from '@/types/cuttrack';

interface UsdaNutrient {
  nutrientId: number;
  nutrientName: string;
  value: number;
  unitName: string;
}

interface UsdaFoodHit {
  fdcId: number;
  description: string;
  brandOwner?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: UsdaNutrient[];
}

function extractUsdaNutrients(nutrients: UsdaNutrient[] = []): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients: Micronutrients;
} {
  const byId = new Map<number, number>();
  for (const n of nutrients) {
    byId.set(n.nutrientId, n.value);
  }
  const get = (id: number) => byId.get(id);

  return {
    calories: Math.round(get(1008) ?? 0),
    protein: Number((get(1003) ?? 0).toFixed(1)),
    carbs: Number((get(1005) ?? 0).toFixed(1)),
    fat: Number((get(1004) ?? 0).toFixed(1)),
    micronutrients: {
      fiber: get(1079) !== undefined ? Number(get(1079)!.toFixed(1)) : undefined,
      sugar: get(2000) !== undefined ? Number(get(2000)!.toFixed(1)) : undefined,
      sodium: get(1093) !== undefined ? Number(get(1093)!.toFixed(1)) : undefined,
      potassium: get(1092) !== undefined ? Number(get(1092)!.toFixed(1)) : undefined,
      calcium: get(1087) !== undefined ? Number(get(1087)!.toFixed(1)) : undefined,
      iron: get(1089) !== undefined ? Number(get(1089)!.toFixed(1)) : undefined,
      magnesium: get(1090) !== undefined ? Number(get(1090)!.toFixed(1)) : undefined,
      zinc: get(1095) !== undefined ? Number(get(1095)!.toFixed(1)) : undefined,
      vitaminA: get(1106) !== undefined ? Number(get(1106)!.toFixed(1)) : undefined,
      vitaminB12: get(1178) !== undefined ? Number(get(1178)!.toFixed(2)) : undefined,
      vitaminC: get(1162) !== undefined ? Number(get(1162)!.toFixed(1)) : undefined,
      vitaminD: get(1114) !== undefined ? Number(get(1114)!.toFixed(1)) : undefined,
      vitaminE: get(1109) !== undefined ? Number(get(1109)!.toFixed(1)) : undefined,
    },
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();

  const localResults = searchLocalFoods(query);

  if (!query || query.length < 2) {
    return NextResponse.json({
      results: localResults,
      usdaEnabled: Boolean(process.env.USDA_API_KEY),
    });
  }

  // Clean leading numbers/units for USDA keyword query
  const cleanTerm = query
    .replace(/^(\d+(?:\.\d+)?)\s*(g|gm|grams|ml|pcs|pieces|piece|bowl|bowls|scoop|tbsp)?\s+/i, '')
    .trim();

  const apiKey = process.env.USDA_API_KEY || 'DEMO_KEY';
  let usdaResults: FoodItem[] = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(
        apiKey
      )}&query=${encodeURIComponent(cleanTerm)}&pageSize=6&dataType=Foundation,SR%20Legacy`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { foods?: UsdaFoodHit[] };
      usdaResults = (data.foods || []).slice(0, 6).map((hit) => {
        const extracted = extractUsdaNutrients(hit.foodNutrients);
        return {
          id: `usda_${hit.fdcId}`,
          name: hit.description,
          brand: hit.brandOwner,
          quantity: 100,
          unit: 'g',
          gramsEquivalent: 100,
          calories: extracted.calories,
          protein: extracted.protein,
          carbs: extracted.carbs,
          fat: extracted.fat,
          micronutrients: extracted.micronutrients,
          dataSource: 'USDA FoodData Central',
          isEstimated: false,
        };
      });
    }
  } catch {
    // Graceful fallback to local verified DB if USDA times out or rate-limits
  }

  // Merge local verified items first, then USDA items avoiding exact name duplicates
  const seen = new Set(localResults.map((r) => r.name.toLowerCase()));
  const merged = [
    ...localResults,
    ...usdaResults.filter((u) => !seen.has(u.name.toLowerCase())),
  ];

  return NextResponse.json({
    results: merged.slice(0, 15),
    usdaHits: usdaResults.length,
  });
}

