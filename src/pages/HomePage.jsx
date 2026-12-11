import { HomeTopStage } from '../components/home/HomeTopStage';
import { ColorOfTheDay } from '../components/home/ColorOfTheDay';
import { ColorMarquee } from '../components/home/ColorMarquee';
import { StepFollowsDemo } from '../components/home/StepFollowsDemo';
import { FeaturedPacksSection } from '../components/home/FeaturedPacksSection';

export default function HomePage() {
  return (
    <div>
      <HomeTopStage />
      <ColorOfTheDay />
      <ColorMarquee />
      <StepFollowsDemo />
      <FeaturedPacksSection />
    </div>
  );
}
