import { HomeTopStage } from '../components/home/HomeTopStage';
import { GuidedStartSection } from '../components/home/GuidedStartSection';
import { FourThingsSection } from '../components/home/FourThingsSection';
import { ColorMarquee } from '../components/home/ColorMarquee';
import { StepFollowsDemo } from '../components/home/StepFollowsDemo';
import { ColorOfTheDay } from '../components/home/ColorOfTheDay';
import { FeaturedPacksSection } from '../components/home/FeaturedPacksSection';
import { LearnStripSection } from '../components/home/LearnStripSection';

export default function HomePage() {
  return (
    <div>
      <HomeTopStage />
      <GuidedStartSection />
      <FourThingsSection />
      <ColorMarquee />
      <StepFollowsDemo />
      <ColorOfTheDay />
      <FeaturedPacksSection />
      <LearnStripSection />
    </div>
  );
}
