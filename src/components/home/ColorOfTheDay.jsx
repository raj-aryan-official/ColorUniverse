import { Link } from 'react-router-dom';
import familiesData from '../../data/familiesCatalog';
import { readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

function getDailyFamily() {
  const dayKey = new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < dayKey.length; i += 1) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  return {
    dayKey,
    family: familiesData.families[hash % familiesData.families.length],
  };
}

export function ColorOfTheDay() {
  const { copyColorValue } = useAppStore();
  const { dayKey, family } = getDailyFamily();
  const fg = readableOn(family.hex);

  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <div
        className="flex flex-col justify-between gap-4 rounded-card border border-line p-6 sm:flex-row sm:items-center"
        style={{ backgroundColor: family.hex, color: fg }}
      >
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider">Color of the day · {dayKey}</p>
          <h2 className="font-display text-3xl font-bold">{family.name}</h2>
          <p className="font-mono text-sm font-semibold">
            {family.group} · {family.hex}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copyColorValue({ hex: family.hex, label: family.name })}
            className="rounded-control border border-current px-4 py-2 text-xs font-semibold focus-ring"
          >
            Copy color
          </button>
          <Link
            to={`/colors/${family.slug}`}
            className="rounded-control border border-current px-4 py-2 text-xs font-semibold focus-ring"
          >
            Open family
          </Link>
        </div>
      </div>
    </section>
  );
}
