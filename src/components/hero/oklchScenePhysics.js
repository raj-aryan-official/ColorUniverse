export function updateSphereInstances({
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
  radialScale = 1,
  reduceMotion,
  elapsedSec,
  dt,
}) {
  const count = families.length;
  const hPos = hoveredIdx >= 0 ? positions[hoveredIdx] : null;
  const springAlpha = reduceMotion ? 1 : 1 - Math.exp(-dt * 10);
  const staggerStep = Math.min(0.008, 1.5 / Math.max(1, count));

  for (let i = 0; i < count; i += 1) {
    const fam = families[i];
    const base = positions[i];
    const inGroup = activeGroup === 'All' || fam.group === activeGroup;

    let introEase = 1;
    if (!reduceMotion) {
      const t = Math.max(0, Math.min(1, (elapsedSec - i * staggerStep) / 1.35));
      introEase = t >= 1 ? 1 : 1 - Math.pow(2, -8 * t);
    }

    let targetOx = 0;
    let targetOy = 0;
    let targetOz = 0;
    if (hPos && hoveredIdx !== i && inGroup && !reduceMotion) {
      const dx = base.x - hPos.x;
      const dy = base.y - hPos.y;
      const dz = base.z - hPos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > 0.001 && dist < 4) {
        const force = ((4 - dist) / 4) * 1.2;
        targetOx = (dx / dist) * force;
        targetOy = (dy / dist) * force;
        targetOz = (dz / dist) * force;
      }
    }

    pushX[i] += (targetOx - pushX[i]) * springAlpha;
    pushY[i] += (targetOy - pushY[i]) * springAlpha;
    pushZ[i] += (targetOz - pushZ[i]) * springAlpha;

    const bob = reduceMotion ? 0 : Math.sin(elapsedSec * 0.95 + base.phase) * 0.12;
    dummy.position.set(
      base.x * introEase * radialScale + pushX[i],
      base.y * introEase + bob + pushY[i],
      base.z * introEase * radialScale + pushZ[i],
    );

    const targetScale = !inGroup ? 0.35 : hoveredIdx === i ? 1.5 : 1;
    currentScales[i] += (targetScale - currentScales[i]) * (reduceMotion ? 1 : 0.16);
    const s = currentScales[i] * introEase;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    if (inGroup) {
      currentColors[i].lerp(baseColors[i], reduceMotion ? 1 : 0.14);
    } else {
      mutedTarget.copy(baseColors[i]).lerp(bgColor, 0.45);
      currentColors[i].lerp(mutedTarget, reduceMotion ? 1 : 0.14);
    }
    mesh.setColorAt(i, currentColors[i]);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
