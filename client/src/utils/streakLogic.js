// Pure streak + freeze date logic (Phase 14) — no imports, Node-testable.
// See utils/streak.js for the storage/sync wrapper and the freeze rules.

export const STREAK_EVENT = 'streakUpdated';
export const MAX_FREEZES = 1;

/** Whole days from keyA to keyB (both YYYY-MM-DD), e.g. yesterday→today = 1. */
export function dayGap(fromKey, toKey) {
  const a = Date.parse(`${fromKey}T00:00:00Z`);
  const b = Date.parse(`${toKey}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

/**
 * Pure streak transition. Input: last active day key (or null), today's key,
 * current streak, freezes held. Output: { streak, freezes, freezeUsed,
 * changed } — `changed` false only when already counted today.
 */
export function computeStreak({ lastActive, today, currentStreak = 0, freezes = MAX_FREEZES }) {
  const held = Math.min(MAX_FREEZES, Math.max(0, freezes));
  if (lastActive === today) {
    return { streak: Math.max(1, currentStreak), freezes: held, freezeUsed: false, changed: false };
  }
  if (!lastActive) {
    return { streak: Math.max(1, currentStreak), freezes: held, freezeUsed: false, changed: true };
  }
  const gap = dayGap(lastActive, today);
  let streak;
  let left = held;
  let freezeUsed = false;
  if (gap === 1) {
    streak = currentStreak + 1; // came back the very next day
  } else if (gap === 2 && held > 0) {
    streak = currentStreak + 1; // one missed day, freeze covers it
    left = held - 1;
    freezeUsed = true;
  } else {
    streak = 1; // missed 2+ days, or no freeze left
  }
  // Refill: reaching a 7-day milestone earns the freeze back.
  if (streak > 0 && streak % 7 === 0) left = MAX_FREEZES;
  return { streak, freezes: left, freezeUsed, changed: true };
}

