import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import uiPacks from '../data/packsCatalog';
import { readableOn } from '../lib/color';
import { FESTIVE_PACKS, getPackOfTheWeek } from '../lib/packMetadata';
import { TiltCard } from '../components/MotionPrimitives';
import { PackCompareBar } from '../components/packs/PackCompareBar';
import { useAppStore } from '../store/useAppStore';

const PAGE_SIZE = 24;
// Keep the last list tall enough for scroll restoration on Back from a pack.
let lastList;

export default function PacksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { savePack } = useAppStore();
  const query = searchParams.get('q') ?? '';
  const group = searchParams.get('group') ?? 'All';
  const useCase = searchParams.get('useCase') ?? 'All';
  const mood = searchParams.get('mood') ?? 'All';
  const onlyAA = searchParams.get('aa') === '1';
  const onlyCvd = searchParams.get('cvd') === '1';
  const sortBy = searchParams.get('sort') ?? 'name';

  const { key } = useLocation();
  const sentinel = useRef(null);
  const [limit, setLimit] = useState(() => lastList?.key === key ? lastList.limit : PAGE_SIZE);
  const [compareSlugs, setCompareSlugs] = useState([]);

  const updateParam = (key, val, fallback) => {
    const next = new URLSearchParams(searchParams);
    if (!val || val === fallback) next.delete(key);
    else next.set(key, val);
    setLimit(PAGE_SIZE);
    setSearchParams(next, { replace: true });
  };

  const groups = useMemo(() => {
    const map = new Map();
    for (const pack of uiPacks) map.set(pack.group, (map.get(pack.group) ?? 0) + 1);
    return ['All', ...[...map.keys()].sort()].map((name) => ({
      name,
      count: name === 'All' ? uiPacks.length : map.get(name),
    }));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = uiPacks.filter((pack) => {
      if (group !== 'All' && pack.group !== group) return false;
      if (useCase !== 'All' && pack.useCase !== useCase) return false;
      if (mood !== 'All' && pack.mood !== mood) return false;
      if (onlyAA && !pack.passesAA) return false;
      if (onlyCvd && !pack.cvdSafe) return false;
      if (!q) return true;
      return (
        pack.name.toLowerCase().includes(q) ||
        pack.description.toLowerCase().includes(q) ||
        pack.primary.toLowerCase().includes(q) ||
        pack.mood.toLowerCase().includes(q) ||
        pack.useCase.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'vibrant') return b.vibrancy - a.vibrancy;
      if (sortBy === 'calm') return a.vibrancy - b.vibrancy;
      if (sortBy === 'contrast') return b.contrastScore - a.contrastScore;
      return a.name.localeCompare(b.name);
    });
  }, [group, mood, onlyAA, onlyCvd, query, sortBy, useCase]);

  useEffect(() => {
    lastList = { key, limit };
    const target = sentinel.current;
    if (!target) return;
    let frame;
    // Check the current distance, even if a fast scroll skips the marker.
    const check = () => {
      frame = undefined;
      if (target.getBoundingClientRect().top <= window.innerHeight + 600) {
        setLimit(Math.min(limit + PAGE_SIZE, filtered.length));
      }
    };
    const schedule = () => {
      if (frame === undefined) frame = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [key, limit, filtered.length]);

  const packOfWeek = useMemo(() => getPackOfTheWeek(uiPacks), []);
  const comparePacks = useMemo(
    () => compareSlugs.map((s) => uiPacks.find((p) => p.slug === s)).filter(Boolean),
    [compareSlugs],
  );

  const toggleCompare = (slug) => {
    setCompareSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 3 ? [...prev, slug] : prev,
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {filtered.length} UI packs
          </h1>
          <p className="text-sm text-ink-muted">
            Contrast-checked packs with color palettes, use cases, and 6 real template previews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => updateParam('q', e.target.value, '')}
            placeholder="Search name, tag, #HEX..."
            aria-label="Search UI packs"
            className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink focus-ring sm:w-56"
          />
          <select
            value={useCase}
            onChange={(e) => updateParam('useCase', e.target.value, 'All')}
            aria-label="Filter by use case"
            className="h-10 rounded-control border border-line bg-surface px-2.5 text-xs font-medium text-ink focus-ring"
          >
            <option value="All">All use cases</option>
            {['Website', 'Web app', 'Dashboard', 'Docs', 'Blog', 'Shop', 'Portfolio', 'Mobile app', 'Presentation'].map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
          <select
            value={mood}
            onChange={(e) => updateParam('mood', e.target.value, 'All')}
            aria-label="Filter by mood"
            className="h-10 rounded-control border border-line bg-surface px-2.5 text-xs font-medium text-ink focus-ring"
          >
            <option value="All">All moods</option>
            {['calm', 'bold', 'playful', 'serious', 'soft', 'energetic'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => updateParam('sort', e.target.value, 'name')}
            aria-label="Sort UI packs"
            className="h-10 rounded-control border border-line bg-surface px-2.5 text-xs font-medium text-ink focus-ring"
          >
            <option value="name">Sort: Name</option>
            <option value="vibrant">Sort: Most vibrant</option>
            <option value="calm">Sort: Most calm</option>
            <option value="contrast">Sort: Highest contrast</option>
          </select>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter packs by primary color group">
          {groups.map((item) => {
            const active = group === item.name;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => updateParam('group', item.name, 'All')}
                aria-pressed={active}
                className={`btn-motion rounded-chip border px-3 py-1.5 text-xs font-medium focus-ring ${
                  active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                {item.name} <span className="font-mono">({item.count})</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 font-medium text-ink">
            <input type="checkbox" checked={onlyAA} onChange={(e) => updateParam('aa', e.target.checked ? '1' : '', '')} />
            <span>Passes AA</span>
          </label>
          <label className="inline-flex items-center gap-1.5 font-medium text-ink">
            <input type="checkbox" checked={onlyCvd} onChange={(e) => updateParam('cvd', e.target.checked ? '1' : '', '')} />
            <span>Color-blind safe</span>
          </label>
        </div>
      </div>

      {/* Pack of the week + Festive rail */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {packOfWeek && (
          <Link
            to={`/packs/${packOfWeek.slug}`}
            className="flex flex-col justify-between rounded-card border border-line p-5 lg:col-span-4 focus-ring"
            style={{ backgroundColor: packOfWeek.primary, color: readableOn(packOfWeek.primary) }}
          >
            <p className="font-mono text-xs uppercase tracking-wider">Pack of the week</p>
            <div className="mt-4">
              <h2 className="font-display text-2xl font-bold">{packOfWeek.name}</h2>
              <p className="mt-1 text-xs">{packOfWeek.description}</p>
            </div>
          </Link>
        )}
        <div className="space-y-2 rounded-card border border-line bg-surface p-4 lg:col-span-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Festive &amp; seasonal packs
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {FESTIVE_PACKS.map((fp) => (
              <Link
                key={fp.slug}
                to={`/studio?p=${fp.primary.slice(1)}`}
                className="flex items-center justify-between rounded-control border border-line bg-surface-2 px-3 py-2 text-xs font-semibold text-ink hover:underline focus-ring"
              >
                <span>{fp.name}</span>
                <span className="h-4 w-4 rounded border border-line" style={{ backgroundColor: fp.primary }} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-card border border-line bg-surface p-10 text-center">
          <p className="font-display text-xl font-semibold text-ink">No packs match.</p>
          <button
            type="button"
            onClick={() => setSearchParams({}, { replace: true })}
            className="btn-motion mt-4 rounded-control border border-line bg-surface px-4 py-2 text-sm font-medium text-ink focus-ring"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="cu-pack-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, limit).map((pack) => (
              <TiltCard key={pack.slug} className="rounded-card">
                <article className="flex h-full flex-col justify-between overflow-hidden rounded-card border border-line bg-surface transition-shadow hover:shadow-md">
                  <div className="flex h-16 items-center justify-center gap-3 border-b border-line"
                    style={{ backgroundColor: `color-mix(in srgb, ${pack.primary} 9%, white)` }}>
                    {['primary', 'secondary', 'accent', 'neutral'].map(role => (
                      <span key={role} title={role + ' ' + pack[role]}
                        className="h-9 w-9 rounded-full" style={{ backgroundColor: pack[role], boxShadow: 'var(--rim)' }} />
                    ))}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link to={`/packs/${pack.slug}`} className="font-display text-xl font-bold text-ink hover:underline focus-ring rounded">
                          {pack.name}
                        </Link>
                        <div className="flex items-center gap-1 font-mono text-xs">
                          {pack.passesAA && <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5">AA</span>}
                          {pack.cvdSafe && <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5">CVD</span>}
                        </div>
                      </div>
                      <p className="text-xs text-ink-muted">{pack.useCase} · {pack.mood} · {pack.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => savePack({ name: pack.name, primary: pack.primary, roles: pack })}
                          className="rounded border border-line px-2.5 py-1 font-medium text-ink hover:bg-surface-2 focus-ring"
                        >
                          Save
                        </button>
                        <label className="inline-flex items-center gap-1 text-ink-muted">
                          <input
                            type="checkbox"
                            checked={compareSlugs.includes(pack.slug)}
                            onChange={() => toggleCompare(pack.slug)}
                          />
                          <span>Compare</span>
                        </label>
                      </div>
                      <Link to={`/studio?pack=${pack.slug}`} className="font-semibold text-ink underline focus-ring rounded">
                        Open
                      </Link>
                    </div>
                  </div>
                </article>
              </TiltCard>
            ))}
          </div>

          <span className="sr-only" role="status">
            Showing {Math.min(limit, filtered.length)} of {filtered.length} packs
          </span>
          {limit < filtered.length && <div ref={sentinel} className="h-px" aria-hidden="true" />}
        </div>
      )}

      <PackCompareBar comparePacks={comparePacks} onClear={() => setCompareSlugs([])} />
    </div>
  );
}
