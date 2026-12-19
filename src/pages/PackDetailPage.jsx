import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import UI_PACKS from '../data/packsCatalog';
import { anchoredScale, contrastRatio, deriveRoles, formatColor, readableOn } from '../lib/color';
import { findSimilarPacks } from '../lib/packMetadata';
import { useAppStore } from '../store/useAppStore';
import { deriveSurfacesFromRoles } from '../lib/paletteDesign';
import { usePackPreview } from '../store/usePaletteState';
import { LivePreview } from '../components/live-preview/LivePreview';

const ROLE_KEYS = ['primary', 'secondary', 'accent', 'neutral', 'success', 'warning', 'danger', 'info'];
const FORMATS = ['hex', 'rgb', 'hsl', 'oklch'];

export default function PackDetailPage() {
  const { slug } = useParams();
  return <PackDetails key={slug} />;
}

function PackDetails() {
  const { slug } = useParams();
  const { copyFormat, setCopyFormat, copyColorValue, copyPlainText } = useAppStore();

  const packIdx = useMemo(() => {
    const i = UI_PACKS.findIndex((p) => p.slug === slug);
    return i >= 0 ? i : 0;
  }, [slug]);

  const pack = UI_PACKS[packIdx];
  const prevPack = UI_PACKS[(packIdx - 1 + UI_PACKS.length) % UI_PACKS.length];
  const nextPack = UI_PACKS[(packIdx + 1) % UI_PACKS.length];

  const basePrimary = pack.primary;
  const [primary, setPrimary] = useState(basePrimary);
  const [history, setHistory] = useState([basePrimary]);
  const [exportTab, setExportTab] = useState('css');

  const roles = useMemo(() => {
    const colors = primary === pack.primary ? pack : deriveRoles(primary);
    return {
      ...colors,
      ...deriveSurfacesFromRoles(colors, false),
      danger: colors.error || colors.danger || '#DC2626',
    };
  }, [pack, primary]);
  usePackPreview(roles);

  const selectPrimary = (hex) => {
    setHistory((h) => [...h.slice(-19), hex]);
    setPrimary(hex);
  };

  const undo = () => {
    if (history.length <= 1) return;
    const nextHist = history.slice(0, -1);
    setHistory(nextHist);
    setPrimary(nextHist[nextHist.length - 1]);
  };

  const reset = () => {
    setPrimary(basePrimary);
    setHistory([basePrimary]);
  };

  const contrastPairs = useMemo(() => [
    { label: 'Body text on page bg', fg: roles.text, bg: roles.bg },
    { label: 'Body text on surface', fg: roles.text, bg: roles.surface },
    { label: 'Muted text on surface', fg: roles.mutedText, bg: roles.surface },
    { label: 'On primary button', fg: readableOn(roles.primary), bg: roles.primary },
    { label: 'On secondary badge', fg: readableOn(roles.secondary), bg: roles.secondary },
    { label: 'On accent pill', fg: readableOn(roles.accent), bg: roles.accent },
  ], [roles]);

  const exportCode = useMemo(() => {
    if (exportTab === 'tailwind') {
      return `module.exports = {\n  theme: {\n    extend: {\n      colors: ${JSON.stringify(
        Object.fromEntries(ROLE_KEYS.map((k) => [k, roles[k]])),
        null,
        8,
      )}\n    }\n  }\n};`;
    }
    if (exportTab === 'json') {
      return JSON.stringify(Object.fromEntries(ROLE_KEYS.map((k) => [k, roles[k]])), null, 2);
    }
    if (exportTab === 'scss') {
      return ROLE_KEYS.map((k) => `$cu-${k}: ${roles[k]};`).join('\n');
    }
    return `:root {\n${ROLE_KEYS.map((k) => `  --cu-${k}: ${roles[k]};`).join('\n')}\n}`;
  }, [exportTab, roles]);

  const downloadExport = () => {
    const ext = exportTab === 'tailwind' ? 'js' : exportTab;
    const blob = new Blob([exportCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.slug}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const related = useMemo(() => findSimilarPacks(UI_PACKS, primary, 6), [primary]);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {/* 1. Header strip */}
      <header className="space-y-4 rounded-[16px] border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono text-xs text-ink-muted">{pack.group} · {pack.useCase || 'UI Pack'}</p>
            <h1 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              {pack.displayName || pack.name}
            </h1>
            <p className="text-sm text-ink-muted">{pack.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Copy format" className="inline-flex rounded-chip border border-line bg-surface-2 p-0.5">
              {FORMATS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  aria-pressed={copyFormat === fmt}
                  onClick={() => setCopyFormat(fmt)}
                  className={`min-h-9 rounded-chip px-2.5 font-mono text-xs font-medium focus-ring ${
                    copyFormat === fmt ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
            <Link
              to={`/packs/${encodeURIComponent(prevPack.slug)}`}
              className="inline-flex min-h-10 items-center rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs text-ink focus-ring"
            >
              Prev
            </Link>
            <Link
              to={`/packs/${encodeURIComponent(nextPack.slug)}`}
              className="inline-flex min-h-10 items-center rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs text-ink focus-ring"
            >
              Next
            </Link>
            <Link
              to={`/studio?pack=${encodeURIComponent(pack.slug)}&p=${encodeURIComponent(primary.slice(1))}`}
              className="inline-flex min-h-10 items-center rounded-chip bg-ink px-4 text-xs font-semibold text-bg focus-ring"
            >
              Open in studio
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {ROLE_KEYS.map((k) => {
            const hex = roles[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => copyColorValue({ hex })}
                className="flex min-h-12 flex-col justify-between rounded-control border border-line p-2 text-left focus-ring"
                style={{ backgroundColor: hex, color: readableOn(hex) }}
              >
                <span className="font-mono text-xs uppercase">{k}</span>
                <span className="font-mono text-xs font-semibold">{formatColor(hex, copyFormat)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 2. Large live preview */}
      <section aria-label="Full page preview" className="space-y-3 rounded-[16px] border border-line bg-surface p-5">
        <LivePreview />
      </section>

      {/* 3. Roles 11-step table */}
      <section aria-label="Roles and 11-step scales" className="space-y-4 rounded-[16px] border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">Roles & 11-step scales</h2>
            <p className="text-xs text-ink-muted">Click any step to set it as the primary color for this pack preview.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={history.length <= 1}
              className="min-h-10 rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs font-medium text-ink disabled:opacity-40 focus-ring"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={reset}
              className="min-h-10 rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs font-medium text-ink focus-ring"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {ROLE_KEYS.map((roleKey) => {
            const scale = anchoredScale(roles[roleKey]);
            return (
              <div key={roleKey} className="grid grid-cols-1 items-center gap-2 lg:grid-cols-12">
                <span className="font-mono text-xs font-semibold uppercase text-ink lg:col-span-2">{roleKey}</span>
                <div className="grid grid-cols-6 gap-1 sm:grid-cols-11 lg:col-span-10">
                  {scale.map((s) => (
                    <button
                      key={`${roleKey}-${s.step}`}
                      type="button"
                      onClick={() => selectPrimary(s.hex)}
                      title={`${roleKey} ${s.step}: ${s.hex}`}
                      className="flex min-h-9 items-center justify-center rounded-[6px] border border-line font-mono text-xs focus-ring"
                      style={{ backgroundColor: s.hex, color: readableOn(s.hex) }}
                    >
                      {s.step}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Accessibility & 5. Export */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-label="Accessibility contrast pairs" className="space-y-3 rounded-[16px] border border-line bg-surface p-5">
          <h2 className="font-display text-2xl font-medium text-ink">Accessibility</h2>
          <div className="space-y-2">
            {contrastPairs.map((pair) => {
              const r = contrastRatio(pair.fg, pair.bg);
              const aa = r >= 4.5;
              const aaa = r >= 7;
              return (
                <div key={pair.label} className="flex items-center justify-between rounded-control border border-line bg-surface-2 px-3 py-2 text-xs">
                  <span className="font-medium text-ink">{pair.label}</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-ink">{r.toFixed(2)}:1</span>
                    <span className="rounded bg-surface px-2 py-0.5 text-ink">{aa ? 'AA' : 'Fail'}</span>
                    <span className="rounded bg-surface px-2 py-0.5 text-ink">{aaa ? 'AAA' : 'No AAA'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-label="Export pack tokens" className="space-y-3 rounded-[16px] border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-medium text-ink">Export</h2>
            <div className="flex gap-1">
              {['css', 'tailwind', 'json', 'scss'].map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={exportTab === t}
                  onClick={() => setExportTab(t)}
                  className={`min-h-9 rounded-control border px-2.5 font-mono text-xs uppercase focus-ring ${
                    exportTab === t ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <pre className="max-h-56 overflow-auto rounded-control border border-line bg-surface-2 p-3 font-mono text-xs text-ink">
            {exportCode}
          </pre>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => copyPlainText({ text: exportCode, hex: primary, label: exportTab.toUpperCase() })}
              className="min-h-10 rounded-control bg-ink px-4 font-mono text-xs font-semibold text-bg focus-ring"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={downloadExport}
              className="min-h-10 rounded-control border border-line bg-surface-2 px-4 font-mono text-xs font-semibold text-ink focus-ring"
            >
              Download
            </button>
          </div>
        </section>
      </div>

      {/* 6. Related packs */}
      <section aria-label="Related packs" className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-ink">Related packs</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((rel) => {
            const rr = rel.bg ? rel : deriveRoles(rel.primary);
            return (
              <Link
                key={rel.slug}
                to={`/packs/${encodeURIComponent(rel.slug)}`}
                className="block space-y-2 rounded-[16px] border border-line bg-surface p-4 hover:border-line-strong focus-ring"
              >
                <div className="flex h-10 overflow-hidden rounded-[8px] border border-line">
                  {[rr.primary, rr.secondary, rr.accent, rr.neutral, rr.bg].map((hex, i) => (
                    <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>
                <p className="font-display text-lg font-medium text-ink">{rel.displayName || rel.name}</p>
                <p className="text-xs text-ink-muted">{rel.description}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
