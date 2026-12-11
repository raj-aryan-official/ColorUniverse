import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const scrollPositions = new Map();

const ROUTE_META = [
  { match: /^\/$/, title: 'Color Universe — Every color has a place', desc: 'Interactive 3D OKLCH color space, 634 color families, 477 UI packs, and live studio.' },
  { match: /^\/colors$/, title: 'Color Families — Color Universe', desc: 'Browse 634 unique OKLCH color families deduplicated and grouped by hue.' },
  { match: /^\/space$/, title: '3D Space Explorer — Color Universe', desc: 'Explore 634 color families in 3D OKLCH cylinder, RGB cube, and HSL double cone.' },
  { match: /^\/colors\//, title: 'Color Family — Color Universe', desc: 'Inspect 11-step anchored OKLCH scale, 3D hue slice, and copyable formats.' },
  { match: /^\/packs$/, title: 'UI Packs — Color Universe', desc: 'Explore 477 contrast-checked UI palette packs across 12 product archetypes.' },
  { match: /^\/studio/, title: 'Palette Studio — Color Universe', desc: 'Live OKLCH semantic role studio with hue wheel, contrast checker, and 3D preview.' },
  { match: /^\/generate\/image/, title: 'Image to Palette — Color Universe', desc: 'Extract dominant palettes from images locally in your browser.' },
  { match: /^\/generate/, title: 'Palette Generator — Color Universe', desc: 'Generate harmony-aware 5-color palettes with locks, undo/redo, and URL sharing.' },
  { match: /^\/gradient/, title: 'Gradient Maker — Color Universe', desc: 'Build OKLCH-interpolated CSS, Tailwind, and SVG gradients.' },
  { match: /^\/contrast/, title: 'Contrast Checker — Color Universe', desc: 'Check WCAG 2.1 and APCA contrast ratios with one-click lightness fixes.' },
  { match: /^\/convert/, title: 'Color Converter — Color Universe', desc: 'Convert HEX, RGB, HSL, OKLCH, and CSS names with tints, shades, and tones.' },
  { match: /^\/doctor/, title: 'Palette Doctor — Color Universe', desc: 'Audit hex lists and CSS for duplicates, contrast failures, and missing semantic roles.' },
  { match: /^\/learn/, title: 'Learn OKLCH — Color Universe', desc: 'Short interactive guides on Hue, Chroma, Lightness, Contrast, and UI scales.' },
  { match: /^\/saved$/, title: 'Saved Palettes — Color Universe', desc: 'Manage saved custom palettes stored locally in your browser.' },
];

export function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevPathRef = useRef(location.pathname);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    const key = location.key;
    const onScroll = () => {
      scrollPositions.set(key, { x: window.scrollX, y: window.scrollY });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [location.key]);

  useLayoutEffect(() => {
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
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer1);
        clearTimeout(timer2);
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

    const tryFocus = () => {
      const h1 = document.querySelector('main h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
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
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [location.pathname]);

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {announcement}
    </div>
  );
}
