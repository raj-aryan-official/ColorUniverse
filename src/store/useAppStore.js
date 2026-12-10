import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { flushSync } from 'react-dom';
import { formatColor, normalizeHex } from '../lib/color';

const THEME_KEY = 'cu3d-theme';
const FORMAT_KEY = 'cu3d-format';
const SITE_PRIMARY_KEY = 'cu3d-site-primary';
const APPLY_SITE_KEY = 'cu3d-apply-site';

function readStorage(key, fallback = null) {
  try {
    const val = window.localStorage.getItem(key);
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Ignore storage quota/private mode errors
  }
}

function applyThemeDom(mode) {
  const isDark = mode === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#0B0B0F' : '#F6F4EE');
}

function applyAccentDom(hex, enabled, themeMode) {
  const root = document.documentElement;
  if (!enabled || !hex) {
    const fallbackHex = themeMode === 'dark' ? '#8C9BFF' : '#2F45D9';
    const fallbackRgb = themeMode === 'dark' ? '140 155 255' : '47 69 217';
    const fallbackInk = themeMode === 'dark' ? '11 11 15' : '255 255 255';
    root.style.setProperty('--cu-accent', fallbackHex);
    root.style.setProperty('--cu-accent-rgb', fallbackRgb);
    root.style.setProperty('--cu-accent-ink-rgb', fallbackInk);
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

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = readStorage(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    try {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [copyFormat, setCopyFormatState] = useState(() => {
    const saved = readStorage(FORMAT_KEY, 'hex');
    return ['hex', 'rgb', 'hsl', 'oklch'].includes(saved) ? saved : 'hex';
  });

  const [sitePrimary, setSitePrimaryState] = useState(() => readStorage(SITE_PRIMARY_KEY, '#2F45D9'));
  const [applySiteAccent, setApplySiteAccentState] = useState(
    () => readStorage(APPLY_SITE_KEY, '0') === '1',
  );

  const [reduceMotion, setReduceMotion] = useState(() => {
    try {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    applyThemeDom(theme);
    applyAccentDom(sitePrimary, applySiteAccent, theme);
  }, [theme, sitePrimary, applySiteAccent]);

  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = (e) => setReduceMotion(e.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    } catch {
      return undefined;
    }
  }, []);

  const setCopyFormat = useCallback((fmt) => {
    if (!['hex', 'rgb', 'hsl', 'oklch'].includes(fmt)) return;
    writeStorage(FORMAT_KEY, fmt);
    setCopyFormatState(fmt);
  }, []);

  const setSiteAccent = useCallback((hex, enabled) => {
    const clean = normalizeHex(hex);
    writeStorage(SITE_PRIMARY_KEY, clean);
    writeStorage(APPLY_SITE_KEY, enabled ? '1' : '0');
    setSitePrimaryState(clean);
    setApplySiteAccentState(Boolean(enabled));
  }, []);

  const toggleTheme = useCallback(
    (event) => {
      const nextMode = theme === 'dark' ? 'light' : 'dark';
      writeStorage(THEME_KEY, nextMode);

      const canTransition =
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function' &&
        !reduceMotion;

      if (!canTransition) {
        setThemeState(nextMode);
        return;
      }

      const rect = event?.currentTarget?.getBoundingClientRect?.();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 48;
      const y = rect ? rect.top + rect.height / 2 : 32;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          applyThemeDom(nextMode);
          setThemeState(nextMode);
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 650,
              easing: 'cubic-bezier(.2,.8,.2,1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {});
    },
    [reduceMotion, theme],
  );

  const showToast = useCallback((payload) => {
    clearTimeout(toastTimerRef.current);
    setToast(payload);
    toastTimerRef.current = setTimeout(() => setToast(null), 1800);
  }, []);

  const copyColorValue = useCallback(
    async ({ hex, label, formatOverride }) => {
      const text = formatColor(hex, formatOverride ?? copyFormat);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Fallback silently; UI indicator still updates
      }
      showToast({ hex: normalizeHex(hex), text, label: label || normalizeHex(hex) });
      return text;
    },
    [copyFormat, showToast],
  );

  const copyPlainText = useCallback(
    async ({ text, label, hex }) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Ignore clipboard errors in headless environments
      }
      showToast({ hex: hex || '#2F45D9', text: label || 'Copied', label: label || 'Copied' });
      return true;
    },
    [showToast],
  );

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      copyFormat,
      setCopyFormat,
      sitePrimary,
      applySiteAccent,
      setSiteAccent,
      reduceMotion,
      toast,
      copyColorValue,
      copyPlainText,
    }),
    [
      theme,
      toggleTheme,
      copyFormat,
      setCopyFormat,
      sitePrimary,
      applySiteAccent,
      setSiteAccent,
      reduceMotion,
      toast,
      copyColorValue,
      copyPlainText,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

AppProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
