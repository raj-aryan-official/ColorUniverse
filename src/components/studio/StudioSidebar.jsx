import { Suspense, lazy } from 'react';
import PropTypes from 'prop-types';
import { hexToOklch, isValidHex, oklchToHex } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';
import { HueWheelSvg } from './HueWheelSvg';
import { Oklch3DPicker } from './Oklch3DPicker';

const StudioOrbCanvas = lazy(() => import('./StudioOrbCanvas'));

export function StudioSidebar({
  roles,
  hexDraft,
  setHexDraft,
  applyPrimary,
  canUndo,
  canRedo,
  canReset,
  onUndo,
  onRedo,
  onReset,
  applySiteAccent,
  onToggleSiteAccent,
}) {
  const { copyFormat, setCopyFormat } = useAppStore();
  const oklch = hexToOklch(roles.primary);
  const secondaryHue = hexToOklch(roles.secondary).h;
  const accentHue = hexToOklch(roles.accent).h;

  const updateOklchSlider = (patch) => {
    applyPrimary(oklchToHex({ ...oklch, ...patch }));
  };

  const commitHexDraft = () => {
    if (isValidHex(hexDraft)) applyPrimary(hexDraft);
    else setHexDraft(roles.primary);
  };

  return (
    <aside className="space-y-5 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-20 lg:col-span-4">
      <Suspense fallback={<div className="h-44 w-full rounded-control border border-line bg-surface-2" />}>
        <StudioOrbCanvas roles={roles} />
      </Suspense>

      <div className="space-y-1.5">
        <span className="block font-mono text-xs text-ink-muted">Copy format</span>
        <div role="group" aria-label="Studio copy format" className="grid grid-cols-4 gap-1 rounded-control border border-line bg-surface-2 p-1">
          {['hex', 'rgb', 'hsl', 'oklch'].map((fmt) => (
            <button
              key={fmt}
              type="button"
              aria-pressed={copyFormat === fmt}
              onClick={() => setCopyFormat(fmt)}
              className={`min-h-9 rounded-[6px] font-mono text-xs font-medium focus-ring ${
                copyFormat === fmt ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {fmt.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1.5 text-xs">
        <span className="font-semibold text-ink">Primary HEX (3 or 6 digits)</span>
        <input
          type="text"
          value={hexDraft}
          onChange={(e) => {
            const val = e.target.value;
            setHexDraft(val);
            const clean = val.trim().replace(/^#/, '');
            if (/^[0-9a-fA-F]{6}$/.test(clean)) applyPrimary(clean);
          }}
          onBlur={commitHexDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitHexDraft();
          }}
          aria-label="Primary HEX input"
          spellCheck={false}
          className="h-10 w-full rounded-control border border-line bg-surface-2 px-3 font-mono text-sm font-bold uppercase text-ink focus-ring"
        />
      </label>

      <div className="border-t border-line pt-4">
        <HueWheelSvg
          primaryHue={oklch.h}
          secondaryHue={secondaryHue}
          accentHue={accentHue}
          onChangeHue={(h) => updateOklchSlider({ h })}
        />
      </div>

      <div className="space-y-3 border-t border-line pt-4 text-xs">
        <label className="block space-y-1">
          <div className="flex justify-between">
            <span className="font-medium text-ink">Hue</span>
            <span className="font-mono text-ink-muted">{Math.round(oklch.h)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            value={Math.round(oklch.h)}
            onChange={(e) => updateOklchSlider({ h: Number(e.target.value) })}
            aria-label="Primary hue"
            className="w-full accent-accent"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between">
            <span className="font-medium text-ink">Chroma</span>
            <span className="font-mono text-ink-muted">{oklch.c.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.32}
            step={0.005}
            value={Math.min(0.32, oklch.c)}
            onChange={(e) => updateOklchSlider({ c: Number(e.target.value) })}
            aria-label="Primary chroma"
            className="w-full accent-accent"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between">
            <span className="font-medium text-ink">Lightness</span>
            <span className="font-mono text-ink-muted">{Math.round(oklch.l * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.12}
            max={0.94}
            step={0.01}
            value={oklch.l}
            onChange={(e) => updateOklchSlider({ l: Number(e.target.value) })}
            aria-label="Primary lightness"
            className="w-full accent-accent"
          />
        </label>

        <Oklch3DPicker hex={roles.primary} onChangeHex={applyPrimary} />
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
        >
          Undo
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
        >
          Redo
        </button>
        <button
          type="button"
          disabled={!canReset}
          onClick={onReset}
          className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40 focus-ring"
        >
          Reset
        </button>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 border-t border-line pt-4 text-xs font-medium text-ink">
        <input
          type="checkbox"
          checked={applySiteAccent}
          onChange={(e) => onToggleSiteAccent(e.target.checked)}
          className="h-4 w-4 accent-accent"
        />
        <span>Use this primary for this site&apos;s own accent</span>
      </label>
    </aside>
  );
}

StudioSidebar.propTypes = {
  roles: PropTypes.object.isRequired,
  hexDraft: PropTypes.string.isRequired,
  setHexDraft: PropTypes.func.isRequired,
  applyPrimary: PropTypes.func.isRequired,
  canUndo: PropTypes.bool.isRequired,
  canRedo: PropTypes.bool.isRequired,
  canReset: PropTypes.bool.isRequired,
  onUndo: PropTypes.func.isRequired,
  onRedo: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
  applySiteAccent: PropTypes.bool.isRequired,
  onToggleSiteAccent: PropTypes.func.isRequired,
};
