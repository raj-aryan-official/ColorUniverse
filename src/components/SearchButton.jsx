import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

function useIsMac() {
  const [isMac, setIsMac] = useState(true);
  useEffect(() => {
    const plat = navigator.userAgentData?.platform || navigator.platform || '';
    setIsMac(/mac|iphone|ipad|ipod/i.test(plat));
  }, []);
  return isMac;
}

export function SearchButton({ expanded, onClick, onPrefetch, buttonRef }) {
  const isMac = useIsMac();
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-expanded={expanded}
      data-testid="cmd-k-trigger"
      onClick={onClick}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      onTouchStart={onPrefetch}
      title={`Search (${shortcutLabel})`}
      className={`group relative inline-flex h-10 w-10 items-center justify-center rounded-[12px] border transition-all duration-200 active:scale-[0.98] min-[1100px]:w-[232px] min-[1100px]:justify-between min-[1100px]:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-ui)] focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
        expanded
          ? 'border-line-strong bg-surface-2 text-ink'
          : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:bg-surface-2 hover:text-ink'
      }`}
    >
      <span className="flex items-center gap-2.5">
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="shrink-0 transition-colors duration-200"
        >
          <circle cx="11" cy="11" r="6.5" />
          <line x1="16" y1="16" x2="20.5" y2="20.5" />
        </svg>
        <span className="sr-only min-[1100px]:not-sr-only font-sans text-[14px] transition-colors duration-200">
          Search
        </span>
      </span>

      <span
        aria-hidden="true"
        className="hidden items-center gap-1 [@media(hover:hover)]:min-[1100px]:inline-flex"
      >
        <kbd className="inline-flex h-[22px] items-center justify-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium text-ink-muted">
          {isMac ? '⌘' : 'Ctrl'}
        </kbd>
        <kbd className="inline-flex h-[22px] items-center justify-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium text-ink-muted">
          K
        </kbd>
      </span>
    </button>
  );
}

SearchButton.propTypes = {
  expanded: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  onPrefetch: PropTypes.func,
  buttonRef: PropTypes.object,
};
