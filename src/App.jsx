import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './store/AppProvider';
import { Layout } from './components/Layout';
import { PageTransition } from './components/MotionPrimitives';
import HomePage from './pages/HomePage';

const ColorsPage = lazy(() => import('./pages/ColorsPage'));
const FamilyPage = lazy(() => import('./pages/FamilyPage'));
const PacksPage = lazy(() => import('./pages/PacksPage'));
const StudioPage = lazy(() => import('./pages/StudioPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));

function AppRoutes() {
  const location = useLocation();
  return (
    <Layout>
      <PageTransition key={location.pathname}>
        <Suspense fallback={<div className="mx-auto max-w-[1360px] px-4 py-16 text-sm text-ink-muted">Loading view...</div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/colors" element={<ColorsPage />} />
            <Route path="/colors/:slug" element={<FamilyPage />} />
            <Route path="/packs" element={<PacksPage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </PageTransition>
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
