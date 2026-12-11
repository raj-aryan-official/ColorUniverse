import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AppProvider } from './store/AppProvider';
import { Layout } from './components/Layout';
import { PageTransition } from './components/MotionPrimitives';
import { ScrollManager } from './components/ScrollManager';
import HomePage from './pages/HomePage';

const ColorsPage = lazy(() => import('./pages/ColorsPage'));
const SpacePage = lazy(() => import('./pages/SpacePage'));
const FamilyPage = lazy(() => import('./pages/FamilyPage'));
const PacksPage = lazy(() => import('./pages/PacksPage'));
const PackDetailPage = lazy(() => import('./pages/PackDetailPage'));
const StudioPage = lazy(() => import('./pages/StudioPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const DevTogglesPage = lazy(() => import('./pages/DevTogglesPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RedirectWithSearch({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-10 w-64 rounded-control bg-surface-2" />
      <div className="h-4 w-96 max-w-full rounded bg-surface-2" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-44 rounded-card bg-surface-2" />
        <div className="h-44 rounded-card bg-surface-2" />
        <div className="h-44 rounded-card bg-surface-2" />
        <div className="h-44 rounded-card bg-surface-2" />
      </div>
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  return (
    <Layout>
      <ScrollManager />
      <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={location.pathname}>
          <Suspense fallback={<PageSkeleton />}>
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
              <Route path="/dev/toggles" element={<DevTogglesPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </PageTransition>
      </AnimatePresence>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
