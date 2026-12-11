import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import * as THREE from 'three';
import { lerpOklchHex } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

function StaticOrbFallback({ roles }) {
  return (
    <div
      className="flex h-44 w-full items-center justify-center gap-3 rounded-control border border-line bg-surface-2"
      aria-hidden="true"
    >
      <span className="h-12 w-12 rounded-full border border-line" style={{ backgroundColor: roles.primary }} />
      <span className="h-8 w-8 rounded-full border border-line" style={{ backgroundColor: roles.secondary }} />
      <span className="h-6 w-6 rounded-full border border-line" style={{ backgroundColor: roles.accent }} />
    </div>
  );
}

StaticOrbFallback.propTypes = {
  roles: PropTypes.object.isRequired,
};

const MATERIAL_PRESETS = {
  matte: { roughness: 0.88, metalness: 0.02, clearcoat: 0, transmission: 0, ior: 1.45 },
  satin: { roughness: 0.36, metalness: 0.08, clearcoat: 0.25, transmission: 0, ior: 1.45 },
  glossy: { roughness: 0.1, metalness: 0.06, clearcoat: 1, transmission: 0, ior: 1.5 },
  glass: { roughness: 0.06, metalness: 0, clearcoat: 1, transmission: 0.78, ior: 1.5 },
  metal: { roughness: 0.2, metalness: 0.9, clearcoat: 0.2, transmission: 0, ior: 1.5 },
};

export default function StudioOrbCanvas({ roles }) {
  const containerRef = useRef(null);
  const tweenRef = useRef({ from: roles, to: roles, startedAt: performance.now() });
  const matRef = useRef(null);
  const [materialMode, setMaterialMode] = useState('satin');
  const [webglFailed, setWebglFailed] = useState(false);
  const { reduceMotion } = useAppStore();

  useEffect(() => {
    const prevTo = tweenRef.current.to;
    if (
      prevTo.primary === roles.primary &&
      prevTo.secondary === roles.secondary &&
      prevTo.accent === roles.accent &&
      prevTo.neutral === roles.neutral
    ) {
      return;
    }
    tweenRef.current = { from: prevTo, to: roles, startedAt: performance.now() };
  }, [roles]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || webglFailed) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    camera.position.set(0, 0.2, 6.2);

    const group = new THREE.Group();
    scene.add(group);
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(6, 8, 8);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x262630, 1.15), key);

    const knotGeo = new THREE.TorusKnotGeometry(1.0, 0.3, 84, 16);
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: tweenRef.current.to.primary,
      ...MATERIAL_PRESETS.satin,
    });
    matRef.current = knotMat;
    const knot = new THREE.Mesh(knotGeo, knotMat);

    const sphGeo = new THREE.SphereGeometry(0.32, 20, 16);
    const secMat = new THREE.MeshStandardMaterial({ color: tweenRef.current.to.secondary, roughness: 0.28 });
    const accMat = new THREE.MeshStandardMaterial({ color: tweenRef.current.to.accent, roughness: 0.28 });
    const secOrb = new THREE.Mesh(sphGeo, secMat);
    const accOrb = new THREE.Mesh(sphGeo, accMat);

    const discGeo = new THREE.CylinderGeometry(2.2, 2.2, 0.06, 48);
    const ringMat = new THREE.MeshStandardMaterial({ color: tweenRef.current.to.neutral, roughness: 0.65 });
    const floorDisc = new THREE.Mesh(discGeo, ringMat);
    floorDisc.position.y = -1.65;

    group.add(knot, secOrb, accOrb, floorDisc);

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let pointer = { x: 0, y: 0 };
    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      pointer = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 0.7,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 0.5,
      };
    };
    const onLeave = () => {
      pointer = { x: 0, y: 0 };
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    let visible = true;
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(el);

    const start = performance.now();
    let rafId = null;

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;

      const { from, to, startedAt } = tweenRef.current;
      const rawT = reduceMotion ? 1 : Math.min(1, (now - startedAt) / 250);
      const easeT = 1 - Math.pow(1 - rawT, 3);

      // Pure OKLCH interpolation (250ms ease) rather than RGB lerp
      knotMat.color.set(lerpOklchHex(from.primary, to.primary, easeT));
      secMat.color.set(lerpOklchHex(from.secondary, to.secondary, easeT));
      accMat.color.set(lerpOklchHex(from.accent, to.accent, easeT));
      ringMat.color.set(lerpOklchHex(from.neutral, to.neutral, easeT));

      const t = (now - start) / 1000;
      if (!reduceMotion) {
        knot.rotation.y = t * 0.35;
        knot.rotation.x = t * 0.18;
        secOrb.position.set(Math.cos(t * 0.9) * 2.05, Math.sin(t * 0.6) * 0.4, Math.sin(t * 0.9) * 2.05);
        accOrb.position.set(Math.cos(t * 0.9 + Math.PI) * 2.05, -Math.sin(t * 0.6) * 0.4, Math.sin(t * 0.9 + Math.PI) * 2.05);
      } else {
        secOrb.position.set(2.05, 0.25, 0);
        accOrb.position.set(-2.05, -0.25, 0);
      }

      group.rotation.y += (pointer.x - group.rotation.y) * 0.1;
      group.rotation.x += (pointer.y - group.rotation.x) * 0.1;
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      knotGeo.dispose();
      knotMat.dispose();
      sphGeo.dispose();
      secMat.dispose();
      accMat.dispose();
      discGeo.dispose();
      ringMat.dispose();
      matRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [reduceMotion, webglFailed]);

  useEffect(() => {
    const m = matRef.current;
    if (!m) return;
    const preset = MATERIAL_PRESETS[materialMode] ?? MATERIAL_PRESETS.satin;
    Object.assign(m, preset);
    m.needsUpdate = true;
  }, [materialMode]);

  if (webglFailed) return <StaticOrbFallback roles={roles} />;
  return (
    <div className="space-y-2">
      <div ref={containerRef} aria-hidden="true" className="h-44 w-full rounded-control border border-line bg-surface-2" />
      <div className="flex flex-wrap gap-1" role="group" aria-label="3D material finish">
        {Object.keys(MATERIAL_PRESETS).map((keyName) => (
          <button
            key={keyName}
            type="button"
            onClick={() => setMaterialMode(keyName)}
            aria-pressed={materialMode === keyName}
            className={`rounded-chip border px-2 py-0.5 text-xs font-medium capitalize focus-ring ${
              materialMode === keyName
                ? 'border-ink bg-ink text-bg'
                : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {keyName}
          </button>
        ))}
      </div>
    </div>
  );
}

StudioOrbCanvas.propTypes = {
  roles: PropTypes.object.isRequired,
};
