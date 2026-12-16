import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import familiesCatalog from '../../data/familiesCatalog';
import { isValidHex, normalizeHex } from '../../lib/color';
import { drawRandomFamily } from '../../lib/shuffleBag';
import { useAppStore } from '../../store/useAppStore';
import { STILL_PLACEHOLDERS } from './stillPlaceholders';

const FAMILIES = familiesCatalog.families;

const SWATCH_RAIL = [
  FAMILIES.find((f) => f.group === 'Reds'),
  FAMILIES.find((f) => f.group === 'Oranges'),
  FAMILIES.find((f) => f.group === 'Yellows'),
  FAMILIES.find((f) => f.group === 'Greens'),
  FAMILIES.find((f) => f.group === 'Teals'),
  FAMILIES.find((f) => f.group === 'Blues'),
  FAMILIES.find((f) => f.group === 'Violets'),
  FAMILIES.find((f) => f.group === 'Pinks'),
].filter(Boolean);

// Keep WebGL scene alive for 60s across Home route switches so returning is instant
let cachedScene = null;

function HeroStillPlaceholder({ theme, visible, grey }) {
  const isDark = theme === 'dark';
  const bgUrl = isDark ? STILL_PLACEHOLDERS['still-dark'] : STILL_PLACEHOLDERS['still-light'];
  const srcDesktop = isDark ? '/still-dark.webp' : '/still-light.webp';
  const srcPortrait = isDark ? '/still-dark-portrait.webp' : '/still-light-portrait.webp';

  return (
    <div
      data-testid="still-life-fallback"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${visible ? 'opacity-100' : 'opacity-0'}`}
      style={{
        backgroundImage: `url(${bgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        filter: grey ? 'grayscale(1)' : undefined,
      }}
    >
      <picture>
        <source media="(max-width: 767px)" srcSet={srcPortrait} />
        <img
          src={srcDesktop}
          alt=""
          width={1600}
          height={1000}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </picture>
    </div>
  );
}

HeroStillPlaceholder.propTypes = {
  theme: PropTypes.string.isRequired,
  visible: PropTypes.bool.isRequired,
  grey: PropTypes.bool,
};

export function HeroStillLifeV11({ heroRef, autoState, isDraggingRef }) {
  const { sitePrimary, siteSource, siteColor, setSitePrimary, theme, reduceMotion, lensMode: mode, setLensMode: setMode } = useAppStore();
  const isGrey = mode === 'grey';
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const modeBtnsRef = useRef([]);
  const [webglFailed, setWebglFailed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [stillRemoved, setStillRemoved] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(sitePrimary);
  const [hexErr, setHexErr] = useState('');
  const [sceneAnnounce, setSceneAnnounce] = useState('');
  const [captionVisible, setCaptionVisible] = useState(true);
  const [displayName, setDisplayName] = useState('');

  const activeFamily = useMemo(
    () => FAMILIES.find((f) => f.hex.toUpperCase() === sitePrimary.toUpperCase()),
    [sitePrimary],
  );
  const resolvedName = activeFamily?.name || siteColor?.name || sitePrimary;

  useEffect(() => {
    setCaptionVisible(false);
    const id = setTimeout(() => {
      setDisplayName(resolvedName);
      setCaptionVisible(true);
      if (siteSource === 'auto') {
        setSceneAnnounce(`Color changed to ${resolvedName}`);
      }
    }, reduceMotion ? 0 : 200);
    return () => clearTimeout(id);
  }, [resolvedName, siteSource, reduceMotion]);

  useEffect(() => {
    let active = true;
    const el = mountRef.current;
    if (!el) return undefined;

    if (cachedScene) {
      clearTimeout(cachedScene.disposeTimer);
      cachedScene.disposeTimer = null;
      while (cachedScene.host.firstChild) {
        el.appendChild(cachedScene.host.firstChild);
      }
      sceneRef.current = cachedScene.instance;
      cachedScene.instance.updatePrimary(sitePrimary);
      cachedScene.instance.updateTheme(theme);
      cachedScene.instance.setMode(mode);
      setSceneReady(true);
      setStillRemoved(true);
    } else {
      const loadScene = () => {
        import('./StillLifeScene')
          .then(({ createStillLifeScene }) => {
            if (!active || !el) return;
            const instance = createStillLifeScene({
              container: el,
              initialPrimary: sitePrimary,
              initialTheme: theme,
              initialMode: mode,
              reduceMotion,
              onWebGlError: () => setWebglFailed(true),
            });
            sceneRef.current = instance;
            requestAnimationFrame(() => {
              if (!active) return;
              setSceneReady(true);
            });
          })
          .catch(() => setWebglFailed(true));
      };

      let idleId = 0;
      let rafId = 0;
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(loadScene, { timeout: 600 });
      } else {
        rafId = requestAnimationFrame(loadScene);
      }

      return () => {
        active = false;
        if (idleId && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
        if (rafId) cancelAnimationFrame(rafId);
        if (sceneRef.current && el.firstChild) {
          const holder = document.createElement('div');
          while (el.firstChild) holder.appendChild(el.firstChild);
          const inst = sceneRef.current;
          cachedScene = {
            host: holder,
            instance: inst,
            disposeTimer: setTimeout(() => {
              inst.dispose();
              cachedScene = null;
            }, 60000),
          };
          sceneRef.current = null;
        }
      };
    }

    return () => {
      active = false;
      if (sceneRef.current && el.firstChild) {
        const holder = document.createElement('div');
        while (el.firstChild) holder.appendChild(el.firstChild);
        const inst = sceneRef.current;
        cachedScene = {
          host: holder,
          instance: inst,
          disposeTimer: setTimeout(() => {
            inst.dispose();
            cachedScene = null;
          }, 60000),
        };
        sceneRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.updatePrimary(sitePrimary, {
      durationMs: siteSource === 'auto' ? 900 : 400,
    });
  }, [sitePrimary, siteSource]);

  const prevThemeRef = useRef(theme);
  useEffect(() => {
    sceneRef.current?.updateTheme(theme);
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      autoState?.notifyInteraction?.();
    }
  }, [theme, autoState]);

  useEffect(() => {
    sceneRef.current?.setMode(mode);
  }, [mode]);

  const pickSwatch = useCallback(
    (hex, name, source = 'picker') => {
      setSitePrimary(hex, source);
      setHexDraft(hex);
      setSceneAnnounce(`Scene color is now ${name || hex}`);
      autoState?.notifyInteraction?.();
    },
    [setSitePrimary, autoState],
  );

  const handleRandom = useCallback(() => {
    const pick = drawRandomFamily(sitePrimary);
    pickSwatch(pick.hex, pick.name, 'random');
  }, [sitePrimary, pickSwatch]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'r' && e.key !== 'R') return;
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) {
        return;
      }
      handleRandom();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRandom]);

  const colorTransitionDuration = siteSource === 'auto' ? '900ms' : '400ms';

  return (
    <section ref={heroRef} aria-label="Still life hero" className="mx-auto w-full max-w-[1280px] px-4 pt-4 lg:px-6">
      <div aria-live="polite" className="sr-only">
        {sceneAnnounce}
      </div>

      <div
        onPointerDown={() => {
          if (isDraggingRef) isDraggingRef.current = true;
          autoState?.notifyInteraction?.();
        }}
        onPointerUp={() => {
          if (isDraggingRef) isDraggingRef.current = false;
        }}
        onPointerCancel={() => {
          if (isDraggingRef) isDraggingRef.current = false;
        }}
        onPointerEnter={() => {
          import('./StillLifeScene').catch(() => {});
        }}
        className="relative flex h-[clamp(620px,86svh,800px)] flex-col overflow-hidden rounded-[24px] border border-line bg-surface"
      >
        {/* Real 3D still image until live WebGL canvas fades in */}
        {(webglFailed || !stillRemoved) && (
          <HeroStillPlaceholder theme={theme} visible={webglFailed || !sceneReady} grey={isGrey} />
        )}
        {!webglFailed && (
          <div
            ref={mountRef}
            role="img"
            aria-label="A studio still life of six objects. A lens turns the grey scene into color."
            onTransitionEnd={() => {
              if (sceneReady) setStillRemoved(true);
            }}
            className={`absolute inset-0 h-full w-full ${
              sceneReady ? 'opacity-100' : 'opacity-0'
            } ${reduceMotion ? 'transition-opacity duration-[120ms]' : 'transition-opacity duration-[300ms]'}`}
          />
        )}

        {/* Subtle directional contrast scrim behind typography */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 sm:hidden"
          style={{
            background: isGrey
              ? `linear-gradient(180deg, ${theme === 'dark' ? '#141414' : '#F4F4F4'} 0%, ${theme === 'dark' ? 'rgba(20,20,20,0.78)' : 'rgba(244,244,244,0.78)'} 46%, transparent 76%)`
              : 'linear-gradient(180deg, var(--bg) 0%, color-mix(in srgb, var(--bg) 78%, transparent) 46%, transparent 76%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden sm:block"
          style={{
            background: isGrey
              ? `linear-gradient(90deg, ${theme === 'dark' ? '#141414' : '#F4F4F4'} 0%, ${theme === 'dark' ? 'rgba(20,20,20,0.72)' : 'rgba(244,244,244,0.72)'} 36%, transparent 66%)`
              : 'linear-gradient(90deg, var(--bg) 0%, color-mix(in srgb, var(--bg) 72%, transparent) 36%, transparent 66%)',
          }}
        />

        {/* Left headline & actions */}
        <div className="relative z-10 max-w-xl space-y-4 px-5 pt-6 sm:my-auto sm:px-8 sm:pt-0">
          <h1
            className="py-1 font-display font-medium tracking-[-0.03em] text-ink max-w-[11ch]"
            style={{ fontSize: 'clamp(2.6rem, 6vw, 5.4rem)', lineHeight: 1.08 }}
          >
            Color is what they{' '}
            <span
              style={{
                color: isGrey ? 'var(--ink)' : 'var(--p-ui)',
                transitionProperty: 'color',
                transitionDuration: colorTransitionDuration,
                transitionTimingFunction: 'cubic-bezier(.65,0,.25,1)',
              }}
            >
              remember.
            </span>
          </h1>

          <p className="max-w-[46ch] text-base leading-[1.55] text-ink sm:text-lg">
            Same objects. Same light. Only the color changes. Move across the scene to see what a color does to it.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to={`/studio?p=${encodeURIComponent(sitePrimary.slice(1))}`}
              className="inline-flex h-[52px] items-center justify-center rounded-chip px-6 text-sm font-semibold focus-ring"
              style={{
                backgroundColor: isGrey ? 'var(--ink)' : 'var(--p-ui)',
                color: isGrey ? 'var(--bg)' : 'var(--p-ui-ink)',
                transitionProperty: 'background-color, color',
                transitionDuration: colorTransitionDuration,
                transitionTimingFunction: 'cubic-bezier(.65,0,.25,1)',
              }}
            >
              Open studio
            </Link>
            <Link
              to="/colors"
              className="inline-flex h-[52px] items-center justify-center rounded-chip border border-line-strong bg-surface px-6 text-sm font-semibold text-ink focus-ring"
            >
              Browse colors
            </Link>
          </div>
        </div>

        {/* Bottom bar: Swatch Rail + Lens/Grey/Color */}
        <div className="cu-rail-enter relative z-10 mt-auto flex flex-col gap-3 border-t border-line bg-surface/95 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Scene color swatches">
              {SWATCH_RAIL.map((fam) => {
                const selected = fam.hex.toUpperCase() === sitePrimary.toUpperCase();
                return (
                  <button
                    key={fam.slug}
                    type="button"
                    aria-label={fam.name}
                    aria-pressed={selected}
                    onClick={() => pickSwatch(fam.hex, fam.name)}
                    className={`h-10 w-10 rounded-full border transition-transform hover:scale-105 focus-ring sm:h-11 sm:w-11 ${
                      selected ? 'border-ink ring-2 ring-ink' : 'border-line'
                    }`}
                    style={{ backgroundColor: fam.hex }}
                  />
                );
              })}

              <button
                type="button"
                onClick={handleRandom}
                className="min-h-10 rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs text-ink focus-ring"
              >
                Random
              </button>

              <button
                type="button"
                onClick={() => setCustomOpen((o) => !o)}
                className="min-h-10 rounded-chip border border-line bg-surface-2 px-3 font-mono text-xs text-ink focus-ring"
              >
                Your color
              </button>

              {customOpen && (
                <input
                  type="text"
                  aria-label="Custom scene hex"
                  value={hexDraft}
                  onChange={(e) => {
                    setHexDraft(e.target.value);
                    setHexErr('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (isValidHex(hexDraft)) {
                        pickSwatch(normalizeHex(hexDraft), normalizeHex(hexDraft));
                        setCustomOpen(false);
                      } else {
                        setHexErr('Use 3 or 6 hex digits');
                      }
                    }
                  }}
                  className="h-10 w-28 rounded-control border border-line bg-surface-2 px-2.5 font-mono text-xs text-ink focus-ring"
                />
              )}
            </div>

            <div className="flex min-h-[22px] flex-wrap items-center gap-3">
              <span
                className={`inline-block min-w-[140px] font-sans text-[14px] font-medium text-ink transition-opacity ${
                  captionVisible ? 'opacity-100 duration-300' : 'opacity-0 duration-200'
                }`}
              >
                {displayName || resolvedName}
              </span>
              {hexErr && <span className="font-mono text-xs text-red-600">{hexErr}</span>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            {autoState && (
              <button
                type="button"
                role="switch"
                aria-checked={autoState.autoEnabled}
                onClick={() => autoState.setAutoEnabled((v) => !v)}
                className={`min-h-10 rounded-chip border px-3.5 font-sans text-[14px] font-medium focus-ring ${
                  autoState.autoEnabled
                    ? 'border-ink bg-ink text-bg'
                    : 'border-line bg-surface-2 text-ink-muted hover:text-ink'
                }`}
              >
                Auto
              </button>
            )}

            <div
              role="group"
              aria-label="Lens display mode"
              onKeyDown={(e) => {
                const order = ['lens', 'grey', 'color'];
                const curIdx = order.indexOf(mode);
                let nextIdx = -1;
                if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % order.length;
                else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + order.length) % order.length;
                else if (e.key === 'Home') nextIdx = 0;
                else if (e.key === 'End') nextIdx = order.length - 1;
                if (nextIdx >= 0) {
                  e.preventDefault();
                  setMode(order[nextIdx]);
                  autoState?.notifyInteraction?.();
                  modeBtnsRef.current[nextIdx]?.focus();
                }
              }}
              className="inline-flex w-fit shrink-0 rounded-chip border border-line bg-surface-2 p-0.5"
            >
              {[
                ['lens', 'Lens'],
                ['grey', 'Grey'],
                ['color', 'Color'],
              ].map(([id, label], idx) => (
                <button
                  key={id}
                  ref={(el) => { modeBtnsRef.current[idx] = el; }}
                  type="button"
                  aria-pressed={mode === id}
                  onClick={() => {
                    setMode(id);
                    autoState?.notifyInteraction?.();
                  }}
                  className={`min-h-10 rounded-chip px-3.5 font-mono text-xs font-medium focus-ring ${
                    mode === id ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {autoState?.isRunning && !reduceMotion && (
            <div
              key={autoState.cycleKey}
              aria-hidden="true"
              className="cu-auto-countdown pointer-events-none absolute bottom-0 left-0 right-0 h-[2px]"
              style={{
                backgroundColor: isGrey ? 'var(--ink)' : 'var(--p-ui)',
                animationDuration: `${autoState.autoMs}ms`,
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
}

HeroStillLifeV11.propTypes = {
  heroRef: PropTypes.object,
  autoState: PropTypes.object,
  isDraggingRef: PropTypes.object,
};
