import { safeParseObject } from '../utils/safeStorage.js';
// ─────────────────────────────────────────────────────────────────────────────
// prayerLog.js — kids' Namaz (prayer) tracker storage (Phase 8).
//
// Deliberately localStorage-only, like story bookmarks and ayah bookmarks:
// the Phase 2 Supabase migration has not been run on the live project yet,
// so this feature must not depend on any new table. Shape:
//
//   localStorage["prayerLog"] = {
//     "2026-12-07": ["Fajr", "Asr"],   // prayer ids prayed that (local) day
//     ...
//   }
//
// Changes broadcast a `prayerLogUpdated` window event — the same pattern
// ayahBookmarks.js uses with `quranProgressUpdated` — so the Home card and
// the Prayers page stay in sync without a store.
// ─────────────────────────────────────────────────────────────────────────────

export const PRAYERS = [
  { id: 'Fajr', name: 'Fajr', hint: 'Subah honay se pehle' },
  { id: 'Dhuhr', name: 'Dhuhr', hint: 'Dopahar ko' },
  { id: 'Asr', name: 'Asr', hint: 'Teesray pehar ko' },
  { id: 'Maghrib', name: 'Maghrib', hint: 'Sooraj doobtay hi' },
  { id: 'Isha', name: 'Isha', hint: 'Raat ko' },
];

export const PRAYER_LOG_KEY = 'prayerLog';
export const PRAYER_LOG_EVENT = 'prayerLogUpdated';

/** Local (not UTC) date key — a child's prayer day is their own day. */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPrayerLog() {
  try {
    const parsed = safeParseObject(PRAYER_LOG_KEY);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePrayerLog(log) {
  try {
    localStorage.setItem(PRAYER_LOG_KEY, JSON.stringify(log));
  } catch {
    /* storage full/blocked — tracker simply won't persist */
  }
  window.dispatchEvent(new Event(PRAYER_LOG_EVENT));
}

/** Prayer ids recorded for one day (default today). */
export function getDayPrayers(key = dateKey()) {
  const day = getPrayerLog()[key];
  return Array.isArray(day) ? day : [];
}

export function isPrayerDone(prayerId, key = dateKey()) {
  return getDayPrayers(key).includes(prayerId);
}

/**
 * Toggle one prayer for a day. Returns { done, firstTime } — `done` is the
 * new state, `firstTime` is true only when this check is the first time the
 * prayer was ever checked for that day (callers award XP only then, so
 * un-checking and re-checking can't farm XP).
 */
const firstCheckKey = (key, prayerId) => `prayerXpAwarded_${key}_${prayerId}`;

export function togglePrayer(prayerId, key = dateKey()) {
  const log = getPrayerLog();
  const day = Array.isArray(log[key]) ? [...log[key]] : [];
  const idx = day.indexOf(prayerId);
  let done;
  if (idx >= 0) {
    day.splice(idx, 1);
    done = false;
  } else {
    day.push(prayerId);
    done = true;
  }
  log[key] = day;
  savePrayerLog(log);

  let firstTime = false;
  if (done) {
    try {
      if (!localStorage.getItem(firstCheckKey(key, prayerId))) {
        localStorage.setItem(firstCheckKey(key, prayerId), '1');
        firstTime = true;
      }
    } catch {
      firstTime = true;
    }
  }
  return { done, firstTime };
}

/** Last 7 days (oldest → today) with per-day counts, for the weekly view. */
export function getLast7Days() {
  const log = getPrayerLog();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    const count = Array.isArray(log[key]) ? log[key].length : 0;
    days.push({
      key,
      count,
      isToday: i === 0,
      weekday: 'SMTWTFS'[d.getDay()], // single-letter day label for kids
      dayOfMonth: d.getDate(),
    });
  }
  return days;
}

/** Gentle encouragement line for a given number of prayers done today. */
export function encouragementFor(count) {
  if (count >= 5) return 'SubhanAllah! Aaj ki saari namazain mukammal — tum superstar ho! 🏆';
  if (count >= 3) return 'MashAllah! Bas thori si aur — tum kar sakte ho.';
  if (count >= 1) return 'Bohat khoob! Aagay barhte raho, har namaz ek sitara hai ⭐';
  return 'Aik namaz se shuru karo — Allah ko har chhoti koshish bohat pasand hai 🌱';
}
