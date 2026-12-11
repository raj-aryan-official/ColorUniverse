import { useMemo, useState } from 'react';
import familiesData from '../data/familiesCatalog';
import { lerpOklchHex } from '../lib/color';
import { parseAnyColor } from '../lib/colorTools';
import { useAppStore } from '../store/useAppStore';

const PRESETS = Array.from({ length: 30 }, (_, i) => {
  const f1 = familiesData.families[(i * 19) % familiesData.families.length];
  const f2 = familiesData.families[(i * 19 + 47) % familiesData.families.length];
  const f3 = familiesData.families[(i * 19 + 103) % familiesData.families.length];
  return {
    id: `preset-${i}`,
    name: `${f1.name} to ${f2.name}`,
    stops: [f1.hex, f2.hex, f3.hex],
    angle: (i * 25 + 45) % 360,
  };
});

export default function GradientPage({ embedded = false }) {
  const { copyPlainText } = useAppStore();
  const [kind, setKind] = useState('linear');
  const [angle, setAngle] = useState(125);
  const [stops, setStops] = useState(['#2F45D9', '#2A9D8F', '#F4A261']);
  const [formatTab, setFormatTab] = useState('css');

  // Sample OKLCH midpoints between adjacent stops so CSS gradients never go muddy
  const smoothStops = useMemo(() => {
    const out = [];
    for (let i = 0; i < stops.length - 1; i += 1) {
      out.push(stops[i]);
      out.push(lerpOklchHex(stops[i], stops[i + 1], 0.5));
    }
    out.push(stops[stops.length - 1]);
    return out;
  }, [stops]);

  const cssGradient = useMemo(() => {
    const stopStr = smoothStops.join(', ');
    if (kind === 'radial') return `radial-gradient(circle at center, ${stopStr})`;
    if (kind === 'conic') return `conic-gradient(from ${angle}deg, ${stopStr})`;
    return `linear-gradient(${angle}deg, ${stopStr})`;
  }, [angle, kind, smoothStops]);

  const codeOutput = useMemo(() => {
    if (formatTab === 'tailwind') {
      return `backgroundImage: {\n  brand: '${cssGradient}',\n}`;
    }
    if (formatTab === 'svg') {
      const stopEls = smoothStops
        .map((c, idx) => `    <stop offset="${Math.round((idx / (smoothStops.length - 1)) * 100)}%" stop-color="${c}" />`)
        .join('\n');
      return `<svg viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg">\n  <defs>\n    <linearGradient id="cu-grad" gradientTransform="rotate(${angle})">\n${stopEls}\n    </linearGradient>\n  </defs>\n  <rect width="400" height="240" fill="url(#cu-grad)" />\n</svg>`;
    }
    return `background: ${cssGradient};`;
  }, [angle, cssGradient, formatTab, smoothStops]);

  const HeadingTag = embedded ? 'h2' : 'h1';
  return (
    <div className={embedded ? 'space-y-3' : 'mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5'}>
      <header className="space-y-1 rounded-card border border-line bg-surface p-4">
        <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
          Gradient maker
        </HeadingTag>
        <p className="text-sm text-ink-muted">
          Build linear, radial, and conic gradients interpolated through OKLCH so transitions stay vivid.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Gradient type">
            {['linear', 'radial', 'conic'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setKind(t)}
                aria-pressed={kind === t}
                className={`rounded-chip border px-3 py-1.5 text-xs font-semibold capitalize focus-ring ${
                  kind === t ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-ink">Angle ({angle}°)</span>
            <input
              type="range"
              min={0}
              max={360}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              aria-label="Gradient angle"
              className="w-full accent-[var(--cu-accent)]"
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Stops ({stops.length}/6)</span>
              {stops.length < 6 && (
                <button
                  type="button"
                  onClick={() => setStops((s) => [...s, lerpOklchHex(s[s.length - 1], '#FFFFFF', 0.25)])}
                  className="rounded border border-line bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink focus-ring"
                >
                  + Add stop
                </button>
              )}
            </div>
            {stops.map((hex, i) => (
              <div key={`${i}-${hex}`} className="flex items-center gap-2">
                <input
                  type="color"
                  value={hex}
                  onChange={(e) => setStops((prev) => prev.map((c, k) => (k === i ? e.target.value.toUpperCase() : c)))}
                  aria-label={`Stop ${i + 1} picker`}
                  className="h-9 w-10 rounded border border-line bg-surface"
                />
                <input
                  type="text"
                  defaultValue={hex}
                  onBlur={(e) => {
                    const p = parseAnyColor(e.target.value);
                    if (p) setStops((prev) => prev.map((c, k) => (k === i ? p : c)));
                  }}
                  aria-label={`Stop ${i + 1} hex`}
                  className="h-9 flex-1 rounded-control border border-line bg-surface px-2.5 font-mono text-xs text-ink focus-ring"
                />
                {stops.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setStops((prev) => prev.filter((_, k) => k !== i))}
                    aria-label={`Remove stop ${i + 1}`}
                    className="rounded border border-line px-2 py-1 font-mono text-xs text-ink-muted focus-ring"
                  >
                    x
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-7">
          <div
            className="h-56 w-full rounded-card border border-line"
            style={{ background: cssGradient }}
            aria-label="Live gradient preview"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {['css', 'tailwind', 'svg'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormatTab(f)}
                  aria-pressed={formatTab === f}
                  className={`rounded-chip border px-3 py-1 font-mono text-xs uppercase focus-ring ${
                    formatTab === f ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => copyPlainText({ text: codeOutput, label: `${formatTab.toUpperCase()} gradient` })}
              className="rounded-control bg-ink px-4 py-1.5 text-xs font-semibold text-bg focus-ring"
            >
              Copy code
            </button>
          </div>

          <pre className="overflow-x-auto rounded-control border border-line bg-surface-2 p-3 font-mono text-xs text-ink">
            {codeOutput}
          </pre>
        </section>
      </div>

      <section className="space-y-3 border-t border-line pt-6">
        <h2 className="font-display text-2xl font-bold text-ink">30 OKLCH presets</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setStops(p.stops);
                setAngle(p.angle);
              }}
              className="group overflow-hidden rounded-control border border-line bg-surface text-left focus-ring"
            >
              <div
                className="h-14 w-full"
                style={{ background: `linear-gradient(${p.angle}deg, ${p.stops.join(', ')})` }}
              />
              <p className="truncate px-2 py-1.5 text-xs font-medium text-ink">{p.name}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
