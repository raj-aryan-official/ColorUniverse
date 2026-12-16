import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { CommandPalette } from './CommandPalette';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { useAppStore } from '../store/useAppStore';
import { cancelPrefetch, prefetchRoute, schedulePrefetch } from '../lib/routePrefetch';
import familiesCatalog from '../data/familiesCatalog';

const PRIMARY_LINKS = [
  { to: '/colors', label: 'Colors' },
  { to: '/packs', label: 'Packs' },
  { to: '/tools', label: 'Tools' },
  { to: '/studio', label: 'Studio' },
];

const VIVID_HEXES = familiesCatalog.families.filter((f) => f.group !== 'Neutrals').map((f) => f.hex);

export function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme, toast, setCmdOpen, siteAnnouncement } = useAppStore();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    setOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const handleStartWithColor = () => {
    const pick = VIVID_HEXES[Math.floor(Math.random() * VIVID_HEXES.length)] || '#2F45D9';
    setMenuOpen(false);
    navigate(`/studio?p=${encodeURIComponent(pick.replace('#', ''))}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink transition-colors duration-300">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg"
      >
        Skip to main content
      </a>

      <div aria-live="polite" className="sr-only">
        {siteAnnouncement}
      </div>

      <header
        className={`sticky top-0 z-30 bg-bg transition-colors duration-300 ${scrolled ? 'border-b border-line' : 'border-b border-transparent'
          }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 lg:px-6">
          <Link to="/" aria-label="Color Universe home" className="shrink-0 rounded-control focus-ring">
            <Logo showWordmark={false} className="min-[360px]:hidden" />
            <Logo showWordmark className="hidden min-[360px]:inline-flex" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {PRIMARY_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onMouseEnter={() => schedulePrefetch(item.to, 80)}
                onMouseLeave={() => cancelPrefetch(item.to)}
                onFocus={() => schedulePrefetch(item.to, 80)}
                onBlur={() => cancelPrefetch(item.to)}
                onTouchStart={() => prefetchRoute(item.to)}
                className={({ isActive }) =>
                  `rounded text-sm transition-colors focus-ring ${isActive
                    ? 'font-semibold text-ink underline underline-offset-8 decoration-2'
                    : 'font-medium text-ink-muted hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              data-testid="cmd-k-trigger"
              className="inline-flex min-h-11 items-center gap-2 rounded-chip border border-line bg-surface px-3.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-ring"
            >
              <span>Search</span>
              <kbd aria-hidden="true" className="hidden font-mono text-xs text-ink sm:inline">⌘K</kbd>
            </button>

            <ThemeSwitch theme={theme} onToggle={toggleTheme} />

            <button
              type="button"
              onClick={handleStartWithColor}
              className="hidden min-h-11 items-center rounded-chip bg-ink px-4 text-xs font-semibold text-bg transition-colors focus-ring md:inline-flex"
            >
              Start with a color
            </button>

            <button
              type="button"
              aria-expanded={menuOpen}
              aria-label="Open menu"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap rounded-chip border border-line bg-surface px-3.5 font-mono text-xs font-medium text-ink focus-ring md:hidden"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-line bg-bg px-4 py-6 md:hidden">
            <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-2">
              {PRIMARY_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center rounded-control border border-line bg-surface px-4 text-base font-medium text-ink focus-ring"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <button
              type="button"
              onClick={handleStartWithColor}
              className="mt-4 min-h-12 w-full rounded-chip bg-ink px-4 text-sm font-semibold text-bg focus-ring"
            >
              Start with a color
            </button>
          </div>
        )}
      </header>

      <main id="main" className="flex-1 overflow-x-clip">
        {offline && (
          <div role="status" className="border-b border-line bg-surface-2 px-4 py-2 text-center text-xs font-medium text-ink">
            You are offline. Browsing still works.
          </div>
        )}
        {children}
      </main>

      <footer className="mt-8 border-t border-line bg-surface transition-colors duration-300 lg:mt-12">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <Logo showWordmark variant="footer" />
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            {PRIMARY_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="hover:text-ink hover:underline focus-ring rounded">
                {item.label}
              </Link>
            ))}
          </nav>
          <span>© Color Universe</span>
        </div>
      </footer>

      <CommandPalette />
      <CompareTray />
      <ShortcutSheet />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-4 z-50 flex items-center gap-2.5 rounded-control border border-line bg-surface px-3.5 py-2.5 text-xs text-ink shadow-sm"
        >
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-[4px] border border-line"
            style={{ backgroundColor: toast.hex }}
          />
          <span className="font-medium">{toast.onUndo ? toast.label : 'Copied'}</span>
          <span className="font-mono text-ink-muted">{toast.text}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={toast.onUndo}
              className="ml-1 rounded border border-line bg-surface-2 px-2 py-0.5 font-semibold text-ink hover:underline focus-ring"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

Layout.propTypes = {
  children: PropTypes.node.isRequired,
};
