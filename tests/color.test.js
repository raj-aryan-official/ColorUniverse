import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import {
  anchoredScale,
  contrastRatio,
  deriveRoles,
  findNearestPassingLightness,
  formatColor,
  generateShadesOnDemand,
  hexToOklch,
  lerpOklchHex,
  oklabDistance,
} from '../src/lib/color.js';

describe('OKLCH Color Engine & Data Guarantees', () => {
  it('keeps anchor exact, lightness monotonically decreasing, and all steps in gamut', () => {
    for (const hex of ['#E63946', '#2F45D9', '#FACC15', '#10B981', '#F8FAFC', '#1E293B']) {
      const scale = anchoredScale(hex);
      expect(scale).toHaveLength(11);
      const anchor = scale.find((s) => s.isAnchor);
      expect(anchor).toBeTruthy();
      expect(anchor.hex).toBe(hex);

      for (let i = 1; i < scale.length; i += 1) {
        expect(scale[i].l).toBeLessThan(scale[i - 1].l);
        expect(scale[i].hex).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it('derives Secondary and Accent >= 0.10 OKLab from Primary and respects locks', () => {
    const roles = deriveRoles('#2F45D9');
    expect(roles.primary).toBe('#2F45D9');
    expect(oklabDistance(roles.primary, roles.secondary)).toBeGreaterThanOrEqual(0.1);
    expect(oklabDistance(roles.primary, roles.accent)).toBeGreaterThanOrEqual(0.1);
    expect(hexToOklch(roles.neutral).c).toBeLessThanOrEqual(0.025);

    // Locked role stays unchanged when primary shifts
    const locked = deriveRoles('#DC2626', { secondary: true }, roles);
    expect(locked.primary).toBe('#DC2626');
    expect(locked.secondary).toBe(roles.secondary);
  });

  it('formats colors consistently and computes WebAIM contrast ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(formatColor('#2F45D9', 'hex')).toBe('#2F45D9');
    expect(formatColor('#2F45D9', 'rgb')).toMatch(/^rgb\(/);
    expect(formatColor('#2F45D9', 'hsl')).toMatch(/^hsl\(/);
    expect(formatColor('#2F45D9', 'oklch')).toMatch(/^oklch\(/);

    const grid = generateShadesOnDemand('#2F45D9');
    expect(grid).toHaveLength(11);
    expect(grid[0]).toHaveLength(6);
  });

  it('exports deduplicated families (134 base + 500 generated = 634) and 477 UI packs', () => {
    const fData = JSON.parse(fs.readFileSync('src/data/families.json', 'utf8'));
    expect(fData.rawCount).toBe(219);
    expect(fData.uniqueCount).toBe(134);
    expect(fData.families).toHaveLength(134);
    expect(new Set(fData.families.map((f) => f.hex)).size).toBe(134);

    const fGen = JSON.parse(fs.readFileSync('src/data/families.generated.json', 'utf8'));
    expect(fGen).toHaveLength(500);
    const allFamilies = [...fData.families, ...fGen];
    expect(new Set(allFamilies.map((f) => f.hex)).size).toBe(634);
    expect(new Set(fGen.map((f) => f.name.toLowerCase())).size).toBe(500);
    const baseNames = new Set(fData.families.map((f) => f.name.toLowerCase()));
    for (let i = 0; i < fGen.length; i += 1) {
      expect(baseNames.has(fGen[i].name.toLowerCase())).toBe(false);
      expect(fGen[i].name.split(/\s+/).length).toBeLessThanOrEqual(3);
      for (let j = i + 1; j < fGen.length; j += 1) {
        expect(oklabDistance(fGen[i].hex, fGen[j].hex)).toBeGreaterThanOrEqual(0.03);
      }
    }

    const packs = JSON.parse(fs.readFileSync('src/data/uiPacks.json', 'utf8'));
    expect(packs).toHaveLength(177);
    const pGen = JSON.parse(fs.readFileSync('src/data/packs.generated.json', 'utf8'));
    expect(pGen).toHaveLength(300);
    const allPacks = [...packs, ...pGen];
    expect(new Set(allPacks.map((p) => p.name.toLowerCase())).size).toBe(477);
    for (const pack of packs) {
      const nc = hexToOklch(pack.neutral).c;
      expect(nc).toBeGreaterThanOrEqual(0.008);
      expect(nc).toBeLessThanOrEqual(0.025);
      expect(pack.description).toMatch(/primary, .* secondary, .* accent\.$/);
    }
    for (let i = 0; i < pGen.length; i += 1) {
      const p = pGen[i];
      const nc = hexToOklch(p.neutral).c;
      expect(nc).toBeGreaterThanOrEqual(0.008);
      expect(nc).toBeLessThanOrEqual(0.025);
      expect(oklabDistance(p.primary, p.secondary)).toBeGreaterThanOrEqual(0.1);
      expect(oklabDistance(p.primary, p.accent)).toBeGreaterThanOrEqual(0.1);
      for (let j = i + 1; j < pGen.length; j += 1) {
        expect(oklabDistance(p.primary, pGen[j].primary)).toBeGreaterThanOrEqual(0.05);
      }
    }
  });

  it('interpolates OKLCH smoothly without grey wash and fixes failing contrast by smallest delta-L', () => {
    const mid = lerpOklchHex('#E63946', '#2F45D9', 0.5);
    expect(hexToOklch(mid).c).toBeGreaterThan(0.14);

    // Light error red on white/Neutral-50 fails 4.5:1 -> fixed by minimal lightness move
    const failingFg = '#EF4444';
    const bg50 = '#F8FAFC';
    expect(contrastRatio(failingFg, bg50)).toBeLessThan(4.5);
    const fixed = findNearestPassingLightness(failingFg, bg50, 4.5);
    expect(contrastRatio(fixed, bg50)).toBeGreaterThanOrEqual(4.5);
    expect(hexToOklch(fixed).l).toBeLessThan(hexToOklch(failingFg).l);
  });
});
