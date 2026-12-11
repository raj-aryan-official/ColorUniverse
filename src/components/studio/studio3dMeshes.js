import * as THREE from 'three';

export function buildStudioSceneMeshes(primaryMat, secMat, accMat, neuMat) {
  const orbGroup = new THREE.Group();
  const knotGeo = new THREE.TorusKnotGeometry(1.0, 0.3, 84, 16);
  const knot = new THREE.Mesh(knotGeo, primaryMat);
  const sphGeo = new THREE.SphereGeometry(0.32, 20, 16);
  const secOrb = new THREE.Mesh(sphGeo, secMat);
  const accOrb = new THREE.Mesh(sphGeo, accMat);
  const discGeo = new THREE.CylinderGeometry(2.2, 2.2, 0.06, 48);
  const floorDisc = new THREE.Mesh(discGeo, neuMat);
  floorDisc.position.y = -1.65;
  orbGroup.add(knot, secOrb, accOrb, floorDisc);

  // Phone mockup
  const phoneGroup = new THREE.Group();
  const bodyGeo = new THREE.BoxGeometry(1.5, 2.9, 0.16);
  const screenGeo = new THREE.BoxGeometry(1.32, 2.5, 0.18);
  const btnGeo = new THREE.BoxGeometry(0.86, 0.34, 0.2);
  const phoneBody = new THREE.Mesh(bodyGeo, neuMat);
  const phoneScreen = new THREE.Mesh(screenGeo, primaryMat);
  const phoneBtn = new THREE.Mesh(btnGeo, accMat);
  phoneBtn.position.y = -0.7;
  phoneGroup.add(phoneBody, phoneScreen, phoneBtn);

  // Card mockup
  const cardGroup = new THREE.Group();
  const cardBaseGeo = new THREE.BoxGeometry(3.0, 1.85, 0.08);
  const cardChipGeo = new THREE.BoxGeometry(0.55, 0.42, 0.11);
  const cardBandGeo = new THREE.BoxGeometry(3.02, 0.38, 0.1);
  const cardBase = new THREE.Mesh(cardBaseGeo, primaryMat);
  const cardChip = new THREE.Mesh(cardChipGeo, accMat);
  cardChip.position.set(-0.9, 0.25, 0);
  const cardBand = new THREE.Mesh(cardBandGeo, secMat);
  cardBand.position.set(0, -0.42, 0);
  cardGroup.add(cardBase, cardChip, cardBand);

  // Mug mockup
  const mugGroup = new THREE.Group();
  const mugBodyGeo = new THREE.CylinderGeometry(0.95, 0.88, 2.1, 32);
  const mugHandleGeo = new THREE.TorusGeometry(0.52, 0.14, 12, 28, Math.PI);
  const mugBody = new THREE.Mesh(mugBodyGeo, primaryMat);
  const mugHandle = new THREE.Mesh(mugHandleGeo, accMat);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.x = 0.92;
  mugGroup.add(mugBody, mugHandle);

  // Room mockup (floor + 2 walls + sofa + rug)
  const roomGroup = new THREE.Group();
  const floorGeo = new THREE.BoxGeometry(3.6, 0.12, 3.2);
  const backWallGeo = new THREE.BoxGeometry(3.6, 2.2, 0.12);
  const sideWallGeo = new THREE.BoxGeometry(0.12, 2.2, 3.2);
  const sofaGeo = new THREE.BoxGeometry(1.8, 0.65, 0.8);
  const rugGeo = new THREE.BoxGeometry(2.1, 0.04, 1.4);

  const floor = new THREE.Mesh(floorGeo, neuMat);
  floor.position.y = -1.0;
  const backWall = new THREE.Mesh(backWallGeo, secMat);
  backWall.position.set(0, 0.05, -1.55);
  const sideWall = new THREE.Mesh(sideWallGeo, secMat);
  sideWall.position.set(-1.75, 0.05, 0);
  const sofa = new THREE.Mesh(sofaGeo, primaryMat);
  sofa.position.set(0, -0.62, -0.95);
  const rug = new THREE.Mesh(rugGeo, accMat);
  rug.position.set(0.1, -0.92, 0.35);
  roomGroup.add(floor, backWall, sideWall, sofa, rug);

  const geos = [
    knotGeo, sphGeo, discGeo, bodyGeo, screenGeo, btnGeo,
    cardBaseGeo, cardChipGeo, cardBandGeo, mugBodyGeo, mugHandleGeo,
    floorGeo, backWallGeo, sideWallGeo, sofaGeo, rugGeo,
  ];

  return {
    groups: { orb: orbGroup, phone: phoneGroup, card: cardGroup, mug: mugGroup, room: roomGroup },
    knot,
    secOrb,
    accOrb,
    dispose: () => geos.forEach((g) => g.dispose()),
  };
}
