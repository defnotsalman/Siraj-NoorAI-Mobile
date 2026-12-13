// Self-check: Noorani Qaida data completeness + progress logic.
// Run: node scripts/check-qaida.mjs
import {
  HARAKAT,
  MAKHRAJ_GROUPS,
  MADD_SETS,
  QAIDA_LESSONS,
  QAIDA_LETTERS,
  QAIDA_TOTAL,
  TANWEEN,
  joinedForms,
} from '../src/data/qaida.js';
import {
  XP_PER_LESSON,
  XP_PER_LETTER,
  applyLessonDone,
  applyLetterLearned,
  emptyQaidaLog,
  qaidaCounts,
} from '../src/services/qaidaLog.js';

let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.error('FAIL:', name);
  }
};

// 29 entries: 28 letters + hamzah, Qaida order endpoints
check('29 entries', QAIDA_TOTAL === 29 && QAIDA_LETTERS.length === 29);
check('starts with Alif', QAIDA_LETTERS[0].letter === 'ا');
check('ends with Yaa', QAIDA_LETTERS[28].letter === 'ي');
check('hamzah present', QAIDA_LETTERS.some((l) => l.letter === 'ء'));
check('no duplicate letters', new Set(QAIDA_LETTERS.map((l) => l.letter)).size === 29);

// Every letter complete with a valid makhraj group
for (const l of QAIDA_LETTERS) {
  check(`${l.name} has name/translit/example`, Boolean(l.name && l.translit && l.example && l.exampleTranslit && l.exampleMeaning));
  check(`${l.name} makhraj valid`, Boolean(MAKHRAJ_GROUPS[l.makhraj]));
}

// Classical makhraj groupings spot-checks (17-point model)
const byLetter = Object.fromEntries(QAIDA_LETTERS.map((l) => [l.letter, l.makhraj]));
check('throat deep ء ه', byLetter['ء'] === 'throatDeep' && byLetter['ه'] === 'throatDeep');
check('throat mid ع ح', byLetter['ع'] === 'throatMid' && byLetter['ح'] === 'throatMid');
check('throat near غ خ', byLetter['غ'] === 'throatNear' && byLetter['خ'] === 'throatNear');
check('qaaf deepest back', byLetter['ق'] === 'tongueBackDeep');
check('kaaf back', byLetter['ك'] === 'tongueBack');
check('jeem sheen yaa middle', ['ج', 'ش', 'ي'].every((c) => byLetter[c] === 'tongueMiddle'));
check('daad side', byLetter['ض'] === 'tongueSide');
check('laam tip gum', byLetter['ل'] === 'tongueTipGum');
check('ta daal taa teeth base', ['ط', 'د', 'ت'].every((c) => byLetter[c] === 'tongueTipTeethBase'));
check('saad seen zaa incisors', ['ص', 'س', 'ز'].every((c) => byLetter[c] === 'tongueTipIncisors'));
check('zaa zaal thaa teeth edge', ['ظ', 'ذ', 'ث'].every((c) => byLetter[c] === 'tongueTipTeethEdge'));
check('faa lips-teeth', byLetter['ف'] === 'lipsTeeth');
check('baa meem lips', byLetter['ب'] === 'lips' && byLetter['م'] === 'lips');
check('waaw lips round', byLetter['و'] === 'lipsRound');

// Lessons + practice sets complete
check('7 lessons in order', QAIDA_LESSONS.length === 7 && QAIDA_LESSONS[0].id === 'letters' && QAIDA_LESSONS[6].id === 'shadda');
check('harakat 3', HARAKAT.length === 3);
check('tanween 3', TANWEEN.length === 3);
check('madd sets 4', MADD_SETS.length === 4 && MADD_SETS.every((s) => s.forms.length === 4));

// Joined forms: joining vs non-joining letters
check('baa joins', joinedForms('ب').initial !== 'ب');
check('alif does not join forward', joinedForms('ا').initial === 'ا');

// Progress logic: XP once only (anti-farming)
let log = emptyQaidaLog();
let r = applyLetterLearned(log, 'ب', '2026-12-13');
check('letter XP awarded', r.xp === XP_PER_LETTER);
log = r.log;
r = applyLetterLearned(log, 'ب', '2026-12-14');
check('letter XP not re-awarded', r.xp === 0);
r = applyLessonDone(log, 'harakat', '2026-12-13');
check('lesson XP awarded', r.xp === XP_PER_LESSON);
log = r.log;
r = applyLessonDone(log, 'harakat', '2026-12-14');
check('lesson XP not re-awarded', r.xp === 0);
const counts = qaidaCounts(log, QAIDA_TOTAL);
check('counts', counts.learned === 1 && counts.lessonsDone === 1 && counts.total === 29);

console.log(`check-qaida: ${passed}/${passed + failed} passed`);
if (failed > 0) process.exit(1);
