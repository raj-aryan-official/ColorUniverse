import {
  anchoredScale,
  contrastRatio,
  deriveRoles,
  hexToOklch,
  oklabDistance,
  oklchToHex,
  readableOn,
} from './color';
import { simulateCvdHex } from './colorTools';

const USE_CASES = ['Website', 'Web app', 'Dashboard', 'Docs', 'Blog', 'Shop', 'Portfolio', 'Mobile app', 'Presentation'];
const MOODS = ['calm', 'bold', 'playful', 'serious', 'soft', 'energetic'];
const INDUSTRIES = ['Education', 'Health', 'Travel', 'Food', 'Music', 'Photography', 'Business tools', 'Non-profit', 'Gaming', 'Fashion', 'Home'];

export const FESTIVE_PACKS = [
  { slug: 'holi-gulal', name: 'Holi Gulal', group: 'Pinks', primary: '#D81B60', useCase: 'Presentation', mood: 'playful', industry: 'Home', description: 'Magenta primary, marigold accent, and warm paper neutral.' },
  { slug: 'diwali-lamp', name: 'Diwali Lamp', group: 'Oranges', primary: '#D97706', useCase: 'Shop', mood: 'bold', industry: 'Home', description: 'Amber primary, deep indigo secondary, warm stone neutral.' },
  { slug: 'chhath-dawn', name: 'Chhath Dawn', group: 'Reds', primary: '#C2410C', useCase: 'Website', mood: 'calm', industry: 'Travel', description: 'Vermilion primary, river teal secondary, pale sand neutral.' },
  { slug: 'wedding-marigold', name: 'Wedding Marigold', group: 'Yellows', primary: '#B45309', useCase: 'Portfolio', mood: 'energetic', industry: 'Fashion', description: 'Saffron gold primary, crimson accent, warm ivory neutral.' },
  { slug: 'monsoon-slate', name: 'Monsoon Slate', group: 'Teals', primary: '#0F766E', useCase: 'Web app', mood: 'calm', industry: 'Home', description: 'Deep teal primary, muted moss secondary, rain grey neutral.' },
  { slug: 'spring-meadow', name: 'Spring Meadow', group: 'Greens', primary: '#15803D', useCase: 'Blog', mood: 'soft', industry: 'Food', description: 'Fresh leaf primary, blossom coral accent, tinted neutral.' },
].map((item) => enrichPack({ ...item, ...deriveRoles(item.primary) }, 0));

export function deriveDarkVariant(pack) {
  const pOk = hexToOklch(pack.primary);
  const darkPrimary = pOk.l < 0.62 ? oklchToHex({ l: 0.68, c: Math.min(0.22, pOk.c), h: pOk.h }) : pack.primary;
  const neutScale = anchoredScale(pack.neutral || '#64748B');
  return {
    bg: neutScale[10].hex,
    surface: neutScale[9].hex,
    ink: neutScale[0].hex,
    primary: darkPrimary,
    secondary: pack.secondary,
    accent: pack.accent,
  };
}

export function enrichPack(pack, index = 0) {
  const pOk = hexToOklch(pack.primary);
  const sOk = hexToOklch(pack.secondary);
  const aOk = hexToOklch(pack.accent);
  const vibrancy = Number((((pOk.c + sOk.c + aOk.c) / 3) * 100).toFixed(1));
  const btnRatio = contrastRatio(readableOn(pack.primary), pack.primary);
  const cvdSafe =
    oklabDistance(
      simulateCvdHex(pack.error || '#DC2626', 'deuteranopia'),
      simulateCvdHex(pack.success || '#16A34A', 'deuteranopia'),
    ) >= 0.06;

  return {
    ...pack,
    useCase: pack.useCase || USE_CASES[index % USE_CASES.length],
    mood: pack.mood || MOODS[(index + Math.round(pOk.h)) % MOODS.length],
    industry: pack.industry || INDUSTRIES[(index * 3) % INDUSTRIES.length],
    themeSupport: 'both',
    passesAA: btnRatio >= 4.5,
    contrastScore: Number(btnRatio.toFixed(2)),
    cvdSafe,
    vibrancy,
    darkVariant: deriveDarkVariant(pack),
  };
}

export function getPackOfTheWeek(packs) {
  const now = new Date();
  const weekNum = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
  return packs[weekNum % packs.length];
}

export function findSimilarPacks(packs, primaryHex, k = 6) {
  return packs
    .filter((p) => p.primary.toLowerCase() !== primaryHex.toLowerCase())
    .map((p) => ({ pack: p, dist: oklabDistance(primaryHex, p.primary) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, k)
    .map((entry) => entry.pack);
}
