// Self-check for the Parent Dashboard same-device progress summary (Phase 12).
// Run:  node scripts/check-parent-local-progress.mjs
// Prints one line per case and a final PASS/FAIL; exit code 1 on any failure.
//
// Tests the PURE aggregator in src/utils/parentLocalProgress.js: prayer
// counts (today + last 7 days), hifz counts + revision-due (rules reused
// from services/hifzLog.js), ayah bookmark count, and graceful handling of
// empty / corrupt local data.
import { summarizeLocalProgress } from '../src/utils/parentLocalProgress.js';
import { applyStatus, STATUS_LEARNING, STATUS_MEMORIZED } from '../src/services/hifzLog.js';

let failures = 0;
let total = 0;
function check(name, actual, expected) {
  total += 1;
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`}`);
}

const T = '2026-12-12'; // a Saturday
const ALL5 = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

// ── Empty device ─────────────────────────────────────────────────────────────
let s = summarizeLocalProgress({ prayerLog: {}, hifzLog: {}, bookmarks: [], today: T });
check('empty: prayers today 0/5', [s.prayersToday, s.prayersPerDayMax], [0, 5]);
check('empty: last 7 days 0/35', [s.prayersLast7Total, s.prayersLast7Max], [0, 35]);
check('empty: 7 day entries, oldest first, today last', [
  s.last7Days.length, s.last7Days[0].key, s.last7Days[6].key, s.last7Days[6].isToday,
], [7, '2026-12-06', T, true]);
check('empty: hifz 0/38, none learning, none due', [
  s.hifzMemorized, s.hifzTotal, s.hifzLearning, s.revisionDueCount,
], [0, 38, 0, 0]);
check('empty: no bookmarks, hasAnyData false', [s.bookmarksCount, s.hasAnyData], [0, false]);
check('no arguments at all does not crash', summarizeLocalProgress().hasAnyData, false);

// ── Prayers: today full, 7-day window boundary ───────────────────────────────
s = summarizeLocalProgress({
  prayerLog: {
    [T]: ALL5,                    // today: 5
    '2026-12-11': ['Fajr', 'Isha'], // yesterday: 2
    '2026-12-06': ['Fajr'],       // 6 days ago: inside window, 1
    '2026-12-05': ALL5,           // 8th day back: OUTSIDE window, excluded
  },
  hifzLog: {},
  bookmarks: [],
  today: T,
});
check('today full 5/5', s.prayersToday, 5);
check('last 7 total counts only the window (5+2+1)', s.prayersLast7Total, 8);
check('per-day counts oldest→today', s.last7Days.map((d) => d.count), [1, 0, 0, 0, 0, 2, 5]);
check('weekday letters line up (Sun..Sat)', s.last7Days.map((d) => d.weekday).join(''), 'SMTWTFS');
check('hasAnyData true with prayers', s.hasAnyData, true);

s = summarizeLocalProgress({
  prayerLog: { '2026-11-01': ['Fajr'] }, // only old data, outside window
  hifzLog: {}, bookmarks: [], today: T,
});
check('old-only prayers: window is 0 but not "empty device"', [s.prayersLast7Total, s.hasAnyData], [0, true]);

// Duplicates / unknown ids never inflate a day past the real prayers.
s = summarizeLocalProgress({
  prayerLog: { [T]: ['Fajr', 'Fajr', 'Tahajjud', 42, null, 'Isha'] },
  hifzLog: {}, bookmarks: [], today: T,
});
check('duplicate + unknown prayer ids ignored', s.prayersToday, 2);

// ── Hifz counts + revision due (hifzLog rules: first revision +3 days) ──────
let hifzLog = applyStatus({}, 112, STATUS_MEMORIZED, '2026-12-09').log; // due 2026-12-12
hifzLog = applyStatus(hifzLog, 114, STATUS_MEMORIZED, '2026-12-11').log; // due 2026-12-14
hifzLog = applyStatus(hifzLog, 113, STATUS_LEARNING, T).log;
s = summarizeLocalProgress({ prayerLog: {}, hifzLog, bookmarks: [], today: T });
check('hifz memorized 2/38, learning 1', [s.hifzMemorized, s.hifzTotal, s.hifzLearning], [2, 38, 1]);
check('revision due today: Al-Ikhlas only, with name', s.revisionDue, [{ number: 112, name: 'Al-Ikhlas' }]);
check('revisionDueCount matches list', s.revisionDueCount, 1);
s = summarizeLocalProgress({ prayerLog: {}, hifzLog, bookmarks: [], today: '2026-12-20' });
check('overdue stays due, oldest first', s.revisionDue.map((d) => d.number), [112, 114]);

// ── Bookmarks ────────────────────────────────────────────────────────────────
s = summarizeLocalProgress({
  prayerLog: {}, hifzLog: {},
  bookmarks: [{ surahNumber: 112, ayahNumber: 1 }, { surahNumber: 1, ayahNumber: 2 }],
  today: T,
});
check('bookmarks counted from array', s.bookmarksCount, 2);
check('bookmarks alone count as data', s.hasAnyData, true);
check('bookmarks as a plain count also works',
  summarizeLocalProgress({ bookmarks: 3, today: T }).bookmarksCount, 3);

// ── Corrupt input degrades to zeros, never crashes ───────────────────────────
s = summarizeLocalProgress({
  prayerLog: { [T]: 'Fajr', '2026-12-11': null, junk: [1, 2] },
  hifzLog: { 112: null, 113: 'memorized', 999: { status: 'memorized' }, abc: { status: 'learning' } },
  bookmarks: 'not-an-array',
  today: T,
});
check('corrupt prayer days count as 0', [s.prayersToday, s.prayersLast7Total], [0, 0]);
check('corrupt/unknown hifz entries ignored', [s.hifzMemorized, s.hifzLearning, s.revisionDueCount], [0, 0, 0]);
check('corrupt bookmarks count as 0', s.bookmarksCount, 0);
check('all-corrupt device reads as empty', s.hasAnyData, false);
check('null logs do not crash',
  summarizeLocalProgress({ prayerLog: null, hifzLog: null, bookmarks: null, today: T }).hasAnyData, false);
check('array logs do not crash',
  summarizeLocalProgress({ prayerLog: [], hifzLog: [], bookmarks: [null, 'x'], today: T }).bookmarksCount, 0);

console.log(`\n${failures === 0 ? 'ALL PASS' : 'FAILURES'} (${total - failures}/${total})`);
process.exit(failures === 0 ? 0 : 1);
