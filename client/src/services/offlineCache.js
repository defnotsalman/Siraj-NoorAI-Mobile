import API_BASE from './api';

// ─────────────────────────────────────────────────────────────────────────────
// offlineCache.js — offline pack (Phase 14 quick win).
//
// Inside the Capacitor APK there is no service worker (deliberately skipped
// in main.jsx so updates never serve a stale UI), so story/quiz/Quran JSON
// is cached in localStorage instead: network-first, cache fallback.
// The pack downloads story list + every story's text/quiz + surah list.
// Story VIDEOS (200–312 MB each) are never downloaded; recitation and
// Ask Noor still need internet (AI engine). Qaida audio is already bundled
// in the app and works offline without this pack.
// ─────────────────────────────────────────────────────────────────────────────

const PREFIX = 'offlineCache:';
const PACK_META_KEY = 'offlinePackMeta';

function cacheKey(url) {
  return PREFIX + url;
}

export function readCache(url) {
  try {
    const raw = localStorage.getItem(cacheKey(url));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && 'data' in parsed ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCache(url, data) {
  try {
    localStorage.setItem(cacheKey(url), JSON.stringify({ at: Date.now(), data }));
    return true;
  } catch {
    return false; // quota full — caller counts it, never crashes
  }
}

/**
 * Network-first JSON fetch with localStorage fallback.
 * Returns { data, fromCache, cachedAt } — throws only when both fail.
 */
export async function fetchJsonCached(url, { timeoutMs = 8000 } = {}) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    writeCache(url, data);
    return { data, fromCache: false, cachedAt: Date.now() };
  } catch (err) {
    const cached = readCache(url);
    if (cached) return { data: cached.data, fromCache: true, cachedAt: cached.at };
    throw err;
  }
}

/** Download the offline pack: stories + story details/quiz + surah list. */
export async function downloadOfflinePack(onProgress) {
  const result = { stories: 0, details: 0, quizzes: 0, surahs: false, failed: 0, bytes: 0 };
  const list = await fetchJsonCached(`${API_BASE}/api/stories`);
  const stories = Array.isArray(list.data) ? list.data : [];
  result.stories = stories.length;

  for (let i = 0; i < stories.length; i += 1) {
    const url = `${API_BASE}/api/stories/${stories[i].id}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (writeCache(url, data)) {
        result.details += 1;
        result.bytes += JSON.stringify(data).length;
      } else {
        result.failed += 1;
      }
    } catch {
      result.failed += 1;
    }
    // Quiz questions (Urdu) so quizzes open offline; grading on submit
    // still needs internet.
    try {
      const quizUrl = `${API_BASE}/api/quiz/${stories[i].id}?lang=ur`;
      const qr = await fetch(quizUrl, { signal: AbortSignal.timeout(15000) });
      if (qr.ok) {
        const qd = await qr.json();
        if (writeCache(quizUrl, qd)) result.quizzes += 1;
      }
    } catch { /* quiz pack is best-effort per story */ }
    onProgress?.(i + 1, stories.length);
  }

  try {
    await fetchJsonCached(`${API_BASE}/api/quran/surahs`);
    result.surahs = true;
  } catch {
    result.failed += 1;
  }

  try {
    localStorage.setItem(PACK_META_KEY, JSON.stringify({ at: Date.now(), ...result }));
  } catch { /* meta is best-effort */ }
  return result;
}

export function getOfflineStatus() {
  let meta;
  try {
    meta = JSON.parse(localStorage.getItem(PACK_META_KEY) || 'null');
  } catch {
    meta = null;
  }
  return {
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
    packAt: meta?.at || null,
    details: meta?.details || 0,
    stories: meta?.stories || 0,
  };
}
