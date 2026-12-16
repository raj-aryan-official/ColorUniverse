import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import familiesCatalog from '../../data/familiesCatalog';
import { hexToOklch, isValidHex, normalizeHex, oklchToHex } from '../../lib/color';

const FAMILIES = familiesCatalog.families;

export function OklchMiniPicker({ hex, onChange, onLivePreview }) {
  const ok = useMemo(() => hexToOklch(hex), [hex]);
  const [h, setH] = useState(Number.isFinite(ok.h) ? ok.h : 250);
  const [c, setC] = useState(ok.c || 0.14);
  const [l, setL] = useState(ok.l || 0.55);
  const [hexDraft, setHexDraft] = useState(hex);
  const [familyQ, setFamilyQ] = useState('');
  const canvasRef = useRef(null);

  useEffect(() => {
    setH(Number.isFinite(ok.h) ? ok.h : 250);
    setC(ok.c || 0.14);
    setL(ok.l || 0.55);
    setHexDraft(hex);
  }, [hex, ok]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 180;
    const ht = 90;
    const img = ctx.createImageData(w, ht);
    for (let y = 0; y < ht; y += 1) {
      const chroma = (1 - y / (ht - 1)) * 0.32;
      for (let x = 0; x < w; x += 1) {
        const hue = (x / (w - 1)) * 360;
        const cHex = oklchToHex({ l, c: chroma, h: hue });
        const n = parseInt(cHex.slice(1), 16);
        const idx = (y * w + x) * 4;
        img.data[idx] = (n >> 16) & 255;
        img.data[idx + 1] = (n >> 8) & 255;
        img.data[idx + 2] = n & 255;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [l]);

  const commit = (nextH, nextC, nextL, coalesce = false) => {
    const nextHex = oklchToHex({ l: nextL, c: nextC, h: nextH });
    setHexDraft(nextHex);
    onLivePreview?.(nextHex);
    onChange(nextHex, { coalesce });
  };

  const handleFieldPointer = (e, coalesce) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const nextH = nx * 360;
    const nextC = (1 - ny) * 0.32;
    setH(nextH);
    setC(nextC);
    commit(nextH, nextC, l, coalesce);
  };

  const familyMatches = useMemo(() => {
    const q = familyQ.trim().toLowerCase();
    if (!q) return [];
    return FAMILIES.filter((f) => f.name.toLowerCase().includes(q) || f.hex.toLowerCase().includes(q)).slice(0, 6);
  }, [familyQ]);

  const hasEyeDropper = typeof window !== 'undefined' && 'EyeDropper' in window;

  return (
    <div className="space-y-3 rounded-[12px] border border-line bg-surface-2 p-3">
      <div
        role="application"
        aria-label="Hue and chroma field"
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          handleFieldPointer(e, true);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) handleFieldPointer(e, true);
        }}
        onPointerUp={(e) => handleFieldPointer(e, false)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 2;
          if (e.key === 'ArrowRight') { const nh = (h + step) % 360; setH(nh); commit(nh, c, l, false); }
          if (e.key === 'ArrowLeft') { const nh = (h - step + 360) % 360; setH(nh); commit(nh, c, l, false); }
          if (e.key === 'ArrowUp') { const nc = Math.min(0.32, c + 0.01); setC(nc); commit(h, nc, l, false); }
          if (e.key === 'ArrowDown') { const nc = Math.max(0, c - 0.01); setC(nc); commit(h, nc, l, false); }
        }}
        className="relative h-28 w-full cursor-crosshair overflow-hidden rounded-[8px] border border-line focus-ring"
      >
        <canvas ref={canvasRef} width={180} height={90} className="h-full w-full" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{ left: `${(h / 360) * 100}%`, top: `${(1 - Math.min(1, c / 0.32)) * 100}%` }}
        />
      </div>

      <label className="block space-y-1 text-xs">
        <span className="flex justify-between font-medium text-ink">
          <span>Lightness</span>
          <span className="font-mono">{Math.round(l * 100)}%</span>
        </span>
        <input
          type="range"
          min={6}
          max={96}
          value={Math.round(l * 100)}
          onChange={(e) => {
            const nl = Number(e.target.value) / 100;
            setL(nl);
            commit(h, c, nl, true);
          }}
          className="w-full accent-[var(--p)]"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          aria-label="Hex value"
          value={hexDraft}
          onChange={(e) => {
            setHexDraft(e.target.value);
            if (isValidHex(e.target.value)) onChange(normalizeHex(e.target.value), { coalesce: false });
          }}
          className="min-h-10 w-28 rounded-control border border-line bg-surface px-2.5 font-mono text-xs text-ink focus-ring"
        />
        <input
          type="search"
          aria-label="Pick from a family"
          placeholder="Pick from a family"
          value={familyQ}
          onChange={(e) => setFamilyQ(e.target.value)}
          className="min-h-10 flex-1 rounded-control border border-line bg-surface px-2.5 text-xs text-ink focus-ring"
        />
        {hasEyeDropper && (
          <button
            type="button"
            onClick={async () => {
              try {
                const ed = new window.EyeDropper();
                const res = await ed.open();
                if (res?.sRGBHex) onChange(normalizeHex(res.sRGBHex), { coalesce: false });
              } catch {
                // user cancelled
              }
            }}
            className="min-h-10 rounded-control border border-line bg-surface px-2.5 text-xs font-medium text-ink focus-ring"
          >
            Pick from screen
          </button>
        )}
      </div>

      {familyMatches.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {familyMatches.map((f) => (
            <button
              key={f.slug}
              type="button"
              onClick={() => {
                onChange(f.hex, { coalesce: false });
                setFamilyQ('');
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-chip border border-line bg-surface px-2.5 text-xs text-ink focus-ring"
            >
              <span className="h-3 w-3 rounded-full border border-line" style={{ backgroundColor: f.hex }} />
              <span>{f.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

OklchMiniPicker.propTypes = {
  hex: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onLivePreview: PropTypes.func,
};
