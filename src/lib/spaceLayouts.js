import { hexToHsl, hexToRgb, oklabDistance } from './color';

export const SPACE_MODES = [
  { id: 'oklch', label: 'OKLCH cylinder' },
  { id: 'rgb', label: 'RGB cube' },
  { id: 'hsl', label: 'HSL double cone' },
];

export function computeSpacePositions(families, mode = 'oklch') {
  return families.map((fam) => {
    if (mode === 'rgb') {
      const { r, g, b } = hexToRgb(fam.hex);
      return {
        x: (r / 255 - 0.5) * 14,
        y: (g / 255 - 0.5) * 14,
        z: (b / 255 - 0.5) * 14,
      };
    }

    if (mode === 'hsl') {
      const { h, s, l } = hexToHsl(fam.hex);
      const rad = (h * Math.PI) / 180;
      const coneScale = 1 - Math.abs((2 * l) / 100 - 1);
      const radius = (s / 100) * Math.max(0.08, coneScale) * 9.5;
      return {
        x: Math.cos(rad) * radius,
        y: (l / 100 - 0.5) * 14,
        z: Math.sin(rad) * radius,
      };
    }

    const { l = 0.5, c = 0.1, h = 0 } = fam.oklch || {};
    const rad = ((Number.isFinite(h) ? h : 0) * Math.PI) / 180;
    const radius = Math.min(10.5, Math.max(0.35, c * 32));
    return {
      x: Math.cos(rad) * radius,
      y: (l - 0.5) * 14,
      z: Math.sin(rad) * radius,
    };
  });
}

export function findNearestNeighbors(families, idx, k = 5) {
  if (idx < 0 || idx >= families.length) return [];
  const target = families[idx];
  return families
    .map((fam, i) => ({ fam, idx: i, dist: oklabDistance(target.hex, fam.hex) }))
    .filter((entry) => entry.idx !== idx)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, k);
}
