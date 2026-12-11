import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import familiesData from '../data/familiesCatalog';
import { formatColor, hexToOklch, oklchToHex, oklabDistance, readableOn } from '../lib/color';
import { buildTintsShadesTones, hexToCmyk, hexToLab, parseAnyColor } from '../lib/colorTools';
import { HueWheelSvg } from '../components/studio/HueWheelSvg';
import { Oklch3DPicker } from '../components/studio/Oklch3DPicker';
import { useAppStore } from '../store/useAppStore';

export default function ConvertPage({ embedded = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { copyColorValue, toggleCompareColor } = useAppStore();
  const [rawInput, setRawInput] = useState(() => searchParams.get('c') || '#2F45D9');
  const parsedHex = parseAnyColor(rawInput);
  const [hex, setHex] = useState(() => parsedHex || '#2F45D9');

  const ok = hexToOklch(hex);
  const complementHex = oklchToHex({ l: ok.l, c: ok.c, h: (ok.h + 180) % 360 });
  const { tints, shades, tones } = useMemo(() => buildTintsShadesTones(hex), [hex]);

  const nearest = useMemo(
    () =>
      familiesData.families
        .map((f) => ({ ...f, dist: oklabDistance(hex, f.hex) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 4),
    [hex],
  );

  const commitHex = (nextHex) => {
    setHex(nextHex);
    setRawInput(nextHex);
    setSearchParams({ c: nextHex.slice(1) }, { replace: true });
  };

  const HeadingTag = embedded ? 'h2' : 'h1';
  return (
    <div className={embedded ? 'space-y-3' : 'mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5'}>
      <header className="space-y-1 rounded-card border border-line bg-surface p-4">
        <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
          Color converter
        </HeadingTag>
        <p className="text-sm text-ink-muted">
          Paste HEX, rgb(), hsl(), oklch(), or any CSS color name to convert formats, inspect nearest families, and generate tints, shades, and tones.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-card border border-line bg-surface p-5 lg:col-span-5">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-ink" htmlFor="conv-input">
              Color input
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={hex}
                onChange={(e) => commitHex(e.target.value.toUpperCase())}
                aria-label="Color picker"
                className="h-11 w-12 cursor-pointer rounded border border-line bg-surface"
              />
              <input
                id="conv-input"
                type="text"
                value={rawInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setRawInput(val);
                  const next = parseAnyColor(val);
                  if (next) {
                    setHex(next);
                    setSearchParams({ c: next.slice(1) }, { replace: true });
                  }
                }}
                placeholder="e.g. #2F45D9, oklch(0.5 0.2 260), rebeccapurple"
                className="h-11 w-full rounded-control border border-line bg-surface px-3 font-mono text-sm text-ink focus-ring"
              />
            </div>
            {!parsedHex && (
              <p className="text-xs text-ink-muted">Waiting for a valid CSS color value.</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {['hex', 'rgb', 'hsl', 'oklch', 'cmyk', 'lab'].map((fmt) => {
              let val = '';
              if (fmt === 'cmyk') {
                const { c, m, y, k } = hexToCmyk(hex);
                val = `cmyk(${c}% ${m}% ${y}% ${k}%)`;
              } else if (fmt === 'lab') {
                const { l, a, b } = hexToLab(hex);
                val = `lab(${l} ${a} ${b})`;
              } else {
                val = formatColor(hex, fmt);
              }
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => copyColorValue({ hex, label: fmt.toUpperCase(), formatOverride: fmt === 'cmyk' || fmt === 'lab' ? undefined : fmt })}
                  className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-2 text-left focus-ring"
                >
                  <span className="block font-mono text-xs uppercase text-ink-muted">{fmt}</span>
                  <span className="font-mono text-xs font-semibold text-ink">{val}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <HueWheelSvg
              primaryHue={ok.h}
              secondaryHue={(ok.h + 40) % 360}
              accentHue={(ok.h + 180) % 360}
              onChangeHue={(newHue) => commitHex(oklchToHex({ l: ok.l, c: ok.c, h: newHue }))}
            />
            <div className="space-y-2">
              <div
                className="rounded-control border border-line px-4 py-3"
                style={{ backgroundColor: complementHex, color: readableOn(complementHex) }}
              >
                <p className="text-xs font-medium">Complement (+180 deg)</p>
                <p className="font-mono text-sm font-bold">{complementHex}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleCompareColor({ hex, name: nearest[0]?.name || hex })}
                className="rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold text-ink focus-ring"
              >
                Add to Compare
              </button>
            </div>
          </div>

          <Oklch3DPicker hex={hex} onChangeHex={commitHex} />
        </section>

        <section className="space-y-6 rounded-card border border-line bg-surface p-5 lg:col-span-7">
          <div className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">Nearest families</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {nearest.map((fam) => (
                <Link
                  key={fam.slug}
                  to={`/colors/${fam.slug}`}
                  className="rounded-control border border-line p-3 focus-ring"
                  style={{ backgroundColor: fam.hex, color: readableOn(fam.hex) }}
                >
                  <p className="truncate text-xs font-semibold">{fam.name}</p>
                  <p className="font-mono text-xs">{fam.hex}</p>
                </Link>
              ))}
            </div>
          </div>

          {[
            ['Tints (toward white)', tints],
            ['Shades (toward ink)', shades],
            ['Tones (chroma reduction)', tones],
          ].map(([title, row]) => (
            <div key={title} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{title}</h3>
              <div className="grid grid-cols-11 gap-1">
                {row.map((stepHex, idx) => (
                  <button
                    key={`${title}-${idx}`}
                    type="button"
                    onClick={() => copyColorValue({ hex: stepHex, label: `${title} ${idx * 10}%` })}
                    title={stepHex}
                    aria-label={`${title} ${idx * 10} percent ${stepHex}`}
                    className="h-10 rounded border border-line focus-ring"
                    style={{ backgroundColor: stepHex }}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
