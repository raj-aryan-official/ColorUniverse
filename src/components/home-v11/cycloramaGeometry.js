import * as THREE from 'three';

/**
 * Builds a curved studio cyclorama:
 * - Flat floor from z = +8 to z = -4 at y = 0
 * - Quarter-circle cove of radius 4 from (z=-4, y=0) to (z=-8, y=4)
 * - Vertical wall from y = 4 to y = 14 at z = -8
 */
export function createCycloramaGeometry(width = 40, pathSegments = 96) {
  const profile = [];
  const floorLen = 12; // +8 -> -4
  const arcLen = Math.PI * 2; // quarter circle r=4 => 2*pi
  const wallLen = 10; // 4 -> 14
  const totalLen = floorLen + arcLen + wallLen;

  for (let i = 0; i <= pathSegments; i += 1) {
    const d = (i / pathSegments) * totalLen;
    let y = 0;
    let z = 0;
    if (d <= floorLen) {
      y = 0;
      z = 8 - d;
    } else if (d <= floorLen + arcLen) {
      const a = ((d - floorLen) / arcLen) * (Math.PI / 2);
      z = -4 - Math.sin(a) * 4;
      y = 4 - Math.cos(a) * 4;
    } else {
      const w = d - floorLen - arcLen;
      z = -8;
      y = 4 + w;
    }
    profile.push({ y, z });
  }

  const xSegs = 2;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= pathSegments; i += 1) {
    const v = i / pathSegments;
    const { y, z } = profile[i];
    for (let j = 0; j <= xSegs; j += 1) {
      const u = j / xSegs;
      const x = (u - 0.5) * width;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const rowStride = xSegs + 1;
  for (let i = 0; i < pathSegments; i += 1) {
    for (let j = 0; j < xSegs; j += 1) {
      const a = i * rowStride + j;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.16)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
