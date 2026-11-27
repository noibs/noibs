// Builds skills.svg from skills.txt: a seamless, edge-faded marquee of icons + names.
// Uses SMIL animation so it moves inside a GitHub README.
// Usage: node build-skills.mjs skills.txt skills.svg
import { readFileSync, writeFileSync } from 'node:fs';
import * as si from 'simple-icons';

// ---- look & feel -------------------------------------------------------
const W = 900;                // visible width
const H = 56;                 // height
const COLOR = '#8b949e';      // GitHub's muted grey, readable in dark and light mode
const SPEED = 38;             // scroll speed in px per second
const ICON = 22, GAP_ICON_TEXT = 10, GAP_ITEMS = 52;
const FONT = 15, CHAR_W = 8.4; // approx text advance at 15px
// ------------------------------------------------------------------------

const [input = 'skills.txt', output = 'skills.svg'] = process.argv.slice(2);

const icons = Object.values(si).filter((v) => v && typeof v === 'object' && v.slug && v.path);
const bySlug = new Map(icons.map((i) => [i.slug, i]));
const byTitle = new Map(icons.map((i) => [i.title.toLowerCase(), i]));
const slugify = (s) => s.toLowerCase().replace(/\+/g, 'plus').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const skills = readFileSync(input, 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
  .map((line) => {
    const [label, slug] = line.split(':').map((s) => s.trim());
    const icon = slug
      ? bySlug.get(slug.toLowerCase())
      : byTitle.get(label.toLowerCase()) || bySlug.get(slugify(label));
    if (!icon) console.warn(`::warning::No icon found for "${line}" — showing the name only. Add ": slug" to pick one.`);
    return { label, icon };
  });

if (!skills.length) throw new Error(`${input} has no skills in it`);

let x = 0;
let items = '';
for (const { label, icon } of skills) {
  if (icon) {
    items += `<g transform="translate(${x.toFixed(1)},${(H - ICON) / 2}) scale(${ICON / 24})"><path d="${icon.path}"/></g>`;
    x += ICON + GAP_ICON_TEXT;
  }
  items += `<text x="${x.toFixed(1)}" y="${(H / 2 + FONT * 0.35).toFixed(1)}">${esc(label)}</text>`;
  x += label.length * CHAR_W + GAP_ITEMS;
}
const rowW = Math.round(x);
const copies = Math.ceil(W / rowW) + 1; // enough repeats to always fill the window
const uses = Array.from({ length: copies }, (_, i) => `<use href="#row" x="${rowW * i}"/>`).join('\n      ');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <title>skills: ${esc(skills.map((s) => s.label).join(', '))}</title>
  <defs>
    <linearGradient id="fade" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.14" stop-color="#fff" stop-opacity="1"/>
      <stop offset="0.86" stop-color="#fff" stop-opacity="1"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="edges" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <rect width="${W}" height="${H}" fill="url(#fade)"/>
    </mask>
    <g id="row" fill="${COLOR}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif" font-size="${FONT}" letter-spacing="0.3">${items}</g>
  </defs>
  <g mask="url(#edges)">
    <g>
      ${uses}
      <animateTransform attributeName="transform" type="translate" from="0 0" to="-${rowW} 0" dur="${(rowW / SPEED).toFixed(1)}s" repeatCount="indefinite"/>
    </g>
  </g>
</svg>
`;

writeFileSync(output, svg);
console.log(`Wrote ${output}: ${skills.length} skills, loop ${(rowW / SPEED).toFixed(1)}s`);
