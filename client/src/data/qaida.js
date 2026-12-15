// ─────────────────────────────────────────────────────────────────────────────
// Noorani Qaida data — letters in Qaida order (28 letters + hamzah listed
// separately = 29 entries, as in Noorani/Madni Qaida prints used in
// Pakistan/India), each with its makhraj (articulation point) following the
// classical 17-point model of Ibn al-Jazari, grouped into diagram variants
// for components/qaida/MouthDiagram.jsx.
//
// Sources cross-checked 2026-12-13:
//  - Lesson sequence: Ayah Quest lesson guide; Madrasat El Quran 17-lesson
//    list; OnlineQuran.pk takhti list (all agree: single letters → joined →
//    harakat → tanween → madd/leen → sukoon → shadda → noon sakinah).
//  - Makharij: Hafiz Academy complete guide; Islam Legacy 17-point tables;
//    Learning Quraan alphabet chart (Qaida order + makhraj per letter).
// Example words are common verified vocabulary; Urdu instructions are
// kid-friendly paraphrases of the makhraj descriptions in those sources.
// ─────────────────────────────────────────────────────────────────────────────

// Diagram variants (mouth/tongue/lips positions). `zone` is the classical
// region; `label` is shown to the child; `instruction` is the default Urdu
// guidance for letters in the group (a letter may override it).
export const MAKHRAJ_GROUPS = {
  jawf: {
    zone: 'Al-Jawf — munh ki khaali jagah',
    label: 'Munh khula, awaaz lambi',
    instruction: 'Munh khula rakho, zuban kahin mat lagao. Awaaz munh ke andar se lambi niklegi.',
  },
  throatDeep: {
    zone: 'Halq — gale ka sab se neeche wala hissa',
    label: 'Gale ke sab se andar se',
    instruction: 'Awaaz gale ke sab se neeche, seenay ke paas se nikalo. Zuban apni jagah aaram se rahe.',
  },
  throatMid: {
    zone: 'Halq — gale ka darmiyaan',
    label: 'Gale ke darmiyaan se',
    instruction: 'Gale ke darmiyaan ko halka sa dabao, awaaz wahin se niklegi. Zuban mat hilao.',
  },
  throatNear: {
    zone: 'Halq — gale ka upar wala hissa',
    label: 'Gale ke upar se',
    instruction: 'Awaaz gale ke upar wale hisse se nikalo, jaise halki si gargle wali awaaz.',
  },
  tongueBackDeep: {
    zone: 'Zuban ki jarr — naram taalu',
    label: 'Zuban ki jarr upar',
    instruction: 'Zuban ke sab se peeche wale hisse ko upar naram taalu se lagao, awaaz bhaari niklegi.',
  },
  tongueBack: {
    zone: 'Zuban ki jarr — sakht taalu',
    label: 'Zuban ki jarr, thora aage',
    instruction: 'Zuban ke peeche wale hisse ko taalu se lagao — Qaaf se thora sa aage.',
  },
  tongueMiddle: {
    zone: 'Zuban ka darmiyaan — taalu',
    label: 'Zuban ka darmiyaan upar',
    instruction: 'Zuban ke darmiyaan ko upar taalu ki taraf uthao.',
  },
  tongueSide: {
    zone: 'Zuban ki karwat — upar ki daarhen',
    label: 'Zuban ki side daarhon se',
    instruction: 'Zuban ki side (karwat) ko upar wali daarhon se lagao. Ye sab se mushkil harf hai, aahista practice karo.',
  },
  tongueTipGum: {
    zone: 'Zuban ki nok — upar ke masoorhe',
    label: 'Zuban ki nok masoorhon par',
    instruction: 'Zuban ki nok ko upar wale daanton ke peeche masoorhon par lagao.',
  },
  tongueTip: {
    zone: 'Zuban ki nok — masoorhe, Laam se neeche',
    label: 'Zuban ki nok masoorhon par',
    instruction: 'Zuban ki nok masoorhon par lagao, awaaz naak se bhi aayegi (ghunna).',
  },
  tongueTipVibrate: {
    zone: 'Zuban ki nok — masoorhe, halki thartharahat',
    label: 'Zuban ki nok halki si kaanpe',
    instruction: 'Zuban ki nok masoorhon ke paas rakho aur halki si thartharahat ke saath awaaz nikalo.',
  },
  tongueTipTeethBase: {
    zone: 'Zuban ki nok — upar ke daanton ki jarr',
    label: 'Zuban ki nok daanton ki jarr par',
    instruction: 'Zuban ki nok ko upar wale daanton ki jarr (andar wali taraf) par lagao.',
  },
  tongueTipIncisors: {
    zone: 'Zuban ki nok — daanton ke paas, seeti wali awaaz',
    label: 'Zuban ki nok daanton ke paas',
    instruction: 'Zuban ki nok upar-neeche ke daanton ke paas rakho, hawa se halki seeti jaisi awaaz niklegi.',
  },
  tongueTipTeethEdge: {
    zone: 'Zuban ki nok — upar ke daanton ke kinare',
    label: 'Zuban ki nok daanton ke kinare par',
    instruction: 'Zuban ki nok ko upar wale daanton ke kinare par halka sa rakho, nok thori si bahar nazar aaye.',
  },
  lipsTeeth: {
    zone: 'Neeche ka hont — upar ke daant',
    label: 'Neeche ka hont daanton se',
    instruction: 'Neeche wale hont ke andar wale hisse ko upar ke daanton se halka sa lagao.',
  },
  lips: {
    zone: 'Dono hont',
    label: 'Dono hont milao',
    instruction: 'Dono honton ko mila kar awaaz nikalo.',
  },
  lipsRound: {
    zone: 'Dono hont — gol',
    label: 'Hont gol karo',
    instruction: 'Honton ko gol (o ki tarah) karo, band mat karo.',
  },
};

// Qaida order: ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن و ه ء ي
export const QAIDA_LETTERS = [
  { letter: 'ا', name: 'Alif', translit: 'aa', makhraj: 'jawf', example: 'آمِين', exampleTranslit: 'Aameen', exampleMeaning: 'Aameen' },
  { letter: 'ب', name: 'Baa', translit: 'b', makhraj: 'lips', example: 'بَاب', exampleTranslit: 'Baab', exampleMeaning: 'Darwaza' },
  { letter: 'ت', name: 'Taa', translit: 't', makhraj: 'tongueTipTeethBase', example: 'تِين', exampleTranslit: 'Teen', exampleMeaning: 'Anjeer' },
  { letter: 'ث', name: 'Thaa', translit: 'th', makhraj: 'tongueTipTeethEdge', example: 'ثَمَر', exampleTranslit: 'Thamar', exampleMeaning: 'Phal' },
  { letter: 'ج', name: 'Jeem', translit: 'j', makhraj: 'tongueMiddle', example: 'جَنَّة', exampleTranslit: 'Jannah', exampleMeaning: 'Jannat' },
  { letter: 'ح', name: 'Haa', translit: 'ḥ', makhraj: 'throatMid', example: 'حَمْد', exampleTranslit: 'Hamd', exampleMeaning: 'Tareef' },
  { letter: 'خ', name: 'Khaa', translit: 'kh', makhraj: 'throatNear', example: 'خَيْر', exampleTranslit: 'Khayr', exampleMeaning: 'Bhalai' },
  { letter: 'د', name: 'Daal', translit: 'd', makhraj: 'tongueTipTeethBase', example: 'دِين', exampleTranslit: 'Deen', exampleMeaning: 'Deen' },
  { letter: 'ذ', name: 'Zaal', translit: 'dh', makhraj: 'tongueTipTeethEdge', example: 'ذِكْر', exampleTranslit: 'Dhikr', exampleMeaning: 'Yaad / zikr' },
  { letter: 'ر', name: 'Raa', translit: 'r', makhraj: 'tongueTipVibrate', example: 'رَحْمَة', exampleTranslit: 'Rahmah', exampleMeaning: 'Rehmat' },
  { letter: 'ز', name: 'Zaa', translit: 'z', makhraj: 'tongueTipIncisors', example: 'زَيْتُون', exampleTranslit: 'Zaytoon', exampleMeaning: 'Zaitoon' },
  { letter: 'س', name: 'Seen', translit: 's', makhraj: 'tongueTipIncisors', example: 'سَلَام', exampleTranslit: 'Salaam', exampleMeaning: 'Salaam / aman' },
  { letter: 'ش', name: 'Sheen', translit: 'sh', makhraj: 'tongueMiddle', example: 'شَمْس', exampleTranslit: 'Shams', exampleMeaning: 'Sooraj' },
  { letter: 'ص', name: 'Saad', translit: 'ṣ', makhraj: 'tongueTipIncisors', example: 'صَلَاة', exampleTranslit: 'Salaah', exampleMeaning: 'Namaz', instruction: 'Zuban ki nok daanton ke paas rakho aur munh bhar kar bhaari awaaz nikalo — Seen se bhaari.' },
  { letter: 'ض', name: 'Daad', translit: 'ḍ', makhraj: 'tongueSide', example: 'ضِيَاء', exampleTranslit: 'Diyaa', exampleMeaning: 'Roshni' },
  { letter: 'ط', name: 'Taa (bhaari)', translit: 'ṭ', makhraj: 'tongueTipTeethBase', example: 'طَيِّب', exampleTranslit: 'Tayyib', exampleMeaning: 'Paak / acha', instruction: 'Zuban ki nok daanton ki jarr par lagao aur munh bhar kar bhaari awaaz nikalo — Taa se bhaari.' },
  { letter: 'ظ', name: 'Zaa (bhaari)', translit: 'ẓ', makhraj: 'tongueTipTeethEdge', example: 'ظِلّ', exampleTranslit: 'Zill', exampleMeaning: 'Saaya', instruction: 'Zuban ki nok daanton ke kinare par rakho aur munh bhar kar bhaari awaaz nikalo.' },
  { letter: 'ع', name: 'Ain', translit: 'ʿ', makhraj: 'throatMid', example: 'عِلْم', exampleTranslit: 'Ilm', exampleMeaning: 'Ilm' },
  { letter: 'غ', name: 'Ghain', translit: 'gh', makhraj: 'throatNear', example: 'غَيْب', exampleTranslit: 'Ghayb', exampleMeaning: 'Chhupi hui cheez' },
  { letter: 'ف', name: 'Faa', translit: 'f', makhraj: 'lipsTeeth', example: 'فَجْر', exampleTranslit: 'Fajr', exampleMeaning: 'Subah ka waqt' },
  { letter: 'ق', name: 'Qaaf', translit: 'q', makhraj: 'tongueBackDeep', example: 'قَمَر', exampleTranslit: 'Qamar', exampleMeaning: 'Chaand' },
  { letter: 'ك', name: 'Kaaf', translit: 'k', makhraj: 'tongueBack', example: 'كِتَاب', exampleTranslit: 'Kitaab', exampleMeaning: 'Kitaab' },
  { letter: 'ل', name: 'Laam', translit: 'l', makhraj: 'tongueTipGum', example: 'لَيْل', exampleTranslit: 'Layl', exampleMeaning: 'Raat' },
  { letter: 'م', name: 'Meem', translit: 'm', makhraj: 'lips', example: 'مَاء', exampleTranslit: 'Maa', exampleMeaning: 'Paani', instruction: 'Dono hont milao, awaaz naak se bhi aayegi (ghunna).' },
  { letter: 'ن', name: 'Noon', translit: 'n', makhraj: 'tongueTip', example: 'نُور', exampleTranslit: 'Noor', exampleMeaning: 'Roshni' },
  { letter: 'و', name: 'Waaw', translit: 'w', makhraj: 'lipsRound', example: 'وَرْد', exampleTranslit: 'Ward', exampleMeaning: 'Gulaab' },
  { letter: 'ه', name: 'Haa (halki)', translit: 'h', makhraj: 'throatDeep', example: 'هُدَى', exampleTranslit: 'Hudaa', exampleMeaning: 'Hidayat' },
  { letter: 'ء', name: 'Hamzah', translit: 'ʾ', makhraj: 'throatDeep', example: 'أَمَل', exampleTranslit: 'Amal', exampleMeaning: 'Umeed', instruction: 'Gale ke sab se neeche awaaz ko ek dum roko, phir chhoro — jaise "uh-oh" ke darmiyaan rukna.' },
  { letter: 'ي', name: 'Yaa', translit: 'y', makhraj: 'tongueMiddle', example: 'يَد', exampleTranslit: 'Yad', exampleMeaning: 'Haath' },
];

export const QAIDA_TOTAL = QAIDA_LETTERS.length; // 29 with hamzah

// Lesson structure following the standard Noorani Qaida sequence.
export const QAIDA_LESSONS = [
  { id: 'letters', number: 1, title: 'Huroof Mufradaat', subtitle: 'Alag alag haroof — Alif se Yaa tak' },
  { id: 'joined', number: 2, title: 'Huroof Murakkabaat', subtitle: 'Jure hue haroof — shuru, darmiyaan, aakhir ki shaklein' },
  { id: 'harakat', number: 3, title: 'Harakat', subtitle: 'Zabar, zer, pesh — chhoti awaazein' },
  { id: 'tanween', number: 4, title: 'Tanween', subtitle: 'Do zabar, do zer, do pesh — aakhir mein "n" ki awaaz' },
  { id: 'madd', number: 5, title: 'Huroof-e-Madd aur Leen', subtitle: 'Lambi awaazein — Alif, Waaw, Yaa' },
  { id: 'sukoon', number: 6, title: 'Sukoon (Jazm)', subtitle: 'Ruka hua harf — baghair awaaz ke jurr jata hai' },
  { id: 'shadda', number: 7, title: 'Shadda (Tashdeed)', subtitle: 'Dohra harf — ek harf do dafa parha jata hai' },
];

// Letters that do not join to the following letter (initial/medial forms
// look like final/isolated). Used by the joined-forms lesson.
export const NON_JOINING = new Set(['ا', 'د', 'ذ', 'ر', 'ز', 'و', 'ء']);

const ZWJ = '‍';
export function joinedForms(letter) {
  if (NON_JOINING.has(letter)) {
    return { isolated: letter, initial: letter, medial: letter, final: ZWJ + letter };
  }
  return {
    isolated: letter,
    initial: letter + ZWJ,
    medial: ZWJ + letter + ZWJ,
    final: ZWJ + letter,
  };
}

// Harakat / tanween / madd / sukoon / shadda practice sets, shown on a
// sample of letters exactly as Qaida charts do (ba, bi, bu …).
export const HARAKAT = [
  { id: 'fatha', name: 'Zabar (Fatha)', mark: 'َ', sound: 'a', note: 'Harf ke upar chhoti lakeer — "a" ki awaaz' },
  { id: 'kasra', name: 'Zer (Kasra)', mark: 'ِ', sound: 'i', note: 'Harf ke neeche chhoti lakeer — "i" ki awaaz' },
  { id: 'damma', name: 'Pesh (Damma)', mark: 'ُ', sound: 'u', note: 'Harf ke upar chhota Waaw — "u" ki awaaz' },
];

export const TANWEEN = [
  { id: 'fathatan', name: 'Do Zabar', mark: 'ً', sound: 'an', note: 'Aakhir mein "n" ki awaaz — ban' },
  { id: 'kasratan', name: 'Do Zer', mark: 'ٍ', sound: 'in', note: 'Aakhir mein "n" ki awaaz — bin' },
  { id: 'dammatan', name: 'Do Pesh', mark: 'ٌ', sound: 'un', note: 'Aakhir mein "n" ki awaaz — bun' },
];

export const MADD_SETS = [
  { id: 'madd-alif', title: 'Alif se lambi awaaz', forms: ['بَا', 'تَا', 'مَا', 'نَا'], note: 'Zabar ke baad Alif — awaaz do harkat lambi: baa, taa' },
  { id: 'madd-waw', title: 'Waaw se lambi awaaz', forms: ['بُو', 'تُو', 'مُو', 'نُو'], note: 'Pesh ke baad Waaw — awaaz lambi: boo, too' },
  { id: 'madd-ya', title: 'Yaa se lambi awaaz', forms: ['بِي', 'تِي', 'مِي', 'نِي'], note: 'Zer ke baad Yaa — awaaz lambi: bee, tee' },
  { id: 'leen', title: 'Leen — naram awaaz', forms: ['بَوْ', 'بَيْ', 'خَوْف', 'بَيْت'], note: 'Zabar ke baad Waaw ya Yaa par sukoon — naram awaaz: baw, bay' },
];

export const SUKOON_FORMS = ['أَبْ', 'أَتْ', 'أَمْ', 'أَنْ', 'أَقْ', 'أَسْ'];
export const SHADDA_FORMS = ['بَّ', 'تَّ', 'مَّ', 'نَّ', 'إِنَّ', 'أُمّ'];

// Practice letters for harakat/tanween charts (a Qaida-style subset).
export const PRACTICE_LETTERS = ['ب', 'ت', 'م', 'ن', 'ل', 'ر', 'س', 'ق'];

// ─────────────────────────────────────────────────────────────────────────────
// Per-letter forms: tapping a letter teaches pronouncing it every way —
// zabar, zer, pesh, tanween (do zabar/zer/pesh), madd (Alif/Waaw/Yaa),
// sukoon and shadda — in one grid inside the letter popup.
// Glyphs are generated programmatically from the letter + combining marks:
//   fatha U+064E, kasra U+0650, damma U+064F, fathatan U+064B,
//   kasratan U+064D, dammatan U+064C, sukoon U+0652, shadda U+0651.
// Each form has its own bundled clip: qaida-audio/forms/NN-<id>.mp3
// (NN = Qaida order position). Alif and Hamzah are special: Alif takes
// harakat only on a hamzah carrier (أَ إِ أُ) and its madd is آ; sukoon and
// shadda do not apply to Alif, and madd/sukoon do not apply to Hamzah.
// ─────────────────────────────────────────────────────────────────────────────
const MARK = {
  fatha: 'َ',
  kasra: 'ِ',
  damma: 'ُ',
  fathatan: 'ً',
  kasratan: 'ٍ',
  dammatan: 'ٌ',
  sukoon: 'ْ',
  shadda: 'ّ',
};

// Roman base sound for labels: Baa -> "b", Taa (bhaari) -> "t", Ain -> "".
function baseSound(letterObj) {
  if (letterObj.letter === 'ا' || letterObj.letter === 'ء' || letterObj.letter === 'ع') return '';
  return letterObj.translit
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace('ʿ', '')
    .replace('ʾ', '');
}

export function letterForms(letterObj) {
  const idx = QAIDA_LETTERS.findIndex((l) => l.letter === letterObj.letter);
  const nn = String(idx + 1).padStart(2, '0');
  const L = letterObj.letter;
  const name = letterObj.name.replace(/ \(.*\)$/, '');
  const b = baseSound(letterObj);
  const form = (id, glyph, label, sound) => ({
    id,
    glyph,
    label,
    sound,
    clip: `forms/${nn}-${id}.mp3`,
  });

  if (L === 'ا') {
    return [
      form('zabar', 'أ' + MARK.fatha, `${name} zabar`, 'a'),
      form('zer', 'إ' + MARK.kasra, `${name} zer`, 'i'),
      form('pesh', 'أ' + MARK.damma, `${name} pesh`, 'u'),
      form('do-zabar', 'أ' + MARK.fathatan, `${name} do zabar`, 'an'),
      form('do-zer', 'إ' + MARK.kasratan, `${name} do zer`, 'in'),
      form('do-pesh', 'أ' + MARK.dammatan, `${name} do pesh`, 'un'),
      form('madd', 'آ', `${name} madd`, 'aa'),
    ];
  }
  if (L === 'ء') {
    return [
      form('zabar', L + MARK.fatha, `${name} zabar`, 'a'),
      form('zer', L + MARK.kasra, `${name} zer`, 'i'),
      form('pesh', L + MARK.damma, `${name} pesh`, 'u'),
      form('do-zabar', L + MARK.fathatan, `${name} do zabar`, 'an'),
      form('do-zer', L + MARK.kasratan, `${name} do zer`, 'in'),
      form('do-pesh', L + MARK.dammatan, `${name} do pesh`, 'un'),
      form('shadda', L + MARK.shadda + MARK.fatha, `${name} shadda`, 'a (dohra)'),
    ];
  }
  return [
    form('zabar', L + MARK.fatha, `${name} zabar`, `${b}a`),
    form('zer', L + MARK.kasra, `${name} zer`, `${b}i`),
    form('pesh', L + MARK.damma, `${name} pesh`, `${b}u`),
    form('do-zabar', L + MARK.fathatan, `${name} do zabar`, `${b}an`),
    form('do-zer', L + MARK.kasratan, `${name} do zer`, `${b}in`),
    form('do-pesh', L + MARK.dammatan, `${name} do pesh`, `${b}un`),
    form('madd-alif', L + MARK.fatha + 'ا', `${name} madd Alif`, `${b}aa`),
    form('madd-waaw', L + MARK.damma + 'و', `${name} madd Waaw`, `${b}oo`),
    form('madd-yaa', L + MARK.kasra + 'ي', `${name} madd Yaa`, `${b}ee`),
    form('sukoon', 'أ' + MARK.fatha + L + MARK.sukoon, `${name} sukoon`, `a${b}`),
    form('shadda', L + MARK.shadda + MARK.fatha, `${name} shadda`, `${b}${b}a`),
  ];
}
