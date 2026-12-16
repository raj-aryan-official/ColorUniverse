import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import UI_PACKS from '../../data/packsCatalog';
import { anchoredScale, contrastRatio, isValidHex, normalizeHex, readableOn } from '../../lib/color';
import { generateHarmonyPalette } from '../../lib/colorTools';
import {
  FONT_PAIRS,
  ROLE_KEYS,
  SURFACE_KEYS,
  SURFACE_LABELS,
  hasChartCvdCollision,
} from '../../lib/paletteDesign';
import { OklchMiniPicker } from './OklchMiniPicker';

export function RolesTab({ state, mode, activeTarget, onLiveCssVar }) {
  const {
    design,
    setRoleColor,
    setStepOverride,
    resetStepOverride,
    toggleLock,
    resetRoleToAuto,
    randomizeUnlocked,
    fixContrastFor,
  } = state;
  const [openRole, setOpenRole] = useState('primary');
  const [editingStep, setEditingStep] = useState(null);
  const [stepHex, setStepHex] = useState('');

  useEffect(() => {
    if (activeTarget?.type === 'role' && ROLE_KEYS.includes(activeTarget.key)) {
      setOpenRole(activeTarget.key);
    }
  }, [activeTarget]);

  const roles = design[mode].roles;
  const bg = design[mode].surfaces.bg;

  return (
    <div
      className="space-y-3"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          randomizeUnlocked(mode);
        }
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">Unlocked roles derive from Primary.</p>
        <button
          type="button"
          onClick={() => randomizeUnlocked(mode)}
          className="min-h-10 rounded-chip border border-line bg-surface-2 px-3 text-xs font-medium text-ink focus-ring"
        >
          Randomise unlocked
        </button>
      </div>

      {ROLE_KEYS.map((rk) => {
        const hex = roles[rk];
        const locked = Boolean(design.locks[rk]);
        const isOpen = openRole === rk;
        const highlighted = activeTarget?.type === 'role' && activeTarget.key === rk;
        const fillOnBg = contrastRatio(hex, bg);
        const inkOnFill = contrastRatio(readableOn(hex), hex);
        const fails = inkOnFill < 4.5;
        const scale = anchoredScale(hex);

        return (
          <div
            key={rk}
            data-editor-row={`role.${rk}`}
            className={`space-y-2 rounded-[12px] border p-3 transition-colors ${
              highlighted ? 'border-[var(--p)] ring-2 ring-[var(--p)]' : 'border-line bg-surface'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Edit ${rk} color`}
                  onClick={() => setOpenRole(isOpen ? null : rk)}
                  className="h-9 w-9 rounded-full border border-line focus-ring"
                  style={{ backgroundColor: hex }}
                />
                <span className="text-xs font-semibold capitalize text-ink">{rk}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  aria-label={`${rk} hex`}
                  value={hex}
                  onChange={(e) => {
                    if (isValidHex(e.target.value)) setRoleColor(mode, rk, e.target.value);
                  }}
                  className="min-h-9 w-24 rounded-control border border-line bg-surface-2 px-2 font-mono text-xs text-ink focus-ring"
                />
                <button
                  type="button"
                  aria-pressed={locked}
                  onClick={() => toggleLock(rk)}
                  className={`min-h-9 rounded-control border px-2.5 text-xs font-medium focus-ring ${
                    locked ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                  }`}
                >
                  {locked ? 'Locked' : 'Lock'}
                </button>
                <button
                  type="button"
                  onClick={() => resetRoleToAuto(mode, rk)}
                  className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-xs text-ink-muted hover:text-ink focus-ring"
                >
                  Reset to auto
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={fails ? 'font-medium text-red-600' : 'text-ink-muted'}>
                Text {inkOnFill.toFixed(1)}:1 {inkOnFill >= 7 ? 'AAA' : inkOnFill >= 4.5 ? 'AA' : 'Fail'} · On bg {fillOnBg.toFixed(1)}:1
              </span>
              {fails && (
                <button
                  type="button"
                  onClick={() => fixContrastFor(mode, 'role', rk, readableOn(hex))}
                  className="min-h-8 rounded-chip border border-red-600 px-2.5 text-xs font-semibold text-red-600 focus-ring"
                >
                  Fix
                </button>
              )}
            </div>

            <div className="grid grid-cols-11 gap-1">
              {scale.map((s) => {
                const ov = design.overrides?.[`${rk}.${s.step}`];
                const stepVal = ov || s.hex;
                return (
                  <button
                    key={s.step}
                    type="button"
                    aria-label={`${rk} step ${s.step} ${stepVal}`}
                    onClick={() => setRoleColor(mode, rk, stepVal)}
                    onDoubleClick={() => {
                      setEditingStep(`${rk}.${s.step}`);
                      setStepHex(stepVal);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'e' || e.key === 'E') {
                        setEditingStep(`${rk}.${s.step}`);
                        setStepHex(stepVal);
                      }
                    }}
                    className="relative h-7 rounded border border-line focus-ring"
                    style={{ backgroundColor: stepVal }}
                  >
                    {ov && <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white ring-1 ring-black" />}
                  </button>
                );
              })}
            </div>

            {editingStep && editingStep.startsWith(`${rk}.`) && (
              <div className="flex items-center gap-2 pt-1 text-xs">
                <span className="text-ink-muted">Step {editingStep.split('.')[1]}:</span>
                <input
                  type="text"
                  aria-label="Override step hex"
                  value={stepHex}
                  onChange={(e) => {
                    setStepHex(e.target.value);
                    if (isValidHex(e.target.value)) setStepOverride(rk, editingStep.split('.')[1], e.target.value);
                  }}
                  className="min-h-8 w-24 rounded border border-line bg-surface-2 px-2 font-mono text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={() => {
                    resetStepOverride(rk, editingStep.split('.')[1]);
                    setEditingStep(null);
                  }}
                  className="min-h-8 rounded border border-line px-2 text-xs text-ink"
                >
                  Reset step
                </button>
              </div>
            )}

            {isOpen && (
              <OklchMiniPicker
                hex={hex}
                onLivePreview={(nextHex) => onLiveCssVar?.(`--lp-${rk}`, nextHex)}
                onChange={(nextHex, opts) => setRoleColor(mode, rk, nextHex, opts)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

RolesTab.propTypes = {
  state: PropTypes.object.isRequired,
  mode: PropTypes.string.isRequired,
  activeTarget: PropTypes.object,
  onLiveCssVar: PropTypes.func,
};

export function SurfacesTab({ state, mode, activeTarget }) {
  const { design, setSurfaceColor, setChartColor, fixChartCvd, toggleLinkDark, toggleLock, fixContrastFor } = state;
  const [openSurf, setOpenSurf] = useState(null);

  useEffect(() => {
    if (activeTarget?.type === 'surface' && SURFACE_KEYS.includes(activeTarget.key)) {
      setOpenSurf(activeTarget.key);
    }
  }, [activeTarget]);

  const surfaces = design[mode].surfaces;
  const charts = design[mode].charts;
  const cvdWarn = hasChartCvdCollision(charts);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-[12px] border border-line bg-surface p-3">
        <span className="text-xs font-medium text-ink">Link light and dark</span>
        <button
          type="button"
          role="switch"
          aria-checked={design.linkDark}
          onClick={toggleLinkDark}
          className={`min-h-9 rounded-chip border px-3 text-xs font-medium focus-ring ${
            design.linkDark ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
          }`}
        >
          {design.linkDark ? 'Linked' : 'Separate'}
        </button>
      </div>

      <div className="space-y-2">
        {SURFACE_KEYS.map((sk) => {
          const hex = surfaces[sk];
          const isText = sk === 'text' || sk === 'mutedText' || sk === 'link';
          const ratio = isText ? contrastRatio(hex, surfaces.bg) : null;
          const fails = ratio !== null && ratio < 4.5;
          const isOpen = openSurf === sk;
          const locked = Boolean(design.locks[sk]);

          return (
            <div key={sk} data-editor-row={`surface.${sk}`} className="space-y-2 rounded-[12px] border border-line bg-surface p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Edit ${SURFACE_LABELS[sk]}`}
                    onClick={() => setOpenSurf(isOpen ? null : sk)}
                    className="h-8 w-8 rounded-full border border-line focus-ring"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="text-xs font-medium text-ink">{SURFACE_LABELS[sk]}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label={`${SURFACE_LABELS[sk]} hex`}
                    value={hex}
                    onChange={(e) => {
                      if (isValidHex(e.target.value)) setSurfaceColor(mode, sk, e.target.value);
                    }}
                    className="min-h-8 w-20 rounded border border-line bg-surface-2 px-1.5 font-mono text-xs text-ink"
                  />
                  <button
                    type="button"
                    aria-pressed={locked}
                    onClick={() => toggleLock(sk)}
                    className="min-h-8 rounded border border-line px-2 text-xs text-ink"
                  >
                    {locked ? 'Locked' : 'Lock'}
                  </button>
                </div>
              </div>
              {ratio !== null && (
                <div className="flex items-center justify-between text-xs">
                  <span className={fails ? 'text-red-600' : 'text-ink-muted'}>
                    On page bg {ratio.toFixed(1)}:1 {ratio >= 4.5 ? 'AA' : 'Fail'}
                  </span>
                  {fails && (
                    <button
                      type="button"
                      onClick={() => fixContrastFor(mode, 'surface', sk, surfaces.bg)}
                      className="min-h-8 rounded-chip border border-red-600 px-2 text-xs font-semibold text-red-600"
                    >
                      Fix
                    </button>
                  )}
                </div>
              )}
              {isOpen && (
                <OklchMiniPicker hex={hex} onChange={(nextHex, opts) => setSurfaceColor(mode, sk, nextHex, opts)} />
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-2 rounded-[12px] border border-line bg-surface p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Chart palette (6 series)</span>
          {cvdWarn && (
            <button
              type="button"
              onClick={() => fixChartCvd(mode)}
              className="min-h-8 rounded-chip border border-amber-600 px-2.5 text-xs font-semibold text-amber-700"
            >
              Fix CVD clash
            </button>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {charts.map((hex, i) => (
            <label key={i} className="block space-y-1 text-center text-xs">
              <input
                type="color"
                aria-label={`Chart series ${i + 1}`}
                value={hex}
                onChange={(e) => setChartColor(mode, i, e.target.value, { coalesce: true })}
                className="h-9 w-full cursor-pointer rounded border border-line bg-transparent"
              />
              <span className="font-mono text-[12px] text-ink-muted">S{i + 1}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

SurfacesTab.propTypes = {
  state: PropTypes.object.isRequired,
  mode: PropTypes.string.isRequired,
  activeTarget: PropTypes.object,
};

export function StyleTab({ state }) {
  const { design, setStyle } = state;
  const st = design.style;

  const loadFontPair = (pair) => {
    setStyle({ fontPair: pair.id });
    if (pair.gf && typeof document !== 'undefined') {
      const id = `cu-gf-${pair.id}`;
      if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${pair.gf}&display=swap`;
        document.head.appendChild(link);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-ink">Radius</span>
        <div className="flex flex-wrap gap-1.5">
          {[0, 4, 8, 12, 16, 24, 999].map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={st.radius === r}
              onClick={() => setStyle({ radius: r })}
              className={`min-h-9 rounded-chip border px-3 font-mono text-xs focus-ring ${
                st.radius === r ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
              }`}
            >
              {r === 999 ? 'Full' : r}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-ink">Density</span>
        <div className="grid grid-cols-3 gap-1.5">
          {['compact', 'comfortable', 'spacious'].map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={st.density === d}
              onClick={() => setStyle({ density: d })}
              className={`min-h-9 rounded-control border px-2 text-xs capitalize focus-ring ${
                st.density === d ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-ink">Font pair</span>
        <div className="space-y-1.5">
          {FONT_PAIRS.map((fp) => (
            <button
              key={fp.id}
              type="button"
              aria-pressed={st.fontPair === fp.id}
              onClick={() => loadFontPair(fp)}
              className={`flex min-h-10 w-full items-center justify-between rounded-control border px-3 text-left text-xs focus-ring ${
                st.fontPair === fp.id ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
              }`}
            >
              <span>{fp.label}</span>
              <span style={{ fontFamily: fp.heading }}>Aa</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink">Border</span>
          <div className="flex flex-col gap-1">
            {['none', 'hairline', 'strong'].map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={st.border === b}
                onClick={() => setStyle({ border: b })}
                className={`min-h-9 rounded-control border px-2 text-xs capitalize ${
                  st.border === b ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink">Shadow</span>
          <div className="flex flex-col gap-1">
            {['none', 'soft', 'lifted'].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={st.shadow === s}
                onClick={() => setStyle({ shadow: s })}
                className={`min-h-9 rounded-control border px-2 text-xs capitalize ${
                  st.shadow === s ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink">Heading weight</span>
          <div className="grid grid-cols-3 gap-1">
            {[500, 600, 700].map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={st.headingWeight === w}
                onClick={() => setStyle({ headingWeight: w })}
                className={`min-h-9 rounded-control border font-mono text-xs ${
                  st.headingWeight === w ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink">Contrast mode</span>
          <div className="grid grid-cols-2 gap-1">
            {['normal', 'high'].map((cm) => (
              <button
                key={cm}
                type="button"
                aria-pressed={st.contrast === cm}
                onClick={() => setStyle({ contrast: cm })}
                className={`min-h-9 rounded-control border text-xs capitalize ${
                  st.contrast === cm ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink'
                }`}
              >
                {cm}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

StyleTab.propTypes = {
  state: PropTypes.object.isRequired,
};

export function PresetsTab({ state }) {
  const { design, applyPack, setRoleColor, savedDesigns, saveNamedDesign, loadNamedDesign, deleteNamedDesign, getShareUrl } = state;
  const [q, setQ] = useState('');
  const [saveName, setSaveName] = useState('');
  const [seedHex, setSeedHex] = useState(design.light.roles.primary);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? UI_PACKS.filter((p) => (p.displayName || p.name).toLowerCase().includes(s)) : UI_PACKS;
    return list.slice(0, 24);
  }, [q]);

  const harmonies = useMemo(
    () => ['complementary', 'analogous', 'triadic', 'split', 'monochrome'].map((hm) => ({
      mode: hm,
      colors: generateHarmonyPalette(hm, seedHex),
    })),
    [seedHex],
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-[12px] border border-line bg-surface p-3">
        <span className="block text-xs font-semibold text-ink">Saved designs ({savedDesigns.length}/20)</span>
        <div className="flex gap-2">
          <input
            type="text"
            aria-label="Design name"
            placeholder="Name this palette"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            className="min-h-9 flex-1 rounded-control border border-line bg-surface-2 px-2.5 text-xs text-ink"
          />
          <button
            type="button"
            onClick={() => { saveNamedDesign(saveName); setSaveName(''); }}
            className="min-h-9 rounded-chip bg-ink px-3 text-xs font-semibold text-bg"
          >
            Save
          </button>
          <button
            type="button"
            onClick={async () => {
              try { await navigator.clipboard.writeText(getShareUrl()); } catch { /* ignore clipboard error */ }
              setCopiedUrl(true);
              setTimeout(() => setCopiedUrl(false), 1500);
            }}
            className="min-h-9 rounded-chip border border-line px-3 text-xs font-medium text-ink"
          >
            {copiedUrl ? 'Copied' : 'Share link'}
          </button>
        </div>
        {savedDesigns.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-2 rounded border border-line px-2.5 py-1.5 text-xs">
            <button type="button" onClick={() => loadNamedDesign(d)} className="font-medium text-ink hover:underline">
              {d.name}
            </button>
            <button type="button" onClick={() => deleteNamedDesign(d.id)} className="text-ink-muted hover:text-red-600">
              Delete
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-2 rounded-[12px] border border-line bg-surface p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">From a color</span>
          <input
            type="text"
            aria-label="Harmony seed hex"
            value={seedHex}
            onChange={(e) => { if (isValidHex(e.target.value)) setSeedHex(normalizeHex(e.target.value)); }}
            className="min-h-8 w-24 rounded border border-line bg-surface-2 px-2 font-mono text-xs text-ink"
          />
        </div>
        <div className="space-y-1.5">
          {harmonies.map((hItem) => (
            <button
              key={hItem.mode}
              type="button"
              onClick={() => {
                setRoleColor('light', 'primary', hItem.colors[0], { skipCascade: true });
                setRoleColor('light', 'secondary', hItem.colors[1], { skipCascade: true });
                setRoleColor('light', 'accent', hItem.colors[2], { skipCascade: true });
              }}
              className="flex min-h-9 w-full items-center justify-between rounded border border-line bg-surface-2 px-2.5 text-xs capitalize text-ink"
            >
              <span>{hItem.mode}</span>
              <span className="flex gap-1">
                {hItem.colors.map((c, idx) => (
                  <span key={idx} className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: c }} />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <input
          type="search"
          aria-label="Search pack presets"
          placeholder="Search packs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-h-10 w-full rounded-control border border-line bg-surface px-3 text-xs text-ink focus-ring"
        />
        <div className="space-y-2">
          {filtered.map((p) => (
            <div key={p.slug} className="space-y-2 rounded-[12px] border border-line bg-surface p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink">{p.displayName || p.name}</span>
                <div className="flex gap-1">
                  {[p.primary, p.secondary, p.accent, p.neutral, p.success, p.warning, p.error, p.info].map((c, idx) => (
                    <span key={idx} className="h-3 w-3 rounded-full border border-line" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => applyPack(p, true)}
                  className="min-h-8 rounded border border-line px-2.5 text-xs text-ink"
                >
                  Apply only primary
                </button>
                <button
                  type="button"
                  onClick={() => applyPack(p, false)}
                  className="min-h-8 rounded bg-ink px-2.5 text-xs font-medium text-bg"
                >
                  Apply all roles
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

PresetsTab.propTypes = {
  state: PropTypes.object.isRequired,
};
