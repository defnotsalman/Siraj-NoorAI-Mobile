/**
 * Self-hosted OTA (over-the-air) web-bundle updates for the SIRAAJ app.
 *
 * Manual mode of @capgo/capacitor-updater — no Capgo cloud account.
 * Manifest + bundle zip live on our Oracle server:
 *   GET https://92.6.2.219.sslip.io/updates/latest.json
 *     -> { "version": "1.2.4", "url": "https://.../bundle-1.2.4.zip",
 *          "checksum": "<sha256 hex of the zip>" }
 *
 * Rules:
 *  - Native only; on the web this is a no-op (status still recorded).
 *  - notifyAppReady() first, so a bundle that booted is marked good;
 *    a bundle crashing before it rolls back automatically.
 *  - Newer bundle downloads in background, queued with next() — applies
 *    on next launch/backgrounding, never mid-session.
 *  - Already-downloaded bundles are RE-queued every launch until they
 *    apply; error-status bundles are deleted and re-downloaded.
 *    (Old code skipped any already-listed version forever — one failed
 *    attempt silently blocked that version. Fixed 2026-12-15.)
 *  - Every outcome is recorded to localStorage and shown in Settings,
 *    so a stuck update is visible instead of silent.
 */
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import API_BASE from './api.js';
import { BUNDLE_VERSION } from '../version.js';
import { compareVersions, decideOtaAction } from './otaLogic.js';

export { compareVersions };

const MANIFEST_URL = `${API_BASE}/updates/latest.json`;
const CHECK_TIMEOUT_MS = 8000;
const STATUS_KEY = 'siraaj_ota_status';

export function getOtaStatus() {
  try {
    const raw = localStorage.getItem(STATUS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function recordStatus(patch) {
  try {
    const prev = getOtaStatus() || {};
    const next = { ...prev, ...patch, bundleVersion: BUNDLE_VERSION, at: new Date().toISOString() };
    localStorage.setItem(STATUS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

async function fetchManifest() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await fetch(MANIFEST_URL, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data.version !== 'string' || typeof data.url !== 'string') {
      throw new Error('manifest shape invalid');
    }
    if (!data.url.startsWith('https://')) throw new Error('manifest url not https');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Check for an update and queue it. Returns a result object describing
 * exactly what happened (also recorded for the Settings debug line).
 */
export async function checkForOtaUpdate() {
  if (!Capacitor.isNativePlatform()) {
    return recordStatus({ result: 'web-noop', detail: 'OTA sirf phone app mein chalta hai' });
  }
  try {
    const manifest = await fetchManifest();
    let bundles = [];
    try {
      const listed = await CapacitorUpdater.list();
      bundles = listed?.bundles || [];
    } catch { /* list is best-effort */ }

    const decision = decideOtaAction(manifest.version, BUNDLE_VERSION, bundles);
    if (decision.action === 'none') {
      return recordStatus({ result: 'up-to-date', offered: manifest.version, detail: 'App pehle se latest hai' });
    }
    if (decision.action === 'queue-existing') {
      await CapacitorUpdater.next({ id: decision.bundle.id });
      return recordStatus({
        result: 'queued-existing', offered: manifest.version,
        detail: `Update ${manifest.version} download ho chuka tha, dobara queue kar diya — app band karke kholein`,
      });
    }
    if (decision.action === 'redownload') {
      try { await CapacitorUpdater.delete({ id: decision.bundle.id }); } catch { /* may already be gone */ }
    }
    const bundle = await CapacitorUpdater.download({
      version: manifest.version,
      url: manifest.url,
      ...(manifest.checksum ? { checksum: manifest.checksum } : {}),
    });
    await CapacitorUpdater.next({ id: bundle.id });
    return recordStatus({
      result: 'downloaded-queued', offered: manifest.version,
      detail: `Update ${manifest.version} download ho gaya — app band karke dobara kholein to lag jaye ga`,
    });
  } catch (err) {
    return recordStatus({
      result: 'error',
      detail: String(err?.message || err || 'unknown error').slice(0, 200),
    });
  }
}

export async function initOtaUpdates() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch { /* never block startup */ }
  // Record which native bundle is actually running (builtin vs OTA).
  try {
    const current = await CapacitorUpdater.current();
    recordStatus({
      runningBundle: current?.bundle?.version || 'builtin',
      runningStatus: current?.bundle?.status || '',
    });
  } catch { /* best-effort */ }
  await checkForOtaUpdate();
}
