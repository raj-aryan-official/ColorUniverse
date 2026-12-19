import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';

export default function SavedPage() {
  const {
    savedPacks,
    renameSavedPack,
    deleteSavedPack,
    moveSavedPack,
    importSavedPacks,
    storageBlocked,
    copyPlainText,
  } = useAppStore();
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [query, setQuery] = useState('');
  const fileRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedPacks;
    return savedPacks.filter(
      (p) => p.name.toLowerCase().includes(q) || p.primary.toLowerCase().includes(q),
    );
  }, [query, savedPacks]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(savedPacks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'color-universe-collections.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const count = importSavedPacks(parsed);
      copyPlainText({ text: `${count} palettes imported`, label: 'Imported' });
    } catch {
      copyPlainText({ text: 'Invalid JSON file', label: 'Import failed' });
    }
    e.target.value = '';
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Saved palettes ({savedPacks.length})
          </h1>
          <p className="text-sm text-ink-muted">
            Collections stored in browser localStorage. Reorder, rename, search, or export JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved..."
            aria-label="Search saved palettes"
            className="h-10 w-48 rounded-control border border-line bg-surface px-3 text-xs text-ink focus-ring"
          />
          <button
            type="button"
            onClick={handleExport}
            disabled={savedPacks.length === 0}
            className="h-10 rounded-control border border-line bg-surface px-3.5 text-xs font-semibold text-ink disabled:opacity-40 focus-ring"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-10 rounded-control border border-line bg-surface px-3.5 text-xs font-semibold text-ink focus-ring"
          >
            Import JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
          <Link
            to="/studio"
            className="btn-motion inline-flex h-10 items-center rounded-control bg-ink px-4 text-xs font-semibold text-bg focus-ring"
          >
            Open studio
          </Link>
        </div>
      </header>

      {storageBlocked && (
        <p className="rounded-control border border-line bg-surface-2 px-4 py-3 text-xs text-ink">
          Browser localStorage is blocked in this session. Saved palettes will stay in memory until reload.
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-card border border-line bg-surface p-10 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            {savedPacks.length === 0 ? 'No saved palettes yet.' : 'No saved palettes match your search.'}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Build a palette in Studio or Generator and click Save palette to keep it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pack, idx) => {
            const swatches = [pack.roles.primary, pack.roles.secondary, pack.roles.accent, pack.roles.neutral];
            const isEditing = editingId === pack.id;
            return (
              <article key={pack.id} className="overflow-hidden rounded-card border border-line bg-surface">
                <div className="grid h-16 grid-cols-4 border-b border-line">
                  {swatches.map((hex, i) => (
                    <button
                      key={`${pack.id}-${i}`}
                      type="button"
                      onClick={() => copyPlainText({ text: hex, label: hex, hex })}
                      aria-label={`Copy ${hex}`}
                      className="flex items-end p-1.5 font-mono text-xs font-semibold focus-ring"
                      style={{ backgroundColor: hex, color: '#FFFFFF' }}
                    >
                      {hex}
                    </button>
                  ))}
                </div>
                <div className="space-y-3 p-4">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        renameSavedPack(pack.id, draftName);
                        setEditingId(null);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        aria-label={`Edit name for ${pack.name}`}
                        className="h-9 flex-1 rounded-control border border-line bg-surface px-2.5 text-sm text-ink focus-ring"
                      />
                      <button type="submit" className="rounded-control bg-ink px-3 text-xs font-semibold text-bg focus-ring">
                        Save
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold text-ink">{pack.name}</h2>
                      <span className="font-mono text-xs text-ink-muted">{pack.primary}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={pack.roles.slug ? `/studio?pack=${encodeURIComponent(pack.roles.slug)}` : `/studio?p=${pack.primary.slice(1)}`}
                      className="rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink focus-ring"
                    >
                      Load in Studio
                    </Link>
                    <button
                      type="button"
                      onClick={() => moveSavedPack(pack.id, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${pack.name} up`}
                      className="rounded-control border border-line px-2 py-1.5 font-mono text-xs text-ink disabled:opacity-40 focus-ring"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSavedPack(pack.id, 1)}
                      disabled={idx === filtered.length - 1}
                      aria-label={`Move ${pack.name} down`}
                      className="rounded-control border border-line px-2 py-1.5 font-mono text-xs text-ink disabled:opacity-40 focus-ring"
                    >
                      Dn
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(pack.id);
                        setDraftName(pack.name);
                      }}
                      className="rounded-control border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-2 focus-ring"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedPack(pack.id)}
                      aria-label={`Delete ${pack.name}`}
                      className="rounded-control border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
