import PropTypes from 'prop-types';
import { formatColor, readableOn } from '../../lib/color';
import { parseAnyColor } from '../../lib/colorTools';

export function GeneratorColumn({
  hex,
  idx,
  total,
  locked,
  pairRatio,
  copyFormat,
  onToggleLock,
  onMove,
  onRemove,
  onEditHex,
  onCopy,
  onCompare,
  onAddBetween,
}) {
  const fg = readableOn(hex);

  return (
    <div
      onKeyDown={(e) => {
        if (e.altKey && e.key === 'ArrowLeft') {
          e.preventDefault();
          onMove(idx, -1);
        } else if (e.altKey && e.key === 'ArrowRight') {
          e.preventDefault();
          onMove(idx, 1);
        }
      }}
      className="flex min-h-[260px] flex-col justify-between rounded-card border border-line p-4"
      style={{ backgroundColor: hex, color: fg }}
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onToggleLock(idx)}
          aria-pressed={locked}
          className="rounded-chip border border-current px-2 py-0.5 font-mono text-xs font-semibold focus-ring"
        >
          {locked ? 'Locked' : 'Lock'}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(idx, -1)}
            disabled={idx === 0}
            aria-label={`Move column ${idx + 1} left`}
            className="rounded border border-current px-1.5 py-0.5 font-mono text-xs disabled:opacity-40 focus-ring"
          >
            &lt;
          </button>
          <button
            type="button"
            onClick={() => onMove(idx, 1)}
            disabled={idx === total - 1}
            aria-label={`Move column ${idx + 1} right`}
            className="rounded border border-current px-1.5 py-0.5 font-mono text-xs disabled:opacity-40 focus-ring"
          >
            &gt;
          </button>
          {total > 2 && (
            <button
              type="button"
              onClick={() => onRemove(idx)}
              aria-label={`Remove column ${idx + 1}`}
              className="rounded border border-current px-1.5 py-0.5 font-mono text-xs focus-ring"
            >
              x
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <input
          type="text"
          defaultValue={hex}
          key={hex}
          aria-label={`Hex input column ${idx + 1}`}
          onBlur={(e) => {
            const parsed = parseAnyColor(e.target.value);
            if (parsed) onEditHex(idx, parsed);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const parsed = parseAnyColor(e.currentTarget.value);
              if (parsed) onEditHex(idx, parsed);
            }
          }}
          className="w-full rounded border border-current bg-transparent px-2 py-1 font-mono text-sm font-bold focus-ring"
        />
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => onCopy(hex, idx)}
            className="rounded border border-current px-2.5 py-1 font-mono text-xs font-semibold focus-ring"
          >
            Copy {formatColor(hex, copyFormat)}
          </button>
          <button
            type="button"
            onClick={() => onCompare(hex, idx)}
            className="rounded border border-current px-2 py-1 font-mono text-xs focus-ring"
          >
            Compare
          </button>
        </div>
        {pairRatio && (
          <div className="flex items-center justify-between pt-1 font-mono text-xs">
            <span>Next: {pairRatio}:1</span>
            {total < 8 && (
              <button
                type="button"
                onClick={() => onAddBetween(idx)}
                className="rounded border border-current px-1.5 py-0.5 text-xs focus-ring"
              >
                + Add
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

GeneratorColumn.propTypes = {
  hex: PropTypes.string.isRequired,
  idx: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  locked: PropTypes.bool.isRequired,
  pairRatio: PropTypes.string,
  copyFormat: PropTypes.string.isRequired,
  onToggleLock: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onEditHex: PropTypes.func.isRequired,
  onCopy: PropTypes.func.isRequired,
  onCompare: PropTypes.func.isRequired,
  onAddBetween: PropTypes.func.isRequired,
};
