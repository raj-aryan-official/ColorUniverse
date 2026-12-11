import { useRef } from 'react';
import PropTypes from 'prop-types';
import { hexToOklch, oklchToHex } from '../../lib/color';

export function Oklch3DPicker({ hex, onChangeHex }) {
  const boxRef = useRef(null);
  const draggingRef = useRef(false);
  const ok = hexToOklch(hex);
  const h = Number.isFinite(ok.h) ? ok.h : 0;
  const c = ok.c ?? 0.14;
  const l = ok.l ?? 0.5;

  const updateFromPointer = (e) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const nextH = Math.round(nx * 360) % 360;
    const nextL = Math.max(0.12, Math.min(0.94, 1 - ny));
    onChangeHex(oklchToHex({ l: nextL, c: Math.max(0.04, c), h: nextH }));
  };

  const handleKeyDown = (e) => {
    let dh = 0;
    let dl = 0;
    let dc = 0;
    if (e.key === 'ArrowRight') dh = 6;
    else if (e.key === 'ArrowLeft') dh = -6;
    else if (e.key === 'ArrowUp' && e.shiftKey) dc = 0.02;
    else if (e.key === 'ArrowDown' && e.shiftKey) dc = -0.02;
    else if (e.key === 'ArrowUp') dl = 0.03;
    else if (e.key === 'ArrowDown') dl = -0.03;
    else return;
    e.preventDefault();
    onChangeHex(
      oklchToHex({
        l: Math.max(0.1, Math.min(0.95, l + dl)),
        c: Math.max(0.01, Math.min(0.32, c + dc)),
        h: (h + dh + 360) % 360,
      }),
    );
  };

  const handleX = (h / 360) * 100;
  const handleY = (1 - l) * 100;

  return (
    <div className="space-y-2 rounded-control border border-line bg-surface-2 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-ink">3D OKLCH picker</span>
        <span className="font-mono text-ink-muted">
          L {Math.round(l * 100)}% · H {Math.round(h)}°
        </span>
      </div>
      <div
        ref={boxRef}
        role="slider"
        tabIndex={0}
        aria-label="3D OKLCH cylinder picker"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(h)}
        onKeyDown={handleKeyDown}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          updateFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromPointer(e);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        className="relative h-28 w-full cursor-crosshair overflow-hidden rounded-control border border-line focus-ring"
        style={{
          transform: 'perspective(620px) rotateX(10deg)',
          background:
            'linear-gradient(to bottom, rgba(255,255,255,0.85), rgba(128,128,128,0) 50%, rgba(11,11,15,0.88)), linear-gradient(to right, #EF4444, #EAB308, #22C55E, #06B6D4, #3B82F6, #A855F7, #EF4444)',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{ left: `${handleX}%`, top: `${handleY}%`, backgroundColor: hex }}
        />
      </div>
    </div>
  );
}

Oklch3DPicker.propTypes = {
  hex: PropTypes.string.isRequired,
  onChangeHex: PropTypes.func.isRequired,
};
