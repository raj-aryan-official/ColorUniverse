import { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import uiPacks from '../data/uiPacks.json';
import { deriveRoles, hexToOklch, isValidHex, normalizeHex, oklchToHex } from '../lib/color';
import { useAppStore } from '../store/useAppStore';
import { StudioRoleRows } from '../components/studio/StudioRoleRows';
import { StudioPreview } from '../components/studio/StudioPreview';
import { StudioExportPanel } from '../components/studio/StudioExportPanel';

const StudioOrbCanvas = lazy(() => import('../components/studio/StudioOrbCanvas'));

function getInitialRoles(searchParams) {
  const packSlug = searchParams.get('pack');
  const pHex = searchParams.get('p');
  if (packSlug) {
    const found = uiPacks.find((p) => p.slug === packSlug);
    if (found) {
      return {
        primary: found.primary,
        secondary: found.secondary,
        accent: found.accent,
        neutral: found.neutral,
        success: found.success,
        warning: found.warning,
        error: found.error,
        info: found.info,
      };
    }
  }
  if (pHex && isValidHex(pHex)) {
    return deriveRoles(normalizeHex(pHex));
  }
  return deriveRoles('#2F45D9');
}

export default function StudioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { applySiteAccent, setSiteAccent } = useAppStore();

  const [initialRoles] = useState(() => getInitialRoles(searchParams));
  const [history, setHistory] = useState([initialRoles]);
  const [cursor, setCursor] = useState(0);
  const [locks, setLocks] = useState({});
  const [hexDraft, setHexDraft] = useState(initialRoles.primary);

  const roles = history[cursor] ?? initialRoles;
  const oklch = hexToOklch(roles.primary);

  useEffect(() => {
    setHexDraft(roles.primary);
    const code = roles.primary.slice(1);
    if (searchParams.get('p') !== code) {
      const next = new URLSearchParams(searchParams);
      next.set('p', code);
      setSearchParams(next, { replace: true });
    }
    if (applySiteAccent) {
      setSiteAccent(roles.primary, true);
    }
  }, [applySiteAccent, roles.primary, searchParams, setSearchParams, setSiteAccent]);

  const applyPrimary = (nextHex) => {
    const clean = normalizeHex(nextHex);
    if (clean === roles.primary && cursor > 0) return;
    const derived = deriveRoles(clean, locks, roles);
    const nextHistory = [...history.slice(0, cursor + 1), derived].slice(-25);
    setHistory(nextHistory);
    setCursor(nextHistory.length - 1);
  };

  const handleHexChange = (e) => {
    const val = e.target.value;
    setHexDraft(val);
    const clean = val.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      applyPrimary(clean);
    }
  };

  const commitHexDraft = () => {
    if (isValidHex(hexDraft)) applyPrimary(hexDraft);
    else setHexDraft(roles.primary);
  };

  const updateOklchSlider = (patch) => {
    const nextHex = oklchToHex({ ...oklch, ...patch });
    applyPrimary(nextHex);
  };

  const handleToggleLock = (roleKey) => {
    setLocks((prev) => ({ ...prev, [roleKey]: !prev[roleKey] }));
  };

  const handleReset = () => {
    const nextHistory = [...history.slice(0, cursor + 1), initialRoles].slice(-25);
    setHistory(nextHistory);
    setCursor(nextHistory.length - 1);
    setLocks({});
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2 border-b border-line pb-5">
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Palette Studio
        </h1>
        <p className="text-sm text-ink-muted">
          Click any step in any row to rebuild the system around that color. Locked roles stay unchanged.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Sticky Column: 3D Object, Controls, Site Accent Checkbox */}
        <aside className="space-y-5 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-20 lg:col-span-4">
          <Suspense fallback={<div className="h-44 w-full rounded-control border border-line bg-surface-2" />}>
            <StudioOrbCanvas roles={roles} />
          </Suspense>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-ink">Primary HEX (3 or 6 digits)</span>
            <input
              type="text"
              value={hexDraft}
              onChange={handleHexChange}
              onBlur={commitHexDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitHexDraft();
              }}
              aria-label="Primary HEX input"
              spellCheck={false}
              className="h-10 w-full rounded-control border border-line bg-surface-2 px-3 font-mono text-sm font-bold uppercase text-ink focus-ring"
            />
          </label>

          <div className="space-y-3 border-t border-line pt-4 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-ink">Hue</span>
                <span className="font-mono text-ink-muted">{Math.round(oklch.h)}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={Math.round(oklch.h)}
                onChange={(e) => updateOklchSlider({ h: Number(e.target.value) })}
                aria-label="Primary hue"
                className="w-full accent-accent"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-ink">Chroma</span>
                <span className="font-mono text-ink-muted">{oklch.c.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.32}
                step={0.005}
                value={Math.min(0.32, oklch.c)}
                onChange={(e) => updateOklchSlider({ c: Number(e.target.value) })}
                aria-label="Primary chroma"
                className="w-full accent-accent"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-ink">Lightness</span>
                <span className="font-mono text-ink-muted">{Math.round(oklch.l * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.12}
                max={0.94}
                step={0.01}
                value={oklch.l}
                onChange={(e) => updateOklchSlider({ l: Number(e.target.value) })}
                aria-label="Primary lightness"
                className="w-full accent-accent"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <button
              type="button"
              disabled={cursor === 0}
              onClick={() => setCursor((c) => Math.max(0, c - 1))}
              className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
            >
              Undo
            </button>
            <button
              type="button"
              disabled={cursor >= history.length - 1}
              onClick={() => setCursor((c) => Math.min(history.length - 1, c + 1))}
              className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
            >
              Redo
            </button>
            <button
              type="button"
              disabled={roles.primary === initialRoles.primary && Object.keys(locks).length === 0}
              onClick={handleReset}
              className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
            >
              Reset
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 border-t border-line pt-4 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={applySiteAccent}
              onChange={(e) => setSiteAccent(roles.primary, e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            <span>Use this primary for this site&apos;s own accent</span>
          </label>
        </aside>

        {/* Right Main Column: Role Ladders, Mock Screen Preview, Export */}
        <div className="space-y-8 lg:col-span-8">
          <StudioRoleRows
            roles={roles}
            locks={locks}
            onToggleLock={handleToggleLock}
            onSelectPrimary={applyPrimary}
          />
          <StudioPreview roles={roles} />
          <StudioExportPanel roles={roles} />
        </div>
      </div>
    </div>
  );
}
