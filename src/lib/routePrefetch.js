export const TOOL_LINKS = [
  { to: '/tools/generate', label: 'Generate', desc: '5-column harmony palettes with URL sharing.' },
  { to: '/tools/image', label: 'Image', desc: 'Extract dominant colors locally in browser.' },
  { to: '/tools/gradient', label: 'Gradient', desc: 'OKLCH gradients with CSS, Tailwind, and SVG.' },
  { to: '/tools/contrast', label: 'Contrast', desc: 'WCAG AA/AAA, APCA Lc, and lightness fix.' },
  { to: '/tools/convert', label: 'Convert', desc: 'Convert HEX, RGB, HSL, OKLCH, and CSS names.' },
  { to: '/tools/doctor', label: 'Doctor', desc: 'Audit palettes for duplicates and low contrast.' },
];

const ROUTE_IMPORTERS = {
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
const timers = new Map();

function canPrefetch() {
  if (typeof navigator === 'undefined') return true;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return false;
  return true;
}

export function prefetchRoute(to) {
  if (!canPrefetch()) return;
  const path = String(to ?? '').split('?')[0];
  const loader =
    ROUTE_IMPORTERS[path] ||
    (path.startsWith('/tools/') ? () => import('../pages/ToolsPage') : null) ||
    (path.startsWith('/packs/') ? () => import('../pages/PackDetailPage') : null) ||
    (path.startsWith('/colors/') ? () => import('../pages/FamilyPage') : null);
  if (!loader || prefetched.has(path)) return;
  prefetched.add(path);
  loader().catch(() => {
    prefetched.delete(path);
  });
}

export function schedulePrefetch(to, delayMs = 80) {
  const path = String(to ?? '').split('?')[0];
  if (prefetched.has(path) || timers.has(path)) return;
  const id = setTimeout(() => {
    timers.delete(path);
    prefetchRoute(path);
  }, delayMs);
  timers.set(path, id);
}

export function cancelPrefetch(to) {
  const path = String(to ?? '').split('?')[0];
  const id = timers.get(path);
  if (id) {
    clearTimeout(id);
    timers.delete(path);
  }
}

export function prefetchIdleRoutes() {
  if (!canPrefetch() || typeof window === 'undefined') return () => {};
  const run = () => {
    prefetchRoute('/colors');
    prefetchRoute('/packs');
    prefetchRoute('/studio');
  };
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 1200);
  return () => clearTimeout(id);
}
