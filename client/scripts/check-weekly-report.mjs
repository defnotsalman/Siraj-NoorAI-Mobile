// Self-check: weekly parent report (Phase 14). Run: node scripts/check-weekly-report.mjs
import { buildWeeklyReport, last7Keys, weeklyReportText, whatsAppShareUrl } from '../src/services/weeklyReport.js';

let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else { failed += 1; console.error('FAIL:', name); }
};

const keys = last7Keys('2026-12-15');
check('7 keys oldest→today', keys.length === 7 && keys[0] === '2026-12-09' && keys[6] === '2026-12-15');
check('month boundary keys', last7Keys('2026-12-02')[0] === '2026-11-26');

const prayerLog = {};
keys.forEach((k) => { prayerLog[k] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib']; }); // 28
prayerLog['2026-12-01'] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']; // outside week
const missionLog = {};
keys.slice(0, 4).forEach((k) => { missionLog[k] = { xpAwarded: true }; });
const report = buildWeeklyReport({
  todayKey: '2026-12-15',
  prayerLog,
  missionLog,
  qaidaLog: { letters: { a: { learnedAt: '2026-12-15' }, b: { learnedAt: '2026-12-10' }, c: { learnedAt: '2026-12-12' }, d: { learnedAt: '2026-11-01' } } },
  hifzLog: { 112: { status: 'memorized', memorizedAt: '2026-12-14' }, 113: { status: 'learning' } },
  xp: 250,
  streak: 6,
});
check('namaz counted in week only', report.namaz === 28);
check('mission days 4', report.missionDays === 4);
check('qaida new 3, total 4', report.qaidaNew === 3 && report.qaidaTotal === 4);
check('hifz memorized 1, new 1', report.hifzMemorized === 1 && report.hifzNew === 1);
check('all goals met → certificate', report.certificateEarned && report.goalsMet === 3);

const empty = buildWeeklyReport({ todayKey: '2026-12-15' });
check('empty week = zeros, no certificate', empty.namaz === 0 && !empty.certificateEarned);

const text = weeklyReportText(report, 'Ali');
check('text has name + namaz + certificate line', text.includes('Ali') && text.includes('28/35') && text.includes('certificate'));
const url = whatsAppShareUrl(text);
check('wa.me url encoded, no number', url.startsWith('https://wa.me/?text=') && !url.includes(' '));

console.log(`weekly-report checks: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
