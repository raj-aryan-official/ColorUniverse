import { Link } from 'react-router-dom';
import UI_PACKS from '../../data/packsCatalog';
import { deriveRoles, readableOn } from '../../lib/color';
import { TiltCard } from '../MotionPrimitives';

const FEATURED_PACKS = UI_PACKS.slice(0, 5);

export function PacksTile() {
  return (
    <section
      aria-label="Featured UI packs"
      className="col-span-12 order-5 space-y-3 rounded-[12px] border border-line bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">
          02  UI packs
        </span>
        <Link
          to="/packs"
          className="font-mono text-xs font-medium text-ink underline underline-offset-4 focus-ring rounded"
        >
          All {UI_PACKS.length} packs
        </Link>
      </div>

      <div
        aria-label="Featured UI packs scroller"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0"
      >
        {FEATURED_PACKS.map((pack) => {
          const r = pack.bg && pack.surface ? pack : deriveRoles(pack.primary);
          const btnInk = readableOn(r.primary);
          const roleSwatches = [r.primary, r.secondary, r.accent, r.neutral, r.bg, r.surface, r.success || r.accent, r.warning || r.secondary];
          const label = pack.displayName || pack.name || pack.slug;
          return (
            <TiltCard
              key={pack.slug}
              maxTilt={6}
              className="w-[78%] shrink-0 snap-start rounded-control border border-line bg-surface-2 p-2.5 sm:w-auto"
            >
              <Link
                to={`/studio?pack=${encodeURIComponent(pack.slug)}`}
                className="block space-y-2.5 focus-ring rounded"
              >
                <div
                  aria-hidden="true"
                  className="space-y-1.5 rounded-[8px] border border-line p-2.5"
                  style={{ backgroundColor: r.bg, color: r.text }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-2 w-10 rounded-full" style={{ backgroundColor: r.primary }} />
                    <span className="h-2 w-4 rounded-full" style={{ backgroundColor: r.accent }} />
                  </div>
                  <div
                    className="space-y-1 rounded-[6px] p-2"
                    style={{ backgroundColor: r.surface }}
                  >
                    <div className="h-2 w-16 rounded-full" style={{ backgroundColor: r.text }} />
                    <div className="h-1.5 w-11 rounded-full opacity-70" style={{ backgroundColor: r.mutedText }} />
                  </div>
                  <div
                    className="inline-flex rounded-[4px] px-2 py-0.5 font-mono text-xs"
                    style={{ backgroundColor: r.primary, color: btnInk }}
                  >
                    Action
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="truncate font-display text-sm font-medium text-ink">
                    {label}
                  </p>
                  <div className="flex items-center gap-1">
                    {roleSwatches.map((hex, i) => (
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
            </TiltCard>
          );
        })}
      </div>
    </section>
  );
}
