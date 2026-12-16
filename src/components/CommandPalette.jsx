import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { formatHex, parse } from 'culori';
import familiesData from '../data/familiesCatalog';
import uiPacks from '../data/packsCatalog';
import { isValidHex, normalizeHex, oklabDistance } from '../lib/color';
import { drawRandomFamily } from '../lib/shuffleBag';
import { useAppStore } from '../store/useAppStore';

const RECENT_KEY = 'cu-search-recent';

const TOOLS_LIST = [
  { id: 'tool-contrast', group: 'Tools', typeLabel: 'Tool', title: 'Contrast checker', sub: 'WCAG AA/AAA and APCA Lc', to: '/tools/contrast' },
  { id: 'tool-image', group: 'Tools', typeLabel: 'Tool', title: 'Palette from image', sub: 'Extract dominant colors locally', to: '/tools/image' },
  { id: 'tool-gradient', group: 'Tools', typeLabel: 'Tool', title: 'Gradient builder', sub: 'OKLCH gradient stops', to: '/tools/gradient' },
  { id: 'tool-cvd', group: 'Tools', typeLabel: 'Tool', title: 'Colour blindness', sub: 'Protanopia, deuteranopia, tritanopia', to: '/tools/cvd' },
  { id: 'tool-shades', group: 'Tools', typeLabel: 'Tool', title: 'Shades and tints', sub: '11-step UI scale', to: '/tools/shades' },
  { id: 'tool-convert', group: 'Tools', typeLabel: 'Tool', title: 'Converter', sub: 'HEX, RGB, HSL, OKLCH, CMYK', to: '/tools/convert' },
  { id: 'tool-compare', group: 'Tools', typeLabel: 'Tool', title: 'Compare', sub: 'DeltaE and contrast comparison', to: '/tools/compare' },
  { id: 'tool-generate', group: 'Tools', typeLabel: 'Tool', title: 'Palette generator', sub: 'Harmony-aware palettes', to: '/tools/generate' },
];

const PAGES_LIST = [
  { id: 'page-home', group: 'Pages', typeLabel: 'Page', title: 'Home', sub: '/', to: '/' },
  { id: 'page-colors', group: 'Pages', typeLabel: 'Page', title: 'Colors', sub: '/colors', to: '/colors' },
  { id: 'page-packs', group: 'Pages', typeLabel: 'Page', title: 'Packs', sub: '/packs', to: '/packs' },
  { id: 'page-tools', group: 'Pages', typeLabel: 'Page', title: 'Tools', sub: '/tools', to: '/tools' },
  { id: 'page-studio', group: 'Pages', typeLabel: 'Page', title: 'Studio', sub: '/studio', to: '/studio' },
];

function parseArbitraryColor(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (isValidHex(s)) return normalizeHex(s);
  try {
    const parsed = parse(s);
    if (parsed) {
      const hx = formatHex(parsed);
      if (hx && isValidHex(hx)) return normalizeHex(hx);
    }
  } catch {
    // ignore parse failure
  }
  return null;
}

function HighlightMatch({ text, query }) {
  const q = query.trim();
  if (!q) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return <span className="text-ink">{text}</span>;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <span>
      <span className="text-ink-muted">{before}</span>
      <strong className="font-semibold text-ink">{match}</strong>
      <span className="text-ink-muted">{after}</span>
    </span>
  );
}

HighlightMatch.propTypes = {
  text: PropTypes.string.isRequired,
  query: PropTypes.string.isRequired,
};

export function CommandPalette({ returnFocusRef }) {
  const navigate = useNavigate();
  const { theme, toggleTheme, copyColorValue, sitePrimary, setSitePrimary, setCmdOpen, showToast, reduceMotion } = useAppStore();

  const [query, setQuery] = useState('');
  const [workerReady, setWorkerReady] = useState(false);
  const [searching, setSearching] = useState(false);
  const [rawResults, setRawResults] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [liveCountText, setLiveCountText] = useState('');
  const [recentIds, setRecentIds] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  });

  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const workerRef = useRef(null);
  const reqIdRef = useRef(0);
  const lastMouseRef = useRef({ x: -1, y: -1 });

  const actionsList = useMemo(
    () => [
      {
        id: 'act-theme',
        group: 'Actions',
        typeLabel: 'Action',
        title: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
        sub: 'Toggle appearance',
        actionType: 'theme',
      },
      {
        id: 'act-random',
        group: 'Actions',
        typeLabel: 'Action',
        title: 'Random color',
        sub: 'Pick from all 634 families',
        actionType: 'random',
      },
      {
        id: 'act-copy',
        group: 'Actions',
        typeLabel: 'Action',
        title: 'Copy current color',
        sub: sitePrimary,
        actionType: 'copy',
      },
      {
        id: 'act-studio',
        group: 'Actions',
        typeLabel: 'Action',
        title: 'Open studio with current color',
        sub: `/studio?p=${sitePrimary.slice(1)}`,
        to: `/studio?p=${sitePrimary.slice(1)}`,
      },
    ],
    [theme, sitePrimary],
  );

  const allIndexItems = useMemo(
    () => [
      ...familiesData.families.map((f) => ({
        id: `fam-${f.slug}`,
        group: 'Colors',
        typeLabel: 'Color',
        title: f.name,
        sub: `${f.group} ${f.hex}`,
        hex: f.hex,
        to: `/colors/${f.slug}`,
        titleLower: f.name.toLowerCase(),
        subLower: `${f.group} ${f.hex}`.toLowerCase(),
        hexLower: f.hex.slice(1).toLowerCase(),
      })),
      ...uiPacks.map((p) => ({
        id: `pack-${p.slug}`,
        group: 'Packs',
        typeLabel: 'Pack',
        title: p.displayName || p.name,
        sub: `${p.group} ${p.primary}`,
        hex: p.primary,
        dots: [p.primary, p.secondary, p.accent, p.neutral],
        to: `/packs/${encodeURIComponent(p.slug)}`,
        titleLower: `${p.displayName || p.name} ${p.name}`.toLowerCase(),
        subLower: `${p.group} ${p.primary}`.toLowerCase(),
        hexLower: p.primary.slice(1).toLowerCase(),
      })),
      ...TOOLS_LIST.map((t) => ({
        ...t,
        titleLower: t.title.toLowerCase(),
        subLower: t.sub.toLowerCase(),
        hexLower: '',
      })),
      ...PAGES_LIST.map((pg) => ({
        ...pg,
        titleLower: pg.title.toLowerCase(),
        subLower: pg.sub.toLowerCase(),
        hexLower: '',
      })),
      ...actionsList.map((a) => ({
        ...a,
        titleLower: a.title.toLowerCase(),
        subLower: a.sub.toLowerCase(),
        hexLower: '',
      })),
    ],
    [actionsList],
  );

  const closeDialog = useCallback(() => {
    setCmdOpen(false);
    requestAnimationFrame(() => {
      returnFocusRef?.current?.focus?.();
    });
  }, [setCmdOpen, returnFocusRef]);

  // Lock page scroll with scrollbar compensation while open
  useEffect(() => {
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPad = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPad;
    };
  }, []);

  // Init search worker lazily
  useEffect(() => {
    const worker = new Worker(new URL('../workers/searchWorker.js', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    worker.onmessage = (ev) => {
      if (ev.data?.type === 'ready') {
        setWorkerReady(true);
        if (query.trim()) setSearching(true);
        worker.postMessage({ type: 'search', payload: { id: ++reqIdRef.current, query } });
      } else if (ev.data?.type === 'results' && ev.data.id === reqIdRef.current) {
        setRawResults(ev.data.items || []);
        setActiveIdx(0);
        setSearching(false);
      }
    };
    worker.postMessage({ type: 'init', payload: allIndexItems });
    return () => worker.terminate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allIndexItems]);

  useEffect(() => {
    if (!workerReady || !workerRef.current) return;
    setSearching(Boolean(query.trim()));
    workerRef.current.postMessage({ type: 'search', payload: { id: ++reqIdRef.current, query } });
  }, [query, workerReady]);

  const nearestSixColors = useMemo(() => {
    const trimmed = query.trim();
    const parsedHex = parseArbitraryColor(trimmed);
    const refHex = parsedHex || sitePrimary;
    return [...familiesData.families]
      .sort((a, b) => oklabDistance(a.hex, refHex) - oklabDistance(b.hex, refHex))
      .slice(0, 6)
      .map((f) => ({
        id: `near-${f.slug}`,
        group: 'Suggested',
        typeLabel: 'Color',
        title: f.name,
        sub: f.hex,
        hex: f.hex,
        to: `/colors/${f.slug}`,
      }));
  }, [query, sitePrimary]);

  const { groupedSections, flatItems, isNoResults } = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      const recentItems = recentIds
        .map((id) => allIndexItems.find((x) => x.id === id))
        .filter(Boolean)
        .slice(0, 6)
        .map((x) => ({ ...x, group: 'Recent' }));
      const suggestedColors = nearestSixColors.slice(0, 4);
      const sections = [];
      if (recentItems.length) sections.push({ group: 'Recent', items: recentItems, total: recentItems.length });
      sections.push({ group: 'Suggested', items: suggestedColors, total: suggestedColors.length });
      sections.push({ group: 'Tools', items: TOOLS_LIST.slice(0, 6), total: TOOLS_LIST.length });
      sections.push({ group: 'Pages', items: PAGES_LIST, total: PAGES_LIST.length });
      const flat = sections.flatMap((s) => s.items);
      return { groupedSections: sections, flatItems: flat, isNoResults: false };
    }

    const arbitraryHex = parseArbitraryColor(trimmed);
    const extra = arbitraryHex
      ? [
          {
            id: `arb-use-${arbitraryHex}`,
            group: 'Color match',
            typeLabel: 'Action',
            title: `Use ${arbitraryHex} as primary`,
            hex: arbitraryHex,
            isUseHex: true,
          },
          {
            id: `arb-studio-${arbitraryHex}`,
            group: 'Color match',
            typeLabel: 'Page',
            title: `Open ${arbitraryHex} in studio`,
            hex: arbitraryHex,
            to: `/studio?p=${arbitraryHex.slice(1)}`,
          },
        ]
      : [];

    const combined = [...extra, ...rawResults];
    if (combined.length === 0) {
      const sections = [
        { group: 'Suggested', items: nearestSixColors, total: nearestSixColors.length },
        { group: 'Tools', items: TOOLS_LIST.slice(0, 6), total: TOOLS_LIST.length },
      ];
      return { groupedSections: sections, flatItems: sections.flatMap((s) => s.items), isNoResults: true };
    }

    const order = ['Color match', 'Colors', 'Packs', 'Tools', 'Pages', 'Actions'];
    const map = new Map();
    for (const item of combined) {
      const g = item.group || 'Colors';
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(item);
    }

    const sections = [];
    for (const g of order) {
      const arr = map.get(g);
      if (!arr || !arr.length) continue;
      const limit = expandedGroups[g] ? arr.length : 6;
      sections.push({ group: g, items: arr.slice(0, limit), total: arr.length });
    }
    return { groupedSections: sections, flatItems: sections.flatMap((s) => s.items), isNoResults: false };
  }, [query, recentIds, allIndexItems, nearestSixColors, rawResults, expandedGroups]);

  // Debounced 300ms result count announcement
  useEffect(() => {
    const id = setTimeout(() => {
      if (!query.trim()) {
        setLiveCountText('');
      } else if (isNoResults) {
        setLiveCountText('No results');
      } else {
        setLiveCountText(`${flatItems.length} results`);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [query, isNoResults, flatItems.length]);

  const recordRecent = (item) => {
    if (!item?.id || item.id.startsWith('arb-') || item.id.startsWith('near-')) return;
    const next = [item.id, ...recentIds.filter((id) => id !== item.id)].slice(0, 6);
    setRecentIds(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failure
    }
  };

  const executeItem = (item, ev) => {
    if (!item) return;
    if (ev?.shiftKey && item.hex) {
      const prev = sitePrimary;
      setSitePrimary(item.hex, 'picker');
      showToast({
        hex: item.hex,
        label: `Primary set to ${item.title}`,
        text: item.hex,
        onUndo: () => setSitePrimary(prev, 'picker'),
      });
      closeDialog();
      return;
    }
    if ((ev?.metaKey || ev?.ctrlKey) && item.to) {
      window.open(item.to, '_blank', 'noopener,noreferrer');
      return;
    }

    recordRecent(item);
    if (item.isUseHex && item.hex) {
      setSitePrimary(item.hex, 'picker');
      closeDialog();
      return;
    }
    if (item.actionType === 'theme') {
      toggleTheme();
      closeDialog();
      return;
    }
    if (item.actionType === 'random') {
      const pick = drawRandomFamily(sitePrimary);
      setSitePrimary(pick.hex, 'random');
      closeDialog();
      return;
    }
    if (item.actionType === 'copy') {
      copyColorValue({ hex: sitePrimary, label: 'Primary' });
      closeDialog();
      return;
    }
    if (item.to) {
      navigate(item.to);
      closeDialog();
    }
  };

  const selectedItem = flatItems[activeIdx] || null;
  const activeOptionId = selectedItem ? `cu-opt-${selectedItem.id}` : undefined;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDialog();
      return;
    }
    if (e.key === 'Tab') {
      const focusable = dialogRef.current?.querySelectorAll('input, button, [href], [tabindex]:not([tabindex="-1"])');
      if (focusable && focusable.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length) setActiveIdx((i) => (i + 1) % flatItems.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length) setActiveIdx((i) => (i - 1 + flatItems.length) % flatItems.length);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      setActiveIdx(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      if (flatItems.length) setActiveIdx(flatItems.length - 1);
      return;
    }
    if (e.key === 'Enter' && selectedItem) {
      e.preventDefault();
      executeItem(selectedItem, e);
    }
  };

  useEffect(() => {
    if (!activeOptionId) return;
    const el = listRef.current?.querySelector(`#${CSS.escape(activeOptionId)}`);
    el?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [activeOptionId, reduceMotion]);

  let flatCursor = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-start sm:pt-[12vh]"
      style={{
        backgroundColor: theme === 'dark' ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.45)',
        animation: reduceMotion ? undefined : 'cu-sk-fade-in 180ms cubic-bezier(.2,.8,.2,1) both',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeDialog();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onKeyDown={handleKeyDown}
        className="flex h-full w-full flex-col overflow-hidden border border-line bg-surface sm:h-auto sm:max-h-[70vh] sm:w-[min(640px,calc(100vw-32px))] sm:rounded-[20px]"
        style={{
          boxShadow: '0 30px 60px -30px rgba(0,0,0,0.5)',
          animation: reduceMotion ? undefined : 'cu-stagger-in 220ms cubic-bezier(.2,.8,.2,1) both',
        }}
      >
        <div role="status" aria-live="polite" className="sr-only">
          {liveCountText}
        </div>

        {/* Top Input Row (56px) */}
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            className="shrink-0 text-ink-muted"
          >
            <circle cx="11" cy="11" r="6.5" />
            <line x1="16" y1="16" x2="20.5" y2="20.5" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cu-search-listbox"
            aria-activedescendant={activeOptionId}
            aria-label="Search colors, packs, tools"
            placeholder="Search colors, packs, tools"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              setSearching(Boolean(val.trim()));
              setExpandedGroups({});
            }}
            className="min-w-0 flex-1 bg-transparent font-sans text-[17px] text-ink placeholder:text-ink-muted focus:outline-none"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="min-h-9 rounded-chip px-2.5 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={closeDialog}
            className="inline-flex min-h-11 items-center rounded-chip px-2.5 text-xs font-medium text-ink sm:hidden"
          >
            Close
          </button>

          <kbd
            aria-hidden="true"
            className="hidden h-[22px] items-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium text-ink-muted sm:inline-flex"
          >
            Esc
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          id="cu-search-listbox"
          role="listbox"
          aria-label="Search results"
          className="flex-1 overflow-y-auto p-2"
        >
          {(!workerReady || searching) && query.trim() ? (
            <div className="space-y-1 p-1" aria-busy="true">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="cu-sk h-12 rounded-[10px]" style={{ '--sk-i': i }} />
              ))}
            </div>
          ) : (
            <>
              {isNoResults && (
                <p className="px-3 py-2 text-xs text-ink-muted">
                  Nothing matches &ldquo;{query.trim()}&rdquo;.
                </p>
              )}

              {groupedSections.map((sec) => (
                <div key={sec.group} role="group" aria-labelledby={`cu-grp-${sec.group.replace(/\s+/g, '-')}`} className="mb-2">
                  <div className="flex items-center justify-between px-3 py-1.5">
                    <span id={`cu-grp-${sec.group.replace(/\s+/g, '-')}`} className="font-sans text-[12px] font-medium text-ink-muted">{sec.group}</span>
                    {sec.group === 'Recent' ? (
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => {
                          setRecentIds([]);
                          try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ }
                        }}
                        className="text-xs text-ink-muted hover:text-ink"
                      >
                        Clear
                      </button>
                    ) : sec.total > sec.items.length ? (
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => setExpandedGroups((prev) => ({ ...prev, [sec.group]: true }))}
                        className="text-xs text-ink-muted hover:text-ink"
                      >
                        Show all {sec.total}
                      </button>
                    ) : null}
                  </div>

                  {sec.items.map((item) => {
                    flatCursor += 1;
                    const idx = flatCursor;
                    const isSelected = idx === activeIdx;
                    return (
                      <div
                        key={item.id}
                        id={`cu-opt-${item.id}`}
                        role="option"
                        aria-selected={isSelected}
                        onClick={(e) => executeItem(item, e)}
                        onPointerMove={(e) => {
                          if (lastMouseRef.current.x === e.clientX && lastMouseRef.current.y === e.clientY) return;
                          lastMouseRef.current = { x: e.clientX, y: e.clientY };
                          if (activeIdx !== idx) setActiveIdx(idx);
                        }}
                        className={`relative flex h-12 cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 transition-colors duration-100 ${
                          isSelected ? 'bg-surface-2' : ''
                        }`}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-2 left-0 top-2 w-[2px] rounded-full"
                            style={{ backgroundColor: 'var(--p-ui, var(--p))' }}
                          />
                        )}

                        <div className="flex min-w-0 items-center gap-3">
                          {item.dots ? (
                            <span className="grid h-7 w-7 shrink-0 grid-cols-2 gap-0.5 rounded-[6px] border border-line p-0.5">
                              {item.dots.map((d, di) => (
                                <span key={di} className="rounded-[2px]" style={{ backgroundColor: d }} />
                              ))}
                            </span>
                          ) : item.hex ? (
                            <span
                              className="h-7 w-7 shrink-0 rounded-full border border-line"
                              style={{ backgroundColor: item.hex }}
                            />
                          ) : null}

                          <span className="truncate font-sans text-[15px] font-medium">
                            <HighlightMatch text={item.title} query={query} />
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          {item.hex && item.typeLabel === 'Color' && (
                            <span className="font-mono text-[13px] text-ink-muted">{item.hex}</span>
                          )}
                          <span className="font-sans text-[12px] text-ink-muted">{item.typeLabel}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </div>

        {/* Footer Hints (Desktop, hidden on touch) */}
        <div
          aria-hidden="true"
          className="hidden h-10 shrink-0 items-center justify-between border-t border-line px-4 text-xs text-ink-muted [@media(hover:hover)]:sm:flex"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="inline-flex h-[22px] items-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium">↑</kbd>
              <kbd className="inline-flex h-[22px] items-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium">↓</kbd>
              <span>to move</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="inline-flex h-[22px] items-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium">Enter</kbd>
              <span>to open</span>
            </span>
            {selectedItem?.hex && (
              <span className="inline-flex items-center gap-1">
                <kbd className="inline-flex h-[22px] items-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium">Shift+Enter</kbd>
                <span>to use as primary</span>
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className="inline-flex h-[22px] items-center rounded-[6px] border border-line bg-surface-2 px-1.5 font-sans text-[12px] font-medium">Esc</kbd>
            <span>to close</span>
          </span>
        </div>
      </div>
    </div>
  );
}

CommandPalette.propTypes = {
  returnFocusRef: PropTypes.object,
};
