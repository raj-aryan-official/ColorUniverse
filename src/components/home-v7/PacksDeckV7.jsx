import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import UI_PACKS from '../../data/packsCatalog';
import { deriveRoles, hexToOklch, oklabDistance, oklchToHex } from '../../lib/color';

const GROUPS = ['All', 'Reds', 'Oranges', 'Yellows', 'Greens', 'Teals', 'Blues', 'Violets', 'Pinks', 'Browns', 'Neutrals'];

function DashboardScreen({ bg, surface, ink, muted, primary, accent, border }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-44 flex-col justify-between rounded-[12px] border p-3"
      style={{ backgroundColor: bg, color: ink, borderColor: border }}
    >
      <div className="flex items-center justify-between gap-2 border-b pb-2" style={{ borderColor: border }}>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: primary }} />
          <span className="h-2 w-14 rounded-full" style={{ backgroundColor: ink }} />
        </div>
        <span className="h-3 w-8 rounded-chip" style={{ backgroundColor: accent }} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-1 space-y-1.5 rounded-[8px] border p-2" style={{ backgroundColor: surface, borderColor: border }}>
          <div className="h-2 w-10 rounded-full" style={{ backgroundColor: muted }} />
          <div className="h-2 w-8 rounded-full opacity-70" style={{ backgroundColor: muted }} />
          <div className="h-2 w-12 rounded-full opacity-50" style={{ backgroundColor: muted }} />
        </div>
        <div className="col-span-2 flex flex-col justify-between rounded-[8px] border p-2" style={{ backgroundColor: surface, borderColor: border }}>
          <div className="flex items-end gap-1.5 pt-1">
            {[42, 74, 56, 92, 68, 84].map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-t-[3px]"
                style={{ height: `${Math.round(h * 0.34)}px`, backgroundColor: i === 3 ? accent : primary }}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="h-2 w-14 rounded-full" style={{ backgroundColor: ink }} />
            <span className="h-4 w-10 rounded-[4px]" style={{ backgroundColor: primary }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function getDarkPalette(primaryHex) {
  const p = hexToOklch(primaryHex);
  const darkPrimary = p.l < 0.62 ? oklchToHex({ l: 0.70, c: Math.min(0.22, p.c), h: p.h }) : primaryHex;
  const darkAccent = oklchToHex({ l: 0.72, c: 0.16, h: (p.h + 150) % 360 });
  return {
    bg: '#0E0F14',
    surface: '#171922',
    ink: '#EDEAE2',
    muted: '#9A978F',
    primary: darkPrimary,
    accent: darkAccent,
    border: 'rgba(237,234,226,0.14)',
  };
}

export function PacksDeckV7() {
  const [group, setGroup] = useState('All');
  const [stackIdx, setStackIdx] = useState(0);

  const visiblePacks = useMemo(() => {
    const tagged = UI_PACKS.map((p) => ({ ...p, nearby: false }));
    if (group === 'All') return tagged.slice(0, 6);
    const matching = tagged.filter((p) => p.group === group);
    if (matching.length >= 6) return matching.slice(0, 6);
    const seed = matching[0]?.primary || '#2F45D9';
    const extras = tagged
      .filter((p) => p.group !== group)
      .sort((a, b) => oklabDistance(seed, a.primary) - oklabDistance(seed, b.primary))
      .slice(0, 6 - matching.length)
      .map((p) => ({ ...p, nearby: true }));
    return [...matching, ...extras];
  }, [group]);

  return (
    <section aria-label="UI packs deck" className="mx-auto w-full max-w-[1440px] space-y-6 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            UI packs
          </h2>
          <p className="text-sm text-ink-muted">
            Hover any card to flip between light and dark dashboard previews.
          </p>
        </div>
        <Link to="/packs" className="font-mono text-xs font-medium text-ink underline underline-offset-4 focus-ring rounded">
          All {UI_PACKS.length} packs
        </Link>
      </div>

      <div role="group" aria-label="Filter packs by hue group" className="flex flex-wrap gap-1.5">
        {GROUPS.map((g) => {
          const active = group === g;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setGroup(g);
                setStackIdx(0);
              }}
              className={`min-h-10 rounded-chip border px-3 font-mono text-xs font-medium transition-colors focus-ring ${
                active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>

      {/* Desktop 3x2 Tile Flip Grid */}
      <div className="hidden gap-4 md:grid md:grid-cols-3">
        {visiblePacks.map((pack) => {
          const r = pack.bg && pack.surface ? pack : deriveRoles(pack.primary);
          const dark = getDarkPalette(r.primary);
          const label = pack.displayName || pack.name || pack.slug;
          const dots = [r.primary, r.secondary, r.accent, r.neutral, r.bg, r.surface, r.success || r.accent, r.warning || r.secondary];

          return (
            <article
              key={pack.slug}
              className="rounded-[16px] border border-line bg-surface p-3.5 transition-shadow hover:shadow-sm"
            >
              <Link to={`/studio?pack=${encodeURIComponent(pack.slug)}`} className="block space-y-3 focus-ring rounded">
                <div className="tile-flip-stage">
                  <div className="tile-flip-inner h-44">
                    <div className="tile-flip-face absolute inset-0">
                      <DashboardScreen
                        bg={r.bg}
                        surface={r.surface}
                        ink={r.text}
                        muted={r.mutedText}
                        primary={r.primary}
                        accent={r.accent}
                        border={r.border || 'rgba(20,19,15,0.12)'}
                      />
                    </div>
                    <div className="tile-flip-face tile-flip-back absolute inset-0">
                      <DashboardScreen
                        bg={dark.bg}
                        surface={dark.surface}
                        ink={dark.ink}
                        muted={dark.muted}
                        primary={dark.primary}
                        accent={dark.accent}
                        border={dark.border}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-medium text-ink">{label}</h3>
                    {pack.nearby && (
                      <span className="rounded-chip border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-muted">
                        Nearby
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {pack.description || `${pack.group} palette for ${pack.useCase || 'UI'} screens.`}
                  </p>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {dots.map((hex, i) => (
                      <span
                        key={`${pack.slug}-d-${i}`}
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full border border-line"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </Link>
            </article>
          );
        })}
      </div>

      {/* Mobile Wallet Stack */}
      <div className="space-y-3 md:hidden">
        <div className="relative space-y-2">
          {visiblePacks.map((pack, idx) => {
            const offset = (idx - stackIdx + visiblePacks.length) % visiblePacks.length;
            if (offset > 2) return null;
            const r = pack.bg && pack.surface ? pack : deriveRoles(pack.primary);
            const label = pack.displayName || pack.name || pack.slug;
            return (
              <div
                key={pack.slug}
                className="rounded-[16px] border border-line bg-surface p-3.5 transition-transform duration-300"
                style={{
                  transform: `translateY(${offset * 4}px) scale(${1 - offset * 0.025})`,
                  opacity: 1 - offset * 0.12,
                }}
              >
                <Link to={`/studio?pack=${encodeURIComponent(pack.slug)}`} className="block space-y-2.5 focus-ring rounded">
                  <DashboardScreen
                    bg={r.bg}
                    surface={r.surface}
                    ink={r.text}
                    muted={r.mutedText}
                    primary={r.primary}
                    accent={r.accent}
                    border={r.border || 'rgba(20,19,15,0.12)'}
                  />
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-medium text-ink">{label}</span>
                    {pack.nearby && (
                      <span className="rounded-chip border border-line px-2 py-0.5 font-mono text-xs text-ink-muted">
                        Nearby
                      </span>
                    )}
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStackIdx((i) => (i - 1 + visiblePacks.length) % visiblePacks.length)}
            className="min-h-11 rounded-chip border border-line bg-surface px-4 font-mono text-xs font-medium text-ink focus-ring"
          >
            Previous
          </button>
          <span className="font-mono text-xs text-ink-muted">
            {stackIdx + 1} / {visiblePacks.length}
          </span>
          <button
            type="button"
            onClick={() => setStackIdx((i) => (i + 1) % visiblePacks.length)}
            className="min-h-11 rounded-chip border border-line bg-surface px-4 font-mono text-xs font-medium text-ink focus-ring"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
