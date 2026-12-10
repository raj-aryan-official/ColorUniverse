import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import familiesData from '../../data/families.json';
import { useAppStore } from '../../store/useAppStore';

const ColorSpaceCanvas = lazy(() => import('./ColorSpaceCanvas'));

const GROUPS = [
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

export function HeroSection() {
  const navigate = useNavigate();
  const { reduceMotion } = useAppStore();
  const [activeGroup, setActiveGroup] = useState('All');
  const [colorIdx, setColorIdx] = useState(0);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 45, active: false });

  useEffect(() => {
    if (reduceMotion) return undefined;
    const id = setInterval(() => {
      setColorIdx((i) => (i + 1) % VIVID_CYCLE.length);
    }, 1800);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const groupCounts = useMemo(() => {
    const counts = { All: familiesData.uniqueCount };
    for (const fam of familiesData.families) {
      counts[fam.group] = (counts[fam.group] ?? 0) + 1;
    }
    return counts;
  }, []);

  const handleHeroPointerMove = (e) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  return (
    <section
      onMouseMove={handleHeroPointerMove}
      onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
      className="relative min-h-[82vh] overflow-hidden border-b border-line bg-bg"
    >
      {/* Interactive 3D OKLCH Color Space Canvas */}
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <ColorSpaceCanvas
            families={familiesData.families}
            activeGroup={activeGroup}
            onSelectFamily={(fam) => navigate(`/colors/${fam.slug}`)}
          />
        </Suspense>
      </div>

      {/* Faint pointer spotlight (11% accent) */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(circle 420px at ${spotlight.x}% ${spotlight.y}%, rgb(var(--cu-accent-rgb) / 0.11), transparent 72%)`,
          }}
        />
      )}

      {/* Tuned radial scrim (>=7:1 contrast over any sphere behind headline or body copy) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          className="h-[580px] w-full max-w-[1040px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgb(var(--bg-rgb) / 0.94) 0%, rgb(var(--bg-rgb) / 0.88) 46%, rgb(var(--bg-rgb) / 0.45) 70%, transparent 88%)',
          }}
        />
      </div>

      {/* Centered Editorial Copy Layer (pointer-events-none wrapper so spheres behind remain draggable/clickable) */}
      <div className="pointer-events-none relative z-10 mx-auto flex min-h-[78vh] w-full max-w-[1360px] flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1
          className="font-display font-bold text-ink"
          style={{
            fontSize: 'clamp(2.75rem, 10.5vw, 9.6rem)',
            lineHeight: 0.93,
            letterSpacing: '-0.045em',
          }}
        >
          {HEADLINE_WORDS.map((word, idx) => (
            <span key={word.text}>
              <span
                className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom"
                style={{ marginRight: idx === HEADLINE_WORDS.length - 1 ? 0 : '0.22em' }}
              >
                <motion.span
                  initial={reduceMotion ? false : { y: '108%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.72,
                    delay: reduceMotion ? 0 : idx * 0.09,
                    ease: [0.2, 0.8, 0.2, 1],
                  }}
                  className={`inline-block ${word.accent ? 'italic' : ''}`}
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

        <p className="pointer-events-auto mt-6 max-w-xl text-base text-ink-muted sm:text-lg">
          {familiesData.uniqueCount} unique color families mapped in three dimensions by OKLCH hue, chroma, and lightness. Drag to turn, hover to inspect, click any sphere to open.
        </p>

        <div className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/colors"
            className="btn-motion inline-flex h-11 items-center rounded-control bg-ink px-6 text-sm font-semibold text-bg focus-ring"
          >
            Explore colors
          </Link>
          <Link
            to="/studio"
            className="btn-motion inline-flex h-11 items-center rounded-control border border-line bg-surface px-6 text-sm font-semibold text-ink focus-ring"
          >
            Open the studio
          </Link>
        </div>

        {/* Group highlight filter chips */}
        <div
          className="pointer-events-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-1.5"
          role="group"
          aria-label="Highlight color family group in 3D space"
        >
          {GROUPS.map((group) => {
            const count = groupCounts[group] ?? 0;
            if (group !== 'All' && count === 0) return null;
            const active = activeGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setActiveGroup(group)}
                aria-pressed={active}
                className={`btn-motion rounded-chip border px-2.5 py-1 text-xs font-medium focus-ring ${
                  active
                    ? 'border-ink bg-ink text-bg'
                    : 'border-line bg-surface/90 text-ink-muted hover:text-ink'
                }`}
              >
                {group} <span className="font-mono opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <p className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span>
            Showing {familiesData.uniqueCount} unique hex colors deduplicated from {familiesData.rawCount} source entries.
          </span>
          <Link
            to="/colors"
            className="font-medium text-ink underline underline-offset-4 focus-ring rounded"
          >
            Browse as list
          </Link>
        </p>
      </div>
    </section>
  );
}
