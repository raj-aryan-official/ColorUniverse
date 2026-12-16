import { createContext, useContext } from 'react';

export const PaletteContext = createContext(null);

export function usePaletteState() {
  const ctx = useContext(PaletteContext);
  if (!ctx) throw new Error('usePaletteState must be used within PaletteProvider');
  return ctx;
}
