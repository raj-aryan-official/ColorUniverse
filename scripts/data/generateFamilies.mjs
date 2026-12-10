import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { colornames } from 'color-name-list/bestof';
import { hexToOklch, hexToRgb, normalizeHex, oklabDistance } from '../../src/lib/color.js';

const ROOT = process.cwd();
const BASE_PATH = path.join(ROOT, 'src/data/families.json');
const OUT_JSON = path.join(ROOT, 'src/data/families.generated.json');
const OUT_REPORT = path.join(ROOT, 'scripts/data/families-report.md');
const OUT_SHEET = path.join(ROOT, 'docs/families-contact-sheet.png');

fs.mkdirSync(path.dirname(OUT_REPORT), { recursive: true });
fs.mkdirSync(path.dirname(OUT_SHEET), { recursive: true });

const WHIMSICAL_RE = /\b(glow|radiance|pulse|breeze|burst|aura|bloom|gleam|haze|dream|velvet|lush|flare|luxe|mist|magic|serenity|bliss|majesty|fantasy|paradise|kiss|kisses|zombie|alien|angry|unicorn|ninja|wizard|vampire|vibes|whisper|heaven|hell|sexy|love|heart|soul|spirit|angel|devil|blood|death|dead|poop|vomit|fart|booger|snot|beer|wine|drunk|party|disco|cyber|neon|turbo|ultra|mega|super|hyper|royal|queen|king|princess|prince|goddess|god|darkness|nightmare|mystic|secret|sin|lust|serial|murder)\b/i;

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

function toSlug(input) {
  return String(input ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

const baseData = JSON.parse(fs.readFileSync(BASE_PATH, 'utf8'));
const existing = baseData.families;
const usedNames = new Set(existing.map((f) => f.name.toLowerCase()));
const usedSlugs = new Set(existing.map((f) => f.slug));
const usedHexes = new Set(existing.map((f) => f.hex.toUpperCase()));

// Filter clean real names (1-3 words, ASCII letters + spaces only, non-whimsical)
const pool = [];
for (const entry of colornames) {
  const name = String(entry.name ?? '').trim();
  if (!/^[A-Za-z]+(?: [A-Za-z]+){0,2}$/.test(name)) continue;
  if (WHIMSICAL_RE.test(name)) continue;
  const lower = name.toLowerCase();
  if (usedNames.has(lower)) continue;
  const hex = normalizeHex(entry.hex);
  if (usedHexes.has(hex)) continue;
  usedNames.add(lower);
  usedHexes.add(hex);
  pool.push({ name, hex, ok: hexToOklch(hex) });
}

// Keep deterministic stratified subset (~2400 candidates across hue/lightness) for fast farthest-point sampling
const step = Math.max(1, Math.floor(pool.length / 2400));
const candidates = pool.filter((_, idx) => idx % step === 0);

const allPoints = existing.map((f) => f.hex);
const minDistToAll = new Float64Array(candidates.length);
for (let i = 0; i < candidates.length; i += 1) {
  let minD = Infinity;
  for (let j = 0; j < allPoints.length; j += 1) {
    const d = oklabDistance(candidates[i].hex, allPoints[j]);
    if (d < minD) minD = d;
  }
  minDistToAll[i] = minD;
}

const generated = [];
let rejectedNear = 0;
const taken = new Uint8Array(candidates.length);

while (generated.length < 500) {
  let bestIdx = -1;
  let bestDist = -1;
  for (let i = 0; i < candidates.length; i += 1) {
    if (taken[i]) continue;
    if (minDistToAll[i] < 0.03) {
      taken[i] = 1;
      rejectedNear += 1;
      continue;
    }
    if (minDistToAll[i] > bestDist) {
      bestDist = minDistToAll[i];
      bestIdx = i;
    }
  }
  if (bestIdx === -1) break;

  taken[bestIdx] = 1;
  const pick = candidates[bestIdx];
  let slug = toSlug(pick.name);
  if (usedSlugs.has(slug)) slug = `${slug}-${pick.hex.slice(1).toLowerCase()}`;
  usedSlugs.add(slug);

  generated.push({
    slug,
    name: pick.name,
    hex: pick.hex,
    group: classifyGroup(pick.hex),
    aliases: [],
    oklch: pick.ok,
    minGap: Number(bestDist.toFixed(4)),
  });

  // Update cached nearest distance incrementally
  for (let i = 0; i < candidates.length; i += 1) {
    if (taken[i]) continue;
    const d = oklabDistance(candidates[i].hex, pick.hex);
    if (d < minDistToAll[i]) minDistToAll[i] = d;
  }
}

fs.writeFileSync(OUT_JSON, `${JSON.stringify(generated, null, 2)}\n`, 'utf8');

// Group distribution & coverage report
const groupCounts = {};
for (const f of [...existing, ...generated]) {
  groupCounts[f.group] = (groupCounts[f.group] ?? 0) + 1;
}
const minGapAchieved = Math.min(...generated.map((g) => g.minGap));
const avgGapAchieved = generated.reduce((s, g) => s + g.minGap, 0) / generated.length;

const report = [
  '# Farthest-Point Family Coverage Report',
  '',
  `- Base families: ${existing.length}`,
  `- Generated families: ${generated.length}`,
  `- Total unique families: ${existing.length + generated.length}`,
  `- Rejected candidates (< 0.03 OKLab distance): ${rejectedNear}`,
  `- Minimum achieved OKLab gap: ${minGapAchieved.toFixed(4)} (>= 0.0300)`,
  `- Mean achieved OKLab gap: ${avgGapAchieved.toFixed(4)}`,
  '',
  '## Group Distribution (634 total)',
  ...Object.entries(groupCounts).sort().map(([g, c]) => `- ${g}: ${c}`),
  '',
].join('\n');
fs.writeFileSync(OUT_REPORT, report, 'utf8');

// Pure-Node PNG Contact Sheet (25 cols x 20 rows = 500 swatches)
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

const cols = 25;
const rows = 20;
const cell = 36;
const w = cols * cell;
const h = rows * cell;
const rowBytes = 1 + w * 4;
const raw = Buffer.alloc(rowBytes * h);
for (let y = 0; y < h; y += 1) {
  raw[y * rowBytes] = 0;
  for (let x = 0; x < w; x += 1) {
    const idx = Math.floor(y / cell) * cols + Math.floor(x / cell);
    const border = x % cell === 0 || y % cell === 0;
    const { r, g, b } = border
      ? { r: 246, g: 244, b: 238 }
      : hexToRgb(generated[idx]?.hex ?? '#F6F4EE');
    const p = y * rowBytes + 1 + x * 4;
    raw[p] = r;
    raw[p + 1] = g;
    raw[p + 2] = b;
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

console.log(`Generated ${generated.length} families (minGap ${minGapAchieved.toFixed(4)}) -> ${OUT_SHEET}`);
