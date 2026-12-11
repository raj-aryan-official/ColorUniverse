import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { NavToolsMenu } from './NavToolsMenu';
import { CommandPalette } from './CommandPalette';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { MobileTabBar } from './MobileTabBar';
import { SettingsSheet } from './SettingsSheet';
import { useAppStore } from '../store/useAppStore';
import { prefetchRoute } from '../lib/routePrefetch';

const PRIMARY_LINKS = [
  { to: '/colors', label: 'Colors' },
  { to: '/packs', label: 'Packs' },
  { to: '/studio', label: 'Studio' },
  { to: '/space', label: 'Space' },
];

export function Layout({ children }) {
  const { theme, toggleTheme, toast, setCmdOpen } = useAppStore();
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [settingsOpen, setSettingsOpen] = useState(false);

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

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/95">
        <div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
          <Link to="/" className="shrink-0 rounded-control focus-ring">
            <Logo showWordmark={false} className="min-[360px]:hidden" />
            <Logo showWordmark className="hidden min-[360px]:inline-flex" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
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
            <NavToolsMenu />
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              data-testid="cmd-k-trigger"
              className="inline-flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
            >
              <span>Search</span>
              <kbd aria-hidden="true" className="hidden font-mono text-xs text-ink sm:inline">⌘K</kbd>
            </button>
            <ThemeSwitch theme={theme} onToggle={toggleTheme} />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hidden h-10 items-center rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink focus-ring lg:inline-flex"
            >
              Settings
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1 overflow-x-clip pb-20 md:pb-0">
        {offline && (
          <div role="status" className="border-b border-line bg-surface-2 px-4 py-2 text-center text-xs font-medium text-ink">
            You are offline. Browsing still works.
          </div>
        )}
        {children}
      </main>

      <footer className="border-t border-line bg-bg">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-8 px-4 py-10 text-xs text-ink-muted sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-2">
            <Logo showWordmark />
            <p>634 unique colors, de-duplicated from 719 source entries.</p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-ink">Explore</p>
            <ul className="space-y-1.5">
              <li><Link to="/colors" className="hover:underline focus-ring rounded">Colors</Link></li>
              <li><Link to="/packs" className="hover:underline focus-ring rounded">Packs</Link></li>
              <li><Link to="/space" className="hover:underline focus-ring rounded">3D Space</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-ink">Tools</p>
            <ul className="space-y-1.5">
              <li><Link to="/studio" className="hover:underline focus-ring rounded">Studio</Link></li>
              <li><Link to="/generate" className="hover:underline focus-ring rounded">Generator</Link></li>
              <li><Link to="/contrast" className="hover:underline focus-ring rounded">Contrast</Link></li>
              <li><Link to="/doctor" className="hover:underline focus-ring rounded">Palette Doctor</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-ink">About</p>
            <p>Version 5.0</p>
            <a
              href="https://github.com/raj-aryan-official/ColorUniverse"
              target="_blank"
              rel="noreferrer"
              className="inline-block underline hover:text-ink focus-ring rounded"
            >
              Made by Raj Aryan
            </a>
          </div>
        </div>
      </footer>

      <CommandPalette />
      <CompareTray />
      <ShortcutSheet />
      <MobileTabBar onOpenSettings={() => setSettingsOpen(true)} />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex items-center gap-2.5 rounded-control border border-line bg-surface px-3.5 py-2.5 text-xs text-ink shadow-sm md:bottom-5"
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
