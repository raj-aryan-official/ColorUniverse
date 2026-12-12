import { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useAppStore } from '../store/useAppStore';

/**
 * Split disc mark: left half ink, right half live primary, 2-unit gap.
 * Animates only via transform and fill.
 */
export function Logo({ showWordmark = true, variant = 'nav', markSize = 28, className = '' }) {
  const { theme } = useAppStore();
  const clipId = useId();
  const prevThemeRef = useRef(theme);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      setRotating(true);
      const id = setTimeout(() => setRotating(false), 520);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [theme]);

  const wordmarkSize = variant === 'footer' ? 'text-[18px]' : 'text-[20px]';

  return (
    <span className={`cu-logo inline-flex items-center gap-[10px] ${className}`}>
      <span
        className="inline-flex shrink-0 items-center justify-center"
        style={{ width: `${markSize}px`, height: `${markSize}px` }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 32 32"
          role="img"
          aria-label="Color Universe"
          className={`h-full w-full ${rotating ? 'cu-disc-rotating' : ''}`}
        >
          <defs>
            <clipPath id={clipId}>
              <circle cx="16" cy="16" r="14" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect
              className="cu-disc-left"
              x="0"
              y="0"
              width="15"
              height="32"
              fill="var(--logo-ink, #14130F)"
            />
            <rect
              className="cu-disc-right"
              x="17"
              y="0"
              width="15"
              height="32"
              fill="var(--logo-p, var(--p, #2F45D9))"
            />
          </g>
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`whitespace-nowrap font-display ${wordmarkSize} font-semibold leading-none tracking-[-0.02em]`}
          style={{ color: 'var(--logo-ink, #14130F)' }}
        >
          Color Universe
        </span>
      )}
    </span>
  );
}

Logo.propTypes = {
  showWordmark: PropTypes.bool,
  variant: PropTypes.oneOf(['nav', 'footer']),
  markSize: PropTypes.number,
  className: PropTypes.string,
};
