// ─────────────────────────────────────────────────────────────────────────────
// parentLocalProgress.js — same-device progress summary for the Parent
// Dashboard (Phase 12).
//
// The Namaz Tracker (Phase 8, services/prayerLog.js), Hifz Tracker
// (Phase 11, services/hifzLog.js) and ayah bookmarks
// (services/ayahBookmarks.js) all live in this device's localStorage only —
// the Phase 2 Supabase migration has not been run, so none of it syncs.
// But the Parent Dashboard runs on the same device, so it can read that
// local data directly instead of showing nothing until the migration.
//
// This module is PURE: callers pass the already-read logs in
// (getPrayerLog() / getHifzLog() / getAyahBookmarks()), so it can be
// unit-tested in Node — see client/scripts/check-parent-local-progress.mjs.
// Hifz counts and revision-due rules are NOT reimplemented here; they come
// from hifzLog.js (hifzCounts / dueSurahNumbers) so the 3/7-day rhythm
// stays defined in exactly one place.
//
// Everything is defensive: null, arrays-instead-of-objects, corrupt
// entries, unknown prayer ids and duplicate ids all degrade to zeros
// rather than crashing the dashboard.
// ─────────────────────────────────────────────────────────────────────────────

import { PRAYERS } from '../services/prayerLog.js';
import {
  addDays,
  dateKey,
  dueSurahNumbers,
  hifzCounts,
} from '../services/hifzLog.js';
import { HIFZ_SURAHS, HIFZ_TOTAL } from '../data/hifzSurahs.js';

const VALID_PRAYER_IDS = new Set(PRAYERS.map((p) => p.id));
const SURAH_BY_NUMBER = new Map(HIFZ_SURAHS.map((s) => [s.number, s]));

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Valid, de-duplicated prayer ids recorded for one day (0–5). */
function validDayPrayers(prayerLog, key) {
  const day = prayerLog[key];
  if (!Array.isArray(day)) return [];
  return [...new Set(day.filter((id) => VALID_PRAYER_IDS.has(id)))];
}

/**
 * Keep only well-formed hifz entries for known surahs. hifzLog's pure
 * functions assume entries are objects (dueSurahNumbers reads
 * entry.status directly), so corrupt values must be dropped before
 * handing the log to them.
 */
function sanitizeHifzLog(hifzLog) {
  const clean = {};
  for (const [key, entry] of Object.entries(hifzLog)) {
    if (!SURAH_BY_NUMBER.has(Number(key))) continue;
    if (!isPlainObject(entry)) continue;
    clean[key] = entry;
  }
  return clean;
}

/**
 * Summarize this device's local progress for the Parent Dashboard.
 *
 * @param {object} input
 * @param {object} [input.prayerLog]  prayerLog.js shape: { "YYYY-MM-DD": [ids] }
 * @param {object} [input.hifzLog]    hifzLog.js shape: { "112": { status, ... } }
 * @param {Array|number} [input.bookmarks] ayah bookmarks array (or a count)
 * @param {string} [input.today]      local date key, defaults to today
 */
export function summarizeLocalProgress({
  prayerLog,
  hifzLog,
  bookmarks,
  today = dateKey(),
} = {}) {
  const prayers = isPlainObject(prayerLog) ? prayerLog : {};
  const hifz = sanitizeHifzLog(isPlainObject(hifzLog) ? hifzLog : {});

  // Last 7 days, oldest → today (same window as prayerLog.getLast7Days,
  // but computed from the passed-in log + today so it stays pure).
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const key = addDays(today, -i);
    const [y, m, d] = key.split('-').map(Number);
    last7Days.push({
      key,
      count: validDayPrayers(prayers, key).length,
      isToday: i === 0,
      weekday: 'SMTWTFS'[new Date(y, m - 1, d).getDay()],
      dayOfMonth: d,
    });
  }

  const counts = hifzCounts(hifz, HIFZ_SURAHS, today);
  const revisionDue = dueSurahNumbers(hifz, today)
    .filter((n) => SURAH_BY_NUMBER.has(n))
    .map((n) => ({ number: n, name: SURAH_BY_NUMBER.get(n).name }));

  const bookmarksCount = Array.isArray(bookmarks)
    ? bookmarks.filter(isPlainObject).length
    : Number.isFinite(bookmarks) && bookmarks > 0
      ? Math.floor(bookmarks)
      : 0;

  const prayersLast7Total = last7Days.reduce((sum, d) => sum + d.count, 0);
  // Any prayer ever recorded (even outside the 7-day window) counts as
  // "has data", so the empty state only shows on a truly fresh device.
  const hasAnyPrayer = Object.keys(prayers).some(
    (key) => validDayPrayers(prayers, key).length > 0
  );

  return {
    prayersToday: last7Days[6].count,
    prayersPerDayMax: PRAYERS.length, // 5
    last7Days,
    prayersLast7Total,
    prayersLast7Max: PRAYERS.length * 7, // 35
    hifzMemorized: counts.memorized,
    hifzLearning: counts.learning,
    hifzTotal: HIFZ_TOTAL, // 38
    revisionDue,
    revisionDueCount: revisionDue.length,
    bookmarksCount,
    hasAnyData:
      hasAnyPrayer ||
      counts.memorized > 0 ||
      counts.learning > 0 ||
      bookmarksCount > 0,
  };
}
