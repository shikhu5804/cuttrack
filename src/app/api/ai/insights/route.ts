import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      summary: Record<string, unknown>;
      fallbackInsights: string[];
    };

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        insights: body.fallbackInsights,
        usedGemini: false,
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You generate 4 concise, strictly data-grounded fitness & nutrition insights from the provided JSON stats. Never fabricate numbers or unlogged activity. Never make medical diagnoses.',
      input: `Generate 4 concise actionable bullet insights based strictly on this user tracking summary:\n${JSON.stringify(
        body.summary
      )}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            insights: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['insights'],
        },
      },
    });

    if (interaction.output_text) {
      const parsed = JSON.parse(interaction.output_text) as { insights?: string[] };
      if (parsed.insights?.length) {
        return NextResponse.json({
          insights: parsed.insights.slice(0, 5),
          usedGemini: true,
        });
      }
    }

    return NextResponse.json({
      insights: body.fallbackInsights,
      usedGemini: false,
    });
  } catch {
    return NextResponse.json({
      insights: [],
      usedGemini: false,
    });
  }
}

