import { lazy } from 'react';
import { HeroStillLifeV11 } from '../components/home-v11/HeroStillLifeV11';
import { LazySection } from '../components/LazySection';
import { SkBlock, SkLine } from '../components/Skeleton';

const CompareSliderV11 = lazy(() =>
  import('../components/home-v11/CompareSliderV11').then((m) => ({ default: m.CompareSliderV11 })),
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
  return (
    <div className="space-y-8 lg:space-y-12">
      <HeroStillLifeV11 />
      <LazySection minHeight={480} fallback={<SectionBlockFallback height={420} />}>
        <CompareSliderV11 />
      </LazySection>
      <LazySection minHeight={620} fallback={<SectionBlockFallback height={540} />}>
        <PacksGridV10 />
      </LazySection>
      <LazySection minHeight={420} fallback={<SectionBlockFallback height={320} />}>
        <SpectrumBarV10 />
      </LazySection>
      <LazySection minHeight={260} fallback={<SectionBlockFallback height={180} />}>
        <ToolsTilesV10 />
      </LazySection>
      <LazySection minHeight={200} fallback={<SectionBlockFallback height={150} />}>
        <ClosingBandV10 />
      </LazySection>
    </div>
  );
}
