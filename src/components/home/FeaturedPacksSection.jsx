import { Link } from 'react-router-dom';
import uiPacks from '../../data/uiPacks.json';
import { readableOn } from '../../lib/color';
import { Reveal, TiltCard } from '../MotionPrimitives';

const FEATURED_PACKS = uiPacks.slice(0, 6);

export function FeaturedPacksSection() {
  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Featured UI packs
            </h2>
            <p className="text-sm text-ink-muted">
              Complete eight-role design systems with OKLCH-derived neutral greys. Open any pack in Studio.
            </p>
          </div>
          <Link
            to="/packs"
            className="btn-motion inline-flex h-10 shrink-0 items-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink focus-ring"
          >
            Browse all {uiPacks.length} packs
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_PACKS.map((pack) => (
            <TiltCard key={pack.slug} className="rounded-card">
              <Link
                to={`/studio?pack=${pack.slug}`}
                className="flex h-full flex-col justify-between gap-4 rounded-card border border-line bg-surface p-5 transition-shadow hover:shadow-md focus-ring"
              >
                {/* Miniature UI screen preview */}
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
                      className="rounded-chip px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: pack.accent, color: readableOn(pack.accent) }}
                    >
                      Action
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
                  <h3 className="font-display text-xl font-bold text-ink">{pack.name}</h3>
                  <p className="text-sm text-ink-muted">{pack.description}</p>
                </div>
              </Link>
            </TiltCard>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
