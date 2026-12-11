import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useAppStore } from '../../store/useAppStore';
import { useCopiedState } from '../../hooks/useCopiedState';
import { downloadStyleGuidePng, formatExportCode } from '../../lib/styleGuideExport';

const TABS = [
  { key: 'css', label: 'CSS' },
  { key: 'tailwind', label: 'Tailwind v3' },
  { key: 'tailwind4', label: 'Tailwind v4' },
  { key: 'scss', label: 'SCSS' },
  { key: 'json', label: 'JSON' },
  { key: 'android', label: 'Android XML' },
  { key: 'swiftui', label: 'SwiftUI' },
  { key: 'flutter', label: 'Flutter' },
];

export function StudioExportPanel({ roles }) {
  const [tab, setTab] = useState('css');
  const { copyPlainText, theme } = useAppStore();
  const { copiedKey, markCopied } = useCopiedState();

  const code = useMemo(() => formatExportCode(roles, tab), [roles, tab]);

  const handleCopy = async () => {
    await copyPlainText({ text: code, label: `Copied ${tab.toUpperCase()} export`, hex: roles.primary });
    markCopied('export-code');
  };

  return (
    <section className="space-y-3 rounded-card border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-ink">Export tokens</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-pressed={tab === t.key}
              className={`rounded-chip border px-2.5 py-1 text-xs font-medium focus-ring ${
                tab === t.key ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleCopy}
            className="btn-motion rounded-control bg-ink px-3.5 py-1.5 text-xs font-semibold text-bg focus-ring"
          >
            {copiedKey === 'export-code' ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadStyleGuidePng(roles, `studio-${roles.primary.slice(1)}`, theme)}
            className="btn-motion rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold text-ink focus-ring"
          >
            Download style guide
          </button>
        </div>
      </div>

      <pre className="max-h-64 overflow-auto rounded-control border border-line bg-surface-2 p-4 font-mono text-xs text-ink">
        <code>{code}</code>
      </pre>
    </section>
  );
}

StudioExportPanel.propTypes = {
  roles: PropTypes.object.isRequired,
};
