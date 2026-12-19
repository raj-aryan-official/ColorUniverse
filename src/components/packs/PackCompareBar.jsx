import PropTypes from 'prop-types';

export function PackCompareBar({ comparePacks, onClear }) {
  if (comparePacks.length === 0) return null;

  return (
    <aside
      aria-label="Compare UI packs"
      className="cu-pack-tray fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-[1100px] rounded-card border border-line bg-surface p-4 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-line pb-2 text-xs">
        <span className="font-semibold text-ink">Compare packs ({comparePacks.length}/3)</span>
        <button
          type="button"
          onClick={onClear}
          className="min-h-10 rounded-chip border border-line px-4 py-1 text-ink focus-ring"
        >
          Clear
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {comparePacks.map((cp) => (
          <div key={cp.slug} className="rounded-control border border-line bg-surface-2 p-3 text-xs">
            <p className="font-display text-base font-bold text-ink">{cp.name}</p>
            <p className="font-mono text-ink-muted">
              Contrast {cp.contrastScore}:1 · {cp.useCase}
            </p>
            <div className="mt-2 flex h-4 overflow-hidden rounded border border-line">
              {[cp.primary, cp.secondary, cp.accent, cp.neutral].map((h, idx) => (
                <span key={idx} className="flex-1" style={{ backgroundColor: h }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

PackCompareBar.propTypes = {
  comparePacks: PropTypes.array.isRequired,
  onClear: PropTypes.func.isRequired,
};
