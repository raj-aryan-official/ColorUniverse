import { Link } from 'react-router-dom';
import familiesData from '../../data/familiesCatalog';
import { readableOn } from '../../lib/color';

const ROW_ONE = familiesData.families.slice(0, 32);
const ROW_TWO = familiesData.families.slice(32, 64);

function MarqueeStrip({ items, slow }) {
  const doubled = [...items, ...items];
  return (
    <div className="w-full max-w-full overflow-hidden py-1.5">
      <div className={`flex w-max shrink-0 gap-2.5 ${slow ? 'animate-marquee-slower' : 'animate-marquee-slow'}`}>
        {doubled.map((fam, idx) => (
          <Link
            key={`${fam.slug}-${idx}`}
            to={`/colors/${fam.slug}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-chip border border-line px-3 py-1.5 text-xs font-medium focus-ring"
            style={{ backgroundColor: fam.hex, color: readableOn(fam.hex) }}
          >
            <span>{fam.name}</span>
            <span className="font-mono opacity-80">{fam.hex}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ColorMarquee() {
  return (
    <section aria-label="Color families ticker" className="w-full overflow-hidden border-y border-line bg-surface py-6">
      <MarqueeStrip items={ROW_ONE} slow={false} />
      <MarqueeStrip items={ROW_TWO} slow />
    </section>
  );
}
