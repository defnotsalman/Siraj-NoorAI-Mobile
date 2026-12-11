// ─────────────────────────────────────────────────────────────────────────────
// hifzSurahs.js — the 38 surahs in the Hifz Tracker (Phase 11): Surah
// Al-Fatiha (1) + Juz' Amma (78–114), the same scope the app already serves
// (Quran page, Tajweed Practice drill pool).
//
// GENERATED from the app's own Quran data (server/output/quran/<n>.json,
// fields `number`, `englishName`, `numberOfAyahs`) — nothing hand-typed,
// and deliberately NO Arabic text here: the reading page (/quran/:id)
// fetches the real text from the app's Quran API. Regenerate by re-reading
// those JSON files if the scope ever changes.
// ─────────────────────────────────────────────────────────────────────────────

export const HIFZ_SURAHS = [
  { number: 1, name: "Al-Fatihah", ayahs: 7 },
  { number: 78, name: "An-Naba", ayahs: 40 },
  { number: 79, name: "An-Nazi'at", ayahs: 46 },
  { number: 80, name: "'Abasa", ayahs: 42 },
  { number: 81, name: "At-Takwir", ayahs: 29 },
  { number: 82, name: "Al-Infitar", ayahs: 19 },
  { number: 83, name: "Al-Mutaffifin", ayahs: 36 },
  { number: 84, name: "Al-Inshiqaq", ayahs: 25 },
  { number: 85, name: "Al-Buruj", ayahs: 22 },
  { number: 86, name: "At-Tariq", ayahs: 17 },
  { number: 87, name: "Al-A'la", ayahs: 19 },
  { number: 88, name: "Al-Ghashiyah", ayahs: 26 },
  { number: 89, name: "Al-Fajr", ayahs: 30 },
  { number: 90, name: "Al-Balad", ayahs: 20 },
  { number: 91, name: "Ash-Shams", ayahs: 15 },
  { number: 92, name: "Al-Layl", ayahs: 21 },
  { number: 93, name: "Ad-Duhaa", ayahs: 11 },
  { number: 94, name: "Ash-Sharh", ayahs: 8 },
  { number: 95, name: "At-Tin", ayahs: 8 },
  { number: 96, name: "Al-'Alaq", ayahs: 19 },
  { number: 97, name: "Al-Qadr", ayahs: 5 },
  { number: 98, name: "Al-Bayyinah", ayahs: 8 },
  { number: 99, name: "Az-Zalzalah", ayahs: 8 },
  { number: 100, name: "Al-'Adiyat", ayahs: 11 },
  { number: 101, name: "Al-Qari'ah", ayahs: 11 },
  { number: 102, name: "At-Takathur", ayahs: 8 },
  { number: 103, name: "Al-'Asr", ayahs: 3 },
  { number: 104, name: "Al-Humazah", ayahs: 9 },
  { number: 105, name: "Al-Fil", ayahs: 5 },
  { number: 106, name: "Quraysh", ayahs: 4 },
  { number: 107, name: "Al-Ma'un", ayahs: 7 },
  { number: 108, name: "Al-Kawthar", ayahs: 3 },
  { number: 109, name: "Al-Kafirun", ayahs: 6 },
  { number: 110, name: "An-Nasr", ayahs: 3 },
  { number: 111, name: "Al-Masad", ayahs: 5 },
  { number: 112, name: "Al-Ikhlas", ayahs: 4 },
  { number: 113, name: "Al-Falaq", ayahs: 5 },
  { number: 114, name: "An-Nas", ayahs: 6 },
];

export const HIFZ_TOTAL = HIFZ_SURAHS.length; // 38
