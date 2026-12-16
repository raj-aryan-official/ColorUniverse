import { useEffect, useId, useState } from 'react';
import PropTypes from 'prop-types';
import './ThemeSwitch.css';

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

export function ThemeSwitch({ theme, onToggle, className = '' }) {
  const isDark = theme === 'dark';
  const maskId = useId();
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    setPulsing(true);
    const id = setTimeout(() => setPulsing(false), 460);
    return () => clearTimeout(id);
  }, [isDark]);

  const tooltip = isDark ? 'Switch to light' : 'Switch to dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      onClick={onToggle}
      className={`eclipse-btn group relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface transition-colors duration-200 hover:border-line-strong hover:bg-surface-2 focus-ring ${className}`}
    >
      <span
        aria-hidden="true"
        className={`eclipse-ring ${pulsing ? 'eclipse-ring-active' : ''}`}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 28 28"
        className={`eclipse-svg h-7 w-7 ${isDark ? 'is-dark' : ''}`}
      >
        <defs>
          <mask id={maskId}>
            <rect width="28" height="28" fill="#FFFFFF" />
            <circle
              cx={isDark ? 19 : 30}
              cy={isDark ? 9 : -2}
              r={isDark ? 7.5 : 6}
              fill="#000000"
              className="eclipse-mask-circle"
            />
          </mask>
        </defs>

        <circle
          cx="14"
          cy="14"
          r={isDark ? 7.5 : 5.5}
          fill="currentColor"
          mask={`url(#${maskId})`}
          className="eclipse-disc"
        />

        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          {RAYS.map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 14 + Math.cos(rad) * 8.5;
            const y1 = 14 + Math.sin(rad) * 8.5;
            const x2 = 14 + Math.cos(rad) * 11.2;
            const y2 = 14 + Math.sin(rad) * 11.2;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className="eclipse-ray"
                style={{
                  transformOrigin: '14px 14px',
                  transitionDelay: `${idx * 30}ms`,
                }}
              />
            );
          })}
        </g>

        <g fill="currentColor">
          <circle cx="21.5" cy="7.5" r="1.1" className="eclipse-star eclipse-star-1" />
          <circle cx="24" cy="12.5" r="0.85" className="eclipse-star eclipse-star-2" />
        </g>
      </svg>

      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-50 mt-1.5 whitespace-nowrap rounded-control border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {tooltip}
      </span>
    </button>
  );
}

ThemeSwitch.propTypes = {
  theme: PropTypes.oneOf(['light', 'dark']).isRequired,
  onToggle: PropTypes.func.isRequired,
  className: PropTypes.string,
};
