import { Link } from 'react-router-dom';
import { contrastRatio, lerpOklchHex, oklabDistance, readableOn } from '../lib/color';
import { useAppStore } from '../store/useAppStore';

export function CompareTray() {
  const { compareList, removeCompareColor, clearCompare } = useAppStore();
  if (compareList.length === 0) return null;

  const pairs = [];
  for (let i = 0; i < compareList.length; i += 1) {
    for (let j = i + 1; j < compareList.length; j += 1) {
      pairs.push({
        a: compareList[i],
        b: compareList[j],
        dist: oklabDistance(compareList[i].hex, compareList[j].hex).toFixed(3),
        ratio: contrastRatio(compareList[i].hex, compareList[j].hex).toFixed(2),
      });
    }
  }

  const blendSteps =
    compareList.length >= 2
      ? Array.from({ length: 7 }, (_, i) =>
          lerpOklchHex(compareList[0].hex, compareList[compareList.length - 1].hex, i / 6),
        )
      : [];

  return (
    <aside
      aria-label="Compare colors tray"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-[1100px] rounded-card border border-line bg-surface p-4 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <p className="text-sm font-semibold text-ink">
          Compare ({compareList.length}/4)
        </p>
        <div className="flex items-center gap-2">
          {compareList.length >= 2 && (
            <Link
              to={`/contrast?fg=${compareList[0].hex.slice(1)}&bg=${compareList[1].hex.slice(1)}`}
              className="rounded-control border border-line bg-surface-2 px-3 py-1 text-xs font-semibold text-ink hover:underline focus-ring"
            >
              Open in Contrast
            </Link>
          )}
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-control border border-line px-3 py-1 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {compareList.map((item) => (
          <div
            key={item.hex}
            className="flex items-center justify-between rounded-control border border-line px-3 py-2"
            style={{ backgroundColor: item.hex, color: readableOn(item.hex) }}
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{item.name}</p>
              <p className="font-mono text-xs">{item.hex}</p>
            </div>
            <button
              type="button"
              onClick={() => removeCompareColor(item.hex)}
              aria-label={`Remove ${item.name} from compare`}
              className="ml-2 rounded px-1.5 py-0.5 font-mono text-xs font-bold hover:bg-black/15 focus-ring"
            >
              x
            </button>
          </div>
        ))}
      </div>

      {pairs.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          <div className="flex flex-wrap gap-2">
            {pairs.map((p) => (
              <span
                key={`${p.a.hex}-${p.b.hex}`}
                className="rounded-chip border border-line bg-surface-2 px-2.5 py-1 font-mono text-xs text-ink"
              >
                {p.a.hex}/{p.b.hex}: OKLab {p.dist} · {p.ratio}:1
              </span>
            ))}
          </div>
          {blendSteps.length > 0 && (
            <div className="flex h-5 w-40 overflow-hidden rounded border border-line" aria-label="OKLCH blend preview">
              {blendSteps.map((hex, i) => (
                <span key={`${hex}-${i}`} className="flex-1" style={{ backgroundColor: hex }} />
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
