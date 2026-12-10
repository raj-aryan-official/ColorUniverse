import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { createOkLchScene } from './HeroOkLchScene';
import { useAppStore } from '../../store/useAppStore';

function StaticColorCluster({ families, activeGroup }) {
  return (
    <div className="relative h-full w-full overflow-hidden opacity-70" aria-hidden="true">
      {families.slice(0, 72).map((fam, idx) => {
        const left = 10 + ((idx * 17) % 80);
        const top = 12 + ((idx * 23) % 76);
        const visible = activeGroup === 'All' || fam.group === activeGroup;
        return (
          <span
            key={fam.slug}
            className="absolute h-3 w-3 rounded-full transition-opacity duration-300"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              backgroundColor: fam.hex,
              opacity: visible ? 0.85 : 0.15,
            }}
          />
        );
      })}
    </div>
  );
}

StaticColorCluster.propTypes = {
  families: PropTypes.array.isRequired,
  activeGroup: PropTypes.string.isRequired,
};

export default function ColorSpaceCanvas({ families, activeGroup, storyState, onSelectFamily }) {
  const containerRef = useRef(null);
  const sceneApiRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const { theme, reduceMotion } = useAppStore();

  const onSelectRef = useRef(onSelectFamily);
  useEffect(() => {
    onSelectRef.current = onSelectFamily;
  }, [onSelectFamily]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || webglFailed) return undefined;

    const api = createOkLchScene({
      container: el,
      families,
      initialTheme: theme,
      initialGroup: activeGroup,
      reduceMotion,
      onHover: setHovered,
      onSelect: (fam) => onSelectRef.current?.(fam),
      onWebGlError: () => setWebglFailed(true),
    });
    sceneApiRef.current = api;

    return () => {
      api.dispose();
      sceneApiRef.current = null;
    };
    // Intentionally recreate only on family array / reduced-motion change; theme, group, story update live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [families, reduceMotion, webglFailed]);

  useEffect(() => {
    sceneApiRef.current?.updateTheme(theme);
  }, [theme]);

  useEffect(() => {
    sceneApiRef.current?.updateGroup(activeGroup);
  }, [activeGroup]);

  useEffect(() => {
    if (storyState) {
      sceneApiRef.current?.updateStory(storyState);
    }
  }, [storyState]);

  return (
    <div
      className="relative h-full w-full select-none"
      style={{ touchAction: 'pan-y' }}
      aria-hidden="true"
    >
      {webglFailed ? (
        <StaticColorCluster families={families} activeGroup={activeGroup} />
      ) : (
        <div ref={containerRef} className="h-full w-full" style={{ touchAction: 'pan-y' }} />
      )}

      {hovered && (
        <div
          className="pointer-events-none absolute left-0 top-0 z-30 flex items-center gap-2 rounded-control border border-line bg-surface px-2.5 py-1.5 text-xs text-ink shadow-sm transition-transform duration-75 ease-out"
          style={{
            transform: `translate3d(${Math.min(Math.max(hovered.x + 16, 12), 1180)}px, ${Math.max(hovered.y - 36, 12)}px, 0)`,
          }}
        >
          <span
            className="h-3 w-3 rounded-full border border-line"
            style={{ backgroundColor: hovered.family.hex }}
          />
          <span className="font-semibold">{hovered.family.name}</span>
          <span className="font-mono text-ink-muted">{hovered.family.hex}</span>
        </div>
      )}
    </div>
  );
}

ColorSpaceCanvas.propTypes = {
  families: PropTypes.array.isRequired,
  activeGroup: PropTypes.string.isRequired,
  storyState: PropTypes.object,
  onSelectFamily: PropTypes.func.isRequired,
};
