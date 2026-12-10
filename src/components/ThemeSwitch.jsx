import PropTypes from 'prop-types';
import './ThemeSwitch.css';

export function ThemeSwitch({ theme, onToggle, className = '' }) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      onClick={onToggle}
      className={`ts-b rounded-full focus-ring ${className}`}
    >
      <span className="ts-t" data-theme={isDark ? 'dark' : 'light'}>
        <span aria-hidden="true" className="ts-d" />
        <span aria-hidden="true" className="ts-n" />
        <svg aria-hidden="true" viewBox="0 0 72 36" className="ts-svg">
          <g className="ts-cd" fill="#FFFFFF">
            <path d="M38 36c1-4 4.5-6.8 8.5-6.8 1.2 0 2.3.3 3.2.8a6.2 6.2 0 0 1 11.1 2.2c2.8.3 5 1.8 5.8 3.8z" opacity=".68" />
            <path d="M44 36c.6-3.2 3.2-5.4 6.5-5.4 1.1 0 2.1.3 2.9.8a5.4 5.4 0 0 1 9.6 1.8c1.9.3 3.5 1.4 4.2 2.8z" opacity=".95" />
          </g>
          <g className="ts-cn">
            <path d="M0 36c1.5-2.8 4.4-4.2 7.8-4.2 1.4 0 2.8.4 3.9 1.1a7 7 0 0 1 11.4 0 6.2 6.2 0 0 1 9.4 3.1z" fill="#637EA4" opacity=".68" />
            <path d="M4 36c1-1.7 3-2.6 5.2-2.6 1.5 0 2.9.5 3.9 1.3A5.2 5.2 0 0 1 22 36z" fill="#829CC0" opacity=".82" />
          </g>
          <g fill="#FFFFFF">
            <circle cx="11" cy="10" r="1.1" className="ts-st ts-s1" />
            <circle cx="19" cy="18" r=".85" className="ts-st ts-s2" />
            <circle cx="24" cy="8" r="1.2" className="ts-st ts-s3" />
            <circle cx="31" cy="14" r=".9" className="ts-st ts-s4" />
            <circle cx="15" cy="24" r=".95" className="ts-st ts-s5" />
            <circle cx="36" cy="9" r="1" className="ts-st ts-s6" />
            <circle cx="29" cy="22" r=".8" className="ts-st ts-s7" />
          </g>
        </svg>
        <span aria-hidden="true" className="ts-k">
          <svg viewBox="0 0 30 30" className="ts-su">
            <circle cx="15" cy="15" r="13.5" fill="#FFE27A" stroke="#FFF4BE" strokeWidth="1.5" />
          </svg>
          <svg viewBox="0 0 30 30" className="ts-mo">
            <circle cx="15" cy="15" r="13.5" fill="#E8ECF5" stroke="#F8FAFF" />
            <circle cx="10.5" cy="11" r="2.3" fill="#C7D0E2" />
            <circle cx="18.5" cy="10" r="1.5" fill="#C7D0E2" />
            <circle cx="19.5" cy="18.5" r="2.8" fill="#C7D0E2" />
            <circle cx="11" cy="20" r="1.6" fill="#C7D0E2" />
            <circle cx="14.5" cy="15" r="1.2" fill="#D4DCEB" />
          </svg>
        </span>
      </span>
    </button>
  );
}

ThemeSwitch.propTypes = {
  theme: PropTypes.oneOf(['light', 'dark']).isRequired,
  onToggle: PropTypes.func.isRequired,
  className: PropTypes.string,
};
