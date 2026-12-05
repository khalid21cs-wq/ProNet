// Generates the design-token outputs from tokens.json (the single source of truth):
//   tokens.css                 CSS custom properties + text style classes
//   src/styles/media.css       @custom-media rules for the breakpoints (compiled by postcss-custom-media)
//   src/styles/breakpoints.ts  the same breakpoints as numbers, for useBreakpoint() and matchMedia
// Run with `npm run tokens` after editing tokens.json. `npm run tokens -- --check` fails if any output is stale.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(path.join(root, 'tokens.json'), 'utf8'));
const check = process.argv.includes('--check');
const HEADER = 'Generated from tokens.json by scripts/build-tokens.mjs. Do not edit by hand: run `npm run tokens`.';

const line = (name, value, usage) => `  --${name}: ${value};${usage ? `  /* ${usage} */` : ''}`;
const group = (key) => tokens[key]?.tokens ?? [];

// ---------- tokens.css ----------
const css = [`/* ProNet design tokens. ${HEADER} */`, ':root {'];
for (const t of group('color')) css.push(line(t.name, t.value.light, t.usage));
css.push(line('font-sans', tokens.type.families.sans), line('font-arabic', tokens.type.families.arabic));
for (const key of ['spacing', 'radius', 'shadow']) for (const t of group(key)) css.push(line(t.name, t.value));
css.push('  /* Breakpoints: for reference and JS only. Media queries use the @custom-media names in src/styles/media.css. */');
for (const t of group('breakpoint')) css.push(line(`bp-${t.name}`, t.value, t.usage));
for (const key of ['layout', 'zIndex']) for (const t of group(key)) css.push(line(t.name, t.value, t.usage));
css.push('}');
for (const g of tokens.type.groups) {
  for (const s of g.styles) {
    css.push(`.text-${s.name} { font-family: var(--font-${g.family}); font-size: ${s.fontSize}; line-height: ${s.lineHeight}; font-weight: ${s.fontWeight}; }`);
  }
}

// ---------- media.css ----------
const bps = group('breakpoint');
const px = (v) => Number.parseFloat(v);
const media = [`/* ${HEADER} */`, `/* Mobile-first: write mobile styles first, then wrap larger layouts in @media (--tablet) etc. */`];
media.push(`@custom-media --mobile (max-width: ${px(bps[0].value) - 0.02}px);`);
for (const t of bps) media.push(`@custom-media --${t.name} (min-width: ${t.value});`);
media.push('@custom-media --can-hover (hover: hover) and (pointer: fine);');
media.push('@custom-media --standalone (display-mode: standalone);');
media.push('@custom-media --reduced-motion (prefers-reduced-motion: reduce);');

// ---------- breakpoints.ts ----------
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const ts = [`// ${HEADER}`, '', 'export const BREAKPOINTS = {'];
for (const t of bps) ts.push(`  ${camel(t.name)}: ${px(t.value)},`);
ts.push('} as const;', '', 'export type Breakpoint = \'mobile\' | keyof typeof BREAKPOINTS;', '');
ts.push('/** Media queries matching the @custom-media rules in media.css, for window.matchMedia. */');
ts.push('export const MEDIA = {');
for (const t of bps) ts.push(`  ${camel(t.name)}: '(min-width: ${t.value})',`);
ts.push(`  canHover: '(hover: hover) and (pointer: fine)',`, `  standalone: '(display-mode: standalone)',`, '} as const;');

// ---------- write ----------
const outputs = [
  ['tokens.css', css.join('\n') + '\n'],
  ['src/styles/media.css', media.join('\n') + '\n'],
  ['src/styles/breakpoints.ts', ts.join('\n') + '\n'],
];
let stale = 0;
for (const [rel, content] of outputs) {
  const file = path.join(root, rel);
  let current = '';
  try { current = readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); } catch { /* new file */ }
  if (current === content) { console.log(`unchanged  ${rel}`); continue; }
  if (check) { console.error(`stale      ${rel}`); stale++; continue; }
  writeFileSync(file, content);
  console.log(`written    ${rel}`);
}
if (stale) { console.error('Design tokens are out of date: run `npm run tokens`.'); process.exit(1); }
