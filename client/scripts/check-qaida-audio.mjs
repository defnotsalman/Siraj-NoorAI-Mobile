// Self-check: Qaida audio clips present + sources manifest honest.
// Run: node scripts/check-qaida-audio.mjs
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public', 'qaida-audio');
let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else { failed += 1; console.error('FAIL:', name); }
};

const manifest = JSON.parse(readFileSync(join(dir, 'sources.json'), 'utf8'));
check('manifest total 134', manifest.totalClips === 134);
check('quran.com examples 28', manifest.quranComExamples.length === 28);

const expected = [];
for (let i = 1; i <= 29; i += 1) expected.push(`letter-${String(i).padStart(2, '0')}.mp3`);
for (let i = 1; i <= 29; i += 1) expected.push(`example-${String(i).padStart(2, '0')}.mp3`);
for (let i = 1; i <= 76; i += 1) expected.push(`form-${String(i).padStart(3, '0')}.mp3`);
check('expected list 134', expected.length === 134);
for (const f of expected) {
  const p = join(dir, f);
  check(`${f} exists >3KB`, existsSync(p) && statSync(p).size > 3000);
}
for (const e of manifest.quranComExamples) {
  check(`example ${e.index} source url`, /^https:\/\/audio\.qurancdn\.com\/wbw\/\d{3}_\d{3}_\d{3}\.mp3$/.test(e.sourceUrl));
  check(`example ${e.index} verse key`, /^\d+:\d+$/.test(e.verseKey));
}
console.log(`qaida-audio: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
