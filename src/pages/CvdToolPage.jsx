import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { readableOn } from '../lib/color';
import { CVD_MODES, decodePaletteParam, encodePaletteParam, simulateCvdHex } from '../lib/colorTools';
import { useAppStore } from '../store/useAppStore';

const DEFAULT_PALETTE = ['#2F45D9', '#E63946', '#F4A261', '#2A9D8F', '#14130F'];

export default function CvdToolPage({ embedded = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { copyColorValue } = useAppStore();
  const [colors, setColors] = useState(() => decodePaletteParam(searchParams.get('c')) || DEFAULT_PALETTE);
  const [mode, setMode] = useState('deuteranopia');
  const [imgUrl, setImgUrl] = useState(null);

  const HeadingTag = embedded ? 'h2' : 'h1';

  const onInput = (raw) => {
    const matches = (raw.match(/#[0-9a-fA-F]{6}\b/g) || []).map((m) => m.toUpperCase());
    if (matches.length >= 2) {
      setColors(matches.slice(0, 8));
      setSearchParams({ c: encodePaletteParam(matches.slice(0, 8)) }, { replace: true });
    }
  };

  const onFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImgUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const activeFilter = CVD_MODES.find((m) => m.id === mode);

  return (
    <div className={embedded ? 'space-y-4' : 'mx-auto w-full max-w-[1440px] space-y-4 px-3 py-3 sm:px-5'}>
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div className="space-y-1">
          <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Color blindness simulator
          </HeadingTag>
          <p className="text-xs text-ink-muted">
            When to use: verify that status colors and charts stay distinguishable under protanopia, deuteranopia, tritanopia, and achromatopsia.
          </p>
        </div>
        <Link
          to={`/studio?p=${encodeURIComponent(colors[0].slice(1))}`}
          className="inline-flex min-h-10 items-center rounded-control bg-ink px-4 font-mono text-xs font-semibold text-bg focus-ring"
        >
          Send to studio
        </Link>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div role="group" aria-label="Color vision mode" className="flex flex-wrap gap-1.5">
          {CVD_MODES.filter((m) => m.id !== 'none').map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`min-h-10 rounded-chip border px-3 font-mono text-xs font-medium focus-ring ${
                mode === m.id ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Palette hex values"
            defaultValue={colors.join(', ')}
            onChange={(e) => onInput(e.target.value)}
            className="min-h-10 rounded-control border border-line bg-surface-2 px-3 font-mono text-xs text-ink focus-ring"
          />
          <label className="inline-flex min-h-10 cursor-pointer items-center rounded-control border border-line bg-surface-2 px-3 font-mono text-xs font-medium text-ink focus-within:ring-2">
            <span>Upload image</span>
            <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-card border border-line bg-surface p-4">
          <h3 className="font-mono text-xs font-semibold uppercase text-ink-muted">Original</h3>
          <div className="grid grid-cols-5 gap-2">
            {colors.map((hex, i) => (
              <button
                key={`orig-${i}`}
                type="button"
                onClick={() => copyColorValue(hex)}
                className="flex h-20 items-end justify-center rounded-control border border-line p-1.5 font-mono text-xs focus-ring"
                style={{ backgroundColor: hex, color: readableOn(hex) }}
              >
                {hex}
              </button>
            ))}
          </div>
          {imgUrl && <img src={imgUrl} alt="Original uploaded preview" className="max-h-64 w-full rounded-control object-contain" />}
        </section>

        <section className="space-y-3 rounded-card border border-line bg-surface p-4">
          <h3 className="font-mono text-xs font-semibold uppercase text-ink-muted">
            Simulated ({activeFilter?.label})
          </h3>
          <div className="grid grid-cols-5 gap-2">
            {colors.map((hex, i) => {
              const sim = simulateCvdHex(hex, mode);
              return (
                <button
                  key={`sim-${i}`}
                  type="button"
                  onClick={() => copyColorValue(sim)}
                  className="flex h-20 items-end justify-center rounded-control border border-line p-1.5 font-mono text-xs focus-ring"
                  style={{ backgroundColor: sim, color: readableOn(sim) }}
                >
                  {sim}
                </button>
              );
            })}
          </div>
          {imgUrl && (
            <>
              <svg className="sr-only" aria-hidden="true">
                <defs>
                  <filter id={`cvd-${mode}`}>
                    <feColorMatrix type="matrix" values={activeFilter?.matrix || ''} />
                  </filter>
                </defs>
              </svg>
              <img
                src={imgUrl}
                alt={`Simulated ${activeFilter?.label} preview`}
                className="max-h-64 w-full rounded-control object-contain"
                style={{ filter: `url(#cvd-${mode})` }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

CvdToolPage.propTypes = {
  embedded: PropTypes.bool,
};
