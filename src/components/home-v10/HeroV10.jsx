import { Link } from 'react-router-dom';
import familiesCatalog from '../../data/familiesCatalog';
import UI_PACKS from '../../data/packsCatalog';
import { anchoredScale, formatColor, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';
import { PickerCardV10 } from './PickerCardV10';

const ROLE_ORDER = [
  ['primary', 'Primary'],
  ['secondary', 'Secondary'],
  ['accent', 'Accent'],
  ['neutral', 'Neutral'],
  ['success', 'Success'],
  ['warning', 'Warning'],
  ['error', 'Danger'],
  ['info', 'Info'],
];

export function HeroV10() {
  const { siteColor, copyFormat, copyColorValue } = useAppStore();
  const { roles } = siteColor;

  return (
    <section
      aria-label="Hero"
      className="mx-auto flex w-full max-w-[1280px] flex-col justify-center gap-8 px-4 py-8 lg:min-h-[calc(100svh-64px)] lg:max-h-[860px] lg:px-6"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-6">
        {/* Left column (7/12) */}
        <div className="space-y-6 lg:col-span-7">
          <p className="inline-flex w-fit items-center rounded-chip border border-line bg-surface px-3 py-1 font-mono text-xs text-ink-muted">
            {familiesCatalog.families.length} colors / {UI_PACKS.length} UI packs / 8 tools
          </p>

          <h1
            className="py-1 font-display font-medium tracking-[-0.03em] text-ink"
            style={{ fontSize: 'clamp(2.8rem, 6.2vw, 5.4rem)', lineHeight: 1.12 }}
          >
            <span className="block">Pick a color.</span>
            <span className="block">
              The whole site <span style={{ color: 'var(--p-text)' }}>follows.</span>
            </span>
          </h1>

          <p className="max-w-[52ch] text-base leading-[1.55] text-ink-muted sm:text-lg">
            Drag the picker, click a step, or drop an image. Every color, scale and pack on this site repaints around your choice. Copy it, export it, or open it in the studio.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/studio?p=${encodeURIComponent(roles.primary.slice(1))}`}
              className="inline-flex h-[52px] items-center justify-center rounded-chip px-7 text-sm font-semibold transition-colors duration-300 focus-ring"
              style={{ backgroundColor: 'var(--p)', color: 'var(--p-ink)' }}
            >
              Open studio
            </Link>
            <Link
              to="/colors"
              className="inline-flex h-[52px] items-center justify-center rounded-chip border border-line-strong bg-surface px-7 text-sm font-semibold text-ink transition-colors duration-300 focus-ring"
            >
              Browse colors
            </Link>
          </div>

          <div className="grid grid-cols-3 divide-x divide-line border-t border-line pt-4 font-mono text-xs text-ink-muted">
            <div className="pr-3">11 steps in every scale</div>
            <div className="px-3">4 copy formats</div>
            <div className="pl-3">AA and AAA checked live</div>
          </div>
        </div>

        {/* Right column (5/12) */}
        <div className="flex justify-center lg:col-span-5 lg:justify-end">
          <PickerCardV10 />
        </div>
      </div>

      {/* Role strip across both columns */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8" role="group" aria-label="Derived semantic roles">
        {ROLE_ORDER.map(([key, label]) => {
          const hex = roles[key];
          const mini = anchoredScale(hex);
          return (
            <button
              key={key}
              type="button"
              onClick={() => copyColorValue(hex)}
              className="flex flex-col justify-between gap-2 rounded-control border border-line bg-surface p-2.5 text-left transition-colors duration-300 hover:border-line-strong focus-ring"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-xs font-semibold text-ink">{label}</span>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 rounded-full border border-line"
                  style={{ backgroundColor: hex }}
                />
              </div>
              <span className="truncate font-mono text-xs text-ink-muted">
                {formatColor(hex, copyFormat)}
              </span>
              <div className="grid grid-cols-5 gap-0.5">
                {[mini[1], mini[3], mini[5], mini[7], mini[9]].map((s) => (
                  <span
                    key={s.step}
                    className="h-2 rounded-[2px]"
                    style={{ backgroundColor: s.hex, color: readableOn(s.hex) }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
