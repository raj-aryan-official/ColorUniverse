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

export default function ColorSpaceCanvas({ families, activeGroup, storyState, onSelectFamily, onHoverFamily }) {
  const containerRef = useRef(null);
  const sceneApiRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const { theme, reduceMotion } = useAppStore();

  const onSelectRef = useRef(onSelectFamily);
  const onHoverRef = useRef(onHoverFamily);
  useEffect(() => {
    onSelectRef.current = onSelectFamily;
  }, [onSelectFamily]);
  useEffect(() => {
    onHoverRef.current = onHoverFamily;
  }, [onHoverFamily]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || webglFailed) return undefined;

    const api = createOkLchScene({
      container: el,
      families,
      initialTheme: theme,
      initialGroup: activeGroup,
      reduceMotion,
      onHover: (info) => onHoverRef.current?.(info?.family ?? null),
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
    </div>
  );
}

ColorSpaceCanvas.propTypes = {
  families: PropTypes.array.isRequired,
  activeGroup: PropTypes.string.isRequired,
  storyState: PropTypes.object,
  onSelectFamily: PropTypes.func.isRequired,
  onHoverFamily: PropTypes.func,
};
