import { Suspense, lazy } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { prefetchRoute } from '../lib/routePrefetch';

const GeneratePage = lazy(() => import('./GeneratePage'));
const ImagePalettePage = lazy(() => import('./ImagePalettePage'));
const GradientPage = lazy(() => import('./GradientPage'));
const ContrastPage = lazy(() => import('./ContrastPage'));
const ConvertPage = lazy(() => import('./ConvertPage'));
const DoctorPage = lazy(() => import('./DoctorPage'));

const TABS = [
  {
    id: 'generate',
    label: 'Generate',
    why: 'Harmony modes lock perceptual lightness and chroma in OKLCH so generated roles stay balanced instead of clashing.',
  },
  {
    id: 'image',
    label: 'Image',
    why: 'K-means clustering in a browser worker extracts dominant colors locally without uploading your photo.',
  },
  {
    id: 'gradient',
    label: 'Gradient',
    why: 'Interpolating stops in OKLCH avoids the grey dead zone that sRGB gradients produce between complementary hues.',
  },
  {
    id: 'contrast',
    label: 'Contrast',
    why: 'WCAG ratio measures luminance ratio while APCA Lc predicts perceived readability across font weights and sizes.',
  },
  {
    id: 'convert',
    label: 'Convert',
    why: 'OKLCH separates hue (H), chroma (C), and lightness (L) so adjusting brightness does not shift perceived hue.',
  },
  {
    id: 'doctor',
    label: 'Doctor',
    why: 'Auditing OKLab distance flags near-duplicate swatches and pairs that fail text contrast before shipping.',
  },
];

function ToolFallback() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
      <div className="h-44 rounded-card border border-line bg-surface-2" />
      <div className="h-44 rounded-card border border-line bg-surface-2" />
      <div className="h-44 rounded-card border border-line bg-surface-2" />
      <div className="h-44 rounded-card border border-line bg-surface-2" />
    </div>
  );
}

export default function ToolsPage() {
  const { tab } = useParams();
  const activeTab = tab || 'generate';
  const current = TABS.find((item) => item.id === activeTab);

  if (!current) {
    return <Navigate to="/tools/generate" replace />;
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-medium tracking-tight text-ink">Tools</h1>
          <nav aria-label="Tool tabs" className="flex flex-wrap gap-1.5">
            {TABS.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <Link
                  key={item.id}
                  to={`/tools/${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  onMouseEnter={() => prefetchRoute(`/tools/${item.id}`)}
                  className={`inline-flex min-h-10 items-center rounded-control border px-3 text-xs font-semibold transition-colors focus-ring ${
                    isActive
                      ? 'border-ink bg-ink text-bg'
                      : 'border-line bg-surface-2 text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <details className="group text-xs text-ink-muted">
          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center rounded-control border border-line bg-surface-2 px-3 font-mono text-xs font-medium text-ink focus-ring">
            Why?
          </summary>
          <p className="mt-2 max-w-xl rounded-control border border-line bg-surface-2 px-3 py-2 text-xs leading-relaxed text-ink-muted">
            {current.why}
          </p>
        </details>
      </header>

      <Suspense fallback={<ToolFallback />}>
        {activeTab === 'generate' && <GeneratePage embedded />}
        {activeTab === 'image' && <ImagePalettePage embedded />}
        {activeTab === 'gradient' && <GradientPage embedded />}
        {activeTab === 'contrast' && <ContrastPage embedded />}
        {activeTab === 'convert' && <ConvertPage embedded />}
        {activeTab === 'doctor' && <DoctorPage embedded />}
      </Suspense>
    </div>
  );
}
