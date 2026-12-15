// Qaida audio: bundled clips first (client/public/qaida-audio/).
// Example words (28/29) are real Quran.com word-by-word reciter audio,
// embedded offline — see public/qaida-audio/sources.json for verse keys.
// Letter names (29/29) are real human Lingua Libre/Wikimedia Commons
// recordings (CC0/CC BY/CC BY-SA; hamzah MIT self-recorded). Zabar/zer/
// pesh + tanween forms (168) are real human Telkom Marked Hijaiyah
// dataset clips (CC0). Madd/sukoon/shadda forms remain synthetic — no
// licensed real set found. Device TTS only as
// fallback. Android WebView often has NO Arabic TTS voice, which made the
// old TTS-only Qaida silently fail on the phone — bundled clips always work,
// including offline. Never fail silently: callers get a status callback.
import { HARAKAT, MADD_SETS, PRACTICE_LETTERS, QAIDA_LETTERS, SHADDA_FORMS, SUKOON_FORMS, TANWEEN, letterForms } from '../data/qaida';

const BASE = `${import.meta.env.BASE_URL || '/'}qaida-audio/`.replace(/\/{2,}/g, '/');

// Deterministic text -> clip map, mirroring generate-qaida-audio.py order.
const CLIPS = new Map();
QAIDA_LETTERS.forEach((l, i) => CLIPS.set(l.letter, `letter-${String(i + 1).padStart(2, '0')}.mp3`));
QAIDA_LETTERS.forEach((l, i) => CLIPS.set(l.example, `example-${String(i + 1).padStart(2, '0')}.mp3`));
let n = 0;
for (const mark of [...HARAKAT, ...TANWEEN]) {
  for (const letter of PRACTICE_LETTERS) {
    n += 1;
    CLIPS.set(letter + mark.mark, `form-${String(n).padStart(3, '0')}.mp3`);
  }
}
for (const form of [...MADD_SETS.flatMap((s) => s.forms), ...SUKOON_FORMS, ...SHADDA_FORMS]) {
  n += 1;
  CLIPS.set(form, `form-${String(n).padStart(3, '0')}.mp3`);
}

let current = null;

// URL candidates for a clip, most specific first. Absolute path works in
// the APK (https://localhost) and OTA bundle; the document-relative form
// covers bundle servers that mount assets under a sub-path, where an
// absolute /qaida-audio/... would 404 and Android WebView reports a
// media error. Trying both makes playback independent of the mount point.
function clipUrls(file) {
  const urls = [BASE + file];
  try {
    const rel = new URL(`qaida-audio/${file}`, document.baseURI).href;
    if (!urls.includes(rel)) urls.push(rel);
  } catch { /* ignore */ }
  return urls;
}

// Play one clip file with URL fallbacks. onStatus('error', detail) where
// detail carries the media error code so failures are diagnosable.
function playClipFile(file, onStatus, onEnded) {
  try { current?.pause(); } catch { /* ignore */ }
  const urls = clipUrls(file);
  let attempt = 0;
  const tryNext = () => {
    if (attempt >= urls.length) { onStatus?.('error', lastDetail); return; }
    const audio = new Audio();
    current = audio;
    audio.preload = 'auto';
    audio.src = urls[attempt++];
    audio.onplay = () => onStatus?.('playing');
    audio.onended = () => (onEnded ? onEnded() : onStatus?.('ended'));
    audio.onerror = () => {
      lastDetail = `code ${audio.error?.code ?? '?'} ${audio.currentSrc || urls[attempt - 1]}`;
      tryNext();
    };
    audio.load();
    audio.play().catch((e) => {
      // NotAllowedError = autoplay policy, retrying another URL won't help.
      if (e && e.name === 'NotAllowedError') { onStatus?.('error', 'autoplay-blocked'); return; }
      lastDetail = `${e?.name || 'play-failed'} ${urls[attempt - 1]}`;
      tryNext();
    });
  };
  let lastDetail = 'unknown';
  tryNext();
}

function speakTts(text, onStatus) {
  try {
    if (!('speechSynthesis' in window)) throw new Error('no-tts');
    const synth = window.speechSynthesis;
    const utter = () => {
      const voice = synth.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('ar'));
      if (!voice) { onStatus?.('error'); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice.lang;
      u.voice = voice;
      u.rate = 0.75;
      u.onend = () => onStatus?.('ended');
      u.onerror = () => onStatus?.('error');
      synth.cancel();
      synth.speak(u);
      onStatus?.('playing');
    };
    if (synth.getVoices().length) utter();
    else {
      synth.onvoiceschanged = () => { synth.onvoiceschanged = null; utter(); };
      setTimeout(() => { if (!synth.speaking) utter(); }, 600);
    }
  } catch {
    onStatus?.('error');
  }
}

// playQaidaAudio(text, onStatus) — onStatus: 'playing' | 'ended' | 'error'
// For "letter example" combined text, plays letter clip then example clip.
export function playQaidaAudio(text, onStatus) {
  const parts = String(text).split(' ').filter(Boolean);
  const queue = parts.length > 1 && parts.every((p) => CLIPS.has(p)) ? parts : [text];
  let i = 0;
  const next = () => {
    if (i >= queue.length) { onStatus?.('ended'); return; }
    const part = queue[i++];
    const file = CLIPS.get(part);
    if (!file) { speakTts(part, (s) => (s === 'ended' ? next() : onStatus?.(s))); return; }
    playClipFile(file, (s, detail) => {
      if (s === 'error') speakTts(part, (t) => (t === 'ended' ? next() : onStatus?.(t, detail)));
      else onStatus?.(s);
    }, next);
  };
  next();
}

export function qaidaClipCount() { return CLIPS.size; }

// Per-letter form clips (qaida-audio/forms/NN-<id>.mp3) — play by file so
// the popup grid always uses the exact form clip, even where a lesson
// chart clip exists for the same glyph in another voice.
for (const l of QAIDA_LETTERS) {
  for (const f of letterForms(l)) {
    // Prefer the per-letter form clip: zabar/zer/pesh/tanween are real
    // human recordings, lesson-chart clips for the same glyph are older.
    CLIPS.set(f.glyph, f.clip);
  }
}

export function playQaidaClip(file, onStatus) {
  playClipFile(file, onStatus, null);
}
