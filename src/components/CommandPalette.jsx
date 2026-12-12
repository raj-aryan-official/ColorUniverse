import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import familiesData from '../data/familiesCatalog';
import uiPacks from '../data/packsCatalog';
import { isValidHex, normalizeHex } from '../lib/color';
import { useAppStore } from '../store/useAppStore';

export function CommandPalette() {
  const navigate = useNavigate();
  const { cmdOpen, setCmdOpen, savedPacks, toggleTheme, copyColorValue, sitePrimary, setSitePrimary } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [recentIds, setRecentIds] = useState([]);
  const inputRef = useRef(null);
  const workerRef = useRef(null);
  const reqIdRef = useRef(0);

  const actions = useMemo(
    () => [
      { id: 'act-dark', group: 'Actions', title: 'Toggle dark / light theme', sub: 'Switch appearance', hex: null, run: () => toggleTheme() },
      { id: 'act-gen', group: 'Actions', title: 'Open palette generator', sub: '/generate', hex: null, to: '/generate' },
      { id: 'act-con', group: 'Actions', title: 'Open contrast checker', sub: '/contrast', hex: null, to: '/contrast' },
      { id: 'act-conv', group: 'Actions', title: 'Open color converter', sub: '/convert', hex: null, to: '/convert' },
      { id: 'act-stu', group: 'Actions', title: 'Open studio', sub: '/studio', hex: sitePrimary, to: `/studio?p=${sitePrimary.slice(1)}` },
      { id: 'act-copy', group: 'Actions', title: `Copy primary (${sitePrimary})`, sub: 'Copy current accent', hex: sitePrimary, run: () => copyColorValue({ hex: sitePrimary, label: 'Primary' }) },
    ],
    [copyColorValue, sitePrimary, toggleTheme],
  );

  useEffect(() => {
    const onGlobalKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
        return;
      }
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !cmdOpen) {
        e.preventDefault();
        setCmdOpen(true);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [cmdOpen, setCmdOpen]);

  useEffect(() => {
    if (!cmdOpen) return undefined;
    const worker = new Worker(new URL('../workers/searchWorker.js', import.meta.url), { type: 'module' });
    workerRef.current = worker;

    const items = [
      ...actions.map((a) => ({
        id: a.id,
        group: a.group,
        title: a.title,
        sub: a.sub,
        hex: a.hex,
        to: a.to || null,
        titleLower: a.title.toLowerCase(),
        subLower: a.sub.toLowerCase(),
        hexLower: a.hex ? a.hex.slice(1).toLowerCase() : '',
      })),
      ...savedPacks.map((s) => ({
        id: `saved-${s.id}`,
        group: 'Saved',
        title: s.name,
        sub: s.primary,
        hex: s.primary,
        to: `/studio?p=${s.primary.slice(1)}`,
        titleLower: s.name.toLowerCase(),
        subLower: s.primary.toLowerCase(),
        hexLower: s.primary.slice(1).toLowerCase(),
      })),
      ...familiesData.families.map((f) => ({
        id: `fam-${f.slug}`,
        group: 'Families',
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
        title: p.name,
        sub: `${p.group} ${p.primary}`,
        hex: p.primary,
        to: `/packs/${encodeURIComponent(p.slug)}`,
        titleLower: p.name.toLowerCase(),
        subLower: `${p.group} ${p.primary}`.toLowerCase(),
        hexLower: p.primary.slice(1).toLowerCase(),
      })),
    ];

    worker.onmessage = (ev) => {
      if (ev.data?.type === 'ready') {
        worker.postMessage({ type: 'search', payload: { id: ++reqIdRef.current, query } });
      } else if (ev.data?.type === 'results' && ev.data.id === reqIdRef.current) {
        const list = ev.data.items || [];
        const trimmed = query.trim();
        if (isValidHex(trimmed)) {
          const hex = normalizeHex(trimmed);
          setResults([
            {
              id: `use-hex-${hex}`,
              group: 'Primary',
              title: `Use ${hex} as primary`,
              sub: 'Apply to site palette',
              hex,
              isUseHex: true,
            },
            ...list,
          ]);
        } else {
          setResults(list);
        }
        setActiveIdx(0);
      }
    };
    worker.postMessage({ type: 'init', payload: items });
    requestAnimationFrame(() => inputRef.current?.focus());

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmdOpen, savedPacks]);

  useEffect(() => {
    if (!cmdOpen || !workerRef.current) return;
    workerRef.current.postMessage({ type: 'search', payload: { id: ++reqIdRef.current, query } });
  }, [cmdOpen, query]);

  const displayedResults = useMemo(() => {
    const trimmed = query.trim();
    if (isValidHex(trimmed)) {
      const hex = normalizeHex(trimmed);
      return [
        {
          id: `use-hex-${hex}`,
          group: 'Primary',
          title: `Use ${hex} as primary`,
          sub: 'Apply to site palette',
          hex,
          isUseHex: true,
        },
        ...results.filter((r) => !r.isUseHex),
      ];
    }
    return results;
  }, [query, results]);

  if (!cmdOpen) return null;

  const activate = (item, shiftKey = false) => {
    if (!item) return;
    setRecentIds((prev) => [item.title, ...prev.filter((t) => t !== item.title)].slice(0, 5));
    const actionMatch = actions.find((a) => a.id === item.id);
    setCmdOpen(false);
    setQuery('');
    if (item.isUseHex || (shiftKey && item.hex)) {
      setSitePrimary(item.hex, 'picker');
      return;
    }
    if (actionMatch?.run) actionMatch.run();
    else if (item.to) navigate(item.to);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setCmdOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(displayedResults.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && displayedResults[activeIdx]) {
      e.preventDefault();
      activate(displayedResults[activeIdx], e.shiftKey);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCmdOpen(false);
      }}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-card border border-line bg-surface shadow-xl"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 634 families, 477 packs, hex, or actions..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCmdOpen(false)}
            className="rounded border border-line px-2 py-1 font-mono text-xs text-ink-muted hover:text-ink focus-ring"
          >
            Esc
          </button>
        </div>

        {recentIds.length > 0 && !query && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-surface-2 px-4 py-2 text-xs text-ink-muted">
            <span>Recent:</span>
            {recentIds.map((title) => (
              <button
                key={title}
                type="button"
                onClick={() => setQuery(title)}
                className="rounded-chip border border-line bg-surface px-2 py-0.5 text-xs text-ink hover:underline focus-ring"
              >
                {title}
              </button>
            ))}
          </div>
        )}

        <ul className="max-h-80 overflow-y-auto divide-y divide-line" role="listbox" aria-label="Search results">
          {displayedResults.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-ink-muted">No matching colors or commands.</li>
          ) : (
            displayedResults.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => activate(item)}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors focus:outline-none ${
                      active ? 'bg-surface-2 text-ink' : 'text-ink hover:bg-surface-2/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-5 w-5 shrink-0 rounded border border-line"
                        style={{ backgroundColor: item.hex || 'var(--accent)' }}
                      />
                      <div>
                        <p className="font-medium leading-tight">{item.title}</p>
                        <p className="font-mono text-xs text-ink-muted">{item.sub}</p>
                      </div>
                    </div>
                    <span className="rounded-chip border border-line px-2 py-0.5 font-mono text-xs text-ink-muted">
                      {item.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
