import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { TOOL_LINKS, prefetchRoute } from '../lib/routePrefetch';

const TABS = [
  { to: '/', label: 'Home', end: true, d: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { to: '/colors', label: 'Colors', d: 'M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3 3h-1.5a1.5 1.5 0 0 0-1.5 1.5c0 .4.15.8.4 1.1A9 9 0 0 1 12 3z' },
  { to: '/packs', label: 'Packs', d: 'M4 5h7v6H4zm9 0h7v6h-7zM4 13h7v6H4zm9 0h7v6h-7z' },
  { to: '/studio', label: 'Studio', d: 'M4 20l4.5-1.5L19 8l-3-3L5.5 15.5z' },
];

export function MobileTabBar({ onOpenSettings }) {
  const location = useLocation();
  const [hidden, setHidden] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      if (moreOpen) return;
      const y = window.scrollY;
      if (y > lastY + 18 && y > 120) setHidden(true);
      else if (y < lastY - 12 || y < 80) setHidden(false);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [moreOpen]);

  const activeIdx = TABS.findIndex((t) => (t.end ? location.pathname === t.to : location.pathname.startsWith(t.to)));
  const underlineIdx = moreOpen || activeIdx === -1 ? 4 : activeIdx;

  return (
    <>
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/45 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="More pages"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="w-full space-y-4 rounded-t-card border-t border-line bg-surface p-5 pb-20 shadow-xl">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h2 className="font-display text-lg font-bold text-ink">More tools</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded border border-line px-3 py-1 font-mono text-xs text-ink focus-ring"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/space"
                onClick={() => setMoreOpen(false)}
                className="min-h-11 rounded-control border border-line bg-surface-2 px-3 py-2 text-xs font-semibold text-ink focus-ring"
              >
                3D Space
              </Link>
              {TOOL_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className="min-h-11 rounded-control border border-line bg-surface-2 px-3 py-2 text-xs font-semibold text-ink focus-ring"
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenSettings();
                }}
                className="min-h-11 rounded-control border border-line bg-ink px-3 py-2 text-left text-xs font-semibold text-bg focus-ring"
              >
                Settings
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className={`fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface/95 transition-transform duration-200 md:hidden ${
          hidden && !moreOpen ? 'translate-y-full' : 'translate-y-0'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="relative grid h-14 grid-cols-5">
          <span
            aria-hidden="true"
            className="absolute top-0 h-0.5 w-1/5 bg-ink transition-transform duration-200"
            style={{ transform: `translateX(${underlineIdx * 100}%)` }}
          />
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              onMouseEnter={() => prefetchRoute(tab.to)}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-xs focus-ring ${
                  isActive ? 'font-semibold text-ink' : 'text-ink-muted'
                }`
              }
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d={tab.d} />
              </svg>
              <span>{tab.label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs focus-ring ${
              moreOpen ? 'font-semibold text-ink' : 'text-ink-muted'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="6" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="18" cy="12" r="1.5" />
            </svg>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}

MobileTabBar.propTypes = {
  onOpenSettings: PropTypes.func.isRequired,
};
