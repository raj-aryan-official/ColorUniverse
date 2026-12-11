import PropTypes from 'prop-types';
import { CVD_MODES, findSimilarCvdPairs } from '../lib/colorTools';

export function CvdSvgFilters() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {CVD_MODES.filter((m) => m.matrix).map((m) => (
          <filter key={m.id} id={`cvd-filter-${m.id}`}>
            <feColorMatrix type="matrix" values={m.matrix.join(' ')} />
          </filter>
        ))}
      </defs>
    </svg>
  );
}

export function CvdControl({ value, onChange, hexes = [] }) {
  const similarPairs = findSimilarCvdPairs(hexes, value);

  return (
    <div className="space-y-2">
      <CvdSvgFilters />
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Color-blindness simulation">
        {CVD_MODES.map((m) => {
          const active = value === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange(m.id)}
              aria-pressed={active}
              className={`rounded-chip border px-2.5 py-1 text-xs font-medium focus-ring ${
                active
                  ? 'border-ink bg-ink text-bg'
                  : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      {similarPairs.length > 0 && (
        <p className="rounded-control border border-line bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink">
          Warning: {similarPairs.length} pair(s) fall below 0.06 OKLab under {value}:{' '}
          {similarPairs.map((p) => `#${p.i + 1}/#${p.j + 1} (${p.dist})`).join(', ')}
        </p>
      )}
    </div>
  );
}

CvdControl.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  hexes: PropTypes.arrayOf(PropTypes.string),
};
