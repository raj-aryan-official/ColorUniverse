import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/lib/color';
import {
  createDesignFromPrimary,
  deserializeDesign,
  fixContrastLightness,
  invertLightnessOklch,
  serializeDesign,
} from '../src/lib/paletteDesign';

describe('paletteDesign model & URL serialization', () => {
  it('derives 8 roles, 12 surfaces, and 6 charts for light and dark', () => {
    const d = createDesignFromPrimary('#2F45D9');
    expect(Object.keys(d.light.roles)).toHaveLength(8);
    expect(Object.keys(d.light.surfaces)).toHaveLength(12);
    expect(d.light.charts).toHaveLength(6);
    expect(Object.keys(d.dark.roles)).toHaveLength(8);
    expect(Object.keys(d.dark.surfaces)).toHaveLength(12);
  });

  it('round-trips design state through lz-string URL serialization and rejects invalid payloads', () => {
    const d = createDesignFromPrimary('#E63946');
    d.overrides['primary.500'] = '#D90429';
    d.locks.secondary = true;
    d.style.radius = 24;

    const encoded = serializeDesign(d);
    const decoded = deserializeDesign(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded.light.roles.primary).toBe('#E63946');
    expect(decoded.overrides['primary.500']).toBe('#D90429');
    expect(decoded.locks.secondary).toBe(true);
    expect(decoded.style.radius).toBe(24);
    expect(deserializeDesign('not-valid-lz')).toBeNull();
  });

  it('fixes contrast by moving OKLCH lightness until >= 4.5:1', () => {
    const fixed = fixContrastLightness('#9CA3AF', '#FFFFFF', 4.5);
    expect(contrastRatio(fixed, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('inverts OKLCH lightness when linking light and dark', () => {
    const inv = invertLightnessOklch('#14130F');
    expect(contrastRatio(inv, '#14130F')).toBeGreaterThan(4.5);
  });
});
