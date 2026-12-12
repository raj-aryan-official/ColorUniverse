import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatHex, inGamut } from 'culori';
import {
  anchoredScale,
  contrastRatio,
  formatColor,
  hexToOklch,
  isValidHex,
  normalizeHex,
  oklchToHex,
  readableOn,
} from '../../lib/color';
import familiesCatalog from '../../data/familiesCatalog';
import { useAppStore } from '../../store/useAppStore';

const isInSrgb = inGamut('rgb');
const LUT_W = 90;
const LUT_H = 40;
const MAX_CHROMA = 0.34;

const START_FROM = [
  familiesCatalog.families.find((f) => f.group === 'Reds'),
  familiesCatalog.families.find((f) => f.group === 'Oranges'),
  familiesCatalog.families.find((f) => f.group === 'Yellows'),
  familiesCatalog.families.find((f) => f.group === 'Greens'),
  familiesCatalog.families.find((f) => f.group === 'Teals'),
  familiesCatalog.families.find((f) => f.group === 'Blues'),
  familiesCatalog.families.find((f) => f.group === 'Violets'),
  familiesCatalog.families.find((f) => f.group === 'Pinks'),
].filter(Boolean);

function extractDominantVividFromImage(img) {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, 48, 48);
  const data = ctx.getImageData(0, 0, 48, 48).data;
  let bestHex = '#2F45D9';
  let bestScore = -1;
  for (let i = 0; i < data.length; i += 16) {
    const hex = `#${[data[i], data[i + 1], data[i + 2]].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    const ok = hexToOklch(hex);
    if (ok.c > bestScore && ok.l > 0.2 && ok.l < 0.85) {
      bestScore = ok.c;
      bestHex = hex;
    }
  }
  return bestHex;
}

export function PickerCardV10() {
  const {
    sitePrimary,
    setSitePrimary,
    undoSiteColor,
    redoSiteColor,
    canUndoSiteColor,
    canRedoSiteColor,
    copyFormat,
    setCopyFormat,
    copyColorValue,
    theme,
  } = useAppStore();

  const ok = useMemo(() => hexToOklch(sitePrimary), [sitePrimary]);
  const hue = Number.isFinite(ok.h) ? ok.h : 264;
  const chroma = Math.min(MAX_CHROMA, ok.c);
  const lightness = ok.l;

  const [editingHex, setEditingHex] = useState(false);
  const [hexDraft, setHexDraft] = useState(sitePrimary);
  const [hexErr, setHexErr] = useState('');
  const [imgErr, setImgErr] = useState('');
  const canvasRef = useRef(null);
  const lutCanvasRef = useRef(null);
  const draggingFieldRef = useRef(false);

  useEffect(() => {
    if (!editingHex) {
      setHexDraft(sitePrimary);
      setHexErr('');
    }
  }, [editingHex, sitePrimary]);

  // Draw 90x40 OKLCH Hue x Chroma LUT and scale onto visible canvas
  useEffect(() => {
    const t0 = performance.now();
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!lutCanvasRef.current) {
      lutCanvasRef.current = document.createElement('canvas');
      lutCanvasRef.current.width = LUT_W;
      lutCanvasRef.current.height = LUT_H;
    }
    const lut = lutCanvasRef.current;
    const lctx = lut.getContext('2d');
    const img = lctx.createImageData(LUT_W, LUT_H);
    const dark = theme === 'dark';

    for (let y = 0; y < LUT_H; y += 1) {
      const cVal = ((LUT_H - 1 - y) / (LUT_H - 1)) * MAX_CHROMA;
      for (let x = 0; x < LUT_W; x += 1) {
        const hVal = (x / (LUT_W - 1)) * 360;
        const idx = (y * LUT_W + x) * 4;
        const col = { mode: 'oklch', l: lightness, c: cVal, h: hVal };
        if (isInSrgb(col)) {
          const hex = formatHex(col) || '#808080';
          img.data[idx] = parseInt(hex.slice(1, 3), 16);
          img.data[idx + 1] = parseInt(hex.slice(3, 5), 16);
          img.data[idx + 2] = parseInt(hex.slice(5, 7), 16);
          img.data[idx + 3] = 255;
        } else {
          const hatch = (x + y) % 4 === 0;
          const v = dark ? (hatch ? 48 : 34) : hatch ? 228 : 242;
          img.data[idx] = v;
          img.data[idx + 1] = v;
          img.data[idx + 2] = v;
          img.data[idx + 3] = 255;
        }
      }
    }
    lctx.putImageData(img, 0, 0);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lut, 0, 0, w, h);

    if (typeof window !== 'undefined') {
      window.__pickerRedrawMs = Number((performance.now() - t0).toFixed(2));
    }
  }, [lightness, theme]);

  const commitFieldPoint = useCallback(
    (clientX, clientY) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const nx = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(rect.width, 1)));
      const ny = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(rect.height, 1)));
      const nextH = nx * 360;
      const nextC = (1 - ny) * MAX_CHROMA;
      setSitePrimary(oklchToHex({ l: lightness, c: nextC, h: nextH }), 'picker');
    },
    [lightness, setSitePrimary],
  );

  const handleImageFile = useCallback(
    (file) => {
      if (!file || !file.type?.startsWith('image/')) {
        setImgErr('That file is not an image');
        return;
      }
      setImgErr('');
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => setImgErr('That file is not an image');
        image.onload = () => {
          setSitePrimary(extractDominantVividFromImage(image), 'image');
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    },
    [setSitePrimary],
  );

  const scale = useMemo(() => anchoredScale(sitePrimary), [sitePrimary]);
  const pInk = readableOn(sitePrimary);
  const ratio = contrastRatio(pInk, sitePrimary);
  const lightnessTrack = useMemo(() => {
    const stops = [0.1, 0.3, 0.5, 0.7, 0.9].map((l) => oklchToHex({ l, c: chroma, h: hue }));
    return `linear-gradient(to right, ${stops.join(', ')})`;
  }, [chroma, hue]);

  const handleRandom = () => {
    const vivid = familiesCatalog.families.filter((f) => hexToOklch(f.hex).c > 0.14);
    const pick = vivid[Math.floor(Math.random() * vivid.length)] || familiesCatalog.families[0];
    setSitePrimary(pick.hex, 'random');
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const file = e.dataTransfer.files?.[0];
        if (file) handleImageFile(file);
      }}
      onPaste={(e) => {
        const file = Array.from(e.clipboardData?.files || [])[0];
        if (file) handleImageFile(file);
      }}
      className="w-full max-w-[520px] space-y-4 rounded-[20px] border border-line bg-surface p-5 transition-colors duration-300"
    >
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-ink-muted">Your primary</span>
          {editingHex ? (
            <input
              type="text"
              autoFocus
              aria-label="Edit primary hex"
              value={hexDraft}
              onChange={(e) => {
                setHexDraft(e.target.value);
                setHexErr('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (isValidHex(hexDraft)) {
                    setSitePrimary(normalizeHex(hexDraft), 'picker');
                    setEditingHex(false);
                  } else {
                    setHexErr('Use 3 or 6 hex digits');
                  }
                } else if (e.key === 'Escape') {
                  setEditingHex(false);
                  setHexErr('');
                }
              }}
              className={`w-28 rounded-control border bg-surface-2 px-2 py-1 font-mono text-xs text-ink focus-ring ${
                hexErr ? 'border-red-600 ring-1 ring-red-600' : 'border-line-strong'
              }`}
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingHex(true)}
              className="rounded-control border border-line bg-surface-2 px-2.5 py-1 font-mono text-xs font-semibold text-ink focus-ring"
            >
              {sitePrimary}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={undoSiteColor}
            disabled={!canUndoSiteColor}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-ink disabled:opacity-40 focus-ring"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={redoSiteColor}
            disabled={!canRedoSiteColor}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-ink disabled:opacity-40 focus-ring"
          >
            Redo
          </button>
          <button
            type="button"
            onClick={handleRandom}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-ink focus-ring"
          >
            Random
          </button>
        </div>
      </div>

      {hexErr && (
        <p role="alert" className="font-mono text-xs text-red-600">
          {hexErr}
        </p>
      )}

      {/* 2D Hue x Chroma Field */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Hue and chroma picker"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hue)}
        aria-valuetext={`Hue ${Math.round(hue)}, chroma ${chroma.toFixed(2)}`}
        onKeyDown={(e) => {
          const stepH = e.shiftKey ? 10 : 1;
          const stepC = e.shiftKey ? 0.04 : 0.01;
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            setSitePrimary(oklchToHex({ l: lightness, c: chroma, h: (hue + stepH) % 360 }), 'picker');
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setSitePrimary(oklchToHex({ l: lightness, c: chroma, h: (hue - stepH + 360) % 360 }), 'picker');
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSitePrimary(oklchToHex({ l: lightness, c: Math.min(MAX_CHROMA, chroma + stepC), h: hue }), 'picker');
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSitePrimary(oklchToHex({ l: lightness, c: Math.max(0, chroma - stepC), h: hue }), 'picker');
          }
        }}
        className="relative h-[200px] w-full cursor-crosshair overflow-hidden rounded-control border border-line focus-ring sm:h-[240px]"
        onPointerDown={(e) => {
          draggingFieldRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          commitFieldPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingFieldRef.current) commitFieldPoint(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingFieldRef.current = false;
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.8)]"
          style={{
            left: `${(hue / 360) * 100}%`,
            top: `${(1 - chroma / MAX_CHROMA) * 100}%`,
            backgroundColor: sitePrimary,
          }}
        />
      </div>

      {/* Lightness slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
          <span>Lightness</span>
          <span>L {Math.round(lightness * 100)}%</span>
        </div>
        <div className="relative flex h-6 items-center rounded-chip border border-line" style={{ background: lightnessTrack }}>
          <input
            type="range"
            min={5}
            max={95}
            aria-label="Lightness"
            value={Math.round(lightness * 100)}
            onChange={(e) => {
              const l = Number(e.target.value) / 100;
              setSitePrimary(oklchToHex({ l, c: chroma, h: hue }), 'picker');
            }}
            className="h-full w-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.8)]"
            style={{ left: `${Math.round(lightness * 100)}%`, backgroundColor: sitePrimary }}
          />
        </div>
      </div>

      {/* 11-step ladder */}
      <div className="grid grid-cols-6 gap-1 sm:grid-cols-11" role="group" aria-label="11-step primary ladder">
        {scale.map((s) => {
          const isPrimary = s.hex.toUpperCase() === sitePrimary.toUpperCase();
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => setSitePrimary(s.hex, 'picker')}
              title={`${s.step} · ${s.hex}`}
              className="flex min-h-11 flex-col items-center justify-center rounded-[8px] border border-line font-mono text-xs focus-ring"
              style={{
                backgroundColor: s.hex,
                color: readableOn(s.hex),
                boxShadow: isPrimary ? `inset 0 0 0 2px ${readableOn(s.hex)}` : undefined,
              }}
            >
              <span>{s.step}</span>
            </button>
          );
        })}
      </div>

      {/* Start from 8 swatches */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-ink-muted">Start from</span>
        <div className="flex flex-wrap gap-1.5">
          {START_FROM.map((fam) => (
            <button
              key={fam.slug}
              type="button"
              title={fam.name}
              aria-label={fam.name}
              onClick={() => setSitePrimary(fam.hex, `family:${fam.slug}`)}
              className="h-9 w-9 rounded-full border border-line transition-transform hover:scale-105 focus-ring sm:h-9 sm:w-9"
              style={{ backgroundColor: fam.hex }}
            />
          ))}
        </div>
      </div>

      {/* Footer line: Contrast badge + Copy + Image/EyeDropper */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="font-mono text-xs text-ink-muted">
          Button text {ratio.toFixed(1)}:1 {ratio >= 4.5 ? 'AA' : ''} {ratio >= 7 ? 'AAA' : ''}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex min-h-9 cursor-pointer items-center rounded-control border border-line bg-surface-2 px-2.5 font-mono text-xs text-ink focus-within:ring-2">
            <span>Use an image</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImageFile(e.target.files?.[0])}
              className="sr-only"
            />
          </label>

          {typeof window !== 'undefined' && 'EyeDropper' in window && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await new window.EyeDropper().open();
                  if (res?.sRGBHex) setSitePrimary(res.sRGBHex, 'picker');
                } catch {
                  // Cancelled
                }
              }}
              className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 font-mono text-xs text-ink focus-ring"
            >
              Pick from screen
            </button>
          )}

          <select
            aria-label="Copy format"
            value={copyFormat}
            onChange={(e) => setCopyFormat(e.target.value)}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2 font-mono text-xs text-ink focus-ring"
          >
            <option value="hex">HEX</option>
            <option value="rgb">RGB</option>
            <option value="hsl">HSL</option>
            <option value="oklch">OKLCH</option>
          </select>

          <button
            type="button"
            onClick={() => copyColorValue({ hex: sitePrimary, label: formatColor(sitePrimary, copyFormat) })}
            className="min-h-9 rounded-control px-3 font-mono text-xs font-semibold focus-ring"
            style={{ backgroundColor: 'var(--p)', color: 'var(--p-ink)' }}
          >
            Copy {copyFormat.toUpperCase()}
          </button>
        </div>
      </div>

      {imgErr && (
        <p role="alert" className="font-mono text-xs text-red-600">
          {imgErr}
        </p>
      )}
    </div>
  );
}
