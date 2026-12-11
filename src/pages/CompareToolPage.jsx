import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { contrastRatio, hexToOklch, oklabDistance, readableOn } from '../lib/color';
import { parseAnyColor } from '../lib/colorTools';

export default function CompareToolPage({ embedded = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [a, setA] = useState(() => parseAnyColor(searchParams.get('a')) || '#2F45D9');
  const [b, setB] = useState(() => parseAnyColor(searchParams.get('b')) || '#E63946');

  const HeadingTag = embedded ? 'h2' : 'h1';

  const update = (nextA, nextB) => {
    setA(nextA);
    setB(nextB);
    setSearchParams({ a: nextA.slice(1), b: nextB.slice(1) }, { replace: true });
  };

  const metrics = useMemo(() => {
    const deltaE = oklabDistance(a, b) * 100;
    const ratio = contrastRatio(a, b);
    const oa = hexToOklch(a);
    const ob = hexToOklch(b);
    const rawDiff = Math.abs((oa.h || 0) - (ob.h || 0));
    const hueDiff = Math.min(rawDiff, 360 - rawDiff);
    return {
      deltaE: deltaE.toFixed(2),
      ratio: ratio.toFixed(2),
      hueDiff: hueDiff.toFixed(1),
    };
  }, [a, b]);

  return (
    <div className={embedded ? 'space-y-4' : 'mx-auto w-full max-w-[1440px] space-y-4 px-3 py-3 sm:px-5'}>
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div className="space-y-1">
          <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Compare two colors
          </HeadingTag>
          <p className="text-xs text-ink-muted">
            When to use: check perceptual OKLab deltaE, contrast ratio, and hue separation between two swatches.
          </p>
        </div>
        <Link
          to={`/studio?p=${encodeURIComponent(a.slice(1))}`}
          className="inline-flex min-h-10 items-center rounded-control bg-ink px-4 font-mono text-xs font-semibold text-bg focus-ring"
        >
          Send to studio
        </Link>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="space-y-3 rounded-card border border-line bg-surface p-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 font-mono text-xs text-ink">
              <span>Color A</span>
              <input
                type="text"
                aria-label="Compare color A"
                value={a}
                onChange={(e) => {
                  const p = parseAnyColor(e.target.value);
                  if (p) update(p, b);
                }}
                className="w-full rounded-control border border-line bg-surface-2 px-3 py-2 font-mono text-xs text-ink focus-ring"
              />
            </label>
            <label className="space-y-1 font-mono text-xs text-ink">
              <span>Color B</span>
              <input
                type="text"
                aria-label="Compare color B"
                value={b}
                onChange={(e) => {
                  const p = parseAnyColor(e.target.value);
                  if (p) update(a, p);
                }}
                className="w-full rounded-control border border-line bg-surface-2 px-3 py-2 font-mono text-xs text-ink focus-ring"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="rounded-control border border-line bg-surface-2 p-3">
              <p className="font-mono text-xs text-ink-muted">OKLab deltaE</p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">{metrics.deltaE}</p>
            </div>
            <div className="rounded-control border border-line bg-surface-2 p-3">
              <p className="font-mono text-xs text-ink-muted">Contrast</p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">{metrics.ratio}:1</p>
            </div>
            <div className="rounded-control border border-line bg-surface-2 p-3">
              <p className="font-mono text-xs text-ink-muted">Hue diff</p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">{metrics.hueDiff}°</p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 overflow-hidden rounded-card border border-line lg:col-span-7">
          <div className="flex min-h-48 flex-col justify-between p-5" style={{ backgroundColor: a, color: readableOn(a) }}>
            <span className="font-mono text-xs uppercase">Color A</span>
            <span className="font-mono text-lg font-bold">{a}</span>
          </div>
          <div className="flex min-h-48 flex-col justify-between p-5" style={{ backgroundColor: b, color: readableOn(b) }}>
            <span className="font-mono text-xs uppercase">Color B</span>
            <span className="font-mono text-lg font-bold">{b}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

CompareToolPage.propTypes = {
  embedded: PropTypes.bool,
};
