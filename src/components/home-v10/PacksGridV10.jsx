import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import UI_PACKS from '../../data/packsCatalog';
import { deriveRoles, hexToOklch, oklabDistance, oklchToHex, readableOn } from '../../lib/color';

const GROUPS = ['All', 'Reds', 'Oranges', 'Yellows', 'Greens', 'Teals', 'Blues', 'Violets', 'Pinks', 'Browns', 'Neutrals'];

function PackMiniPage({ pack, dark }) {
  const r = pack.bg && pack.surface ? pack : deriveRoles(pack.primary);
  const pOk = hexToOklch(r.primary);
  const pHex = dark && pOk.l < 0.62 ? oklchToHex({ l: 0.70, c: Math.min(0.22, pOk.c), h: pOk.h }) : r.primary;
  const bg = dark ? '#0E0F14' : r.bg;
  const surface = dark ? '#171922' : r.surface;
  const ink = dark ? '#EDEAE2' : r.text;
  const border = dark ? 'rgba(237,234,226,0.14)' : r.border || 'rgba(20,19,15,0.12)';

  return (
    <div
      aria-hidden="true"
      className="flex h-40 flex-col justify-between rounded-[12px] border p-3"
      style={{ backgroundColor: bg, color: ink, borderColor: border }}
    >
      <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: border }}>
        <span className="h-2.5 w-14 rounded-full" style={{ backgroundColor: pHex }} />
        <span className="h-3 w-7 rounded-chip" style={{ backgroundColor: r.accent }} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1.5 rounded-[8px] border p-2" style={{ backgroundColor: surface, borderColor: border }}>
          <span className="block h-2 w-8 rounded-full" style={{ backgroundColor: ink }} />
          <span className="block h-1.5 w-10 rounded-full opacity-60" style={{ backgroundColor: ink }} />
        </div>
        <div className="col-span-2 flex items-end gap-1 rounded-[8px] border p-2" style={{ backgroundColor: surface, borderColor: border }}>
          {[36, 70, 52, 88, 64].map((h, i) => (
            <span key={i} className="flex-1 rounded-t-[2px]" style={{ height: `${Math.round(h * 0.42)}px`, backgroundColor: i === 3 ? r.accent : pHex }} />
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="h-2 w-16 rounded-full" style={{ backgroundColor: ink }} />
        <span className="h-4 w-10 rounded-[4px]" style={{ backgroundColor: pHex, color: readableOn(pHex) }} />
      </div>
    </div>
  );
}

export function PacksGridV10() {
  const [group, setGroup] = useState('All');
  const [sortBy, setSortBy] = useState('name');
  const [darkCards, setDarkCards] = useState({});
  const [slideIdx, setSlideIdx] = useState(0);

  const visiblePacks = useMemo(() => {
    const base = UI_PACKS.map((p) => {
      const ok = hexToOklch(p.primary);
      return { ...p, hue: ok.h || 0, l: ok.l, nearby: false };
    });

    const filtered = group === 'All' ? base : base.filter((p) => p.group === group);
    filtered.sort((a, b) => {
      if (sortBy === 'hue') return a.hue - b.hue;
      if (sortBy === 'lightness') return b.l - a.l;
      return (a.displayName || a.name).localeCompare(b.displayName || b.name);
    });

    if (filtered.length >= 6) return filtered.slice(0, 6);
    const seed = filtered[0]?.primary || '#2F45D9';
    const extras = base
      .filter((p) => p.group !== group)
      .sort((a, b) => oklabDistance(seed, a.primary) - oklabDistance(seed, b.primary))
      .slice(0, 6 - filtered.length)
      .map((p) => ({ ...p, nearby: true }));
    return [...filtered, ...extras];
  }, [group, sortBy]);

  return (
    <section aria-label="UI packs" className="mx-auto w-full max-w-[1280px] space-y-5 px-4 lg:px-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-ink">
            UI packs
          </h2>
          <p className="text-base text-ink-muted">
            Eight roles and eleven steps each. Click one for the full page, scales and export.
          </p>
        </div>
        <Link
          to="/packs"
          className="inline-flex min-h-10 w-fit items-center gap-2 rounded-chip border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--p)] hover:bg-surface-2 focus-ring"
        >
          <span>All {UI_PACKS.length} packs</span>
          <span aria-hidden="true" className="font-mono text-[var(--p-text)]">→</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter packs by group" className="flex flex-wrap gap-1.5">
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => {
                setGroup(g);
                setSlideIdx(0);
              }}
              className={`min-h-10 rounded-chip border px-3 font-mono text-xs focus-ring ${
                group === g ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <select
          aria-label="Sort packs"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="min-h-10 rounded-control border border-line bg-surface px-3 font-mono text-xs text-ink focus-ring"
        >
          <option value="name">Sort: Name</option>
          <option value="hue">Sort: Hue</option>
          <option value="lightness">Sort: Lightness</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visiblePacks.map((pack, idx) => {
          const r = pack.bg ? pack : deriveRoles(pack.primary);
          const isDark = Boolean(darkCards[pack.slug]);
          const dots = [r.primary, r.secondary, r.accent, r.neutral, r.bg, r.surface, r.success || r.accent, r.warning || r.secondary];
          const mobileHidden = idx !== slideIdx ? 'hidden sm:block' : 'block';

          return (
            <Link
              key={pack.slug}
              to={`/packs/${encodeURIComponent(pack.slug)}`}
              className={`${mobileHidden} group space-y-3 rounded-[16px] border border-line bg-surface p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--p)] focus-ring`}
            >
              <div className="relative">
                <PackMiniPage pack={pack} dark={isDark} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDarkCards((prev) => ({ ...prev, [pack.slug]: !prev[pack.slug] }));
                  }}
                  className="absolute right-2 top-2 rounded-chip border border-line bg-surface px-2 py-0.5 font-mono text-xs text-ink focus-ring"
                >
                  {isDark ? 'Light' : 'Dark'}
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-[22px] font-medium text-ink">
                    {pack.displayName || pack.name}
                  </h3>
                  {pack.nearby && (
                    <span className="rounded-chip border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-muted">
                      Nearby
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-ink-muted">{pack.description}</p>
                <div className="flex items-center gap-1.5 pt-0.5">
                  {dots.map((hex, i) => (
                    <span
                      key={`${pack.slug}-dot-${i}`}
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-line"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Mobile swipe controls */}
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => setSlideIdx((i) => (i - 1 + visiblePacks.length) % visiblePacks.length)}
          className="min-h-11 rounded-chip border border-line bg-surface px-4 font-mono text-xs text-ink focus-ring"
        >
          Prev
        </button>
        <div className="flex gap-1.5">
          {visiblePacks.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Pack ${i + 1}`}
              onClick={() => setSlideIdx(i)}
              className={`h-2.5 w-2.5 rounded-full ${i === slideIdx ? 'bg-ink' : 'bg-line-strong'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSlideIdx((i) => (i + 1) % visiblePacks.length)}
          className="min-h-11 rounded-chip border border-line bg-surface px-4 font-mono text-xs text-ink focus-ring"
        >
          Next
        </button>
      </div>
    </section>
  );
}
