import { Link } from 'react-router-dom';
import familiesCatalog from '../../data/familiesCatalog';
import { readableOn } from '../../lib/color';

const TICKER_ITEMS = familiesCatalog.families.slice(0, 14);

export function ColorTickerV7() {
  return (
    <section
      aria-label="Color ticker"
      className="group relative flex h-11 items-center overflow-hidden border-b border-line bg-surface"
    >
      <div className="flex w-max animate-marquee-slow items-center gap-2 px-3 group-hover:[animation-play-state:paused]">
        {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
          <Link
            key={`${item.slug}-${idx}`}
            to={`/colors/${item.slug}`}
            aria-hidden={idx >= TICKER_ITEMS.length ? 'true' : undefined}
            tabIndex={idx >= TICKER_ITEMS.length ? -1 : undefined}
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-chip border border-line px-3 font-mono text-xs font-medium focus-ring"
            style={{ backgroundColor: item.hex, color: readableOn(item.hex) }}
          >
            <span>{item.name}</span>
            <span>{item.hex}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
