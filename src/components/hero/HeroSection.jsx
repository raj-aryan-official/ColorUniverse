import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import familiesData from '../../data/familiesCatalog';
import { useAppStore } from '../../store/useAppStore';

const HERO_GROUPS = [
  'All',
  'Reds',
  'Oranges',
  'Yellows',
  'Greens',
  'Teals',
  'Blues',
  'Violets',
  'Pinks',
  'Browns',
  'Neutrals',
];

const VIVID_CYCLE = ['#E63946', '#EA580C', '#D97706', '#16A34A', '#0D9488', '#2F45D9', '#9333EA', '#E11D48'];
const HEADLINE_WORDS = [
  { text: 'Every', accent: false },
  { text: 'color', accent: true },
  { text: 'has', accent: false },
  { text: 'a', accent: false },
  { text: 'place.', accent: false },
];

export function HeroTextColumn() {
  const { reduceMotion } = useAppStore();
  const [colorIdx, setColorIdx] = useState(0);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const id = setInterval(() => {
      setColorIdx((i) => (i + 1) % VIVID_CYCLE.length);
    }, 1800);
    return () => clearInterval(id);
  }, [reduceMotion]);

  return (
    <div className="space-y-5 lg:col-span-5">
      <p className="font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
        {familiesData.uniqueCount} color families
      </p>

      <h1
        className="font-display text-ink"
        style={{
          fontSize: 'clamp(2.65rem, 5.2vw, 5.25rem)',
          fontWeight: 500,
          lineHeight: 1.04,
          letterSpacing: '-0.02em',
          textWrap: 'balance',
        }}
      >
        {HEADLINE_WORDS.map((word, idx) => (
          <span key={word.text}>
            <span
              className="inline-block align-bottom"
              style={{
                overflow: 'clip',
                overflowClipMargin: '0.2em',
                paddingBlock: '0.18em',
                marginBlock: '-0.18em',
                marginRight: idx === HEADLINE_WORDS.length - 1 ? 0 : '0.22em',
              }}
            >
              <motion.span
                initial={reduceMotion ? false : { y: '108%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.65,
                  delay: reduceMotion ? 0 : idx * 0.09,
                  ease: [0.2, 0.8, 0.2, 1],
                }}
                className={`inline-block ${word.accent ? 'italic px-[0.04em]' : ''}`}
                style={
                  word.accent
                    ? {
                        color: VIVID_CYCLE[colorIdx],
                        transition: 'color 900ms cubic-bezier(.2,.8,.2,1)',
                      }
                    : undefined
                }
              >
                {word.text}
              </motion.span>
            </span>
            {idx < HEADLINE_WORDS.length - 1 && <span className="sr-only"> </span>}
          </span>
        ))}
      </h1>

      <p className="max-w-md text-base text-ink-muted">
        Drag to turn the space. Click a color to open it.
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          to="/colors"
          className="btn-motion inline-flex min-h-12 items-center justify-center rounded-control bg-ink px-6 py-2.5 text-sm font-semibold text-bg focus-ring max-[360px]:w-full"
        >
          Explore colors
        </Link>
        <Link
          to="/studio"
          className="btn-motion inline-flex min-h-12 items-center justify-center rounded-control border border-line bg-surface px-6 py-2.5 text-sm font-semibold text-ink focus-ring max-[360px]:w-full"
        >
          Open the studio
        </Link>
      </div>

      <div>
        <Link
          to="/colors"
          className="inline-block rounded text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink focus-ring"
        >
          Browse as a list
        </Link>
      </div>
    </div>
  );
}

export function GroupFilterScroller({ activeGroup, onSelectGroup }) {
  const groupCounts = useMemo(() => {
    const counts = { All: familiesData.uniqueCount };
    for (const fam of familiesData.families) {
      counts[fam.group] = (counts[fam.group] ?? 0) + 1;
    }
    return counts;
  }, []);

  return (
    <div
      className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1"
      role="group"
      aria-label="Filter 3D space by color group"
    >
      {HERO_GROUPS.map((group) => {
        const count = groupCounts[group] ?? 0;
        if (group !== 'All' && count === 0) return null;
        const active = activeGroup === group;
        const dotVar = group === 'All' ? 'var(--accent)' : `var(--dot-${group.toLowerCase()})`;
        return (
          <button
            key={group}
            type="button"
            onClick={() => onSelectGroup(group)}
            aria-pressed={active}
            className={`inline-flex shrink-0 items-center gap-2 rounded-chip border px-3 py-1.5 text-xs font-medium transition-colors focus-ring ${
              active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotVar }} />
            <span>{group}</span>
            <span className="font-mono">({count})</span>
          </button>
        );
      })}
    </div>
  );
}

GroupFilterScroller.propTypes = {
  activeGroup: PropTypes.string.isRequired,
  onSelectGroup: PropTypes.func.isRequired,
};
