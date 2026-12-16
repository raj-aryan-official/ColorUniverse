import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { drawAutoFamily } from '../lib/shuffleBag';
import { useAppStore } from '../store/useAppStore';

export const AUTO_MS = 30000;
const PAUSE_MS = 60000;
const AUTO_PREF_KEY = 'cu-auto-color';

function getAutoIntervalMs() {
  if (typeof window === 'undefined') return AUTO_MS;
  const raw = new URLSearchParams(window.location.search).get('autoMs');
  const parsed = raw ? Number(raw) : NaN;
  if (Number.isFinite(parsed) && parsed >= 300) return parsed;
  return AUTO_MS;
}

export function useAutoColor({ heroRef, bandRef, isDraggingRef }) {
  const { pathname } = useLocation();
  const { sitePrimary, setSitePrimary, reduceMotion } = useAppStore();

  const [autoEnabled, setAutoEnabledState] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTO_PREF_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch {
      // ignore storage failure
    }
    return !reduceMotion;
  });

  const [pausedUntil, setPausedUntil] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [tabHidden, setTabHidden] = useState(() => (typeof document !== 'undefined' ? document.hidden : false));
  const [sectionVisible, setSectionVisible] = useState(true);
  const [inputFocused, setInputFocused] = useState(false);

  const primaryRef = useRef(sitePrimary);
  primaryRef.current = sitePrimary;

  const autoMs = getAutoIntervalMs();
  const isHome = pathname === '/';
  const isPaused = Date.now() < pausedUntil;

  const setAutoEnabled = useCallback((next) => {
    const val = typeof next === 'function' ? next(autoEnabled) : Boolean(next);
    setAutoEnabledState(val);
    setPausedUntil(0);
    setCycleKey((k) => k + 1);
    try {
      localStorage.setItem(AUTO_PREF_KEY, val ? '1' : '0');
    } catch {
      // ignore storage failure
    }
  }, [autoEnabled]);

  const notifyInteraction = useCallback(() => {
    setPausedUntil(Date.now() + PAUSE_MS);
    setCycleKey((k) => k + 1);
  }, []);

  // Track visibilitychange
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Track text input focus globally on Home
  useEffect(() => {
    const isTextTarget = (el) =>
      el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    const onFocusIn = (e) => {
      if (isTextTarget(e.target)) setInputFocused(true);
    };
    const onFocusOut = () => {
      setTimeout(() => {
        setInputFocused(Boolean(isTextTarget(document.activeElement)));
      }, 0);
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // Track whether Hero OR ClosingBand is visible
  useEffect(() => {
    if (!isHome || typeof IntersectionObserver === 'undefined') return undefined;
    let heroVis = true;
    let bandVis = false;
    const update = () => setSectionVisible(heroVis || bandVis);

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (heroRef?.current && entry.target === heroRef.current) heroVis = entry.isIntersecting;
          if (bandRef?.current && entry.target === bandRef.current) bandVis = entry.isIntersecting;
        }
        update();
      },
      { threshold: 0.02 },
    );
    if (heroRef?.current) io.observe(heroRef.current);
    if (bandRef?.current) io.observe(bandRef.current);
    return () => io.disconnect();
  }, [isHome, heroRef, bandRef]);

  // Resume timer automatically when pause expires
  useEffect(() => {
    if (!pausedUntil) return undefined;
    const remaining = pausedUntil - Date.now();
    if (remaining <= 0) {
      setPausedUntil(0);
      return undefined;
    }
    const id = setTimeout(() => {
      setPausedUntil(0);
      setCycleKey((k) => k + 1);
    }, remaining);
    return () => clearTimeout(id);
  }, [pausedUntil]);

  // Single setTimeout chain for Auto color rotation
  useEffect(() => {
    if (!autoEnabled || !isHome || tabHidden || !sectionVisible || inputFocused || isPaused) {
      return undefined;
    }
    const id = setTimeout(() => {
      if (isDraggingRef?.current) {
        setCycleKey((k) => k + 1);
        return;
      }
      const next = drawAutoFamily(primaryRef.current);
      if (next) {
        setSitePrimary(next.hex, 'auto');
        setCycleKey((k) => k + 1);
      }
    }, autoMs);
    return () => clearTimeout(id);
  }, [autoEnabled, isHome, tabHidden, sectionVisible, inputFocused, isPaused, autoMs, cycleKey, isDraggingRef, setSitePrimary]);

  return {
    autoEnabled,
    setAutoEnabled,
    isPaused,
    isRunning: autoEnabled && isHome && !tabHidden && sectionVisible && !inputFocused && !isPaused,
    notifyInteraction,
    autoMs,
    cycleKey,
  };
}
