import * as THREE from 'three';
import { createDepthBackdrop, createSceneGuidesAndDust, getBasePositions } from './oklchSceneGuides';
import { setupSceneInput } from './oklchSceneInput';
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
    return { updateTheme: () => {}, updateGroup: () => {}, updateStory: () => {}, dispose: () => {} };
  }

  const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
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

  const initialDark = initialTheme === 'dark';
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x262630, initialDark ? 0.72 : 1.25);
  const keyLight = new THREE.DirectionalLight(0xffffff, initialDark ? 1.25 : 1.55);
  keyLight.position.set(14, 18, 16);
  const rimLight = new THREE.DirectionalLight(0xdbe4ff, initialDark ? 1.35 : 0.65);
  rimLight.position.set(-16, -6, -14);
  scene.add(hemiLight, keyLight, rimLight);

  const lightTargets = {
    hemi: hemiLight.intensity,
    key: keyLight.intensity,
    rim: rimLight.intensity,
  };

  const guides = createSceneGuidesAndDust(cluster, families, initialTheme);

  const count = families.length;
  // Slightly smaller radius + 12x8 LOD keeps 634 spheres crisp at 60 fps
  const sphereGeo = new THREE.SphereGeometry(0.34, 12, 8);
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

  const inputState = {
    hoveredIdx: -1,
    pointerParallax: { x: 0, y: 0 },
    yaw: 0,
    pitch: 0.08,
    velY: 0,
    velX: 0,
    lastInputMs: performance.now(),
  };

  const input = setupSceneInput({
    dom: renderer.domElement,
    camera,
    mesh,
    families,
    onHover,
    onSelect,
    state: inputState,
  });

  let activeGroup = initialGroup;
  let storyState = { mode: 'idle', radialTarget: 1, clusterOffsetX: 0, camPullZ: 0 };
  let radialCurrent = 1;
  let baseCamZ = 25;
  let isVisible = true;
  let rafId = null;

  const setSize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    baseCamZ = camera.aspect < 0.85 ? 24 / Math.max(camera.aspect * 1.05, 0.54) : 25;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  setSize();
  window.addEventListener('resize', setSize, { passive: true });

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

  const dummy = new THREE.Object3D();
  const startMs = performance.now();
  let lastMs = startMs;
  let slowFrames = 0;
  let reducedDpr = false;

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
    const dragging = input.isDragging();
    const isIdle = !dragging && now - inputState.lastInputMs >= IDLE_DELAY_MS;

    if (!dragging && !reduceMotion) {
      inputState.yaw += (isIdle && storyState.mode === 'idle' ? IDLE_ORBIT_RAD_PER_SEC : 0.07) * dt;
      inputState.yaw += inputState.velY;
      inputState.pitch = Math.max(-0.55, Math.min(0.65, inputState.pitch + inputState.velX));
      inputState.velY *= 0.92;
      inputState.velX *= 0.92;
    }

    const storyPitch =
      storyState.mode === 'hue'
        ? 1.18
        : storyState.mode === 'chroma'
          ? 0.48
          : storyState.mode === 'lightness'
            ? 0.03
            : inputState.pitch + (reduceMotion ? 0 : inputState.pointerParallax.y);

    const targetYaw = inputState.yaw + (reduceMotion ? 0 : inputState.pointerParallax.x);
    cluster.rotation.y += (targetYaw - cluster.rotation.y) * 0.12;
    cluster.rotation.x += (storyPitch - cluster.rotation.x) * 0.1;
    cluster.position.x += (storyState.clusterOffsetX - cluster.position.x) * 0.1;
    radialCurrent += ((reduceMotion ? 1 : storyState.radialTarget) - radialCurrent) * 0.1;

    if (!reduceMotion) {
      guides.dustPoints.rotation.y += 0.015 * dt;
      depthLayer.bgGroup.rotation.y = cluster.rotation.y * 0.28 + inputState.pointerParallax.x * 0.15;
      depthLayer.bgGroup.position.x = -inputState.pointerParallax.x * 2.4;
      depthLayer.bgGroup.position.y = -inputState.pointerParallax.y * 1.4;
    }
    guides.applyHighlight(storyState.mode);

    const camEase = reduceMotion ? 1 : 1 - Math.pow(1 - Math.min(1, elapsedSec / 1.9), 3);
    const introCamZ = baseCamZ * (0.8 + 0.2 * camEase);
    camera.position.z += (introCamZ + storyState.camPullZ - camera.position.z) * 0.16;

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
      hoveredIdx: inputState.hoveredIdx,
      radialScale: radialCurrent,
      reduceMotion,
      elapsedSec,
      dt,
    });

    const lightAlpha = reduceMotion ? 1 : 1 - Math.exp(-dt * 8);
    hemiLight.intensity += (lightTargets.hemi - hemiLight.intensity) * lightAlpha;
    keyLight.intensity += (lightTargets.key - keyLight.intensity) * lightAlpha;
    rimLight.intensity += (lightTargets.rim - rimLight.intensity) * lightAlpha;

    input.runRaycast();
    renderer.render(scene, camera);

    const frameWorkMs = performance.now() - tickStart;
    if (!reducedDpr && frameWorkMs > 20) {
      slowFrames += 1;
      if (slowFrames >= 120) {
        renderer.setPixelRatio(1);
        reducedDpr = true;
      }
    } else if (frameWorkMs <= 20) {
      slowFrames = 0;
    }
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
      lightTargets.hemi = dark ? 0.72 : 1.25;
      lightTargets.key = dark ? 1.25 : 1.55;
      lightTargets.rim = dark ? 1.35 : 0.65;
      guides.setThemeColors(dark);
    },
    updateGroup(nextGroup) {
      activeGroup = nextGroup || 'All';
    },
    updateStory(next) {
      storyState = { ...storyState, ...next };
    },
    dispose() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('resize', setSize);
      input.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      depthLayer.dispose();
      guides.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
