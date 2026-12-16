import LZString from 'lz-string';
import { clampChroma, formatHex } from 'culori';
import {
  anchoredScale,
  contrastRatio,
  deriveRoles,
  hexToOklch,
  isValidHex,
  oklabDistance,
  oklchToHex,
  readableOn,
} from './color';
import { simulateCvdHex } from './colorTools';

export const ROLE_KEYS = ['primary', 'secondary', 'accent', 'neutral', 'success', 'warning', 'danger', 'info'];

export const SURFACE_KEYS = [
  'bg',
  'surface',
  'raised',
  'border',
  'divider',
  'text',
  'mutedText',
  'onPrimary',
  'link',
  'focusRing',
  'selection',
  'overlay',
];

export const SURFACE_LABELS = {
  bg: 'Page background',
  surface: 'Card surface',
  raised: 'Raised surface',
  border: 'Border',
  divider: 'Divider',
  text: 'Text (main)',
  mutedText: 'Text (muted)',
  onPrimary: 'Text (on primary)',
  link: 'Link',
  focusRing: 'Focus ring',
  selection: 'Selection',
  overlay: 'Overlay',
};

export const FONT_PAIRS = [
  { id: 'fraunces-instrument', label: 'Fraunces + Instrument Sans', heading: "'Fraunces Variable', Georgia, serif", body: "'Instrument Sans Variable', system-ui, sans-serif", gf: null },
  { id: 'inter-inter', label: 'Inter + Inter', heading: "'Inter', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif", gf: 'Inter:wght@400;500;600;700' },
  { id: 'space-inter', label: 'Space Grotesk + Inter', heading: "'Space Grotesk', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif", gf: 'Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600' },
  { id: 'manrope-manrope', label: 'Manrope + Manrope', heading: "'Manrope', system-ui, sans-serif", body: "'Manrope', system-ui, sans-serif", gf: 'Manrope:wght@400;500;600;700' },
  { id: 'source-inter', label: 'Source Serif 4 + Inter', heading: "'Source Serif 4', Georgia, serif", body: "'Inter', system-ui, sans-serif", gf: 'Source+Serif+4:wght@500;600;700&family=Inter:wght@400;500;600' },
  { id: 'ibm-ibm', label: 'IBM Plex Sans + IBM Plex Sans', heading: "'IBM Plex Sans', system-ui, sans-serif", body: "'IBM Plex Sans', system-ui, sans-serif", gf: 'IBM+Plex+Sans:wght@400;500;600;700' },
];

export const DEFAULT_STYLE = {
  radius: 12,
  density: 'comfortable',
  fontPair: 'fraunces-instrument',
  border: 'hairline',
  shadow: 'soft',
  button: 'solid',
  headingWeight: 600,
  contrast: 'normal',
};

function toHexSafe(l, c, h) {
  const clamped = clampChroma({ mode: 'oklch', l, c, h }, 'oklch');
  return (formatHex(clamped) || oklchToHex({ l, c, h })).toUpperCase();
}

export function invertLightnessOklch(hex) {
  const ok = hexToOklch(hex);
  const h = Number.isFinite(ok.h) ? ok.h : 260;
  const c = ok.c || 0;
  const invL = Math.min(0.96, Math.max(0.10, 1.0 - (ok.l || 0.5)));
  return toHexSafe(invL, c, h);
}

export function fixContrastLightness(fgHex, bgHex, targetRatio = 4.5) {
  if (contrastRatio(fgHex, bgHex) >= targetRatio) return fgHex.toUpperCase();
  const ok = hexToOklch(fgHex);
  const h = Number.isFinite(ok.h) ? ok.h : 260;
  const c = ok.c || 0;
  const bgL = hexToOklch(bgHex).l || 0.5;
  const goLighter = bgL < 0.5;
  let l = ok.l || 0.5;
  for (let i = 0; i < 45; i += 1) {
    l = goLighter ? Math.min(0.98, l + 0.02) : Math.max(0.06, l - 0.02);
    const cand = toHexSafe(l, c, h);
    if (contrastRatio(cand, bgHex) >= targetRatio) return cand;
  }
  return readableOn(bgHex);
}

export function deriveSurfacesFromRoles(roles, isDark) {
  const nOk = hexToOklch(roles.neutral || '#6B7280');
  const h = Number.isFinite(nOk.h) ? nOk.h : 260;
  const c = Math.min(0.018, nOk.c || 0.008);
  const bg = toHexSafe(isDark ? 0.14 : 0.975, c, h);
  const surface = toHexSafe(isDark ? 0.18 : 0.995, c * 0.6, h);
  const raised = toHexSafe(isDark ? 0.23 : 0.945, c * 1.1, h);
  const border = toHexSafe(isDark ? 0.31 : 0.87, c * 1.2, h);
  const divider = toHexSafe(isDark ? 0.25 : 0.91, c * 0.9, h);
  const text = isDark ? '#EDEAE2' : '#14130F';
  const mutedText = fixContrastLightness(toHexSafe(isDark ? 0.72 : 0.45, c * 1.1, h), bg, 4.5);
  const onPrimary = readableOn(roles.primary);
  const link = fixContrastLightness(roles.primary, bg, 4.5);
  const focusRing = fixContrastLightness(roles.primary, bg, 3.0);
  const selection = toHexSafe(isDark ? 0.34 : 0.88, Math.min(0.08, (hexToOklch(roles.primary).c || 0.12) * 0.5), hexToOklch(roles.primary).h || 260);
  const overlay = isDark ? '#050508' : '#14130F';
  return {
    bg,
    surface,
    raised,
    border,
    divider,
    text,
    mutedText,
    onPrimary,
    link,
    focusRing,
    selection,
    overlay,
  };
}

export function deriveModeRoles(primaryHex, isDark) {
  const base = deriveRoles(primaryHex);
  const roles = {
    primary: base.primary,
    secondary: base.secondary,
    accent: base.accent,
    neutral: base.neutral,
    success: base.success,
    warning: base.warning,
    danger: base.error,
    info: base.info,
  };
  if (!isDark) return roles;
  const darkRoles = {};
  for (const k of ROLE_KEYS) {
    const ok = hexToOklch(roles[k]);
    const h = Number.isFinite(ok.h) ? ok.h : 260;
    const minL = k === 'neutral' ? 0.58 : 0.66;
    darkRoles[k] = (ok.l || 0.5) < minL ? toHexSafe(minL, Math.min(0.22, ok.c || 0.1), h) : roles[k];
  }
  return darkRoles;
}

export function deriveChartsFromRoles(roles) {
  return [roles.primary, roles.secondary, roles.accent, roles.success, roles.warning, roles.danger];
}

export function hasChartCvdCollision(charts) {
  for (const kind of ['deuteranopia', 'protanopia']) {
    const sim = charts.map((hex) => simulateCvdHex(hex, kind));
    for (let i = 0; i < sim.length; i += 1) {
      for (let j = i + 1; j < sim.length; j += 1) {
        if (oklabDistance(sim[i], sim[j]) < 0.08) return true;
      }
    }
  }
  return false;
}

export function fixChartPaletteCvd(charts) {
  const baseHues = [255, 165, 38, 305, 195, 15];
  return charts.map((hex, i) => {
    const ok = hexToOklch(hex);
    const l = i % 2 === 0 ? 0.56 : 0.68;
    const c = Math.max(0.14, Math.min(0.22, ok.c || 0.16));
    return toHexSafe(l, c, baseHues[i % baseHues.length]);
  });
}

export function createDesignFromPrimary(primaryHex = '#2F45D9') {
  const clean = isValidHex(primaryHex) ? primaryHex.toUpperCase() : '#2F45D9';
  const lightRoles = deriveModeRoles(clean, false);
  const darkRoles = deriveModeRoles(clean, true);
  return {
    v: 1,
    light: {
      roles: lightRoles,
      surfaces: deriveSurfacesFromRoles(lightRoles, false),
      charts: deriveChartsFromRoles(lightRoles),
    },
    dark: {
      roles: darkRoles,
      surfaces: deriveSurfacesFromRoles(darkRoles, true),
      charts: deriveChartsFromRoles(darkRoles),
    },
    overrides: {},
    locks: {},
    style: { ...DEFAULT_STYLE },
    linkDark: true,
  };
}

export function createDesignFromPack(pack) {
  if (!pack) return createDesignFromPrimary('#2F45D9');
  const d = createDesignFromPrimary(pack.primary || '#2F45D9');
  d.light.roles = {
    primary: pack.primary || d.light.roles.primary,
    secondary: pack.secondary || d.light.roles.secondary,
    accent: pack.accent || d.light.roles.accent,
    neutral: pack.neutral || d.light.roles.neutral,
    success: pack.success || d.light.roles.success,
    warning: pack.warning || d.light.roles.warning,
    danger: pack.error || pack.danger || d.light.roles.danger,
    info: pack.info || d.light.roles.info,
  };
  d.light.surfaces = deriveSurfacesFromRoles(d.light.roles, false);
  d.light.charts = deriveChartsFromRoles(d.light.roles);
  for (const k of ROLE_KEYS) {
    d.dark.roles[k] = invertLightnessOklch(d.light.roles[k]);
  }
  d.dark.surfaces = deriveSurfacesFromRoles(d.dark.roles, true);
  d.dark.charts = deriveChartsFromRoles(d.dark.roles);
  return d;
}

export function serializeDesign(design) {
  return LZString.compressToEncodedURIComponent(JSON.stringify(design));
}

export function deserializeDesign(encoded) {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const raw = LZString.decompressFromEncodedURIComponent(encoded);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.v !== 1 || !parsed.light?.roles?.primary || !parsed.dark?.roles?.primary) {
      return null;
    }
    const base = createDesignFromPrimary(parsed.light.roles.primary);
    return {
      v: 1,
      light: {
        roles: { ...base.light.roles, ...parsed.light.roles },
        surfaces: { ...base.light.surfaces, ...(parsed.light.surfaces || {}) },
        charts: Array.isArray(parsed.light.charts) && parsed.light.charts.length === 6 ? parsed.light.charts : base.light.charts,
      },
      dark: {
        roles: { ...base.dark.roles, ...parsed.dark.roles },
        surfaces: { ...base.dark.surfaces, ...(parsed.dark.surfaces || {}) },
        charts: Array.isArray(parsed.dark.charts) && parsed.dark.charts.length === 6 ? parsed.dark.charts : base.dark.charts,
      },
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      locks: parsed.locks && typeof parsed.locks === 'object' ? parsed.locks : {},
      style: { ...DEFAULT_STYLE, ...(parsed.style || {}) },
      linkDark: parsed.linkDark !== false,
    };
  } catch {
    return null;
  }
}

export function designToCssVars(design, previewMode = 'light') {
  const mode = previewMode === 'dark' ? 'dark' : 'light';
  const set = design[mode];
  const st = design.style || DEFAULT_STYLE;
  const pair = FONT_PAIRS.find((f) => f.id === st.fontPair) || FONT_PAIRS[0];
  const highContrast = st.contrast === 'high';

  const textHex = highContrast ? fixContrastLightness(set.surfaces.text, set.surfaces.bg, 7.0) : set.surfaces.text;
  const mutedHex = highContrast ? fixContrastLightness(set.surfaces.mutedText, set.surfaces.bg, 7.0) : set.surfaces.mutedText;
  const linkHex = highContrast ? fixContrastLightness(set.surfaces.link, set.surfaces.bg, 7.0) : set.surfaces.link;

  const padMap = { compact: '10px', comfortable: '16px', spacious: '24px' };
  const borderMap = { none: '0px', hairline: '1px', strong: '2px' };
  const shadowMap = {
    none: 'none',
    soft: '0 6px 20px -10px rgba(0, 0, 0, 0.18)',
    lifted: '0 18px 38px -16px rgba(0, 0, 0, 0.28)',
  };

  const vars = {
    '--lp-bg': set.surfaces.bg,
    '--lp-surface': set.surfaces.surface,
    '--lp-raised': set.surfaces.raised,
    '--lp-border': set.surfaces.border,
    '--lp-divider': set.surfaces.divider,
    '--lp-text': textHex,
    '--lp-muted': mutedHex,
    '--lp-on-primary': set.surfaces.onPrimary,
    '--lp-link': linkHex,
    '--lp-focus': set.surfaces.focusRing,
    '--lp-selection': set.surfaces.selection,
    '--lp-overlay': set.surfaces.overlay,
    '--lp-radius': st.radius >= 999 ? '999px' : `${st.radius}px`,
    '--lp-radius-sm': st.radius === 0 ? '0px' : `${Math.min(8, st.radius)}px`,
    '--lp-pad': padMap[st.density] || '16px',
    '--lp-border-w': borderMap[st.border] || '1px',
    '--lp-shadow': shadowMap[st.shadow] || shadowMap.soft,
    '--lp-h-font': pair.heading,
    '--lp-b-font': pair.body,
    '--lp-h-weight': String(st.headingWeight || 600),
    '--lp-btn-mode': st.button || 'solid',
  };

  for (const r of ROLE_KEYS) {
    const hex = set.roles[r];
    vars[`--lp-${r}`] = hex;
    vars[`--lp-${r}-ink`] = readableOn(hex);
    const scale = anchoredScale(hex);
    for (const stepObj of scale) {
      const ov = design.overrides?.[`${r}.${stepObj.step}`];
      vars[`--lp-${r}-${stepObj.step}`] = ov || stepObj.hex;
    }
  }

  set.charts.forEach((c, idx) => {
    vars[`--lp-c${idx + 1}`] = c;
  });

  return vars;
}

export function exportDesignTokens(design, format = 'css') {
  const light = design.light;
  const dark = design.dark;
  const st = design.style || DEFAULT_STYLE;

  if (format === 'css') {
    const lines = [':root {'];
    for (const r of ROLE_KEYS) lines.push(`  --color-${r}: ${light.roles[r]};`);
    for (const s of SURFACE_KEYS) lines.push(`  --surface-${s}: ${light.surfaces[s]};`);
    lines.push(`  --radius-base: ${st.radius}px;`);
    lines.push(`  --density: ${st.density};`);
    lines.push(`  --heading-weight: ${st.headingWeight};`);
    lines.push('}\n', '.dark {');
    for (const r of ROLE_KEYS) lines.push(`  --color-${r}: ${dark.roles[r]};`);
    for (const s of SURFACE_KEYS) lines.push(`  --surface-${s}: ${dark.surfaces[s]};`);
    lines.push('}');
    return lines.join('\n');
  }

  if (format === 'tailwind-v4') {
    const lines = ['@theme {'];
    for (const r of ROLE_KEYS) lines.push(`  --color-${r}: ${light.roles[r]};`);
    for (const s of SURFACE_KEYS) lines.push(`  --color-surface-${s}: ${light.surfaces[s]};`);
    lines.push(`  --radius-card: ${st.radius}px;`);
    lines.push('}');
    return lines.join('\n');
  }

  if (format === 'tailwind-v3') {
    return JSON.stringify(
      {
        theme: {
          extend: {
            colors: { ...light.roles, surface: light.surfaces },
            borderRadius: { card: `${st.radius}px` },
          },
        },
      },
      null,
      2,
    );
  }

  if (format === 'scss') {
    const lines = ['// Light tokens'];
    for (const r of ROLE_KEYS) lines.push(`$${r}: ${light.roles[r]};`);
    for (const s of SURFACE_KEYS) lines.push(`$surface-${s}: ${light.surfaces[s]};`);
    lines.push('', '// Dark tokens');
    for (const r of ROLE_KEYS) lines.push(`$dark-${r}: ${dark.roles[r]};`);
    return lines.join('\n');
  }

  if (format === 'figma') {
    const out = { light: {}, dark: {}, style: st };
    for (const r of ROLE_KEYS) {
      out.light[r] = { value: light.roles[r], type: 'color' };
      out.dark[r] = { value: dark.roles[r], type: 'color' };
    }
    return JSON.stringify(out, null, 2);
  }

  // W3C Design Tokens JSON
  const tokens = { color: { light: {}, dark: {} }, dimension: { radius: { $value: `${st.radius}px`, $type: 'dimension' } } };
  for (const r of ROLE_KEYS) {
    tokens.color.light[r] = { $value: light.roles[r], $type: 'color' };
    tokens.color.dark[r] = { $value: dark.roles[r], $type: 'color' };
  }
  return JSON.stringify(tokens, null, 2);
}
