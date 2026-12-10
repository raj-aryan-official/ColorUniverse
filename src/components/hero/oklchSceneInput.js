import * as THREE from 'three';

export function setupSceneInput({ dom, camera, mesh, families, onHover, onSelect, state }) {
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(99, 99);
  let pointerScreen = { x: 0, y: 0 };
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let prevDrag = { x: 0, y: 0 };
  let needsRaycast = false;

  const onPointerMove = (e) => {
    state.lastInputMs = performance.now();
    const rect = dom.getBoundingClientRect();
    pointerScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerNdc.set(nx, ny);
    state.pointerParallax = { x: nx * 0.25, y: ny * 0.1 };
    needsRaycast = true;

    if (state.hoveredIdx >= 0 && !isDragging) {
      onHover?.({ family: families[state.hoveredIdx], x: pointerScreen.x, y: pointerScreen.y });
    }

    if (isDragging) {
      const dx = e.clientX - prevDrag.x;
      const dy = e.clientY - prevDrag.y;
      prevDrag = { x: e.clientX, y: e.clientY };
      state.velY = dx * 0.0045;
      state.velX = dy * 0.0028;
      state.yaw += state.velY;
      state.pitch = Math.max(-0.55, Math.min(0.65, state.pitch + state.velX));
    }
  };

  const onPointerDown = (e) => {
    state.lastInputMs = performance.now();
    isDragging = true;
    dragStart = { x: e.clientX, y: e.clientY };
    prevDrag = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) < 6 && state.hoveredIdx >= 0) {
      onSelect?.(families[state.hoveredIdx]);
    }
  };

  const onPointerLeave = () => {
    isDragging = false;
    state.hoveredIdx = -1;
    pointerNdc.set(99, 99);
    dom.style.cursor = 'grab';
    onHover?.(null);
  };

  dom.style.cursor = 'grab';
  dom.addEventListener('pointermove', onPointerMove);
  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('pointerleave', onPointerLeave);

  return {
    isDragging: () => isDragging,
    runRaycast() {
      if (!needsRaycast || isDragging) return;
      needsRaycast = false;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(mesh, false);
      const hitId = hits[0]?.instanceId ?? -1;
      if (hitId !== state.hoveredIdx) {
        state.hoveredIdx = hitId;
        dom.style.cursor = state.hoveredIdx >= 0 ? 'pointer' : 'grab';
        onHover?.(
          state.hoveredIdx >= 0
            ? { family: families[state.hoveredIdx], x: pointerScreen.x, y: pointerScreen.y }
            : null,
        );
      }
    },
    dispose() {
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
    },
  };
}
