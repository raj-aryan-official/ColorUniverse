import PropTypes from 'prop-types';
import { anchoredScale, contrastRatio, findNearestPassingLightness, readableOn } from '../../lib/color';

function wcagLevel(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  return 'Fail';
}

export function StudioContrastPanel({ roles, onFixRole }) {
  const neutralScale = anchoredScale(roles.neutral);
  const neutral50 = neutralScale[0].hex;
  const neutral900 = neutralScale[9].hex;
  const primaryText = readableOn(roles.primary);

  const checks = [
    {
      key: 'primary',
      label: 'Primary button text',
      fg: primaryText,
      bg: roles.primary,
      ratio: contrastRatio(primaryText, roles.primary),
      fixTarget: 'primary',
    },
    {
      key: 'body',
      label: 'Body text on Neutral 50',
      fg: neutral900,
      bg: neutral50,
      ratio: contrastRatio(neutral900, neutral50),
      fixTarget: 'neutral',
    },
    {
      key: 'error',
      label: 'Error text on Neutral 50',
      fg: roles.error,
      bg: neutral50,
      ratio: contrastRatio(roles.error, neutral50),
      fixTarget: 'error',
    },
  ];

  const handleFix = (item) => {
    if (item.fixTarget === 'primary') {
      const fixedBg = findNearestPassingLightness(roles.primary, primaryText, 4.5);
      onFixRole('primary', fixedBg);
      return;
    }
    const fixedFg = findNearestPassingLightness(item.fg, item.bg, 4.5);
    onFixRole(item.fixTarget, fixedFg);
  };

  return (
    <section className="space-y-3 rounded-card border border-line bg-surface p-5">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold text-ink">Contrast checks</h2>
        <p className="text-sm text-ink-muted">
          WCAG AA (4.5:1) and AAA (7:1) verification on active palette pairings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {checks.map((item) => {
          const level = wcagLevel(item.ratio);
          const failing = item.ratio < 4.5;
          return (
            <div
              key={item.key}
              className="flex flex-col justify-between gap-3 rounded-control border border-line bg-surface-2 p-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">{item.label}</span>
                  <span
                    className={`rounded-chip px-2 py-0.5 font-mono text-[10px] font-bold ${
                      failing ? 'bg-red-600 text-white' : 'bg-ink text-bg'
                    }`}
                  >
                    {level}
                  </span>
                </div>

                <div
                  className="rounded-chip border border-line px-3 py-2 text-xs font-semibold"
                  style={{ backgroundColor: item.bg, color: item.fg }}
                >
                  Sample legibility ({item.ratio.toFixed(2)}:1)
                </div>
              </div>

              {failing ? (
                <button
                  type="button"
                  onClick={() => handleFix(item)}
                  className="btn-motion rounded-control bg-ink px-3 py-1.5 text-xs font-semibold text-bg focus-ring"
                >
                  Fix it
                </button>
              ) : (
                <p className="font-mono text-[11px] text-ink-muted">
                  Passes {level} ({item.ratio.toFixed(2)}:1)
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

StudioContrastPanel.propTypes = {
  roles: PropTypes.object.isRequired,
  onFixRole: PropTypes.func.isRequired,
};
