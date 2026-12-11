import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import familiesData from '../data/familiesCatalog';
import { formatColor, readableOn } from '../lib/color';
import { SPACE_MODES, computeSpacePositions, findNearestNeighbors } from '../lib/spaceLayouts';
import { createSpaceExplorerScene } from '../components/space/SpaceExplorerScene';
import { useAppStore } from '../store/useAppStore';

const GROUPS = ['All', 'Reds', 'Oranges', 'Yellows', 'Greens', 'Teals', 'Blues', 'Violets', 'Pinks', 'Browns', 'Neutrals'];

export default function SpacePage() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const { theme, reduceMotion, copyFormat, copyColorValue } = useAppStore();

  const [mode, setMode] = useState('oklch');
  const [group, setGroup] = useState('All');
  const [minL, setMinL] = useState(0);
  const [maxL, setMaxL] = useState(1);
  const [showNeighbors, setShowNeighbors] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const selectedFamily = familiesData.families[selectedIdx] ?? familiesData.families[0];
  const neighbors = useMemo(
    () => findNearestNeighbors(familiesData.families, selectedIdx, 5),
    [selectedIdx],
  );
  const miniPoints = useMemo(() => computeSpacePositions(familiesData.families, mode), [mode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || webglFailed) return undefined;
    const ctrl = createSpaceExplorerScene({
      container: el,
      families: familiesData.families,
      initialMode: mode,
      initialTheme: theme,
      reduceMotion,
      onSelect: (idx) => setSelectedIdx(idx),
      onWebGlError: () => setWebglFailed(true),
    });
    sceneRef.current = ctrl;
    return () => {
      ctrl.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, webglFailed]);

  useEffect(() => {
    sceneRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    sceneRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    sceneRef.current?.setFilter({ group, minL, maxL, showNeighbors, selectedIdx });
  }, [group, minL, maxL, showNeighbors, selectedIdx]);

  const handleSearchJump = (q) => {
    setSearch(q);
    const clean = q.trim().toLowerCase();
    if (!clean) return;
    const found = familiesData.families.findIndex(
      (f) => f.name.toLowerCase().includes(clean) || f.hex.toLowerCase().includes(clean),
    );
    if (found >= 0) setSelectedIdx(found);
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            3D Space explorer
          </h1>
          <p className="text-sm text-ink-muted">
            Morph all {familiesData.uniqueCount} colors smoothly between OKLCH cylinder, RGB cube, and HSL double cone.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Color space layout">
          {SPACE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              aria-pressed={mode === m.id}
              className={`rounded-chip border px-3 py-1.5 text-xs font-semibold focus-ring ${
                mode === m.id ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-3">
            <input
              type="search"
              value={search}
              onChange={(e) => handleSearchJump(e.target.value)}
              placeholder="Fly to color or #HEX..."
              aria-label="Fly to color"
              className="h-9 w-52 rounded-control border border-line bg-surface px-3 text-xs text-ink focus-ring"
            />
            <label className="flex items-center gap-2 text-xs text-ink-muted">
              <span>L band: {Math.round(minL * 100)}–{Math.round(maxL * 100)}%</span>
              <input
                type="range"
                min={0}
                max={0.9}
                step={0.05}
                value={minL}
                onChange={(e) => setMinL(Math.min(Number(e.target.value), maxL - 0.1))}
                aria-label="Minimum lightness band"
                className="w-20 accent-[var(--cu-accent)]"
              />
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={maxL}
                onChange={(e) => setMaxL(Math.max(Number(e.target.value), minL + 0.1))}
                aria-label="Maximum lightness band"
                className="w-20 accent-[var(--cu-accent)]"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={showNeighbors}
                onChange={(e) => setShowNeighbors(e.target.checked)}
                className="h-4 w-4 accent-[var(--cu-accent)]"
              />
              <span>Show neighbours</span>
            </label>
          </div>

          <div className="relative h-[460px] w-full overflow-hidden rounded-card border border-line bg-surface-2">
            {webglFailed ? (
              <div className="flex h-full items-center justify-center p-6 text-sm text-ink-muted">
                WebGL unavailable. Use the keyboard selector or mini-map to inspect colors.
              </div>
            ) : (
              <div ref={containerRef} className="h-full w-full touch-pan-y cursor-grab active:cursor-grabbing" aria-hidden="true" />
            )}

            {/* Top-view Mini-map */}
            <svg
              viewBox="-12 -12 24 24"
              aria-label="Top view mini-map"
              className="pointer-events-none absolute bottom-3 right-3 h-24 w-24 rounded-control border border-line bg-bg/90 p-1"
            >
              {miniPoints.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.z}
                  r={idx === selectedIdx ? 0.9 : 0.28}
                  fill={familiesData.families[idx].hex}
                  stroke={idx === selectedIdx ? 'var(--ink)' : 'none'}
                  strokeWidth={0.35}
                />
              ))}
            </svg>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter space by color group">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                aria-pressed={group === g}
                className={`rounded-chip border px-2.5 py-1 text-xs font-medium focus-ring ${
                  group === g ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </section>

        <aside className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedIdx((i) => (i - 1 + familiesData.families.length) % familiesData.families.length)}
              className="rounded-control border border-line px-3 py-1.5 text-xs font-semibold text-ink focus-ring"
            >
              Prev color
            </button>
            <span className="font-mono text-xs text-ink-muted">
              {selectedIdx + 1} / {familiesData.families.length}
            </span>
            <button
              type="button"
              onClick={() => setSelectedIdx((i) => (i + 1) % familiesData.families.length)}
              className="rounded-control border border-line px-3 py-1.5 text-xs font-semibold text-ink focus-ring"
            >
              Next color
            </button>
          </div>

          <div
            className="rounded-card border border-line p-5"
            style={{ backgroundColor: selectedFamily.hex, color: readableOn(selectedFamily.hex) }}
          >
            <p className="text-xs font-medium">{selectedFamily.group}</p>
            <h2 className="font-display text-2xl font-bold">{selectedFamily.name}</h2>
            <p className="font-mono text-sm font-semibold">{selectedFamily.hex}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {['hex', 'rgb', 'hsl', 'oklch'].map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => copyColorValue({ hex: selectedFamily.hex, label: `${selectedFamily.name} ${fmt}`, formatOverride: fmt })}
                className="rounded-control border border-line bg-surface-2 px-2.5 py-2 text-left font-mono text-xs text-ink focus-ring"
              >
                <span className="block uppercase text-ink-muted">{fmt}</span>
                <span className="truncate font-semibold">{formatColor(selectedFamily.hex, fmt)}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/studio?p=${selectedFamily.hex.slice(1)}`}
              className="btn-motion rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-ring"
            >
              Open in studio
            </Link>
            <button
              type="button"
              onClick={() => copyColorValue({ hex: selectedFamily.hex, label: selectedFamily.name })}
              className="rounded-control border border-line px-4 py-2 text-xs font-semibold text-ink focus-ring"
            >
              Copy ({copyFormat.toUpperCase()})
            </button>
          </div>

          <div className="space-y-2 border-t border-line pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              5 closest by OKLab
            </h3>
            <ul className="space-y-1.5">
              {neighbors.map((n) => (
                <li key={n.fam.slug}>
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(n.idx)}
                    className="flex w-full items-center justify-between rounded-control border border-line bg-surface-2 px-3 py-1.5 text-left text-xs text-ink hover:underline focus-ring"
                  >
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded border border-line" style={{ backgroundColor: n.fam.hex }} />
                      <span className="font-medium">{n.fam.name}</span>
                    </span>
                    <span className="font-mono text-ink-muted">{n.dist.toFixed(3)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
