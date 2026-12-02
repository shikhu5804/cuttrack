import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

interface AssistantContextPayload {
  profile: {
    fullName: string;
    primaryGoal: string;
    dietaryPreference: string;
    allergies: string;
    currentWeightKg: number;
    targetWeightKg: number;
    preferredWeightUnit: string;
  } | null;
  targets: {
    dailyCalorieTarget: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    waterMl: number;
  } | null;
  todaySummary: {
    date: string;
    caloriesConsumed: number;
    proteinConsumed: number;
    carbsConsumed: number;
    fatConsumed: number;
    remainingCalorieBudget: number;
    totalExerciseCalories: number;
    waterMl: number;
    mealsCount: number;
    workoutsCount: number;
    runsCount: number;
    todaySplitFocus?: string;
  };
  last7DaysSummary: {
    avgCalories: number;
    avgProtein: number;
    trackedDays: number;
    workoutsCompleted: number;
    runsCompleted: number;
    runningDistanceKm: number;
    latest7dWeightAvg: number | null;
    prior7dWeightAvg: number | null;
  };
  prevWeekSummary: {
    workoutsCompleted: number;
    runningDistanceKm: number;
    avgCalories: number;
  };
}

function buildGroundedFallbackReply(
  question: string,
  ctx: AssistantContextPayload
): string {
  const q = question.toLowerCase();
  const t = ctx.todaySummary;
  const targets = ctx.targets;
  const p = ctx.profile;

  if (q.includes('calorie') && q.includes('today')) {
    return `Based on your logged meals for **${t.date}**, you have consumed **${t.caloriesConsumed} kcal** out of your **${
      targets?.dailyCalorieTarget ?? 2000
    } kcal** target (**${t.remainingCalorieBudget} kcal** remaining). You also logged **${t.totalExerciseCalories} kcal** in approximate exercise burn across ${t.workoutsCount} workout(s) and ${t.runsCount} run(s).`;
  }

  if (q.includes('protein') || q.includes('vegetarian') || q.includes('dinner')) {
    const remainingProtein = Math.max(
      0,
      Math.round((targets?.proteinGrams ?? 150) - t.proteinConsumed)
    );
    const remainingCals = Math.max(0, t.remainingCalorieBudget);
    const isVeg =
      p?.dietaryPreference === 'vegetarian' ||
      p?.dietaryPreference === 'vegan' ||
      p?.dietaryPreference === 'eggetarian';

    const options =
      p?.dietaryPreference === 'vegan'
        ? '- **50g dry soya chunks + 150g cooked rice + steamed broccoli** (~370 kcal, ~29g protein)\n- **150g firm tofu stir-fry + 1 bowl dal** (~400 kcal, ~34g protein)'
        : isVeg
        ? '- **100g paneer bhurji + 1 bowl moong dal + 1 chapati** (~505 kcal, ~28g protein)\n- **50g soya chunks curry + 150g Greek yogurt/curd** (~265 kcal, ~36g protein)\n- **1.5 scoops whey protein isolate in water** (~173 kcal, ~37g protein)'
        : '- **150g grilled chicken breast + 150g cooked rice + veggies** (~445 kcal, ~49g protein)\n- **150g salmon or 100g paneer + 1 bowl dal** (~400–455 kcal, ~32g protein)';

    return `You have consumed **${t.proteinConsumed}g** of your **${
      targets?.proteinGrams ?? 150
    }g** protein target today (**${remainingProtein}g remaining**, with **${remainingCals} kcal** budget left).\n\nHigh-protein options aligned with your **${
      p?.dietaryPreference?.replace('_', '-') ?? 'dietary'
    }** preference:\n${options}\n\n*(Note: Check exact portions in the Food Diary search before logging.)*`;
  }

  if (q.includes('workout') || q.includes('today')) {
    return `According to your weekly split, today's focus is **${
      t.todaySplitFocus || 'Strength Training'
    }**.\n\nA focused 45–55 minute session:\n- **Primary compound movement**: 3–4 sets × 6–8 reps (aim to match or beat your previous session's weight/reps)\n- **Secondary hypertrophy lift**: 3 sets × 10–12 reps\n- **2 isolation accessories**: 3 sets × 12–15 reps\n\nLog your sets in the **Workout** tab to track progressive overload.`;
  }

  if (q.includes('7 days') || q.includes('compare') || q.includes('week') || q.includes('consistently')) {
    const l7 = ctx.last7DaysSummary;
    const p7 = ctx.prevWeekSummary;
    return `Here is your strictly data-backed **7-day review**:\n- **Nutrition**: Logged **${l7.trackedDays}/7 days**, averaging **${l7.avgCalories} kcal/day** and **${l7.avgProtein}g protein/day** (target: ${
      targets?.dailyCalorieTarget ?? '—'
    } kcal / ${targets?.proteinGrams ?? '—'}g).\n- **Training**: Completed **${l7.workoutsCompleted}** workouts (prior week: ${
      p7.workoutsCompleted
    }) and **${l7.runningDistanceKm.toFixed(1)} km** of running (prior week: ${p7.runningDistanceKm.toFixed(1)} km).\n- **Weight Trend**: 7-day average is **${
      l7.latest7dWeightAvg ? `${l7.latest7dWeightAvg} kg` : 'not enough weigh-ins yet'
    }**${l7.prior7dWeightAvg ? ` vs **${l7.prior7dWeightAvg} kg** prior week` : ''}.`;
  }

  return `Here's where you stand today (**${t.date}**):\n- **Calories**: ${t.caloriesConsumed} / ${
    targets?.dailyCalorieTarget ?? 2000
  } kcal (${t.remainingCalorieBudget} kcal remaining)\n- **Macros**: ${t.proteinConsumed}g P · ${
    t.carbsConsumed
  }g C · ${t.fatConsumed}g F\n- **Water**: ${t.waterMl} / ${targets?.waterMl ?? 2800} ml\n- **Last 7 Days**: ${
    ctx.last7DaysSummary.workoutsCompleted
  } workouts, ${ctx.last7DaysSummary.runningDistanceKm.toFixed(1)} km run.\n\n*(Add \`GEMINI_API_KEY\` in \`.env.local\` to enable full conversational Gemini 4 Hydrogen coaching!)*`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      messages: { role: 'user' | 'assistant'; content: string }[];
      context: AssistantContextPayload;
    };

    const messages = body.messages || [];
    const latestUserMsg = messages[messages.length - 1]?.content?.trim();
    if (!latestUserMsg) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        reply: buildGroundedFallbackReply(latestUserMsg, body.context),
        usedGemini: false,
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = [
      'You are CUTTRACK AI Coach — a knowledgeable, evidence-based, encouraging fitness & nutrition assistant.',
      'STRICT RULES:',
      '1. Ground EVERY statement about the user in the authorized JSON fitness data provided below. Never fabricate or assume unlogged meals, workouts, runs, or weigh-ins.',
      '2. Never invent exact nutritional numbers for arbitrary unverified foods; when suggesting meals, give realistic approximate ranges and remind the user to verify in the Food Diary.',
      '3. Never make medical diagnoses or prescribe treatments.',
      '4. Never recommend extreme calorie deficits (<1200 kcal women / <1500 kcal men), crash dieting, purging, or exercising solely to punish/compensate for eating.',
      '5. Keep responses crisp, structured with bullet points, and directly actionable.',
      `\nAUTHORIZED USER LOGGED DATA:\n${JSON.stringify(body.context, null, 2)}`,
    ].join('\n');

    const transcriptText = messages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.content}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: transcriptText,
      store: false,
    });

    return NextResponse.json({
      reply:
        interaction.output_text ||
        buildGroundedFallbackReply(latestUserMsg, body.context),
      usedGemini: true,
    });
  } catch (error) {
    console.error('AI assistant error:', error);
    return NextResponse.json(
      { error: 'AI Coach encountered an error. Please try again.' },
      { status: 500 }
    );
  }
}

