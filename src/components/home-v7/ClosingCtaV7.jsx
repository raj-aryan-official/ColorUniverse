import { useState } from 'react';
import PropTypes from 'prop-types';
import { deriveRoles, isValidHex, normalizeHex, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const SHORTCUTS = ['#E63946', '#D97706', '#0E857B', '#2F45D9', '#7E3AF2', '#C82368'];

export function ClosingCtaV7({ primaryHex, onSelectPrimary }) {
  const { copyPlainText } = useAppStore();
  const [input, setInput] = useState(primaryHex);
  const [slideVal, setSlideVal] = useState(0);
  const [confirmed, setConfirmed] = useState(false);

  const valid = isValidHex(input);

  const triggerCopyPalette = (hex = primaryHex) => {
    const r = deriveRoles(hex);
    const css = `:root {\n  --primary: ${r.primary};\n  --secondary: ${r.secondary};\n  --accent: ${r.accent};\n  --neutral: ${r.neutral};\n}`;
    copyPlainText(css, hex, 'Palette CSS');
    setConfirmed(true);
    setSlideVal(100);
    setTimeout(() => {
      setConfirmed(false);
      setSlideVal(0);
    }, 1500);
  };

  return (
    <section aria-label="Start with one color" className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 rounded-[16px] border border-line bg-surface p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
        <div className="space-y-2">
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Start with one color.
          </h2>
          <p className="text-sm text-ink-muted">
            Enter any hex value or pick a swatch, then slide or click to copy its semantic palette.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:min-w-[360px]">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-11 w-11 shrink-0 rounded-control border border-line"
              style={{ backgroundColor: valid ? normalizeHex(input) : primaryHex }}
            />
            <input
              type="text"
              aria-label="Primary hex color"
              value={input}
              onChange={(e) => {
                const v = e.target.value;
                setInput(v);
                if (isValidHex(v)) onSelectPrimary(normalizeHex(v));
              }}
              className="h-11 flex-1 rounded-control border border-line bg-surface-2 px-3 font-mono text-sm text-ink focus-ring"
            />
            <button
              type="button"
              onClick={() => triggerCopyPalette()}
              className="min-h-11 rounded-control bg-ink px-4 font-mono text-xs font-semibold text-bg focus-ring"
            >
              {confirmed ? 'Copied' : 'Copy'}
            </button>
          </div>
          {!valid && (
            <p role="alert" className="font-mono text-xs text-ink-muted">
              Enter a 3- or 6-digit hex code such as #2F45D9.
            </p>
          )}

          <div className="relative flex h-11 items-center rounded-chip border border-line bg-surface-2 px-3">
            <span className="pointer-events-none mx-auto font-mono text-xs font-medium text-ink">
              {confirmed ? 'Copied' : 'Slide to copy palette'}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              aria-label="Slide to copy palette"
              value={slideVal}
              onChange={(e) => {
                const val = Number(e.target.value);
                setSlideVal(val);
                if (val >= 90 && !confirmed) triggerCopyPalette();
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1 top-1 h-9 w-9 rounded-full border border-line transition-transform"
              style={{
                backgroundColor: primaryHex,
                transform: `translateX(${Math.round((slideVal / 100) * 200)}%)`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SHORTCUTS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setInput(hex);
                  onSelectPrimary(hex);
                }}
                aria-label={`Use ${hex}`}
                className="min-h-10 rounded-chip border border-line px-3 font-mono text-xs font-medium focus-ring"
                style={{ backgroundColor: hex, color: readableOn(hex) }}
              >
                {hex}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

ClosingCtaV7.propTypes = {
  primaryHex: PropTypes.string.isRequired,
  onSelectPrimary: PropTypes.func.isRequired,
};
