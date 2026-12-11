import { Suspense, lazy, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import familiesData from '../../data/familiesCatalog';
import { navigateWithViewTransition } from '../../lib/viewTransitions';
import { setAmbientDom } from '../../store/themePersistence';
import { useAppStore } from '../../store/useAppStore';
import { GroupFilterScroller, HeroTextColumn } from '../hero/HeroSection';
import { ThreeDirectionsSection } from './ThreeDirectionsSection';

const ColorSpaceCanvas = lazy(() => import('../hero/ColorSpaceCanvas'));

const IDLE_STORY = { mode: 'idle', radialTarget: 1, clusterOffsetX: 0, camPullZ: 0 };

export function HomeTopStage() {
  const navigate = useNavigate();
  const { reduceMotion } = useAppStore();
  const [activeGroup, setActiveGroup] = useState('All');
  const [hoveredFamily, setHoveredFamily] = useState(null);
  const [kbdIdx, setKbdIdx] = useState(-1);

  useEffect(() => {
    setAmbientDom(hoveredFamily?.hex ?? null);
    return () => setAmbientDom(null);
  }, [hoveredFamily]);

  const activeCaption =
    hoveredFamily ?? (kbdIdx >= 0 ? familiesData.families[kbdIdx] : familiesData.families[0]);

  const handleStageKeyDown = (e) => {
    const len = familiesData.families.length;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (kbdIdx + 1 + len) % len;
      setKbdIdx(next);
      setHoveredFamily(familiesData.families[next]);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (kbdIdx - 1 + len) % len;
      setKbdIdx(prev);
      setHoveredFamily(familiesData.families[prev]);
    } else if (e.key === 'Enter' && activeCaption) {
      e.preventDefault();
      navigateWithViewTransition(navigate, `/colors/${activeCaption.slug}`, reduceMotion);
    } else if (e.key === 'Escape') {
      setKbdIdx(-1);
      setHoveredFamily(null);
    }
  };

  return (
    <div className="border-b border-line bg-bg">
      <section className="mx-auto flex w-full max-w-[1280px] flex-col justify-center gap-6 px-4 py-8 sm:px-6 lg:min-h-[min(calc(100svh-4rem),820px)] lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <HeroTextColumn />

          <div
            tabIndex={0}
            role="region"
            aria-label="Interactive 3D OKLCH color space. Use arrow keys to step colors, Enter to open."
            onKeyDown={handleStageKeyDown}
            className="flex flex-col overflow-hidden rounded-[20px] border border-line bg-surface-2 focus-ring lg:col-span-7"
            style={{
              backgroundImage:
                'radial-gradient(circle at center, transparent 28%, var(--line) 28.5%, transparent 29%, transparent 56%, var(--line) 56.5%, transparent 57%)',
            }}
          >
            <div className="relative aspect-[1/1.05] max-h-[56svh] w-full lg:aspect-auto lg:h-[520px] lg:max-h-none">
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center text-xs text-ink-muted">
                    Loading 3D space...
                  </div>
                }
              >
                <ColorSpaceCanvas
                  families={familiesData.families}
                  activeGroup={activeGroup}
                  storyState={IDLE_STORY}
                  onHoverFamily={setHoveredFamily}
                  onSelectFamily={(fam) =>
                    navigateWithViewTransition(navigate, `/colors/${fam.slug}`, reduceMotion)
                  }
                />
              </Suspense>
            </div>

            <div className="flex items-center justify-between border-t border-line bg-surface px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 rounded-full border border-line"
                  style={{ backgroundColor: activeCaption.hex }}
                />
                <span className="font-semibold text-ink">{activeCaption.name}</span>
                <span className="font-mono text-ink-muted">{activeCaption.hex}</span>
              </div>
              <span className="font-mono text-ink-muted">
                {activeGroup === 'All' ? `${familiesData.uniqueCount} colors` : activeGroup}
              </span>
            </div>
          </div>
        </div>

        <GroupFilterScroller activeGroup={activeGroup} onSelectGroup={setActiveGroup} />
      </section>

      <ThreeDirectionsSection activeAxis="idle" reduceMotion={reduceMotion} />
    </div>
  );
}
