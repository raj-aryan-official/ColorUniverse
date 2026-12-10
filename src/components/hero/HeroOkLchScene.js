import * as THREE from 'three';
import { createDepthBackdrop, createSceneGuidesAndDust, getBasePositions } from './oklchSceneGuides';
import { updateSphereInstances } from './oklchScenePhysics';

const IDLE_DELAY_MS = 4000;
const IDLE_ORBIT_RAD_PER_SEC = (Math.PI * 2) / 12;

export function createOkLchScene({
  container,
  families,
  onHover,
  onSelect,
  initialTheme = 'light',
  initialGroup = 'All',
  reduceMotion = false,
  onWebGlError,
}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onWebGlError?.(err);
    return { updateTheme: () => {}, updateGroup: () => {}, dispose: () => {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);
  const depthLayer = createDepthBackdrop(scene, families);
  const cluster = new THREE.Group();
  scene.add(cluster);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x262630, 1.1);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(14, 18, 16);
  const rimLight = new THREE.DirectionalLight(0xdbe4ff, 0.75);
  rimLight.position.set(-16, -6, -14);
  scene.add(hemiLight, keyLight, rimLight);

  const guides = createSceneGuidesAndDust(cluster, families, initialTheme);

  const count = families.length;
  const sphereGeo = new THREE.SphereGeometry(0.46, 20, 14);
  const sphereMat = new THREE.MeshStandardMaterial({ roughness: 0.26, metalness: 0.06 });
  const mesh = new THREE.InstancedMesh(sphereGeo, sphereMat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 22);
  cluster.add(mesh);

  const positions = getBasePositions(families);
  const baseColors = families.map((f) => new THREE.Color(f.hex));
  const bgColor = new THREE.Color(initialTheme === 'dark' ? '#0B0B0F' : '#F6F4EE');
  const currentScales = new Float32Array(count).fill(reduceMotion ? 1 : 0.01);
  const pushX = new Float32Array(count);
  const pushY = new Float32Array(count);
  const pushZ = new Float32Array(count);
  const currentColors = baseColors.map((c) => c.clone());
  const mutedTarget = new THREE.Color();

  let activeGroup = initialGroup;
  let hoveredIdx = -1;
  const pointerNdc = new THREE.Vector2(99, 99);
  let pointerScreen = { x: 0, y: 0 };
  let pointerParallax = { x: 0, y: 0 };
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let prevDrag = { x: 0, y: 0 };
  let yaw = 0;
  let pitch = 0.08;
  let velY = 0;
  let velX = 0;
  let baseCamZ = 25;
  let scrollBackZ = 0;
  let isVisible = true;
  let rafId = null;
  let needsRaycast = false;
  let lastInputMs = performance.now();

  const setSize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    baseCamZ = camera.aspect < 0.85 ? 24 / Math.max(camera.aspect * 1.05, 0.54) : 25;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  setSize();

  const onResize = () => setSize();
  window.addEventListener('resize', onResize, { passive: true });

  const updateScroll = () => {
    const rect = container.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
    scrollBackZ = progress * 14;
  };
  window.addEventListener('scroll', updateScroll, { passive: true });

  const dom = renderer.domElement;
  const raycaster = new THREE.Raycaster();
  const dummy = new THREE.Object3D();

  const onPointerMove = (e) => {
    lastInputMs = performance.now();
    const rect = dom.getBoundingClientRect();
    pointerScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerNdc.set(nx, ny);
    pointerParallax = { x: nx * 0.25, y: ny * 0.1 };
    needsRaycast = true;

    if (hoveredIdx >= 0 && !isDragging) {
      onHover?.({ family: families[hoveredIdx], x: pointerScreen.x, y: pointerScreen.y });
    }

    if (isDragging) {
      const dx = e.clientX - prevDrag.x;
      const dy = e.clientY - prevDrag.y;
      prevDrag = { x: e.clientX, y: e.clientY };
      velY = dx * 0.0045;
      velX = dy * 0.0028;
      yaw += velY;
      pitch = Math.max(-0.55, Math.min(0.55, pitch + velX));
    }
  };

  const onPointerDown = (e) => {
    lastInputMs = performance.now();
    isDragging = true;
    dragStart = { x: e.clientX, y: e.clientY };
    prevDrag = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) < 6 && hoveredIdx >= 0) {
      onSelect?.(families[hoveredIdx]);
    }
  };

  const onPointerLeave = () => {
    isDragging = false;
    hoveredIdx = -1;
    pointerNdc.set(99, 99);
    dom.style.cursor = 'grab';
    onHover?.(null);
  };

  dom.style.cursor = 'grab';
  dom.addEventListener('pointermove', onPointerMove);
  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('pointerleave', onPointerLeave);

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.01 },
  );
  io.observe(container);

  const onVisChange = () => {
    isVisible = !document.hidden;
  };
  document.addEventListener('visibilitychange', onVisChange);

  const startMs = performance.now();
  let lastMs = startMs;

  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    if (!isVisible || document.hidden) {
      lastMs = now;
      return;
    }
    const tickStart = performance.now();

    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    const elapsedSec = (now - startMs) / 1000;
    const isIdle = !isDragging && now - lastInputMs >= IDLE_DELAY_MS;

    if (!isDragging) {
      if (!reduceMotion) {
        yaw += (isIdle ? IDLE_ORBIT_RAD_PER_SEC : 0.07) * dt;
      }
      yaw += velY;
      pitch = Math.max(-0.55, Math.min(0.55, pitch + velX));
      velY *= 0.92;
      velX *= 0.92;
    }

    const targetYaw = yaw + (reduceMotion ? 0 : pointerParallax.x);
    const targetPitch = pitch + (reduceMotion ? 0 : pointerParallax.y);
    cluster.rotation.y += (targetYaw - cluster.rotation.y) * 0.12;
    cluster.rotation.x += (targetPitch - cluster.rotation.x) * 0.12;

    if (!reduceMotion) {
      guides.dustPoints.rotation.y += 0.015 * dt;
      depthLayer.bgGroup.rotation.y = cluster.rotation.y * 0.28 + pointerParallax.x * 0.15;
      depthLayer.bgGroup.position.x = -pointerParallax.x * 2.4;
      depthLayer.bgGroup.position.y = -pointerParallax.y * 1.4;
    }

    // Camera starts 20% closer on mount and eases back over ~1.9s
    const camEase = reduceMotion ? 1 : 1 - Math.pow(1 - Math.min(1, elapsedSec / 1.9), 3);
    const introCamZ = baseCamZ * (0.8 + 0.2 * camEase);
    camera.position.z += (introCamZ + scrollBackZ - camera.position.z) * 0.18;

    updateSphereInstances({
      mesh,
      families,
      positions,
      baseColors,
      bgColor,
      mutedTarget,
      currentScales,
      currentColors,
      pushX,
      pushY,
      pushZ,
      dummy,
      activeGroup,
      hoveredIdx,
      reduceMotion,
      elapsedSec,
      dt,
    });

    if (needsRaycast && !isDragging) {
      needsRaycast = false;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(mesh, false);
      const hitId = hits[0]?.instanceId ?? -1;
      if (hitId !== hoveredIdx) {
        hoveredIdx = hitId;
        dom.style.cursor = hoveredIdx >= 0 ? 'pointer' : 'grab';
        onHover?.(
          hoveredIdx >= 0
            ? { family: families[hoveredIdx], x: pointerScreen.x, y: pointerScreen.y }
            : null,
        );
      }
    }

    renderer.render(scene, camera);
    const frameWorkMs = performance.now() - tickStart;
    if (typeof window !== 'undefined') {
      if (!window.__heroFrameSamples) window.__heroFrameSamples = [];
      window.__heroFrameSamples.push(frameWorkMs);
      if (window.__heroFrameSamples.length > 90) window.__heroFrameSamples.shift();
    }
  };

  rafId = requestAnimationFrame(tick);

  return {
    updateTheme(nextTheme) {
      const dark = nextTheme === 'dark';
      bgColor.set(dark ? '#0B0B0F' : '#F6F4EE');
      guides.guideMat.color.set(dark ? 0xedeae2 : 0x14130f);
    },
    updateGroup(nextGroup) {
      activeGroup = nextGroup || 'All';
    },
    dispose() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
      sphereGeo.dispose();
      sphereMat.dispose();
      depthLayer.dispose();
      guides.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
