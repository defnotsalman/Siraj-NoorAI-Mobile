// Reactive feedback only — a soft wooden "tok", a two-note chime, a gentle
// retry tone. No music, ever. Respects parent toggles (Settings) and
// prefers-reduced-motion (haptics off). All best-effort: never throws.
const SOUND_KEY = 'siraaj_feedback_sound';
const HAPTIC_KEY = 'siraaj_feedback_haptic';
export const FEEDBACK_EVENT = 'siraajFeedbackUpdated';

function flag(key, fallback = true) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === '1';
  } catch { return fallback; }
}
export const feedbackSoundOn = () => flag(SOUND_KEY, true);
export const feedbackHapticOn = () => flag(HAPTIC_KEY, true);
export function setFeedbackSound(on) {
  try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch { /* ignore */ }
  try { window.dispatchEvent(new Event(FEEDBACK_EVENT)); } catch { /* ignore */ }
}
export function setFeedbackHaptic(on) {
  try { localStorage.setItem(HAPTIC_KEY, on ? '1' : '0'); } catch { /* ignore */ }
  try { window.dispatchEvent(new Event(FEEDBACK_EVENT)); } catch { /* ignore */ }
}
export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let ctx = null;
function tone(freq, at, dur, gain = 0.08, type = 'sine') {
  if (!feedbackSoundOn()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration, never an error */ }
}
function buzz(pattern) {
  if (!feedbackHapticOn() || reducedMotion()) return;
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
}
export const feedback = {
  tap() { tone(660, 0, 0.07, 0.04, 'triangle'); buzz(8); },
  correct() { tone(784, 0, 0.14, 0.07); tone(1046, 0.1, 0.2, 0.07); buzz([12, 40, 12]); },
  retry() { tone(392, 0, 0.16, 0.05); buzz(20); },
  listen() { tone(523, 0, 0.1, 0.05, 'triangle'); buzz(10); },
  done() { tone(659, 0, 0.14, 0.07); tone(784, 0.12, 0.14, 0.07); tone(1046, 0.24, 0.26, 0.08); buzz([14, 50, 14, 50, 24]); },
};
