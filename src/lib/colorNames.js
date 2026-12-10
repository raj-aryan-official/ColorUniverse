import colorNameList from 'color-name-list';
import { hexToOklch, normalizeHex, weightedLabDistance } from './color.js';

const entries = (Array.isArray(colorNameList) ? colorNameList : colorNameList.default ?? []).map(
  (item) => ({
    name: item.name,
    hex: normalizeHex(item.hex),
    ok: hexToOklch(item.hex),
  }),
);

/**
 * Finds nearest real color name using OKLab with a/b chroma-hue weighted 2.5x
 * so low-chroma blue-greys are not misclassified as taupe or warm grey.
 */
export function nearestColorName(hex) {
  const clean = normalizeHex(hex);
  let best = { name: clean, hex: clean };
  let minScore = Infinity;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.hex === clean) return entry;
    const score = weightedLabDistance(clean, entry.hex);
    if (score < minScore) {
      minScore = score;
      best = entry;
    }
  }
  return best;
}

export { entries as namedColorsList };
