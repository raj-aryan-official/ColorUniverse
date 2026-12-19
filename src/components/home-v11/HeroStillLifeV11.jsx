import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import familiesCatalog from '../../data/familiesCatalog';
import { isValidHex, normalizeHex } from '../../lib/color';
import { drawRandomFamily } from '../../lib/shuffleBag';
import { useAppStore } from '../../store/useAppStore';
import { mountJellies } from './jellyScene';

const FAMILIES = familiesCatalog.families;

const FIRST_COLORS = [
  FAMILIES.find((f) => f.group === 'Reds'),
  FAMILIES.find((f) => f.group === 'Oranges'),
  FAMILIES.find((f) => f.group === 'Yellows'),
  FAMILIES.find((f) => f.group === 'Greens'),
  FAMILIES.find((f) => f.group === 'Teals'),
  FAMILIES.find((f) => f.group === 'Blues'),
  FAMILIES.find((f) => f.group === 'Violets'),
  FAMILIES.find((f) => f.group === 'Pinks'),
].filter(Boolean);
const SWATCH_RAIL = [...FIRST_COLORS,...FAMILIES.filter(f => !FIRST_COLORS.includes(f))];

export function HeroStillLifeV11({ heroRef, autoState, isDraggingRef }) {
  const { sitePrimary, siteSource, siteColor, setSitePrimary, theme, reduceMotion } = useAppStore();
  const swipe = useRef(null);
  const [manualOffset,setOffset] = useState(0);
  const offset = (manualOffset + (autoState?.rotation ?? 0) * 8) % SWATCH_RAIL.length;
  const pageColors = direction => setOffset(old =>
    (old + direction * 8 + SWATCH_RAIL.length) % SWATCH_RAIL.length);
  const pickerRef = useRef(null);
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const callbacks = useRef({});
  const [fallback, setFallback] = useState(false);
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

  const pickSwatch = useCallback(
    (hex, name, source = 'picker') => {
      setSitePrimary(hex, source);
      setHexDraft(hex);
      setHexErr('');
      setSceneAnnounce(`Scene color is now ${name || hex}`);
      autoState?.notifyInteraction?.();
    },
    [setSitePrimary, autoState],
  );

  useEffect(() => {
    if (!customOpen) return;
    const close = e => {
      if (e.key === 'Escape' || (!e.key && !pickerRef.current?.contains(e.target))) {
        setCustomOpen(false);
        setHexErr('');
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [customOpen]);

  const applyDraft = () => {
    if (!isValidHex(hexDraft)) {
      setHexErr('Use 3 or 6 hex digits');
      return;
    }
    pickSwatch(normalizeHex(hexDraft));
    setCustomOpen(false);
  };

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

  useEffect(() => {
    callbacks.current = { random: handleRandom, pick: pickSwatch };
  }, [handleRandom, pickSwatch]);

  const appearance = useMemo(() => ({
    hex: sitePrimary, dark: theme === 'dark', reduce: reduceMotion,
  }), [sitePrimary, theme, reduceMotion]);
  const initial = useRef(appearance);
  useEffect(() => {
    const scene = mountJellies(mountRef.current, initial.current, callbacks);
    sceneRef.current = scene;
    setFallback(!scene);
    return () => scene?.dispose();
  }, []);
  useEffect(() => { sceneRef.current?.update(appearance); }, [appearance]);

  return (
    <section ref={heroRef} aria-label="Still life hero" className="j-hero">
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
        className="j-stage"
      >
        <div className="j-title">
          <h1 aria-label="Color is what they remember.">
            {'Color is what they remember.'.split(' ').map((word, w) => (
              <span key={word} aria-hidden="true">
                {w > 0 && ' '}
                <span className="j-word">{[...word].map((letter, i) => (
                  <span key={i} className="j-letter" style={{ '--delay': Math.abs(14 - [0,6,9,14,19][w] - i) * 12 + 'ms' }}>
                    {letter}
                  </span>
                ))}</span>
              </span>
            ))}
          </h1>
          <p>Same objects. Same light. Only the color changes. Move across the scene to see what a color does to it.</p>
        </div>
        <div className="j-sky">
          <div key={sitePrimary} className="j-letters" aria-hidden="true" style={{ '--count': Math.max(5, resolvedName.length) }}>
            {resolvedName}
          </div>
          <div className="j-glints" aria-hidden="true">{[0,1,2,3,4,5].map(n=><i key={n} />)}</div>
          {fallback ? (
            <button type="button" data-testid="still-life-fallback" className="j-static" onClick={handleRandom} aria-label="Random jelly color">
              <span className="j-gem" aria-hidden="true" />
            </button>
          ) : <canvas ref={mountRef} tabIndex={0} role="button"
            aria-label="Change jelly color. Drag sideways for the spectrum or press Enter for a random color."
            onKeyDown={e=>{
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRandom();
              }
            }}
          />}
        </div>
        <div className="j-actions">
          <Link to={`/studio?p=${encodeURIComponent(sitePrimary.slice(1))}`} className="focus-ring">
            Open studio <span aria-hidden="true">↗</span>
          </Link>
          <Link to="/colors" className="focus-ring">Browse colors</Link>
        </div>
        <div className="j-swarm" role="group" aria-label="Scene color swatches"
          aria-description="Swipe or press the left and right arrows to browse all colors."
          onKeyDown={e => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            pageColors(e.key === 'ArrowRight' ? 1 : -1);
          }}
          onPointerDown={e => {
            if (e.isPrimary && e.button === 0) {
              swipe.current = {id:e.pointerId, x:e.clientX};
              e.target.closest('button')?.setPointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => { swipe.current=null; }}
          onPointerUp={e => {
            const start = swipe.current;
            if (!start || e.pointerId !== start.id) return;
            const delta = e.clientX - start.x;
            swipe.current = null;
            if (Math.abs(delta) > 28) {
              pageColors(delta < 0 ? 1 : -1);
              swipe.current = { suppress:true };
            }
          }}
          onClickCapture={e => {
            if (e.detail && swipe.current?.suppress) {
              e.stopPropagation();
              swipe.current=null;
            }
          }}>
          {Array.from({length:8},(_,i) => SWATCH_RAIL[(i+offset)%SWATCH_RAIL.length]).map((fam, index) => (
            <button key={index} type="button" className="j-baby focus-ring"
              aria-label={fam.name} aria-pressed={fam.hex.toUpperCase() === sitePrimary.toUpperCase()}
              style={{ '--pigment': fam.hex, '--i': index, '--arc': Math.abs(index - 3.5) }}
              onClick={e => {
                sceneRef.current?.absorb(e.currentTarget, fam.hex);
                pickSwatch(fam.hex, fam.name);
              }}>
              <span className="j-bean" aria-hidden="true"><i /></span>
              <span className="j-tip" aria-hidden="true">{fam.name}</span>
            </button>
          ))}
        </div>
        <div className="j-utility">
          <div ref={pickerRef} className="j-picker">
            <div className="j-caption" id="j-current">
              <span className="j-pigment" style={{ backgroundColor: sitePrimary }} />
              <span className={captionVisible ? '' : 'opacity-50'}>
                {displayName || resolvedName}
                {resolvedName !== sitePrimary && <span className="j-hex">{sitePrimary}</span>}
              </span>
            </div>
            <button type="button" aria-label="Your color" aria-describedby="j-current" aria-expanded={customOpen}
              className="focus-ring" onClick={() => {
                setHexDraft(sitePrimary);
                setHexErr('');
                setCustomOpen(!customOpen);
              }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16 12-12a2.2 2.2 0 0 1 3 3L8 19l-5 2zM14 7l3 3"/></svg>
            </button>
              {customOpen && (
                <div className="j-custom" id="j-custom">
                <input
                  type="color"
                  aria-label="Pick any jelly color"
                  value={sitePrimary}
                  onChange={e=>pickSwatch(e.target.value.toUpperCase())}
                />
                <input
                  list="j-families"
                  autoFocus
                  type="text"
                  aria-label="Custom scene hex"
                  value={hexDraft}
                  onChange={(e) => {
                    setHexDraft(e.target.value);
                    setHexErr('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') { setCustomOpen(false); setHexErr(''); }
                    if (e.key === 'Enter') applyDraft();
                  }}
                  className="h-10 w-28 rounded-control border border-line bg-surface-2 px-2.5 font-mono text-xs text-ink focus-ring"
                />
                <datalist id="j-families">
                  {FAMILIES.map(f => <option key={f.slug} value={f.hex} label={f.name} />)}
                </datalist>
                <button type="button" aria-label="Apply color" onClick={applyDraft}>✓</button>
                {hexErr && <span role="alert" className="j-error">{hexErr}</span>}
                </div>
              )}
          </div>
          <button type="button" className="focus-ring" onClick={handleRandom}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3"/></svg>
            Random
          </button>
          {autoState && (
            <button type="button" className="focus-ring" role="switch" aria-checked={autoState.autoEnabled}
              onClick={() => autoState.setAutoEnabled(v => !v)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d={autoState.autoEnabled ? 'M9 8v8m6-8v8' : 'M10 8l6 4-6 4z'} />
              </svg>
              Auto
              {autoState.isRunning && !reduceMotion && (
                <i key={autoState.cycleKey} className="cu-auto-countdown" aria-hidden="true"
                  style={{ animationDuration: autoState.autoMs + 'ms' }} />
              )}
            </button>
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
