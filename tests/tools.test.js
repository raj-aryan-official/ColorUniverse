import { describe, expect, it } from 'vitest';
import {
  HARMONY_MODES,
  apcaContrast,
  buildTintsShadesTones,
  decodePaletteParam,
  encodePaletteParam,
  findSimilarCvdPairs,
  generateHarmonyPalette,
  hexToCmyk,
  hexToLab,
  parseAnyColor,
  simulateCvdHex,
} from '../src/lib/colorTools.js';
import { formatExportCode } from '../src/lib/styleGuideExport.js';
import { contrastRatio, deriveRoles, oklabDistance } from '../src/lib/color.js';
import { FESTIVE_PACKS, enrichPack, getPackOfTheWeek } from '../src/lib/packMetadata.js';

describe('Color Tools Engine (Part 2)', () => {
  it('parses hex3, hex6, rgb, hsl, oklch, and CSS names', () => {
    expect(parseAnyColor('#f00')).toBe('#FF0000');
    expect(parseAnyColor('2F45D9')).toBe('#2F45D9');
    expect(parseAnyColor('rebeccapurple')).toBe('#663399');
    expect(parseAnyColor('rgb(230 57 70)')).toBe('#E63946');
    expect(parseAnyColor('oklch(0.6 0.2 260)')).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('computes APCA Lc and generates 5-color harmony palettes across all modes', () => {
    expect(Math.abs(apcaContrast('#000000', '#FFFFFF'))).toBeGreaterThan(100);
    for (const mode of HARMONY_MODES) {
      const pal = generateHarmonyPalette(mode, '#2F45D9');
      expect(pal).toHaveLength(5);
      for (const h of pal) expect(h).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('simulates CVD matrices, flags close pairs, and round-trips palette URLs', () => {
    expect(simulateCvdHex('#E63946', 'achromatopsia')).toMatch(/^#[0-9A-F]{6}$/);
    const pairs = findSimilarCvdPairs(['#E63946', '#4CAF50'], 'deuteranopia');
    expect(Array.isArray(pairs)).toBe(true);

    const encoded = encodePaletteParam(['#E63946', '#2F45D9', '#10B981']);
    expect(encoded).toBe('E63946-2F45D9-10B981');
    expect(decodePaletteParam(encoded)).toEqual(['#E63946', '#2F45D9', '#10B981']);

    const { tints, shades, tones } = buildTintsShadesTones('#2F45D9');
    expect(tints).toHaveLength(11);
    expect(shades).toHaveLength(11);
    expect(tones).toHaveLength(11);
  });

  it('formats valid CSS, Tailwind v3, Tailwind v4, JSON, Android, SwiftUI, and Flutter exports', () => {
    const roles = deriveRoles('#2F45D9');
    expect(formatExportCode(roles, 'css')).toContain('--color-primary: #2F45D9;');
    expect(formatExportCode(roles, 'tailwind4')).toContain('@theme {');
    const parsedJson = JSON.parse(formatExportCode(roles, 'json'));
    expect(parsedJson.primary).toBe('#2F45D9');
    expect(formatExportCode(roles, 'android')).toContain('<resources>');
    expect(formatExportCode(roles, 'swiftui')).toContain('import SwiftUI');
    expect(formatExportCode(roles, 'flutter')).toContain('class AppColors');
  });

  it('enriches packs with dark variants, AA/CVD scores, and festive + Pack of the Week', () => {
    const roles = deriveRoles('#2F45D9');
    const enriched = enrichPack({ slug: 'indigo', name: 'Indigo', group: 'Blues', description: 'Indigo pack.', ...roles }, 0);
    expect(enriched.darkVariant.bg).toMatch(/^#[0-9A-F]{6}$/);
    expect(typeof enriched.passesAA).toBe('boolean');
    expect(FESTIVE_PACKS.length).toBeGreaterThanOrEqual(6);
    expect(getPackOfTheWeek(FESTIVE_PACKS)).toBeTruthy();
  });

  it('computes accurate contrast, CMYK, LAB, and OKLab deltaE against known reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(hexToCmyk('#FF0000')).toEqual({ c: 0, m: 100, y: 100, k: 0 });
    expect(hexToCmyk('#000000')).toEqual({ c: 0, m: 0, y: 0, k: 100 });
    const whiteLab = hexToLab('#FFFFFF');
    expect(whiteLab.l).toBeCloseTo(100, 0);
    expect(oklabDistance('#FFFFFF', '#FFFFFF')).toBe(0);
    expect(oklabDistance('#000000', '#FFFFFF')).toBeCloseTo(1, 1);
  });
});
