import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { CommandPalette } from './CommandPalette';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { useAppStore } from '../store/useAppStore';
import { prefetchRoute } from '../lib/routePrefetch';

const PRIMARY_LINKS = [
  { to: '/colors', label: 'Colors' },
  { to: '/packs', label: 'Packs' },
  { to: '/studio', label: 'Studio' },
];

const FORMATS = ['hex', 'rgb', 'hsl', 'oklch'];

export function Layout({ children }) {
  const { theme, toggleTheme, toast, copyFormat, setCopyFormat } = useAppStore();
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [menuOpen, setMenuOpen] = useState(false);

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
                    `nav-link-line rounded text-sm transition-colors focus-ring ${
                      isActive ? 'font-semibold text-ink' : 'font-medium text-ink-muted hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Copy format"
                className="hidden items-center rounded-chip border border-line bg-surface-2 p-0.5 lg:inline-flex"
              >
                {FORMATS.map((fmt) => {
                  const active = copyFormat === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCopyFormat(fmt)}
                      className={`rounded-chip px-2 py-1 font-mono text-xs font-medium transition-colors focus-ring ${
                        active ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {fmt.toUpperCase()}
                    </button>
                  );
                })}
              </div>

              <ThemeSwitch theme={theme} onToggle={toggleTheme} />

              <Link
                to="/studio"
                className="hidden min-h-10 items-center rounded-full bg-ink px-4 text-xs font-semibold text-bg focus-ring md:inline-flex"
              >
                Open studio
              </Link>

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
                {[...PRIMARY_LINKS, { to: '/tools', label: 'Tools' }, { to: '/space', label: 'Space' }, { to: '/saved', label: 'Saved' }].map((item) => (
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
              <div role="group" aria-label="Copy format mobile" className="mt-3 grid grid-cols-4 gap-2">
                {FORMATS.map((fmt) => {
                  const active = copyFormat === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCopyFormat(fmt)}
                      className={`min-h-11 rounded-control border font-mono text-xs font-semibold focus-ring ${
                        active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                      }`}
                    >
                      {fmt.toUpperCase()}
                    </button>
                  );
                })}
              </div>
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
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 px-4 pt-10 text-xs text-ink-muted sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-2">
            <Logo showWordmark />
            <p>634 unique colors, de-duplicated from 719 source entries.</p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-ink">Explore</p>
            <ul className="space-y-1.5">
              <li><Link to="/colors" className="hover:underline focus-ring rounded">Colors</Link></li>
              <li><Link to="/packs" className="hover:underline focus-ring rounded">Packs</Link></li>
              <li><Link to="/space" className="hover:underline focus-ring rounded">Space</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-ink">Tools</p>
            <ul className="space-y-1.5">
              <li><Link to="/studio" className="hover:underline focus-ring rounded">Studio</Link></li>
              <li><Link to="/tools/generate" className="hover:underline focus-ring rounded">Generate</Link></li>
              <li><Link to="/tools/contrast" className="hover:underline focus-ring rounded">Contrast</Link></li>
              <li><Link to="/tools/doctor" className="hover:underline focus-ring rounded">Doctor</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-ink">About</p>
            <ul className="space-y-1.5">
              <li><Link to="/saved" className="hover:underline focus-ring rounded">Saved</Link></li>
              <li>
                <a
                  href="https://github.com/raj-aryan-official/ColorUniverse"
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-ink focus-ring rounded"
                >
                  Made by Raj Aryan
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div aria-hidden="true" className="mt-8 w-full overflow-hidden px-2">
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
