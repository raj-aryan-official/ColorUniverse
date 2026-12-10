import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import uiPacks from '../data/packsCatalog';
import { readableOn } from '../lib/color';
import { TiltCard } from '../components/MotionPrimitives';
import { useAppStore } from '../store/useAppStore';

export default function PacksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { reduceMotion } = useAppStore();
  const query = searchParams.get('q') ?? '';
  const group = searchParams.get('group') ?? 'All';

  const updateParam = (key, val, fallback) => {
    const next = new URLSearchParams(searchParams);
    if (!val || val === fallback) next.delete(key);
    else next.set(key, val);
    setSearchParams(next, { replace: true });
  };

  const groups = useMemo(() => {
    const map = new Map();
    for (const pack of uiPacks) {
      map.set(pack.group, (map.get(pack.group) ?? 0) + 1);
    }
    return ['All', ...[...map.keys()].sort()].map((name) => ({
      name,
      count: name === 'All' ? uiPacks.length : map.get(name),
    }));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return uiPacks.filter((pack) => {
      if (group !== 'All' && pack.group !== group) return false;
      if (!q) return true;
      return (
        pack.name.toLowerCase().includes(q) ||
        pack.description.toLowerCase().includes(q) ||
        pack.primary.toLowerCase().includes(q)
      );
    });
  }, [group, query]);

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {filtered.length} UI packs
          </h1>
          <p className="text-sm text-ink-muted">
            Select any pack to open it in Studio with OKLCH-derived neutral greys and live preview.
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => updateParam('q', e.target.value, '')}
          placeholder="Search pack name or #HEX..."
          aria-label="Search UI packs"
          className="h-10 w-64 rounded-control border border-line bg-surface px-3 text-sm text-ink focus-ring"
        />
      </header>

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
                active
                  ? 'border-ink bg-ink text-bg'
                  : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {item.name} <span className="font-mono">({item.count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((pack) => (
            <motion.div
              key={pack.slug}
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
            >
              <TiltCard className="rounded-card">
                <Link
                  to={`/studio?pack=${pack.slug}`}
                  className="flex h-full flex-col justify-between gap-4 rounded-card border border-line bg-surface p-5 transition-shadow hover:shadow-md focus-ring"
                >
                  <div
                    className="rounded-control border border-line p-3.5"
                    style={{ backgroundColor: pack.neutral }}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className="inline-block h-2.5 w-16 rounded-sm"
                        style={{ backgroundColor: pack.primary }}
                      />
                      <span
                        className="rounded-chip px-2 py-0.5 text-xs font-semibold"
                        style={{ backgroundColor: pack.accent, color: readableOn(pack.accent) }}
                      >
                        Badge
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[pack.primary, pack.secondary, pack.accent, pack.info].map((c, idx) => (
                        <span
                          key={`${pack.slug}-${idx}`}
                          className="h-9 rounded-[4px] border border-black/10"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-medium text-ink-muted">{pack.group}</p>
                    <h2 className="font-display text-xl font-bold text-ink">{pack.name}</h2>
                    <p className="text-sm text-ink-muted">{pack.description}</p>
                  </div>
                </Link>
              </TiltCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
