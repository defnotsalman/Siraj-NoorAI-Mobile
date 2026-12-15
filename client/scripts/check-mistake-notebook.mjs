// Self-check: Mistake Notebook grouping (Phase 14). Run: node scripts/check-mistake-notebook.mjs
import { groupMistakes, ruleForIssue } from '../src/services/mistakeNotebook.js';

let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else { failed += 1; console.error('FAIL:', name); }
};

check('qalqalah issue maps', ruleForIssue('Qalqalah missing') === 'qalqalah');
check('ghunnah issue maps', ruleForIssue('ghunnah too short') === 'ghunnah');
check('madd issue maps', ruleForIssue('madd elongation') === 'madd');
check('ikhfa maps to noon sakinah', ruleForIssue('ikhfa error') === 'noonSakinah');
check('pronunciation maps to makhraj', ruleForIssue('pronunciation of letter') === 'makhraj');
check('skipped maps to missed', ruleForIssue('word skipped') === 'missed');
check('unknown maps to other', ruleForIssue('incorrect') === 'other');
check('null issue maps to other', ruleForIssue(null) === 'other');

const groups = groupMistakes([
  { word: 'أَحَدٌ', issue: 'qalqalah', letter: 'د', surah: 112, ayah: 1 },
  { word: 'أَحَدٌ', issue: 'qalqalah', letter: 'د', surah: 112, ayah: 1 },
  { word: 'ٱلصَّمَدُ', issue: 'qalqalah', letter: 'د' },
  { word: 'إِنَّ', issue: 'ghunnah', letter: 'ن' },
  { word: '', issue: 'ghunnah' },
  null,
]);
check('two rule groups', groups.length === 2);
check('qalqalah first with count 3', groups[0].rule === 'qalqalah' && groups[0].count === 3);
check('duplicate word de-duplicated in list', groups[0].words.length === 2);
check('surah/ayah carried through', groups[0].words[0].surah === 112 && groups[0].words[0].ayah === 1);
check('empty input = no groups', groupMistakes([]).length === 0 && groupMistakes(null).length === 0);

console.log(`mistake-notebook checks: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
