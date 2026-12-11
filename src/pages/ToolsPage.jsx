import { Suspense, lazy } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { prefetchRoute } from '../lib/routePrefetch';

const ContrastPage = lazy(() => import('./ContrastPage'));
const ImagePalettePage = lazy(() => import('./ImagePalettePage'));
const GeneratePage = lazy(() => import('./GeneratePage'));
const GradientPage = lazy(() => import('./GradientPage'));
const CvdToolPage = lazy(() => import('./CvdToolPage'));
const ShadesToolPage = lazy(() => import('./ShadesToolPage'));
const ConvertPage = lazy(() => import('./ConvertPage'));
const CompareToolPage = lazy(() => import('./CompareToolPage'));

const TABS = [
  { id: 'contrast', label: 'Contrast', why: 'WCAG ratio measures luminance ratio while APCA Lc predicts readability across font weights.' },
  { id: 'image', label: 'Image', why: 'K-means clustering in a browser worker extracts dominant colors locally without uploading your photo.' },
  { id: 'generate', label: 'Generate', why: 'Harmony modes lock perceptual lightness and chroma in OKLCH so generated roles stay balanced.' },
  { id: 'gradient', label: 'Gradient', why: 'Interpolating stops in OKLCH avoids the grey dead zone that sRGB gradients produce between complementary hues.' },
  { id: 'cvd', label: 'Color blindness', why: 'Simulate protanopia, deuteranopia, tritanopia, and achromatopsia side by side before shipping.' },
  { id: 'shades', label: 'Shades & tints', why: 'Generate an 11-step UI scale from 50 to 950 anchored to your exact brand hex.' },
  { id: 'convert', label: 'Convert', why: 'Convert between HEX, RGB, HSL, OKLCH, CMYK, and LAB with nearest named and catalog colors.' },
  { id: 'compare', label: 'Compare', why: 'Measure perceptual OKLab deltaE, contrast ratio, and hue separation between two colors.' },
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
  const activeTab = tab || 'contrast';
  const current = TABS.find((item) => item.id === activeTab);

  if (!current) {
    return <Navigate to="/tools/contrast" replace />;
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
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

        <details className="text-xs text-ink-muted">
          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center rounded-control border border-line bg-surface-2 px-3 font-mono text-xs font-medium text-ink focus-ring">
            Why?
          </summary>
          <p className="mt-2 max-w-xl rounded-control border border-line bg-surface-2 px-3 py-2 text-xs leading-relaxed text-ink-muted">
            {current.why}
          </p>
        </details>
      </header>

      <Suspense fallback={<ToolFallback />}>
        {activeTab === 'contrast' && <ContrastPage embedded />}
        {activeTab === 'image' && <ImagePalettePage embedded />}
        {activeTab === 'generate' && <GeneratePage embedded />}
        {activeTab === 'gradient' && <GradientPage embedded />}
        {activeTab === 'cvd' && <CvdToolPage embedded />}
        {activeTab === 'shades' && <ShadesToolPage embedded />}
        {activeTab === 'convert' && <ConvertPage embedded />}
        {activeTab === 'compare' && <CompareToolPage embedded />}
      </Suspense>
    </div>
  );
}
