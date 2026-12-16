import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { PaletteContext } from './usePaletteState';
import { isValidHex, normalizeHex } from '../lib/color';
import {
  ROLE_KEYS,
  createDesignFromPack,
  createDesignFromPrimary,
  deriveChartsFromRoles,
  deriveModeRoles,
  deriveSurfacesFromRoles,
  deserializeDesign,
  fixChartPaletteCvd,
  fixContrastLightness,
  invertLightnessOklch,
  serializeDesign,
} from '../lib/paletteDesign';

const SAVED_DESIGNS_KEY = 'cu-saved-designs-v1';

function readInitialDesign(initialPrimary) {
  if (typeof window !== 'undefined') {
    const s = new URLSearchParams(window.location.search).get('s');
    if (s) {
      const parsed = deserializeDesign(s);
      if (parsed) return parsed;
    }
  }
  return createDesignFromPrimary(initialPrimary || '#2F45D9');
}

export function PaletteProvider({ initialPrimary = '#2F45D9', children }) {
  const [history, setHistory] = useState(() => [readInitialDesign(initialPrimary)]);
  const [cursor, setCursor] = useState(0);
  const [savedDesigns, setSavedDesigns] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_DESIGNS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  });

  const design = history[cursor] || history[0];
  const lastCommitMsRef = useRef(0);

  const commitDesign = useCallback((updater, { coalesce = false } = {}) => {
    setHistory((prev) => {
      const cur = prev[cursor] || prev[0];
      const next = typeof updater === 'function' ? updater(cur) : updater;
      if (!next || next === cur) return prev;
      const now = Date.now();
      if (coalesce && now - lastCommitMsRef.current < 150 && cursor === prev.length - 1) {
        const copy = [...prev];
        copy[copy.length - 1] = next;
        return copy;
      }
      lastCommitMsRef.current = now;
      const sliced = prev.slice(0, cursor + 1);
      const pushed = [...sliced, next].slice(-100);
      setCursor(pushed.length - 1);
      return pushed;
    });
  }, [cursor]);

  const undo = useCallback(() => setCursor((c) => Math.max(0, c - 1)), []);
  const redo = useCallback(() => setCursor((c) => Math.min(history.length - 1, c + 1)), [history.length]);

  useEffect(() => {
    if (typeof window === 'undefined' || window.location.pathname !== '/studio') return undefined;
    const id = setTimeout(() => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('s', serializeDesign(design));
        window.history.replaceState(window.history.state, '', url.toString());
      } catch {
        // ignore URL sync errors
      }
    }, 250);
    return () => clearTimeout(id);
  }, [design]);

  const setRoleColor = useCallback((mode, roleKey, hex, opts = {}) => {
    if (!isValidHex(hex)) return;
    const clean = normalizeHex(hex);
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next[mode].roles[roleKey] = clean;

      if (roleKey === 'primary' && !opts.skipCascade) {
        const derived = deriveModeRoles(clean, mode === 'dark');
        for (const rk of ROLE_KEYS) {
          if (rk !== 'primary' && !next.locks[rk]) {
            next[mode].roles[rk] = derived[rk];
          }
        }
        next[mode].surfaces = deriveSurfacesFromRoles(next[mode].roles, mode === 'dark');
        next[mode].charts = deriveChartsFromRoles(next[mode].roles);
      } else if (roleKey === 'neutral') {
        const derivedSurf = deriveSurfacesFromRoles(next[mode].roles, mode === 'dark');
        for (const sk of Object.keys(derivedSurf)) {
          if (!next.locks[sk]) next[mode].surfaces[sk] = derivedSurf[sk];
        }
      }

      if (next.linkDark && mode === 'light') {
        for (const rk of ROLE_KEYS) {
          if (!next.locks[`dark.${rk}`]) {
            next.dark.roles[rk] = invertLightnessOklch(next.light.roles[rk]);
          }
        }
        next.dark.surfaces = deriveSurfacesFromRoles(next.dark.roles, true);
        next.dark.charts = deriveChartsFromRoles(next.dark.roles);
      }
      return next;
    }, { coalesce: Boolean(opts.coalesce) });
  }, [commitDesign]);

  const setSurfaceColor = useCallback((mode, surfaceKey, hex, opts = {}) => {
    if (!isValidHex(hex)) return;
    const clean = normalizeHex(hex);
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next[mode].surfaces[surfaceKey] = clean;
      if (mode === 'dark') next.locks[`dark.${surfaceKey}`] = true;
      return next;
    }, { coalesce: Boolean(opts.coalesce) });
  }, [commitDesign]);

  const setChartColor = useCallback((mode, idx, hex, opts = {}) => {
    if (!isValidHex(hex)) return;
    const clean = normalizeHex(hex);
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next[mode].charts[idx] = clean;
      return next;
    }, { coalesce: Boolean(opts.coalesce) });
  }, [commitDesign]);

  const fixChartCvd = useCallback((mode) => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next[mode].charts = fixChartPaletteCvd(next[mode].charts);
      return next;
    });
  }, [commitDesign]);

  const setStepOverride = useCallback((roleKey, step, hex) => {
    if (!isValidHex(hex)) return;
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next.overrides[`${roleKey}.${step}`] = normalizeHex(hex);
      return next;
    });
  }, [commitDesign]);

  const resetStepOverride = useCallback((roleKey, step) => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      delete next.overrides[`${roleKey}.${step}`];
      return next;
    });
  }, [commitDesign]);

  const toggleLock = useCallback((key) => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next.locks[key] = !next.locks[key];
      return next;
    });
  }, [commitDesign]);

  const resetRoleToAuto = useCallback((mode, roleKey) => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      const derived = deriveModeRoles(next[mode].roles.primary, mode === 'dark');
      next[mode].roles[roleKey] = derived[roleKey];
      delete next.locks[roleKey];
      return next;
    });
  }, [commitDesign]);

  const randomizeUnlocked = useCallback((mode) => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      const seedHex = `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
      const derived = deriveModeRoles(seedHex, mode === 'dark');
      for (const rk of ROLE_KEYS) {
        if (!next.locks[rk]) next[mode].roles[rk] = derived[rk];
      }
      next[mode].surfaces = deriveSurfacesFromRoles(next[mode].roles, mode === 'dark');
      next[mode].charts = deriveChartsFromRoles(next[mode].roles);
      return next;
    });
  }, [commitDesign]);

  const fixContrastFor = useCallback((mode, targetType, key, bgHex) => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      if (targetType === 'role') {
        next[mode].roles[key] = fixContrastLightness(next[mode].roles[key], bgHex, 4.5);
      } else {
        next[mode].surfaces[key] = fixContrastLightness(next[mode].surfaces[key], bgHex, 4.5);
      }
      return next;
    });
  }, [commitDesign]);

  const setStyle = useCallback((patch) => {
    commitDesign((cur) => ({
      ...cur,
      style: { ...cur.style, ...patch },
    }));
  }, [commitDesign]);

  const toggleLinkDark = useCallback(() => {
    commitDesign((cur) => {
      const next = structuredClone(cur);
      next.linkDark = !next.linkDark;
      if (next.linkDark) {
        for (const rk of ROLE_KEYS) next.dark.roles[rk] = invertLightnessOklch(next.light.roles[rk]);
        next.dark.surfaces = deriveSurfacesFromRoles(next.dark.roles, true);
      }
      return next;
    });
  }, [commitDesign]);

  const applyPack = useCallback((pack, onlyPrimary = false) => {
    if (!pack) return;
    if (onlyPrimary) {
      setRoleColor('light', 'primary', pack.primary);
      return;
    }
    commitDesign(createDesignFromPack(pack));
  }, [commitDesign, setRoleColor]);

  const resetRoles = useCallback(() => {
    commitDesign((cur) => {
      const fresh = createDesignFromPrimary(cur.light.roles.primary);
      return { ...fresh, style: cur.style };
    });
  }, [commitDesign]);

  const resetAll = useCallback(() => {
    commitDesign(createDesignFromPrimary('#2F45D9'));
  }, [commitDesign]);

  const saveNamedDesign = useCallback((name) => {
    const trimmed = String(name || '').trim() || 'Untitled palette';
    setSavedDesigns((prev) => {
      const entry = { id: `d-${Date.now()}`, name: trimmed, design };
      const next = [entry, ...prev].slice(0, 20);
      try {
        localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }, [design]);

  const loadNamedDesign = useCallback((entry) => {
    if (entry?.design) commitDesign(entry.design);
  }, [commitDesign]);

  const renameNamedDesign = useCallback((id, newName) => {
    setSavedDesigns((prev) => {
      const next = prev.map((d) => (d.id === id ? { ...d, name: newName } : d));
      try {
        localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const deleteNamedDesign = useCallback((id) => {
    setSavedDesigns((prev) => {
      const next = prev.filter((d) => d.id !== id);
      try {
        localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      design,
      canUndo: cursor > 0,
      canRedo: cursor < history.length - 1,
      undo,
      redo,
      setRoleColor,
      setSurfaceColor,
      setChartColor,
      fixChartCvd,
      setStepOverride,
      resetStepOverride,
      toggleLock,
      resetRoleToAuto,
      randomizeUnlocked,
      fixContrastFor,
      setStyle,
      toggleLinkDark,
      applyPack,
      resetRoles,
      resetAll,
      commitDesign,
      savedDesigns,
      saveNamedDesign,
      loadNamedDesign,
      renameNamedDesign,
      deleteNamedDesign,
      getShareUrl: () => {
        if (typeof window === 'undefined') return '';
        return `${window.location.origin}/studio?s=${serializeDesign(design)}`;
      },
    }),
    [
      design,
      cursor,
      history.length,
      undo,
      redo,
      setRoleColor,
      setSurfaceColor,
      setChartColor,
      fixChartCvd,
      setStepOverride,
      resetStepOverride,
      toggleLock,
      resetRoleToAuto,
      randomizeUnlocked,
      fixContrastFor,
      setStyle,
      toggleLinkDark,
      applyPack,
      resetRoles,
      resetAll,
      commitDesign,
      savedDesigns,
      saveNamedDesign,
      loadNamedDesign,
      renameNamedDesign,
      deleteNamedDesign,
    ],
  );

  return <PaletteContext.Provider value={value}>{children}</PaletteContext.Provider>;
}

PaletteProvider.propTypes = {
  initialPrimary: PropTypes.string,
  children: PropTypes.node.isRequired,
};
