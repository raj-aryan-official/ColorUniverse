import { useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { isValidHex, normalizeHex, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const SHORTCUTS = ['#E63946', '#D97706', '#0E857B', '#2F45D9', '#7E3AF2', '#C82368'];

export function ClosingBandV10({ bandRef, autoState }) {
  const navigate = useNavigate();
  const { sitePrimary, siteSource, setSitePrimary } = useAppStore();
  const [input, setInput] = useState('');
  const [err, setErr] = useState('');

  const handleOpenStudio = () => {
    const raw = input.trim();
    if (raw && !isValidHex(raw)) {
      setErr('Use 3 or 6 hex digits');
      return;
    }
    const clean = raw ? normalizeHex(raw) : sitePrimary;
    setSitePrimary(clean, 'picker');
    autoState?.notifyInteraction?.();
    navigate(`/studio?p=${encodeURIComponent(clean.slice(1))}`);
  };

  const duration = siteSource === 'auto' ? '900ms' : '300ms';

  return (
    <section ref={bandRef} aria-label="Start with one color" className="mx-auto w-full max-w-[1280px] px-4 lg:px-6">
      <div
        className="flex flex-col gap-6 rounded-[24px] p-6 lg:flex-row lg:items-center lg:justify-between lg:p-10"
        style={{
          backgroundColor: 'var(--p)',
          color: 'var(--p-ink)',
          transitionProperty: 'background-color, color',
          transitionDuration: `${duration}, 200ms`,
          transitionTimingFunction: 'cubic-bezier(.65,0,.25,1)',
        }}
      >
        <div className="space-y-2">
          <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em]">
            Start with one color.
          </h2>
          <p className="text-base">
            Type a hex code and the studio builds the rest.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              aria-label="Hex color code"
              value={input}
              placeholder={sitePrimary}
              onFocus={() => autoState?.notifyInteraction?.()}
              onChange={(e) => {
                setInput(e.target.value);
                setErr('');
                autoState?.notifyInteraction?.();
                if (isValidHex(e.target.value)) setSitePrimary(normalizeHex(e.target.value), 'picker');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleOpenStudio();
              }}
              className={`min-h-12 rounded-control border bg-surface px-3.5 font-mono text-sm text-ink placeholder:text-ink-muted focus-ring ${
                err ? 'border-red-600 ring-1 ring-red-600' : 'border-line'
              }`}
            />
            <button
              type="button"
              onClick={handleOpenStudio}
              className="min-h-12 rounded-chip px-6 text-sm font-semibold focus-ring"
              style={{ backgroundColor: 'var(--p-ink)', color: 'var(--p)' }}
            >
              Open studio
            </button>
          </div>
          {err && <p role="alert" className="font-mono text-xs">{err}</p>}

          <div className="flex flex-wrap items-center gap-2">
            {SHORTCUTS.map((hex) => {
              const active = hex.toUpperCase() === sitePrimary.toUpperCase();
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select ${hex}`}
                  aria-pressed={active}
                  onClick={() => {
                    setInput('');
                    setErr('');
                    setSitePrimary(hex, 'picker');
                    autoState?.notifyInteraction?.();
                  }}
                  className={`min-h-9 rounded-chip border px-3 font-mono text-xs font-medium focus-ring ${
                    active ? 'border-current ring-2 ring-current' : 'border-current/25'
                  }`}
                  style={{ backgroundColor: hex, color: readableOn(hex) }}
                >
                  {hex}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

ClosingBandV10.propTypes = {
  bandRef: PropTypes.object,
  autoState: PropTypes.object,
};
