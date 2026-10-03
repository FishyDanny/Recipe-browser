// WCAG contrast check for the theme tokens in src/app/globals.css.
// Run: node scripts/check-contrast.mjs
// It reads the @theme block, so the numbers always match the committed file,
// and exits non-zero if a pairing the site uses for text falls below AA.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const cssPath = process.argv[2] ?? path.join(here, '..', 'src', 'app', 'globals.css');
const css = readFileSync(cssPath, 'utf8');

/** @type {Record<string, string>} */
const tokens = { white: '#ffffff' };
for (const match of css.matchAll(/--color-([a-z]+(?:-\d+)?):\s*(#[0-9a-fA-F]{6})/g)) {
  tokens[match[1]] = match[2];
}

function channel(value) {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** @type {Array<[string, string, number]>} foreground, background, minimum ratio */
const checks = [];

// Body and secondary text on the page, cards and panels.
for (const fg of ['stone-400', 'stone-500', 'stone-600', 'stone-700', 'stone-800', 'stone-900']) {
  for (const bg of ['white', 'stone-50', 'stone-100']) checks.push([fg, bg, 4.5]);
}
for (const fg of ['stone-600', 'stone-700', 'stone-800', 'stone-900']) checks.push([fg, 'stone-200', 4.5]);

// Sage (emerald) text and badges.
for (const fg of ['emerald-600', 'emerald-700', 'emerald-800', 'emerald-900']) {
  for (const bg of ['white', 'stone-50', 'emerald-50', 'emerald-100']) checks.push([fg, bg, 4.5]);
}

// Terracotta text and badges.
for (const fg of ['tomato-700', 'tomato-800']) {
  for (const bg of ['white', 'stone-50', 'stone-100', 'tomato-50', 'tomato-100']) checks.push([fg, bg, 4.5]);
}

// White text on filled buttons and dark panels.
for (const bg of ['tomato-600', 'tomato-700', 'emerald-600', 'emerald-700', 'emerald-800', 'stone-700', 'stone-800', 'stone-900']) {
  checks.push(['white', bg, 4.5]);
}

// Light text on the dark ink panel (the home page converter heading).
for (const fg of ['stone-50', 'stone-100', 'stone-200', 'stone-300']) checks.push([fg, 'stone-900', 4.5]);

// tomato-600 is the focus outline (needs 3:1 as a non-text indicator) and a link colour.
checks.push(['tomato-600', 'white', 4.5], ['tomato-600', 'stone-50', 4.5], ['tomato-600', 'stone-100', 3]);

// The Social Table base pair.
checks.push(['ink', 'warm', 4.5], ['ink', 'white', 4.5]);

// Fill and accent colours, listed for reference: not used for text.
const reference = [
  ['white', 'terra'],
  ['white', 'sage'],
  ['terra', 'white'],
  ['sage', 'white'],
];

let failures = 0;
for (const [fg, bg, min] of checks) {
  const value = ratio(tokens[fg], tokens[bg]);
  const ok = value >= min;
  if (!ok) failures += 1;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${fg.padEnd(12)} on ${bg.padEnd(12)} ${value.toFixed(2)}:1 (needs ${min})`);
}
console.log('--- fill and accent colours, not used for text:');
for (const [fg, bg] of reference) {
  console.log(`info  ${fg.padEnd(12)} on ${bg.padEnd(12)} ${ratio(tokens[fg], tokens[bg]).toFixed(2)}:1`);
}
console.log(failures === 0 ? `All ${checks.length} checks pass.` : `${failures} of ${checks.length} checks fail.`);
process.exit(failures === 0 ? 0 : 1);
