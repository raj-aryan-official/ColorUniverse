import { HeroSection } from '../components/hero/HeroSection';
import { ThreeDirectionsSection } from '../components/home/ThreeDirectionsSection';
import { ColorMarquee } from '../components/home/ColorMarquee';
import { StepFollowsDemo } from '../components/home/StepFollowsDemo';
import { FeaturedPacksSection } from '../components/home/FeaturedPacksSection';

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <ThreeDirectionsSection />
      <ColorMarquee />
      <StepFollowsDemo />
      <FeaturedPacksSection />
    </div>
  );
}
