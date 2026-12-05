// Verifies every t('key'), toast('key') and t(`pattern.${x}`) used in src/ exists in the English language file,
// and that the Arabic file has exactly the same keys. Run: node scripts/check-i18n.mjs
import { build } from 'esbuild';
import { readFileSync, readdirSync, statSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const root = new URL('..', import.meta.url).pathname;
const out = mkdtempSync(join(tmpdir(), 'i18n-'));
async function load(name) {
  const file = join(out, `${name}.mjs`);
  await build({ entryPoints: [join(root, `src/i18n/${name}/index.ts`)], bundle: true, format: 'esm', outfile: file, logLevel: 'silent' });
  return (await import(pathToFileURL(file).href))[name];
}
const en = await load('en');
const ar = await load('ar');
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [p + k] : flat(v, `${p}${k}.`)));
const enKeys = new Set(flat(en));
const arKeys = new Set(flat(ar));

const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) { if (!p.includes('i18n')) walk(p); } else if (/\.(tsx?|ts)$/.test(f)) files.push(p); });
walk(join(root, 'src'));

const missing = new Set(); const patterns = new Set(); let used = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\b(?:t|toast)\(\s*'([a-zA-Z0-9_.]+)'/g)) { used++; if (!enKeys.has(m[1])) missing.add(`${m[1]}  (${f.replace(root, '')})`); }
  for (const m of src.matchAll(/\bt\(\s*`([^`]+)`/g)) {
    used++;
    const re = new RegExp('^' + m[1].replace(/\./g, '\\.').replace(/\$\{[^}]+\}/g, '[^.]+') + '$');
    if (![...enKeys].some((k) => re.test(k))) patterns.add(`${m[1]}  (${f.replace(root, '')})`);
  }
  // any string literal that looks like a key in a known namespace (catches ternaries)
  for (const m of src.matchAll(/'([a-z][a-zA-Z]*\.[a-zA-Z0-9_.]+)'/g)) {
    const ns = m[1].split('.')[0];
    if (ns in en && !enKeys.has(m[1]) && !m[1].endsWith('.') && !/\.(tsx?|css|om|com|pdf)$/.test(m[1])) missing.add(`${m[1]}  (${f.replace(root, '')}) [literal]`);
  }
  // packed notification texts 'notif.x|...' in data
  for (const m of src.matchAll(/'((?:notif|rc)\.[a-zA-Z]+)\|/g)) { used++; if (!enKeys.has(m[1])) missing.add(`${m[1]}  (${f.replace(root, '')})`); }
  for (const m of src.matchAll(/`((?:notif|rc)\.[a-zA-Z]+)\|/g)) { used++; if (!enKeys.has(m[1])) missing.add(`${m[1]}  (${f.replace(root, '')})`); }
}
const onlyEn = [...enKeys].filter((k) => !arKeys.has(k));
const onlyAr = [...arKeys].filter((k) => !enKeys.has(k));
console.log(`keys: en=${enKeys.size} ar=${arKeys.size} · usages checked=${used}`);
if (missing.size) { console.log('\nMISSING static keys:'); missing.forEach((m) => console.log('  ', m)); }
if (patterns.size) { console.log('\nUNMATCHED dynamic keys:'); patterns.forEach((m) => console.log('  ', m)); }
if (onlyEn.length) console.log(`\nIn English but not Arabic: ${onlyEn.length}`, onlyEn.slice(0, 10));
if (onlyAr.length) console.log(`\nIn Arabic but not English: ${onlyAr.length}`, onlyAr.slice(0, 10));
process.exit(missing.size || patterns.size || onlyEn.length || onlyAr.length ? 1 : 0);
