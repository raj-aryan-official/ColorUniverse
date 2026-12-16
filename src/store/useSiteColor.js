import { clampChroma, formatHex } from 'culori';
import {
  anchoredScale,
  contrastRatio,
  deriveRoles,
  findNearestPassingLightness,
  hexToOklch,
  isValidHex,
  normalizeHex,
  oklchToHex,
  readableOn,
} from '../lib/color';
import familiesCatalog from '../data/familiesCatalog';

const HISTORY_KEY = 'cu-history';
const MAX_HISTORY = 12;

function toHexSafe(l, c, h) {
  const clamped = clampChroma({ mode: 'oklch', l, c, h }, 'oklch');
  return normalizeHex(formatHex(clamped) || oklchToHex({ l, c, h }));
}

export function computeSiteTokens(primaryHex, theme = 'light') {
  const primary = isValidHex(primaryHex) ? normalizeHex(primaryHex) : '#2F45D9';
  const ok = hexToOklch(primary);
  const h = Number.isFinite(ok.h) ? ok.h : 264;
  const pInk = readableOn(primary);
  const scale = anchoredScale(primary);
  const isDark = theme === 'dark';

  const bg = toHexSafe(isDark ? 0.15 : 0.975, isDark ? 0.020 : 0.010, h);
  const surface = toHexSafe(isDark ? 0.19 : 0.992, isDark ? 0.022 : 0.004, h);
  const surface2 = toHexSafe(isDark ? 0.23 : 0.945, isDark ? 0.024 : 0.016, h);
  const surface3 = toHexSafe(isDark ? 0.27 : 0.910, isDark ? 0.025 : 0.015, h);
  const line = toHexSafe(isDark ? 0.31 : 0.880, isDark ? 0.026 : 0.014, h);
  const ink = isDark ? '#EDEAE2' : '#14130F';

  let mutedL = isDark ? 0.72 : 0.45;
  let muted = toHexSafe(mutedL, 0.015, h);
  let guard = 0;
  while (contrastRatio(muted, bg) < 4.5 && guard < 20) {
    mutedL = isDark ? Math.min(0.96, mutedL + 0.02) : Math.max(0.15, mutedL - 0.02);
    muted = toHexSafe(mutedL, 0.015, h);
    guard += 1;
  }

  const pText = contrastRatio(primary, bg) >= 4.5 ? primary : findNearestPassingLightness(primary, bg, 4.5);

  let uiL = ok.l;
  let pUi = primary;
  let uiGuard = 0;
  while (contrastRatio(pUi, bg) < 4.5 && uiGuard < 40) {
    uiL = isDark ? Math.min(0.96, uiL + 0.02) : Math.max(0.14, uiL - 0.02);
    pUi = toHexSafe(uiL, ok.c, h);
    uiGuard += 1;
  }
  const pUiInk = readableOn(pUi);

  let logoL = ok.l;
  let logoPrimary = primary;
  let logoGuard = 0;
  while (contrastRatio(logoPrimary, bg) < 3.0 && logoGuard < 30) {
    logoL = isDark ? Math.min(0.95, logoL + 0.02) : Math.max(0.15, logoL - 0.02);
    logoPrimary = toHexSafe(logoL, ok.c, h);
    logoGuard += 1;
  }

  return {
    primary,
    pInk,
    pText,
    pUi,
    pUiInk,
    logoInk: ink,
    logoPrimary,
    hue: h,
    chroma: ok.c,
    lightness: ok.l,
    scale,
    bg,
    surface,
    surface2,
    surface3,
    line,
    ink,
    muted,
  };
}

export function scalesFor(roles) {
  return {
    primary: anchoredScale(roles.primary),
    secondary: anchoredScale(roles.secondary),
    accent: anchoredScale(roles.accent),
    neutral: anchoredScale(roles.neutral),
    success: anchoredScale(roles.success),
    warning: anchoredScale(roles.warning),
    error: anchoredScale(roles.error),
    info: anchoredScale(roles.info),
  };
}

export function parseInitialPrimaryFromUrl(searchStr = '') {
  try {
    const params = new URLSearchParams(searchStr);
    const raw = params.get('p');
    if (raw && isValidHex(raw)) {
      return { hex: normalizeHex(raw), source: 'url' };
    }
  } catch {
    // Ignore malformed query
  }
  return null;
}

export function pickVividFamilyPrimary() {
  if (typeof window === 'undefined' || document.getElementById('root')?.hasChildNodes()) {
    return { hex: '#2F45D9', source: 'default' };
  }
  const candidates = familiesCatalog.families.filter((f) => {
    const ok = hexToOklch(f.hex);
    return ok.c > 0.14 && (contrastRatio('#FFFFFF', f.hex) >= 4.5 || contrastRatio('#14130F', f.hex) >= 4.5);
  });
  if (!candidates.length) return { hex: '#2F45D9', source: 'random' };
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  return { hex: pick.hex, source: 'random' };
}

export function readStoredHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || 'null');
    if (Array.isArray(raw) && raw.length) {
      return raw.filter((h) => isValidHex(h)).map((h) => normalizeHex(h)).slice(-MAX_HISTORY);
    }
  } catch {
    // Ignore storage block
  }
  return null;
}

export function writeStoredHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(-MAX_HISTORY)));
  } catch {
    // Ignore storage block
  }
}

export function deriveSiteState(primary, source = 'random') {
  const ok = hexToOklch(primary);
  const roles = deriveRoles(primary);
  const scales = scalesFor(roles);
  return {
    primary,
    hue: ok.h || 0,
    chroma: ok.c,
    lightness: ok.l,
    roles,
    scales,
    source,
  };
}
