// Self-check for the Tajweed Practice drill logic (Phase 9).
// Run:  node scripts/check-tajweed-drill.mjs
// Prints one line per case and a final PASS/FAIL; exit code 1 on any failure.
//
// ARABIC SOURCE: the ayah texts below are copied VERBATIM from Quran.com
// API v4 `text_uthmani` responses (fetched 2026-12-07) — the same source the
// app's own Quran data is built from. Nothing here was hand-written. At
// runtime the page fetches the same texts from the app's own Quran API and
// re-verifies every rule with the detector, so the drill never depends on
// these fixtures being exactly what the server serves.
import {
  DRILL_RULES,
  ROUNDS_PER_SESSION,
  XP_PER_CORRECT,
  analyzeAyah,
  ayahRules,
  buildDrillRounds,
  createRoundState,
  getWordRules,
  ruleById,
  tapWord,
} from '../src/utils/tajweedDrill.js';
import { DRILL_AYAHS, DRILL_POOL_SIZE } from '../src/data/drillAyahs.js';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`}`);
}
function checkTrue(name, cond, extra = '') {
  if (!cond) failures += 1;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` — ${extra}`}`);
}

// Deterministic pseudo-random so the session build is reproducible here.
function seededRandom(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const AYAHS = [
  { surah: 1, ayah: 1, surahName: 'Al-Fatiha', text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ' },
  { surah: 1, ayah: 2, surahName: 'Al-Fatiha', text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ' },
  { surah: 1, ayah: 5, surahName: 'Al-Fatiha', text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
  { surah: 112, ayah: 1, surahName: 'Al-Ikhlas', text: ' قُلْ هُوَ ٱللَّهُ أَحَدٌ' },
  { surah: 112, ayah: 2, surahName: 'Al-Ikhlas', text: 'ٱللَّهُ ٱلصَّمَدُ' },
  { surah: 103, ayah: 2, surahName: 'Al-Asr', text: 'إِنَّ ٱلْإِنسَـٰنَ لَفِى خُسْرٍ' },
  { surah: 103, ayah: 3, surahName: 'Al-Asr', text: 'إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّـٰلِحَـٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ' },
  { surah: 108, ayah: 1, surahName: 'Al-Kawthar', text: ' إِنَّآ أَعْطَيْنَـٰكَ ٱلْكَوْثَرَ' },
  { surah: 108, ayah: 2, surahName: 'Al-Kawthar', text: 'فَصَلِّ لِرَبِّكَ وَٱنْحَرْ' },
  { surah: 97, ayah: 1, surahName: 'Al-Qadr', text: 'إِنَّآ أَنزَلْنَـٰهُ فِى لَيْلَةِ ٱلْقَدْرِ' },
  { surah: 113, ayah: 1, surahName: 'Al-Falaq', text: ' قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ' },
  { surah: 114, ayah: 1, surahName: 'An-Nas', text: ' قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ' },
  { surah: 110, ayah: 1, surahName: 'An-Nasr', text: ' إِذَا جَآءَ نَصْرُ ٱللَّهِ وَٱلْفَتْحُ' },
  { surah: 105, ayah: 1, surahName: 'Al-Fil', text: ' أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَـٰبِ ٱلْفِيلِ' },
];

const findWord = (ayahKey, word) => {
  const entry = AYAHS.find((a) => `${a.surah}:${a.ayah}` === ayahKey);
  return analyzeAyah(entry.text).find((w) => w.word === word);
};

// ── 1. Detector finds the expected rule-words in the curated ayahs ─────────
check('97:1 Al-Qadr carries qalqalah', findWord('97:1', 'ٱلْقَدْرِ').rules.includes('qalqalah'), true);
check('103:3 Al-Sabr carries qalqalah', findWord('103:3', 'بِٱلصَّبْرِ').rules.includes('qalqalah'), true);
check('103:2 Inna carries ghunnah', findWord('103:2', 'إِنَّ').rules.includes('ghunnah'), true);
check('114:1 An-Naas carries ghunnah', findWord('114:1', 'ٱلنَّاسِ').rules.includes('ghunnah'), true);
check('103:2 Al-Insan carries noonSakinah (ikhfa)', findWord('103:2', 'ٱلْإِنسَـٰنَ').rules.includes('noonSakinah'), true);
check('108:2 Wan-har carries noonSakinah (izhar)', findWord('108:2', 'وَٱنْحَرْ').rules.includes('noonSakinah'), true);
check('1:1 Ar-Rahman carries madd', findWord('1:1', 'ٱلرَّحْمَـٰنِ').rules.includes('madd'), true);
check('1:5 Iyyaka carries madd', findWord('1:5', 'إِيَّاكَ').rules.includes('madd'), true);
// Qul is NOT qalqalah (its qaf carries a vowel) — the detector must not over-fire.
check('112:1 Qul is NOT qalqalah', findWord('112:1', 'قُلْ').rules.includes('qalqalah'), false);

// ── 2. Ayahs with no detectable rule are recognised as rule-less ────────────
check('112:1 has no rules at all', [...ayahRules(AYAHS[3].text)], []);
check('112:2 has no rules at all', [...ayahRules(AYAHS[4].text)], []);
check('buildDrillRounds on rule-less ayahs only → no rounds', buildDrillRounds(AYAHS.slice(3, 5), 5, seededRandom()), []);

// ── 3. Every Seekho example word really carries its rule ────────────────────
for (const rule of DRILL_RULES) {
  check(
    `Seekho example for ${rule.name} carries its rule`,
    getWordRules(rule.example.word, null).includes(rule.id),
    true,
  );
}

// ── 4. Session build: 5 rounds, only present rules, no repeats ──────────────
const rounds = buildDrillRounds(AYAHS, ROUNDS_PER_SESSION, seededRandom());
check('session has 5 rounds', rounds.length, 5);
checkTrue(
  'every round asks only about a rule present in its ayah',
  rounds.every((r) => r.correctIndices.length > 0 && r.correctIndices.every((i) => r.words[i].rules.includes(r.ruleId))),
  JSON.stringify(rounds.map((r) => ({ ayah: `${r.surah}:${r.ayah}`, rule: r.ruleId, correct: r.correctIndices }))),
);
checkTrue(
  'no ayah repeats inside a session',
  new Set(rounds.map((r) => `${r.surah}:${r.ayah}`)).size === rounds.length,
  rounds.map((r) => `${r.surah}:${r.ayah}`).join(', '),
);
checkTrue(
  'no two consecutive rounds ask the same rule',
  rounds.every((r, i) => i === 0 || r.ruleId !== rounds[i - 1].ruleId),
  rounds.map((r) => r.ruleId).join(', '),
);
checkTrue(
  'session covers at least 3 different rules',
  new Set(rounds.map((r) => r.ruleId)).size >= 3,
  rounds.map((r) => r.ruleId).join(', '),
);
checkTrue(
  'every round rule resolves to a known rule card',
  rounds.every((r) => ruleById(r.ruleId) !== null),
);
check('XP per correct answer is 2', XP_PER_CORRECT, 2);

// ── 5. Tap / XP guard: wrong taps never award XP, re-taps never farm ───────
const sampleRound = rounds[0];
const correctIdx = sampleRound.correctIndices[0];
const wrongIdx = sampleRound.words.findIndex((w, i) => !sampleRound.correctIndices.includes(i));

let st = createRoundState(sampleRound);
let res = tapWord(st, wrongIdx);
check('wrong tap awards 0 XP', res.xpAwarded, 0);
check('wrong tap leaves round unanswered', res.state.answered, false);
st = res.state;
res = tapWord(st, wrongIdx);
check('re-tapping the same wrong word awards 0 XP', res.xpAwarded, 0);
st = res.state;
res = tapWord(st, correctIdx);
check('correct tap after a wrong tap awards +2 XP', res.xpAwarded, 2);
check('correct tap marks round answered', res.state.answered, true);
st = res.state;
res = tapWord(st, correctIdx);
check('tap after answering awards 0 XP (no farming)', res.xpAwarded, 0);

let st2 = createRoundState(sampleRound);
res = tapWord(st2, correctIdx);
check('correct first tap awards +2 XP', res.xpAwarded, 2);
check('correct first tap answers the round', res.state.answered, true);

// ── 6. Phase 10 drill pool: 72 ayahs, unique, in scope, all fixtures ruleful
check('drill pool has 72 ayahs', DRILL_POOL_SIZE, 72);
check('drill pool length matches DRILL_AYAHS', DRILL_AYAHS.length, 72);
checkTrue(
  'every drill-pool entry is unique (surah:ayah)',
  new Set(DRILL_AYAHS.map((a) => `${a.surah}:${a.ayah}`)).size === DRILL_AYAHS.length,
);
checkTrue(
  'every drill-pool surah is Al-Fatiha (1) or Juz Amma (78–114)',
  DRILL_AYAHS.every((a) => a.surah === 1 || (a.surah >= 78 && a.surah <= 114)),
);
checkTrue(
  'every drill-pool ayah number is positive with a surah name',
  DRILL_AYAHS.every((a) => Number.isInteger(a.ayah) && a.ayah >= 1 && typeof a.surahName === 'string' && a.surahName.length > 0),
);
checkTrue(
  'drill pool covers at least 25 surahs',
  new Set(DRILL_AYAHS.map((a) => a.surah)).size >= 25,
  `covers ${new Set(DRILL_AYAHS.map((a) => a.surah)).size}`,
);
// Every pool entry that also appears in the verbatim fixtures must carry a
// detectable rule (the full 72 were detector-verified offline at pool build
// time against the app's own Quran data — see data/drillAyahs.js header).
for (const entry of DRILL_AYAHS) {
  const fixture = AYAHS.find((a) => a.surah === entry.surah && a.ayah === entry.ayah);
  if (fixture) {
    checkTrue(
      `pool ayah ${entry.surah}:${entry.ayah} carries a detectable rule`,
      ayahRules(fixture.text).size > 0,
    );
  }
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
