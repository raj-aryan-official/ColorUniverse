import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AppProvider } from './store/AppProvider';
import { Layout } from './components/Layout';
import { PageTransition } from './components/MotionPrimitives';
import { ScrollManager } from './components/ScrollManager';
import { RouteProgressBar } from './components/RouteProgressBar';
import { RouteErrorBoundary } from './components/RouteErrorBoundary';
import { RouteSkeletonForPath } from './components/RouteSkeletons';
import { prefetchIdleRoutes } from './lib/routePrefetch';
import HomePage from './pages/HomePage';

function createLazyPages() {
  return {
    ColorsPage: lazy(() => import('./pages/ColorsPage')),
    SpacePage: lazy(() => import('./pages/SpacePage')),
    FamilyPage: lazy(() => import('./pages/FamilyPage')),
    PacksPage: lazy(() => import('./pages/PacksPage')),
    PackDetailPage: lazy(() => import('./pages/PackDetailPage')),
    StudioPage: lazy(() => import('./pages/StudioPage')),
    ToolsPage: lazy(() => import('./pages/ToolsPage')),
    SavedPage: lazy(() => import('./pages/SavedPage')),
    NotFoundPage: lazy(() => import('./pages/NotFoundPage')),
  };
}

function RedirectWithSearch({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function SuspenseFallback({ pathname, isClientNav, onLoadingChange }) {
  useEffect(() => {
    if (!isClientNav) return undefined;
    onLoadingChange(true);
    return () => onLoadingChange(false);
  }, [isClientNav, onLoadingChange]);

  return <RouteSkeletonForPath pathname={pathname} />;
}

function AppRoutes() {
  const location = useLocation();
  const [routeLoading, setRouteLoading] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const initialMountRef = useRef(true);
  const isClientNav = !initialMountRef.current;
  const {
    ColorsPage,
    SpacePage,
    FamilyPage,
    PacksPage,
    PackDetailPage,
    StudioPage,
    ToolsPage,
    SavedPage,
    NotFoundPage,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  } = useMemo(() => createLazyPages(), [retryTick]);

  useEffect(() => {
    initialMountRef.current = false;
    return prefetchIdleRoutes();
  }, []);

  // Keep the route shell mounted between packs so Prev/Next never target an exiting pack.
  const transitionPath = location.pathname.startsWith('/packs/') ? '/packs/:slug' : location.pathname;

  return (
    <Layout>
      <RouteProgressBar active={routeLoading} />
      <ScrollManager />
      <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={`${transitionPath}-${retryTick}`} skipEnter={location.pathname === '/'}>
          <RouteErrorBoundary
            pathname={location.pathname}
            onRetry={() => setRetryTick((t) => t + 1)}
          >
            <Suspense
              fallback={
                <SuspenseFallback
                  pathname={location.pathname}
                  isClientNav={isClientNav}
                  onLoadingChange={setRouteLoading}
                />
              }
            >
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/colors" element={<ColorsPage />} />
                <Route path="/space" element={<SpacePage />} />
                <Route path="/colors/:slug" element={<FamilyPage />} />
                <Route path="/packs" element={<PacksPage />} />
                <Route path="/packs/:slug" element={<PackDetailPage />} />
                <Route path="/studio" element={<StudioPage />} />
                <Route path="/tools" element={<ToolsPage />} />
                <Route path="/tools/:tab" element={<ToolsPage />} />
                <Route path="/generate" element={<RedirectWithSearch to="/tools/generate" />} />
                <Route path="/generate/image" element={<RedirectWithSearch to="/tools/image" />} />
                <Route path="/gradient" element={<RedirectWithSearch to="/tools/gradient" />} />
                <Route path="/contrast" element={<RedirectWithSearch to="/tools/contrast" />} />
                <Route path="/convert" element={<RedirectWithSearch to="/tools/convert" />} />
                <Route path="/doctor" element={<RedirectWithSearch to="/tools/doctor" />} />
                <Route path="/learn" element={<RedirectWithSearch to="/tools/generate" />} />
                <Route path="/learn/:topic" element={<RedirectWithSearch to="/tools/generate" />} />
                <Route path="/saved" element={<SavedPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </RouteErrorBoundary>
        </PageTransition>
      </AnimatePresence>
    </Layout>
  );
}

export function AppContent() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
