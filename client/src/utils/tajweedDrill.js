// ─────────────────────────────────────────────────────────────────────────────
// tajweedDrill.js — "Tajweed Practice" drill logic (Phase 9).
//
// Pure functions only (no React, no storage) so the drill can be unit-tested
// in Node (see client/scripts/check-tajweed-drill.mjs).
//
// Detection is REUSED from the Phase 4 colouriser (utils/tajweedColors.js) —
// nothing is re-implemented here. The four drill rules group the colouriser's
// classes: Qalqalah, Ghunnah, Noon Sakinah (Izhar / Iqlab / Idgham / Ikhfa
// as one kid-level rule) and Madd. Colours match the Phase 4 legend
// (TAJWEED_KID_LEGEND) exactly.
//
// Ayah texts are NEVER written by hand here: the page fetches them from the
// app's own Quran API (the same source as SurahDetails / DailyAyah) and
// analyses them at runtime with the detector, so a round only ever asks
// about a rule that is actually present in that ayah.
// ─────────────────────────────────────────────────────────────────────────────

import { colorizeTajweed, splitAyahWords, firstArabicLetter } from './tajweedColors.js';

export const XP_PER_CORRECT = 2;
export const ROUNDS_PER_SESSION = 5;

// Kid-friendly rule cards. `example.word` is a REAL word taken from the
// curated DailyAyah ayahs, verified by the detector (see the self-check):
//   Qalqalah    — ٱلْقَدْرِ  (Surah Al-Qadr 97:1, the دْ is sakinah)
//   Ghunnah     — إِنَّ      (Surah Al-Asr 103:2, noon with shaddah)
//   Noon Sakinah — ٱلْإِنسَـٰنَ (Surah Al-Asr 103:2, noon sakinah + س = Ikhfa)
//   Madd        — ٱلرَّحْمَـٰنِ (Surah Al-Fatiha 1:1, superscript alif)
export const DRILL_RULES = [
  {
    id: 'qalqalah',
    name: 'Qalqalah',
    color: '#f59e0b',
    className: 'qalaqah',
    question: 'Is ayah mein Qalqalah wala lafz kaun sa hai?',
    kidText: 'ق ط ب ج د — jab in mein se koi harf sakin ho, to awaaz thori si bounce karti hai, jaise ball uchhalti hai! 🔊',
    example: { word: 'ٱلْقَدْرِ', source: 'Surah Al-Qadr • Ayah 1' },
  },
  {
    id: 'ghunnah',
    name: 'Ghunnah',
    color: '#22c55e',
    className: 'ghunnah',
    question: 'Is ayah mein Ghunnah wala lafz kaun sa hai?',
    kidText: 'ن ya م par shaddah ho to awaaz naak se goonjti hai — 2 second tak humm karo! 🎵',
    example: { word: 'إِنَّ', source: 'Surah Al-Asr • Ayah 2' },
  },
  {
    id: 'noonSakinah',
    name: 'Noon Sakinah',
    color: '#a78bfa',
    className: 'izhar',
    question: 'Is ayah mein Noon Sakinah wala lafz kaun sa hai?',
    kidText: 'Noon sakinah ya tanween ke baad agla harf dekho — kabhi chhupao, kabhi milao, kabhi saaf bolo! 🤫',
    subRules: [
      { name: 'Izhar', color: '#a78bfa', kidText: 'Noon saaf bolo 📣' },
      { name: 'Iqlab', color: '#06b6d4', kidText: 'Noon, Meem ban jata hai 🔄' },
      { name: 'Idgham', color: '#10b981', kidText: 'Do harf mil jate hain 🤝' },
      { name: 'Ikhfa', color: '#3b82f6', kidText: 'Noon ko chhupa do 🤫' },
    ],
    example: { word: 'ٱلْإِنسَـٰنَ', source: 'Surah Al-Asr • Ayah 2' },
  },
  {
    id: 'madd',
    name: 'Madd',
    color: '#ef4444',
    className: 'madd',
    question: 'Is ayah mein Madd wala lafz kaun sa hai?',
    kidText: 'Alif, Waw ya Ya ko lamba kheecho — awaaz ko lambi karo, jaise aaa…! 🐍',
    example: { word: 'ٱلرَّحْمَـٰنِ', source: 'Surah Al-Fatiha • Ayah 1' },
  },
];

export function ruleById(id) {
  return DRILL_RULES.find((r) => r.id === id) || null;
}

const NOON_SAKINAH_CLASSES = new Set(['izhar', 'iqlab', 'idgham_ghunnah', 'idgham_wo_ghunnah', 'ikhafa']);

/** Map one colouriser class to a drill rule id (or null when uncoloured). */
export function classToRule(className) {
  if (!className) return null;
  if (className === 'qalaqah') return 'qalqalah';
  if (className === 'ghunnah') return 'ghunnah';
  if (className === 'madd') return 'madd';
  if (NOON_SAKINAH_CLASSES.has(className)) return 'noonSakinah';
  return null;
}

/**
 * Drill rules present in ONE word. `followingLetter` is the first Arabic
 * letter of the next word (needed when a noon sakinah at the end of this
 * word is ruled by the next word's first letter) — same context passing
 * the Phase 4 Tap-a-Word mode uses.
 */
export function getWordRules(wordText, followingLetter) {
  const segments = colorizeTajweed(wordText, { followingLetter: followingLetter || null });
  const rules = new Set();
  for (const seg of segments) {
    const rule = classToRule(seg.className);
    if (rule) rules.add(rule);
  }
  return [...rules];
}

/**
 * Analyse one ayah: [{ word, rules }] — one entry per real word
 * (the trailing ayah-end marker token is dropped, as in splitAyahWords).
 */
export function analyzeAyah(text) {
  const words = splitAyahWords(text).filter((w) => !w.isMarker);
  return words.map((w, i) => {
    const next = words[i + 1];
    return {
      word: w.text,
      rules: getWordRules(w.text, next ? firstArabicLetter(next.text) : null),
    };
  });
}

/** Set of drill rule ids present anywhere in the ayah text. */
export function ayahRules(text) {
  const found = new Set();
  for (const { rules } of analyzeAyah(text)) {
    for (const r of rules) found.add(r);
  }
  return found;
}

function shuffled(array, random) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Build one drill session of `count` rounds from ayahs that already carry
 * their fetched text: [{ surah, ayah, surahName, text }].
 *
 * - Ayahs with NO detectable rule are skipped entirely (e.g. Al-Ikhlas
 *   112:1 / 112:2 have no Qalqalah, Ghunnah, Noon Sakinah or Madd).
 * - The asked rule rotates each round and is only ever a rule the detector
 *   actually found in that round's ayah.
 * - No ayah repeats inside a session while unused ayahs remain.
 * - `correctIndices` lists every word index in the ayah that carries the
 *   asked rule (usually one — a word can carry several rules, so a word
 *   counts for any rule it carries).
 * - `random` is injectable so tests can run deterministically.
 */
export function buildDrillRounds(ayahs, count = ROUNDS_PER_SESSION, random = Math.random) {
  const usable = ayahs
    .map((a) => ({ ...a, words: analyzeAyah(a.text) }))
    .filter((a) => a.words.some((w) => w.rules.length > 0));
  if (usable.length === 0) return [];

  const shuffledAyahs = shuffled(usable, random);
  const ruleOrder = shuffled(DRILL_RULES.map((r) => r.id), random);

  const rounds = [];
  const usedKeys = new Set();
  let cursor = 0;

  for (let i = 0; i < count; i++) {
    const ruleId = ruleOrder[i % ruleOrder.length];
    let picked = null;
    let pickedIdx = -1;
    // Scan forward from the cursor for an UNUSED ayah carrying this rule.
    for (let tries = 0; tries < shuffledAyahs.length; tries++) {
      const idx = (cursor + tries) % shuffledAyahs.length;
      const cand = shuffledAyahs[idx];
      const key = `${cand.surah}:${cand.ayah}`;
      if (!usedKeys.has(key) && cand.words.some((w) => w.rules.includes(ruleId))) {
        picked = cand;
        pickedIdx = idx;
        break;
      }
    }
    // Fallback: every ayah carrying the rule is already used — reuse one
    // rather than dropping the round (only reachable with tiny ayah pools).
    if (!picked) {
      pickedIdx = shuffledAyahs.findIndex((a) => a.words.some((w) => w.rules.includes(ruleId)));
      if (pickedIdx < 0) continue; // no ayah in the pool carries this rule
      picked = shuffledAyahs[pickedIdx];
    }
    cursor = (pickedIdx + 1) % shuffledAyahs.length;
    usedKeys.add(`${picked.surah}:${picked.ayah}`);
    const correctIndices = picked.words
      .map((w, idx) => (w.rules.includes(ruleId) ? idx : -1))
      .filter((idx) => idx >= 0);
    rounds.push({
      surah: picked.surah,
      ayah: picked.ayah,
      surahName: picked.surahName,
      text: picked.text,
      words: picked.words,
      ruleId,
      correctIndices,
    });
  }
  return rounds;
}

// ── Per-round tap state (pure, so the XP guard is testable in Node) ──────────

/** Fresh state for one round. `tried` = wrong words already tapped. */
export function createRoundState(round) {
  return { round, tried: [], answered: false, correctWord: null };
}

/**
 * Handle one word tap. Returns { state, correct, xpAwarded, alreadyAnswered }.
 * - Wrong tap: gentle, no XP, no punishment — the word is just marked tried.
 * - Correct FIRST tap: +XP_PER_CORRECT and the round is answered.
 * - Any tap after the round is answered (or a repeat tap on a tried word):
 *   XP 0 — re-tapping can never farm XP.
 */
export function tapWord(state, wordIndex) {
  if (state.answered) {
    return { state, correct: false, xpAwarded: 0, alreadyAnswered: true };
  }
  if (state.tried.includes(wordIndex)) {
    return { state, correct: false, xpAwarded: 0, alreadyAnswered: false };
  }
  const correct = state.round.correctIndices.includes(wordIndex);
  if (correct) {
    return {
      state: { ...state, answered: true, correctWord: wordIndex },
      correct: true,
      xpAwarded: XP_PER_CORRECT,
      alreadyAnswered: false,
    };
  }
  return {
    state: { ...state, tried: [...state.tried, wordIndex] },
    correct: false,
    xpAwarded: 0,
    alreadyAnswered: false,
  };
}
