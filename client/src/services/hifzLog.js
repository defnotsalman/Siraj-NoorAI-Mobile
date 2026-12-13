import { safeParseObject } from '../utils/safeStorage.js';
// ─────────────────────────────────────────────────────────────────────────────
// hifzLog.js — kids' Hifz (memorization) tracker storage + revision logic
// (Phase 11).
//
// Deliberately localStorage-only, exactly like prayerLog.js (Phase 8): the
// Phase 2 Supabase migration has not been run on the live project yet, so
// this feature must not depend on any new table. Shape:
//
//   localStorage["hifzLog"] = {
//     "112": {
//       status: "memorized",          // "learning" | "memorized"
//       memorizedAt: "2026-12-11",    // first marked memorized (local day)
//       lastRevisionAt: null,         // last "dohra liya" day, or null
//       nextRevisionAt: "2026-12-14", // when revision is due next
//       revisions: 0,                 // revisions completed
//       xpAwarded: true,              // XP given once, ever (anti-farming)
//     },
//     ...
//   }
//   (a surah with no entry = "not started")
//
// Revision rhythm (simple spaced repetition for kids): first revision due
// 3 days after a surah is marked memorized; after each completed revision
// the next one is due 7 days later.
//
// The pure functions (applyStatus / applyRevision / dueSurahNumbers /
// hifzCounts / addDays) take and return plain objects so they can be
// tested in Node — see client/scripts/check-hifz-log.mjs. The storage
// wrappers below follow prayerLog.js: fail-silent, and broadcast a
// `hifzLogUpdated` window event so the Home card and the Hifz page stay
// in sync without a store.
// ─────────────────────────────────────────────────────────────────────────────

export const HIFZ_LOG_KEY = 'hifzLog';
export const HIFZ_LOG_EVENT = 'hifzLogUpdated';

export const STATUS_NOT_STARTED = 'not-started';
export const STATUS_LEARNING = 'learning';
export const STATUS_MEMORIZED = 'memorized';

export const FIRST_REVISION_DAYS = 3;
export const REVISION_INTERVAL_DAYS = 7;
export const XP_PER_SURAH_MEMORIZED = 10;

/** Local (not UTC) date key — same helper as prayerLog.js. */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Date key `days` after a "YYYY-MM-DD" key (local calendar arithmetic). */
export function addDays(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + days));
}

// ── Pure logic (no storage, no window — unit-tested in Node) ────────────────

/**
 * Set one surah's status. Returns { log, firstMemorized } with a NEW log
 * object (input untouched). `firstMemorized` is true only the first time
 * the surah is EVER marked memorized — callers award XP only then, so
 * flipping status back and forth can't farm XP (same anti-farming idea as
 * prayerLog's firstTime). Downgrading from memorized clears the revision
 * schedule but keeps xpAwarded; re-memorizing restarts the 3-day clock.
 */
export function applyStatus(log, surahNumber, status, today = dateKey()) {
  const key = String(surahNumber);
  const prev = log[key] || {};
  const next = { ...log };

  if (status === STATUS_NOT_STARTED) {
    if (prev.xpAwarded) {
      // Keep the XP record so re-memorizing later can't re-award.
      next[key] = { xpAwarded: true };
    } else {
      delete next[key];
    }
    return { log: next, firstMemorized: false };
  }

  if (status === STATUS_LEARNING) {
    next[key] = {
      status: STATUS_LEARNING,
      ...(prev.xpAwarded ? { xpAwarded: true } : {}),
    };
    return { log: next, firstMemorized: false };
  }

  // memorized
  const firstMemorized = !prev.xpAwarded;
  next[key] = {
    status: STATUS_MEMORIZED,
    memorizedAt: prev.status === STATUS_MEMORIZED && prev.memorizedAt ? prev.memorizedAt : today,
    lastRevisionAt: prev.status === STATUS_MEMORIZED ? prev.lastRevisionAt || null : null,
    nextRevisionAt:
      prev.status === STATUS_MEMORIZED && prev.nextRevisionAt
        ? prev.nextRevisionAt
        : addDays(today, FIRST_REVISION_DAYS),
    revisions: prev.status === STATUS_MEMORIZED ? prev.revisions || 0 : 0,
    xpAwarded: true,
  };
  return { log: next, firstMemorized };
}

/**
 * Mark today's revision done for a memorized surah: next revision due in
 * 7 days. No-op (returns the same log) for surahs not memorized.
 */
export function applyRevision(log, surahNumber, today = dateKey()) {
  const key = String(surahNumber);
  const prev = log[key];
  if (!prev || prev.status !== STATUS_MEMORIZED) return { log, revised: false };
  return {
    log: {
      ...log,
      [key]: {
        ...prev,
        lastRevisionAt: today,
        nextRevisionAt: addDays(today, REVISION_INTERVAL_DAYS),
        revisions: (prev.revisions || 0) + 1,
      },
    },
    revised: true,
  };
}

/** Status of one surah: "not-started" | "learning" | "memorized". */
export function statusOf(log, surahNumber) {
  const entry = log[String(surahNumber)];
  return entry && entry.status ? entry.status : STATUS_NOT_STARTED;
}

/** Surah numbers whose revision is due on/before `today`, oldest due first. */
export function dueSurahNumbers(log, today = dateKey()) {
  return Object.keys(log)
    .filter((key) => {
      const e = log[key];
      return e.status === STATUS_MEMORIZED && e.nextRevisionAt && e.nextRevisionAt <= today;
    })
    .sort((a, b) => (log[a].nextRevisionAt < log[b].nextRevisionAt ? -1 : 1))
    .map(Number);
}

/** { memorized, learning, notStarted, dueToday } over the given surah list. */
export function hifzCounts(log, surahs, today = dateKey()) {
  let memorized = 0;
  let learning = 0;
  for (const s of surahs) {
    const st = statusOf(log, s.number);
    if (st === STATUS_MEMORIZED) memorized += 1;
    else if (st === STATUS_LEARNING) learning += 1;
  }
  return {
    memorized,
    learning,
    notStarted: surahs.length - memorized - learning,
    dueToday: dueSurahNumbers(log, today).length,
  };
}

/** Gentle encouragement line for the memorized count (of 38). */
export function hifzEncouragement(memorized, total) {
  if (memorized >= total) return 'SubhanAllah! Saari suratein yaad — tum Hifz superstar ho! 🏆';
  if (memorized >= 10) return 'MashAllah! Kitni saari suratein yaad ho gayeen — aagay barhte raho! 🌟';
  if (memorized >= 1) return 'Bohat khoob! Har yaad ki hui surah ek sitara hai ⭐';
  return 'Chhoti si surah se shuru karo — roz thora thora, yaad ho jayegi 🌱';
}

// ── Storage wrappers (browser only; fail-silent like prayerLog.js) ──────────

export function getHifzLog() {
  try {
    const parsed = safeParseObject(HIFZ_LOG_KEY);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveHifzLog(log) {
  try {
    localStorage.setItem(HIFZ_LOG_KEY, JSON.stringify(log));
  } catch {
    /* storage full/blocked — tracker simply won't persist */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(HIFZ_LOG_EVENT));
  }
}

/** Set status + persist. Returns { firstMemorized } for XP awarding. */
export function setSurahStatus(surahNumber, status, today = dateKey()) {
  const { log, firstMemorized } = applyStatus(getHifzLog(), surahNumber, status, today);
  saveHifzLog(log);
  return { firstMemorized };
}

/** Mark revision done + persist. Returns { revised }. */
export function markRevisionDone(surahNumber, today = dateKey()) {
  const { log, revised } = applyRevision(getHifzLog(), surahNumber, today);
  if (revised) saveHifzLog(log);
  return { revised };
}
