import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import {
  contrastRatio,
  deriveRoles,
  hexToOklch,
  hexToRgb,
  oklabDistance,
  oklchToHex,
  readableOn,
} from '../../src/lib/color.js';

const ROOT = process.cwd();
const BASE_PATH = path.join(ROOT, 'src/data/uiPacks.json');
const OUT_JSON = path.join(ROOT, 'src/data/packs.generated.json');
const OUT_SHEET = path.join(ROOT, 'docs/packs-contact-sheet.png');

fs.mkdirSync(path.dirname(OUT_SHEET), { recursive: true });

const ARCHETYPES = [
  { name: 'dashboard', lRange: [0.30, 0.72], cRange: [0.10, 0.24] },
  { name: 'documentation', lRange: [0.28, 0.70], cRange: [0.08, 0.22] },
  { name: 'shop', lRange: [0.34, 0.74], cRange: [0.12, 0.26] },
  { name: 'travel', lRange: [0.36, 0.76], cRange: [0.11, 0.25] },
  { name: 'health', lRange: [0.32, 0.74], cRange: [0.09, 0.22] },
  { name: 'education', lRange: [0.30, 0.72], cRange: [0.10, 0.23] },
  { name: 'music', lRange: [0.24, 0.68], cRange: [0.14, 0.28] },
  { name: 'photography', lRange: [0.20, 0.62], cRange: [0.05, 0.18] },
  { name: 'finance', lRange: [0.26, 0.66], cRange: [0.08, 0.20] },
  { name: 'analytics', lRange: [0.30, 0.72], cRange: [0.11, 0.24] },
  { name: 'editorial', lRange: [0.22, 0.64], cRange: [0.06, 0.18] },
  { name: 'calendar', lRange: [0.32, 0.74], cRange: [0.10, 0.22] },
];

const ADJ_WORDS = [
  'Slate', 'Cobalt', 'Pine', 'Amber', 'Sage', 'Terra', 'Ochre', 'Teal', 'Ruby', 'Dusk',
  'Warm', 'Clear', 'North', 'Paper', 'Steel', 'River', 'Sand', 'Moss', 'Cedar', 'Frost',
  'Ash', 'Brass', 'Stone', 'Cloud', 'Coast', 'Harbor', 'Flint', 'Copper', 'Birch', 'Sienna',
];
const NOUN_WORDS = [
  'Ledger', 'Grid', 'Desk', 'Atlas', 'Index', 'Bench', 'Frame', 'Shelf', 'Dock', 'Board',
  'Press', 'Folio', 'Panel', 'Track', 'Post', 'Vault', 'Chart', 'Canvas', 'Journal', 'Terminal',
];

function classifyGroup(hex) {
  const { l, c, h } = hexToOklch(hex);
  if (c < 0.032) return 'Neutrals';
  if (h >= 30 && h < 95 && l < 0.52 && c < 0.14) return 'Browns';
  if (h < 24 || h >= 342) return 'Reds';
  if (h < 62) return 'Oranges';
  if (h < 110) return 'Yellows';
  if (h < 162) return 'Greens';
  if (h < 205) return 'Teals';
  if (h < 268) return 'Blues';
  if (h < 312) return 'Violets';
  return 'Pinks';
}

function hueWord(hex) {
  const { l, c, h } = hexToOklch(hex);
  if (c < 0.035) return l > 0.7 ? 'light grey' : 'charcoal';
  if (h < 24 || h >= 342) return 'crimson';
  if (h < 58) return 'terracotta';
  if (h < 100) return 'amber';
  if (h < 160) return 'forest green';
  if (h < 200) return 'teal';
  if (h < 260) return 'cobalt';
  if (h < 310) return 'violet';
  return 'rose';
}

const existingPacks = JSON.parse(fs.readFileSync(BASE_PATH, 'utf8'));
const existingPrimaries = existingPacks.map((p) => p.primary);
const usedNames = new Set(existingPacks.map((p) => p.name.toLowerCase()));
const usedSlugs = new Set(existingPacks.map((p) => p.slug));

// Build 600 clean two-word name pool
const namePool = [];
for (const a of ADJ_WORDS) {
  for (const n of NOUN_WORDS) {
    const combo = `${a} ${n}`;
    if (!usedNames.has(combo.toLowerCase())) namePool.push(combo);
  }
}

// Precompute 6,000 contrast-valid sRGB primaries across full usable L/C/H space,
// then greedily pick farthest-point primaries so we hit 300 with >= 0.05 OKLab gap fast.
const pool = [];
const seenHex = new Set(existingPrimaries.map((p) => p.toLowerCase()));
for (let r = 0; r <= 255; r += 4) {
  for (let g = 0; g <= 255; g += 4) {
    for (let b = 0; b <= 255; b += 4) {
      const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
      const key = hex.toLowerCase();
      if (seenHex.has(key)) continue;
      if (contrastRatio(readableOn(hex), hex) < 4.5) continue;
      seenHex.add(key);
      const { l, c, h } = hexToOklch(hex);
      pool.push({ hex, l, c, h });
    }
  }
}

// Keep only active candidates with distance >= 0.05 so each step shrinks the list
let active = [];
for (let i = 0; i < pool.length; i += 1) {
  let best = Infinity;
  for (let j = 0; j < existingPrimaries.length; j += 1) {
    const d = oklabDistance(pool[i].hex, existingPrimaries[j]);
    if (d < best) {
      best = d;
      if (best < 0.05) break;
    }
  }
  if (best >= 0.05) active.push({ item: pool[i], minDist: best });
}

const generated = [];
let nameIdx = 0;

while (generated.length < 300 && nameIdx < namePool.length && active.length > 0) {
  let bestIdx = 0;
  for (let i = 1; i < active.length; i += 1) {
    if (active[i].minDist > active[bestIdx].minDist) bestIdx = i;
  }
  const cand = active[bestIdx].item;
  const primary = cand.hex;
  const arch = ARCHETYPES[generated.length % ARCHETYPES.length];

  const roles = deriveRoles(primary);
  const neutralOklch = hexToOklch(roles.neutral);
  if (neutralOklch.c < 0.008 || neutralOklch.c > 0.025) {
    roles.neutral = oklchToHex({ l: 0.48, c: 0.015, h: cand.h });
  }
  if (oklabDistance(roles.primary, roles.secondary) < 0.1) {
    roles.secondary = oklchToHex({ l: cand.l > 0.5 ? cand.l - 0.18 : cand.l + 0.18, c: Math.max(0.1, cand.c), h: (cand.h + 45) % 360 });
  }
  if (oklabDistance(roles.primary, roles.accent) < 0.1) {
    roles.accent = oklchToHex({ l: cand.l > 0.5 ? cand.l - 0.16 : cand.l + 0.16, c: Math.max(0.12, cand.c), h: (cand.h + 155) % 360 });
  }
  if (oklabDistance(roles.primary, roles.secondary) < 0.1 || oklabDistance(roles.primary, roles.accent) < 0.1) {
    active.splice(bestIdx, 1);
    continue;
  }

  const name = namePool[nameIdx];
  nameIdx += 1;
  const slug = name.toLowerCase().replace(/\s+/g, '-');
  if (usedSlugs.has(slug)) {
    active.splice(bestIdx, 1);
    continue;
  }
  usedSlugs.add(slug);
  usedNames.add(name.toLowerCase());

  // Prune & update active list against newly accepted primary
  const nextActive = [];
  for (let i = 0; i < active.length; i += 1) {
    if (i === bestIdx) continue;
    const entry = active[i];
    const d = oklabDistance(entry.item.hex, primary);
    if (d < 0.05) continue;
    if (d < entry.minDist) entry.minDist = d;
    nextActive.push(entry);
  }
  active = nextActive;

  generated.push({
    slug,
    name,
    group: classifyGroup(primary),
    archetype: arch.name,
    description: `${hueWord(primary).replace(/^[a-z]/, (m) => m.toUpperCase())} primary, ${hueWord(roles.secondary)} secondary, ${hueWord(roles.accent)} accent for ${arch.name} views.`,
    ...roles,
  });
}

fs.writeFileSync(OUT_JSON, `${JSON.stringify(generated, null, 2)}\n`, 'utf8');

// Pure-Node PNG contact sheet (15 cols x 20 rows = 300 pack strips)
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const l = Buffer.alloc(4);
  l.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([l, t, data, c]);
}

const cols = 15;
const rows = 20;
const cellW = 72;
const cellH = 28;
const w = cols * cellW;
const h = rows * cellH;
const rowBytes = 1 + w * 4;
const raw = Buffer.alloc(rowBytes * h);
for (let y = 0; y < h; y += 1) {
  raw[y * rowBytes] = 0;
  for (let x = 0; x < w; x += 1) {
    const idx = Math.floor(y / cellH) * cols + Math.floor(x / cellW);
    const localX = x % cellW;
    const localY = y % cellH;
    const border = localX < 2 || localY < 2;
    const pack = generated[idx];
    let rgb = { r: 246, g: 244, b: 238 };
    if (!border && pack) {
      const band = Math.floor((localX / cellW) * 4);
      const hex = [pack.primary, pack.secondary, pack.accent, pack.neutral][band] ?? pack.primary;
      rgb = hexToRgb(hex);
    }
    const p = y * rowBytes + 1 + x * 4;
    raw[p] = rgb.r;
    raw[p + 1] = rgb.g;
    raw[p + 2] = rgb.b;
    raw[p + 3] = 255;
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(w, 0);
ihdr.writeUInt32BE(h, 4);
ihdr[8] = 8;
ihdr[9] = 6;
fs.writeFileSync(
  OUT_SHEET,
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]),
);

console.log(`Generated ${generated.length} packs across ${ARCHETYPES.length} archetypes -> ${OUT_SHEET}`);
