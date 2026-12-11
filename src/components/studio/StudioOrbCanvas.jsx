import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import * as THREE from 'three';
import { lerpOklchHex } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';
import { buildStudioSceneMeshes } from './studio3dMeshes';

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

const DAYLIGHT_PRESETS = {
  morning: { color: 0xffe6cc, intensity: 1.45, hemi: 1.1 },
  noon: { color: 0xffffff, intensity: 1.65, hemi: 1.3 },
  evening: { color: 0xffb37a, intensity: 1.25, hemi: 0.85 },
  night: { color: 0x8ca2ff, intensity: 0.85, hemi: 0.55 },
};

export default function StudioOrbCanvas({ roles }) {
  const containerRef = useRef(null);
  const tweenRef = useRef({ from: roles, to: roles, startedAt: performance.now() });
  const sceneObjsRef = useRef(null);
  const [materialMode, setMaterialMode] = useState('satin');
  const [objectMode, setObjectMode] = useState('orb');
  const [dayTime, setDayTime] = useState('noon');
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
    camera.position.set(0, 0.25, 6.2);

    const group = new THREE.Group();
    scene.add(group);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x262630, 1.15);
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(6, 8, 8);
    scene.add(hemi, key);

    const knotMat = new THREE.MeshPhysicalMaterial({ color: tweenRef.current.to.primary, ...MATERIAL_PRESETS.satin });
    const secMat = new THREE.MeshStandardMaterial({ color: tweenRef.current.to.secondary, roughness: 0.35 });
    const accMat = new THREE.MeshStandardMaterial({ color: tweenRef.current.to.accent, roughness: 0.32 });
    const ringMat = new THREE.MeshStandardMaterial({ color: tweenRef.current.to.neutral, roughness: 0.65 });

    const built = buildStudioSceneMeshes(knotMat, secMat, accMat, ringMat);
    Object.values(built.groups).forEach((g) => {
      g.visible = false;
      group.add(g);
    });
    built.groups.orb.visible = true;
    sceneObjsRef.current = { knotMat, hemi, key, groups: built.groups };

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

      knotMat.color.set(lerpOklchHex(from.primary, to.primary, easeT));
      secMat.color.set(lerpOklchHex(from.secondary, to.secondary, easeT));
      accMat.color.set(lerpOklchHex(from.accent, to.accent, easeT));
      ringMat.color.set(lerpOklchHex(from.neutral, to.neutral, easeT));

      const t = (now - start) / 1000;
      if (!reduceMotion) {
        built.knot.rotation.y = t * 0.35;
        built.knot.rotation.x = t * 0.18;
        built.secOrb.position.set(Math.cos(t * 0.9) * 2.05, Math.sin(t * 0.6) * 0.4, Math.sin(t * 0.9) * 2.05);
        built.accOrb.position.set(Math.cos(t * 0.9 + Math.PI) * 2.05, -Math.sin(t * 0.6) * 0.4, Math.sin(t * 0.9 + Math.PI) * 2.05);
      } else {
        built.secOrb.position.set(2.05, 0.25, 0);
        built.accOrb.position.set(-2.05, -0.25, 0);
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
      built.dispose();
      knotMat.dispose();
      secMat.dispose();
      accMat.dispose();
      ringMat.dispose();
      sceneObjsRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [reduceMotion, webglFailed]);

  useEffect(() => {
    const objs = sceneObjsRef.current;
    if (!objs) return;
    Object.assign(objs.knotMat, MATERIAL_PRESETS[materialMode] ?? MATERIAL_PRESETS.satin);
    objs.knotMat.needsUpdate = true;
    Object.entries(objs.groups).forEach(([k, g]) => {
      g.visible = k === objectMode;
    });
    const light = DAYLIGHT_PRESETS[dayTime] ?? DAYLIGHT_PRESETS.noon;
    objs.key.color.setHex(light.color);
    objs.key.intensity = light.intensity;
    objs.hemi.intensity = light.hemi;
  }, [dayTime, materialMode, objectMode]);

  if (webglFailed) return <StaticOrbFallback roles={roles} />;
  return (
    <div className="space-y-2">
      <div ref={containerRef} aria-hidden="true" className="h-44 w-full rounded-control border border-line bg-surface-2" />
      <div className="flex flex-wrap gap-1" role="group" aria-label="3D object mockup">
        {['orb', 'phone', 'card', 'mug', 'room'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setObjectMode(k)}
            aria-pressed={objectMode === k}
            className={`rounded-chip border px-2 py-0.5 text-xs font-medium capitalize focus-ring ${
              objectMode === k ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="3D material finish">
        {Object.keys(MATERIAL_PRESETS).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setMaterialMode(k)}
            aria-pressed={materialMode === k}
            className={`rounded-chip border px-2 py-0.5 text-xs font-medium capitalize focus-ring ${
              materialMode === k ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      {objectMode === 'room' && (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Room time of day">
          {Object.keys(DAYLIGHT_PRESETS).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDayTime(d)}
              aria-pressed={dayTime === d}
              className={`rounded-chip border px-2 py-0.5 text-xs font-medium capitalize focus-ring ${
                dayTime === d ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

StudioOrbCanvas.propTypes = {
  roles: PropTypes.object.isRequired,
};
