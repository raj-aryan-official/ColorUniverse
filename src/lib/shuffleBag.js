import familiesCatalog from '../data/familiesCatalog';
import { hexToOklch } from './color';

const ALL_FAMILIES = familiesCatalog.families;

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function hueDistance(h1, h2) {
  const a = Number.isFinite(h1) ? h1 : 0;
  const b = Number.isFinite(h2) ? h2 : 0;
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

class FamilyShuffleBag {
  constructor() {
    this.bag = [];
  }

  refill() {
    this.bag = shuffleArray(ALL_FAMILIES);
  }

  draw(currentHex, { minHueDiff = 0, ignoreCloseHueAndLightness = true } = {}) {
    const curHexUpper = String(currentHex || '').toUpperCase();
    const curOk = hexToOklch(currentHex || '#2F45D9');
    const curIsNeutral = !Number.isFinite(curOk.h) || curOk.c < 0.04;

    if (this.bag.length === 0) this.refill();

    const maxTries = ALL_FAMILIES.length * 2;
    let fallback = null;

    for (let t = 0; t < maxTries; t += 1) {
      if (this.bag.length === 0) this.refill();
      const cand = this.bag.pop();
      if (!cand) continue;
      if (cand.hex.toUpperCase() === curHexUpper) continue;

      if (!fallback) fallback = cand;
      const candOk = hexToOklch(cand.hex);
      const dH = hueDistance(curOk.h, candOk.h);
      const dL = Math.abs((curOk.l || 0) - (candOk.l || 0));

      if (ignoreCloseHueAndLightness && dH <= 12 && dL <= 0.06) {
        continue;
      }

      if (minHueDiff > 0 && !curIsNeutral && candOk.c >= 0.04 && dH < minHueDiff) {
        continue;
      }

      return cand;
    }

    return fallback || ALL_FAMILIES[0];
  }
}

export const sharedShuffleBag = new FamilyShuffleBag();

export function drawRandomFamily(currentHex) {
  return sharedShuffleBag.draw(currentHex, {
    minHueDiff: 0,
    ignoreCloseHueAndLightness: true,
  });
}

export function drawAutoFamily(currentHex) {
  return sharedShuffleBag.draw(currentHex, {
    minHueDiff: 40,
    ignoreCloseHueAndLightness: true,
  });
}
