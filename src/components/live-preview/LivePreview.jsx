import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { contrastRatio, readableOn } from '../../lib/color';

const CVD_MATRICES = {
  protanopia: '0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 0 1 0',
  deuteranopia: '0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 0 1 0',
  tritanopia: '0.95 0.05 0 0 0 0 0.433 0.567 0 0 0 0.475 0.525 0 0 0 0 0 1 0',
  achromatopsia: '0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0 0 0 1 0',
};
import {
  ROLE_KEYS,
  designToCssVars,
  exportDesignTokens,
  hasChartCvdCollision,
} from '../../lib/paletteDesign';
import { usePaletteState } from '../../store/usePaletteState';
import { EditorTabsPanel } from './EditorTabsPanel';
import {
  DashboardScreen,
  DataTableScreen,
  FormSettingsScreen,
  LandingScreen,
  PricingCheckoutScreen,
} from './NorthwindScreens';

const SCREENS = [
  ['landing', 'Landing'],
  ['dashboard', 'Dashboard'],
  ['form', 'Form & settings'],
  ['table', 'Data table'],
  ['pricing', 'Pricing & checkout'],
];

const WIDTHS = [
  ['desktop', 'Desktop', 1100],
  ['tablet', 'Tablet', 768],
  ['mobile', 'Mobile', 390],
];

const CVD_MODES = [
  ['normal', 'Normal'],
  ['protanopia', 'Protanopia'],
  ['deuteranopia', 'Deuteranopia'],
  ['tritanopia', 'Tritanopia'],
  ['achromatopsia', 'Achromatopsia'],
];

export function LivePreview({ compact = false }) {
  const state = usePaletteState();
  const { design, canUndo, canRedo, undo, redo, resetRoles, resetAll, fixContrastFor, getShareUrl } = state;

  const [previewMode, setPreviewMode] = useState('light');
  const [widthKey, setWidthKey] = useState('desktop');
  const [screen, setScreen] = useState('landing');
  const [forcedState, setForcedState] = useState('normal');
  const [inspectOn, setInspectOn] = useState(false);
  const [cvdMode, setCvdMode] = useState('normal');
  const [editorTab, setEditorTab] = useState('roles');
  const [activeTarget, setActiveTarget] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [checksOpen, setChecksOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFmt, setExportFmt] = useState('css');
  const [copiedMsg, setCopiedMsg] = useState('');
  const [sheetSnap, setSheetSnap] = useState('peek'); // peek | half | full
  const [inspectAnnounce, setInspectAnnounce] = useState('');

  const previewRef = useRef(null);
  const editorRef = useRef(null);

  const cssVars = useMemo(() => designToCssVars(design, previewMode), [design, previewMode]);
  const targetWidth = WIDTHS.find((w) => w[0] === widthKey)?.[2] || 1100;

  // Global keyboard shortcuts for full editor
  useEffect(() => {
    const onKeyDown = (e) => {
      const el = document.activeElement;
      const inInput = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (inInput || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'i' || e.key === 'I') setInspectOn((v) => !v);
      if (e.key === 'd' || e.key === 'D') setPreviewMode((m) => (m === 'light' ? 'dark' : 'light'));
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        setScreen(SCREENS[Number(e.key) - 1][0]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  // Live contrast & parity checks
  const issues = useMemo(() => {
    const set = design[previewMode];
    const list = [];
    const pairs = [
      ['Main text on page bg', set.surfaces.text, set.surfaces.bg, 'surface', 'text', set.surfaces.bg],
      ['Muted text on page bg', set.surfaces.mutedText, set.surfaces.bg, 'surface', 'mutedText', set.surfaces.bg],
      ['Link on page bg', set.surfaces.link, set.surfaces.bg, 'surface', 'link', set.surfaces.bg],
      ['On-primary on primary', set.surfaces.onPrimary, set.roles.primary, 'surface', 'onPrimary', set.roles.primary],
    ];
    for (const [label, fg, bg, tType, key, refBg] of pairs) {
      const r = contrastRatio(fg, bg);
      if (r < 4.5) list.push({ label, ratio: r, type: tType, key, bg: refBg });
    }
    for (const rk of ROLE_KEYS) {
      const fill = set.roles[rk];
      const ink = readableOn(fill);
      const r = contrastRatio(ink, fill);
      if (r < 4.5) list.push({ label: `${rk} button text`, ratio: r, type: 'role', key: rk, bg: ink });
    }
    if (hasChartCvdCollision(set.charts)) {
      list.push({ label: 'Chart series CVD collision', ratio: 0, type: 'chart', key: 'charts', bg: set.surfaces.bg });
    }
    return list;
  }, [design, previewMode]);

  const handleInspectClick = (e) => {
    if (!inspectOn) return;
    const hit = e.target.closest('[data-lp-role], [data-lp-surface]');
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    const role = hit.getAttribute('data-lp-role');
    const surface = hit.getAttribute('data-lp-surface');
    const label = hit.getAttribute('data-lp-label') || (role ? `Role, ${role}` : `Surface, ${surface}`);
    setInspectAnnounce(`Selected: ${label}`);

    const target = role ? { type: 'role', key: role } : { type: 'surface', key: surface };
    setActiveTarget(target);
    setEditorTab(role ? 'roles' : compact ? 'roles' : 'surfaces');
    if (sheetSnap === 'peek') setSheetSnap('half');

    requestAnimationFrame(() => {
      const row = editorRef.current?.querySelector(`[data-editor-row="${target.type}.${target.key}"]`);
      row?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleInspectMove = (e) => {
    if (!inspectOn) {
      if (hoverInfo) setHoverInfo(null);
      return;
    }
    const hit = e.target.closest('[data-lp-role], [data-lp-surface]');
    const wrap = previewRef.current;
    if (!hit || !wrap) {
      setHoverInfo(null);
      return;
    }
    const r = hit.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    setHoverInfo({
      label: hit.getAttribute('data-lp-label') || 'Token',
      left: r.left - wr.left,
      top: r.top - wr.top,
      width: r.width,
      height: r.height,
    });
  };

  const handleLiveCssVar = (name, val) => {
    if (previewRef.current) {
      requestAnimationFrame(() => {
        previewRef.current?.style.setProperty(name, val);
      });
    }
  };

  const exportText = useMemo(() => exportDesignTokens(design, exportFmt), [design, exportFmt]);

  const ScreenComp =
    screen === 'dashboard'
      ? DashboardScreen
      : screen === 'form'
        ? FormSettingsScreen
        : screen === 'table'
          ? DataTableScreen
          : screen === 'pricing'
            ? PricingCheckoutScreen
            : LandingScreen;

  const previewNode = (
    <div className="min-w-0 flex-1 space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Preview theme" className="inline-flex rounded-chip border border-line bg-surface-2 p-0.5">
            {['light', 'dark'].map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={previewMode === m}
                onClick={() => setPreviewMode(m)}
                className={`min-h-9 rounded-chip px-3 text-xs font-medium capitalize focus-ring ${
                  previewMode === m ? 'bg-ink text-bg' : 'text-ink-muted'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Preview width" className="inline-flex rounded-chip border border-line bg-surface-2 p-0.5">
            {WIDTHS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={widthKey === k}
                onClick={() => setWidthKey(k)}
                className={`min-h-9 rounded-chip px-2.5 text-xs font-medium focus-ring ${
                  widthKey === k ? 'bg-ink text-bg' : 'text-ink-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Preview screen"
            value={screen}
            onChange={(e) => setScreen(e.target.value)}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-xs font-medium text-ink focus-ring"
          >
            {SCREENS.map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={inspectOn}
            onClick={() => setInspectOn((v) => !v)}
            className={`min-h-9 rounded-chip border px-3 text-xs font-medium focus-ring ${
              inspectOn ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
            }`}
          >
            Edit by clicking
          </button>

          <select
            aria-label="Component state"
            value={forcedState}
            onChange={(e) => setForcedState(e.target.value)}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2 text-xs text-ink focus-ring"
          >
            <option value="normal">State: Normal</option>
            <option value="hover">State: Hover</option>
            <option value="focus">State: Focus</option>
            <option value="active">State: Active</option>
            <option value="disabled">State: Disabled</option>
          </select>

          <select
            aria-label="Color blindness simulation"
            value={cvdMode}
            onChange={(e) => setCvdMode(e.target.value)}
            className="min-h-9 rounded-control border border-line bg-surface-2 px-2 text-xs text-ink focus-ring"
          >
            {CVD_MODES.map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>

          <button type="button" disabled={!canUndo} onClick={undo} className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-xs text-ink disabled:opacity-40 focus-ring">
            Undo
          </button>
          <button type="button" disabled={!canRedo} onClick={redo} className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-xs text-ink disabled:opacity-40 focus-ring">
            Redo
          </button>
          <button type="button" onClick={resetRoles} className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-xs text-ink focus-ring">
            Reset roles
          </button>
          {!compact && (
            <button type="button" onClick={resetAll} className="min-h-9 rounded-control border border-line bg-surface-2 px-2.5 text-xs text-ink focus-ring">
              Reset all
            </button>
          )}
          <button
            type="button"
            aria-expanded={exportOpen}
            onClick={() => setExportOpen((v) => !v)}
            className="min-h-9 rounded-chip px-3 text-xs font-semibold focus-ring"
            style={{ backgroundColor: 'var(--p-ui, var(--p))', color: 'var(--p-ui-ink, var(--p-ink))' }}
          >
            Copy tokens
          </button>
        </div>
      </div>

      {/* Export drawer */}
      {exportOpen && (
        <div className="space-y-3 rounded-[16px] border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                ['css', 'CSS'],
                ['tailwind-v4', 'Tailwind v4'],
                ['tailwind-v3', 'Tailwind v3'],
                ['scss', 'SCSS'],
                ['json', 'W3C JSON'],
                ['figma', 'Figma JSON'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={exportFmt === id}
                  onClick={() => setExportFmt(id)}
                  className={`min-h-8 rounded-chip border px-2.5 text-xs ${
                    exportFmt === id ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  try { await navigator.clipboard.writeText(exportText); } catch { /* ignore clipboard error */ }
                  setCopiedMsg('Tokens copied');
                  setTimeout(() => setCopiedMsg(''), 1500);
                }}
                className="min-h-8 rounded-chip bg-ink px-3 text-xs font-medium text-bg"
              >
                {copiedMsg || 'Copy'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  try { await navigator.clipboard.writeText(getShareUrl()); } catch { /* ignore clipboard error */ }
                  setCopiedMsg('Share link copied');
                  setTimeout(() => setCopiedMsg(''), 1500);
                }}
                className="min-h-8 rounded-chip border border-line px-3 text-xs text-ink"
              >
                Share link
              </button>
            </div>
          </div>
          <pre className="max-h-48 overflow-auto rounded-control border border-line bg-surface-2 p-3 font-mono text-xs text-ink">
            {exportText}
          </pre>
        </div>
      )}

      {/* CVD SVG Filter */}
      {cvdMode !== 'normal' && CVD_MATRICES[cvdMode] && (
        <svg className="sr-only" aria-hidden="true">
          <defs>
            <filter id="cu-lp-cvd">
              <feColorMatrix type="matrix" values={CVD_MATRICES[cvdMode]} />
            </filter>
          </defs>
        </svg>
      )}

      <div aria-live="polite" className="sr-only">{inspectAnnounce}</div>

      {/* Preview Frame */}
      <div className="overflow-hidden rounded-[16px] border border-line bg-surface-2 p-2 sm:p-4">
        <div
          ref={previewRef}
          role="region"
          aria-label="Live product preview"
          onClick={handleInspectClick}
          onMouseMove={handleInspectMove}
          onMouseLeave={() => setHoverInfo(null)}
          className="relative mx-auto overflow-hidden rounded-[12px] border border-line transition-[max-width] duration-300"
          style={{
            ...cssVars,
            maxWidth: `${targetWidth}px`,
            width: '100%',
            backgroundColor: 'var(--lp-bg)',
            color: 'var(--lp-text)',
            fontFamily: 'var(--lp-b-font)',
            filter: cvdMode !== 'normal' ? 'url(#cu-lp-cvd)' : undefined,
          }}
        >
          <ScreenComp forcedState={forcedState} />

          {inspectOn && hoverInfo && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-30 rounded"
              style={{
                left: `${hoverInfo.left - 4}px`,
                top: `${hoverInfo.top - 4}px`,
                width: `${hoverInfo.width + 8}px`,
                height: `${hoverInfo.height + 8}px`,
                outline: '2px solid var(--lp-focus)',
              }}
            >
              <span
                className="absolute -top-6 left-0 whitespace-nowrap rounded px-2 py-0.5 font-mono text-xs font-medium"
                style={{ backgroundColor: 'var(--lp-focus)', color: '#FFFFFF' }}
              >
                {hoverInfo.label}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Checks Bar */}
      <div className="rounded-[12px] border border-line bg-surface px-4 py-2.5 text-xs">
        <button
          type="button"
          aria-expanded={checksOpen}
          onClick={() => setChecksOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left font-medium text-ink focus-ring"
        >
          <span>Checks: {issues.length === 0 ? 'All pass' : `${issues.length} issues`}</span>
          <span className="font-mono text-ink-muted">{checksOpen ? 'Hide' : 'Show'}</span>
        </button>
        {checksOpen && (
          <div className="mt-3 space-y-2 border-t border-line pt-3">
            {issues.length === 0 ? (
              <p className="text-ink-muted">Every checked text, button, and chart pair meets contrast targets.</p>
            ) : (
              issues.map((iss, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-red-600">
                    {iss.label} {iss.ratio > 0 ? `(${iss.ratio.toFixed(1)}:1)` : ''}
                  </span>
                  {iss.type !== 'chart' && (
                    <button
                      type="button"
                      onClick={() => fixContrastFor(previewMode, iss.type, iss.key, iss.bg)}
                      className="min-h-8 rounded-chip border border-red-600 px-2.5 text-xs font-semibold text-red-600"
                    >
                      Fix
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (compact) {
    return (
      <section aria-label="Live product preview" className="mx-auto w-full max-w-[1280px] space-y-4 px-4 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-ink">
              See it on a real product
            </h2>
            <p className="text-base text-ink-muted">
              Edit roles, surfaces, and style live across five screens.
            </p>
          </div>
          <Link
            to="/studio"
            className="inline-flex min-h-10 items-center gap-2 rounded-chip border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-all hover:-translate-y-0.5 hover:border-[var(--p)] focus-ring"
          >
            <span>Open full editor</span>
            <span aria-hidden="true" className="font-mono text-[var(--p-text)]">→</span>
          </Link>
        </div>

        {previewNode}

        <div ref={editorRef} className="rounded-[16px] border border-line bg-surface p-4">
          <EditorTabsPanel
            compact
            state={state}
            mode={previewMode}
            tab={editorTab}
            setTab={setEditorTab}
            activeTarget={activeTarget}
            onLiveCssVar={handleLiveCssVar}
          />
        </div>
      </section>
    );
  }

  return (
    <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Desktop Sticky Left Editor (360px) */}
      <aside
        ref={editorRef}
        aria-label="Palette editor"
        className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100svh-6rem)] lg:w-[360px] lg:shrink-0 lg:overflow-y-auto lg:rounded-[16px] lg:border lg:border-line lg:bg-surface lg:p-4"
      >
        <EditorTabsPanel
          state={state}
          mode={previewMode}
          tab={editorTab}
          setTab={setEditorTab}
          activeTarget={activeTarget}
          onLiveCssVar={handleLiveCssVar}
        />
      </aside>

      {previewNode}

      {/* Mobile Bottom Sheet Editor */}
      <div className="lg:hidden">
        <div className="fixed bottom-0 left-0 right-0 z-40 rounded-t-[20px] border-t border-line bg-surface px-4 pb-4 pt-2 shadow-lg">
          <div className="flex items-center justify-between pb-2">
            <button
              type="button"
              aria-label="Toggle editor sheet"
              onClick={() => setSheetSnap((s) => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'))}
              className="mx-auto h-1.5 w-12 rounded-full bg-line-strong"
            />
            <button
              type="button"
              onClick={() => setSheetSnap((s) => (s === 'peek' ? 'half' : 'peek'))}
              className="min-h-9 rounded-chip border border-line px-3 text-xs font-semibold text-ink"
            >
              {sheetSnap === 'peek' ? 'Edit' : 'Close'}
            </button>
          </div>
          {sheetSnap !== 'peek' && (
            <div className={sheetSnap === 'full' ? 'max-h-[75svh] overflow-y-auto' : 'max-h-[42svh] overflow-y-auto'}>
              <EditorTabsPanel
                state={state}
                mode={previewMode}
                tab={editorTab}
                setTab={setEditorTab}
                activeTarget={activeTarget}
                onLiveCssVar={handleLiveCssVar}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

LivePreview.propTypes = {
  compact: PropTypes.bool,
};
