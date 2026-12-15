// Self-check: Phase 14 "Aaj ke 5 Minute" mission + streak freeze date logic.
// Run: node scripts/check-daily-mission.mjs
import {
  MISSION_XP,
  applyDuaRead,
  claimMissionXp,
  computeMission,
} from '../src/services/dailyMission.js';
import { computeStreak, dayGap } from '../src/utils/streakLogic.js';

let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.error('FAIL:', name);
  }
};

const TODAY = '2026-12-15';

// ── Mission signals ──────────────────────────────────────────────────────────
const empty = computeMission({ todayKey: TODAY });
check('empty day = 0/4', empty.doneCount === 0 && empty.total === 4 && !empty.complete);

const full = computeMission({
  todayKey: TODAY,
  missionDay: { duaRead: true },
  prayerDay: ['Fajr'],
  qaidaLog: { letters: { 'ب': { learnedAt: TODAY } }, lessons: {} },
  quizRecords: [{ date: `${TODAY}T10:00:00.000Z` }],
});
check('all real signals = 4/4 complete', full.doneCount === 4 && full.complete);

const stale = computeMission({
  todayKey: TODAY,
  missionDay: {},
  prayerDay: [],
  qaidaLog: { letters: { 'ب': { learnedAt: '2026-12-14' } }, lessons: { harakat: { doneAt: '2026-12-01' } } },
  quizRecords: [{ date: '2026-12-14T10:00:00.000Z' }, { date: 'not-a-date' }, {}],
});
check('yesterday signals do not count today', stale.doneCount === 0);

const lessonToday = computeMission({
  todayKey: TODAY,
  qaidaLog: { letters: {}, lessons: { harakat: { doneAt: TODAY } } },
});
check('qaida lesson done today counts', lessonToday.tasks.find((t) => t.id === 'qaida').done);

// ── Dua marker + XP anti-farming ─────────────────────────────────────────────
let log = applyDuaRead({}, TODAY);
check('dua marker set for today only', log[TODAY].duaRead === true && !log['2026-12-14']);
const claim1 = claimMissionXp(log, TODAY, true);
check('first complete claim awards XP', claim1.xp === MISSION_XP);
const claim2 = claimMissionXp(claim1.log, TODAY, true);
check('second claim same day awards 0 (anti-farming)', claim2.xp === 0);
const claimIncomplete = claimMissionXp({}, TODAY, false);
check('incomplete mission awards 0', claimIncomplete.xp === 0);
const claimNextDay = claimMissionXp(claim1.log, '2026-12-16', true);
check('next day can claim again', claimNextDay.xp === MISSION_XP);

// ── Streak freeze date logic ─────────────────────────────────────────────────
check('dayGap yesterday→today = 1', dayGap('2026-12-14', TODAY) === 1);
check('dayGap across month = 1', dayGap('2026-11-30', '2026-12-01') === 1);
check('dayGap bad input = null', dayGap('x', TODAY) === null);

const sameDay = computeStreak({ lastActive: TODAY, today: TODAY, currentStreak: 5, freezes: 1 });
check('same day: no double count', sameDay.streak === 5 && !sameDay.changed && !sameDay.freezeUsed);

const nextDay = computeStreak({ lastActive: '2026-12-14', today: TODAY, currentStreak: 5, freezes: 1 });
check('next day: streak +1, freeze kept', nextDay.streak === 6 && nextDay.freezes === 1 && !nextDay.freezeUsed);

const missOne = computeStreak({ lastActive: '2026-12-13', today: TODAY, currentStreak: 5, freezes: 1 });
check('miss 1 day: freeze consumed, streak survives +1', missOne.streak === 6 && missOne.freezes === 0 && missOne.freezeUsed);

const missOneNoFreeze = computeStreak({ lastActive: '2026-12-13', today: TODAY, currentStreak: 5, freezes: 0 });
check('miss 1 day, no freeze: reset to 1', missOneNoFreeze.streak === 1 && !missOneNoFreeze.freezeUsed);

const missTwo = computeStreak({ lastActive: '2026-12-12', today: TODAY, currentStreak: 5, freezes: 1 });
check('miss 2 days: reset even with freeze', missTwo.streak === 1 && missTwo.freezes === 1);

const refill = computeStreak({ lastActive: '2026-12-14', today: TODAY, currentStreak: 6, freezes: 0 });
check('reaching 7-day streak refills freeze', refill.streak === 7 && refill.freezes === 1);

const refillAfterUse = computeStreak({ lastActive: '2026-12-13', today: TODAY, currentStreak: 6, freezes: 1 });
check('freeze use landing on day 7 refills', refillAfterUse.streak === 7 && refillAfterUse.freezeUsed && refillAfterUse.freezes === 1);

const firstEver = computeStreak({ lastActive: null, today: TODAY, currentStreak: 0, freezes: 1 });
check('first activity starts at 1', firstEver.streak === 1 && firstEver.changed);

console.log(`daily-mission checks: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
