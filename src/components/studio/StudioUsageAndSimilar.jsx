import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { anchoredScale, readableOn } from '../../lib/color';
import { findSimilarPacks } from '../../lib/packMetadata';
import uiPacks from '../../data/packsCatalog';

export function StudioUsageAndSimilar({ roles, onMixPack }) {
  const pScale = anchoredScale(roles.primary);
  const nScale = anchoredScale(roles.neutral);
  const similar = findSimilarPacks(uiPacks, roles.primary, 6);

  const rules = [
    `Use Primary (${pScale[6]?.hex || roles.primary}) for main action buttons and active states.`,
    `Use Primary 50 (${pScale[0]?.hex || roles.primary}) for subtle highlight banners and selected rows.`,
    `Use Neutral 900 (${nScale[9]?.hex || roles.neutral}) for headings and Neutral 600 (${nScale[6]?.hex}) for body copy.`,
    `Reserve Error (${roles.error}) for destructive actions and validation errors.`,
  ];

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-card border border-line bg-surface p-5">
        <h2 className="font-display text-2xl font-bold text-ink">Usage guide</h2>
        <ul className="space-y-1.5 text-sm text-ink-muted">
          {rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-card border border-line bg-surface p-5">
        <h2 className="font-display text-2xl font-bold text-ink">Similar packs</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {similar.map((pack) => (
            <div key={pack.slug} className="flex flex-col justify-between gap-2.5 rounded-control border border-line bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-base font-bold text-ink">{pack.name}</p>
                  <p className="font-mono text-xs text-ink-muted">{pack.primary}</p>
                </div>
                <span
                  className="h-6 w-6 rounded border border-line"
                  style={{ backgroundColor: pack.primary, color: readableOn(pack.primary) }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/studio?pack=${pack.slug}`}
                  className="rounded border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink focus-ring"
                >
                  Open
                </Link>
                <button
                  type="button"
                  onClick={() => onMixPack(pack)}
                  className="rounded border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
                >
                  Mix secondary/accent
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

StudioUsageAndSimilar.propTypes = {
  roles: PropTypes.object.isRequired,
  onMixPack: PropTypes.func.isRequired,
};
