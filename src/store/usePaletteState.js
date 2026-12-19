import { createContext, useContext, useEffect, useRef } from 'react';

export const PaletteContext = createContext(null);

export function usePaletteState() {
  const ctx = useContext(PaletteContext);
  if (!ctx) throw new Error('usePaletteState must be used within PaletteProvider');
  return ctx;
}

// A history edit changes the applyPack callback. Only seed a new source palette once.
export function usePackPreview(roles) {
  const { applyPack } = usePaletteState();
  const last = useRef(null);
  useEffect(() => {
    if (!roles || last.current === roles) return;
    last.current = roles;
    applyPack(roles);
  }, [roles, applyPack]);
}
