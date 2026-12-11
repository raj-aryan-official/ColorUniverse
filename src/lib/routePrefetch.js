export const TOOL_LINKS = [
  { to: '/tools/generate', label: 'Generate', desc: '5-column harmony palettes with URL sharing.' },
  { to: '/tools/image', label: 'Image', desc: 'Extract dominant colors locally in browser.' },
  { to: '/tools/gradient', label: 'Gradient', desc: 'OKLCH gradients with CSS, Tailwind, and SVG.' },
  { to: '/tools/contrast', label: 'Contrast', desc: 'WCAG AA/AAA, APCA Lc, and lightness fix.' },
  { to: '/tools/convert', label: 'Convert', desc: 'Convert HEX, RGB, HSL, OKLCH, and CSS names.' },
  { to: '/tools/doctor', label: 'Doctor', desc: 'Audit palettes for duplicates and low contrast.' },
];

const ROUTE_IMPORTERS = {
  '/': () => import('../pages/HomePage'),
  '/colors': () => import('../pages/ColorsPage'),
  '/space': () => import('../pages/SpacePage'),
  '/packs': () => import('../pages/PacksPage'),
  '/studio': () => import('../pages/StudioPage'),
  '/tools': () => import('../pages/ToolsPage'),
  '/tools/generate': () => import('../pages/GeneratePage'),
  '/tools/image': () => import('../pages/ImagePalettePage'),
  '/tools/gradient': () => import('../pages/GradientPage'),
  '/tools/contrast': () => import('../pages/ContrastPage'),
  '/tools/convert': () => import('../pages/ConvertPage'),
  '/tools/doctor': () => import('../pages/DoctorPage'),
  '/saved': () => import('../pages/SavedPage'),
};

const prefetched = new Set();

export function prefetchRoute(to) {
  const path = String(to ?? '').split('?')[0];
  const loader =
    ROUTE_IMPORTERS[path] ||
    (path.startsWith('/tools/') ? () => import('../pages/ToolsPage') : null) ||
    (path.startsWith('/colors/') ? () => import('../pages/FamilyPage') : null);
  if (!loader || prefetched.has(path)) return;
  prefetched.add(path);
  loader().catch(() => {
    prefetched.delete(path);
  });
}
