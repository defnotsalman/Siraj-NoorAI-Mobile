// Self-check for the Hifz Tracker logic (Phase 11).
// Run:  node scripts/check-hifz-log.mjs
// Prints one line per case and a final PASS/FAIL; exit code 1 on any failure.
//
// Tests the PURE functions in src/services/hifzLog.js (no localStorage /
// window needed) plus the generated surah list in src/data/hifzSurahs.js
// (38 surahs: 1 + 78–114, names taken from the app's own Quran data).
import {
  FIRST_REVISION_DAYS,
  REVISION_INTERVAL_DAYS,
  STATUS_LEARNING,
  STATUS_MEMORIZED,
  STATUS_NOT_STARTED,
  addDays,
  applyRevision,
  applyStatus,
  dueSurahNumbers,
  hifzCounts,
  statusOf,
} from '../src/services/hifzLog.js';
import { HIFZ_SURAHS, HIFZ_TOTAL } from '../src/data/hifzSurahs.js';

let failures = 0;
let total = 0;
function check(name, actual, expected) {
  total += 1;
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`}`);
}

// ── Surah list ───────────────────────────────────────────────────────────────
check('surah list has 38 entries', HIFZ_TOTAL, 38);
check('first surah is 1 (Al-Fatiha scope start)', HIFZ_SURAHS[0].number, 1);
check('Juz Amma runs 78..114', [HIFZ_SURAHS[1].number, HIFZ_SURAHS[37].number], [78, 114]);
check(
  'numbers are exactly 1 + 78..114, unique, in order',
  HIFZ_SURAHS.map((s) => s.number),
  [1, ...Array.from({ length: 37 }, (_, i) => 78 + i)]
);
check('every surah has a name and ayah count', HIFZ_SURAHS.every((s) => s.name && s.ayahs > 0), true);

// ── Date arithmetic ──────────────────────────────────────────────────────────
check('addDays +3', addDays('2026-12-11', 3), '2026-12-14');
check('addDays +7 across month', addDays('2026-12-28', 7), '2027-01-04');
check('addDays across leap Feb', addDays('2028-02-27', 3), '2028-03-01');
check('revision constants are 3 then 7', [FIRST_REVISION_DAYS, REVISION_INTERVAL_DAYS], [3, 7]);

// ── Status transitions ───────────────────────────────────────────────────────
const T = '2026-12-11';
let r = applyStatus({}, 112, STATUS_LEARNING, T);
check('not-started -> learning', statusOf(r.log, 112), STATUS_LEARNING);
check('learning awards no XP flag', r.firstMemorized, false);

r = applyStatus(r.log, 112, STATUS_MEMORIZED, T);
check('learning -> memorized', statusOf(r.log, 112), STATUS_MEMORIZED);
check('first memorized flagged for XP', r.firstMemorized, true);
check('memorizedAt recorded', r.log['112'].memorizedAt, T);
check('first revision due in 3 days', r.log['112'].nextRevisionAt, '2026-12-14');

const memorizedLog = r.log;
r = applyStatus(memorizedLog, 112, STATUS_MEMORIZED, '2026-12-12');
check('re-tapping memorized keeps schedule', r.log['112'].nextRevisionAt, '2026-12-14');
check('re-tapping memorized does not re-award XP', r.firstMemorized, false);

r = applyStatus(memorizedLog, 112, STATUS_LEARNING, '2026-12-12');
check('memorized -> learning clears schedule', r.log['112'].nextRevisionAt, undefined);
r = applyStatus(r.log, 112, STATUS_MEMORIZED, '2026-12-20');
check('re-memorized restarts 3-day clock', r.log['112'].nextRevisionAt, '2026-12-23');
check('re-memorized does NOT re-award XP (anti-farming)', r.firstMemorized, false);

r = applyStatus(memorizedLog, 112, STATUS_NOT_STARTED, T);
check('memorized -> not-started', statusOf(r.log, 112), STATUS_NOT_STARTED);
r = applyStatus(r.log, 112, STATUS_MEMORIZED, '2026-12-25');
check('memorize after reset still no second XP', r.firstMemorized, false);

const untouched = { 113: { status: STATUS_LEARNING } };
applyStatus(untouched, 114, STATUS_MEMORIZED, T);
check('applyStatus does not mutate input log', untouched, { 113: { status: STATUS_LEARNING } });

// ── Revision due logic ───────────────────────────────────────────────────────
let log = applyStatus({}, 112, STATUS_MEMORIZED, T).log; // due 2026-12-14
log = applyStatus(log, 114, STATUS_MEMORIZED, '2026-12-09').log; // due 2026-12-12
log = applyStatus(log, 113, STATUS_LEARNING, T).log;
check('nothing due before first due date', dueSurahNumbers(log, '2026-12-11'), []);
check('due on the exact day', dueSurahNumbers(log, '2026-12-12'), [114]);
check('overdue stays due, oldest first', dueSurahNumbers(log, '2026-12-20'), [114, 112]);
check('learning surah never due', dueSurahNumbers(log, '2027-06-01').includes(113), false);

let rev = applyRevision(log, 114, '2026-12-12');
check('revision marked', rev.revised, true);
check('next revision 7 days after revision', rev.log['114'].nextRevisionAt, '2026-12-19');
check('revision counted', rev.log['114'].revisions, 1);
check('lastRevisionAt recorded', rev.log['114'].lastRevisionAt, '2026-12-12');
check('revised surah no longer due that day', dueSurahNumbers(rev.log, '2026-12-12'), []);
rev = applyRevision(rev.log, 114, '2026-12-19');
check('second revision pushes another 7 days', rev.log['114'].nextRevisionAt, '2026-12-26');
check('revision on learning surah is a no-op', applyRevision(log, 113, T).revised, false);
check('revision on unknown surah is a no-op', applyRevision(log, 78, T).revised, false);

// ── Counts ───────────────────────────────────────────────────────────────────
check('counts over full list', hifzCounts(log, HIFZ_SURAHS, '2026-12-12'), {
  memorized: 2,
  learning: 1,
  notStarted: 35,
  dueToday: 1,
});
check('empty log counts', hifzCounts({}, HIFZ_SURAHS, T), {
  memorized: 0,
  learning: 0,
  notStarted: 38,
  dueToday: 0,
});

console.log(`\n${failures === 0 ? 'ALL PASS' : 'FAILURES'} (${total - failures}/${total})`);
process.exit(failures === 0 ? 0 : 1);
