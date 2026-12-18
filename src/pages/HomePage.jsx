import { lazy, useEffect, useRef } from 'react';
import { mountHomeMotion } from '../components/home-v11/homeMotion';
import { drawRandomFamily } from '../lib/shuffleBag';
import { HeroStillLifeV11 } from '../components/home-v11/HeroStillLifeV11';
import { LazySection } from '../components/LazySection';
import { SkBlock, SkLine } from '../components/Skeleton';
import { useAutoColor } from '../hooks/useAutoColor';
import { useAppStore } from '../store/useAppStore';

const CompareSliderV11 = lazy(() =>
  import('../components/home-v11/CompareSliderV11').then((m) => ({ default: m.CompareSliderV11 })),
);
const LivePreview = lazy(() =>
  import('../components/live-preview/LivePreview').then((m) => ({ default: m.LivePreview })),
);
const PacksGridV10 = lazy(() =>
  import('../components/home-v10/PacksGridV10').then((m) => ({ default: m.PacksGridV10 })),
);
const SpectrumBarV10 = lazy(() =>
  import('../components/home-v10/SpectrumBarV10').then((m) => ({ default: m.SpectrumBarV10 })),
);
const ToolsTilesV10 = lazy(() =>
  import('../components/home-v10/ToolsTilesV10').then((m) => ({ default: m.ToolsTilesV10 })),
);
const ClosingBandV10 = lazy(() =>
  import('../components/home-v10/ClosingBandV10').then((m) => ({ default: m.ClosingBandV10 })),
);

function SectionBlockFallback({ height = 360 }) {
  return (
    <div className="cu-skeleton-region mx-auto w-full max-w-[1280px] space-y-4 px-4 lg:px-6" aria-hidden="true">
      <SkLine width="40%" height="2.25rem" index={0} />
      <SkBlock className="w-full rounded-[16px]" style={{ height: `${height}px` }} index={1} />
    </div>
  );
}

export default function HomePage() {
  const heroRef = useRef(null);
  const bandRef = useRef(null);
  const isDraggingRef = useRef(false);
  const home = useRef(null);
  const { siteSource, restoreManualPrimary, sitePrimary, setSitePrimary, reduceMotion } = useAppStore();
  const sourceRef = useRef(siteSource);
  sourceRef.current = siteSource;

  const autoState = useAutoColor({ heroRef, bandRef, isDraggingRef });

  useEffect(() => {
    if (!reduceMotion) return mountHomeMotion(home.current);
  }, [reduceMotion]);

  const leap = () => {
    const next = drawRandomFamily(sitePrimary);
    setSitePrimary(next.hex,'random');
    autoState.notifyInteraction();
  };
  const landing = (
    <div className="j-stop">
      <button type="button" onClick={leap} aria-label="Choose another jelly color" className="focus-ring">
        <span key={sitePrimary} className="j-bean" aria-hidden="true"><i /></span>
      </button>
    </div>
  );

  useEffect(() => () => {
    if (sourceRef.current === 'auto') {
      restoreManualPrimary();
    }
  }, [restoreManualPrimary]);

  return (
    <div ref={home} className="j-home">
      <HeroStillLifeV11 heroRef={heroRef} autoState={autoState} isDraggingRef={isDraggingRef} />
      {landing}
      <LazySection minHeight={480} fallback={<SectionBlockFallback height={420} />}>
        <CompareSliderV11 />
      </LazySection>
      {landing}
      <LazySection minHeight={720} fallback={<SectionBlockFallback height={620} />}>
        <LivePreview compact />
      </LazySection>
      {landing}
      <LazySection minHeight={620} fallback={<SectionBlockFallback height={540} />}>
        <PacksGridV10 />
      </LazySection>
      {landing}
      <LazySection minHeight={420} fallback={<SectionBlockFallback height={320} />}>
        <SpectrumBarV10 />
      </LazySection>
      {landing}
      <LazySection minHeight={260} fallback={<SectionBlockFallback height={180} />}>
        <ToolsTilesV10 />
      </LazySection>
      {landing}
      <LazySection minHeight={200} fallback={<SectionBlockFallback height={150} />}>
        <ClosingBandV10 bandRef={bandRef} autoState={autoState} />
      </LazySection>
    </div>
  );
}
