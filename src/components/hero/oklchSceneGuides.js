import * as THREE from 'three';

export function createRoundSpriteTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function getBasePositions(families) {
  return families.map((fam, idx) => {
    const { l = 0.5, c = 0, h = 0 } = fam.oklch ?? {};
    const angle = (h * Math.PI) / 180;
    const isGrey = fam.group === 'Neutrals' || c < 0.032;
    const radius = isGrey ? 0.28 + ((idx * 37) % 100) / 140 : Math.min(13.2, c * 40);
    const jitterAngle = isGrey ? ((idx * 137.5) * Math.PI) / 180 : angle;
    return {
      x: Math.cos(jitterAngle) * radius,
      y: (l - 0.55) * 17,
      z: Math.sin(jitterAngle) * radius,
      phase: (idx * 0.71) % (Math.PI * 2),
    };
  });
}

export function createDepthBackdrop(scene, families) {
  const bgGroup = new THREE.Group();
  const count = 34;
  const geo = new THREE.SphereGeometry(1.9, 14, 10);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.13, depthWrite: false });
  const bgMesh = new THREE.InstancedMesh(geo, mat, count);
  bgMesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const fam = families[(i * 4) % families.length];
    const angle = ((i * 137.5) % 360) * (Math.PI / 180);
    const spread = 12 + (i % 7) * 2.8;
    const scale = 0.8 + (i % 4) * 0.45;
    dummy.position.set(Math.cos(angle) * spread, (((i * 47) % 100) / 50 - 1) * 11, -15 - (i % 5) * 3.4);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    bgMesh.setMatrixAt(i, dummy.matrix);
    color.set(fam.hex);
    bgMesh.setColorAt(i, color);
  }
  bgMesh.instanceMatrix.needsUpdate = true;
  if (bgMesh.instanceColor) bgMesh.instanceColor.needsUpdate = true;
  bgGroup.add(bgMesh);
  scene.add(bgGroup);

  return {
    bgGroup,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createSceneGuidesAndDust(cluster, families, initialTheme) {
  const baseHex = initialTheme === 'dark' ? 0xedeae2 : 0x14130f;
  const accentHex = initialTheme === 'dark' ? 0x8c9bff : 0x2f45d9;

  const axisMat = new THREE.LineBasicMaterial({ color: baseHex, transparent: true, opacity: 0.14 });
  const innerRingMat = new THREE.LineBasicMaterial({ color: baseHex, transparent: true, opacity: 0.14 });
  const outerRingMat = new THREE.LineBasicMaterial({ color: baseHex, transparent: true, opacity: 0.14 });

  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -8.2, 0),
    new THREE.Vector3(0, 8.2, 0),
  ]);
  cluster.add(new THREE.Line(axisGeo, axisMat));

  const ringGeos = [];
  for (const r of [4, 8, 12]) {
    const pts = [];
    for (let i = 0; i <= 72; i += 1) {
      const a = (i / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, -6.2, Math.sin(a) * r));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    ringGeos.push(geo);
    cluster.add(new THREE.Line(geo, r === 12 ? outerRingMat : innerRingMat));
  }

  const dustCount = 960;
  const dustPos = new Float32Array(dustCount * 3);
  const dustCol = new Float32Array(dustCount * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < dustCount; i += 1) {
    const fam = families[i % families.length];
    const angle = ((i * 137.508) % 360) * (Math.PI / 180);
    const rad = 4 + ((i * 29) % 160) / 8;
    dustPos[i * 3] = Math.cos(angle) * rad;
    dustPos[i * 3 + 1] = (((i * 53) % 200) / 100 - 1) * 11;
    dustPos[i * 3 + 2] = Math.sin(angle) * rad;
    tmpColor.set(fam.hex);
    dustCol[i * 3] = tmpColor.r;
    dustCol[i * 3 + 1] = tmpColor.g;
    dustCol[i * 3 + 2] = tmpColor.b;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
  const dustTexture = createRoundSpriteTexture();
  const dustMat = new THREE.PointsMaterial({
    size: 0.18,
    map: dustTexture,
    alphaTest: 0.22,
    transparent: true,
    opacity: 0.55,
    vertexColors: true,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  cluster.add(dustPoints);

  let themeNeutral = baseHex;
  let themeAccent = accentHex;

  return {
    dustPoints,
    setThemeColors(dark) {
      themeNeutral = dark ? 0xedeae2 : 0x14130f;
      themeAccent = dark ? 0x8c9bff : 0x2f45d9;
    },
    applyHighlight(mode) {
      axisMat.opacity += ((mode === 'lightness' ? 0.92 : mode === 'idle' ? 0.14 : 0.07) - axisMat.opacity) * 0.14;
      innerRingMat.opacity += ((mode === 'chroma' ? 0.85 : mode === 'idle' ? 0.14 : 0.07) - innerRingMat.opacity) * 0.14;
      outerRingMat.opacity += ((mode === 'hue' || mode === 'chroma' ? 0.88 : 0.14) - outerRingMat.opacity) * 0.14;
      axisMat.color.setHex(mode === 'lightness' ? themeAccent : themeNeutral);
      innerRingMat.color.setHex(mode === 'chroma' ? themeAccent : themeNeutral);
      outerRingMat.color.setHex(mode === 'hue' || mode === 'chroma' ? themeAccent : themeNeutral);
    },
    dispose() {
      axisGeo.dispose();
      ringGeos.forEach((g) => g.dispose());
      axisMat.dispose();
      innerRingMat.dispose();
      outerRingMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      dustTexture.dispose();
    },
  };
}
