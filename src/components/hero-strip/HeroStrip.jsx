import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import familiesCatalog from '../../data/familiesCatalog';
import UI_PACKS from '../../data/packsCatalog';
import { readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';
import { buildStripItems } from './stripAtlas';

const FAMILIES = familiesCatalog.families;

export function HeroStrip({ onSelectPrimary }) {
  const navigate = useNavigate();
  const { theme } = useAppStore();
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const items = useMemo(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    return buildStripItems(isMobile ? 24 : 40);
  }, []);

  useEffect(() => {
    let active = true;
    let instance = null;
    const el = mountRef.current;
    if (!el) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    import('./SpectrumStripScene').then(({ createSpectrumStripScene }) => {
      if (!active || !el) return;
      instance = createSpectrumStripScene({
        container: el,
        items,
        initialTheme: theme,
        reduceMotion,
        onHover: (item) => setHovered(item),
        onSelect: (item) => {
          if (item?.to) navigate(item.to);
        },
        onWebGlError: () => setWebglFailed(true),
      });
      sceneRef.current = instance;
    }).catch(() => setWebglFailed(true));

    return () => {
      active = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, navigate]);

  useEffect(() => {
    sceneRef.current?.updateTheme(theme);
  }, [theme]);

  return (
    <section
      aria-label="Spectrum strip hero"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') sceneRef.current?.scrub(-0.04);
        if (e.key === 'ArrowRight') sceneRef.current?.scrub(0.04);
      }}
      className="relative flex min-h-[min(100svh,760px)] flex-col justify-between overflow-hidden bg-bg focus-ring"
    >
      {/* Background Wordmark (real DOM text behind 3D strip) */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <h1
          className="py-3 font-display font-medium tracking-[-0.03em] text-ink"
          style={{ fontSize: 'clamp(4rem, 15.5vw, 15.5rem)', lineHeight: 1.16 }}
        >
          <span className="block md:inline">Color </span>
          <span className="block md:inline">Universe</span>
        </h1>
      </div>

      {/* 3D Canvas or Static Fallback */}
      {webglFailed ? (
        <div className="relative z-10 my-auto flex gap-2 overflow-x-auto px-4 py-8">
          {items.slice(0, 12).map((item) => (
            <Link
              key={item.slug}
              to={item.to}
              className="flex h-40 w-28 shrink-0 flex-col justify-end rounded-[6px] border border-line p-2.5 focus-ring"
              style={{ backgroundColor: item.hex, color: readableOn(item.hex) }}
            >
              <span className="font-display text-sm font-medium">{item.name}</span>
              <span className="font-mono text-xs">{item.hex}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div
          ref={mountRef}
          role="img"
          aria-label="Interactive 3D figure-8 spectrum strip of colors and UI packs. Drag horizontally to scrub or use left and right arrow keys."
          className="relative z-10 flex-1 min-h-[420px] w-full"
        />
      )}

      {/* Visually hidden accessible frame links */}
      <nav aria-label="Spectrum strip frames" className="sr-only">
        {items.map((item, idx) => (
          <Link key={`${item.slug}-${idx}`} to={item.to}>
            {item.name} {item.hex}
          </Link>
        ))}
      </nav>

      {/* Bottom 120px fade into next section + tagline + hovered frame primary control */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[120px]"
        style={{ background: 'linear-gradient(to bottom, transparent, var(--bg))' }}
      />

      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-3 px-4 pb-5 text-center sm:px-6 md:flex-row md:text-left lg:px-8">
        <p className="text-sm font-medium text-ink">
          {FAMILIES.length} colors and {UI_PACKS.length} UI packs. Click one to make it yours.
        </p>

        {hovered && (
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full border border-line"
              style={{ backgroundColor: hovered.hex }}
            />
            <span className="font-display text-sm font-medium text-ink">{hovered.name}</span>
            <span className="font-mono text-xs text-ink-muted">{hovered.hex}</span>
            <button
              type="button"
              onClick={() => onSelectPrimary?.(hovered.hex)}
              className="rounded-chip bg-ink px-2.5 py-1 font-mono text-xs font-semibold text-bg focus-ring"
            >
              Use as primary
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

HeroStrip.propTypes = {
  onSelectPrimary: PropTypes.func,
};
