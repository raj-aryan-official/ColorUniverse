import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import uiPacks from '../data/packsCatalog';
import { deriveRoles, isValidHex, normalizeHex } from '../lib/color';
import { usePackPreview } from '../store/usePaletteState';
import { useAppStore } from '../store/useAppStore';
import { setAmbientDom } from '../store/themePersistence';
import { useCopiedState } from '../hooks/useCopiedState';
import { StudioSidebar } from '../components/studio/StudioSidebar';
import { StudioRoleRows } from '../components/studio/StudioRoleRows';
import { StudioContrastPanel } from '../components/studio/StudioContrastPanel';
import { LivePreview } from '../components/live-preview/LivePreview';
import { StudioUsageAndSimilar } from '../components/studio/StudioUsageAndSimilar';
import { StudioExportPanel } from '../components/studio/StudioExportPanel';

function getInitialRoles(searchParams) {
  const packSlug = searchParams.get('pack');
  const pHex = searchParams.get('p');
  if (packSlug) {
    const found = uiPacks.find((p) => p.slug === packSlug);
    if (found) {
      const base = {
        primary: found.primary,
        secondary: found.secondary,
        accent: found.accent,
        neutral: found.neutral,
        success: found.success,
        warning: found.warning,
        error: found.error,
        info: found.info,
      };
      if (pHex && isValidHex(pHex) && normalizeHex(pHex) !== found.primary) {
        return deriveRoles(normalizeHex(pHex));
      }
      return base;
    }
  }
  if (pHex && isValidHex(pHex)) return deriveRoles(normalizeHex(pHex));
  return deriveRoles('#2F45D9');
}

export default function StudioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { applySiteAccent, setSiteAccent, savePack, copyPlainText } = useAppStore();
  const { copiedKey, markCopied } = useCopiedState(1200);

  const [initialRoles] = useState(() => getInitialRoles(searchParams));
  const [history, setHistory] = useState([initialRoles]);
  const [cursor, setCursor] = useState(0);
  const [locks, setLocks] = useState({});
  const [hexDraft, setHexDraft] = useState(initialRoles.primary);

  const roles = history[cursor] ?? initialRoles;
  usePackPreview(searchParams.has('s') && cursor === 0 ? null : roles);

  useEffect(() => {
    setHexDraft(roles.primary);
    const code = roles.primary.slice(1);
    if (searchParams.get('p') !== code) {
      const next = new URLSearchParams(searchParams);
      next.set('p', code);
      setSearchParams(next, { replace: true });
    }
    if (applySiteAccent) {
      setSiteAccent(roles.primary, true);
    }
    setAmbientDom(roles.primary);
    return () => setAmbientDom(null);
  }, [applySiteAccent, roles.primary, searchParams, setSearchParams, setSiteAccent]);

  const applyPrimary = (nextHex) => {
    const clean = normalizeHex(nextHex);
    if (clean === roles.primary && cursor > 0) return;
    const derived = deriveRoles(clean, locks, roles);
    const nextHistory = [...history.slice(0, cursor + 1), derived].slice(-25);
    setHistory(nextHistory);
    setCursor(nextHistory.length - 1);
  };

  const handleFixRole = (roleKey, fixedHex) => {
    if (roleKey === 'primary') {
      applyPrimary(fixedHex);
      return;
    }
    const updated = { ...roles, [roleKey]: normalizeHex(fixedHex) };
    const nextHistory = [...history.slice(0, cursor + 1), updated].slice(-25);
    setHistory(nextHistory);
    setCursor(nextHistory.length - 1);
    setLocks((prev) => ({ ...prev, [roleKey]: true }));
  };

  const handleReset = () => {
    const nextHistory = [...history.slice(0, cursor + 1), initialRoles].slice(-25);
    setHistory(nextHistory);
    setCursor(nextHistory.length - 1);
    setLocks({});
  };

  const handleSavePalette = () => {
    const entry = savePack({
      name: `Studio ${roles.primary}`,
      primary: roles.primary,
      roles,
    });
    markCopied('saved-palette');
    copyPlainText({ text: entry.name, label: `Saved ${entry.name}`, hex: roles.primary });
  };

  const handleCopyShareLink = async () => {
    await copyPlainText({
      text: window.location.href,
      label: 'Copied share URL',
      hex: roles.primary,
    });
    markCopied('share-link');
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Palette Studio
          </h1>
          <p className="text-sm text-ink-muted">
            Click any step in any row to rebuild the system around that color. Locked roles stay unchanged.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="btn-motion rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink focus-ring"
          >
            {copiedKey === 'share-link' ? 'Copied' : 'Copy link'}
          </button>
          <button
            type="button"
            onClick={handleSavePalette}
            className="btn-motion rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-ring"
          >
            {copiedKey === 'saved-palette' ? 'Saved' : 'Save palette'}
          </button>
          <Link
            to="/saved"
            className="btn-motion rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink focus-ring"
          >
            Saved list
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <StudioSidebar
          roles={roles}
          hexDraft={hexDraft}
          setHexDraft={setHexDraft}
          applyPrimary={applyPrimary}
          canUndo={cursor > 0}
          canRedo={cursor < history.length - 1}
          canReset={roles.primary !== initialRoles.primary || Object.keys(locks).length > 0}
          onUndo={() => setCursor((c) => Math.max(0, c - 1))}
          onRedo={() => setCursor((c) => Math.min(history.length - 1, c + 1))}
          onReset={handleReset}
          applySiteAccent={applySiteAccent}
          onToggleSiteAccent={(checked) => setSiteAccent(roles.primary, checked)}
        />

        <div className="space-y-8 lg:col-span-8">
          <StudioRoleRows
            roles={roles}
            locks={locks}
            onToggleLock={(k) => setLocks((prev) => ({ ...prev, [k]: !prev[k] }))}
            onSelectPrimary={applyPrimary}
          />
          <StudioContrastPanel roles={roles} onFixRole={handleFixRole} />
          <LivePreview />
          <StudioUsageAndSimilar
            roles={roles}
            onMixPack={(pack) => {
              const updated = { ...roles, secondary: pack.secondary, accent: pack.accent };
              const nextHistory = [...history.slice(0, cursor + 1), updated].slice(-25);
              setHistory(nextHistory);
              setCursor(nextHistory.length - 1);
            }}
          />
          <StudioExportPanel roles={roles} />
        </div>
      </div>
    </div>
  );
}
