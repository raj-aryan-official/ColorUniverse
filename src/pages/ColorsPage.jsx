import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import familiesData from '../data/familiesCatalog';
import { anchoredScale, readableOn } from '../lib/color';
import { familyTransitionName, navigateWithViewTransition } from '../lib/viewTransitions';
import { prefetchRoute } from '../lib/routePrefetch';
import { TiltCard } from '../components/MotionPrimitives';
import { useAppStore } from '../store/useAppStore';
import { setAmbientDom } from '../store/themePersistence';

const GROUPS = [
  'All',
  'Reds',
  'Oranges',
  'Yellows',
  'Greens',
  'Teals',
  'Blues',
  'Violets',
  'Pinks',
  'Browns',
  'Neutrals',
];

const STRIP_INDEXES = [0, 2, 5, 7, 9];

export default function ColorsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { reduceMotion, compareList, toggleCompareColor } = useAppStore();
  const query = searchParams.get('q') ?? '';
  const group = searchParams.get('group') ?? 'All';
  const sortBy = searchParams.get('sort') ?? 'hue';

  const updateParam = (key, val, fallback) => {
    const next = new URLSearchParams(searchParams);
    if (!val || val === fallback) next.delete(key);
    else next.set(key, val);
    setSearchParams(next, { replace: true });
  };

  const groupCounts = useMemo(() => {
    const counts = { All: familiesData.uniqueCount };
    for (const fam of familiesData.families) {
      counts[fam.group] = (counts[fam.group] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = familiesData.families.filter((fam) => {
      if (group !== 'All' && fam.group !== group) return false;
      if (!q) return true;
      return (
        fam.name.toLowerCase().includes(q) ||
        fam.hex.toLowerCase().includes(q) ||
        fam.group.toLowerCase().includes(q) ||
        (fam.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'lightness') return b.oklch.l - a.oklch.l;
      return a.oklch.h - b.oklch.h;
    });
  }, [group, query, sortBy]);

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {filtered.length} color {filtered.length === 1 ? 'family' : 'families'}
          </h1>
          <p className="text-sm text-ink-muted">
            {familiesData.uniqueCount} unique hex colors deduplicated from {familiesData.rawCount} source entries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => updateParam('q', e.target.value, '')}
            placeholder="Search name or #HEX..."
            aria-label="Search color families"
            className="h-10 w-60 rounded-control border border-line bg-surface px-3 text-sm text-ink focus-ring"
          />

          <label className="inline-flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-3 text-xs text-ink-muted">
            <span>Sort</span>
            <select
              value={sortBy}
              onChange={(e) => updateParam('sort', e.target.value, 'hue')}
              aria-label="Sort families"
              className="bg-transparent text-sm font-medium text-ink focus:outline-none"
            >
              <option value="hue">Hue</option>
              <option value="lightness">Lightness</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by color group">
        {GROUPS.map((g) => {
          const count = groupCounts[g] ?? 0;
          if (g !== 'All' && count === 0) return null;
          const active = group === g;
          return (
            <button
              key={g}
              type="button"
              onClick={() => updateParam('group', g, 'All')}
              aria-pressed={active}
              className={`btn-motion rounded-chip border px-3 py-1.5 text-xs font-medium focus-ring ${
                active
                  ? 'border-ink bg-ink text-bg'
                  : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {g} <span className="font-mono">({count})</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-card border border-line bg-surface p-10 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            No color families match &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchParams({}, { replace: true })}
            className="btn-motion mt-4 rounded-control border border-line bg-surface px-4 py-2 text-sm font-medium text-ink focus-ring"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((fam) => {
              const scale = anchoredScale(fam.hex);
              const strip = STRIP_INDEXES.map((i) => scale[i].hex);
              const textInk = readableOn(fam.hex);
              return (
                <motion.div
                  key={fam.slug}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <TiltCard className="group relative rounded-card">
                    <div
                      onMouseEnter={() => setAmbientDom(fam.hex)}
                      onMouseLeave={() => setAmbientDom(null)}
                      onFocus={() => setAmbientDom(fam.hex)}
                      onBlur={() => setAmbientDom(null)}
                    >
                    <button
                      type="button"
                      onClick={() => toggleCompareColor({ hex: fam.hex, name: fam.name })}
                      aria-pressed={compareList.some((c) => c.hex === fam.hex)}
                      aria-label={`Compare ${fam.name}`}
                      className={`absolute right-2.5 top-2.5 z-10 rounded-chip border border-line px-2 py-0.5 font-mono text-xs font-semibold transition-opacity focus-ring ${
                        compareList.some((c) => c.hex === fam.hex)
                          ? 'bg-ink text-bg opacity-100'
                          : 'bg-surface/95 text-ink opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
                      }`}
                    >
                      {compareList.some((c) => c.hex === fam.hex) ? 'Comparing' : '+ Compare'}
                    </button>
                    <Link
                      to={`/colors/${fam.slug}`}
                      onMouseEnter={() => prefetchRoute(`/colors/${fam.slug}`)}
                      onFocus={() => prefetchRoute(`/colors/${fam.slug}`)}
                      onClick={(e) => {
                        e.preventDefault();
                        e.currentTarget.style.viewTransitionName = familyTransitionName(fam.slug);
                        navigateWithViewTransition(navigate, `/colors/${fam.slug}`, reduceMotion);
                      }}
                      className="flex flex-col justify-between overflow-hidden rounded-card border border-line transition-shadow hover:shadow-md focus-ring"
                      style={{
                        backgroundColor: fam.hex,
                        color: textInk,
                      }}
                    >
                      <div className="j-card-info space-y-1 p-5 pb-10">
                        <span aria-hidden="true" className="j-gem" style={{ backgroundColor: fam.hex }} />
                        <p className="text-xs font-medium">{fam.group}</p>
                        <h2 className="font-display text-2xl font-bold leading-tight">
                          {fam.name}
                        </h2>
                        <p className="font-mono text-xs font-semibold">{fam.hex}</p>
                      </div>

                      <div className="grid h-8 grid-cols-5 border-t border-black/15">
                        {strip.map((hex, i) => (
                          <span key={`${fam.slug}-${i}`} style={{ backgroundColor: hex }} />
                        ))}
                      </div>
                    </Link>
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
