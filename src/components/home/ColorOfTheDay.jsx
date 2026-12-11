import { Link } from 'react-router-dom';
import familiesData from '../../data/familiesCatalog';
import { anchoredScale, formatColor, readableOn } from '../../lib/color';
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
  const { copyColorValue, recentCopies } = useAppStore();
  const { dayKey, family } = getDailyFamily();
  const fg = readableOn(family.hex);
  const scale = anchoredScale(family.hex);

  return (
    <section className="mx-auto w-full max-w-[1360px] space-y-4 px-4 py-10 sm:px-6 lg:px-8">
      <div
        className="space-y-5 rounded-card border border-line p-6"
        style={{ backgroundColor: family.hex, color: fg }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-wider">Color of the day · {dayKey}</p>
            <h2 className="font-display text-3xl font-bold">{family.name}</h2>
            <p className="font-mono text-sm font-semibold">{family.group} · {family.hex}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/studio?p=${family.hex.slice(1)}`}
              className="rounded-control border border-current px-4 py-2 text-xs font-semibold focus-ring"
            >
              Use in studio
            </Link>
            <Link
              to={`/colors/${family.slug}`}
              className="rounded-control border border-current px-4 py-2 text-xs font-semibold focus-ring"
            >
              Open family
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {['hex', 'rgb', 'hsl', 'oklch'].map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => copyColorValue({ hex: family.hex, label: `${family.name} ${fmt}`, formatOverride: fmt })}
              className="rounded-control border border-current px-3 py-2 text-left font-mono text-xs focus-ring"
            >
              <span className="block uppercase">{fmt}</span>
              <span className="font-semibold">{formatColor(family.hex, fmt)}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-6 gap-1 sm:grid-cols-11" aria-label="Color of the day 11-step scale">
          {scale.map((step) => (
            <button
              key={step.step}
              type="button"
              onClick={() => copyColorValue({ hex: step.hex, label: `${family.name} ${step.step}` })}
              aria-label={`Copy ${family.name} ${step.step} ${step.hex}`}
              className="flex min-h-10 items-end rounded border border-black/15 p-1 font-mono text-xs focus-ring"
              style={{ backgroundColor: step.hex, color: readableOn(step.hex) }}
            >
              {step.step}
            </button>
          ))}
        </div>
      </div>

      {recentCopies.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-control border border-line bg-surface px-4 py-3 text-xs">
          <span className="font-semibold text-ink">Recently copied:</span>
          {recentCopies.map((item) => (
            <button
              key={item.hex}
              type="button"
              onClick={() => copyColorValue({ hex: item.hex, label: item.hex })}
              className="inline-flex items-center gap-1.5 rounded-chip border border-line bg-surface-2 px-2.5 py-1 font-mono text-xs text-ink focus-ring"
            >
              <span className="h-3 w-3 rounded border border-line" style={{ backgroundColor: item.hex }} />
              {item.text}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
