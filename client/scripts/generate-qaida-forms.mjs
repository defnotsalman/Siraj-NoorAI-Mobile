// Generates per-letter Qaida form clips (zabar/zer/pesh/tanween/madd/
// sukoon/shadda for every letter) into public/qaida-audio/forms/.
// Synthetic Arabic voice via the Muse tts CLI (edge-tts is unreachable
// through this VM's proxy websocket). Skips clips that already exist.
// Run: node scripts/generate-qaida-forms.mjs
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { QAIDA_LETTERS, letterForms } from '../src/data/qaida.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'qaida-audio', 'forms');
mkdirSync(outDir, { recursive: true });

const jobs = QAIDA_LETTERS.flatMap((l) => letterForms(l));
console.log(`forms: ${jobs.length}`);

function synth(job, attempt = 1) {
  return new Promise((resolve, reject) => {
    const out = join(root, 'public', 'qaida-audio', job.clip);
    if (existsSync(out) && statSync(out).size > 3000) return resolve('skip');
    const child = execFile(
      '/opt/hatch/bin/tts',
      ['speak', '--language', 'ar', '--voice', 'avocado_v2:MAI_03', '--speed', '85', '--output', out, '--text-stdin'],
      { timeout: 120000 },
      (err) => {
        if (!err && existsSync(out) && statSync(out).size > 3000) resolve('done');
        else if (attempt < 3) setTimeout(() => synth(job, attempt + 1).then(resolve, reject), 2000 * attempt);
        else reject(new Error(`${job.clip}: ${err?.message || 'no file'}`));
      }
    );
    // Some isolated glyphs (خُ ظِ غِ مُ ءً…) trip the TTS language detector;
    // a tatweel after the first letter fixes detection without changing
    // the sound. First attempt plain, retries use tatweel.
    const spoken = attempt === 1 ? job.glyph : job.glyph[0] + 'ـ' + job.glyph.slice(1);
    child.stdin.end(spoken);
  });
}

let done = 0;
let failed = 0;
const queue = [...jobs];
async function worker() {
  while (queue.length) {
    const job = queue.shift();
    try {
      await synth(job);
      done += 1;
    } catch (e) {
      failed += 1;
      console.error('FAIL', e.message);
    }
    if ((done + failed) % 25 === 0) console.log(`${done + failed}/${jobs.length}`);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`DONE ${done}/${jobs.length}, failed ${failed}`);
process.exit(failed ? 1 : 0);
