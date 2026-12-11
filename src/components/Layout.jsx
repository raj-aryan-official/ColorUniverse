import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { CommandPalette } from './CommandPalette';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { MobileTabBar } from './MobileTabBar';
import { useAppStore } from '../store/useAppStore';
import { prefetchRoute } from '../lib/routePrefetch';

const PRIMARY_LINKS = [
  { to: '/colors', label: 'Colors' },
  { to: '/packs', label: 'Packs' },
  { to: '/studio', label: 'Studio' },
  { to: '/tools', label: 'Tools' },
];

const FORMATS = ['hex', 'rgb', 'hsl', 'oklch'];

export function Layout({ children }) {
  const { theme, toggleTheme, toast, setCmdOpen, copyFormat, setCopyFormat, savedPacks } = useAppStore();
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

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

  const savedCount = savedPacks?.length || 0;

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex h-[52px] w-full max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5 lg:h-14">
          <div className="flex items-center gap-6">
            <Link to="/" aria-label="Color Universe home" className="shrink-0 rounded-control focus-ring">
              <Logo showWordmark={false} className="min-[360px]:hidden" />
              <Logo showWordmark className="hidden min-[360px]:inline-flex" />
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
              {PRIMARY_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={() => prefetchRoute(item.to)}
                  onFocus={() => prefetchRoute(item.to)}
                  className={({ isActive }) =>
                    `nav-link-line rounded text-sm transition-colors focus-ring ${
                      isActive ? 'font-semibold text-ink' : 'font-medium text-ink-muted hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              data-testid="cmd-k-trigger"
              className="inline-flex h-10 min-w-11 items-center gap-2 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
            >
              <span>Search</span>
              <kbd aria-hidden="true" className="hidden font-mono text-xs text-ink sm:inline">⌘K</kbd>
            </button>

            <div
              role="group"
              aria-label="Copy format"
              className="hidden items-center rounded-control border border-line bg-surface p-0.5 lg:inline-flex"
            >
              {FORMATS.map((fmt) => {
                const active = copyFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCopyFormat(fmt)}
                    className={`rounded-[6px] px-2 py-1 font-mono text-xs font-medium transition-colors focus-ring ${
                      active ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {fmt.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <Link
              to="/saved"
              onMouseEnter={() => prefetchRoute('/saved')}
              className="hidden h-10 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink focus-ring lg:inline-flex"
            >
              <span>Saved</span>
              {savedCount > 0 && (
                <span className="rounded-chip bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink">
                  {savedCount}
                </span>
              )}
            </Link>

            <ThemeSwitch theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </header>

      <main id="main" className="flex-1 overflow-x-clip pb-16 lg:pb-0">
        {offline && (
          <div role="status" className="border-b border-line bg-surface-2 px-4 py-2 text-center text-xs font-medium text-ink">
            You are offline. Browsing still works.
          </div>
        )}
        {children}
      </main>

      <footer className="mx-auto w-full max-w-[1440px] px-3 pb-3 pt-0 sm:px-5">
        <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 text-xs text-ink-muted md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <Logo showWordmark />
            <span>634 unique colors, de-duplicated from 719 source entries.</span>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4">
            <Link to="/colors" className="hover:text-ink hover:underline focus-ring rounded">Colors</Link>
            <Link to="/packs" className="hover:text-ink hover:underline focus-ring rounded">Packs</Link>
            <Link to="/studio" className="hover:text-ink hover:underline focus-ring rounded">Studio</Link>
            <Link to="/tools" className="hover:text-ink hover:underline focus-ring rounded">Tools</Link>
            <Link to="/space" className="hover:text-ink hover:underline focus-ring rounded">Space</Link>
            <Link to="/saved" className="hover:text-ink hover:underline focus-ring rounded">Saved</Link>
            <a
              href="https://github.com/raj-aryan-official/ColorUniverse"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-ink focus-ring rounded"
            >
              Made by Raj Aryan
            </a>
          </nav>
        </div>
      </footer>

      <CommandPalette />
      <CompareTray />
      <ShortcutSheet />
      <MobileTabBar />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 right-4 z-50 flex items-center gap-2.5 rounded-control border border-line bg-surface px-3.5 py-2.5 text-xs text-ink shadow-sm lg:bottom-5"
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
