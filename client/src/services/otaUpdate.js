/**
 * Self-hosted OTA (over-the-air) web-bundle updates for the SIRAAJ app.
 *
 * Manual mode of @capgo/capacitor-updater — no Capgo cloud account.
 * The update manifest + bundle zip live on our own Oracle server:
 *   GET https://92.6.2.219.sslip.io/updates/latest.json
 *     -> { "version": "1.2.1", "url": "https://.../updates/bundle-1.2.1.zip" }
 *
 * Safety rules (showcase-critical):
 *  - Native only; on the web this is a complete no-op.
 *  - notifyAppReady() is called first, so a bundle that booted fine is
 *    marked good. If a future bundle crashes before this call, the
 *    plugin rolls back to the previous working bundle automatically.
 *  - A newer bundle is downloaded in the background and queued with
 *    next() — it applies on the NEXT app launch/backgrounding, never
 *    by force-reloading while a child is using the app.
 *  - Every failure is swallowed silently. No UI, no error dialogs,
 *    no blocking. Worst case the app just keeps the current bundle.
 */
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import API_BASE from './api.js';
import { BUNDLE_VERSION } from '../version.js';

const MANIFEST_URL = `${API_BASE}/updates/latest.json`;
const CHECK_TIMEOUT_MS = 8000;

/** Compare dotted numeric versions: returns 1 if a > b, -1 if a < b, 0 if equal. */
export function compareVersions(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

async function fetchManifest() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await fetch(MANIFEST_URL, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data.version !== 'string' || typeof data.url !== 'string') {
      return null;
    }
    if (!data.url.startsWith('https://')) return null;
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function initOtaUpdates() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    // Mark the currently running bundle as good before anything else.
    await CapacitorUpdater.notifyAppReady();
  } catch {
    /* never block startup */
  }
  try {
    const manifest = await fetchManifest();
    if (!manifest) return;
    if (compareVersions(manifest.version, BUNDLE_VERSION) <= 0) return;

    // Skip if this version is already downloaded/queued.
    try {
      const { bundles } = await CapacitorUpdater.list();
      if (bundles?.some((b) => b.version === manifest.version)) return;
    } catch {
      /* list is best-effort */
    }

    const bundle = await CapacitorUpdater.download({
      version: manifest.version,
      url: manifest.url,
      ...(manifest.checksum ? { checksum: manifest.checksum } : {}),
    });
    // Apply on next launch/backgrounding — no mid-session reload.
    await CapacitorUpdater.next({ id: bundle.id });
  } catch {
    /* silent: keep current bundle */
  }
}
