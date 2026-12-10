import { Suspense, lazy, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import familiesData from '../../data/familiesCatalog';
import { navigateWithViewTransition } from '../../lib/viewTransitions';
import { useAppStore } from '../../store/useAppStore';
import { HeroSection } from '../hero/HeroSection';
import { ThreeDirectionsSection } from './ThreeDirectionsSection';

const ColorSpaceCanvas = lazy(() => import('../hero/ColorSpaceCanvas'));

const IDLE_STORY = { mode: 'idle', radialTarget: 1, clusterOffsetX: 0, camPullZ: 0 };

export function HomeTopStage() {
  const navigate = useNavigate();
  const { reduceMotion } = useAppStore();
  const [activeGroup, setActiveGroup] = useState('All');
  const [storyState, setStoryState] = useState(IDLE_STORY);
  const storyRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ['start 0.72', 'end 0.35'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    if (reduceMotion) return;
    if (p <= 0.01 || p >= 0.99) {
      setStoryState((prev) => (prev.mode === 'idle' ? prev : IDLE_STORY));
      return;
    }

    const desktopShift = typeof window !== 'undefined' && window.innerWidth >= 1024 ? 4.4 : 0;
    if (p < 0.34) {
      setStoryState({ mode: 'hue', radialTarget: 1, clusterOffsetX: desktopShift, camPullZ: 4 });
    } else if (p < 0.67) {
      const localT = (p - 0.34) / 0.33;
      const slide = 0.25 + localT * 0.95;
      setStoryState({ mode: 'chroma', radialTarget: slide, clusterOffsetX: desktopShift, camPullZ: 3 });
    } else {
      setStoryState({ mode: 'lightness', radialTarget: 1, clusterOffsetX: desktopShift, camPullZ: 3 });
    }
  });

  return (
    <div className="relative border-b border-line bg-bg">
      {/* Single sticky 3D canvas across both Hero and Three-Directions scroll story */}
      <div className="sticky top-14 z-0 h-[calc(100vh-3.5rem)] w-full overflow-hidden">
        <Suspense fallback={null}>
          <ColorSpaceCanvas
            families={familiesData.families}
            activeGroup={activeGroup}
            storyState={reduceMotion ? IDLE_STORY : storyState}
            onSelectFamily={(fam) =>
              navigateWithViewTransition(navigate, `/colors/${fam.slug}`, reduceMotion)
            }
          />
        </Suspense>
      </div>

      {/* Overlay content pulled cleanly over the sticky canvas without blocking pointer interaction */}
      <div className="pointer-events-none relative z-10 -mt-[calc(100vh-3.5rem)]">
        <HeroSection activeGroup={activeGroup} onSelectGroup={setActiveGroup} />
        <ThreeDirectionsSection
          ref={storyRef}
          activeAxis={storyState.mode}
          reduceMotion={reduceMotion}
        />
      </div>
    </div>
  );
}
