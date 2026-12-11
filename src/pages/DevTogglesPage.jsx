import { ThemeSwitch } from '../components/ThemeSwitch';
import { useAppStore } from '../store/useAppStore';

function SplitDiscSwitch({ theme, onToggle }) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Split disc dark mode"
      onClick={onToggle}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface focus-ring"
    >
      <svg
        viewBox="0 0 28 28"
        className="h-7 w-7 transition-transform duration-500"
        style={{ transform: `rotate(${isDark ? 180 : 0}deg)` }}
        aria-hidden="true"
      >
        <circle cx="14" cy="14" r="11" fill="#F7F5EF" stroke="currentColor" strokeWidth="1.5" />
        <path d="M14 3a11 11 0 0 1 0 22z" fill="#16140F" />
      </svg>
    </button>
  );
}

export default function DevTogglesPage() {
  const { theme, toggleTheme } = useAppStore();

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-1.5 border-b border-line pb-6">
        <h1 className="font-display text-4xl font-bold text-ink">Theme toggle comparison</h1>
        <p className="text-sm text-ink-muted">
          Compare Eclipse (default) against Split Disc. Current theme: {theme}.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-card border border-line bg-surface p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Eclipse (Default)</h2>
            <p className="text-xs text-ink-muted">44×44 hit area, 8 staggered rays, masked crescent moon.</p>
          </div>
          <ThemeSwitch theme={theme} onToggle={toggleTheme} />
        </div>

        <div className="flex items-center justify-between rounded-card border border-line bg-surface p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Split disc</h2>
            <p className="text-xs text-ink-muted">Half paper, half ink disc that rotates 180 degrees.</p>
          </div>
          <SplitDiscSwitch theme={theme} onToggle={toggleTheme} />
        </div>
      </div>
    </div>
  );
}
