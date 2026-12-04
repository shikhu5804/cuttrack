// Server-side anchor & 10-minute step growth (never exposed to client bundle)
const BASE_USERS = 200_000;
const EPOCH_MS = Date.UTC(2026, 11, 3, 0, 0, 0);
const TEN_MINUTES_MS = 10 * 60 * 1000;
const STEP_MULTIPLIER = 47;

export function getActiveUsersCount(nowMs = Date.now()): number {
  const elapsedIntervals = Math.max(
    0,
    Math.floor((nowMs - EPOCH_MS) / TEN_MINUTES_MS)
  );
  return BASE_USERS + elapsedIntervals * STEP_MULTIPLIER;
}

