import PropTypes from 'prop-types';
import { PresetsTab, RolesTab, StyleTab, SurfacesTab } from './EditorTabs';

export function EditorTabsPanel({ compact = false, state, mode, tab, setTab, activeTarget, onLiveCssVar }) {
  const tabs = compact
    ? [
        ['roles', 'Roles'],
        ['style', 'Style'],
      ]
    : [
        ['roles', 'Roles'],
        ['surfaces', 'Surfaces'],
        ['style', 'Style'],
        ['presets', 'Presets'],
      ];

  const activeTab = compact && tab !== 'roles' && tab !== 'style' ? 'roles' : tab;

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Editor tabs" className="grid grid-cols-2 gap-1 rounded-control border border-line bg-surface-2 p-1 sm:flex">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setTab(id)}
            className={`min-h-9 flex-1 rounded-control px-2.5 text-xs font-medium focus-ring ${
              activeTab === id ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'roles' && (
        <RolesTab state={state} mode={mode} activeTarget={activeTarget} onLiveCssVar={onLiveCssVar} />
      )}
      {activeTab === 'surfaces' && !compact && (
        <SurfacesTab state={state} mode={mode} activeTarget={activeTarget} />
      )}
      {activeTab === 'style' && <StyleTab state={state} />}
      {activeTab === 'presets' && !compact && <PresetsTab state={state} />}
    </div>
  );
}

EditorTabsPanel.propTypes = {
  compact: PropTypes.bool,
  state: PropTypes.object.isRequired,
  mode: PropTypes.string.isRequired,
  tab: PropTypes.string.isRequired,
  setTab: PropTypes.func.isRequired,
  activeTarget: PropTypes.object,
  onLiveCssVar: PropTypes.func,
};
