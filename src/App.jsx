import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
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
const StudioPage = lazy(() => import('./pages/StudioPage'));
const GeneratePage = lazy(() => import('./pages/GeneratePage'));
const ImagePalettePage = lazy(() => import('./pages/ImagePalettePage'));
const GradientPage = lazy(() => import('./pages/GradientPage'));
const ContrastPage = lazy(() => import('./pages/ContrastPage'));
const ConvertPage = lazy(() => import('./pages/ConvertPage'));
const DoctorPage = lazy(() => import('./pages/DoctorPage'));
const LearnPage = lazy(() => import('./pages/LearnPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const DevTogglesPage = lazy(() => import('./pages/DevTogglesPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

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
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/generate" element={<GeneratePage />} />
              <Route path="/generate/image" element={<ImagePalettePage />} />
              <Route path="/gradient" element={<GradientPage />} />
              <Route path="/contrast" element={<ContrastPage />} />
              <Route path="/convert" element={<ConvertPage />} />
              <Route path="/doctor" element={<DoctorPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/:topic" element={<LearnPage />} />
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
