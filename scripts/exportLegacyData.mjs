import fs from 'node:fs';
import path from 'node:path';
import { converter, clampChroma, formatHex, oklch } from 'culori';
import { mainColors } from '../src/utils/colorUtils.js';
import uiPacks from '../src/utils/uiPacks.js';
import homeDesignPacks from '../src/utils/homeDesignPacks.js';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'src/data');
fs.mkdirSync(OUT_DIR, { recursive: true });

const toOklch = converter('oklch');

function normalizeHex(hex) {
  const clean = String(hex ?? '').trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean.split('').map((c) => `${c}${c}`).join('')
      : clean.slice(0, 6);
  return `#${full.toUpperCase()}`;
}

function toSlug(input) {
  return String(input ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function spacingFromPascal(name) {
  return String(name ?? '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyGroup(hex) {
  const { l, c, h = 0 } = toOklch(hex) ?? { l: 0.5, c: 0, h: 0 };
  const hue = Number.isFinite(h) ? h : 0;
  if (c < 0.032) return 'Neutrals';
  if (hue >= 30 && hue < 95 && l < 0.52 && c < 0.14) return 'Browns';
  if (hue < 24 || hue >= 342) return 'Reds';
  if (hue < 62) return 'Oranges';
  if (hue < 110) return 'Yellows';
  if (hue < 162) return 'Greens';
  if (hue < 205) return 'Teals';
  if (hue < 268) return 'Blues';
  if (hue < 312) return 'Violets';
  return 'Pinks';
}

function describeShortColor(hex) {
  const { l, c, h = 0 } = toOklch(hex) ?? { l: 0.5, c: 0, h: 0 };
  const hue = Number.isFinite(h) ? h : 0;
  if (c < 0.035) {
    if (l > 0.88) return 'off-white';
    if (l < 0.25) return 'charcoal';
    return 'slate grey';
  }
  if (hue < 25 || hue >= 342) return l < 0.48 ? 'crimson' : 'coral red';
  if (hue < 58) return 'amber';
  if (hue < 98) return 'gold';
  if (hue < 155) return l < 0.5 ? 'forest green' : 'emerald';
  if (hue < 200) return 'teal';
  if (hue < 258) return l < 0.42 ? 'navy' : 'cobalt';
  if (hue < 308) return 'violet';
  return 'rose';
}

// 1. Families: deduplicate mainColors (219 -> ~134 unique hexes)
const byHex = new Map();
const usedFamilySlugs = new Set();

for (const item of mainColors) {
  const hex = normalizeHex(item.baseHex ?? item.hex);
  const existing = byHex.get(hex);
  if (existing) {
    if (
      item.name &&
      item.name.toLowerCase() !== existing.name.toLowerCase() &&
      !existing.aliases.includes(item.name)
    ) {
      existing.aliases.push(item.name);
    }
    continue;
  }

  let slug = toSlug(item.name) || hex.slice(1).toLowerCase();
  if (usedFamilySlugs.has(slug)) {
    slug = `${slug}-${hex.slice(1).toLowerCase()}`;
  }
  usedFamilySlugs.add(slug);

  const ok = toOklch(hex) ?? { l: 0.5, c: 0, h: 0 };
  byHex.set(hex, {
    slug,
    name: item.name.trim(),
    hex,
    group: classifyGroup(hex),
    aliases: [],
    oklch: {
      l: Number((ok.l ?? 0.5).toFixed(4)),
      c: Number((ok.c ?? 0).toFixed(4)),
      h: Number(((ok.h ?? 0) % 360).toFixed(2)),
    },
  });
}

const families = [...byHex.values()];
fs.writeFileSync(
  path.join(OUT_DIR, 'families.json'),
  `${JSON.stringify({ rawCount: mainColors.length, uniqueCount: families.length, families }, null, 2)}\n`,
  'utf8',
);

// 2. UI Packs: 177 entries, spaced unique names, neutral re-derived c in 0.008..0.025, factual description
const usedPackSlugs = new Set();
const usedPackNames = new Set();

const cleanedPacks = uiPacks.map((pack, index) => {
  const primary = normalizeHex(pack.primary);
  const secondary = normalizeHex(pack.secondary);
  const accent = normalizeHex(pack.accent);
  const success = normalizeHex(pack.success || '#16A34A');
  const warning = normalizeHex(pack.warning || '#D97706');
  const error = normalizeHex(pack.error || '#DC2626');
  const info = normalizeHex(pack.info || '#2563EB');

  const pOklch = toOklch(primary) ?? { l: 0.5, c: 0.1, h: 250 };
  const nHue = Number.isFinite(pOklch.h) ? pOklch.h : 250;
  const clampedNeutral = clampChroma(
    oklch({ mode: 'oklch', l: 0.55, c: 0.014, h: nHue }),
    'oklch',
  );
  const neutral = normalizeHex(formatHex(clampedNeutral));

  let name = spacingFromPascal(pack.name);
  if (usedPackNames.has(name.toLowerCase())) {
    const mod = describeShortColor(accent);
    const alt = `${name} ${mod.charAt(0).toUpperCase()}${mod.slice(1)}`;
    name = usedPackNames.has(alt.toLowerCase()) ? `${name} ${index + 1}` : alt;
  }
  usedPackNames.add(name.toLowerCase());

  let slug = toSlug(pack.name) || `pack-${index + 1}`;
  if (usedPackSlugs.has(slug)) {
    slug = `${slug}-${index + 1}`;
  }
  usedPackSlugs.add(slug);

  const pWord = describeShortColor(primary);
  const sWord = describeShortColor(secondary);
  const aWord = describeShortColor(accent);
  const description = `${pWord.charAt(0).toUpperCase()}${pWord.slice(1)} primary, ${sWord} secondary, ${aWord} accent.`;

  return {
    slug,
    name,
    group: classifyGroup(primary),
    description,
    primary,
    secondary,
    accent,
    neutral,
    success,
    warning,
    error,
    info,
  };
});

fs.writeFileSync(
  path.join(OUT_DIR, 'uiPacks.json'),
  `${JSON.stringify(cleanedPacks, null, 2)}\n`,
  'utf8',
);

// 3. Home Design Packs: clean export without mutating source
const exportedRooms = homeDesignPacks.map((r) => ({
  id: r.id,
  slug: toSlug(r.name) || `room-${r.id}`,
  category: r.category,
  name: r.name,
  rooms: r.rooms ?? [],
  colors: r.colors,
}));

fs.writeFileSync(
  path.join(OUT_DIR, 'homeDesignPacks.json'),
  `${JSON.stringify(exportedRooms, null, 2)}\n`,
  'utf8',
);

console.log(
  `Exported ${families.length} unique families (from ${mainColors.length}), ${cleanedPacks.length} UI packs, ${exportedRooms.length} rooms -> src/data/`,
);
