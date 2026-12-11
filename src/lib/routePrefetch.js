export const TOOL_LINKS = [
  { to: '/generate', label: 'Generate', desc: '5-column harmony palettes with URL sharing.' },
  { to: '/generate/image', label: 'Image to palette', desc: 'Extract dominant colors locally in browser.' },
  { to: '/gradient', label: 'Gradient maker', desc: 'OKLCH gradients with CSS, Tailwind, and SVG.' },
  { to: '/contrast', label: 'Contrast checker', desc: 'WCAG AA/AAA, APCA Lc, and lightness fix.' },
  { to: '/convert', label: 'Converter', desc: 'Convert HEX, RGB, HSL, OKLCH, and CSS names.' },
  { to: '/doctor', label: 'Palette doctor', desc: 'Audit palettes for duplicates and low contrast.' },
  { to: '/learn', label: 'Learn', desc: 'Interactive guides on OKLCH and UI scales.' },
  { to: '/saved', label: 'Saved', desc: 'Manage saved collections, export, and import.' },
];

const ROUTE_IMPORTERS = {
  '/': () => import('../pages/HomePage'),
  '/colors': () => import('../pages/ColorsPage'),
  '/space': () => import('../pages/SpacePage'),
  '/packs': () => import('../pages/PacksPage'),
  '/studio': () => import('../pages/StudioPage'),
  '/generate': () => import('../pages/GeneratePage'),
  '/generate/image': () => import('../pages/ImagePalettePage'),
  '/gradient': () => import('../pages/GradientPage'),
  '/contrast': () => import('../pages/ContrastPage'),
  '/convert': () => import('../pages/ConvertPage'),
  '/doctor': () => import('../pages/DoctorPage'),
  '/learn': () => import('../pages/LearnPage'),
  '/saved': () => import('../pages/SavedPage'),
};

const prefetched = new Set();

export function prefetchRoute(to) {
  const path = String(to ?? '').split('?')[0];
  const loader = ROUTE_IMPORTERS[path] || (path.startsWith('/colors/') ? () => import('../pages/FamilyPage') : null);
  if (!loader || prefetched.has(path)) return;
  prefetched.add(path);
  loader().catch(() => {
    prefetched.delete(path);
  });
}
