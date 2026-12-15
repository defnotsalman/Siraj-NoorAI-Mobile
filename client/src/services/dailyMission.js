import { safeParseArray, safeParseObject } from '../utils/safeStorage.js';
import { dateKey, getDayPrayers } from './prayerLog.js';
import { getQaidaLog } from './qaidaLog.js';

// ─────────────────────────────────────────────────────────────────────────────
// dailyMission.js — "Aaj ke 5 Minute" daily mission (Phase 14).
//
// Four short tasks for today, completed from REAL same-day signals that
// already exist on this device — nothing is faked:
//   1. dua   — child taps "Parh liya" on the mission card (mission-local
//              marker below; the dua itself is the Aaj ki Dua card on Home)
//   2. qaida — a Qaida letter/lesson marked learned today (qaidaLog dates)
//   3. namaz — at least one prayer marked today (prayerLog)
//   4. quiz  — a story quiz finished today (quizRecords dates)
// Mission-local storage only holds the dua marker + the once-a-day XP claim:
//   localStorage["dailyMissionLog"] = {
//     "2026-12-15": { duaRead: true, xpAwarded: true }, ...
//   }
// Pure helpers (computeMission / applyDuaRead / claimMissionXp) take plain
// objects so scripts/check-daily-mission.mjs can test them in Node.
// ─────────────────────────────────────────────────────────────────────────────

export const MISSION_LOG_KEY = 'dailyMissionLog';
export const MISSION_LOG_EVENT = 'dailyMissionUpdated';
export const MISSION_XP = 10;

export const MISSION_TASKS = [
  { id: 'dua', label: 'Aaj ki Dua parho', hint: 'Neeche wali dua card parho, phir yahan nishan lagao' },
  { id: 'qaida', label: 'Ek Qaida harf seekho', hint: 'Noorani Qaida mein ek harf "Seekh liya" karo' },
  { id: 'namaz', label: 'Aaj ki namaz mark karo', hint: 'Namaz Tracker mein aaj ki ek namaz par nishan lagao' },
  { id: 'quiz', label: 'Ek story quiz khelo', hint: 'Koi kahani kholo aur us ka quiz mukammal karo' },
];

/** Local date key for an ISO timestamp (quiz records store full ISO dates). */
export function localKeyOf(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : dateKey(d);
}

/**
 * Pure mission state for one day from plain signal objects.
 * Returns { tasks: [{id,label,hint,done}], doneCount, total, complete }.
 */
export function computeMission({ todayKey, missionDay = {}, prayerDay = [], qaidaLog = {}, quizRecords = [] }) {
  const letters = qaidaLog.letters || {};
  const lessons = qaidaLog.lessons || {};
  const qaidaToday =
    Object.values(letters).some((l) => l?.learnedAt === todayKey) ||
    Object.values(lessons).some((l) => l?.doneAt === todayKey);
  const quizToday = (quizRecords || []).some((r) => r?.date && localKeyOf(r.date) === todayKey);

  const doneById = {
    dua: Boolean(missionDay.duaRead),
    qaida: qaidaToday,
    namaz: Array.isArray(prayerDay) && prayerDay.length >= 1,
    quiz: quizToday,
  };
  const tasks = MISSION_TASKS.map((t) => ({ ...t, done: Boolean(doneById[t.id]) }));
  const doneCount = tasks.filter((t) => t.done).length;
  return { tasks, doneCount, total: tasks.length, complete: doneCount === tasks.length };
}

/** Pure: mark today's dua read. Returns the next log object. */
export function applyDuaRead(log, todayKey) {
  const next = { ...(log || {}) };
  next[todayKey] = { ...(next[todayKey] || {}), duaRead: true };
  return next;
}

/**
 * Pure: claim the once-a-day mission XP. Returns { log, xp } — xp is
 * MISSION_XP only the first time a completed day claims it (anti-farming).
 */
export function claimMissionXp(log, todayKey, complete) {
  const next = { ...(log || {}) };
  if (!complete || next[todayKey]?.xpAwarded) return { log: next, xp: 0 };
  next[todayKey] = { ...(next[todayKey] || {}), xpAwarded: true };
  return { log: next, xp: MISSION_XP };
}

// ── localStorage wrappers ────────────────────────────────────────────────────

export function getMissionLog() {
  try {
    const parsed = safeParseObject(MISSION_LOG_KEY);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveMissionLog(log) {
  try {
    localStorage.setItem(MISSION_LOG_KEY, JSON.stringify(log));
    window.dispatchEvent(new Event(MISSION_LOG_EVENT));
  } catch {
    /* storage unavailable — mission simply won't persist */
  }
}

/** Today's mission state from the real on-device signals. */
export function getTodayMission(todayKey = dateKey()) {
  return computeMission({
    todayKey,
    missionDay: getMissionLog()[todayKey] || {},
    prayerDay: getDayPrayers(todayKey),
    qaidaLog: getQaidaLog(),
    quizRecords: safeParseArray('quizRecords'),
  });
}

export function markDuaRead(todayKey = dateKey()) {
  saveMissionLog(applyDuaRead(getMissionLog(), todayKey));
}

/** Claim today's mission XP if complete; returns XP to award (0 if claimed). */
export function claimTodayMissionXp(todayKey = dateKey()) {
  const { complete } = getTodayMission(todayKey);
  const { log, xp } = claimMissionXp(getMissionLog(), todayKey, complete);
  if (xp > 0) saveMissionLog(log);
  return xp;
}
