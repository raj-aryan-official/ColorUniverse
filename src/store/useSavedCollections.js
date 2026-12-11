import { useCallback, useState } from 'react';
import { normalizeHex } from '../lib/color';
import { isStorageBlocked, readSavedPacks, writeSavedPacks } from './themePersistence';

export function useSavedCollections({ showToast, dismissToast }) {
  const [savedPacks, setSavedPacks] = useState(() => readSavedPacks());
  const [storageBlocked] = useState(() => isStorageBlocked());

  const savePack = useCallback((packData) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: String(packData.name || `Studio ${packData.primary}`).trim(),
      primary: normalizeHex(packData.primary),
      roles: packData.roles,
      savedAt: Date.now(),
    };
    setSavedPacks((prev) => {
      const next = [entry, ...prev].slice(0, 40);
      writeSavedPacks(next);
      return next;
    });
    return entry;
  }, []);

  const renameSavedPack = useCallback((id, name) => {
    const trimmed = String(name ?? '').trim();
    if (!trimmed) return;
    setSavedPacks((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, name: trimmed } : p));
      writeSavedPacks(next);
      return next;
    });
  }, []);

  const deleteSavedPack = useCallback(
    (id) => {
      let removed = null;
      let removedIdx = -1;
      setSavedPacks((prev) => {
        removedIdx = prev.findIndex((p) => p.id === id);
        if (removedIdx === -1) return prev;
        removed = prev[removedIdx];
        const next = prev.filter((p) => p.id !== id);
        writeSavedPacks(next);
        return next;
      });
      if (removed) {
        const snapshot = removed;
        const idxSnapshot = removedIdx;
        showToast(
          {
            hex: snapshot.primary,
            text: `Deleted ${snapshot.name}`,
            label: 'Collection updated',
            onUndo: () => {
              setSavedPacks((prev) => {
                const copy = [...prev];
                copy.splice(Math.min(idxSnapshot, copy.length), 0, snapshot);
                writeSavedPacks(copy);
                return copy;
              });
              dismissToast();
            },
          },
          6000,
        );
      }
    },
    [dismissToast, showToast],
  );

  const moveSavedPack = useCallback((id, dir) => {
    setSavedPacks((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx === -1 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      writeSavedPacks(next);
      return next;
    });
  }, []);

  const importSavedPacks = useCallback((entries) => {
    if (!Array.isArray(entries)) return 0;
    const valid = entries
      .filter((e) => e && typeof e.primary === 'string' && e.roles)
      .map((e) => ({
        id: e.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: String(e.name || `Imported ${e.primary}`).trim(),
        primary: normalizeHex(e.primary),
        roles: e.roles,
        savedAt: e.savedAt || Date.now(),
      }));
    setSavedPacks((prev) => {
      const next = [...valid, ...prev].slice(0, 80);
      writeSavedPacks(next);
      return next;
    });
    return valid.length;
  }, []);

  return {
    savedPacks,
    storageBlocked,
    savePack,
    renameSavedPack,
    deleteSavedPack,
    moveSavedPack,
    importSavedPacks,
  };
}
