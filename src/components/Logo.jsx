import PropTypes from 'prop-types';

/**
 * Solid disc + tilted thin orbit ring + orbiting dot colored by the current site accent.
 * Z-index steps in CSS keyframes so the dot passes behind and in front of the disc.
 */
export function Logo({ showWordmark = true, className = '' }) {
  return (
    <span className={`cu-logo inline-flex items-center gap-2.5 ${className}`}>
      <span
        aria-hidden="true"
        className="relative inline-flex h-8 w-10 shrink-0 items-center justify-center"
      >
        <span className="relative z-[2] h-3.5 w-3.5 rounded-full bg-ink" />
        <svg
          viewBox="0 0 40 24"
          className="pointer-events-none absolute inset-0 z-[2] h-full w-full overflow-visible"
        >
          <ellipse
            cx="20"
            cy="12"
            rx="16"
            ry="6"
            transform="rotate(-22 20 12)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            opacity="0.45"
          />
        </svg>
        <span
          className="cu-orbit-dot absolute h-2 w-2 rounded-full"
          style={{ backgroundColor: 'var(--cu-accent)' }}
        />
      </span>
      {showWordmark && (
        <span className="font-display text-[1.125rem] font-semibold tracking-tight text-ink">
          Color Universe
        </span>
      )}
    </span>
  );
}

Logo.propTypes = {
  showWordmark: PropTypes.bool,
  className: PropTypes.string,
};
