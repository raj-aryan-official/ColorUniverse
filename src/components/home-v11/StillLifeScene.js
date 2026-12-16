import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createContactShadowTexture, createCycloramaGeometry } from './cycloramaGeometry';
import { anchoredScale, contrastRatio, deriveRoles, hexToOklch, oklchToHex } from '../../lib/color';

const LENS_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const LENS_FRAG = `
precision highp float;
uniform sampler2D uSceneTex;
uniform vec2 uLens;
uniform float uRadius;
uniform float uSoft;
uniform float uAspect;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec4 linSample = texture2D(uSceneTex, vUv);
  vec3 lin = max(linSample.rgb, vec3(0.0));
  float luma = dot(lin, vec3(0.2126, 0.7152, 0.0722));
  vec3 grey = vec3(luma);

  vec2 d = vec2((vUv.x - uLens.x) * uAspect, vUv.y - uLens.y);
  float dist = length(d);
  float mask = 0.0;
  float ring = 0.0;
  if (uRadius >= 0.0005) {
    float inner = max(0.0, uRadius - uSoft);
    mask = 1.0 - smoothstep(inner, uRadius, dist);
    if (uRadius < uSoft) {
      mask *= uRadius / uSoft;
    }
    float ringFade = smoothstep(0.45, 0.28, uRadius) * smoothstep(0.02, 0.06, uRadius);
    ring = (1.0 - smoothstep(0.0, 0.004, abs(dist - uRadius))) * ringFade;
  }
  vec3 mixed = mix(grey, lin, mask);

  // ACES filmic + sRGB transfer
  vec3 col = acesToneMap(mixed);
  col = pow(col, vec3(1.0 / 2.2));

  // Subtle 8% edge vignette + 2% static film grain (neutral scalar math)
  float vig = smoothstep(1.15, 0.35, length(vUv - 0.5));
  col *= mix(0.92, 1.0, vig);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.02;

  // Smoothly fade the 1px lens ring out when expanding to Color or collapsing to Grey
  col = mix(col, vec3(1.0), ring * 0.35);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function createStillLifeScene({
  container,
  initialPrimary = '#2F45D9',
  initialTheme = 'light',
  initialMode = 'lens',
  reduceMotion = false,
  onWebGlError,
}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onWebGlError?.(err);
    return { updatePrimary: () => { }, updateTheme: () => { }, setMode: () => { }, dispose: () => { } };
  }

  THREE.ColorManagement.enabled = true;
  const isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const isMobile = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'pan-y';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const baseCamPos = new THREE.Vector3(0, 3.1, 12.5);
  camera.position.copy(baseCamPos);
  camera.lookAt(0, 1.7, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = initialTheme === 'dark' ? 0.3 : 0.55;
  roomEnv.dispose();
  pmrem.dispose();

  const hemiLight = new THREE.HemisphereLight(0xf6f4ee, 0x808080, initialTheme === 'dark' ? 0.14 : 0.35);
  const keyLight = new THREE.DirectionalLight(0xfff4ea, initialTheme === 'dark' ? 0.9 : 2.4);
  keyLight.position.set(5, 9, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -5;
  keyLight.shadow.radius = 8;
  keyLight.shadow.blurSamples = 16;
  keyLight.shadow.bias = -0.0005;

  const rimLight = new THREE.DirectionalLight(0xdbe4ff, initialTheme === 'dark' ? 1.15 : 0.6);
  rimLight.position.set(-6, 5, -6);
  scene.add(hemiLight, keyLight, rimLight);

  // Cyclorama backdrop
  const cycGeo = createCycloramaGeometry(40, 96);
  const cycMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.0 });
  const cycMesh = new THREE.Mesh(cycGeo, cycMat);
  cycMesh.receiveShadow = true;
  scene.add(cycMesh);
  scene.background = cycMat.color;

  // Object group shifted right on desktop so left side stays calm for typography
  const group = new THREE.Group();
  scene.add(group);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(1, 1);

  const sphereMat = new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.1 });
  const cylMat = new THREE.MeshStandardMaterial({ roughness: 0.35 });
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  const torusMat = new THREE.MeshPhysicalMaterial({ metalness: 0, roughness: 0.2, clearcoat: 1.0 });
  const capsuleMat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const coneMat = new THREE.MeshStandardMaterial({ roughness: 0.45 });

  const sphereGeo = new THREE.SphereGeometry(1.7, 48, 36);
  const cylGeo = new THREE.CylinderGeometry(0.9, 0.9, 3.4, 40);
  const boxGeo = new RoundedBoxGeometry(1.8, 1.8, 1.8, 4, 0.18);
  const torusGeo = new THREE.TorusGeometry(1.1, 0.38, 24, 64);
  const capsuleGeo = new THREE.CapsuleGeometry(0.5, 1.5, 12, 24);
  const coneGeo = new THREE.ConeGeometry(0.7, 1.5, 36);

  const specs = [
    { geo: sphereGeo, mat: sphereMat, pos: [1.4, 1.7, 0.2], rot: [0, 0, 0], shadowScale: 3.4, phase: 0.0, period: 6.5 },
    { geo: cylGeo, mat: cylMat, pos: [-0.9, 1.7, -1.3], rot: [0, 0, 0], shadowScale: 2.3, phase: 1.2, period: 7.5 },
    { geo: boxGeo, mat: boxMat, pos: [-2.2, 0.9, 1.3], rot: [0, 0.5, 0], shadowScale: 2.6, phase: 2.4, period: 8.0 },
    { geo: torusGeo, mat: torusMat, pos: [4.3, 1.1, 1.7], rot: [0.3, 0, 0], shadowScale: 2.4, phase: 3.5, period: 7.0 },
    { geo: capsuleGeo, mat: capsuleMat, pos: [2.9, 0.5, 2.9], rot: [0, 0, 1.45], shadowScale: 2.2, phase: 4.1, period: 8.5 },
    { geo: coneGeo, mat: coneMat, pos: [-3.6, 0.75, -0.2], rot: [0, 0, 0], shadowScale: 1.8, phase: 5.0, period: 6.8 },
  ];

  const objects = specs.map((s) => {
    const m = new THREE.Mesh(s.geo, s.mat);
    m.position.set(...s.pos);
    m.rotation.set(...s.rot);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);

    const sh = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(s.pos[0], 0.015, s.pos[2]);
    sh.scale.setScalar(s.shadowScale);
    group.add(sh);

    return { mesh: m, basePos: [...s.pos], phase: s.phase, period: s.period };
  });

  // Target colors for smooth 8% lerp
  const targets = {
    wall: new THREE.Color(),
    primary: new THREE.Color(),
    secondary: new THREE.Color(),
    accent: new THREE.Color(),
    step300: new THREE.Color(),
    step700: new THREE.Color(),
    neutral: new THREE.Color(),
  };

  let curPrimary = initialPrimary;
  let curTheme = initialTheme;
  let colorLerpRate = 0.08;

  const clampMaterialHex = (hex) => {
    const ok = hexToOklch(hex);
    const l = Math.min(0.92, Math.max(0.25, ok.l || 0.5));
    if (Math.abs(l - (ok.l || 0.5)) < 0.005) return hex;
    return oklchToHex({ l, c: ok.c || 0, h: ok.h || 0 });
  };

  const syncTargets = (hex, theme) => {
    const roles = deriveRoles(hex);
    const scale = anchoredScale(hex);
    const ok = hexToOklch(hex);
    const dark = theme === 'dark';

    let wallHex = dark ? scale[9].hex : scale[1].hex;
    if ((ok.l || 0.5) < 0.22 || (ok.l || 0.5) > 0.9) {
      const nOk = hexToOklch(roles.neutral);
      wallHex = oklchToHex({
        l: dark ? 0.22 : 0.93,
        c: Math.min(0.015, nOk.c || 0.01),
        h: Number.isFinite(nOk.h) ? nOk.h : 260,
      });
    }
    const primaryMatHex = clampMaterialHex(hex);
    if (contrastRatio(wallHex, primaryMatHex) < 1.5) {
      const wOk = hexToOklch(wallHex);
      wallHex = oklchToHex({
        l: dark ? 0.16 : 0.96,
        c: wOk.c || 0.01,
        h: Number.isFinite(wOk.h) ? wOk.h : 260,
      });
    }

    targets.wall.set(wallHex);
    targets.primary.set(primaryMatHex);
    targets.secondary.set(clampMaterialHex(roles.secondary));
    targets.accent.set(clampMaterialHex(roles.accent));
    targets.step300.set(clampMaterialHex(scale[3].hex));
    targets.step700.set(clampMaterialHex(scale[7].hex));
    targets.neutral.set(clampMaterialHex(roles.neutral));
  };
  syncTargets(curPrimary, curTheme);
  cycMat.color.copy(targets.wall);
  sphereMat.color.copy(targets.primary);
  cylMat.color.copy(targets.secondary);
  boxMat.color.copy(targets.accent);
  torusMat.color.copy(targets.step300);
  capsuleMat.color.copy(targets.step700);
  coneMat.color.copy(targets.neutral);

  // MSAA HalfFloat render target + composite quad
  const samples = renderer.capabilities.isWebGL2 ? 4 : 0;
  const rt = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples,
  });

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const baseRadius = isTouch ? 0.26 : 0.20;
  const postMat = new THREE.ShaderMaterial({
    vertexShader: LENS_VERT,
    fragmentShader: LENS_FRAG,
    uniforms: {
      uSceneTex: { value: rt.texture },
      uLens: { value: new THREE.Vector2(0.65, 0.5) },
      uRadius: { value: initialMode === 'grey' ? 0.0 : initialMode === 'color' ? 1.6 : baseRadius },
      uSoft: { value: 0.05 },
      uAspect: { value: 1.0 },
      uTime: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });
  postScene.add(new THREE.Mesh(quadGeo, postMat));

  const setSize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const dpr = renderer.getPixelRatio();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    rt.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
    postMat.uniforms.uAspect.value = w / h;

    const portrait = w < 768;
    const tablet = w >= 768 && w < 1024;
    if (portrait) {
      group.position.set(0, -1.25, -2.5);
    } else if (tablet) {
      group.position.set(1.6, -0.3, -1.0);
    } else {
      group.position.set(2.6, 0, 0);
    }
  };
  setSize();
  window.addEventListener('resize', setSize, { passive: true });

  // Cubic-bezier(.65, 0, .25, 1) evaluator for smooth 500ms mode transitions
  const cubicEase = (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Fast Newton-Raphson for x(s) = t on (0.65, 0, 0.25, 1)
    let s = t;
    for (let i = 0; i < 5; i += 1) {
      const inv = 1 - s;
      const x = 3 * inv * inv * s * 0.65 + 3 * inv * s * s * 0.25 + s * s * s;
      const dx = 3 * inv * inv * 0.65 + 6 * inv * s * (0.25 - 0.65) + 3 * s * s * (1 - 0.25);
      if (Math.abs(dx) < 1e-5) break;
      s = Math.min(1, Math.max(0, s - (x - t) / dx));
    }
    const inv = 1 - s;
    return 3 * inv * s * s * 1.0 + s * s * s;
  };

  const targetRadiusForMode = (m) => (m === 'grey' ? 0.0 : m === 'color' ? 2.1 : baseRadius);

  // Lens physics + interaction
  let lensMode = initialMode;
  let holding = false;
  let pointerTarget = { x: 0.65, y: 0.48 };
  let pointerCur = { x: 0.65, y: 0.48 };
  let pointerVel = { x: 0, y: 0 };
  let lastMoveMs = performance.now() - 2500;
  let curRadius = targetRadiusForMode(initialMode);
  let radiusAnim = {
    from: curRadius,
    to: curRadius,
    startMs: performance.now(),
    duration: 500,
  };
  const startRadiusAnim = (nextTo) => {
    if (Math.abs(nextTo - radiusAnim.to) < 1e-4) return;
    if (reduceMotion) {
      curRadius = nextTo;
      radiusAnim = { from: nextTo, to: nextTo, startMs: performance.now(), duration: 0 };
      return;
    }
    radiusAnim = {
      from: curRadius,
      to: nextTo,
      startMs: performance.now(),
      duration: 500,
    };
  };
  let isVisible = true;
  let rafId = 0;
  let slowMs = 0;

  const io = new IntersectionObserver(([e]) => {
    isVisible = Boolean(e?.isIntersecting);
  }, { threshold: 0.02 });
  io.observe(container);

  const dom = renderer.domElement;
  const updateLensPointer = (clientX, clientY) => {
    const rect = dom.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerTarget.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTarget.y = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    lastMoveMs = performance.now();
  };
  const onPointerMove = (e) => updateLensPointer(e.clientX, e.clientY);
  const onPointerDown = (e) => {
    holding = true;
    updateLensPointer(e.clientX, e.clientY);
    startRadiusAnim(2.1);
  };
  const onPointerUp = () => {
    if (!holding) return;
    holding = false;
    startRadiusAnim(targetRadiusForMode(lensMode));
  };

  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });

  let prevMs = performance.now();
  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    if (!isVisible || document.hidden) {
      prevMs = now;
      return;
    }
    const t0 = performance.now();
    const dt = Math.min(0.05, (now - prevMs) * 0.001);
    prevMs = now;

    // Color lerp (8% per frame ~ 400ms manual, 4% per frame ~ 900ms auto)
    const lerpRate = reduceMotion ? 1 : colorLerpRate;
    cycMat.color.lerp(targets.wall, lerpRate);
    sphereMat.color.lerp(targets.primary, lerpRate);
    cylMat.color.lerp(targets.secondary, lerpRate);
    boxMat.color.lerp(targets.accent, lerpRate);
    torusMat.color.lerp(targets.step300, lerpRate);
    capsuleMat.color.lerp(targets.step700, lerpRate);
    coneMat.color.lerp(targets.neutral, lerpRate);

    // Light transitions per theme
    const dark = curTheme === 'dark';
    scene.environmentIntensity += ((dark ? 0.28 : 0.55) - scene.environmentIntensity) * 0.08;
    hemiLight.intensity += ((dark ? 0.14 : 0.35) - hemiLight.intensity) * 0.08;
    keyLight.intensity += ((dark ? 0.9 : 2.4) - keyLight.intensity) * 0.08;
    rimLight.intensity += ((dark ? 1.15 : 0.6) - rimLight.intensity) * 0.08;
    renderer.setClearColor(cycMat.color, 1);

    // Idle object bobbing & slow rotation
    if (!reduceMotion) {
      const sec = now * 0.001;
      for (const o of objects) {
        o.mesh.position.y = o.basePos[1] + Math.sin((sec * Math.PI * 2) / o.period + o.phase) * 0.04;
        o.mesh.rotation.y += 0.05 * dt;
      }
      // Subtle camera parallax
      const targetCamX = (pointerCur.x - 0.5) * 0.6;
      const targetCamY = baseCamPos.y + (pointerCur.y - 0.5) * 0.3;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.lookAt(0, 1.7, 0);

      // Idle Lissajous drift after 2s without pointer move
      if (now - lastMoveMs > 2000) {
        const lt = (sec * Math.PI * 2) / 14;
        pointerTarget.x = 0.62 + 0.16 * Math.sin(lt);
        pointerTarget.y = 0.48 + 0.14 * Math.sin(lt * 2.0);
      }
    }

    // Spring lens motion (stiffness 120, damping 16)
    const ax = (pointerTarget.x - pointerCur.x) * 120 - pointerVel.x * 16;
    const ay = (pointerTarget.y - pointerCur.y) * 120 - pointerVel.y * 16;
    pointerVel.x += ax * dt;
    pointerVel.y += ay * dt;
    pointerCur.x += pointerVel.x * dt;
    pointerCur.y += pointerVel.y * dt;
    postMat.uniforms.uLens.value.set(pointerCur.x, pointerCur.y);

    if (radiusAnim.duration > 0) {
      const p = Math.min(1, Math.max(0, (now - radiusAnim.startMs) / radiusAnim.duration));
      curRadius = radiusAnim.from + (radiusAnim.to - radiusAnim.from) * cubicEase(p);
    } else {
      curRadius = radiusAnim.to;
    }
    postMat.uniforms.uRadius.value = curRadius;
    postMat.uniforms.uTime.value = now * 0.001;

    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);

    const frameMs = performance.now() - t0;
    if (frameMs > 24) {
      slowMs += dt * 1000;
      if (slowMs > 2000 && keyLight.shadow.mapSize.x > 1024) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.blurSamples = 8;
        keyLight.shadow.map?.dispose();
        keyLight.shadow.map = null;
      }
    } else {
      slowMs = 0;
    }
    if (typeof window !== 'undefined') {
      if (!window.__stillLifeFrames) window.__stillLifeFrames = [];
      window.__stillLifeFrames.push(frameMs);
      if (window.__stillLifeFrames.length > 90) window.__stillLifeFrames.shift();
    }
  };
  renderer.setClearColor(cycMat.color, 1);
  renderer.compile(scene, camera);
  renderer.compile(postScene, postCam);
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
  rafId = requestAnimationFrame(tick);

  return {
    updatePrimary(hex, opts = {}) {
      curPrimary = hex;
      colorLerpRate = opts.durationMs && opts.durationMs >= 700 ? 0.04 : 0.08;
      syncTargets(curPrimary, curTheme);
    },
    updateTheme(nextTheme) {
      curTheme = nextTheme;
      syncTargets(curPrimary, curTheme);
    },
    setMode(mode) {
      if (mode === lensMode) return;
      lensMode = mode;
      if (!holding) startRadiusAnim(targetRadiusForMode(mode));
    },
    dispose() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', setSize);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      rt.dispose();
      envRT.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      cycGeo.dispose();
      cycMat.dispose();
      quadGeo.dispose();
      postMat.dispose();
      [sphereGeo, cylGeo, boxGeo, torusGeo, capsuleGeo, coneGeo].forEach((g) => g.dispose());
      [sphereMat, cylMat, boxMat, torusMat, capsuleMat, coneMat].forEach((m) => m.dispose());
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
