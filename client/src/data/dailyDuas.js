// ─────────────────────────────────────────────────────────────────────────────
// dailyDuas.js — "Aaj ki Dua" rotation (Phase 8).
//
// A small curated set of short, famous, undisputed masnoon duas. The Arabic
// texts are the standard well-known versions (Quranic duas quoted from the
// mushaf; the rest are the universally taught short forms from Bukhari /
// Abu Dawud). Transliterations are simple phonetic spellings for kids, and
// `meaning` is a plain, simple English rendering of the famous translation —
// nothing here is an invented Arabic text. `note` is one line of friendly
// kid commentary (not a translation). Rotation mirrors dailyAyahs.js:
// deterministic by day-of-year, same dua all day.
// ─────────────────────────────────────────────────────────────────────────────

export const DAILY_DUAS = [
  {
    occasion: 'Khana khanay se pehle',
    occasionEn: 'Before eating',
    arabic: 'بِسْمِ اللَّهِ وَعَلَىٰ بَرَكَةِ اللَّهِ',
    transliteration: 'Bismillahi wa ‘ala barakatillah',
    meaning: 'In the name of Allah, and with the blessings of Allah.',
    source: 'Abu Dawud',
    note: 'Khana shuru karne se pehle Bismillah kehna kabhi mat bhoolo!',
  },
  {
    occasion: 'Khana khanay ke baad',
    occasionEn: 'After eating',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
    transliteration: 'Alhamdu lillahil-ladhi at‘amana wa saqana wa ja‘alana Muslimeen',
    meaning: 'All praise is for Allah, who fed us, gave us drink, and made us Muslims.',
    source: 'Abu Dawud & Tirmidhi',
    note: 'Pet bhar jaye to Allah ka shukriya — Alhamdulillah!',
  },
  {
    occasion: 'Sonay se pehle',
    occasionEn: 'Before sleeping',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismika Allahumma amootu wa ahya',
    meaning: 'In Your name, O Allah, I die and I live.',
    source: 'Sahih al-Bukhari',
    note: 'Ye dua parh kar so jao — Allah tumhari hifazat karega.',
  },
  {
    occasion: 'Subah uthne par',
    occasionEn: 'When waking up',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    transliteration: 'Alhamdu lillahil-ladhi ahyana ba‘da ma amatana wa ilayhin-nushoor',
    meaning: 'All praise is for Allah, who gave us life after He took it away, and to Him is the return.',
    source: 'Sahih al-Bukhari',
    note: 'Naya din, nayi blessings — uthte hi Allah ko yaad karo!',
  },
  {
    occasion: 'Ilm ke liye dua',
    occasionEn: 'For more knowledge',
    arabic: 'رَّبِّ زِدْنِي عِلْمًا',
    transliteration: 'Rabbi zidni ‘ilma',
    meaning: 'My Lord, increase me in knowledge.',
    source: 'Quran 20:114',
    note: 'Parhai se pehle ye chhoti si dua — Allah seekhna asaan kar dega!',
  },
  {
    occasion: 'Maa Baap ke liye dua',
    occasionEn: 'For your parents',
    arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: 'Rabbir-hamhuma kama rabbayani sagheera',
    meaning: 'My Lord, have mercy on my parents, just as they raised me when I was small.',
    source: 'Quran 17:24',
    note: 'Mama Baba ke liye dua karna un ke liye sab se pyara tohfa hai.',
  },
  {
    occasion: 'Duniya aur Akhirat ki bhalai',
    occasionEn: 'For good in both worlds',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration: 'Rabbana atina fid-dunya hasanah, wa fil-akhirati hasanah, wa qina ‘adhaban-nar',
    meaning: 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
    source: 'Quran 2:201',
    note: 'Ye dua duniya aur akhirat — dono ki bhalai mangti hai!',
  },
  {
    occasion: 'Ghar se nikalne ki dua',
    occasionEn: 'Leaving the house',
    arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Bismillahi tawakkaltu ‘alallah, wa la hawla wa la quwwata illa billah',
    meaning: 'In the name of Allah, I trust in Allah, and there is no power except with Allah.',
    source: 'Abu Dawud & Tirmidhi',
    note: 'Ghar se nikalte hi ye dua — Allah poori raah tumhare saath hai.',
  },
  {
    occasion: 'Ghar mein dakhil honay ki dua',
    occasionEn: 'Entering the house',
    arabic: 'بِسْمِ اللَّهِ وَلَجْنَا وَبِسْمِ اللَّهِ خَرَجْنَا وَعَلَىٰ رَبِّنَا تَوَكَّلْنَا',
    transliteration: 'Bismillahi walajna, wa bismillahi kharajna, wa ‘ala Rabbina tawakkalna',
    meaning: 'In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we trust.',
    source: 'Abu Dawud',
    note: 'Ghar mein ghuste hi Bismillah aur phir sab ko Salam karo!',
  },
  {
    occasion: 'Jab dar lage ya mushkil ho',
    occasionEn: 'When things feel hard',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: 'Hasbunallahu wa ni‘mal-wakeel',
    meaning: 'Allah is enough for us, and He is the best Helper.',
    source: 'Quran 3:173',
    note: 'Dil ghabraye to ye kaho — Allah hamesha kaafi hai.',
  },
  {
    occasion: 'Galti par maafi ki dua',
    occasionEn: 'Saying sorry to Allah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    transliteration: 'Astaghfirullahal-‘Azeem wa atoobu ilayh',
    meaning: 'I ask Allah the Great to forgive me, and I turn back to Him.',
    source: 'Well-known masnoon istighfar',
    note: 'Galti ho jaye to dil se Astaghfirullah — Allah maaf karne wala hai.',
  },
  {
    occasion: 'Dil ke sukoon ki dua',
    occasionEn: 'For an open, easy heart',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    transliteration: 'Rabbi-shrah li sadri wa yassir li amri',
    meaning: 'My Lord, open my heart for me, and make my task easy for me.',
    source: 'Quran 20:25–26',
    note: 'Ye Musa (AS) ki dua hai — mushkil kaam se pehle parh lo!',
  },
];

/** Deterministic pick for a given date — same dua all day, rotates daily. */
export function getDailyDua(date = new Date()) {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - startOfYear) / 86400000);
  return DAILY_DUAS[dayOfYear % DAILY_DUAS.length];
}
