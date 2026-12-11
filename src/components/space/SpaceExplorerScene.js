import * as THREE from 'three';
import { computeSpacePositions, findNearestNeighbors } from '../../lib/spaceLayouts';

export function createSpaceExplorerScene({
  container,
  families,
  initialMode = 'oklch',
  initialTheme = 'light',
  reduceMotion = false,
  onSelect,
  onWebGlError,
}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    onWebGlError?.(err);
    return { setMode: () => {}, setFilter: () => {}, focusIndex: () => {}, setTheme: () => {}, dispose: () => {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 140);
  camera.position.set(0, 3.5, 23);

  const cluster = new THREE.Group();
  scene.add(cluster);

  const isDarkInit = initialTheme === 'dark';
  const hemi = new THREE.HemisphereLight(0xffffff, 0x262630, isDarkInit ? 0.8 : 1.25);
  const key = new THREE.DirectionalLight(0xffffff, isDarkInit ? 1.25 : 1.55);
  key.position.set(12, 16, 14);
  const rim = new THREE.DirectionalLight(0xdbe4ff, isDarkInit ? 1.3 : 0.65);
  rim.position.set(-14, -6, -12);
  scene.add(hemi, key, rim);

  const count = families.length;
  const geo = new THREE.SphereGeometry(0.32, 12, 8);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.06 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  cluster.add(mesh);

  const lineGeo = new THREE.BufferGeometry();
  const linePos = new Float32Array(10 * 3);
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: isDarkInit ? 0xedeae2 : 0x14130f, transparent: true, opacity: 0.55 });
  const neighborLines = new THREE.LineSegments(lineGeo, lineMat);
  neighborLines.visible = false;
  cluster.add(neighborLines);

  let fromPos = computeSpacePositions(families, initialMode);
  let toPos = fromPos;
  let currentPos = fromPos.map((p) => ({ ...p }));
  let morphStartMs = performance.now();
  const baseColors = families.map((f) => new THREE.Color(f.hex));
  const bgColor = new THREE.Color(isDarkInit ? '#0B0B0F' : '#F6F4EE');
  const tmpColor = new THREE.Color();
  const dummy = new THREE.Object3D();

  let filterState = { group: 'All', minL: 0, maxL: 1, showNeighbors: true, selectedIdx: -1 };
  let yaw = 0.25;
  let pitch = 0.14;
  let dragging = false;
  let lastPtr = { x: 0, y: 0 };
  let downPtr = { x: 0, y: 0 };
  let targetCam = new THREE.Vector3(0, 3.5, 23);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const onResize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  onResize();
  window.addEventListener('resize', onResize, { passive: true });

  const onDown = (e) => {
    dragging = true;
    lastPtr = { x: e.clientX, y: e.clientY };
    downPtr = { x: e.clientX, y: e.clientY };
  };
  const onMove = (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastPtr.x) * 0.007;
    pitch = Math.max(-0.9, Math.min(0.9, pitch + (e.clientY - lastPtr.y) * 0.005));
    lastPtr = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e) => {
    const moved = Math.hypot(e.clientX - downPtr.x, e.clientY - downPtr.y);
    dragging = false;
    if (moved < 6) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(mesh, false);
      if (hit.length > 0 && typeof hit[0].instanceId === 'number') {
        onSelect?.(hit[0].instanceId);
      }
    }
  };

  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });

  let rafId = null;
  let lastMs = performance.now();

  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastMs = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    if (!dragging && !reduceMotion && filterState.selectedIdx < 0) yaw += 0.12 * dt;

    cluster.rotation.y += (yaw - cluster.rotation.y) * 0.12;
    cluster.rotation.x += (pitch - cluster.rotation.x) * 0.12;
    camera.position.lerp(targetCam, 0.1);
    camera.lookAt(0, 0, 0);

    const morphRaw = reduceMotion ? 1 : Math.min(1, (now - morphStartMs) / 700);
    const morphEase = 1 - Math.pow(1 - morphRaw, 3);

    for (let i = 0; i < count; i += 1) {
      const f = families[i];
      const p0 = fromPos[i];
      const p1 = toPos[i];
      const x = p0.x + (p1.x - p0.x) * morphEase;
      const y = p0.y + (p1.y - p0.y) * morphEase;
      const z = p0.z + (p1.z - p0.z) * morphEase;
      currentPos[i].x = x;
      currentPos[i].y = y;
      currentPos[i].z = z;

      const lVal = f.oklch?.l ?? 0.5;
      const visible =
        (filterState.group === 'All' || f.group === filterState.group) &&
        lVal >= filterState.minL &&
        lVal <= filterState.maxL;

      const scale = !visible ? 0.14 : filterState.selectedIdx === i ? 1.85 : 1;
      dummy.position.set(x, y, z);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (visible) tmpColor.copy(baseColors[i]);
      else tmpColor.copy(baseColors[i]).lerp(bgColor, 0.86);
      mesh.setColorAt(i, tmpColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    if (filterState.showNeighbors && filterState.selectedIdx >= 0) {
      const sel = currentPos[filterState.selectedIdx];
      const nbrs = findNearestNeighbors(families, filterState.selectedIdx, 5);
      for (let k = 0; k < 5; k += 1) {
        const np = nbrs[k] ? currentPos[nbrs[k].idx] : sel;
        const off = k * 6;
        linePos[off] = sel.x;
        linePos[off + 1] = sel.y;
        linePos[off + 2] = sel.z;
        linePos[off + 3] = np.x;
        linePos[off + 4] = np.y;
        linePos[off + 5] = np.z;
      }
      lineGeo.attributes.position.needsUpdate = true;
      neighborLines.visible = true;
    } else {
      neighborLines.visible = false;
    }

    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);

  return {
    setMode(nextMode) {
      fromPos = currentPos.map((p) => ({ ...p }));
      toPos = computeSpacePositions(families, nextMode);
      morphStartMs = performance.now();
    },
    setFilter(next) {
      filterState = { ...filterState, ...next };
      if (filterState.selectedIdx >= 0) {
        const p = currentPos[filterState.selectedIdx];
        yaw = Math.atan2(p.x, p.z) * -0.4;
        targetCam.set(0, p.y * 0.25 + 2.5, 19);
      } else {
        targetCam.set(0, 3.5, 23);
      }
    },
    setTheme(nextTheme) {
      const dark = nextTheme === 'dark';
      bgColor.set(dark ? '#0B0B0F' : '#F6F4EE');
      lineMat.color.set(dark ? 0xedeae2 : 0x14130f);
      hemi.intensity = dark ? 0.8 : 1.25;
      key.intensity = dark ? 1.25 : 1.55;
      rim.intensity = dark ? 1.3 : 0.65;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      geo.dispose();
      mat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
