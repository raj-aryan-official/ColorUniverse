import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { flushSync } from 'react-dom';
import { formatColor, normalizeHex } from '../lib/color';
import { AppContext } from './useAppStore';
import {
  APPLY_SITE_KEY,
  FORMAT_KEY,
  SITE_PRIMARY_KEY,
  THEME_KEY,
  applyAccentDom,
  applyThemeDom,
  readStorage,
  writeStorage,
} from './themePersistence';
import { useSavedCollections } from './useSavedCollections';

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
  const [compareList, setCompareList] = useState([]);
  const [recentCopies, setRecentCopies] = useState([]);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [haptics, setHaptics] = useState(true);
  const [density, setDensityState] = useState('comfortable');

  const setDensity = useCallback((d) => {
    setDensityState(d);
    if (typeof document !== 'undefined') document.documentElement.dataset.density = d;
  }, []);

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
        typeof document !== 'undefined' && typeof document.startViewTransition === 'function' && !reduceMotion;
      if (!canTransition) {
        setThemeState(nextMode);
        return;
      }
      const rect = event?.currentTarget?.getBoundingClientRect?.();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 48;
      const y = rect ? rect.top + rect.height / 2 : 32;
      const maxRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          applyThemeDom(nextMode);
          setThemeState(nextMode);
        });
      });
      transition.ready
        .then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`] },
            { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' },
          );
        })
        .catch(() => {});
    },
    [reduceMotion, theme],
  );

  const showToast = useCallback((payload, durationMs = 1800) => {
    clearTimeout(toastTimerRef.current);
    setToast(payload);
    toastTimerRef.current = setTimeout(() => setToast(null), durationMs);
  }, []);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const collections = useSavedCollections({ showToast, dismissToast });

  const copyColorValue = useCallback(
    async ({ hex, label, formatOverride }) => {
      const clean = normalizeHex(hex);
      const text = formatColor(clean, formatOverride ?? copyFormat);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Fallback silently
      }
      setRecentCopies((prev) => [{ hex: clean, text }, ...prev.filter((c) => c.hex !== clean)].slice(0, 6));
      if (haptics && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(8);
      }
      showToast({ hex: clean, text, label: label || clean });
      return text;
    },
    [copyFormat, haptics, showToast],
  );

  const copyPlainText = useCallback(
    async ({ text, label, hex }) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Ignore clipboard error
      }
      showToast({ hex: hex || '#2F45D9', text: label || 'Copied', label: label || 'Copied' });
      return true;
    },
    [showToast],
  );

  const toggleCompareColor = useCallback((item) => {
    const clean = normalizeHex(item.hex);
    setCompareList((prev) => {
      if (prev.some((c) => c.hex === clean)) return prev.filter((c) => c.hex !== clean);
      if (prev.length >= 4) return prev;
      return [...prev, { hex: clean, name: item.name || clean }];
    });
  }, []);

  const removeCompareColor = useCallback((hex) => {
    const clean = normalizeHex(hex);
    setCompareList((prev) => prev.filter((c) => c.hex !== clean));
  }, []);

  const clearCompare = useCallback(() => setCompareList([]), []);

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
      dismissToast,
      copyColorValue,
      copyPlainText,
      ...collections,
      compareList,
      recentCopies,
      toggleCompareColor,
      removeCompareColor,
      clearCompare,
      cmdOpen,
      setCmdOpen,
      haptics,
      setHaptics,
      density,
      setDensity,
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
      dismissToast,
      copyColorValue,
      copyPlainText,
      collections,
      compareList,
      recentCopies,
      toggleCompareColor,
      removeCompareColor,
      clearCompare,
      cmdOpen,
      haptics,
      density,
      setDensity,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

AppProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
