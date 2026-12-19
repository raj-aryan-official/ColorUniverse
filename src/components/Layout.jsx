import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { JellyNavSkin } from './JellyNavSkin';
import { Logo } from './Logo';
import { SearchButton } from './SearchButton';
import { ThemeSwitch } from './ThemeSwitch';
import { CompareTray } from './CompareTray';
import { ShortcutSheet } from './ShortcutSheet';
import { useAppStore } from '../store/useAppStore';
import { cancelPrefetch, prefetchRoute, schedulePrefetch } from '../lib/routePrefetch';

const CommandPalette = lazy(() =>
  import('./CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

const PRIMARY_LINKS = [
  { to: '/colors', label: 'Colors' },
  { to: '/packs', label: 'Packs' },
  { to: '/tools', label: 'Tools' },
  { to: '/studio', label: 'Studio' },
];

export function Layout({ children }) {
  const location = useLocation();
  const { theme, toggleTheme, toast, cmdOpen, setCmdOpen, siteAnnouncement, reduceMotion } = useAppStore();
  const [offline, setOffline] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef(null);
  const searchBtnRef = useRef(null);

  useEffect(() => {
    setOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
  }, []);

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
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const desktop = window.matchMedia('(min-width:700px)');
    const closeOnResize = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener('change', closeOnResize);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      desktop.removeEventListener('change', closeOnResize);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (cmdOpen) setMenuOpen(false);
  }, [cmdOpen]);

  // A shared spring response also covers dynamically loaded pages and keyboard presses.
  const press = e => {
    if (reduceMotion) return;
    const el = e.target.closest('button, a, summary, [role="tab"]');
    if (!el || el.matches(':disabled, [aria-disabled="true"], .j-baby, .j-stop button, .j-actions a, .j-utility button')) return;
    if (el.clientWidth > 500) return;
    el.animate([{scale:'1'}, {scale:'.955 .89',offset:.22}, {scale:'1.025 1.04',offset:.60}, {scale:'1'}],
      {duration:330, easing:'ease-out'});
  };

  // Global Cmd/Ctrl+K and '/' shortcut to open Search
  useEffect(() => {
    const onGlobalKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
        return;
      }
      const el = document.activeElement;
      const inInput = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (e.key === '/' && !inInput && !cmdOpen) {
        e.preventDefault();
        setCmdOpen(true);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [cmdOpen, setCmdOpen]);

  const prefetchSearch = () => {
    import('./CommandPalette').catch(() => {});
  };

  return (
    <div onClickCapture={press} className="j-universe flex min-h-screen flex-col bg-bg text-ink transition-colors duration-300">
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
        inert={cmdOpen}
        className={`sticky top-0 z-30 bg-bg transition-all duration-200 ${
          scrolled ? 'border-b border-line' : 'border-b border-transparent'
        }`}
      >
        <JellyNavSkin reduced={reduceMotion} />
        <div
          className={`mx-auto flex w-full max-w-[1280px] items-center justify-between gap-2 px-4 transition-[height] duration-200 min-[700px]:grid min-[700px]:grid-cols-[1fr_auto_1fr] min-[700px]:gap-4 lg:px-6 ${
            scrolled ? 'h-12' : 'h-14'
          }`}
        >
          <Link to="/" onClick={() => setMenuOpen(false)} aria-label="Color Universe home" className="justify-self-start shrink-0 rounded-control focus-ring">
            <Logo showWordmark={false} className="min-[360px]:hidden" />
            <Logo showWordmark className="hidden min-[360px]:inline-flex" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 justify-self-center min-[700px]:flex">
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
                  `rounded text-sm transition-colors focus-ring ${
                    isActive
                      ? 'font-semibold text-ink underline underline-offset-8 decoration-2'
                      : 'font-medium text-ink-muted hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 justify-self-end min-[700px]:gap-3">
            <SearchButton
              buttonRef={searchBtnRef}
              expanded={cmdOpen}
              onClick={() => setCmdOpen(true)}
              onPrefetch={prefetchSearch}
            />

            <ThemeSwitch theme={theme} onToggle={toggleTheme} />

            <button
              type="button"
              ref={menuButton}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? "mobile-navigation" : undefined} aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
              className="cu-mobile-trigger inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[12px] border border-line bg-surface px-3 font-sans text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-2 focus-ring min-[700px]:hidden"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="fixed inset-x-0 top-14 bottom-0 z-40 overflow-y-auto border-t border-line bg-bg px-4 py-6 min-[700px]:hidden">
            <nav id="mobile-navigation" aria-label="Mobile navigation" className="grid grid-cols-1 gap-2">
              {PRIMARY_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center justify-center text-center rounded-control border border-line bg-surface px-4 text-base font-medium text-ink focus-ring"
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main id="main" tabIndex={-1} inert={cmdOpen || menuOpen} className="flex-1 outline-none">
        {offline && (
          <div className="border-b border-line bg-surface-2 px-4 py-2 text-center font-mono text-xs text-ink">
            You are offline. Browsing still works.
          </div>
        )}
        {children}
      </main>

      <footer inert={cmdOpen || menuOpen} className="cu-footer">
        <div className="cu-tide" aria-hidden="true">
          <span className="j-bean"><i /></span>
          <span className="j-bean"><i /></span>
          <span className="j-bean"><i /></span>
        </div>
        <Link className="cu-footer-brand focus-ring" to="/" onClick={() => {
          if (location.pathname === '/') window.scrollTo({top:0,behavior:reduceMotion ? 'instant' : 'smooth'});
        }}>
          <Logo showWordmark variant="footer" markSize={38} />
        </Link>
        <nav aria-label="Footer navigation">
          {[...PRIMARY_LINKS, { to:'/saved', label:'Saved' }].map(item => (
            <NavLink key={item.to} to={item.to} className="focus-ring">{item.label}</NavLink>
          ))}
        </nav>
        <div className="cu-footer-end">
          <span>© Color Universe</span>
          <button type="button" className="focus-ring" onClick={() => {
            document.querySelector('header a')?.focus({preventScroll:true});
            window.scrollTo({top:0,behavior:reduceMotion ? 'instant' : 'smooth'});
          }}>Back to top <span aria-hidden="true">↑</span></button>
        </div>
      </footer>

      {cmdOpen && (
        <Suspense fallback={null}>
          <CommandPalette returnFocusRef={searchBtnRef} />
        </Suspense>
      )}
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
