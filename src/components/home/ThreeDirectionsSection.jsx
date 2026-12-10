import { forwardRef } from 'react';
import PropTypes from 'prop-types';
import { Reveal } from '../MotionPrimitives';

const HUE_DOTS = ['#E63946', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
const CHROMA_DOTS = ['#E5E7EB', '#CBD5E1', '#93C5FD', '#60A5FA', '#3B82F6', '#2F45D9'];
const LIGHT_BARS = ['#EFF6FF', '#BFDBFE', '#93C5FD', '#3B82F6', '#1D4ED8', '#172554'];

const CHAPTERS = [
  {
    key: 'hue',
    title: '1. Angle is Hue',
    detail: 'Looking down from above: walk 360° around the outer ring from red through yellow, green, blue, and violet.',
  },
  {
    key: 'chroma',
    title: '2. Radius is Chroma',
    detail: 'As spheres slide outward along the concentric rings, neutral greys stay at the core while saturation grows evenly.',
  },
  {
    key: 'lightness',
    title: '3. Height is Lightness',
    detail: 'Viewed from the side along the vertical axis: dark shades anchor below and pale tints rise to the top.',
  },
];

function DirectionDiagram({ axisKey }) {
  if (axisKey === 'hue') {
    return (
      <div className="flex h-24 items-center justify-center rounded-control border border-line bg-surface-2">
        <div className="diagram-hue-ring relative h-16 w-16" aria-hidden="true">
          {HUE_DOTS.map((hex, i) => {
            const angle = (i / 6) * Math.PI * 2;
            return (
              <span
                key={hex}
                className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line"
                style={{ left: `${50 + Math.cos(angle) * 38}%`, top: `${50 + Math.sin(angle) * 38}%`, backgroundColor: hex }}
              />
            );
          })}
        </div>
      </div>
    );
  }
  if (axisKey === 'chroma') {
    return (
      <div className="flex h-24 items-center justify-center gap-2.5 rounded-control border border-line bg-surface-2 px-4">
        {CHROMA_DOTS.map((hex, i) => (
          <span
            key={hex}
            aria-hidden="true"
            className="diagram-chroma-dot rounded-full border border-line"
            style={{ width: `${10 + i * 2.5}px`, height: `${10 + i * 2.5}px`, backgroundColor: hex, animationDelay: `${i * 180}ms` }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="flex h-24 flex-col justify-center gap-1 rounded-control border border-line bg-surface-2 px-8">
      {LIGHT_BARS.map((hex, i) => (
        <span
          key={hex}
          aria-hidden="true"
          className="diagram-light-bar block h-2 w-full rounded-sm border border-line"
          style={{ backgroundColor: hex, animationDelay: `${i * 220}ms` }}
        />
      ))}
    </div>
  );
}

DirectionDiagram.propTypes = {
  axisKey: PropTypes.string.isRequired,
};

export const ThreeDirectionsSection = forwardRef(function ThreeDirectionsSection(
  { activeAxis = 'idle', reduceMotion = false },
  ref,
) {
  return (
    <section
      ref={ref}
      aria-label="Read the space in three directions"
      className="relative z-10 mx-auto w-full max-w-[1360px] px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className={reduceMotion ? 'pointer-events-auto space-y-8' : 'pointer-events-auto lg:w-[430px] lg:space-y-8'}>
        <Reveal>
          <div className="rounded-card border border-line bg-surface/95 p-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Read the space in three directions
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Scroll to steer the camera through each cylindrical dimension in OKLCH.
            </p>
          </div>
        </Reveal>

        <div className={reduceMotion ? 'grid grid-cols-1 gap-6 md:grid-cols-3' : 'space-y-24 pb-16'}>
          {CHAPTERS.map((ch) => {
            const isActive = !reduceMotion && activeAxis === ch.key;
            return (
              <div
                key={ch.key}
                data-story-axis={ch.key}
                data-active={isActive ? 'true' : 'false'}
                className={`flex flex-col justify-between gap-4 rounded-card border bg-surface/95 p-6 transition-colors duration-200 ${
                  isActive ? 'border-accent ring-1 ring-accent' : 'border-line'
                }`}
              >
                <DirectionDiagram axisKey={ch.key} />
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-ink">{ch.title}</h3>
                    {isActive && (
                      <span className="rounded-chip bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-bg">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-ink-muted">{ch.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

ThreeDirectionsSection.propTypes = {
  activeAxis: PropTypes.string,
  reduceMotion: PropTypes.bool,
};
