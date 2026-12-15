import { updateUserProfile } from '../services/profile';
import { dateKey } from '../services/prayerLog.js';

// ─────────────────────────────────────────────────────────────────────────────
// streak.js — daily activity streak + streak freeze (Phase 14).
//
// Freeze rule: every child holds at most ONE freeze. Missing exactly one
// day auto-uses it and the streak survives; missing two or more days (or
// missing one with no freeze left) resets the streak to 1. The freeze
// refills when the streak reaches a multiple of 7 days. New/existing users
// start with one freeze (key absent = 1) so nobody loses a streak the day
// this ships. Freeze state is localStorage-only (no schema change):
//   streakFreeze_<userId>          "0" | "1"
//   streakFreezeUsedDate_<userId>  local date the freeze last saved the day
// Pure date logic lives in computeStreak() for Node tests
// (scripts/check-daily-mission.mjs). Dates are LOCAL day keys — a child's
// streak day is their own day, same as the Namaz tracker.
// ─────────────────────────────────────────────────────────────────────────────

export { MAX_FREEZES, computeStreak, dayGap } from './streakLogic.js';
import { MAX_FREEZES, computeStreak } from './streakLogic.js';

export const STREAK_EVENT = 'streakUpdated';

/** Freeze state for UI: { freezes, freezeUsedDate } (absent key = 1 held). */
export function getStreakFreezeState(userId) {
  if (!userId) return { freezes: MAX_FREEZES, freezeUsedDate: null };
  try {
    const raw = localStorage.getItem(`streakFreeze_${userId}`);
    return {
      freezes: raw === null ? MAX_FREEZES : Math.min(MAX_FREEZES, Math.max(0, Number(raw) || 0)),
      freezeUsedDate: localStorage.getItem(`streakFreezeUsedDate_${userId}`),
    };
  } catch {
    return { freezes: MAX_FREEZES, freezeUsedDate: null };
  }
}

/**
 * Automatically calculates, updates, and syncs daily activity streak.
 * Returns the computeStreak result (or null) so callers can show freeze news.
 */
export const checkAndUpdateStreak = async (user, profile, refreshProfileFn) => {
  if (!user) return null;

  try {
    const today = dateKey();
    const localLastActive = localStorage.getItem(`lastActiveDate_${user.id}`);
    const lastActiveDate = profile?.lastActiveDate || localLastActive;

    const localStreak = Number(localStorage.getItem(`userStreak_${user.id}`) || 0);
    const currentStreak = Math.max(profile?.streak || 0, localStreak);
    const { freezes } = getStreakFreezeState(user.id);

    const result = computeStreak({
      lastActive: lastActiveDate,
      today,
      currentStreak,
      freezes,
    });
    if (!result.changed) return result;

    // Store in localStorage immediately for zero-lag UI
    localStorage.setItem(`lastActiveDate_${user.id}`, today);
    localStorage.setItem(`userStreak_${user.id}`, result.streak.toString());
    localStorage.setItem(`streakFreeze_${user.id}`, result.freezes.toString());
    if (result.freezeUsed) {
      localStorage.setItem(`streakFreezeUsedDate_${user.id}`, today);
    }
    window.dispatchEvent(new Event(STREAK_EVENT));

    // Sync to Supabase database (freeze itself stays on-device)
    await updateUserProfile(user.id, {
      streak: result.streak,
      lastActiveDate: today,
    });

    if (refreshProfileFn) {
      refreshProfileFn();
    }
    return result;
  } catch (err) {
    console.error('Failed to update streak:', err);
    return null;
  }
};
