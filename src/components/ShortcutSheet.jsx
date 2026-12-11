import { useEffect, useState } from 'react';

const SHORTCUTS = [
  ['Ctrl/Cmd + K or /', 'Open Command Palette'],
  ['Space (on /generate)', 'Generate harmony palette'],
  ['Alt + Left / Right', 'Reorder palette column'],
  ['Ctrl/Cmd + Z', 'Undo in Studio or Generator'],
  ['Shift + Ctrl/Cmd + Z', 'Redo in Studio or Generator'],
  ['?', 'Toggle this shortcut sheet'],
  ['Esc', 'Close open dialog'],
];

export function ShortcutSheet() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '?' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="font-display text-xl font-bold text-ink">Keyboard shortcuts</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded border border-line px-2.5 py-1 font-mono text-xs text-ink focus-ring"
          >
            Esc
          </button>
        </div>
        <ul className="space-y-2 text-xs">
          {SHORTCUTS.map(([keys, desc]) => (
            <li key={keys} className="flex items-center justify-between gap-3">
              <span className="text-ink-muted">{desc}</span>
              <kbd className="rounded border border-line bg-surface-2 px-2 py-0.5 font-mono text-ink">
                {keys}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
