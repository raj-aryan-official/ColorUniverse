export function buildLemniscateLUT(samples = 512, a = 11.8, d = 1.65) {
  const pts = [];
  const cumLen = [0];
  let total = 0;

  const evalPoint = (t) => {
    const s = Math.sin(t);
    const c = Math.cos(t);
    const denom = 1 + s * s;
    const x = (a * c) / denom;
    // Keep vertical spread compact so the strip flows cleanly inside the horizontal band between "Color" and "Universe"
    const y = (a * 0.25 * s * c) / denom;
    const z = d * Math.sin(2 * t);
    return [x, y, z];
  };

  for (let i = 0; i <= samples; i += 1) {
    const t = (i / samples) * Math.PI * 2;
    const p = evalPoint(t);
    pts.push({ t, p });
    if (i > 0) {
      const prev = pts[i - 1].p;
      const dx = p[0] - prev[0];
      const dy = p[1] - prev[1];
      const dz = p[2] - prev[2];
      total += Math.sqrt(dx * dx + dy * dy + dz * dz);
      cumLen.push(total);
    }
  }

  const sampleAtArc = (uRaw) => {
    const u = ((uRaw % 1) + 1) % 1;
    const target = u * total;
    let lo = 0;
    let hi = samples;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const i1 = Math.min(samples, Math.max(1, lo));
    const i0 = i1 - 1;
    const seg = Math.max(1e-6, cumLen[i1] - cumLen[i0]);
    const alpha = (target - cumLen[i0]) / seg;
    const a0 = pts[i0];
    const a1 = pts[i1];

    const pos = [
      a0.p[0] + (a1.p[0] - a0.p[0]) * alpha,
      a0.p[1] + (a1.p[1] - a0.p[1]) * alpha,
      a0.p[2] + (a1.p[2] - a0.p[2]) * alpha,
    ];
    const t = a0.t + (a1.t - a0.t) * alpha;
    const nextP = evalPoint(t + 0.02);
    const tx = nextP[0] - pos[0];
    const ty = nextP[1] - pos[1];
    const tz = nextP[2] - pos[2];
    const tLen = Math.hypot(tx, ty, tz) || 1;

    return {
      pos,
      tangent: [tx / tLen, ty / tLen, tz / tLen],
      roll: 0.35 * Math.sin(t * 2),
      t,
    };
  };

  const sampleTail = (idx) => {
    const step = idx + 1;
    return {
      pos: [a * 0.62 + step * 1.15, -a * 0.14 - step * 0.32, -0.8 - step * 0.35],
      tangent: [0.85, -0.28, -0.25],
      roll: 0.45 + step * 0.28,
      scale: 0.86 - step * 0.04,
      opacity: Math.max(0.7, 0.94 - step * 0.05),
    };
  };

  return { total, sampleAtArc, sampleTail };
}
