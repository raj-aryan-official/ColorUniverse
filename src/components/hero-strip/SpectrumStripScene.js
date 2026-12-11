import * as THREE from 'three';
import { buildStripAtlas } from './stripAtlas';
import { buildLemniscateLUT } from './stripPath';

const VERT = `
attribute vec4 aUvRect;
attribute float aOpacity;
varying vec2 vUv;
varying vec4 vUvRect;
varying float vOpacity;

void main() {
  vUv = uv;
  vUvRect = aUvRect;
  vOpacity = aOpacity;
  vec4 worldPos = instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * worldPos;
}
`;

const FRAG = `
precision mediump float;
uniform sampler2D uAtlas;
uniform vec3 uBorderColor;
varying vec2 vUv;
varying vec4 vUvRect;
varying float vOpacity;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = vUv - 0.5;
  float d = sdRoundBox(p, vec2(0.495, 0.495), 0.045);
  if (d > 0.0) discard;

  vec2 atlasUv = vUvRect.xy + vUv * vUvRect.zw;
  vec4 tex = texture2D(uAtlas, atlasUv);
  float borderMask = smoothstep(-0.014, -0.004, d);
  vec3 col = mix(tex.rgb, uBorderColor, borderMask * 0.75);
  gl_FragColor = vec4(col, vOpacity);
}
`;

export function createSpectrumStripScene({
  container,
  items,
  initialTheme = 'light',
  reduceMotion = false,
  onHover,
  onSelect,
  onWebGlError,
}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onWebGlError?.(err);
    return { updateTheme: () => {}, scrub: () => {}, dispose: () => {} };
  }

  THREE.ColorManagement.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const isMobile = window.innerWidth < 768;
  let maxDpr = isMobile ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'pan-y';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, isMobile ? 28.5 : 19.5);

  const group = new THREE.Group();
  scene.add(group);

  let { texture: atlasTex, uvOffsets } = buildStripAtlas(
    THREE,
    items,
    initialTheme,
    renderer.capabilities.getMaxAnisotropy(),
  );

  const loopCount = items.length;
  const tailCount = 5;
  const totalCount = loopCount + tailCount;
  const lut = buildLemniscateLUT(512, isMobile ? 9.2 : 11.8, 1.65);

  // Thin strip base ribbon connecting frames
  const borderColor = new THREE.Color(initialTheme === 'dark' ? '#EDEAE2' : '#14130F');
  const ribbonPts = [];
  for (let i = 0; i <= 180; i += 1) {
    const s = lut.sampleAtArc(i / 180);
    ribbonPts.push(new THREE.Vector3(s.pos[0], s.pos[1], s.pos[2] - 0.04));
  }
  const ribbonGeo = new THREE.BufferGeometry().setFromPoints(ribbonPts);
  const ribbonMat = new THREE.LineBasicMaterial({ color: borderColor, transparent: true, opacity: 0.75 });
  const ribbonLine = new THREE.LineLoop(ribbonGeo, ribbonMat);
  group.add(ribbonLine);

  const frameGeo = new THREE.PlaneGeometry(isMobile ? 1.48 : 1.32, isMobile ? 1.97 : 1.76);
  const uvAttr = new Float32Array(totalCount * 4);
  const opAttr = new Float32Array(totalCount);

  for (let i = 0; i < totalCount; i += 1) {
    const srcIdx = i % loopCount;
    uvAttr[i * 4] = uvOffsets[srcIdx * 4];
    uvAttr[i * 4 + 1] = uvOffsets[srcIdx * 4 + 1];
    uvAttr[i * 4 + 2] = uvOffsets[srcIdx * 4 + 2];
    uvAttr[i * 4 + 3] = uvOffsets[srcIdx * 4 + 3];
    opAttr[i] = i < loopCount ? 1.0 : Math.max(0.7, 0.94 - (i - loopCount) * 0.05);
  }
  frameGeo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvAttr, 4));
  frameGeo.setAttribute('aOpacity', new THREE.InstancedBufferAttribute(opAttr, 1));

  const frameMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uAtlas: { value: atlasTex },
      uBorderColor: { value: borderColor },
    },
    transparent: true,
    depthTest: true,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.InstancedMesh(frameGeo, frameMat, totalCount);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tanVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const normVec = new THREE.Vector3();
  const rotMat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const hoverLift = new Float32Array(totalCount);
  const frameCenters = new Array(totalCount).fill(null).map(() => new THREE.Vector3());

  let arcOffset = 0;
  let dragVel = 0;
  let dragging = false;
  let dragMoved = false;
  let lastPointerX = 0;
  let startPointerX = 0;
  let startPointerY = 0;
  let hoveredIdx = -1;
  let pointerMoveBoost = 0;
  let lastMouseNDC = new THREE.Vector2(99, 99);
  let isVisible = true;
  let rafId = 0;
  let slowFramesMs = 0;

  const setSize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  setSize();
  window.addEventListener('resize', setSize, { passive: true });

  const io = new IntersectionObserver(([entry]) => {
    isVisible = Boolean(entry?.isIntersecting);
  }, { threshold: 0.02 });
  io.observe(container);

  const raycaster = new THREE.Raycaster();
  const tmpProj = new THREE.Vector3();
  const singleGeo = new THREE.PlaneGeometry(isMobile ? 1.48 : 1.32, isMobile ? 1.97 : 1.76);
  const probeMesh = new THREE.Mesh(singleGeo);

  const findHoveredInstance = () => {
    if (lastMouseNDC.x > 2 || dragging) return -1;
    // Narrow candidates to 6 nearest frames in screen space
    const cands = [];
    for (let i = 0; i < totalCount; i += 1) {
      tmpProj.copy(frameCenters[i]).applyMatrix4(group.matrixWorld).project(camera);
      const dx = tmpProj.x - lastMouseNDC.x;
      const dy = tmpProj.y - lastMouseNDC.y;
      cands.push({ i, dist: dx * dx + dy * dy });
    }
    cands.sort((a, b) => a.dist - b.dist);
    const top6 = cands.slice(0, 6);

    raycaster.setFromCamera(lastMouseNDC, camera);
    let best = -1;
    let bestDist = Infinity;
    for (const c of top6) {
      mesh.getMatrixAt(c.i, probeMesh.matrixWorld);
      probeMesh.matrixWorld.premultiply(group.matrixWorld);
      const hits = raycaster.intersectObject(probeMesh, false);
      if (hits.length && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        best = c.i;
      }
    }
    return best;
  };

  const dom = renderer.domElement;
  const onPointerDown = (e) => {
    const rect = dom.getBoundingClientRect();
    lastMouseNDC.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    dragging = true;
    dragMoved = false;
    lastPointerX = e.clientX;
    startPointerX = e.clientX;
    startPointerY = e.clientY;
    dragVel = 0;
  };
  const onPointerMove = (e) => {
    const rect = dom.getBoundingClientRect();
    lastMouseNDC.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    pointerMoveBoost = 1;
    if (!dragging) return;
    const dx = e.clientX - lastPointerX;
    const totalDx = Math.abs(e.clientX - startPointerX);
    const totalDy = Math.abs(e.clientY - startPointerY);
    if (totalDx > 6 && totalDx > totalDy) {
      dragMoved = true;
      const delta = (dx / Math.max(rect.width, 1)) * 0.45;
      arcOffset += delta;
      dragVel = delta;
    }
    lastPointerX = e.clientX;
  };
  const onPointerUp = (e) => {
    if (dragging && !dragMoved) {
      const rect = dom.getBoundingClientRect();
      lastMouseNDC.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const hitIdx = hoveredIdx >= 0 ? hoveredIdx : findHoveredInstance();
      if (hitIdx >= 0) {
        onSelect?.(items[hitIdx % loopCount]);
      }
    }
    dragging = false;
  };
  const onPointerLeave = () => {
    dragging = false;
    lastMouseNDC.set(99, 99);
    if (hoveredIdx !== -1) {
      hoveredIdx = -1;
      dom.style.cursor = 'grab';
      onHover?.(null);
    }
  };

  dom.style.cursor = 'grab';
  dom.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  dom.addEventListener('pointerleave', onPointerLeave, { passive: true });

  let prevMs = performance.now();
  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    if (!isVisible || document.hidden) {
      prevMs = now;
      return;
    }
    const tStart = performance.now();
    const dt = Math.min(0.05, (now - prevMs) * 0.001);
    prevMs = now;

    if (!dragging) {
      arcOffset += dragVel;
      dragVel *= 0.94;
      if (Math.abs(dragVel) < 1e-5) dragVel = 0;
      if (!reduceMotion) {
        const baseFlow = 1 / (loopCount * 2.2);
        const speedMult = 1 + pointerMoveBoost * 0.45;
        arcOffset += baseFlow * speedMult * dt;
      }
    }
    pointerMoveBoost *= 0.96;

    // Scroll coupling: rotate Y up to 25deg and move up gently
    const heroRect = container.getBoundingClientRect();
    const scrollProgress = Math.min(1, Math.max(0, -heroRect.top / Math.max(heroRect.height, 1)));
    group.rotation.y = reduceMotion ? 0 : scrollProgress * (25 * (Math.PI / 180));
    group.position.y = reduceMotion ? 0 : scrollProgress * 1.4;
    const zBreath = reduceMotion ? 0 : 0.4 * Math.sin((now * 0.001 * Math.PI * 2) / 12);

    const nextHover = findHoveredInstance();
    if (nextHover !== hoveredIdx) {
      hoveredIdx = nextHover;
      dom.style.cursor = hoveredIdx >= 0 ? 'pointer' : dragging ? 'grabbing' : 'grab';
      onHover?.(hoveredIdx >= 0 ? items[hoveredIdx % loopCount] : null);
    }

    for (let i = 0; i < totalCount; i += 1) {
      const targetLift = i === hoveredIdx ? 1 : 0;
      hoverLift[i] += (targetLift - hoverLift[i]) * Math.min(1, dt * 10);

      let sample;
      let baseScale = 1;
      if (i < loopCount) {
        sample = lut.sampleAtArc(i / loopCount + arcOffset);
      } else {
        sample = lut.sampleTail(i - loopCount);
        baseScale = sample.scale;
      }

      tanVec.set(sample.tangent[0], sample.tangent[1], sample.tangent[2]).normalize();
      rightVec.crossVectors(upVec, tanVec).normalize();
      if (rightVec.lengthSq() < 0.01) rightVec.set(1, 0, 0);
      normVec.crossVectors(tanVec, rightVec).normalize();

      rotMat.makeBasis(tanVec, normVec, rightVec);
      quat.setFromRotationMatrix(rotMat);

      dummy.position.set(
        sample.pos[0],
        sample.pos[1],
        sample.pos[2] + zBreath + hoverLift[i] * 0.35,
      );
      frameCenters[i].copy(dummy.position);
      dummy.quaternion.copy(quat);
      dummy.rotateZ(sample.roll);
      dummy.scale.setScalar(baseScale * (1 + hoverLift[i] * 0.06));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);

    const frameMs = performance.now() - tStart;
    if (frameMs > 24) {
      slowFramesMs += dt * 1000;
      if (slowFramesMs > 2000 && maxDpr > 1) {
        maxDpr = 1;
        renderer.setPixelRatio(1);
      }
    } else {
      slowFramesMs = 0;
    }
    if (typeof window !== 'undefined') {
      if (!window.__stripFrameSamples) window.__stripFrameSamples = [];
      window.__stripFrameSamples.push(frameMs);
      if (window.__stripFrameSamples.length > 90) window.__stripFrameSamples.shift();
    }
  };
  rafId = requestAnimationFrame(tick);

  return {
    updateTheme(nextTheme) {
      const dark = nextTheme === 'dark';
      borderColor.set(dark ? '#EDEAE2' : '#14130F');
      ribbonMat.color.copy(borderColor);
      frameMat.uniforms.uBorderColor.value.copy(borderColor);
      const next = buildStripAtlas(THREE, items, nextTheme, renderer.capabilities.getMaxAnisotropy());
      atlasTex.dispose();
      atlasTex = next.texture;
      frameMat.uniforms.uAtlas.value = atlasTex;
    },
    scrub(delta) {
      arcOffset += delta;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', setSize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      atlasTex.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      singleGeo.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
