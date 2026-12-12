import { HeroV10 } from '../components/home-v10/HeroV10';
import { LivePreviewV10 } from '../components/home-v10/LivePreviewV10';
import { SpectrumBarV10 } from '../components/home-v10/SpectrumBarV10';
import { PacksGridV10 } from '../components/home-v10/PacksGridV10';
import { ToolsTilesV10 } from '../components/home-v10/ToolsTilesV10';
import { ClosingBandV10 } from '../components/home-v10/ClosingBandV10';

export default function HomePage() {
  return (
    <div className="space-y-8 lg:space-y-12">
      <HeroV10 />
      <LivePreviewV10 />
      <SpectrumBarV10 />
      <PacksGridV10 />
      <ToolsTilesV10 />
      <ClosingBandV10 />
    </div>
  );
}
