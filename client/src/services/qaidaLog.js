import { safeParseObject } from '../utils/safeStorage.js';
import { dateKey } from './prayerLog.js';
// ─────────────────────────────────────────────────────────────────────────────
// qaidaLog.js — Noorani Qaida progress, localStorage-only like prayerLog /
// hifzLog. Shape:
//   localStorage["qaidaLog"] = {
//     letters: { "ب": { learnedAt: "2026-12-13", xpAwarded: true }, ... },
//     lessons: { "harakat": { doneAt: "...", xpAwarded: true }, ... }
//   }
// XP is awarded once per letter/lesson ever (anti-farming), same pattern as
// the Hifz tracker. Pure helpers take/return plain objects for Node tests
// (client/scripts/check-qaida.mjs).
// ─────────────────────────────────────────────────────────────────────────────

export const QAIDA_LOG_KEY = 'qaidaLog';
export const QAIDA_LOG_EVENT = 'qaidaLogUpdated';
export const XP_PER_LETTER = 2;
export const XP_PER_LESSON = 5;

export function emptyQaidaLog() {
  return { letters: {}, lessons: {} };
}

export function applyLetterLearned(log, letter, today) {
  const next = { letters: { ...log.letters }, lessons: { ...log.lessons } };
  const existing = next.letters[letter];
  if (existing?.xpAwarded) return { log: next, xp: 0 };
  next.letters[letter] = { learnedAt: today, xpAwarded: true };
  return { log: next, xp: XP_PER_LETTER };
}

export function applyLessonDone(log, lessonId, today) {
  const next = { letters: { ...log.letters }, lessons: { ...log.lessons } };
  if (next.lessons[lessonId]?.xpAwarded) return { log: next, xp: 0 };
  next.lessons[lessonId] = { doneAt: today, xpAwarded: true };
  return { log: next, xp: XP_PER_LESSON };
}

export function qaidaCounts(log, totalLetters) {
  const learned = Object.keys(log.letters || {}).length;
  return { learned, total: totalLetters, lessonsDone: Object.keys(log.lessons || {}).length };
}

export function getQaidaLog() {
  try {
    const parsed = safeParseObject(QAIDA_LOG_KEY);
    return {
      letters: parsed.letters && typeof parsed.letters === 'object' ? parsed.letters : {},
      lessons: parsed.lessons && typeof parsed.lessons === 'object' ? parsed.lessons : {},
    };
  } catch {
    return emptyQaidaLog();
  }
}

function saveQaidaLog(log) {
  try {
    localStorage.setItem(QAIDA_LOG_KEY, JSON.stringify(log));
    window.dispatchEvent(new Event(QAIDA_LOG_EVENT));
  } catch {
    /* storage unavailable — progress simply won't persist */
  }
}

export function markLetterLearned(letter) {
  const today = dateKey(); // local day, same as Namaz/mission
  const { log, xp } = applyLetterLearned(getQaidaLog(), letter, today);
  saveQaidaLog(log);
  return xp;
}

export function markLessonDone(lessonId) {
  const today = dateKey(); // local day, same as Namaz/mission
  const { log, xp } = applyLessonDone(getQaidaLog(), lessonId, today);
  saveQaidaLog(log);
  return xp;
}
