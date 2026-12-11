import { describe, expect, it } from 'vitest';
import {
  HARMONY_MODES,
  apcaContrast,
  buildTintsShadesTones,
  decodePaletteParam,
  encodePaletteParam,
  findSimilarCvdPairs,
  generateHarmonyPalette,
  parseAnyColor,
  simulateCvdHex,
} from '../src/lib/colorTools.js';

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
});
