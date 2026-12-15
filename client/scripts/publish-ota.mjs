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
const upload = process.argv.includes('--upload');
const test = process.argv.includes('--test');

// --- Required build env guard -------------------------------------------
// OTA 1.2.1 shipped without VITE_SUPABASE_* (built in a clone whose .env
// had demo values), which broke login on the phone. A bundle must NEVER
// publish without the real Supabase config again: load the same env files
// Vite would, require the values, and verify them inside dist/ after the
// build (below) before zipping or uploading anything.
function loadEnvFiles() {
  const values = {};
  // Vite precedence (lowest to highest) for a production build.
  for (const name of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    const file = path.join(clientDir, name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let value = m[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      values[m[1]] = value;
    }
  }
  return values;
}

const fileEnv = loadEnvFiles();
const pick = (key) => process.env[key] || fileEnv[key] || '';
const SUPABASE_URL = pick('VITE_SUPABASE_URL').trim();
const SUPABASE_ANON_KEY = pick('VITE_SUPABASE_ANON_KEY').trim();
const API_BASE = (pick('VITE_API_BASE_URL') || 'https://92.6.2.219.sslip.io').trim();

const envErrors = [];
let supabaseHost = '';
try {
  supabaseHost = new URL(SUPABASE_URL).hostname;
} catch { /* handled below */ }
if (!SUPABASE_URL) envErrors.push('VITE_SUPABASE_URL is missing');
else if (!supabaseHost.endsWith('.supabase.co')) {
  envErrors.push(`VITE_SUPABASE_URL host "${supabaseHost || SUPABASE_URL}" is not a *.supabase.co host`);
} else if (supabaseHost === 'demo.supabase.co') {
  envErrors.push('VITE_SUPABASE_URL points at demo.supabase.co — refusing to publish a demo bundle');
}
if (!SUPABASE_ANON_KEY) envErrors.push('VITE_SUPABASE_ANON_KEY is missing');
else if (/demo|placeholder|your[-_]/i.test(SUPABASE_ANON_KEY)) {
  envErrors.push('VITE_SUPABASE_ANON_KEY looks like a placeholder — refusing to publish');
}
if (!/^https:\/\//.test(API_BASE)) envErrors.push(`VITE_API_BASE_URL "${API_BASE}" is not an https URL`);
if (envErrors.length) {
  console.error('\nOTA publish aborted — required build env is not safe:');
  for (const e of envErrors) console.error(`  - ${e}`);
  console.error('Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and VITE_API_BASE_URL');
  console.error('in client/.env.production.local (or the shell) and re-run. Nothing was built or uploaded.');
  process.exit(1);
}
console.log(`Env guard OK: Supabase host ${supabaseHost}, API base ${API_BASE}`);

const versionSrc = fs.readFileSync(path.join(clientDir, 'src/version.js'), 'utf8');
const version = versionSrc.match(/BUNDLE_VERSION\s*=\s*'([^']+)'/)?.[1];
if (!version) { console.error('BUNDLE_VERSION not found in src/version.js'); process.exit(1); }
const publishVersion = test ? `${version}-test` : version;

// Android versionName lag check: the APK version shown on the phone comes
// from android/app/build.gradle, NOT from BUNDLE_VERSION. It sat at 1.2.0
// through bundle 1.2.9 because nothing bumped it. Warn loudly on mismatch
// (OTA still publishes; the fix lands with his next APK rebuild).
{
  const gradlePath = path.join(clientDir, 'android/app/build.gradle');
  const gradle = fs.existsSync(gradlePath) ? fs.readFileSync(gradlePath, 'utf8') : '';
  const androidName = gradle.match(/versionName\s+"([^"]+)"/)?.[1];
  const androidCode = gradle.match(/versionCode\s+(\d+)/)?.[1];
  const [maj, min, pat] = version.split('.').map(Number);
  const expectedCode = String(maj * 1000 + min * 100 + pat);
  if (androidName !== version || androidCode !== expectedCode) {
    console.warn(`\nWARNING: Android versionName "${androidName}" (code ${androidCode}) lags bundle ${version} (expected code ${expectedCode}).`);
    console.warn('Bump versionName/versionCode in android/app/build.gradle before his next APK rebuild,');
    console.warn('or the installed APK will keep showing the old version on the phone.\n');
  } else {
    console.log(`Android version OK: versionName ${androidName}, versionCode ${androidCode}`);
  }
}

console.log(`Building bundle ${publishVersion} with API base ${API_BASE} ...`);
execSync('npm run build', {
  cwd: clientDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_API_BASE_URL: API_BASE,
    VITE_SUPABASE_URL: SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: SUPABASE_ANON_KEY,
    // A published bundle is never a demo bundle.
    VITE_DEMO_MODE: 'false',
  },
});

const distDir = path.join(clientDir, 'dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('dist/index.html missing — build failed?'); process.exit(1);
}

// Verify the built assets really carry the production config before
// zipping/uploading. This is the check that would have caught 1.2.1.
{
  const apiHost = new URL(API_BASE).hostname;
  let sawSupabase = false;
  let sawApi = false;
  let sawDemo = false;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|mjs|html|json|webmanifest|txt)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (text.includes(supabaseHost)) sawSupabase = true;
        if (text.includes(apiHost)) sawApi = true;
        if (text.includes('demo.supabase.co')) sawDemo = true;
      }
    }
  };
  walk(distDir);
  const problems = [];
  if (sawDemo) problems.push('dist contains demo.supabase.co');
  if (!sawSupabase) problems.push(`dist does not contain Supabase host ${supabaseHost}`);
  if (!sawApi) problems.push(`dist does not contain API host ${apiHost}`);
  if (problems.length) {
    console.error('\nOTA publish aborted — built bundle failed config verification:');
    for (const p of problems) console.error(`  - ${p}`);
    console.error('Nothing was zipped or uploaded.');
    process.exit(1);
  }
  console.log(`Bundle verification OK: ${supabaseHost} present, ${apiHost} present, no demo.supabase.co`);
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
