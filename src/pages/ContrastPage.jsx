import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { contrastRatio, normalizeHex } from '../lib/color';
import { apcaContrast, computeFixSuggestion, parseAnyColor } from '../lib/colorTools';
import { CvdControl } from '../components/CvdControl';

function PassBadge({ label, pass }) {
  return (
    <div className="flex items-center justify-between rounded-control border border-line bg-surface-2 px-3 py-2">
      <span className="text-xs font-medium text-ink">{label}</span>
      <span
        className={`rounded-chip px-2 py-0.5 font-mono text-xs font-bold ${
          pass ? 'bg-ink text-bg' : 'border border-line text-ink-muted'
        }`}
      >
        {pass ? 'Pass' : 'Fail'}
      </span>
    </div>
  );
}

export default function ContrastPage({ embedded = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [fg, setFg] = useState(() => parseAnyColor(searchParams.get('fg')) || '#14130F');
  const [bg, setBg] = useState(() => parseAnyColor(searchParams.get('bg')) || '#F6F4EE');
  const [cvd, setCvd] = useState('none');

  const updatePair = (nextFg, nextBg) => {
    const cleanFg = normalizeHex(nextFg);
    const cleanBg = normalizeHex(nextBg);
    setFg(cleanFg);
    setBg(cleanBg);
    setSearchParams({ fg: cleanFg.slice(1), bg: cleanBg.slice(1) }, { replace: true });
  };

  const ratio = contrastRatio(fg, bg);
  const apca = apcaContrast(fg, bg);
  const fix = ratio < 4.5 ? computeFixSuggestion(fg, bg, 4.5) : null;

  const HeadingTag = embedded ? 'h2' : 'h1';
  return (
    <div className={embedded ? 'space-y-3' : 'mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5'}>
      <header className="space-y-1 rounded-card border border-line bg-surface p-4">
        <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
          Contrast checker
        </HeadingTag>
        <p className="text-sm text-ink-muted">
          Check WCAG 2.1 AA/AAA ratios and APCA Lc values, preview color blindness, and fix failing pairs.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-ink">
              <span>Foreground</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={fg}
                  onChange={(e) => updatePair(e.target.value, bg)}
                  aria-label="Foreground color picker"
                  className="h-10 w-12 cursor-pointer rounded border border-line bg-surface"
                />
                <input
                  type="text"
                  defaultValue={fg}
                  key={fg}
                  onBlur={(e) => {
                    const p = parseAnyColor(e.target.value);
                    if (p) updatePair(p, bg);
                  }}
                  aria-label="Foreground color input"
                  className="h-10 w-full rounded-control border border-line bg-surface px-3 font-mono text-sm text-ink focus-ring"
                />
              </div>
            </label>

            <label className="space-y-1.5 text-xs font-medium text-ink">
              <span>Background</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bg}
                  onChange={(e) => updatePair(fg, e.target.value)}
                  aria-label="Background color picker"
                  className="h-10 w-12 cursor-pointer rounded border border-line bg-surface"
                />
                <input
                  type="text"
                  defaultValue={bg}
                  key={bg}
                  onBlur={(e) => {
                    const p = parseAnyColor(e.target.value);
                    if (p) updatePair(fg, p);
                  }}
                  aria-label="Background color input"
                  className="h-10 w-full rounded-control border border-line bg-surface px-3 font-mono text-sm text-ink focus-ring"
                />
              </div>
            </label>
          </div>

          <button
            type="button"
            onClick={() => updatePair(bg, fg)}
            className="btn-motion rounded-control border border-line bg-surface-2 px-4 py-2 text-xs font-semibold text-ink focus-ring"
          >
            Swap foreground and background
          </button>

          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
            <div className="rounded-control border border-line bg-surface-2 p-3">
              <p className="text-xs text-ink-muted">WCAG Ratio</p>
              <p className="font-mono text-2xl font-bold text-ink">{ratio.toFixed(2)}:1</p>
            </div>
            <div className="rounded-control border border-line bg-surface-2 p-3">
              <p className="text-xs text-ink-muted">APCA Lc</p>
              <p className="font-mono text-2xl font-bold text-ink">Lc {Math.abs(apca)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <PassBadge label="Normal text AA (4.5:1)" pass={ratio >= 4.5} />
            <PassBadge label="Normal text AAA (7:1)" pass={ratio >= 7} />
            <PassBadge label="Large text AA (3:1)" pass={ratio >= 3} />
            <PassBadge label="UI components (3:1)" pass={ratio >= 3} />
          </div>

          {fix && (
            <div className="space-y-3 rounded-control border border-line bg-surface-2 p-4">
              <p className="text-xs font-semibold text-ink">
                Suggested fix (smallest lightness shift to reach 4.5:1):
              </p>
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                <span className="rounded border border-line px-2 py-1" style={{ backgroundColor: bg, color: fg }}>
                  Before {fg} ({fix.beforeRatio.toFixed(2)}:1)
                </span>
                <span className="rounded border border-line px-2 py-1" style={{ backgroundColor: bg, color: fix.fixedFg }}>
                  After {fix.fixedFg} ({fix.afterRatio.toFixed(2)}:1)
                </span>
              </div>
              <button
                type="button"
                onClick={() => updatePair(fix.fixedFg, bg)}
                className="btn-motion rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-ring"
              >
                Fix it
              </button>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-7">
          <CvdControl value={cvd} onChange={setCvd} hexes={[fg, bg]} />
          <div
            className="space-y-4 rounded-card border border-line p-6"
            style={{
              backgroundColor: bg,
              color: fg,
              filter: cvd === 'none' ? undefined : `url(#cvd-filter-${cvd})`,
            }}
          >
            <p className="text-[28px] font-bold leading-tight font-display">
              28px Display heading sample
            </p>
            <p className="text-[20px] font-semibold leading-snug">
              20px Subheading — OKLCH perceptual uniformity keeps contrast predictable.
            </p>
            <p className="text-[16px] leading-relaxed">
              16px Body copy — Every surface, label, and border token is verified against its background before shipping.
            </p>
            <p className="font-mono text-[12px]">
              12px Caption / Mono — FG {fg} on BG {bg} · WCAG {ratio.toFixed(2)}:1 · APCA Lc {Math.abs(apca)}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
