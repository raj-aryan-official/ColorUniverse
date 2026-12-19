import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const scrollPositions = new Map();

const ROUTE_META = [
  { match: /^\/$/, title: 'Color Universe — Find the color. Build the palette. Ship it.', desc: 'Interactive 3D OKLCH color space, 634 color families, 477 UI packs, and live studio.' },
  { match: /^\/colors$/, title: 'Color Families — Color Universe', desc: 'Browse 634 unique OKLCH color families deduplicated and grouped by hue.' },
  { match: /^\/space$/, title: '3D Space Explorer — Color Universe', desc: 'Explore 634 color families in 3D OKLCH cylinder, RGB cube, and HSL double cone.' },
  { match: /^\/colors\//, title: 'Color Family — Color Universe', desc: 'Inspect 11-step anchored OKLCH scale, 3D hue slice, and copyable formats.' },
  { match: /^\/packs$/, title: 'UI Packs — Color Universe', desc: 'Explore 477 contrast-checked UI palette packs across 12 product archetypes.' },
  { match: /^\/packs\//, title: 'Pack Detail — Color Universe', desc: 'Inspect UI pack roles, 11-step scales, live preview, accessibility, and token exports.' },
  { match: /^\/studio/, title: 'Palette Studio — Color Universe', desc: 'Live OKLCH semantic role studio with hue wheel, contrast checker, and 3D preview.' },
  { match: /^\/tools/, title: 'Tools — Color Universe', desc: 'Generate palettes, extract colors from images, build OKLCH gradients, check contrast, convert formats, and audit palettes.' },
  { match: /^\/saved$/, title: 'Saved Palettes — Color Universe', desc: 'Manage saved custom palettes stored locally in your browser.' },
];

export function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevPathRef = useRef(location.pathname);
  const activeKeyRef = useRef(location.key);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    const key = location.key;
    activeKeyRef.current = key;
    const onScroll = () => {
      if (activeKeyRef.current !== key) return;
      scrollPositions.set(key, { x: window.scrollX, y: window.scrollY });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [location.key]);

  useLayoutEffect(() => {
    activeKeyRef.current = location.key;
    const saved = scrollPositions.get(location.key);
    if (navigationType === 'POP' && saved) {
      window.scrollTo({ top: saved.y, left: saved.x, behavior: 'instant' });
      const raf = requestAnimationFrame(() => {
        window.scrollTo({ top: saved.y, left: saved.x, behavior: 'instant' });
      });
      const timer1 = setTimeout(() => {
        window.scrollTo({ top: saved.y, left: saved.x, behavior: 'instant' });
      }, 150);
      const timer2 = setTimeout(() => {
        window.scrollTo({ top: saved.y, left: saved.x, behavior: 'instant' });
      }, 320);
      const timer3 = setTimeout(() => {
        window.scrollTo({ top: saved.y, left: saved.x, behavior: 'instant' });
      }, 460);
      let ro = null;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          window.scrollTo({ top: saved.y, left: saved.x, behavior: 'instant' });
        });
        ro.observe(document.body);
      }
      const stopRo = setTimeout(() => {
        ro?.disconnect();
      }, 800);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer1);
        clearTimeout(timer2);
        clearTimeout(timer3);
        clearTimeout(stopRo);
        ro?.disconnect();
      };
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return undefined;
  }, [location.key, location.pathname, navigationType]);

  useEffect(() => {
    const metaEntry = ROUTE_META.find((r) => r.match.test(location.pathname)) ?? {
      title: 'Page Not Found — Color Universe',
      desc: 'Requested page was not found on Color Universe.',
    };
    document.title = metaEntry.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', metaEntry.desc);

    if (prevPathRef.current === location.pathname) {
      return undefined;
    }
    prevPathRef.current = location.pathname;

    // Lazy routes may need a retry. Never take focus back after interaction.
    let done = false;
    const stop = () => {
      done = true;
      window.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('keydown', stop, true);
    };
    window.addEventListener('pointerdown', stop, true);
    window.addEventListener('keydown', stop, true);
    const tryFocus = () => {
      if (done) return true;
      const h1 = document.querySelector('main h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        stop();
        h1.focus({ preventScroll: true });
        setAnnouncement(`Navigated to ${h1.textContent?.trim() || metaEntry.title}`);
        return true;
      }
      return false;
    };

    const timer1 = setTimeout(() => {
      if (!tryFocus()) {
        setAnnouncement(`Navigated to ${metaEntry.title}`);
      }
    }, 180);
    const timer2 = setTimeout(() => {
      tryFocus();
    }, 400);
    const timer3 = setTimeout(() => {
      tryFocus();
      stop();
    }, 750);
    return () => {
      stop();
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [location.pathname]);

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {announcement}
    </div>
  );
}
