import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import familiesCatalog from '../../data/familiesCatalog';
import UI_PACKS from '../../data/packsCatalog';
const FAMILIES = familiesCatalog.families;
const GROUP_ORDER = ['Reds', 'Oranges', 'Yellows', 'Greens', 'Teals', 'Blues', 'Violets', 'Pinks', 'Browns', 'Neutrals'];
import { anchoredScale, formatColor, readableOn } from '../../lib/color';
import ColorSpaceCanvas from '../hero/ColorSpaceCanvas';
import { useCopiedState } from '../../hooks/useCopiedState';

const GROUP_DOT_TOKEN = {
  Reds: 'var(--dot-reds)',
  Oranges: 'var(--dot-oranges)',
  Yellows: 'var(--dot-yellows)',
  Greens: 'var(--dot-greens)',
  Teals: 'var(--dot-teals)',
  Blues: 'var(--dot-blues)',
  Violets: 'var(--dot-violets)',
  Pinks: 'var(--dot-pinks)',
  Browns: 'var(--dot-browns)',
  Neutrals: 'var(--dot-neutrals)',
};

export function StageTile({
  activeGroup,
  onChangeGroup,
  hoveredFamily,
  onHoverFamily,
  onSelectFamily,
}) {
  const counts = useMemo(() => {
    const map = { All: FAMILIES.length };
    for (const g of GROUP_ORDER) map[g] = 0;
    for (const f of FAMILIES) map[f.group] = (map[f.group] || 0) + 1;
    return map;
  }, []);

  const activeColor = hoveredFamily || FAMILIES[0];

  return (
    <section
      aria-label="Interactive 3D color space"
      className="relative col-span-12 order-2 flex aspect-[1/1.05] max-h-[56svh] flex-col overflow-hidden rounded-[12px] border border-line bg-surface-2 sm:order-1 sm:aspect-[4/3] sm:max-h-none lg:col-span-7 lg:row-span-2 lg:order-1 lg:aspect-auto lg:h-[clamp(640px,calc(100svh-80px),820px)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
        <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">
          01  Space — {FAMILIES.length} colors
        </span>
        <Link
          to="/space"
          className="rounded px-1.5 py-0.5 font-mono text-xs font-medium text-ink underline-offset-4 hover:underline focus-ring"
        >
          Open full screen
        </Link>
      </div>

      <div className="relative flex-1 min-h-0">
        <ColorSpaceCanvas
          families={FAMILIES}
          activeGroup={activeGroup}
          onHoverFamily={onHoverFamily}
          onSelectFamily={onSelectFamily}
        />

        <span className="pointer-events-none absolute right-2.5 top-2 font-mono text-xs text-ink-muted">
          H hue
        </span>
        <span className="pointer-events-none absolute right-2.5 bottom-2 font-mono text-xs text-ink-muted">
          C chroma
        </span>
        <span className="pointer-events-none absolute left-2.5 bottom-2 font-mono text-xs text-ink-muted lg:left-32">
          L lightness
        </span>

        <div
          role="group"
          aria-label="Filter 3D space by color group"
          className="hidden lg:flex lg:flex-col lg:gap-0.5 lg:absolute lg:left-2 lg:top-2 lg:max-h-[calc(100%-2.5rem)] lg:z-10 lg:overflow-y-auto lg:rounded-control lg:border lg:border-line lg:bg-surface lg:p-1.5"
        >
          {['All', ...GROUP_ORDER].map((group) => {
            const active = activeGroup === group;
            return (
              <button
                key={group}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeGroup(group)}
                className={`flex items-center justify-between gap-2 rounded-[6px] px-2 py-1 font-mono text-xs transition-colors focus-ring ${
                  active ? 'bg-ink text-bg' : 'text-ink-muted hover:bg-surface-2 hover:text-ink'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: GROUP_DOT_TOKEN[group] || 'var(--accent)' }}
                  />
                  <span>{group}</span>
                </span>
                <span>{counts[group]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter 3D space by color group mobile"
        className="flex flex-nowrap gap-1.5 overflow-x-auto border-t border-line bg-surface px-2.5 py-2 lg:hidden"
      >
        {['All', ...GROUP_ORDER].map((group) => {
          const active = activeGroup === group;
          return (
            <button
              key={group}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeGroup(group)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-chip border px-2.5 py-1 font-mono text-xs focus-ring ${
                active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: GROUP_DOT_TOKEN[group] || 'var(--accent)' }}
              />
              <span>{group}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 font-mono text-xs">
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 rounded-full border border-line"
            style={{ backgroundColor: activeColor.hex }}
          />
          <span className="truncate font-sans font-medium text-ink">{activeColor.name}</span>
          <span className="text-ink-muted">{activeColor.hex}</span>
          <span className="hidden text-ink-muted sm:inline">{formatColor(activeColor.hex, 'oklch')}</span>
        </div>
        <Link
          to="/colors"
          className="shrink-0 font-mono text-xs font-medium text-ink underline underline-offset-4 focus-ring rounded"
        >
          Browse as a list
        </Link>
      </div>
    </section>
  );
}

StageTile.propTypes = {
  activeGroup: PropTypes.string.isRequired,
  onChangeGroup: PropTypes.func.isRequired,
  hoveredFamily: PropTypes.object,
  onHoverFamily: PropTypes.func.isRequired,
  onSelectFamily: PropTypes.func.isRequired,
};

export function IntroTile({ demoPrimary }) {
  const solidBg = demoPrimary || undefined;
  const solidInk = demoPrimary ? readableOn(demoPrimary) : undefined;

  return (
    <section
      aria-label="Overview"
      className="tile-intro col-span-12 order-1 flex flex-col justify-between gap-4 rounded-[12px] border border-line p-5 sm:order-2 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:order-2"
    >
      <div className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.08em] opacity-80">Color Universe</p>
        <h1 className="font-display text-[clamp(1.9rem,3.1vw,3.1rem)] font-medium leading-[1.04] tracking-[-0.02em] text-balance">
          Find the color. Build the palette. Ship it.
        </h1>
        <p className="text-sm leading-relaxed opacity-85 sm:text-base">
          {FAMILIES.length} colors in 3D, {UI_PACKS.length} ready-made UI palettes, and a studio where one click recolors the whole page.
        </p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Link
          to="/colors"
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control border border-transparent bg-bg px-4 text-sm font-semibold text-ink transition-colors duration-200 focus-ring sm:flex-none"
          style={solidBg ? { backgroundColor: solidBg, color: solidInk } : undefined}
        >
          Explore colors
        </Link>
        <Link
          to="/studio"
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control border border-current px-4 text-sm font-semibold transition-colors duration-200 focus-ring sm:flex-none"
          style={demoPrimary ? { borderColor: demoPrimary } : undefined}
        >
          Open studio
        </Link>
      </div>
    </section>
  );
}

IntroTile.propTypes = {
  demoPrimary: PropTypes.string,
};

export function DayTile({ dayColor, demoPrimary, onCopy }) {
  const { copied, triggerCopied } = useCopiedState();
  const inkColor = readableOn(dayColor.hex);

  return (
    <section
      aria-label="Color of the day"
      className="tile-lift col-span-7 order-3 flex flex-col justify-between gap-4 rounded-[12px] border-2 p-4 transition-colors duration-200 lg:col-span-3 lg:col-start-8 lg:row-start-2 lg:order-3"
      style={{
        backgroundColor: dayColor.hex,
        color: inkColor,
        borderColor: demoPrimary || 'var(--line)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs uppercase tracking-[0.08em] opacity-85">
          Color of the day
        </span>
      </div>

      <div className="space-y-1">
        <Link
          to={`/colors/${dayColor.slug}`}
          className="block font-display text-2xl font-medium leading-tight tracking-tight hover:underline focus-ring rounded sm:text-3xl"
        >
          {dayColor.name}
        </Link>
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="font-mono text-xs">{dayColor.hex}</span>
          <button
            type="button"
            onClick={() => {
              onCopy(dayColor.hex);
              triggerCopied();
            }}
            className="min-h-10 rounded-control border border-current/35 px-3 font-mono text-xs font-semibold focus-ring"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </section>
  );
}

DayTile.propTypes = {
  dayColor: PropTypes.object.isRequired,
  demoPrimary: PropTypes.string,
  onCopy: PropTypes.func.isRequired,
};

export function TryTile({ dayColor, demoPrimary, onSelectStep }) {
  const scale = useMemo(() => anchoredScale(dayColor.hex), [dayColor.hex]);

  return (
    <section
      aria-label="Interactive scale step demo"
      className="col-span-5 order-4 flex flex-col justify-between gap-2 rounded-[12px] border border-line bg-surface p-3 lg:col-span-2 lg:col-start-11 lg:row-start-2 lg:order-4"
    >
      <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">
        Click a step
      </span>

      <div className="flex flex-1 flex-col gap-1">
        {scale.map((item) => {
          const active = demoPrimary === item.hex;
          const labelInk = readableOn(item.hex);
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onSelectStep(item.hex)}
              aria-pressed={active}
              className="flex flex-1 min-h-6 items-center justify-between rounded-[6px] border border-line px-2 font-mono text-xs transition-transform active:scale-[0.98] focus-ring"
              style={{
                backgroundColor: item.hex,
                color: labelInk,
                outline: active ? '2px solid var(--ink)' : undefined,
              }}
            >
              <span>{item.step}</span>
              {active && <span>•</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

TryTile.propTypes = {
  dayColor: PropTypes.object.isRequired,
  demoPrimary: PropTypes.string,
  onSelectStep: PropTypes.func.isRequired,
};
