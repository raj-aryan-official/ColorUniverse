import { clampChroma, converter, formatHex, oklch, parse } from 'culori';
import {
  contrastRatio,
  findNearestPassingLightness,
  hexToOklch,
  hexToRgb,
  lerpOklchHex,
  normalizeHex,
  oklabDistance,
  oklchToHex,
  readableOn,
} from './color';

export const HARMONY_MODES = [
  'analogous',
  'complementary',
  'triadic',
  'split',
  'monochrome',
  'pastel',
  'vivid',
  'dark-ui',
];

export const CVD_MODES = [
  { id: 'none', label: 'Normal', matrix: null },
  {
    id: 'protanopia',
    label: 'Protanopia',
    matrix: [0.567, 0.433, 0, 0, 0, 0.558, 0.442, 0, 0, 0, 0, 0.242, 0.758, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'deuteranopia',
    label: 'Deuteranopia',
    matrix: [0.625, 0.375, 0, 0, 0, 0.7, 0.3, 0, 0, 0, 0, 0.3, 0.7, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'tritanopia',
    label: 'Tritanopia',
    matrix: [0.95, 0.05, 0, 0, 0, 0, 0.433, 0.567, 0, 0, 0, 0.475, 0.525, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'achromatopsia',
    label: 'Achromatopsia',
    matrix: [0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0],
  },
];

export function parseAnyColor(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(raw)) {
    const parsed = parse(`#${raw}`);
    return parsed ? formatHex(clampChroma(parsed, 'oklch')).toUpperCase() : null;
  }
  const parsed = parse(raw);
  if (!parsed) return null;
  const clamped = clampChroma(parsed, 'oklch');
  return formatHex(clamped).toUpperCase();
}

export function apcaContrast(fgHex, bgHex) {
  const toY = (hex) => {
    const n = parseInt(normalizeHex(hex).slice(1), 16);
    const s = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.4));
    let y = 0.2126729 * s[0] + 0.7151522 * s[1] + 0.072175 * s[2];
    if (y < 0.022) y += Math.pow(0.022 - y, 1.414);
    return y;
  };
  const yTxt = toY(fgHex);
  const yBg = toY(bgHex);
  if (Math.abs(yBg - yTxt) < 0.0005) return 0;
  if (yBg > yTxt) {
    const s = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
    return s < 0.1 ? 0 : Math.round((s - 0.027) * 100);
  }
  const s = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
  return s > -0.1 ? 0 : Math.round((s + 0.027) * 100);
}

export function simulateCvdHex(hex, modeId) {
  const entry = CVD_MODES.find((m) => m.id === modeId);
  if (!entry || !entry.matrix) return normalizeHex(hex);
  const n = parseInt(normalizeHex(hex).slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const m = entry.matrix;
  const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp255(r * m[0] + g * m[1] + b * m[2]);
  const ng = clamp255(r * m[5] + g * m[6] + b * m[7]);
  const nb = clamp255(r * m[10] + g * m[11] + b * m[12]);
  return `#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function findSimilarCvdPairs(hexes, modeId) {
  if (!modeId || modeId === 'none') return [];
  const sim = hexes.map((h) => simulateCvdHex(h, modeId));
  const flags = [];
  for (let i = 0; i < sim.length; i += 1) {
    for (let j = i + 1; j < sim.length; j += 1) {
      const dist = oklabDistance(sim[i], sim[j]);
      if (dist < 0.06) flags.push({ i, j, dist: Number(dist.toFixed(3)) });
    }
  }
  return flags;
}

export function generateHarmonyPalette(mode = 'analogous', seedHex = null, locks = [], current = []) {
  const base = seedHex ? hexToOklch(seedHex) : { l: 0.56, c: 0.16, h: Math.floor(Math.random() * 360) };
  const h0 = Number.isFinite(base.h) ? base.h : 220;
  const specs = {
    analogous: [
      { l: 0.55, c: 0.17, h: h0 },
      { l: 0.65, c: 0.15, h: (h0 + 28) % 360 },
      { l: 0.72, c: 0.12, h: (h0 + 54) % 360 },
      { l: 0.44, c: 0.16, h: (h0 + 334) % 360 },
      { l: 0.88, c: 0.04, h: (h0 + 18) % 360 },
    ],
    complementary: [
      { l: 0.54, c: 0.18, h: h0 },
      { l: 0.72, c: 0.11, h: h0 },
      { l: 0.58, c: 0.18, h: (h0 + 180) % 360 },
      { l: 0.78, c: 0.10, h: (h0 + 180) % 360 },
      { l: 0.91, c: 0.02, h: h0 },
    ],
    triadic: [
      { l: 0.54, c: 0.18, h: h0 },
      { l: 0.60, c: 0.17, h: (h0 + 120) % 360 },
      { l: 0.64, c: 0.16, h: (h0 + 240) % 360 },
      { l: 0.86, c: 0.05, h: (h0 + 120) % 360 },
      { l: 0.30, c: 0.08, h: h0 },
    ],
    split: [
      { l: 0.54, c: 0.18, h: h0 },
      { l: 0.62, c: 0.16, h: (h0 + 150) % 360 },
      { l: 0.66, c: 0.15, h: (h0 + 210) % 360 },
      { l: 0.85, c: 0.05, h: h0 },
      { l: 0.28, c: 0.07, h: (h0 + 180) % 360 },
    ],
    monochrome: [
      { l: 0.24, c: 0.09, h: h0 },
      { l: 0.42, c: 0.15, h: h0 },
      { l: 0.58, c: 0.18, h: h0 },
      { l: 0.76, c: 0.11, h: h0 },
      { l: 0.93, c: 0.03, h: h0 },
    ],
    pastel: [
      { l: 0.84, c: 0.09, h: h0 },
      { l: 0.86, c: 0.08, h: (h0 + 48) % 360 },
      { l: 0.83, c: 0.09, h: (h0 + 130) % 360 },
      { l: 0.88, c: 0.07, h: (h0 + 215) % 360 },
      { l: 0.92, c: 0.04, h: (h0 + 300) % 360 },
    ],
    vivid: [
      { l: 0.58, c: 0.24, h: h0 },
      { l: 0.64, c: 0.23, h: (h0 + 65) % 360 },
      { l: 0.56, c: 0.24, h: (h0 + 145) % 360 },
      { l: 0.68, c: 0.22, h: (h0 + 225) % 360 },
      { l: 0.50, c: 0.22, h: (h0 + 305) % 360 },
    ],
    'dark-ui': [
      { l: 0.17, c: 0.02, h: h0 },
      { l: 0.23, c: 0.025, h: h0 },
      { l: 0.68, c: 0.17, h: h0 },
      { l: 0.72, c: 0.15, h: (h0 + 150) % 360 },
      { l: 0.92, c: 0.015, h: h0 },
    ],
  };

  const target = specs[mode] ?? specs.analogous;
  return target.map((spec, idx) => {
    if (locks[idx] && current[idx]) return normalizeHex(current[idx]);
    return oklchToHex(spec);
  });
}

export function buildTintsShadesTones(hex) {
  const clean = normalizeHex(hex);
  const { h, c, l } = hexToOklch(clean);
  const steps = Array.from({ length: 11 }, (_, i) => i / 10);
  return {
    tints: steps.map((t) => lerpOklchHex(clean, '#FFFFFF', t)),
    shades: steps.map((t) => lerpOklchHex(clean, '#0B0B0F', t)),
    tones: steps.map((t) => oklchToHex({ l, c: c * (1 - t), h })),
  };
}

export function encodePaletteParam(hexes) {
  return hexes.map((h) => normalizeHex(h).slice(1)).join('-');
}

export function decodePaletteParam(raw) {
  if (!raw) return null;
  const parts = String(raw)
    .split('-')
    .map((p) => parseAnyColor(p))
    .filter(Boolean);
  return parts.length >= 2 ? parts.slice(0, 8) : null;
}

export function computeFixSuggestion(fgHex, bgHex, targetRatio = 4.5) {
  const fixedFg = findNearestPassingLightness(fgHex, bgHex, targetRatio);
  return {
    beforeRatio: contrastRatio(fgHex, bgHex),
    afterRatio: contrastRatio(fixedFg, bgHex),
    fixedFg,
    readable: readableOn(bgHex),
  };
}

export function hexToCmyk(hex) {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1 - 1e-6) return { c: 0, m: 0, y: 0, k: 100 };
  const c = Math.round(((1 - rn - k) / (1 - k)) * 100);
  const m = Math.round(((1 - gn - k) / (1 - k)) * 100);
  const y = Math.round(((1 - bn - k) / (1 - k)) * 100);
  return { c, m, y, k: Math.round(k * 100) };
}

export function hexToLab(hex) {
  const lab = converter('lab')(hex) || { l: 0, a: 0, b: 0 };
  return {
    l: Number(lab.l.toFixed(1)),
    a: Number(lab.a.toFixed(1)),
    b: Number(lab.b.toFixed(1)),
  };
}

export { oklch };
