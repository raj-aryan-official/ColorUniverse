import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { anchoredScale, contrastRatio, hexToOklch, oklchToHex, readableOn } from '../lib/color';
import { parseAnyColor } from '../lib/colorTools';
import { useAppStore } from '../store/useAppStore';

export default function ShadesToolPage({ embedded = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { copyColorValue } = useAppStore();
  const [hex, setHex] = useState(() => parseAnyColor(searchParams.get('c')) || '#2F45D9');
  const [anchor500, setAnchor500] = useState(true);

  const HeadingTag = embedded ? 'h2' : 'h1';

  const scale = useMemo(() => {
    if (anchor500) return anchoredScale(hex);
    const base = hexToOklch(hex);
    const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    const lights = [0.97, 0.93, 0.86, 0.77, 0.66, 0.56, 0.47, 0.39, 0.31, 0.23, 0.16];
    return steps.map((step, i) => ({
      step,
      hex: oklchToHex({ l: lights[i], c: base.c * (i < 2 || i > 9 ? 0.5 : 1), h: base.h }),
    }));
  }, [anchor500, hex]);

  return (
    <div className={embedded ? 'space-y-4' : 'mx-auto w-full max-w-[1440px] space-y-4 px-3 py-3 sm:px-5'}>
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div className="space-y-1">
          <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Shades and tints
          </HeadingTag>
          <p className="text-xs text-ink-muted">
            When to use: generate an 11-step perceptual UI scale from 50 to 950 anchored to your exact brand color.
          </p>
        </div>
        <Link
          to={`/studio?p=${encodeURIComponent(hex.slice(1))}`}
          className="inline-flex min-h-10 items-center rounded-control bg-ink px-4 font-mono text-xs font-semibold text-bg focus-ring"
        >
          Send to studio
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-4">
        <input
          type="color"
          aria-label="Pick brand color"
          value={hex}
          onChange={(e) => {
            const next = e.target.value.toUpperCase();
            setHex(next);
            setSearchParams({ c: next.slice(1) }, { replace: true });
          }}
          className="h-10 w-12 cursor-pointer rounded border border-line bg-surface-2"
        />
        <input
          type="text"
          aria-label="Brand hex value"
          value={hex}
          onChange={(e) => {
            const p = parseAnyColor(e.target.value);
            if (p) {
              setHex(p);
              setSearchParams({ c: p.slice(1) }, { replace: true });
            }
          }}
          className="h-10 w-36 rounded-control border border-line bg-surface-2 px-3 font-mono text-xs text-ink focus-ring"
        />
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface-2 px-3 text-xs font-medium text-ink">
          <input
            type="checkbox"
            checked={anchor500}
            onChange={(e) => setAnchor500(e.target.checked)}
          />
          <span>Match this brand color at step 500</span>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6 lg:grid-cols-11">
        {scale.map((s) => {
          const onWhite = contrastRatio(s.hex, '#FFFFFF').toFixed(1);
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => copyColorValue(s.hex)}
              className="flex min-h-28 flex-col justify-between rounded-control border border-line p-2.5 text-left focus-ring"
              style={{ backgroundColor: s.hex, color: readableOn(s.hex) }}
            >
              <span className="font-mono text-xs font-bold">{s.step}</span>
              <div className="space-y-0.5 font-mono text-xs">
                <p>{s.hex}</p>
                <p className="opacity-85">{onWhite}:1</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

ShadesToolPage.propTypes = {
  embedded: PropTypes.bool,
};
