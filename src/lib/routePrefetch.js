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
