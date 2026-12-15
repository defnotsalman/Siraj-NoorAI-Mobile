// Self-check: per-letter Qaida forms — glyph, label, sound, clip on disk.
// Run: node scripts/check-qaida-forms.mjs
import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { QAIDA_LETTERS, letterForms } from '../src/data/qaida.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = join(root, 'public', 'qaida-audio');
let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.error('FAIL:', name);
  }
};

const MARKS = { fatha: 'َ', kasra: 'ِ', damma: 'ُ', fathatan: 'ً', kasratan: 'ٍ', dammatan: 'ٌ', sukoon: 'ْ', shadda: 'ّ' };
let total = 0;
const clips = new Set();
for (const l of QAIDA_LETTERS) {
  const forms = letterForms(l);
  total += forms.length;
  const expected = l.letter === 'ا' || l.letter === 'ء' ? 7 : 11;
  check(`${l.name} forms ${expected}`, forms.length === expected);
  check(`${l.name} has zabar/zer/pesh`, ['zabar', 'zer', 'pesh'].every((id) => forms.some((f) => f.id === id)));
  check(`${l.name} has tanween`, ['do-zabar', 'do-zer', 'do-pesh'].every((id) => forms.some((f) => f.id === id)));
  for (const f of forms) {
    check(`${l.name} ${f.id} glyph+label+sound`, Boolean(f.glyph && f.label && f.sound));
    check(`${l.name} ${f.id} clip unique`, !clips.has(f.clip));
    clips.add(f.clip);
    const p = join(audioDir, f.clip);
    check(`${l.name} ${f.id} clip exists >2KB`, existsSync(p) && statSync(p).size > 2000);
  }
}
check('total forms 311', total === 311);

// Glyph correctness spot-checks (letter + combining mark codepoints)
const baa = Object.fromEntries(letterForms(QAIDA_LETTERS[1]).map((f) => [f.id, f.glyph]));
check('baa zabar glyph', baa.zabar === 'ب' + MARKS.fatha);
check('baa do-pesh glyph', baa['do-pesh'] === 'ب' + MARKS.dammatan);
check('baa madd-alif glyph', baa['madd-alif'] === 'ب' + MARKS.fatha + 'ا');
check('baa sukoon glyph', baa.sukoon === 'أ' + MARKS.fatha + 'ب' + MARKS.sukoon);
check('baa shadda glyph', baa.shadda === 'ب' + MARKS.shadda + MARKS.fatha);
const alif = letterForms(QAIDA_LETTERS[0]);
check('alif no sukoon/shadda', !alif.some((f) => f.id === 'sukoon' || f.id === 'shadda'));
check('alif madd glyph', alif.find((f) => f.id === 'madd').glyph === 'آ');
const hamzah = letterForms(QAIDA_LETTERS[27]);
check('hamzah no madd/sukoon', !hamzah.some((f) => f.id.startsWith('madd') || f.id === 'sukoon'));

console.log(`qaida-forms: ${passed} passed, ${failed} failed (${total} forms)`);
process.exit(failed ? 1 : 0);
