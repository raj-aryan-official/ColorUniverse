import * as THREE from 'three';
import { createSceneGuidesAndDust, getBasePositions } from './oklchSceneGuides';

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
  const sphereGeo = new THREE.SphereGeometry(0.46, 26, 20);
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
  const currentColors = baseColors.map((c) => c.clone());
  const mutedTarget = new THREE.Color();

  let activeGroup = initialGroup;
  let hoveredIdx = -1;
  const pointerNdc = new THREE.Vector2(99, 99);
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
    const rect = dom.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerNdc.set(nx, ny);
    pointerParallax = { x: nx * 0.25, y: ny * 0.1 };
    needsRaycast = true;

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

    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    const elapsedSec = (now - startMs) / 1000;

    if (!isDragging) {
      if (!reduceMotion) yaw += 0.07 * dt;
      yaw += velY;
      pitch = Math.max(-0.55, Math.min(0.55, pitch + velX));
      velY *= 0.92;
      velX *= 0.92;
    }

    const targetYaw = yaw + (reduceMotion ? 0 : pointerParallax.x);
    const targetPitch = pitch + (reduceMotion ? 0 : pointerParallax.y);
    cluster.rotation.y += (targetYaw - cluster.rotation.y) * 0.12;
    cluster.rotation.x += (targetPitch - cluster.rotation.x) * 0.12;
    if (!reduceMotion) guides.dustPoints.rotation.y += 0.015 * dt;

    camera.position.z += (baseCamZ + scrollBackZ - camera.position.z) * 0.14;

    for (let i = 0; i < count; i += 1) {
      const fam = families[i];
      const base = positions[i];
      const inGroup = activeGroup === 'All' || fam.group === activeGroup;

      let introEase = 1;
      if (!reduceMotion) {
        const t = Math.max(0, Math.min(1, (elapsedSec - i * 0.007) / 1.3));
        introEase = 1 - Math.pow(1 - t, 3);
      }

      const bob = reduceMotion ? 0 : Math.sin(elapsedSec * 0.95 + base.phase) * 0.12;
      dummy.position.set(base.x * introEase, base.y * introEase + bob, base.z * introEase);

      const targetScale = !inGroup ? 0.2 : hoveredIdx === i ? 1.7 : 1;
      currentScales[i] += (targetScale - currentScales[i]) * (reduceMotion ? 1 : 0.16);
      const s = currentScales[i] * introEase;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (inGroup) {
        currentColors[i].lerp(baseColors[i], reduceMotion ? 1 : 0.14);
      } else {
        mutedTarget.copy(baseColors[i]).lerp(bgColor, 0.84);
        currentColors[i].lerp(mutedTarget, reduceMotion ? 1 : 0.14);
      }
      mesh.setColorAt(i, currentColors[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    if (needsRaycast && !isDragging) {
      needsRaycast = false;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(mesh, false);
      const hitId = hits[0]?.instanceId ?? -1;
      if (hitId !== hoveredIdx) {
        hoveredIdx = hitId;
        dom.style.cursor = hoveredIdx >= 0 ? 'pointer' : 'grab';
        if (hoveredIdx >= 0) {
          const rect = dom.getBoundingClientRect();
          onHover?.({
            family: families[hoveredIdx],
            x: ((pointerNdc.x + 1) / 2) * rect.width,
            y: ((-pointerNdc.y + 1) / 2) * rect.height,
          });
        } else {
          onHover?.(null);
        }
      }
    }

    renderer.render(scene, camera);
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
      guides.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
