import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { searchLocalFoods } from '@/lib/food-database';
import { generateId } from '@/lib/utils';
import type { FoodItem } from '@/types/cuttrack';

interface ParsedMealComponent {
  name: string;
  quantity: number;
  unit: string;
  gramsEstimated: number;
  wasQuantityMissing: boolean;
  clarificationPrompt?: string;
  fallbackCalories?: number;
  fallbackProtein?: number;
  fallbackCarbs?: number;
  fallbackFat?: number;
}

interface ParsedMealResponse {
  mealTitle: string;
  items: ParsedMealComponent[];
  clarificationQuestions: string[];
  hasAmbiguity: boolean;
  notes: string;
}

function deterministicFallbackParse(description: string): ParsedMealResponse {
  const segments = description
    .split(/,| and |\+|&|\n/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: ParsedMealComponent[] = [];
  const clarificationQuestions: string[] = [];

  for (const seg of segments) {
    const clean = seg.replace(/^(i ate|had|took|for lunch|for breakfast|for dinner)\s+/i, '').trim();
    if (!clean) continue;
    const hasNumber = /\d+|one|two|three|four|half/i.test(clean);
    const normalized = clean
      .replace(/\bone\b/i, '1')
      .replace(/\btwo\b/i, '2')
      .replace(/\bthree\b/i, '3')
      .replace(/\bfour\b/i, '4')
      .replace(/\bhalf\b/i, '0.5');

    const hits = searchLocalFoods(normalized);
    if (hits.length > 0) {
      const top = hits[0];
      items.push({
        name: top.name,
        quantity: top.quantity,
        unit: top.unit,
        gramsEstimated: top.gramsEquivalent ?? 100,
        wasQuantityMissing: !hasNumber,
        clarificationPrompt: !hasNumber
          ? `Exact portion size for "${clean}" wasn't specified — defaulted to ${top.quantity} ${top.unit}.`
          : undefined,
      });
      if (!hasNumber) {
        clarificationQuestions.push(
          `How much "${clean}" did you have? (Defaulted to ${top.quantity} ${top.unit})`
        );
      }
    } else {
      clarificationQuestions.push(
        `Could not match "${clean}" directly in the local verified DB. Please verify or enter calories/macros manually.`
      );
      items.push({
        name: clean,
        quantity: 1,
        unit: 'serving',
        gramsEstimated: 100,
        wasQuantityMissing: true,
        fallbackCalories: 150,
        fallbackProtein: 6,
        fallbackCarbs: 18,
        fallbackFat: 5,
      });
    }
  }

  return {
    mealTitle: segments.slice(0, 2).join(' + ') || 'Logged Meal',
    items,
    clarificationQuestions,
    hasAmbiguity: clarificationQuestions.length > 0,
    notes: 'Parsed using local nutrition database matcher (add GEMINI_API_KEY for full multimodal AI meal analysis).',
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      description?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const description = (body.description || '').trim();
    const imageBase64 = body.imageBase64?.trim();
    const imageMimeType = body.imageMimeType || 'image/jpeg';

    if (!description && !imageBase64) {
      return NextResponse.json(
        { error: 'Please provide a meal description or upload a food photo.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    let parsed: ParsedMealResponse | null = null;
    let usedGemini = false;

    if (apiKey) {
      const ai = new GoogleGenAI({ apiKey });

      const systemPrompt = [
        'You are a precision nutrition parser for CUTTRACK.',
        'Break down the user meal description and/or food photo into individual food items with conservative, realistic quantities.',
        'If a quantity or portion size is missing or ambiguous (e.g., "a bowl", "some rice", or a photo where depth/weight is uncertain), set wasQuantityMissing=true and add a concise clarification question.',
        'Return ONLY valid JSON matching the requested schema. Do NOT invent exact micronutrient claims — provide conservative fallback macro estimates only in case an item is missing from our nutrition database.',
      ].join(' ');

      const userPrompt = description
        ? `Parse this meal into structured food items: "${description}"${
            imageBase64 ? ' (also inspect the attached meal image — note that image portion estimates are approximate).' : ''
          }`
        : 'Identify the food items visible in this meal image and estimate conservative portion sizes. Clearly note any portion ambiguities.';

      const inputParts = imageBase64
        ? [
            { type: 'text' as const, text: userPrompt },
            {
              type: 'image' as const,
              data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
              mime_type: imageMimeType,
            },
          ]
        : userPrompt;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemPrompt,
        input: inputParts,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              mealTitle: { type: 'string' },
              hasAmbiguity: { type: 'boolean' },
              clarificationQuestions: {
                type: 'array',
                items: { type: 'string' },
              },
              notes: { type: 'string' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    quantity: { type: 'number' },
                    unit: { type: 'string' },
                    gramsEstimated: { type: 'number' },
                    wasQuantityMissing: { type: 'boolean' },
                    clarificationPrompt: { type: 'string' },
                    fallbackCalories: { type: 'number' },
                    fallbackProtein: { type: 'number' },
                    fallbackCarbs: { type: 'number' },
                    fallbackFat: { type: 'number' },
                  },
                  required: [
                    'name',
                    'quantity',
                    'unit',
                    'gramsEstimated',
                    'wasQuantityMissing',
                  ],
                },
              },
            },
            required: ['mealTitle', 'items', 'clarificationQuestions', 'hasAmbiguity'],
          },
        },
      });

      if (interaction.output_text) {
        parsed = JSON.parse(interaction.output_text) as ParsedMealResponse;
        usedGemini = true;
      }
    }

    if (!parsed) {
      if (imageBase64 && !description) {
        return NextResponse.json(
          {
            error:
              'Image-only meal recognition requires GEMINI_API_KEY in .env.local. You can still describe the meal in text or log items manually.',
          },
          { status: 400 }
        );
      }
      parsed = deterministicFallbackParse(description);
    }

    // Ground each parsed component against our verified nutrition DB (and USDA if needed)
    const resolvedItems: FoodItem[] = parsed.items.map((comp) => {
      const searchStr = `${comp.quantity} ${comp.unit} ${comp.name}`;
      const localHits = searchLocalFoods(searchStr);
      const nameOnlyHits = localHits.length ? localHits : searchLocalFoods(comp.name);

      if (nameOnlyHits.length > 0) {
        const matched = nameOnlyHits[0];
        const isImgEstimate = Boolean(imageBase64) || comp.wasQuantityMissing;
        return {
          ...matched,
          id: generateId('ai_food'),
          isEstimated: isImgEstimate,
          dataSource: matched.dataSource,
          confidenceNote: isImgEstimate
            ? imageBase64
              ? 'Image-based portion estimate (approximate) matched with verified database values.'
              : 'Portion size estimated; nutrition values from verified database.'
            : 'Matched with verified database values.',
        };
      }

      // If no verified DB hit, return transparent AI estimate
      return {
        id: generateId('ai_est'),
        name: comp.name,
        quantity: comp.quantity || 1,
        unit: comp.unit || 'serving',
        gramsEquivalent: comp.gramsEstimated || 100,
        calories: Math.round(comp.fallbackCalories ?? 160),
        protein: Number((comp.fallbackProtein ?? 6).toFixed(1)),
        carbs: Number((comp.fallbackCarbs ?? 18).toFixed(1)),
        fat: Number((comp.fallbackFat ?? 5).toFixed(1)),
        micronutrients: {},
        dataSource: 'Standardized Recipe Estimate',
        isEstimated: true,
        confidenceNote:
          'Estimated macros (micronutrients omitted because verified DB match was unavailable). Please review before saving.',
      };
    });

    return NextResponse.json({
      mealTitle: parsed.mealTitle,
      items: resolvedItems,
      hasAmbiguity: parsed.hasAmbiguity,
      clarificationQuestions: parsed.clarificationQuestions || [],
      imageEstimateDisclaimer: imageBase64
        ? 'Image-based portion estimates are approximate. Please review and adjust weights/quantities before confirming.'
        : null,
      usedGemini,
      notes: parsed.notes,
    });
  } catch (error) {
    console.error('Meal analysis error:', error);
    return NextResponse.json(
      { error: 'Unable to analyze meal right now. Please try searching or manual entry.' },
      { status: 500 }
    );
  }
}

