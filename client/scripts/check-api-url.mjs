import fs from 'fs';
const files = ['.env.production.local', '.env.local', '.env.production', '.env'];
let url = process.env.VITE_API_BASE_URL || '';
for (const f of files) {
  if (url) break;
  try {
    const m = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').match(/^VITE_API_BASE_URL=(.+)$/m);
    if (m) url = m[1].trim();
  } catch {}
}
if (!url || /localhost|127\.0\.0\.1/.test(url) || !url.startsWith('https://')) {
  console.error('ERROR: VITE_API_BASE_URL must be a public https URL for mobile build. Got:', url || '(unset)');
  process.exit(1);
}
console.log('API URL OK:', url);
