import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { anchoredScale, deriveRoles, readableOn } from '../../lib/color';

export function StudioTile() {
  const [primary, setPrimary] = useState('#2F45D9');

  const roles = useMemo(() => deriveRoles(primary), [primary]);
  const primaryScale = useMemo(() => anchoredScale(roles.primary), [roles.primary]);
  const secondaryScale = useMemo(() => anchoredScale(roles.secondary), [roles.secondary]);

  return (
    <section
      aria-label="Live studio preview"
      className="col-span-12 order-12 grid grid-cols-1 gap-4 rounded-[12px] border border-line bg-surface p-4 lg:grid-cols-12"
    >
      <div className="flex flex-col justify-between gap-4 lg:col-span-4">
        <div className="space-y-2">
          <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">
            09  Studio
          </span>
          <h2 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Studio
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            Click any step. Every role, the preview and the export follow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/studio?primary=${encodeURIComponent(roles.primary.slice(1))}`}
            className="inline-flex min-h-11 items-center rounded-control bg-ink px-4 text-sm font-semibold text-bg focus-ring"
          >
            Open studio
          </Link>
          <span className="font-mono text-xs text-ink-muted">{roles.primary}</span>
        </div>
      </div>

      <div className="space-y-3 lg:col-span-8">
        <div className="space-y-1.5">
          <span className="block font-mono text-xs text-ink-muted">Primary scale</span>
          <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
            {primaryScale.map((item) => {
              const active = item.hex.toUpperCase() === roles.primary.toUpperCase();
              return (
                <button
                  key={`p-${item.step}`}
                  type="button"
                  onClick={() => setPrimary(item.hex)}
                  aria-pressed={active}
                  className="flex min-h-9 items-center justify-center rounded-[6px] border border-line font-mono text-xs transition-transform active:scale-[0.98] focus-ring"
                  style={{
                    backgroundColor: item.hex,
                    color: readableOn(item.hex),
                    outline: active ? '2px solid var(--ink)' : undefined,
                  }}
                >
                  {item.step}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block font-mono text-xs text-ink-muted">Secondary scale</span>
          <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
            {secondaryScale.map((item) => (
              <button
                key={`s-${item.step}`}
                type="button"
                onClick={() => setPrimary(item.hex)}
                className="flex min-h-9 items-center justify-center rounded-[6px] border border-line font-mono text-xs transition-transform active:scale-[0.98] focus-ring"
                style={{
                  backgroundColor: item.hex,
                  color: readableOn(item.hex),
                }}
              >
                {item.step}
              </button>
            ))}
          </div>
        </div>

        <div
          className="grid grid-cols-1 gap-3 rounded-control border p-3.5 transition-colors duration-200 sm:grid-cols-3"
          style={{ backgroundColor: roles.bg, color: roles.text, borderColor: roles.border }}
        >
          <div className="space-y-1 sm:col-span-2">
            <span
              className="inline-block rounded-chip px-2 py-0.5 font-mono text-xs font-semibold"
              style={{ backgroundColor: roles.accent, color: readableOn(roles.accent) }}
            >
              Live role preview
            </span>
            <p className="font-display text-lg font-medium">Recolored from {roles.primary}</p>
            <p className="text-xs opacity-80">
              Surface, muted text, secondary and accent update together in OKLCH.
            </p>
          </div>
          <div
            className="flex flex-col justify-between gap-2 rounded-[8px] border p-2.5"
            style={{ backgroundColor: roles.surface, borderColor: roles.border }}
          >
            <div className="flex items-center justify-between font-mono text-xs">
              <span>Contrast</span>
              <span>AA Ready</span>
            </div>
            <button
              type="button"
              onClick={() => setPrimary('#2F45D9')}
              className="min-h-9 rounded-[6px] px-3 font-mono text-xs font-semibold focus-ring"
              style={{ backgroundColor: roles.primary, color: readableOn(roles.primary) }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
