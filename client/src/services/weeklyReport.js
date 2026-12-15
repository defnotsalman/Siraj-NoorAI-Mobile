import { addDays } from './hifzLog.js';

// ─────────────────────────────────────────────────────────────────────────────
// weeklyReport.js — weekly parent summary (Phase 14 quick win).
// Pure aggregation over the same on-device logs the Parent Dashboard already
// reads (Namaz, Hifz, Qaida, daily mission) + profile XP/streak passed in.
// Sharing is a wa.me link the parent taps themselves — nothing is sent
// automatically and no phone number is collected or stored.
// ─────────────────────────────────────────────────────────────────────────────

export const WEEKLY_GOALS = [
  { id: 'missionDays', label: 'Mission mukammal din', target: 4, unit: 'din' },
  { id: 'namaz', label: 'Namazain', target: 20, unit: 'namazain' },
  { id: 'qaidaNew', label: 'Naye Qaida haroof', target: 3, unit: 'haroof' },
];

/** Last 7 local day keys ending todayKey, oldest first. */
export function last7Keys(todayKey) {
  return Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));
}

/**
 * Pure weekly summary. Inputs are plain log objects:
 * prayerLog {key:[ids]}, missionLog {key:{xpAwarded}}, qaidaLog
 * {letters:{x:{learnedAt}}}, hifzLog {num:{status, memorizedAt}}.
 */
export function buildWeeklyReport({ todayKey, prayerLog = {}, missionLog = {}, qaidaLog = {}, hifzLog = {}, xp = 0, streak = 0 }) {
  const keys = last7Keys(todayKey);
  const inWeek = new Set(keys);

  const namaz = keys.reduce((n, k) => n + (Array.isArray(prayerLog[k]) ? new Set(prayerLog[k]).size : 0), 0);
  const missionDays = keys.filter((k) => missionLog[k]?.xpAwarded).length;
  const qaidaNew = Object.values(qaidaLog.letters || {}).filter((l) => inWeek.has(l?.learnedAt)).length;
  const qaidaTotal = Object.keys(qaidaLog.letters || {}).length;
  const hifzEntries = Object.values(hifzLog || {});
  const hifzMemorized = hifzEntries.filter((e) => e?.status === 'memorized').length;
  const hifzNew = hifzEntries.filter((e) => inWeek.has(e?.memorizedAt)).length;

  const values = { missionDays, namaz, qaidaNew };
  const goals = WEEKLY_GOALS.map((g) => ({ ...g, value: values[g.id], met: values[g.id] >= g.target }));

  return {
    fromKey: keys[0],
    toKey: keys[6],
    namaz,
    namazMax: 35,
    missionDays,
    qaidaNew,
    qaidaTotal,
    hifzMemorized,
    hifzNew,
    xp,
    streak,
    goals,
    goalsMet: goals.filter((g) => g.met).length,
    certificateEarned: goals.every((g) => g.met),
  };
}

/** Roman Urdu WhatsApp-ready summary text (parent taps share themselves). */
export function weeklyReportText(report, childName = 'Bacha') {
  const lines = [
    `Assalamu Alaikum! SIRAAJ weekly report — ${childName}`,
    `Hafta: ${report.fromKey} se ${report.toKey}`,
    `• Namazain: ${report.namaz}/${report.namazMax}`,
    `• Roz ka mission mukammal: ${report.missionDays}/7 din`,
    `• Naye Qaida haroof: ${report.qaidaNew} (kul ${report.qaidaTotal})`,
    `• Hifz: ${report.hifzMemorized} suratain yaad${report.hifzNew ? `, is haftay ${report.hifzNew} nayi` : ''}`,
    `• XP: ${report.xp} | Streak: ${report.streak} din`,
  ];
  if (report.certificateEarned) lines.push('MashAllah! Is haftay ke saaray goals pure — certificate mil gaya!');
  lines.push('— SIRAAJ app se bheja gaya');
  return lines.join('\n');
}

/** wa.me share-intent URL (no number — parent picks the chat themselves). */
export function whatsAppShareUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
