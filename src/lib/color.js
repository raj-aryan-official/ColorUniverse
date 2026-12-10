import { clampChroma, converter, differenceEuclidean, formatHex, oklch } from 'culori';

const toOklch = converter('oklch');
const toRgb = converter('rgb');
const toHsl = converter('hsl');
const labDiff = differenceEuclidean('oklab', [1, 2.5, 2.5]);

export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SCALE_LIGHTNESS = [0.97, 0.93, 0.86, 0.77, 0.67, 0.57, 0.48, 0.39, 0.30, 0.21, 0.13];

export const STEP_USE_FOR = {
  50: 'Page tint & softest fill',
  100: 'Hover surface & tag background',
  200: 'Hairline dividers & muted borders',
  300: 'Interactive outlines & chips',
  400: 'Disabled states & secondary marks',
  500: 'Primary surface & focal bar',
  600: 'Solid buttons & active controls',
  700: 'Hover / pressed button state',
  800: 'High-contrast accent ink',
  900: 'Standard body ink on light',
  950: 'Headings & deepest dark fill',
};

export function isValidHex(input) {
  const s = String(input ?? '').trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{3}$/.test(s) || /^[0-9a-fA-F]{6}$/.test(s);
}

export function normalizeHex(hex) {
  const clean = String(hex ?? '').trim().replace(/^#/, '');
  const expanded =
    clean.length === 3
      ? clean.split('').map((c) => `${c}${c}`).join('')
      : clean.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return '#2F45D9';
  return `#${expanded.toUpperCase()}`;
}

export function hexToRgb(hex) {
  const rgb = toRgb(normalizeHex(hex)) ?? { r: 0.18, g: 0.27, b: 0.85 };
  return {
    r: Math.round((rgb.r ?? 0) * 255),
    g: Math.round((rgb.g ?? 0) * 255),
    b: Math.round((rgb.b ?? 0) * 255),
  };
}

export function hexToHsl(hex) {
  const hsl = toHsl(normalizeHex(hex)) ?? { h: 0, s: 0, l: 0.5 };
  return {
    h: Math.round((hsl.h ?? 0) % 360),
    s: Math.round((hsl.s ?? 0) * 100),
    l: Math.round((hsl.l ?? 0) * 100),
  };
}

export function hexToOklch(hex) {
  const ok = toOklch(normalizeHex(hex)) ?? { l: 0.5, c: 0, h: 0 };
  return {
    l: Number((ok.l ?? 0.5).toFixed(4)),
    c: Number((ok.c ?? 0).toFixed(4)),
    h: Number.isFinite(ok.h) ? Number(((ok.h % 360) + 360) % 360) : 0,
  };
}

export function oklchToHex({ l, c, h }) {
  const safeL = Math.min(0.99, Math.max(0.02, l));
  const safeC = Math.max(0, c);
  const safeH = ((h % 360) + 360) % 360;
  const clamped = clampChroma(oklch({ mode: 'oklch', l: safeL, c: safeC, h: safeH }), 'oklch');
  return normalizeHex(formatHex(clamped));
}

export function oklabDistance(hexA, hexB) {
  return differenceEuclidean('oklab')(normalizeHex(hexA), normalizeHex(hexB));
}

export function weightedLabDistance(hexA, hexB) {
  return labDiff(normalizeHex(hexA), normalizeHex(hexB));
}

export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(hexA, hexB) {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function readableOn(bgHex) {
  const white = contrastRatio(bgHex, '#FFFFFF');
  const dark = contrastRatio(bgHex, '#14130F');
  if (dark >= 4.7) return '#14130F';
  if (white >= 4.7) return '#FFFFFF';
  return contrastRatio(bgHex, '#000000') >= white ? '#000000' : '#FFFFFF';
}

export function formatColor(hex, format = 'hex') {
  const clean = normalizeHex(hex);
  if (format === 'rgb') {
    const { r, g, b } = hexToRgb(clean);
    return `rgb(${r} ${g} ${b})`;
  }
  if (format === 'hsl') {
    const { h, s, l } = hexToHsl(clean);
    return `hsl(${h} ${s}% ${l}%)`;
  }
  if (format === 'oklch') {
    const { l, c, h } = hexToOklch(clean);
    return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${Math.round(h)})`;
  }
  return clean;
}

export function anchoredScale(hex) {
  const clean = normalizeHex(hex);
  const anchor = hexToOklch(clean);

  let anchorIdx = 5;
  let minDiff = Infinity;
  SCALE_LIGHTNESS.forEach((targetL, idx) => {
    const d = Math.abs(targetL - anchor.l);
    if (d < minDiff) {
      minDiff = d;
      anchorIdx = idx;
    }
  });

  // Build strictly decreasing lightness values passing exactly through anchor.l at anchorIdx
  const raw = [];
  for (let i = 0; i < SCALE_STEPS.length; i += 1) {
    if (i === anchorIdx) {
      raw.push({
        step: SCALE_STEPS[i],
        hex: clean,
        l: anchor.l,
        isAnchor: true,
        useFor: STEP_USE_FOR[SCALE_STEPS[i]],
      });
      continue;
    }

    let targetL;
    if (i < anchorIdx) {
      const t = (anchorIdx - i) / Math.max(1, anchorIdx);
      targetL = anchor.l + (0.975 - anchor.l) * t;
    } else {
      const t = (i - anchorIdx) / Math.max(1, SCALE_STEPS.length - 1 - anchorIdx);
      targetL = anchor.l - (anchor.l - 0.13) * t;
    }

    const bell = 1 - Math.abs(targetL - 0.55) * 0.85;
    const stepC = anchor.c < 0.01 ? anchor.c : Math.max(0.012, anchor.c * Math.max(0.32, bell));
    const stepHex = oklchToHex({ l: targetL, c: stepC, h: anchor.h });
    const actual = hexToOklch(stepHex);
    raw.push({
      step: SCALE_STEPS[i],
      hex: stepHex,
      l: actual.l,
      isAnchor: false,
      useFor: STEP_USE_FOR[SCALE_STEPS[i]],
    });
  }

  return raw;
}

export function deriveRoles(primaryHex, locks = {}, current = {}) {
  const primary = normalizeHex(primaryHex);
  const p = hexToOklch(primary);

  const pickWithMinDist = (candidates, targetL, targetC) => {
    for (const cand of candidates) {
      const hex = oklchToHex({ l: targetL, c: targetC, h: cand.h });
      if (oklabDistance(primary, hex) >= 0.1) return hex;
    }
    const fallbackL = p.l > 0.55 ? 0.28 : 0.72;
    return oklchToHex({ l: fallbackL, c: Math.max(0.14, targetC), h: (p.h + 82) % 360 });
  };

  let secondary = current.secondary;
  if (!locks.secondary || !secondary) {
    const secL = Math.min(0.8, Math.max(0.28, p.l));
    const secC = Math.max(0.11, p.c * 0.92);
    secondary = pickWithMinDist(
      [{ h: p.h + 42 }, { h: p.h + 62 }, { h: p.h + 82 }],
      secL,
      secC,
    );
  }

  let accent = current.accent;
  if (!locks.accent || !accent) {
    const accL = Math.min(0.76, Math.max(0.42, 1.05 - p.l > 0.65 ? 0.65 : 0.62));
    const accC = Math.max(0.16, Math.min(0.26, p.c * 1.2 + 0.04));
    accent = pickWithMinDist(
      [{ h: p.h + 180 }, { h: p.h + 155 }, { h: p.h + 205 }],
      accL,
      accC,
    );
  }

  const neutral =
    locks.neutral && current.neutral
      ? normalizeHex(current.neutral)
      : oklchToHex({ l: 0.56, c: 0.012, h: p.h });

  const nudgeSemantic = (baseHue, l, c) => {
    let diff = ((p.h - baseHue + 540) % 360) - 180;
    const nudge = Math.max(-8, Math.min(8, diff * 0.08));
    return oklchToHex({ l, c, h: baseHue + nudge });
  };

  return {
    primary,
    secondary,
    accent,
    neutral,
    success: locks.success && current.success ? normalizeHex(current.success) : nudgeSemantic(145, 0.54, 0.16),
    warning: locks.warning && current.warning ? normalizeHex(current.warning) : nudgeSemantic(75, 0.68, 0.16),
    error: locks.error && current.error ? normalizeHex(current.error) : nudgeSemantic(27, 0.54, 0.19),
    info: locks.info && current.info ? normalizeHex(current.info) : nudgeSemantic(245, 0.55, 0.17),
  };
}

export function generateShadesOnDemand(hex) {
  const { h, c } = hexToOklch(hex);
  const lightnessRows = [0.95, 0.89, 0.82, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34, 0.25, 0.16];
  const chromaCols = [0.02, 0.06, 0.1, 0.14, 0.19, Math.max(0.24, c)];

  return lightnessRows.map((lVal, rIdx) =>
    chromaCols.map((cVal, cIdx) => {
      const shadeHex = oklchToHex({ l: lVal, c: cVal, h });
      return {
        id: `${rIdx}-${cIdx}`,
        hex: shadeHex,
        l: lVal,
        c: cVal,
      };
    }),
  );
}

/**
 * Interpolates two hex colors linearly in OKLCH along the shortest hue arc (t in 0..1).
 */
export function lerpOklchHex(hexA, hexB, t) {
  const u = Math.max(0, Math.min(1, t));
  if (u <= 0) return normalizeHex(hexA);
  if (u >= 1) return normalizeHex(hexB);
  const a = hexToOklch(hexA);
  const b = hexToOklch(hexB);
  let dh = b.h - a.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return oklchToHex({
    l: a.l + (b.l - a.l) * u,
    c: a.c + (b.c - a.c) * u,
    h: (a.h + dh * u + 360) % 360,
  });
}

/**
 * Moves lightness of fgHex in OKLCH by the smallest step needed to reach target WCAG contrast vs bgHex.
 */
export function findNearestPassingLightness(fgHex, bgHex, targetRatio = 4.5) {
  const cleanFg = normalizeHex(fgHex);
  const cleanBg = normalizeHex(bgHex);
  if (contrastRatio(cleanFg, cleanBg) >= targetRatio) return cleanFg;

  const base = hexToOklch(cleanFg);
  for (let i = 1; i <= 98; i += 1) {
    const step = i / 100;
    const candidates = [base.l - step, base.l + step].filter((l) => l >= 0.02 && l <= 0.98);
    for (const candL of candidates) {
      const candHex = oklchToHex({ l: candL, c: base.c, h: base.h });
      if (contrastRatio(candHex, cleanBg) >= targetRatio) return candHex;
    }
  }

  return contrastRatio('#14130F', cleanBg) >= contrastRatio('#FFFFFF', cleanBg) ? '#14130F' : '#FFFFFF';
}
