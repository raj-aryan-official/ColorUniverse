import { useState } from 'react';
import PropTypes from 'prop-types';
import { motion } from 'framer-motion';
import { useAppStore } from '../store/useAppStore';

const EDITORIAL_EASE = [0.2, 0.8, 0.2, 1];

export function Reveal({ children, delay = 0, className = '' }) {
  const { reduceMotion } = useAppStore();
  if (reduceMotion) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

Reveal.propTypes = {
  children: PropTypes.node.isRequired,
  delay: PropTypes.number,
  className: PropTypes.string,
};

export function PageTransition({ children, skipEnter = false, className = '' }) {
  const { reduceMotion } = useAppStore();
  if (reduceMotion || skipEnter) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.26, ease: EDITORIAL_EASE } }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.16, ease: 'easeOut' } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

PageTransition.propTypes = {
  children: PropTypes.node.isRequired,
  skipEnter: PropTypes.bool,
  className: PropTypes.string,
};

/**
 * 3D pointer tilt card up to ±9 deg with perspective(900px), translateZ(22px) content lift,
 * and soft-light glare overlay. Resets cleanly on leave; disabled under reduced motion.
 */
export function TiltCard({ children, className = '' }) {
  const { reduceMotion } = useAppStore();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const reset = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={reset}
      className={`relative [transform-style:preserve-3d] transition-transform duration-200 ease-editorial ${className}`}
      style={{
        transform: reduceMotion
          ? undefined
          : `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
      }}
    >
      <div
        className="h-full w-full"
        style={{
          transform: reduceMotion ? undefined : 'translateZ(22px)',
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </div>
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-soft-light transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 0.55 : 0,
            background: `radial-gradient(circle 180px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.65), transparent 75%)`,
          }}
        />
      )}
    </div>
  );
}

TiltCard.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};
