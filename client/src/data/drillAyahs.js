// ─────────────────────────────────────────────────────────────────────────────
// drillAyahs.js — Tajweed Practice drill pool (Phase 10).
//
// 72 short ayahs (3–7 words) from Surah Al-Fatiha + Juz' Amma (78–114),
// replacing Phase 9's 14-ayah DailyAyah pool — the same 5-round sessions
// now reshuffle across 72 ayahs from 28 surahs instead of repeating the
// same 12 usable ones. Balanced by design: 18 ayahs per rule as the
// rule with the fewest carrying words (Qalqalah 18, Ghunnah 18,
// Noon Sakinah 18, Madd 18 as primary).
//
// HOW THE POOL WAS PICKED (verifiable, no hand-picking): every ayah in
// Surah 1 + 78–114 was run through the Phase 4 detector
// (utils/tajweedDrill.js → tajweedColors.js) over the app's own local
// Quran data (server/output/quran/*.json, Quran.com text_uthmani).
// Only ayahs with 3–7 words AND at least one detectable rule were kept
// (446 of 571 ayahs); the 72 below are the shortest such ayahs,
// round-robin by primary rule, max 4 per surah, and they include the
// 12 usable DailyAyahs so nothing Phase 9 taught is lost. The per-entry
// comment lists the rules the detector found in that ayah.
//
// NO Arabic text lives here — only surah/ayah numbers and the surah name.
// The ayah text is fetched at runtime from the app's own Quran API and
// re-checked by the detector before any round is built, so a pool entry
// that ever lost its rule would simply be skipped, never asked about.
// ─────────────────────────────────────────────────────────────────────────────

export const DRILL_AYAHS = [
  { surah: 1, ayah: 1, surahName: "Al-Fatiha" }, // 4 words, madd
  { surah: 1, ayah: 2, surahName: "Al-Fatiha" }, // 4 words, madd
  { surah: 1, ayah: 5, surahName: "Al-Fatiha" }, // 4 words, madd
  { surah: 78, ayah: 2, surahName: "An-Naba" }, // 3 words, ghunnah+madd
  { surah: 78, ayah: 5, surahName: "An-Naba" }, // 3 words, ghunnah+madd
  { surah: 78, ayah: 11, surahName: "An-Naba" }, // 3 words, madd+ghunnah+noonSakinah
  { surah: 78, ayah: 31, surahName: "An-Naba" }, // 3 words, ghunnah+madd+noonSakinah
  { surah: 79, ayah: 20, surahName: "An-Naziat" }, // 3 words, madd+qalqalah
  { surah: 79, ayah: 22, surahName: "An-Naziat" }, // 3 words, ghunnah+qalqalah+madd
  { surah: 79, ayah: 37, surahName: "An-Naziat" }, // 3 words, ghunnah+madd+noonSakinah
  { surah: 79, ayah: 38, surahName: "An-Naziat" }, // 3 words, madd+noonSakinah
  { surah: 80, ayah: 5, surahName: "Abasa" }, // 3 words, ghunnah+madd
  { surah: 80, ayah: 11, surahName: "Abasa" }, // 3 words, madd+ghunnah
  { surah: 80, ayah: 20, surahName: "Abasa" }, // 3 words, ghunnah+madd
  { surah: 80, ayah: 21, surahName: "Abasa" }, // 3 words, ghunnah+madd+qalqalah
  { surah: 81, ayah: 2, surahName: "At-Takwir" }, // 3 words, madd+ghunnah+noonSakinah
  { surah: 81, ayah: 9, surahName: "At-Takwir" }, // 3 words, noonSakinah
  { surah: 81, ayah: 18, surahName: "At-Takwir" }, // 3 words, qalqalah+madd
  { surah: 81, ayah: 22, surahName: "At-Takwir" }, // 3 words, madd+qalqalah
  { surah: 82, ayah: 1, surahName: "Al-Infitar" }, // 3 words, madd+noonSakinah
  { surah: 82, ayah: 2, surahName: "Al-Infitar" }, // 3 words, madd+noonSakinah
  { surah: 83, ayah: 10, surahName: "Al-Mutaffifin" }, // 3 words, noonSakinah+madd
  { surah: 83, ayah: 23, surahName: "Al-Mutaffifin" }, // 3 words, madd+noonSakinah
  { surah: 83, ayah: 27, surahName: "Al-Mutaffifin" }, // 3 words, madd+noonSakinah
  { surah: 83, ayah: 35, surahName: "Al-Mutaffifin" }, // 3 words, madd+noonSakinah
  { surah: 84, ayah: 1, surahName: "Al-Inshiqaq" }, // 3 words, madd+noonSakinah
  { surah: 84, ayah: 2, surahName: "Al-Inshiqaq" }, // 3 words, madd
  { surah: 84, ayah: 11, surahName: "Al-Inshiqaq" }, // 3 words, qalqalah+madd+noonSakinah
  { surah: 84, ayah: 24, surahName: "Al-Inshiqaq" }, // 3 words, madd+noonSakinah
  { surah: 85, ayah: 16, surahName: "Al-Buruj" }, // 3 words, madd+noonSakinah
  { surah: 86, ayah: 9, surahName: "At-Tariq" }, // 3 words, qalqalah+madd
  { surah: 86, ayah: 11, surahName: "At-Tariq" }, // 3 words, madd+qalqalah
  { surah: 86, ayah: 12, surahName: "At-Tariq" }, // 3 words, madd+qalqalah
  { surah: 86, ayah: 14, surahName: "At-Tariq" }, // 3 words, madd
  { surah: 87, ayah: 5, surahName: "Al-Ala" }, // 3 words, madd+noonSakinah
  { surah: 87, ayah: 6, surahName: "Al-Ala" }, // 3 words, qalqalah+madd+noonSakinah
  { surah: 87, ayah: 10, surahName: "Al-Ala" }, // 3 words, noonSakinah+madd
  { surah: 87, ayah: 19, surahName: "Al-Ala" }, // 3 words, qalqalah+madd
  { surah: 88, ayah: 4, surahName: "Al-Ghashiyah" }, // 3 words, madd+noonSakinah
  { surah: 88, ayah: 12, surahName: "Al-Ghashiyah" }, // 3 words, madd+noonSakinah
  { surah: 88, ayah: 13, surahName: "Al-Ghashiyah" }, // 3 words, madd+noonSakinah+ghunnah
  { surah: 89, ayah: 4, surahName: "Al-Fajr" }, // 3 words, madd
  { surah: 89, ayah: 10, surahName: "Al-Fajr" }, // 3 words, madd
  { surah: 89, ayah: 27, surahName: "Al-Fajr" }, // 3 words, madd+ghunnah+qalqalah
  { surah: 89, ayah: 29, surahName: "Al-Fajr" }, // 3 words, qalqalah+madd
  { surah: 90, ayah: 3, surahName: "Al-Balad" }, // 3 words, madd+noonSakinah
  { surah: 90, ayah: 11, surahName: "Al-Balad" }, // 3 words, madd+qalqalah
  { surah: 90, ayah: 15, surahName: "Al-Balad" }, // 3 words, madd+noonSakinah+qalqalah
  { surah: 90, ayah: 20, surahName: "Al-Balad" }, // 3 words, madd+noonSakinah+ghunnah
  { surah: 91, ayah: 8, surahName: "Ash-Shams" }, // 3 words, madd+qalqalah
  { surah: 91, ayah: 15, surahName: "Ash-Shams" }, // 3 words, madd+qalqalah
  { surah: 92, ayah: 16, surahName: "Al-Layl" }, // 3 words, madd
  { surah: 96, ayah: 3, surahName: "Al-Alaq" }, // 3 words, qalqalah
  { surah: 96, ayah: 10, surahName: "Al-Alaq" }, // 3 words, qalqalah+noonSakinah+madd
  { surah: 96, ayah: 12, surahName: "Al-Alaq" }, // 3 words, qalqalah+madd
  { surah: 97, ayah: 1, surahName: "Al-Qadr" }, // 5 words, ghunnah+madd+noonSakinah+qalqalah
  { surah: 100, ayah: 4, surahName: "Al-Adiyat" }, // 3 words, qalqalah+noonSakinah
  { surah: 100, ayah: 5, surahName: "Al-Adiyat" }, // 3 words, qalqalah+noonSakinah
  { surah: 101, ayah: 3, surahName: "Al-Qariah" }, // 4 words, madd+qalqalah
  { surah: 101, ayah: 10, surahName: "Al-Qariah" }, // 4 words, madd+qalqalah
  { surah: 103, ayah: 2, surahName: "Al-Asr" }, // 4 words, ghunnah+noonSakinah+madd
  { surah: 104, ayah: 8, surahName: "Al-Humazah" }, // 3 words, ghunnah+madd
  { surah: 104, ayah: 9, surahName: "Al-Humazah" }, // 3 words, noonSakinah+ghunnah
  { surah: 105, ayah: 1, surahName: "Al-Fil" }, // 7 words, madd
  { surah: 105, ayah: 5, surahName: "Al-Fil" }, // 3 words, noonSakinah+ghunnah+madd
  { surah: 108, ayah: 1, surahName: "Al-Kawthar" }, // 3 words, ghunnah+madd
  { surah: 108, ayah: 2, surahName: "Al-Kawthar" }, // 3 words, noonSakinah
  { surah: 110, ayah: 1, surahName: "An-Nasr" }, // 5 words, madd
  { surah: 111, ayah: 4, surahName: "Al-Masad" }, // 3 words, ghunnah+madd
  { surah: 113, ayah: 1, surahName: "Al-Falaq" }, // 4 words, madd
  { surah: 114, ayah: 1, surahName: "An-Nas" }, // 4 words, madd+ghunnah
  { surah: 114, ayah: 6, surahName: "An-Nas" }, // 3 words, ghunnah+madd
];

export const DRILL_POOL_SIZE = DRILL_AYAHS.length;
