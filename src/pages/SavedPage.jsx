import { useState } from 'react';
import { Link } from 'react-router-dom';
import { readableOn } from '../lib/color';
import { useAppStore } from '../store/useAppStore';

export default function SavedPage() {
  const { savedPacks, renameSavedPack, deleteSavedPack, copyColorValue } = useAppStore();
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Saved palettes ({savedPacks.length})
          </h1>
          <p className="text-sm text-ink-muted">
            Custom palettes saved from Studio are persisted locally in your browser. Open any palette to restore its exact primary and role state.
          </p>
        </div>

        <Link
          to="/studio"
          className="btn-motion inline-flex h-10 shrink-0 items-center rounded-control bg-ink px-5 text-sm font-semibold text-bg focus-ring"
        >
          Open studio
        </Link>
      </header>

      {savedPacks.length === 0 ? (
        <div className="rounded-card border border-line bg-surface p-10 text-center">
          <p className="font-display text-xl font-semibold text-ink">
            No saved palettes yet.
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Open Studio, pick a primary color, and click Save palette to store it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {savedPacks.map((pack) => {
            const swatchColors = [
              pack.roles?.primary ?? pack.primary,
              pack.roles?.secondary,
              pack.roles?.accent,
              pack.roles?.neutral,
            ].filter(Boolean);

            return (
              <article
                key={pack.id}
                className="flex flex-col justify-between gap-4 rounded-card border border-line bg-surface p-5"
              >
                <div className="space-y-3">
                  <div className="grid h-16 grid-cols-4 overflow-hidden rounded-control border border-line">
                    {swatchColors.map((hex, i) => (
                      <button
                        key={`${pack.id}-sw-${i}`}
                        type="button"
                        onClick={() => copyColorValue({ hex, label: pack.name })}
                        aria-label={`Copy ${hex} from ${pack.name}`}
                        className="flex items-end p-1.5 font-mono text-[10px] font-semibold focus-ring"
                        style={{ backgroundColor: hex, color: readableOn(hex) }}
                      >
                        {hex}
                      </button>
                    ))}
                  </div>

                  {editingId === pack.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        aria-label={`Edit name for ${pack.name}`}
                        className="h-9 min-w-0 flex-1 rounded-control border border-line bg-surface-2 px-2.5 text-sm text-ink focus-ring"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          renameSavedPack(pack.id, draftName);
                          setEditingId(null);
                        }}
                        className="btn-motion rounded-control bg-ink px-3 py-1.5 text-xs font-semibold text-bg focus-ring"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-control border border-line px-2.5 py-1.5 text-xs text-ink-muted focus-ring"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink">{pack.name}</h2>
                      <p className="font-mono text-xs text-ink-muted">Primary {pack.primary}</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <Link
                    to={`/studio?p=${pack.primary.slice(1)}`}
                    className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold text-ink focus-ring"
                  >
                    Open
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(pack.id);
                        setDraftName(pack.name);
                      }}
                      className="rounded-control border border-line px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedPack(pack.id)}
                      aria-label={`Delete ${pack.name}`}
                      className="rounded-control border border-line px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-red-600 focus-ring"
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
