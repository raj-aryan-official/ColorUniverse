import { useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import { oklchToHex } from '../../lib/color';

const SEGMENTS = 72;

function polar(cx, cy, r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildRingSectors() {
  const items = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    const a0 = (i / SEGMENTS) * 360;
    const a1 = ((i + 1) / SEGMENTS) * 360;
    const p0Out = polar(60, 60, 50, a0);
    const p1Out = polar(60, 60, 50, a1);
    const p1In = polar(60, 60, 34, a1);
    const p0In = polar(60, 60, 34, a0);
    const d = [
      `M ${p0Out.x.toFixed(2)} ${p0Out.y.toFixed(2)}`,
      `A 50 50 0 0 1 ${p1Out.x.toFixed(2)} ${p1Out.y.toFixed(2)}`,
      `L ${p1In.x.toFixed(2)} ${p1In.y.toFixed(2)}`,
      `A 34 34 0 0 0 ${p0In.x.toFixed(2)} ${p0In.y.toFixed(2)}`,
      'Z',
    ].join(' ');
    items.push({ i, d, hex: oklchToHex({ l: 0.66, c: 0.19, h: a0 }) });
  }
  return items;
}

export function HueWheelSvg({ primaryHue, secondaryHue, accentHue, onChangeHue }) {
  const svgRef = useRef(null);
  const draggingRef = useRef(false);
  const sectors = useMemo(() => buildRingSectors(), []);

  const updateFromPointer = (clientX, clientY) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    onChangeHue(((deg % 360) + 360) % 360);
  };

  const primaryPos = polar(60, 60, 42, primaryHue);
  const secondaryPos = polar(60, 60, 42, secondaryHue);
  const accentPos = polar(60, 60, 42, accentHue);

  return (
    <div className="flex items-center gap-3">
      <svg
        ref={svgRef}
        viewBox="0 0 120 120"
        role="slider"
        tabIndex={0}
        aria-label="Primary hue wheel"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(primaryHue)}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChangeHue((primaryHue + 5) % 360);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChangeHue((primaryHue + 355) % 360);
          }
        }}
        className="h-24 w-24 shrink-0 cursor-pointer touch-none select-none rounded-full focus-ring"
      >
        {sectors.map((s) => (
          <path key={s.i} d={s.d} fill={s.hex} />
        ))}
        {/* Secondary marker */}
        <circle cx={secondaryPos.x} cy={secondaryPos.y} r="3.8" fill="#FFFFFF" stroke="#14130F" strokeWidth="1.4" />
        {/* Accent marker */}
        <circle cx={accentPos.x} cy={accentPos.y} r="3.8" fill="#14130F" stroke="#FFFFFF" strokeWidth="1.4" />
        {/* Primary active handle */}
        <circle cx={primaryPos.x} cy={primaryPos.y} r="6.2" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx={primaryPos.x} cy={primaryPos.y} r="6.2" fill="none" stroke="#14130F" strokeWidth="1.2" />
      </svg>

      <div className="space-y-1 text-[11px] text-ink-muted">
        <p className="font-semibold text-ink">Hue wheel ({Math.round(primaryHue)}°)</p>
        <p className="font-mono">Sec: {Math.round(secondaryHue)}°</p>
        <p className="font-mono">Acc: {Math.round(accentHue)}°</p>
      </div>
    </div>
  );
}

HueWheelSvg.propTypes = {
  primaryHue: PropTypes.number.isRequired,
  secondaryHue: PropTypes.number.isRequired,
  accentHue: PropTypes.number.isRequired,
  onChangeHue: PropTypes.func.isRequired,
};
