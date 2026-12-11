import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { TOOL_LINKS, prefetchRoute } from '../lib/routePrefetch';

export function NavToolsMenu() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const wrapRef = useRef(null);
  const firstLinkRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || (e.key === 'Enter' && !open)) {
            e.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => firstLinkRef.current?.focus());
          }
        }}
        className="nav-link-line inline-flex items-center gap-1 rounded text-sm font-medium text-ink-muted hover:text-ink focus-ring"
      >
        <span>Tools</span>
        <span aria-hidden="true" className="font-mono text-xs">{open ? '-' : '+'}</span>
      </button>

      {open && (
        <div
          role="region"
          aria-label="Tools menu"
          className="absolute left-1/2 top-full z-50 mt-2 w-[460px] -translate-x-1/2 rounded-card border border-line bg-surface p-3 shadow-xl"
        >
          <div className="grid grid-cols-2 gap-2">
            {TOOL_LINKS.map((item, idx) => (
              <Link
                key={item.to}
                ref={idx === 0 ? firstLinkRef : undefined}
                to={item.to}
                onMouseEnter={() => prefetchRoute(item.to)}
                onFocus={() => prefetchRoute(item.to)}
                onClick={() => setOpen(false)}
                className="rounded-control border border-transparent p-2.5 transition-colors hover:border-line hover:bg-surface-2 focus-ring"
              >
                <p className="text-xs font-semibold text-ink">{item.label}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
