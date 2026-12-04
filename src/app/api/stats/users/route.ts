import { connection, NextResponse } from 'next/server';

// Server-side anchor & 10-minute step growth (never exposed to client bundle)
const BASE_USERS = 200_000;
const EPOCH_MS = Date.UTC(2026, 11, 3, 0, 0, 0);
const TEN_MINUTES_MS = 10 * 60 * 1000;
const STEP_MULTIPLIER = 47;

export async function GET() {
  await connection();
  const now = Date.now();
  const elapsedIntervals = Math.max(
    0,
    Math.floor((now - EPOCH_MS) / TEN_MINUTES_MS)
  );
  const count = BASE_USERS + elapsedIntervals * STEP_MULTIPLIER;

  return NextResponse.json(
    { count },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

