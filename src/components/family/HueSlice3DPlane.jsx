import { useState } from 'react';
import PropTypes from 'prop-types';
import { readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

/**
 * Interactive 3D tilting 11x6 glossy lightness-by-chroma plane for a single family hue.
 * Higher chroma cells protrude slightly along Z for a tangible sculptural relief.
 */
export function HueSlice3DPlane({ familyName, hue, shadeMatrix, copiedKey, onCopyCell }) {
  const { reduceMotion } = useAppStore();
  const [tilt, setTilt] = useState({ rx: -6, ry: 8, gx: 50, gy: 35, hovered: false });

  const handleMove = (e) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 28,
      ry: (px - 0.5) * 28,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const reset = () => setTilt({ rx: -6, ry: 8, gx: 50, gy: 35, hovered: false });

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold text-ink">
          3D Lightness × Chroma slice
        </h3>
        <span className="font-mono text-xs text-ink-muted">11 × 6 · {Math.round(hue)}°</span>
      </div>

      <div
        data-testid="hue-slice-3d"
        onMouseMove={handleMove}
        onMouseLeave={reset}
        className="relative flex min-h-[340px] items-center justify-center rounded-card border border-line bg-surface-2 p-6"
      >
        <div
          className="relative w-full max-w-[260px] rounded-control border border-line bg-surface p-2 transition-transform duration-200 ease-editorial"
          style={{
            transform: reduceMotion
              ? undefined
              : `perspective(850px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          <div className="grid grid-cols-6 gap-1" style={{ transformStyle: 'preserve-3d' }}>
            {shadeMatrix.flatMap((row) =>
              row.map((cell, cIdx) => {
                const key = `slice-${cell.id}`;
                const zLift = reduceMotion ? 0 : (cIdx + 1) * 3;
                const isCopied = copiedKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onCopyCell(cell.hex, `${familyName} slice`, key)}
                    aria-label={`${familyName} 3D slice ${cell.hex}, click to copy`}
                    title={`${cell.hex} · L ${Math.round(cell.l * 100)}% · C ${cell.c.toFixed(2)}`}
                    className="relative flex h-6 w-full items-center justify-center rounded-[4px] border border-black/15 font-mono text-[8px] font-bold transition-transform duration-150 hover:scale-125 focus-ring"
                    style={{
                      backgroundColor: cell.hex,
                      color: readableOn(cell.hex),
                      transform: reduceMotion ? undefined : `translateZ(${zLift}px)`,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.42)',
                    }}
                  >
                    {isCopied ? 'OK' : ''}
                  </button>
                );
              }),
            )}
          </div>

          {!reduceMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-control mix-blend-soft-light transition-opacity duration-200"
              style={{
                opacity: tilt.hovered ? 0.6 : 0.25,
                background: `radial-gradient(circle 160px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.75), transparent 75%)`,
              }}
            />
          )}
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        Move pointer across the plane to inspect how chroma adds depth at constant hue ({Math.round(hue)}°).
      </p>
    </div>
  );
}

HueSlice3DPlane.propTypes = {
  familyName: PropTypes.string.isRequired,
  hue: PropTypes.number.isRequired,
  shadeMatrix: PropTypes.array.isRequired,
  copiedKey: PropTypes.string,
  onCopyCell: PropTypes.func.isRequired,
};
