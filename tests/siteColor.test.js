import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/lib/color.js';
import {
  computeSiteTokens,
  deriveSiteState,
  parseInitialPrimaryFromUrl,
  pickVividFamilyPrimary,
} from '../src/store/useSiteColor.js';

describe('useSiteColor Tokens & Helpers (v10)', () => {
  it('guarantees >= 4.5:1 muted-on-bg contrast across Light & Dark for blue, yellow, and near-black', () => {
    for (const hex of ['#2F45D9', '#F2C12E', '#17171C']) {
      for (const theme of ['light', 'dark']) {
        const tokens = computeSiteTokens(hex, theme);
        expect(contrastRatio(tokens.muted, tokens.bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens.ink, tokens.bg)).toBeGreaterThanOrEqual(7);
        expect(tokens.scale).toHaveLength(11);
      }
    }
  });

  it('parses ?p= URL parameter and derives complete roles and scales', () => {
    expect(parseInitialPrimaryFromUrl('?p=3F78D6')).toEqual({ hex: '#3F78D6', source: 'url' });
    expect(parseInitialPrimaryFromUrl('?p=zzz')).toBeNull();

    const vivid = pickVividFamilyPrimary();
    expect(vivid.hex).toMatch(/^#[0-9A-F]{6}$/);

    const state = deriveSiteState('#3F78D6', 'picker');
    expect(state.roles.primary).toBe('#3F78D6');
    expect(state.scales.primary).toHaveLength(11);
    expect(state.scales.accent).toHaveLength(11);
  });
});
