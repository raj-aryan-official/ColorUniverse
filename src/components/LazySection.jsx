import { Suspense, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

/**
 * Mounts below-the-fold sections when within rootMargin (default 600px) of viewport,
 * reserving minHeight with a skeleton so CLS stays near 0.
 */
export function LazySection({ minHeight = 320, rootMargin = '600px 0px', fallback = null, children }) {
  const ref = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return undefined;
    }
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted, rootMargin]);

  return (
    <div ref={ref} style={mounted ? undefined : { minHeight: `${minHeight}px` }}>
      {mounted ? <Suspense fallback={fallback}>{children}</Suspense> : fallback}
    </div>
  );
}

LazySection.propTypes = {
  minHeight: PropTypes.number,
  rootMargin: PropTypes.string,
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};
