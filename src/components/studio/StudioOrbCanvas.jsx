import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import * as THREE from 'three';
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

export default function StudioOrbCanvas({ roles }) {
  const containerRef = useRef(null);
  const rolesRef = useRef(roles);
  const [webglFailed, setWebglFailed] = useState(false);
  const { reduceMotion } = useAppStore();

  useEffect(() => {
    rolesRef.current = roles;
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
    scene.add(
      new THREE.HemisphereLight(0xffffff, 0x262630, 1.15),
      (() => {
        const l = new THREE.DirectionalLight(0xffffff, 1.6);
        l.position.set(6, 8, 8);
        return l;
      })(),
    );

    const knotGeo = new THREE.TorusKnotGeometry(1.05, 0.32, 84, 16);
    const knotMat = new THREE.MeshStandardMaterial({
      color: rolesRef.current.primary,
      roughness: 0.26,
      metalness: 0.08,
    });
    const knot = new THREE.Mesh(knotGeo, knotMat);

    const sphGeo = new THREE.SphereGeometry(0.32, 20, 16);
    const secMat = new THREE.MeshStandardMaterial({ color: rolesRef.current.secondary, roughness: 0.28 });
    const accMat = new THREE.MeshStandardMaterial({ color: rolesRef.current.accent, roughness: 0.28 });
    const secOrb = new THREE.Mesh(sphGeo, secMat);
    const accOrb = new THREE.Mesh(sphGeo, accMat);

    const ringGeo = new THREE.TorusGeometry(2.1, 0.032, 12, 64);
    const ringMat = new THREE.MeshStandardMaterial({ color: rolesRef.current.neutral, roughness: 0.45 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.38;

    group.add(knot, secOrb, accOrb, ring);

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

    const tPrim = new THREE.Color();
    const tSec = new THREE.Color();
    const tAcc = new THREE.Color();
    const tNeut = new THREE.Color();
    const start = performance.now();
    let rafId = null;

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const t = (now - start) / 1000;
      const r = rolesRef.current;

      tPrim.set(r.primary);
      tSec.set(r.secondary);
      tAcc.set(r.accent);
      tNeut.set(r.neutral);
      knotMat.color.lerp(tPrim, 0.14);
      secMat.color.lerp(tSec, 0.14);
      accMat.color.lerp(tAcc, 0.14);
      ringMat.color.lerp(tNeut, 0.14);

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
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [reduceMotion, webglFailed]);

  if (webglFailed) return <StaticOrbFallback roles={roles} />;
  return <div ref={containerRef} aria-hidden="true" className="h-44 w-full rounded-control border border-line bg-surface-2" />;
}

StudioOrbCanvas.propTypes = {
  roles: PropTypes.object.isRequired,
};
