/**
 * Pure OTA decision logic (no Capacitor imports, unit-testable).
 *
 * Bug fixed 2026-12-15: the old code returned early whenever the offered
 * version was already in CapacitorUpdater.list() — even if that bundle
 * was in `error` status (rolled back) or had downloaded but never got
 * queued with next(). One bad first attempt therefore blocked that
 * version forever, silently. Now:
 *  - existing bundle success/pending  -> queue it again with next()
 *  - existing bundle error/deleted    -> delete it, download fresh
 *  - no existing bundle               -> download
 */

/** Compare dotted numeric versions: 1 if a > b, -1 if a < b, 0 if equal. */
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

/**
 * Decide what to do about an offered manifest version.
 * @returns {{action:'none'|'queue-existing'|'redownload'|'download', bundle?:object}}
 */
export function decideOtaAction(manifestVersion, currentVersion, bundles) {
  if (!manifestVersion || compareVersions(manifestVersion, currentVersion) <= 0) {
    return { action: 'none' };
  }
  const existing = (bundles || []).find((b) => b && b.version === manifestVersion);
  if (!existing) return { action: 'download' };
  if (existing.status === 'success' || existing.status === 'pending') {
    return { action: 'queue-existing', bundle: existing };
  }
  // error / deleted / deleting / downloading-stuck: start clean.
  return { action: 'redownload', bundle: existing };
}
