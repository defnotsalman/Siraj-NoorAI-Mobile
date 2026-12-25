import { dateKey } from './prayerLog.js';

// ─────────────────────────────────────────────────────────────────────────────
// trustPack.js — parent trust controls (Phase 14 quick win), all on-device:
//   • Parent PIN (4 digits, stored only as salted SHA-256 hash) gating the
//     Parent Dashboard + Settings
//   • Daily time limit with gentle lock screen (parent PIN unlocks +30 min)
//   • Qaida letter autoplay sound toggle (app has NO background music or
//     sound effects — checked 2026-12-15; tapped learning audio stays)
// Pure helpers (pin format, limit math) are Node-tested in
// scripts/check-trust-pack.mjs.
// ─────────────────────────────────────────────────────────────────────────────

const PIN_KEY = 'parentPinHash';
const LIMIT_KEY = 'dailyTimeLimitMin';
const USAGE_KEY = 'dailyUsageSec';
const BONUS_KEY = 'dailyTimeBonusMin';
const AUTOPLAY_KEY = 'qaidaAutoplaySound';
export const TRUST_EVENT = 'trustPackUpdated';
const SESSION_UNLOCK_KEY = 'parentUnlockedSession';

export function isValidPin(pin) {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

async function hashPin(pin, salt) {
  const data = new TextEncoder().encode(`siraaj:${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function emit() {
  try { window.dispatchEvent(new Event(TRUST_EVENT)); } catch { /* node */ }
}

export function hasParentPin() {
  try { return Boolean(localStorage.getItem(PIN_KEY)); } catch { return false; }
}

export async function setParentPin(pin) {
  if (!isValidPin(pin)) return false;
  const salt = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const hash = await hashPin(pin, salt);
  localStorage.setItem(PIN_KEY, `${salt}:${hash}`);
  sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
  emit();
  return true;
}

export async function verifyParentPin(pin) {
  try {
    const stored = localStorage.getItem(PIN_KEY);
    if (!stored || !isValidPin(pin)) return false;
    const [salt, hash] = stored.split(':');
    return (await hashPin(pin, salt)) === hash;
  } catch {
    return false;
  }
}

export function removeParentPin() {
  try {
    localStorage.removeItem(PIN_KEY);
    sessionStorage.removeItem(SESSION_UNLOCK_KEY);
  } catch { /* ignore */ }
  emit();
}

export function isParentUnlocked() {
  if (!hasParentPin()) return true;
  try { return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1'; } catch { return false; }
}

export function markParentUnlocked() {
  try { sessionStorage.setItem(SESSION_UNLOCK_KEY, '1'); } catch { /* ignore */ }
}

// ── Daily time limit ─────────────────────────────────────────────────────────

export function getTimeLimitMin() {
  try { return Number(localStorage.getItem(LIMIT_KEY) || 0); } catch { return 0; }
}

export function setTimeLimitMin(min) {
  try {
    if (!min) localStorage.removeItem(LIMIT_KEY);
    else localStorage.setItem(LIMIT_KEY, String(min));
  } catch { /* ignore */ }
  emit();
}

function readDayMap(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getUsageSec(todayKey = dateKey()) {
  return Number(readDayMap(USAGE_KEY)[todayKey] || 0);
}

export function addUsageSec(seconds, todayKey = dateKey()) {
  try {
    const map = readDayMap(USAGE_KEY);
    map[todayKey] = Number(map[todayKey] || 0) + seconds;
    // keep only the last 14 days
    Object.keys(map).sort().slice(0, -14).forEach((k) => delete map[k]);
    localStorage.setItem(USAGE_KEY, JSON.stringify(map));
    return map[todayKey];
  } catch {
    return 0;
  }
}

export function getBonusMin(todayKey = dateKey()) {
  return Number(readDayMap(BONUS_KEY)[todayKey] || 0);
}

export function addBonusMin(minutes, todayKey = dateKey()) {
  try {
    const map = readDayMap(BONUS_KEY);
    map[todayKey] = Number(map[todayKey] || 0) + minutes;
    localStorage.setItem(BONUS_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
  emit();
}

/** Pure: has today's usage reached limit (+ parent-granted bonus)? */
export function isLimitReached({ limitMin, usageSec, bonusMin = 0 }) {
  if (!limitMin || limitMin <= 0) return false;
  return usageSec >= (limitMin + bonusMin) * 60;
}

// ── Qaida autoplay sound ─────────────────────────────────────────────────────

export function getQaidaAutoplay() {
  try { return localStorage.getItem(AUTOPLAY_KEY) !== 'off'; } catch { return true; }
}

export function setQaidaAutoplay(on) {
  try { localStorage.setItem(AUTOPLAY_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
  emit();
}

// ── Voice consent / deletion flags (parent-controlled) ──────────────────
// consent: '1' parent said yes, '0' parent said no, null = not asked yet.
// Recording is blocked only on an explicit '0' so existing families are
// not locked out before a parent has seen the toggle in Settings.
const VOICE_CONSENT_KEY = 'siraaj_voice_consent';
const VOICE_DELETE_KEY = 'siraaj_voice_delete_requested_at';
export function getVoiceConsent() {
  try { const v = localStorage.getItem(VOICE_CONSENT_KEY); return v === null ? null : v === '1'; }
  catch { return null; }
}
export function setVoiceConsent(on) {
  try { localStorage.setItem(VOICE_CONSENT_KEY, on ? '1' : '0'); } catch { /* ignore */ }
  emit();
}
export function requestVoiceDeletion() {
  // Clears every on-device voice/recitation trace we control and stamps
  // the request so a future server delete can honour it.
  try {
    Object.keys(localStorage)
      .filter((k) => /recitation|mistake|masteredAyahs/i.test(k))
      .forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(VOICE_DELETE_KEY, new Date().toISOString());
  } catch { /* ignore */ }
  emit();
}
export function getVoiceDeleteRequestedAt() {
  try { return localStorage.getItem(VOICE_DELETE_KEY); } catch { return null; }
}
