import { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { anchoredScale, lerpOklchHex, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';
import { StudioTemplateSwitchView } from './StudioTemplates';

const TEMPLATES = [
  ['landing', 'Landing'],
  ['dashboard', 'Dashboard'],
  ['blog', 'Blog'],
  ['shop', 'Shop'],
  ['docs', 'Docs'],
  ['mobile', 'Mobile'],
];

const CHART_HEIGHTS = [38, 62, 48, 84, 70, 92];

const CVD_MATRICES = {
  normal: null,
  protanopia: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
  deuteranopia: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
  tritanopia: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
};

function useOklchTweenRoles(targetRoles, reduceMotion) {
  const [displayRoles, setDisplayRoles] = useState(targetRoles);
  const fromRef = useRef(targetRoles);

  useEffect(() => {
    if (reduceMotion) {
      fromRef.current = targetRoles;
      setDisplayRoles(targetRoles);
      return undefined;
    }

    const startRoles = fromRef.current;
    const startMs = performance.now();
    let rafId = null;

    const step = (now) => {
      const rawT = Math.min(1, (now - startMs) / 250);
      const t = 1 - Math.pow(1 - rawT, 3);
      const interpolated = {
        primary: lerpOklchHex(startRoles.primary, targetRoles.primary, t),
        secondary: lerpOklchHex(startRoles.secondary, targetRoles.secondary, t),
        accent: lerpOklchHex(startRoles.accent, targetRoles.accent, t),
        neutral: lerpOklchHex(startRoles.neutral, targetRoles.neutral, t),
        success: lerpOklchHex(startRoles.success, targetRoles.success, t),
        warning: lerpOklchHex(startRoles.warning, targetRoles.warning, t),
        error: lerpOklchHex(startRoles.error, targetRoles.error, t),
        info: lerpOklchHex(startRoles.info, targetRoles.info, t),
      };
      setDisplayRoles(interpolated);
      fromRef.current = interpolated;
      if (rawT < 1) rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [reduceMotion, targetRoles]);

  return displayRoles;
}

export function StudioPreview({ roles }) {
  const { reduceMotion } = useAppStore();
  const display = useOklchTweenRoles(roles, reduceMotion);
  const [darkPreview, setDarkPreview] = useState(false);
  const [template, setTemplate] = useState('landing');
  const [cvd, setCvd] = useState('normal');
  const [emailInput, setEmailInput] = useState('design@studio.dev');
  const [badInput, setBadInput] = useState('invalid-email');
  const filterId = useId().replace(/:/g, '');

  const neut = anchoredScale(display.neutral);
  const surface = darkPreview ? neut[10].hex : neut[0].hex;
  const surface2 = darkPreview ? neut[9].hex : neut[1].hex;
  const text = darkPreview ? neut[0].hex : neut[10].hex;
  const muted = darkPreview ? neut[3].hex : neut[7].hex;
  const line = darkPreview ? neut[8].hex : neut[2].hex;

  const vars = {
    '--st-primary': display.primary,
    '--st-primary-ink': readableOn(display.primary),
    '--st-secondary': display.secondary,
    '--st-secondary-ink': readableOn(display.secondary),
    '--st-accent': display.accent,
    '--st-accent-ink': readableOn(display.accent),
    '--st-surface': surface,
    '--st-surface-2': surface2,
    '--st-text': text,
    '--st-muted': muted,
    '--st-line': line,
    '--st-success': display.success,
    '--st-warning': display.warning,
    '--st-error': display.error,
    '--st-info': display.info,
  };

  const matrix = CVD_MATRICES[cvd];

  return (
    <section className="space-y-4">
      {matrix && (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <filter id={filterId}>
              <feColorMatrix type="matrix" values={matrix} />
            </filter>
          </defs>
        </svg>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-ink">Live product preview</h2>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-xs text-ink-muted">
            <span>Vision</span>
            <select
              value={cvd}
              onChange={(e) => setCvd(e.target.value)}
              aria-label="Color-blindness preview mode"
              className="bg-transparent font-medium text-ink focus:outline-none"
            >
              <option value="normal">Normal</option>
              <option value="protanopia">Protanopia</option>
              <option value="deuteranopia">Deuteranopia</option>
              <option value="tritanopia">Tritanopia</option>
            </select>
          </label>

          <div className="flex rounded-control border border-line bg-surface p-0.5">
            {[false, true].map((isDark) => (
              <button
                key={String(isDark)}
                type="button"
                onClick={() => setDarkPreview(isDark)}
                aria-pressed={darkPreview === isDark}
                className={`rounded-[6px] px-3 py-1 text-xs font-medium focus-ring ${
                  darkPreview === isDark ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {isDark ? 'Dark preview' : 'Light preview'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preview template">
        {TEMPLATES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTemplate(key)}
            aria-pressed={template === key}
            className={`rounded-chip border px-2.5 py-1 text-xs font-medium focus-ring ${
              template === key ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        data-testid="studio-preview"
        className="overflow-hidden rounded-card border"
        style={{
          ...vars,
          backgroundColor: 'var(--st-surface)',
          borderColor: 'var(--st-line)',
          color: 'var(--st-text)',
          filter: matrix ? `url(#${filterId})` : undefined,
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)' }}
        >
          <div className="flex items-center gap-4">
            <span className="font-display text-base font-bold">Ledger Workspace</span>
            <span className="hidden text-xs sm:inline" style={{ color: 'var(--st-muted)' }}>Overview</span>
            <span className="hidden text-xs sm:inline" style={{ color: 'var(--st-muted)' }}>Reports</span>
          </div>
          <button
            type="button"
            className="rounded-control px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-ink)' }}
          >
            New Entry
          </button>
        </div>

        {template !== 'landing' ? (
          <div className="p-5">
            <StudioTemplateSwitchView template={template} display={display} />
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-12">
          <div className="space-y-5 md:col-span-7">
            <div className="flex flex-wrap gap-1.5">
              <span
                className="rounded-chip px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--st-accent)', color: 'var(--st-accent-ink)' }}
              >
                Quarterly
              </span>
              <span
                className="rounded-chip px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--st-secondary)', color: 'var(--st-secondary-ink)' }}
              >
                Live roles
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-2xl font-bold leading-tight">
                Verify foreground readability and semantic states side by side.
              </h3>
              <p className="text-sm" style={{ color: 'var(--st-muted)' }}>
                Primary controls buttons and active bars while derived neutrals anchor borders and body text.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-control px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-ink)' }}
              >
                Approve batch
              </button>
              <button
                type="button"
                className="rounded-control border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--st-line)', color: 'var(--st-text)' }}
              >
                Export CSV
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium">Notification email</span>
                <input
                  type="text"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="h-9 w-full rounded-control border px-2.5 text-xs focus:outline-2"
                  style={{ backgroundColor: 'var(--st-surface-2)', borderColor: 'var(--st-primary)', color: 'var(--st-text)' }}
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium" style={{ color: 'var(--st-error)' }}>
                  Invalid field example
                </span>
                <input
                  type="text"
                  value={badInput}
                  onChange={(e) => setBadInput(e.target.value)}
                  className="h-9 w-full rounded-control border px-2.5 text-xs"
                  style={{ backgroundColor: 'var(--st-surface-2)', borderColor: 'var(--st-error)', color: 'var(--st-text)' }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 md:col-span-5">
            <div className="space-y-1.5 text-xs font-medium">
              {[
                ['Success: 12 checks passed', display.success],
                ['Warning: Contrast check note', display.warning],
                ['Error: Routing field missing', display.error],
                ['Info: Sync completed', display.info],
              ].map(([msg, bg]) => (
                <div
                  key={msg}
                  className="rounded-chip border px-3 py-1.5"
                  style={{ borderColor: bg, backgroundColor: 'var(--st-surface-2)', color: 'var(--st-text)' }}
                >
                  <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: bg }} />
                  {msg}
                </div>
              ))}
            </div>

            <div
              role="img"
              className="flex h-28 items-end gap-2 rounded-control border p-3"
              style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)' }}
              aria-label="Sample palette bar chart"
            >
              {CHART_HEIGHTS.map((pct, i) => {
                const colors = [display.primary, display.secondary, display.accent, display.info];
                return (
                  <div
                    key={i}
                    className="flex-1 rounded-t-[4px]"
                    style={{ height: `${pct}%`, backgroundColor: colors[i % colors.length] }}
                  />
                );
              })}
            </div>
          </div>
        </div>
        )}
      </div>
    </section>
  );
}

StudioPreview.propTypes = {
  roles: PropTypes.object.isRequired,
};
