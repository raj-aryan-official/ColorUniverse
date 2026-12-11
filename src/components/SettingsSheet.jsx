import PropTypes from 'prop-types';
import { useAppStore } from '../store/useAppStore';

export function SettingsSheet({ open, onClose }) {
  const {
    copyFormat,
    setCopyFormat,
    haptics,
    setHaptics,
    density,
    setDensity,
    copyPlainText,
  } = useAppStore();

  if (!open) return null;

  const clearData = () => {
    try {
      localStorage.removeItem('cu3d-saved-packs');
      localStorage.removeItem('cu3d-gen-draft');
      localStorage.removeItem('cu-v4-guided');
    } catch {
      // Ignore storage error
    }
    copyPlainText({ text: 'Cleared saved local data', label: 'Reset' });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md space-y-5 rounded-t-card border border-line bg-surface p-6 shadow-xl sm:rounded-card">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="font-display text-xl font-bold text-ink">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-line px-3 py-1 font-mono text-xs text-ink focus-ring"
          >
            Close
          </button>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-ink">
          <span>Default copy format</span>
          <select
            value={copyFormat}
            onChange={(e) => setCopyFormat(e.target.value)}
            className="h-11 w-full rounded-control border border-line bg-surface-2 px-3 font-mono text-sm text-ink focus-ring"
          >
            <option value="hex">HEX (#2F45D9)</option>
            <option value="rgb">RGB</option>
            <option value="hsl">HSL</option>
            <option value="oklch">OKLCH</option>
          </select>
        </label>

        <div className="space-y-1.5 text-xs font-medium text-ink">
          <span>Layout density</span>
          <div className="grid grid-cols-2 gap-2">
            {['comfortable', 'compact'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                aria-pressed={density === d}
                className={`min-h-11 rounded-control border px-3 py-2 capitalize focus-ring ${
                  density === d ? 'border-ink bg-ink text-bg font-semibold' : 'border-line bg-surface-2 text-ink'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-control border border-line bg-surface-2 px-3.5 text-xs font-medium text-ink">
          <span>Touch haptics on copy</span>
          <input
            type="checkbox"
            checked={haptics}
            onChange={(e) => setHaptics(e.target.checked)}
            className="h-5 w-5 accent-[var(--cu-accent)]"
          />
        </label>

        <button
          type="button"
          onClick={clearData}
          className="min-h-11 w-full rounded-control border border-line px-4 py-2 text-xs font-semibold text-ink-muted hover:text-ink focus-ring"
        >
          Clear saved collections and drafts
        </button>
      </div>
    </div>
  );
}

SettingsSheet.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};
