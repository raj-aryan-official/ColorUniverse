import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { contrastRatio, deriveRoles, lerpOklchHex } from '../lib/color';
import { HARMONY_MODES, decodePaletteParam, encodePaletteParam, generateHarmonyPalette } from '../lib/colorTools';
import { CvdControl } from '../components/CvdControl';
import { GeneratorColumn } from '../components/generate/GeneratorColumn';
import { useAppStore } from '../store/useAppStore';

const DRAFT_KEY = 'cu3d-gen-draft';

export default function GeneratePage({ embedded = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { copyFormat, copyColorValue, copyPlainText, savePack, toggleCompareColor } = useAppStore();

  const [mode, setMode] = useState('analogous');
  const [cvd, setCvd] = useState('none');
  const [colors, setColors] = useState(() => {
    const fromUrl = decodePaletteParam(searchParams.get('c'));
    if (fromUrl) return fromUrl;
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (Array.isArray(draft) && draft.length >= 2) return draft;
    } catch {
      // Ignore storage failure
    }
    return generateHarmonyPalette('analogous', '#2F45D9');
  });
  const [locks, setLocks] = useState(() => colors.map(() => false));
  const [history, setHistory] = useState(() => [colors]);
  const [histIdx, setHistIdx] = useState(0);

  const commitColors = useCallback(
    (next, nextLocks = locks) => {
      setColors(next);
      setLocks(nextLocks);
      setSearchParams({ c: encodePaletteParam(next) }, { replace: true });
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      setHistory((prev) => {
        const merged = [...prev.slice(0, histIdx + 1), next].slice(-20);
        setHistIdx(merged.length - 1);
        return merged;
      });
    },
    [histIdx, locks, setSearchParams],
  );

  const regenerate = useCallback(() => {
    commitColors(generateHarmonyPalette(mode, null, locks, colors));
  }, [colors, commitColors, locks, mode]);

  const undo = useCallback(() => {
    if (histIdx <= 0) return;
    const prevIdx = histIdx - 1;
    setHistIdx(prevIdx);
    setColors(history[prevIdx]);
    setSearchParams({ c: encodePaletteParam(history[prevIdx]) }, { replace: true });
  }, [histIdx, history, setSearchParams]);

  const redo = useCallback(() => {
    if (histIdx >= history.length - 1) return;
    const nextIdx = histIdx + 1;
    setHistIdx(nextIdx);
    setColors(history[nextIdx]);
    setSearchParams({ c: encodePaletteParam(history[nextIdx]) }, { replace: true });
  }, [histIdx, history, setSearchParams]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && tag !== 'BUTTON') {
        e.preventDefault();
        regenerate();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [redo, regenerate, undo]);

  const moveCol = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= colors.length) return;
    const next = [...colors];
    const nextLocks = [...locks];
    [next[idx], next[target]] = [next[target], next[idx]];
    [nextLocks[idx], nextLocks[target]] = [nextLocks[target], nextLocks[idx]];
    commitColors(next, nextLocks);
  };

  const addBetween = (idx) => {
    if (colors.length >= 8) return;
    const mid = lerpOklchHex(colors[idx], colors[idx + 1] || colors[idx], 0.5);
    const next = [...colors];
    const nextLocks = [...locks];
    next.splice(idx + 1, 0, mid);
    nextLocks.splice(idx + 1, 0, false);
    commitColors(next, nextLocks);
  };

  const removeCol = (idx) => {
    if (colors.length <= 2) return;
    commitColors(
      colors.filter((_, i) => i !== idx),
      locks.filter((_, i) => i !== idx),
    );
  };

  const HeadingTag = embedded ? 'h2' : 'h1';
  return (
    <div className={embedded ? 'space-y-3' : 'mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5'}>
      <header className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Palette generator
          </HeadingTag>
          <p className="text-sm text-ink-muted">
            Press Space for a harmony palette. Lock columns, reorder with Alt+Arrows, or share the URL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            aria-label="Harmony mode"
            className="h-10 rounded-control border border-line bg-surface px-3 text-xs font-semibold text-ink focus-ring"
          >
            {HARMONY_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={regenerate}
            className="btn-motion h-10 rounded-control bg-ink px-4 text-xs font-semibold text-bg focus-ring"
          >
            Generate (Space)
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={histIdx <= 0}
            className="h-10 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={histIdx >= history.length - 1}
            className="h-10 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
          >
            Redo
          </button>
          <Link
            to={`/studio?p=${colors[0].slice(1)}`}
            className="btn-motion inline-flex h-10 items-center rounded-control border border-line bg-surface px-3.5 text-xs font-semibold text-ink focus-ring"
          >
            Open in studio
          </Link>
          <button
            type="button"
            onClick={() => {
              savePack({ name: `Generated ${mode}`, primary: colors[0], roles: deriveRoles(colors[0]) });
              copyPlainText({ text: window.location.href, label: 'Saved to collection', hex: colors[0] });
            }}
            className="h-10 rounded-control border border-line bg-surface px-3.5 text-xs font-semibold text-ink focus-ring"
          >
            Save palette
          </button>
        </div>
      </header>

      <CvdControl value={cvd} onChange={setCvd} hexes={colors} />

      <div
        className="grid grid-cols-1 gap-3 md:grid-cols-5"
        style={{ filter: cvd === 'none' ? undefined : `url(#cvd-filter-${cvd})` }}
      >
        {colors.map((hex, idx) => (
          <GeneratorColumn
            key={`${idx}-${hex}`}
            hex={hex}
            idx={idx}
            total={colors.length}
            locked={Boolean(locks[idx])}
            pairRatio={colors[idx + 1] ? contrastRatio(hex, colors[idx + 1]).toFixed(2) : null}
            copyFormat={copyFormat}
            onToggleLock={(i) => setLocks((prev) => prev.map((v, k) => (k === i ? !v : v)))}
            onMove={moveCol}
            onRemove={removeCol}
            onEditHex={(i, parsed) => commitColors(colors.map((c, k) => (k === i ? parsed : c)))}
            onCopy={(h, i) => copyColorValue({ hex: h, label: `Column ${i + 1}` })}
            onCompare={(h, i) => toggleCompareColor({ hex: h, name: `Gen ${i + 1}` })}
            onAddBetween={addBetween}
          />
        ))}
      </div>

      <section aria-label="History strip" className="space-y-2 border-t border-line pt-4">
        <p className="font-mono text-xs text-ink-muted">History ({history.length}/20)</p>
        <div className="flex flex-wrap gap-2">
          {history.map((snap, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setHistIdx(i);
                setColors(snap);
              }}
              aria-label={`Restore history ${i + 1}`}
              className={`flex h-6 overflow-hidden rounded border p-0.5 focus-ring ${
                i === histIdx ? 'border-ink ring-1 ring-ink' : 'border-line'
              }`}
            >
              {snap.map((c, j) => (
                <span key={`${i}-${j}`} className="h-full w-3" style={{ backgroundColor: c }} />
              ))}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
