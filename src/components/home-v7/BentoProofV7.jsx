import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { anchoredScale, contrastRatio, deriveRoles, formatColor, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

export function BentoProofV7({ primaryHex, onSelectPrimary }) {
  const { theme, toggleTheme, copyFormat, setCopyFormat } = useAppStore();
  const [exportTab, setExportTab] = useState('css');

  const roles = useMemo(() => deriveRoles(primaryHex), [primaryHex]);
  const scale = useMemo(() => anchoredScale(primaryHex), [primaryHex]);
  const ratio = useMemo(() => contrastRatio(readableOn(primaryHex), primaryHex), [primaryHex]);

  const exportSnippet = useMemo(() => {
    if (exportTab === 'tailwind') {
      return `colors: { primary: '${roles.primary}', accent: '${roles.accent}' }`;
    }
    if (exportTab === 'json') {
      return JSON.stringify({ primary: roles.primary, secondary: roles.secondary, accent: roles.accent }, null, 2);
    }
    return `:root {\n  --primary: ${roles.primary};\n  --accent: ${roles.accent};\n}`;
  }, [exportTab, roles]);

  return (
    <section aria-label="How it works bento" className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
      <div className="hairline-grid-bg grid grid-cols-1 gap-3 rounded-[16px] border border-line p-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-3">
        {/* (a) 2x2: Click a step, the page recolours */}
        <article className="flex flex-col justify-between gap-4 rounded-[12px] border border-line bg-surface p-5 sm:col-span-2 lg:col-span-2 lg:row-span-2">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-medium text-ink">
              Click a step, the page recolours
            </h2>
            <p className="text-sm text-ink-muted">
              Every scale step derives secondary, accent, surface, and readable ink in OKLCH.
            </p>
          </div>

          <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
            {scale.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => onSelectPrimary(s.hex)}
                className="flex min-h-10 items-center justify-center rounded-[6px] border border-line font-mono text-xs focus-ring"
                style={{ backgroundColor: s.hex, color: readableOn(s.hex) }}
              >
                {s.step}
              </button>
            ))}
          </div>

          <div
            className="flex items-center justify-between gap-3 rounded-control border p-3.5"
            style={{ backgroundColor: roles.bg, color: roles.text, borderColor: roles.border }}
          >
            <div className="space-y-0.5">
              <p className="font-display text-base font-medium">Preview surface</p>
              <p className="font-mono text-xs opacity-80">{roles.primary}</p>
            </div>
            <span
              className="rounded-chip px-3 py-1.5 font-mono text-xs font-semibold"
              style={{ backgroundColor: roles.primary, color: readableOn(roles.primary) }}
            >
              Primary
            </span>
          </div>
        </article>

        {/* (b) 2x1: 11 steps per scale */}
        <article className="flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-5 sm:col-span-2 lg:col-span-2 lg:row-span-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-xl font-medium text-ink">11 steps per scale</h3>
            <span className="font-mono text-xs text-ink-muted">50 to 950</span>
          </div>
          <div className="grid grid-cols-11 gap-1">
            {scale.map((s) => (
              <div
                key={`bar-${s.step}`}
                className="h-8 rounded-[4px] border border-line"
                style={{ backgroundColor: s.hex }}
                title={`${s.step} ${s.hex}`}
              />
            ))}
          </div>
        </article>

        {/* (c) 1x1: 4 copy formats */}
        <article className="flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-5 lg:col-span-1 lg:row-span-1">
          <h3 className="font-display text-xl font-medium text-ink">4 copy formats</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {['hex', 'rgb', 'hsl', 'oklch'].map((fmt) => (
              <button
                key={fmt}
                type="button"
                aria-pressed={copyFormat === fmt}
                onClick={() => setCopyFormat(fmt)}
                className={`min-h-9 rounded-control border font-mono text-xs font-medium focus-ring ${
                  copyFormat === fmt ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                }`}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
          <p className="truncate font-mono text-xs text-ink-muted">
            {formatColor(primaryHex, copyFormat)}
          </p>
        </article>

        {/* (d) 1x2: Export */}
        <article className="flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-5 lg:col-span-1 lg:row-span-2">
          <div className="space-y-2">
            <h3 className="font-display text-xl font-medium text-ink">Export</h3>
            <div className="flex gap-1">
              {['css', 'tailwind', 'json'].map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={exportTab === t}
                  onClick={() => setExportTab(t)}
                  className={`min-h-9 flex-1 rounded-control border font-mono text-xs font-medium focus-ring ${
                    exportTab === t ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <pre className="overflow-x-auto rounded-control border border-line bg-surface-2 p-3 font-mono text-xs leading-relaxed text-ink">
            {exportSnippet}
          </pre>
        </article>

        {/* (f) 2x1: Light and dark */}
        <article className="flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-5 sm:col-span-2 lg:col-span-2 lg:row-span-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-medium text-ink">Light and dark</h3>
              <p className="text-xs text-ink-muted">Designed separately, never simply inverted.</p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-11 rounded-chip border border-line bg-surface-2 px-4 font-mono text-xs font-semibold text-ink focus-ring"
            >
              {theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
            </button>
          </div>
        </article>

        {/* (e) 1x1: WCAG contrast */}
        <article className="flex flex-col justify-between gap-2 rounded-[12px] border border-line bg-surface p-5 lg:col-span-1 lg:row-span-1">
          <h3 className="font-display text-xl font-medium text-ink">WCAG contrast</h3>
          <div className="flex items-baseline justify-between rounded-control border border-line bg-surface-2 px-3 py-2">
            <span className="font-mono text-lg font-bold text-ink">{ratio.toFixed(2)}:1</span>
            <span className="font-mono text-xs font-semibold text-ink">
              {ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Check'}
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}

BentoProofV7.propTypes = {
  primaryHex: PropTypes.string.isRequired,
  onSelectPrimary: PropTypes.func.isRequired,
};
