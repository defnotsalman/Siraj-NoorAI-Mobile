#!/usr/bin/env node
/**
 * Publish an OTA web-bundle update for the SIRAAJ app.
 *
 * Usage:
 *   node scripts/publish-ota.mjs            build + zip + manifest (local only)
 *   node scripts/publish-ota.mjs --upload   also upload to the Oracle server
 *   node scripts/publish-ota.mjs --upload --test
 *                                           upload as test manifest only
 *                                           (/updates/test-latest.json, app ignores it)
 *
 * Before publishing a real update: bump BUNDLE_VERSION in src/version.js
 * (and package.json "version") to the new version, e.g. 1.2.1.
 * The app downloads the bundle in the background and applies it on the
 * next launch. Native/plugin changes still need a new APK.
 */
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const clientDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const API_BASE = process.env.VITE_API_BASE_URL || 'https://92.6.2.219.sslip.io';
const upload = process.argv.includes('--upload');
const test = process.argv.includes('--test');

const versionSrc = fs.readFileSync(path.join(clientDir, 'src/version.js'), 'utf8');
const version = versionSrc.match(/BUNDLE_VERSION\s*=\s*'([^']+)'/)?.[1];
if (!version) { console.error('BUNDLE_VERSION not found in src/version.js'); process.exit(1); }
const publishVersion = test ? `${version}-test` : version;

console.log(`Building bundle ${publishVersion} with API base ${API_BASE} ...`);
execSync('npm run build', {
  cwd: clientDir,
  stdio: 'inherit',
  env: { ...process.env, VITE_API_BASE_URL: API_BASE },
});

const distDir = path.join(clientDir, 'dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('dist/index.html missing — build failed?'); process.exit(1);
}

const outDir = path.join(clientDir, 'ota-out');
fs.mkdirSync(outDir, { recursive: true });
const zipName = `bundle-${publishVersion}.zip`;
const zipPath = path.join(outDir, zipName);
fs.rmSync(zipPath, { force: true });

// Zip with index.html at the zip root (required by capacitor-updater).
// Prefer python3 (present on the Muse VM and most dev machines).
try {
  execSync(
    `python3 -c "import zipfile,os,sys; d=sys.argv[1]; z=zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED); [z.write(os.path.join(r,f), os.path.relpath(os.path.join(r,f), d)) for r,_,fs in os.walk(d) for f in fs]; z.close()" "${distDir}" "${zipPath}"`,
    { stdio: 'inherit' },
  );
} catch {
  execSync(`cd "${distDir}" && zip -qr "${zipPath}" .`, { stdio: 'inherit' });
}

const zipBytes = fs.readFileSync(zipPath);
const checksum = createHash('sha256').update(zipBytes).digest('hex');
const manifest = {
  version: publishVersion,
  url: `${API_BASE}/updates/${zipName}`,
  checksum,
};
const manifestName = test ? 'test-latest.json' : 'latest.json';
const manifestPath = path.join(outDir, manifestName);
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Bundle: ${zipPath} (${(zipBytes.length / 1024 / 1024).toFixed(2)} MB)`);
console.log(`Manifest: ${manifestPath}`, manifest);

if (upload) {
  // Upload through the PC jump host to Oracle micro-1 (~/app/updates/).
  // Uses the same route as ~/workspace/tools/oracle-ssh.py.
  const helper = path.join(clientDir, '..', '..', 'tools', 'oracle-ssh.py');
  const py = `
import importlib.util, subprocess, sys
spec = importlib.util.spec_from_file_location("o", ${JSON.stringify(helper)})
o = importlib.util.module_from_spec(spec); spec.loader.exec_module(o)
cfg = o._config()
out, err, rc = o.ssh("micro1", "mkdir -p ~/app/updates")
if rc != 0: raise SystemExit(err)
for local, remote in [(sys.argv[1], sys.argv[2]), (sys.argv[3], sys.argv[4])]:
    r = subprocess.run(["scp", "-F", cfg, local, f"micro1:{remote}"], capture_output=True, timeout=600)
    print(r.stdout.decode(), r.stderr.decode())
    if r.returncode != 0: raise SystemExit("scp failed")
out, err, rc = o.ssh("micro1", f"ls -la {sys.argv[2]} {sys.argv[4]}")
print(out)
print("upload ok")
`;
  const tmpPy = path.join(outDir, '_upload.py');
  fs.writeFileSync(tmpPy, py);
  execSync(
    `python3 "${tmpPy}" "${zipPath}" "app/updates/${zipName}" "${manifestPath}" "app/updates/${manifestName}"`,
    { stdio: 'inherit' },
  );
  console.log(`Verify: curl -I ${API_BASE}/updates/${manifestName}`);
  console.log(`Verify: curl -I ${API_BASE}/updates/${zipName}`);
} else {
  console.log('Local only. Re-run with --upload to publish to the Oracle server.');
}
