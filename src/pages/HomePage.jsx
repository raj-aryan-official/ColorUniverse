import { HomeTopStage } from '../components/home/HomeTopStage';
import { ColorMarquee } from '../components/home/ColorMarquee';
import { StepFollowsDemo } from '../components/home/StepFollowsDemo';
import { FeaturedPacksSection } from '../components/home/FeaturedPacksSection';

export default function HomePage() {
  return (
    <div>
      <HomeTopStage />
      <ColorMarquee />
      <StepFollowsDemo />
      <FeaturedPacksSection />
    </div>
  );
}
