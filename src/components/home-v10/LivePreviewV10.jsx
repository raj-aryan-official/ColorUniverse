import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import UI_PACKS from '../../data/packsCatalog';
import { deriveRoles, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const PACK_CHIPS = UI_PACKS.slice(0, 12);

export function LivePreviewV10() {
  const { sitePrimary, siteColor, setSitePrimary, undoSiteColor } = useAppStore();
  const [previewMode, setPreviewMode] = useState('light');
  const [previewWidth, setPreviewWidth] = useState('desktop');
  const [activePackSlug, setActivePackSlug] = useState(null);

  const roles = siteColor.roles;
  const p = useMemo(() => {
    if (previewMode === 'light') return roles;
    return {
      ...roles,
      bg: '#0E0F14',
      surface: '#171922',
      text: '#EDEAE2',
      mutedText: '#A9A69D',
      border: 'rgba(237,234,226,0.16)',
    };
  }, [previewMode, roles]);

  const widthClass =
    previewWidth === 'mobile'
      ? 'max-w-[390px] mx-auto'
      : previewWidth === 'tablet'
        ? 'max-w-[768px] mx-auto'
        : 'max-w-[1100px] mx-auto';

  return (
    <section aria-label="Live page preview" className="mx-auto w-full max-w-[1280px] space-y-5 px-4 lg:px-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-ink">
            See it on a real page
          </h2>
          <p className="text-base text-ink-muted">
            This is the palette applied to a product page. Switch the mode, the width, or the pack.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Preview light or dark" className="inline-flex rounded-chip border border-line bg-surface p-0.5">
            {['light', 'dark'].map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={previewMode === m}
                onClick={() => setPreviewMode(m)}
                className={`min-h-10 rounded-chip px-3 font-mono text-xs capitalize focus-ring ${
                  previewMode === m ? 'bg-ink text-bg' : 'text-ink-muted'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Preview viewport width" className="inline-flex rounded-chip border border-line bg-surface p-0.5">
            {[
              ['desktop', 'Desktop'],
              ['tablet', 'Tablet'],
              ['mobile', 'Mobile'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={previewWidth === id}
                onClick={() => setPreviewWidth(id)}
                className={`min-h-10 rounded-chip px-3 font-mono text-xs focus-ring ${
                  previewWidth === id ? 'bg-ink text-bg' : 'text-ink-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setActivePackSlug(null);
              undoSiteColor();
            }}
            className="min-h-10 rounded-chip border border-line bg-surface px-3 font-mono text-xs text-ink focus-ring"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Browser mock */}
      <div className={`${widthClass} overflow-hidden rounded-[16px] border border-line bg-surface transition-all duration-300`}>
        <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-ink/25" />
            <span className="h-2.5 w-2.5 rounded-full bg-ink/25" />
            <span className="h-2.5 w-2.5 rounded-full bg-ink/25" />
          </div>
          <span className="font-mono text-xs text-ink-muted">yourproduct.com</span>
          <span className="font-mono text-xs text-ink-muted">{sitePrimary}</span>
        </div>

        <div
          className="space-y-6 p-5 transition-colors duration-300 sm:p-6"
          style={{ backgroundColor: p.bg, color: p.text }}
        >
          {/* Mock nav */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: p.border }}>
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full" style={{ backgroundColor: p.primary }} />
              <span className="font-display text-base font-medium">Product</span>
            </div>
            <div className="flex items-center gap-4 text-xs" style={{ color: p.mutedText }}>
              <span>Overview</span>
              <span>Pricing</span>
              <span>Docs</span>
            </div>
          </div>

          {/* Mock hero */}
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-2">
              <span
                className="inline-block rounded-chip px-2.5 py-0.5 font-mono text-xs font-semibold"
                style={{ backgroundColor: p.accent, color: readableOn(p.accent) }}
              >
                Release 2.4
              </span>
              <h3 className="font-display text-2xl font-medium sm:text-3xl">
                Plan the week without the noise.
              </h3>
            </div>
            <div className="flex gap-2">
              <span
                className="inline-flex min-h-10 items-center rounded-control px-4 text-xs font-semibold"
                style={{ backgroundColor: p.primary, color: readableOn(p.primary) }}
              >
                Get started
              </span>
              <span
                className="inline-flex min-h-10 items-center rounded-control border px-4 text-xs font-semibold"
                style={{ borderColor: p.border }}
              >
                Learn more
              </span>
            </div>
          </div>

          {/* 3-card feature row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {['Tasks', 'Cycles', 'Reports'].map((title, idx) => (
              <div
                key={title}
                className="space-y-1.5 rounded-control border p-3.5"
                style={{ backgroundColor: p.surface, borderColor: p.border }}
              >
                <span
                  className="inline-block h-2 w-8 rounded-full"
                  style={{ backgroundColor: idx === 0 ? p.primary : idx === 1 ? p.secondary : p.accent }}
                />
                <p className="font-display text-base font-medium">{title}</p>
                <p className="text-xs" style={{ color: p.mutedText }}>
                  Structured around your team workflow.
                </p>
              </div>
            ))}
          </div>

          {/* Form + Bar chart */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-control border p-4" style={{ backgroundColor: p.surface, borderColor: p.border }}>
              <label className="block space-y-1 text-xs">
                <span style={{ color: p.mutedText }}>Work email</span>
                <input
                  type="email"
                  readOnly
                  value="team@yourproduct.com"
                  className="w-full rounded border px-3 py-2 text-xs"
                  style={{ backgroundColor: p.bg, color: p.text, borderColor: p.border }}
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span style={{ color: p.text }}>Password (8+ characters)</span>
                <input
                  type="password"
                  readOnly
                  value="1234"
                  className="w-full rounded border px-3 py-2 text-xs"
                  style={{ backgroundColor: p.bg, color: p.text, borderColor: p.error }}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <span className="rounded px-2.5 py-1 font-mono text-xs" style={{ backgroundColor: p.success, color: readableOn(p.success) }}>
                  Saved
                </span>
                <span className="rounded px-2.5 py-1 font-mono text-xs" style={{ backgroundColor: p.warning, color: readableOn(p.warning) }}>
                  Check contrast
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-control border p-4" style={{ backgroundColor: p.surface, borderColor: p.border }}>
              <span className="font-mono text-xs" style={{ color: p.mutedText }}>Weekly output</span>
              <div className="flex h-28 items-end gap-2 pt-3">
                {[42, 68, 54, 86, 72, 95].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t"
                    style={{
                      height: `${h}%`,
                      backgroundColor: i % 3 === 0 ? p.primary : i % 3 === 1 ? p.secondary : p.accent,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 4-row table */}
          <div className="overflow-x-auto rounded-control border" style={{ backgroundColor: p.surface, borderColor: p.border }}>
            <table className="w-full text-left text-xs">
              <tbody>
                {[
                  ['Primary tokens', 'Synced', p.success],
                  ['WCAG AA audit', 'Review', p.warning],
                  ['Legacy contrast', 'Failing', p.error],
                  ['Scale export', 'Ready', p.info],
                ].map(([name, status, badgeBg]) => (
                  <tr key={name} className="border-b last:border-b-0" style={{ borderColor: p.border }}>
                    <td className="px-3 py-2.5 font-medium">{name}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span
                        className="inline-block rounded-chip px-2.5 py-0.5 font-mono text-xs font-semibold"
                        style={{ backgroundColor: badgeBg, color: readableOn(badgeBg) }}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Horizontal scroller of 12 pack chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
          {PACK_CHIPS.map((pack) => {
            const r = pack.bg ? pack : deriveRoles(pack.primary);
            const selected = activePackSlug === pack.slug;
            return (
              <button
                key={pack.slug}
                type="button"
                onClick={() => {
                  setActivePackSlug(pack.slug);
                  setSitePrimary(pack.primary, `pack:${pack.slug}`);
                }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-chip border bg-surface px-3 py-2 text-xs font-medium text-ink focus-ring ${
                  selected ? 'border-ink ring-2 ring-ink' : 'border-line'
                }`}
              >
                <span className="flex items-center gap-1" aria-hidden="true">
                  {[r.primary, r.secondary, r.accent].map((hex, i) => (
                    <span key={i} className="h-2.5 w-2.5 rounded-full border border-line" style={{ backgroundColor: hex }} />
                  ))}
                </span>
                <span>{pack.displayName || pack.name}</span>
              </button>
            );
          })}
        </div>

        {activePackSlug && (
          <Link
            to={`/packs/${encodeURIComponent(activePackSlug)}`}
            className="shrink-0 font-mono text-xs font-semibold text-ink underline underline-offset-4 focus-ring rounded"
          >
            Open this pack
          </Link>
        )}
      </div>
    </section>
  );
}
