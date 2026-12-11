import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { CommandPalette } from './CommandPalette';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { MobileTabBar } from './MobileTabBar';
import { SettingsSheet } from './SettingsSheet';
import { useAppStore } from '../store/useAppStore';
import { prefetchRoute } from '../lib/routePrefetch';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/colors', label: 'Colors' },
  { to: '/space', label: 'Space' },
  { to: '/packs', label: 'Packs' },
  { to: '/studio', label: 'Studio' },
  { to: '/generate', label: 'Generate' },
  { to: '/generate/image', label: 'Image' },
  { to: '/gradient', label: 'Gradient' },
  { to: '/contrast', label: 'Contrast' },
  { to: '/convert', label: 'Convert' },
  { to: '/doctor', label: 'Doctor' },
  { to: '/learn', label: 'Learn' },
  { to: '/saved', label: 'Saved' },
];

const COPY_FORMATS = [
  { value: 'hex', label: 'HEX' },
  { value: 'rgb', label: 'RGB' },
  { value: 'hsl', label: 'HSL' },
  { value: 'oklch', label: 'OKLCH' },
];

export function Layout({ children }) {
  const { theme, toggleTheme, copyFormat, setCopyFormat, toast, setCmdOpen } = useAppStore();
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
        <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/" className="shrink-0 rounded-control focus-ring">
              <Logo />
            </Link>

            <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-4 sm:gap-5">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onMouseEnter={() => prefetchRoute(item.to)}
                  onFocus={() => prefetchRoute(item.to)}
                  className={({ isActive }) =>
                    `nav-link-line text-sm transition-colors focus-ring rounded ${
                      isActive ? 'font-semibold text-ink' : 'font-medium text-ink-muted hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              data-testid="cmd-k-trigger"
              className="inline-flex h-9 items-center gap-2 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
            >
              <span>Search</span>
              <kbd aria-hidden="true" className="font-mono text-xs text-ink">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex h-9 items-center rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
            >
              Settings
            </button>
            <label className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-xs text-ink-muted">
              <span>Format</span>
              <select
                value={copyFormat}
                onChange={(e) => setCopyFormat(e.target.value)}
                aria-label="Global copy format"
                className="bg-transparent font-mono text-xs font-semibold text-ink focus:outline-none"
              >
                {COPY_FORMATS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>

            <ThemeSwitch theme={theme} onToggle={toggleTheme} />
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
        <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <Logo showWordmark />
            <p>
              OKLCH color space reference: 634 unique families, plus 477 contrast-checked UI packs. v4.0 ·{' '}
              <a
                href="https://github.com/raj-aryan-official/ColorUniverse"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-ink focus-ring rounded"
              >
                Made by Raj Aryan
              </a>
            </p>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap gap-5 text-ink">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onMouseEnter={() => prefetchRoute(item.to)}
                onFocus={() => prefetchRoute(item.to)}
                className="hover:underline focus-ring rounded"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>

      <CommandPalette />
      <CompareTray />
      <ShortcutSheet />
      <MobileTabBar />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-control border border-line bg-surface px-3.5 py-2.5 text-xs text-ink shadow-sm"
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
