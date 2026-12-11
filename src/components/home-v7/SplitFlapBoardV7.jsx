import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import familiesCatalog from '../../data/familiesCatalog';
import { anchoredScale, formatColor, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const BOARD_SWATCHES = [
  familiesCatalog.families[0],
  familiesCatalog.families[18],
  familiesCatalog.families[36],
  familiesCatalog.families[54],
  familiesCatalog.families[72],
  familiesCatalog.families[90],
  familiesCatalog.families[108],
  familiesCatalog.families[126],
  familiesCatalog.families[144],
  familiesCatalog.families[162],
].filter(Boolean);

export function SplitFlapBoardV7({ onSelectPrimary }) {
  const { copyFormat } = useAppStore();
  const [active, setActive] = useState(BOARD_SWATCHES[0]);
  const scale = useMemo(() => anchoredScale(active.hex), [active.hex]);

  return (
    <section aria-label="Colors split-flap board" className="mx-auto w-full max-w-[1440px] space-y-4 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Colors board
          </h2>
          <p className="text-sm text-ink-muted">
            Hover a swatch to flip the display, or click a step below to recolor the page.
          </p>
        </div>
        <Link to="/colors" className="font-mono text-xs font-medium text-ink underline underline-offset-4 focus-ring rounded">
          Explore all {familiesCatalog.families.length}
        </Link>
      </div>

      <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
        <div className="grid grid-cols-2 md:grid-cols-5">
          {BOARD_SWATCHES.map((item) => {
            const isSelected = active.slug === item.slug;
            const fg = readableOn(item.hex);
            return (
              <Link
                key={item.slug}
                to={`/colors/${item.slug}`}
                onMouseEnter={() => setActive(item)}
                onFocus={() => setActive(item)}
                className="flex min-h-28 flex-col justify-between border-b border-r border-line p-3.5 transition-transform hover:scale-[0.99] focus-ring"
                style={{ backgroundColor: item.hex, color: fg }}
              >
                <span className="font-mono text-xs">{item.group}</span>
                <div className="space-y-0.5">
                  <p className="font-display text-lg font-medium leading-tight">{item.name}</p>
                  <p className="font-mono text-xs">
                    {isSelected ? formatColor(item.hex, copyFormat) : item.hex}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t border-line bg-surface-2 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span
              aria-hidden="true"
              className="h-8 w-8 rounded-[8px] border border-line"
              style={{ backgroundColor: active.hex }}
            />
            <div className="flex flex-wrap items-baseline gap-3">
              <span
                key={active.name}
                className="rounded border border-line bg-surface px-3 py-1 font-display text-xl font-medium text-ink"
              >
                {active.name}
              </span>
              <span
                key={active.hex}
                className="rounded border border-line bg-surface px-3 py-1 font-mono text-sm font-semibold text-ink"
              >
                {formatColor(active.hex, copyFormat)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
            {scale.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => onSelectPrimary(s.hex)}
                className="flex min-h-9 min-w-9 items-center justify-center rounded-[6px] border border-line px-1.5 font-mono text-xs focus-ring"
                style={{ backgroundColor: s.hex, color: readableOn(s.hex) }}
              >
                {s.step}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

SplitFlapBoardV7.propTypes = {
  onSelectPrimary: PropTypes.func.isRequired,
};
