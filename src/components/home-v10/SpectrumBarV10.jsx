import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import familiesCatalog from '../../data/familiesCatalog';
import { anchoredScale, hexToOklch, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const GROUPS = ['Reds', 'Oranges', 'Yellows', 'Greens', 'Teals', 'Blues', 'Violets', 'Pinks', 'Browns', 'Neutrals'];

export function SpectrumBarV10() {
  const navigate = useNavigate();
  const { setSitePrimary } = useAppStore();
  const [activeGroup, setActiveGroup] = useState('All');
  const [expandedSlug, setExpandedSlug] = useState(null);
  const stripRef = useRef(null);

  const sortedFamilies = useMemo(() => {
    return [...familiesCatalog.families].sort((a, b) => {
      if (a.group === 'Neutrals' && b.group !== 'Neutrals') return 1;
      if (b.group === 'Neutrals' && a.group !== 'Neutrals') return -1;
      const ha = hexToOklch(a.hex).h || 0;
      const hb = hexToOklch(b.hex).h || 0;
      return ha - hb;
    });
  }, []);

  const counts = useMemo(() => {
    const map = {};
    for (const g of GROUPS) map[g] = 0;
    for (const f of sortedFamilies) map[f.group] = (map[f.group] || 0) + 1;
    return map;
  }, [sortedFamilies]);

  const mostSaturated = useMemo(() => {
    return sortedFamilies.reduce((best, cur) =>
      hexToOklch(cur.hex).c > hexToOklch(best.hex).c ? cur : best,
    sortedFamilies[0]);
  }, [sortedFamilies]);

  const visible = useMemo(() => {
    if (activeGroup === 'All') return sortedFamilies.slice(0, 72);
    return sortedFamilies.filter((f) => f.group === activeGroup);
  }, [activeGroup, sortedFamilies]);

  return (
    <section aria-label="Spectrum colors" className="mx-auto w-full max-w-[1280px] space-y-4 px-4 lg:px-6">
      <div className="space-y-1">
        <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-ink">
          Every color, in order
        </h2>
        <p className="text-base text-ink-muted">
          {familiesCatalog.families.length} families sorted by hue. Hover or tap a stripe.
        </p>
      </div>

      <div role="group" aria-label="Spectrum groups" className="flex flex-wrap gap-1.5">
        {['All', ...GROUPS].map((g) => {
          const active = activeGroup === g;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setActiveGroup(g);
                stripRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
              }}
              className={`min-h-10 rounded-chip border px-3 font-mono text-xs focus-ring ${
                active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {g} {g !== 'All' ? `(${counts[g]})` : ''}
            </button>
          );
        })}
      </div>

      <div
        ref={stripRef}
        className="flex h-[260px] w-full overflow-x-auto rounded-[16px] border border-line sm:h-[320px]"
        role="list"
        aria-label="Color spectrum stripes"
      >
        {visible.map((fam) => {
          const expanded = expandedSlug === fam.slug;
          const fg = readableOn(fam.hex);
          const scale = expanded ? anchoredScale(fam.hex) : null;
          return (
            <div
              key={fam.slug}
              role="listitem"
              onMouseEnter={() => setExpandedSlug(fam.slug)}
              onMouseLeave={() => setExpandedSlug((prev) => (prev === fam.slug ? null : prev))}
              className="relative flex min-w-[8px] flex-1 flex-col justify-between overflow-hidden transition-[flex-grow,min-width] duration-300"
              style={{
                backgroundColor: fam.hex,
                color: fg,
                flexGrow: expanded ? 18 : 1,
                minWidth: expanded ? '220px' : '8px',
              }}
            >
              <a
                href={`/colors/${fam.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  if (!expanded && window.innerWidth < 768) {
                    setExpandedSlug(fam.slug);
                  } else {
                    navigate(`/colors/${fam.slug}`);
                  }
                }}
                onFocus={() => setExpandedSlug(fam.slug)}
                onKeyDown={(e) => {
                  if (e.key.toLowerCase() === 'u') {
                    e.preventDefault();
                    setSitePrimary(fam.hex, `family:${fam.slug}`);
                  }
                }}
                aria-label={`${fam.name} ${fam.hex}`}
                className="flex h-full w-full flex-col justify-between p-3 focus-ring"
              >
                {expanded ? (
                  <>
                    <div className="space-y-1">
                      <p className="font-display text-[22px] font-medium leading-tight">{fam.name}</p>
                      <p className="font-mono text-xs">{fam.hex}</p>
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-1">
                        {[scale[1], scale[3], scale[5], scale[7], scale[9]].map((s) => (
                          <span key={s.step} className="h-3 rounded-[3px]" style={{ backgroundColor: s.hex }} />
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <span className="rounded-chip border border-current px-2.5 py-1 font-mono text-xs font-semibold">
                          Open
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSitePrimary(fam.hex, `family:${fam.slug}`);
                          }}
                          className="rounded-chip bg-black/20 px-2.5 py-1 font-mono text-xs font-semibold focus-ring"
                        >
                          Use as primary
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}
              </a>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
        <span>{familiesCatalog.families.length} families, {counts.Neutrals} in Neutrals, most saturated:</span>
        <Link
          to={`/colors/${mostSaturated.slug}`}
          className="inline-flex min-h-9 items-center gap-2 rounded-chip border border-line bg-surface px-3.5 font-sans text-xs font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--p)] hover:bg-surface-2 focus-ring"
        >
          <span className="h-2.5 w-2.5 rounded-full border border-line" style={{ backgroundColor: mostSaturated.hex }} aria-hidden="true" />
          <span>{mostSaturated.name}</span>
        </Link>
      </div>
    </section>
  );
}
