import { useState } from 'react';
import PropTypes from 'prop-types';
import { anchoredScale, readableOn } from '../../lib/color';

const CHART_HEIGHTS = [38, 62, 48, 84, 70, 92];

export function StudioPreview({ roles }) {
  const [darkPreview, setDarkPreview] = useState(false);
  const [emailInput, setEmailInput] = useState('design@studio.dev');
  const [badInput, setBadInput] = useState('invalid-email');

  const neut = anchoredScale(roles.neutral);
  const surface = darkPreview ? neut[10].hex : neut[0].hex;
  const surface2 = darkPreview ? neut[9].hex : neut[1].hex;
  const text = darkPreview ? neut[0].hex : neut[10].hex;
  const muted = darkPreview ? neut[3].hex : neut[7].hex;
  const line = darkPreview ? neut[8].hex : neut[2].hex;

  const vars = {
    '--st-primary': roles.primary,
    '--st-primary-ink': readableOn(roles.primary),
    '--st-secondary': roles.secondary,
    '--st-secondary-ink': readableOn(roles.secondary),
    '--st-accent': roles.accent,
    '--st-accent-ink': readableOn(roles.accent),
    '--st-surface': surface,
    '--st-surface-2': surface2,
    '--st-text': text,
    '--st-muted': muted,
    '--st-line': line,
    '--st-success': roles.success,
    '--st-warning': roles.warning,
    '--st-error': roles.error,
    '--st-info': roles.info,
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-ink">Live product preview</h2>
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

      <div
        data-testid="studio-preview"
        className="overflow-hidden rounded-card border"
        style={{
          ...vars,
          backgroundColor: 'var(--st-surface)',
          borderColor: 'var(--st-line)',
          color: 'var(--st-text)',
        }}
      >
        {/* Mock Nav */}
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

        <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-12">
          {/* Mock Hero + Tags + Form */}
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
                Primary controls buttons, links, and active bars while derived neutrals anchor borders and body text.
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
                  style={{
                    backgroundColor: 'var(--st-surface-2)',
                    borderColor: 'var(--st-primary)',
                    color: 'var(--st-text)',
                  }}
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
                  style={{
                    backgroundColor: 'var(--st-surface-2)',
                    borderColor: 'var(--st-error)',
                    color: 'var(--st-text)',
                  }}
                />
              </label>
            </div>
          </div>

          {/* Alerts + Bar chart */}
          <div className="space-y-4 md:col-span-5">
            <div className="space-y-1.5 text-xs font-medium">
              {[
                ['Success: 12 checks passed', roles.success],
                ['Warning: Contrast borderline at 4.3:1', roles.warning],
                ['Error: Routing field missing', roles.error],
                ['Info: Sync completed', roles.info],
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
              className="flex h-28 items-end gap-2 rounded-control border p-3"
              style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)' }}
              aria-label="Sample palette bar chart"
            >
              {CHART_HEIGHTS.map((pct, i) => {
                const colors = [roles.primary, roles.secondary, roles.accent, roles.info];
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
      </div>
    </section>
  );
}

StudioPreview.propTypes = {
  roles: PropTypes.object.isRequired,
};
