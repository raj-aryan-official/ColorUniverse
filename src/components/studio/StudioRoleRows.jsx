import PropTypes from 'prop-types';
import { anchoredScale, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';
import { useCopiedState } from '../../hooks/useCopiedState';

const ROLE_CONFIG = [
  { key: 'primary', label: 'Primary', use: 'Main buttons, brand focus, active navigation' },
  { key: 'secondary', label: 'Secondary', use: 'Supporting actions, charts, complementary surfaces' },
  { key: 'accent', label: 'Accent', use: 'Callouts, status badges, Orbit logo dot' },
  { key: 'neutral', label: 'Neutral', use: 'Text, surfaces, hairlines, backgrounds' },
  { key: 'success', label: 'Success', use: 'Confirmations, passing checks, positive deltas' },
  { key: 'warning', label: 'Warning', use: 'Cautions, pending verification states' },
  { key: 'error', label: 'Error', use: 'Invalid inputs, destructive alerts, failures' },
  { key: 'info', label: 'Info', use: 'Neutral notices, helper banners' },
];

export function StudioRoleRows({ roles, locks, onToggleLock, onSelectPrimary }) {
  const { copyColorValue } = useAppStore();
  const { copiedKey, markCopied } = useCopiedState();

  const handleCopyCell = async (e, hex, label, cellKey) => {
    e?.stopPropagation?.();
    await copyColorValue({ hex, label });
    markCopied(cellKey);
  };

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold text-ink">
          Semantic roles &amp; 50–950 scales
        </h2>
        <p className="text-sm text-ink-muted">
          Click any step in any row to make it your Primary color. Press C on any focused step to copy it in your chosen format.
        </p>
      </div>

      <div className="space-y-3">
        {ROLE_CONFIG.map((cfg) => {
          const roleHex = roles[cfg.key];
          const scale = anchoredScale(roleHex);
          const locked = Boolean(locks[cfg.key]);

          return (
            <div key={cfg.key} className="rounded-card border border-line bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="rounded-chip border border-line px-2.5 py-0.5 font-mono text-xs font-semibold"
                    style={{ backgroundColor: roleHex, color: readableOn(roleHex) }}
                  >
                    {roleHex}
                  </span>
                  <h3 className="font-display text-lg font-bold text-ink">{cfg.label}</h3>
                  <span className="text-xs text-ink-muted">{cfg.use}</span>
                </div>

                {cfg.key !== 'primary' && (
                  <button
                    type="button"
                    onClick={() => onToggleLock(cfg.key)}
                    aria-pressed={locked}
                    aria-label={locked ? `Unlock ${cfg.label}` : `Lock ${cfg.label}`}
                    className={`btn-motion rounded-chip border px-2.5 py-1 font-mono text-xs font-semibold focus-ring ${
                      locked
                        ? 'border-ink bg-ink text-bg'
                        : 'border-line bg-surface-2 text-ink-muted hover:text-ink'
                    }`}
                  >
                    {locked ? 'Locked' : 'Lock'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1 sm:grid-cols-6 md:grid-cols-11">
                {scale.map((item) => {
                  const isPrimaryCell =
                    item.hex.toUpperCase() === roles.primary.toUpperCase();
                  const cellKey = `${cfg.key}-${item.step}`;
                  const fg = readableOn(item.hex);

                  return (
                    <div key={cellKey} className="group relative">
                      <button
                        type="button"
                        onClick={() => onSelectPrimary(item.hex)}
                        onKeyDown={(e) => {
                          if (e.key.toLowerCase() === 'c') {
                            e.preventDefault();
                            handleCopyCell(null, item.hex, `${cfg.label} ${item.step}`, cellKey);
                          }
                        }}
                        data-role-step={`${cfg.key}-${item.step}`}
                        className={`flex h-14 w-full flex-col justify-between rounded-chip border p-1.5 text-left transition-transform hover:-translate-y-0.5 focus-ring ${
                          isPrimaryCell
                            ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface'
                            : 'border-black/10'
                        }`}
                        style={{ backgroundColor: item.hex, color: fg }}
                      >
                        <span className="sr-only">{cfg.label} </span>
                        <span className="font-mono text-[10px] font-bold">{item.step}</span>
                        {isPrimaryCell ? (
                          <span className="truncate font-mono text-[9px] font-bold uppercase">
                            Primary
                          </span>
                        ) : (
                          <span className="hidden truncate font-mono text-[9px] xl:inline">
                            {item.hex}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleCopyCell(e, item.hex, `${cfg.label} ${item.step}`, cellKey)}
                        aria-label={`Copy ${cfg.label} ${item.step} (${item.hex})`}
                        className="absolute bottom-1 right-1 rounded bg-bg/90 px-1 py-0.5 font-mono text-[9px] font-semibold text-ink opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-ring"
                      >
                        {copiedKey === cellKey ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

StudioRoleRows.propTypes = {
  roles: PropTypes.object.isRequired,
  locks: PropTypes.object.isRequired,
  onToggleLock: PropTypes.func.isRequired,
  onSelectPrimary: PropTypes.func.isRequired,
};
