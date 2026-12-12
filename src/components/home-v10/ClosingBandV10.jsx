import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isValidHex, normalizeHex, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const SHORTCUTS = ['#E63946', '#D97706', '#0E857B', '#2F45D9', '#7E3AF2', '#C82368'];

export function ClosingBandV10() {
  const navigate = useNavigate();
  const { sitePrimary, setSitePrimary } = useAppStore();
  const [input, setInput] = useState(sitePrimary);
  const [err, setErr] = useState('');

  const handleOpenStudio = () => {
    if (!isValidHex(input)) {
      setErr('Use 3 or 6 hex digits');
      return;
    }
    const clean = normalizeHex(input);
    setSitePrimary(clean, 'picker');
    navigate(`/studio?p=${encodeURIComponent(clean.slice(1))}`);
  };

  return (
    <section aria-label="Start with one color" className="mx-auto w-full max-w-[1280px] px-4 lg:px-6">
      <div
        className="flex flex-col gap-6 rounded-[24px] p-6 transition-colors duration-300 lg:flex-row lg:items-center lg:justify-between lg:p-10"
        style={{ backgroundColor: 'var(--p)', color: 'var(--p-ink)' }}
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
              onChange={(e) => {
                setInput(e.target.value);
                setErr('');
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
            {SHORTCUTS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Select ${hex}`}
                onClick={() => {
                  setInput(hex);
                  setErr('');
                  setSitePrimary(hex, 'picker');
                }}
                className="min-h-9 rounded-chip border border-current/25 px-3 font-mono text-xs font-medium focus-ring"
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
