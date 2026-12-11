import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { CommandPalette } from './CommandPalette';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { useAppStore } from '../store/useAppStore';
import { prefetchRoute } from '../lib/routePrefetch';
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
  const { theme, toggleTheme, toast } = useAppStore();
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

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
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg"
      >
        Skip to main content
      </a>

      <div className="sticky top-3 z-30 mx-auto w-full max-w-[1440px] px-3">
        <header className="rounded-full border border-line bg-surface">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-5">
            <Link to="/" aria-label="Color Universe home" className="shrink-0 rounded-control focus-ring">
              <Logo showWordmark={false} className="min-[360px]:hidden" />
              <Logo showWordmark className="hidden min-[360px]:inline-flex" />
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
              {PRIMARY_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={() => prefetchRoute(item.to)}
                  onFocus={() => prefetchRoute(item.to)}
                  className={({ isActive }) =>
                    `rounded text-sm transition-colors focus-ring ${
                      isActive ? 'font-semibold text-ink underline underline-offset-8 decoration-2' : 'font-medium text-ink-muted hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <ThemeSwitch theme={theme} onToggle={toggleTheme} />

              <button
                type="button"
                onClick={handleStartWithColor}
                className="hidden min-h-10 items-center rounded-full bg-ink px-4 text-xs font-semibold text-bg focus-ring md:inline-flex"
              >
                Start with a color
              </button>

              <button
                type="button"
                aria-expanded={menuOpen}
                aria-label="Open menu"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex h-11 min-w-11 items-center justify-center rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs font-medium text-ink focus-ring md:hidden"
              >
                {menuOpen ? 'Close' : 'Menu'}
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="rounded-b-[20px] border-t border-line bg-surface px-4 py-4 md:hidden">
              <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
                {PRIMARY_LINKS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control border border-line bg-surface-2 px-3 text-sm font-medium text-ink focus-ring"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <button
                type="button"
                onClick={handleStartWithColor}
                className="mt-3 min-h-11 w-full rounded-full bg-ink px-4 text-xs font-semibold text-bg focus-ring"
              >
                Start with a color
              </button>
            </div>
          )}
        </header>
      </div>

      <main id="main" className="flex-1 overflow-x-clip">
        {offline && (
          <div role="status" className="border-b border-line bg-surface-2 px-4 py-2 text-center text-xs font-medium text-ink">
            You are offline. Browsing still works.
          </div>
        )}
        {children}
      </main>

      <footer className="mt-8 overflow-hidden border-t border-line bg-surface lg:mt-12">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 pt-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <Logo showWordmark />
            <span>© Color Universe</span>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            {PRIMARY_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="hover:text-ink hover:underline focus-ring rounded">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div aria-hidden="true" className="mt-6 w-full overflow-hidden px-2">
          <p
            className="wordmark-bleed select-none whitespace-nowrap text-center font-display font-medium leading-[0.82] tracking-[-0.04em] text-transparent"
            style={{
              fontSize: 'clamp(3.1rem, 12.8vw, 13.5rem)',
              marginBottom: '-0.12em',
              backgroundImage: 'linear-gradient(90deg, var(--accent), #E63946, #0E857B, var(--accent))',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
            }}
          >
            Color Universe
          </p>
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
