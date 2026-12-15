import { safeParseArray } from '../utils/safeStorage.js';

// ─────────────────────────────────────────────────────────────────────────────
// mistakeNotebook.js — "Galtiyon ki Copy" (Phase 14 quick win).
//
// Groups real recitation mistakes by Tajweed rule. Sources, in order:
//   1. Supabase recitation_mistakes (services/recitationHistory.js)
//   2. Same-phone local copy written by saveRecitationAttempt (below) —
//      works even while the Supabase migration is still pending.
// No voice recordings are stored anywhere in the app, so there is NO
// hear-yourself replay here — the notebook shows rule, word, count and a
// targeted drill link instead of faking audio.
// ─────────────────────────────────────────────────────────────────────────────

export const LOCAL_MISTAKES_KEY = 'mistakeNotebookLocal';
const LOCAL_CAP = 200;

export const RULE_INFO = {
  qalqalah: { name: 'Qalqalah', kidText: 'Qutb Jadd haroof par halki si goonj wali awaaz' },
  ghunnah: { name: 'Ghunnah', kidText: 'Naak se 2 counts ki goonj' },
  madd: { name: 'Madd', kidText: 'Lambi awaaz ko sahi lambai tak kheenchna' },
  noonSakinah: { name: 'Noon Sakinah ke qawaid', kidText: 'Ikhfa, Idgham aur Izhar ki pehchan' },
  makhraj: { name: 'Makhraj', kidText: 'Harf munh ki sahi jagah se nikalna' },
  missed: { name: 'Chhoota hua lafz', kidText: 'Koi lafz reh gaya — ahista aur dekh kar parho' },
  other: { name: 'Aam galtiyan', kidText: 'In alfaaz ki dobara mashq karo' },
};

/** Map a stored mistake issue string to a Tajweed rule bucket. */
export function ruleForIssue(issue) {
  const s = String(issue || '').toLowerCase();
  if (s.includes('qalqalah')) return 'qalqalah';
  if (s.includes('ghunnah')) return 'ghunnah';
  if (s.includes('madd') || s.includes('elongat') || s.includes('stretch')) return 'madd';
  if (s.includes('noon') || s.includes('ikhfa') || s.includes('idgham') || s.includes('izhar') || s.includes('iqlab')) return 'noonSakinah';
  if (s.includes('makhraj') || s.includes('pronunc') || s.includes('articulation') || s.includes('letter')) return 'makhraj';
  if (s.includes('miss') || s.includes('skip') || s.includes('omit') || s.includes('missing')) return 'missed';
  return 'other';
}

/**
 * Pure grouping: rows [{word, issue, letter, note, surah_number/ayah_number
 * or surah/ayah, created_at/date}] → [{rule, name, kidText, count, words}]
 * sorted by count desc; words de-duplicated by word+letter, newest kept.
 */
export function groupMistakes(rows) {
  const groups = new Map();
  for (const row of rows || []) {
    if (!row || !row.word) continue;
    const rule = ruleForIssue(row.issue);
    if (!groups.has(rule)) groups.set(rule, { rule, ...RULE_INFO[rule], count: 0, words: [], seen: new Set() });
    const g = groups.get(rule);
    g.count += 1;
    const key = `${row.word}|${row.letter || ''}`;
    if (!g.seen.has(key)) {
      g.seen.add(key);
      g.words.push({
        word: row.word,
        letter: row.letter || null,
        note: row.note || null,
        surah: row.surah_number ?? row.surah ?? null,
        ayah: row.ayah_number ?? row.ayah ?? null,
        date: row.created_at || row.date || null,
      });
    }
  }
  return [...groups.values()]
    .map((g) => { const rest = { ...g }; delete rest.seen; return rest; })
    .sort((a, b) => b.count - a.count);
}

// ── Same-phone local copy ────────────────────────────────────────────────────

export function getLocalMistakes() {
  return safeParseArray(LOCAL_MISTAKES_KEY);
}

/** Append one attempt's mistakes locally (called from saveRecitationAttempt). */
export function saveLocalMistakes({ surahNumber, ayahNumber, mistakes }) {
  try {
    if (!Array.isArray(mistakes) || mistakes.length === 0) return;
    const rows = mistakes.map((m) => ({
      word: m.word,
      issue: m.issue || 'incorrect',
      letter: m.letter || null,
      note: m.note || null,
      surah: surahNumber ?? null,
      ayah: ayahNumber ?? null,
      date: new Date().toISOString(),
    }));
    const next = [...rows, ...getLocalMistakes()].slice(0, LOCAL_CAP);
    localStorage.setItem(LOCAL_MISTAKES_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — notebook just won't have a local copy */
  }
}
