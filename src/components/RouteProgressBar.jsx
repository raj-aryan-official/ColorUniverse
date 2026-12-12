import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useAppStore } from '../store/useAppStore';

/**
 * 2px top progress line shown ONLY on client-side route changes taking > 300ms.
 * Never shown on first load, refresh, or section loading.
 */
export function RouteProgressBar({ active }) {
  const { reduceMotion } = useAppStore();
  const [phase, setPhase] = useState('idle'); // idle | running | finishing
  const showTimerRef = useRef(null);
  const hideTimerRef = useRef(null);

  useEffect(() => {
    clearTimeout(showTimerRef.current);
    clearTimeout(hideTimerRef.current);

    if (active) {
      showTimerRef.current = setTimeout(() => {
        setPhase('running');
      }, 300);
    } else if (phase === 'running') {
      setPhase('finishing');
      hideTimerRef.current = setTimeout(() => {
        setPhase('idle');
      }, 220);
    }

    return () => {
      clearTimeout(showTimerRef.current);
      clearTimeout(hideTimerRef.current);
    };
  }, [active, phase]);

  if (phase === 'idle') return null;

  const style = reduceMotion
    ? { transform: 'scaleX(1)', opacity: phase === 'finishing' ? 0 : 1 }
    : {
        transform: phase === 'running' ? 'scaleX(0.8)' : 'scaleX(1)',
        opacity: phase === 'finishing' ? 0 : 1,
        transition:
          phase === 'running'
            ? 'transform 600ms cubic-bezier(.2,.8,.2,1)'
            : 'transform 160ms ease-out, opacity 200ms ease-out',
      };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] origin-left"
      style={{ backgroundColor: 'var(--p)', ...style }}
    />
  );
}

RouteProgressBar.propTypes = {
  active: PropTypes.bool.isRequired,
};
