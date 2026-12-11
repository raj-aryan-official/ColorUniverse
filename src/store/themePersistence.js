import { normalizeHex } from '../lib/color';

export const THEME_KEY = 'cu3d-theme';
export const FORMAT_KEY = 'cu3d-format';
export const SITE_PRIMARY_KEY = 'cu3d-site-primary';
export const APPLY_SITE_KEY = 'cu3d-apply-site';
export const SAVED_PACKS_KEY = 'cu3d-saved-packs';

export function readStorage(key, fallback = null) {
  try {
    const val = window.localStorage.getItem(key);
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function readSavedPacks() {
  try {
    const raw = window.localStorage.getItem(SAVED_PACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isStorageBlocked() {
  try {
    const k = '__cu_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return false;
  } catch {
    return true;
  }
}

export function writeSavedPacks(list) {
  try {
    window.localStorage.setItem(SAVED_PACKS_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function applyThemeDom(mode) {
  const isDark = mode === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#0C0C10' : '#F7F5EF');
  const icon = document.querySelector('link[rel="icon"]');
  if (icon) icon.setAttribute('href', isDark ? '/favicon-dark.svg' : '/favicon.svg');
}

export function setAmbientDom(hex) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!hex) root.style.removeProperty('--ambient');
  else root.style.setProperty('--ambient', normalizeHex(hex));
}

export function applyAccentDom(hex, enabled, themeMode) {
  const root = document.documentElement;
  if (!enabled || !hex) {
    root.style.setProperty('--cu-accent', themeMode === 'dark' ? '#93A2FF' : '#2F45D9');
    root.style.setProperty('--cu-accent-rgb', themeMode === 'dark' ? '147 162 255' : '47 69 217');
    root.style.setProperty('--cu-accent-ink-rgb', themeMode === 'dark' ? '12 12 16' : '255 255 255');
    return;
  }
  const clean = normalizeHex(hex);
  const n = parseInt(clean.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = r * 0.2126 + g * 0.7152 + b * 0.0722;
  root.style.setProperty('--cu-accent', clean);
  root.style.setProperty('--cu-accent-rgb', `${r} ${g} ${b}`);
  root.style.setProperty('--cu-accent-ink-rgb', lum > 140 ? '20 19 15' : '255 255 255');
}
