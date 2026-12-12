import { useEffect, useRef, useState } from 'react';
import { anchoredScale, contrastRatio, readableOn } from '../../lib/color';
import UI_PACKS from '../../data/packsCatalog';
import { useAppStore } from '../../store/useAppStore';

const MOOD_PACKS = UI_PACKS.slice(0, 4);

function MockPage({ roles }) {
  return (
    <div className="space-y-5 p-6" style={{ backgroundColor: roles.bg, color: roles.text }}>
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: roles.border }}>
        <span className="font-display text-lg font-medium">Studio Brief</span>
        <span
          className="rounded-chip px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: roles.primary, color: readableOn(roles.primary) }}
        >
          Active
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {['Contrast', 'Hierarchy', 'Recall'].map((item, i) => (
          <div
            key={item}
            className="space-y-2 rounded-control border p-4"
            style={{ backgroundColor: roles.surface, borderColor: roles.border }}
          >
            <span
              className="inline-block h-2 w-10 rounded-full"
              style={{ backgroundColor: i === 0 ? roles.primary : i === 1 ? roles.secondary : roles.accent }}
            />
            <p className="font-display text-base font-medium">{item}</p>
            <p className="text-xs" style={{ color: roles.mutedText }}>
              Color carries state and intent before reading begins.
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompareSliderV11() {
  const { sitePrimary, siteColor, setSitePrimary, reduceMotion } = useAppStore();
  const [pos, setPos] = useState(55);
  const wrapRef = useRef(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const el = wrapRef.current;
    if (!el) return undefined;
    let animated = false;
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !animated) {
        animated = true;
        setPos(100);
        requestAnimationFrame(() => setPos(55));
      }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [reduceMotion]);

  const updatePos = (clientX) => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pct = Math.min(98, Math.max(2, ((clientX - r.left) / Math.max(1, r.width)) * 100));
    setPos(Math.round(pct));
  };

  const scale = anchoredScale(sitePrimary);
  const passRatio = contrastRatio(readableOn(sitePrimary), sitePrimary);
  const failRatio = contrastRatio('#9CA3AF', '#FFFFFF');

  return (
    <section aria-label="Compare grey and color" className="mx-auto w-full max-w-[1280px] space-y-6 px-4 lg:px-6">
      <div className="space-y-1">
        <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-ink">
          Same page. Take the color away.
        </h2>
        <p className="text-base text-ink-muted">
          Drag the handle. The left side is grey, the right side is the palette.
        </p>
      </div>

      <div
        ref={wrapRef}
        className="relative overflow-hidden rounded-[16px] border border-line bg-surface select-none"
        onPointerMove={(e) => {
          if (draggingRef.current) updatePos(e.clientX);
        }}
        onPointerUp={() => { draggingRef.current = false; }}
      >
        <div style={{ filter: 'grayscale(1)' }}>
          <MockPage roles={siteColor.roles} />
        </div>

        <div
          className="absolute inset-0 transition-[clip-path] duration-300"
          style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
        >
          <MockPage roles={siteColor.roles} />
        </div>

        <div
          role="slider"
          tabIndex={0}
          aria-label="Greyscale to color comparison"
          aria-valuemin={2}
          aria-valuemax={98}
          aria-valuenow={pos}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 2;
            if (e.key === 'ArrowLeft') { e.preventDefault(); setPos((p) => Math.max(2, p - step)); }
            if (e.key === 'ArrowRight') { e.preventDefault(); setPos((p) => Math.min(98, p + step)); }
          }}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePos(e.clientX);
          }}
          className="absolute inset-y-0 z-10 w-11 -translate-x-1/2 cursor-ew-resize focus-ring"
          style={{ left: `${pos}%` }}
        >
          <span aria-hidden="true" className="mx-auto block h-full w-0.5 bg-ink" />
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface font-mono text-xs font-bold text-ink shadow-sm"
          >
            ↔
          </span>
        </div>
      </div>

      {/* Three statements with live mini demos */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-3 rounded-[16px] border border-line bg-surface p-5">
          <h3 className="font-display text-lg font-medium text-ink">Contrast decides if it can be read.</h3>
          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="rounded border border-line bg-white p-2.5">
              <svg width="64" height="18" viewBox="0 0 64 18" role="img" aria-label="Low contrast sample #9CA3AF on white">
                <text x="0" y="13" fill="#9CA3AF" fontFamily="monospace" fontSize="12">Sample</text>
              </svg>
              <p className="font-bold text-[#4B5563]">{failRatio.toFixed(1)}:1 Fail</p>
            </div>
            <div className="rounded border border-line p-2.5" style={{ backgroundColor: sitePrimary, color: readableOn(sitePrimary) }}>
              <p>Sample</p>
              <p className="font-bold">{passRatio.toFixed(1)}:1 Pass</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-[16px] border border-line bg-surface p-5">
          <h3 className="font-display text-lg font-medium text-ink">Hue sets the mood.</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {MOOD_PACKS.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => setSitePrimary(p.primary, `pack:${p.slug}`)}
                className="rounded border border-line px-2.5 py-2 text-left font-display text-xs font-medium focus-ring"
                style={{ backgroundColor: p.primary, color: readableOn(p.primary) }}
              >
                {p.displayName || p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-[16px] border border-line bg-surface p-5">
          <h3 className="font-display text-lg font-medium text-ink">A scale keeps it consistent.</h3>
          <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
            {scale.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setSitePrimary(s.hex, 'picker')}
                title={`${s.step} ${s.hex}`}
                className="h-8 rounded border border-line focus-ring"
                style={{ backgroundColor: s.hex }}
                aria-label={`Step ${s.step} ${s.hex}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
