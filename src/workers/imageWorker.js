function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

self.onmessage = (event) => {
  const { data, count = 6 } = event.data || {};
  if (!data || data.length < 4) {
    self.postMessage({ colors: [] });
    return;
  }

  const samples = [];
  const step = Math.max(4, Math.floor(data.length / 4 / 1800) * 4);
  for (let i = 0; i < data.length; i += step) {
    if (data[i + 3] < 128) continue;
    samples.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (samples.length === 0) {
    self.postMessage({ colors: [] });
    return;
  }

  const k = Math.max(2, Math.min(8, count));
  const centroids = Array.from({ length: k }, (_, i) => [
    ...samples[Math.floor((i * samples.length) / k)],
  ]);

  for (let iter = 0; iter < 10; iter += 1) {
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (let s = 0; s < samples.length; s += 1) {
      const p = samples[s];
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c += 1) {
        const ctr = centroids[c];
        const d = (p[0] - ctr[0]) ** 2 + (p[1] - ctr[1]) ** 2 + (p[2] - ctr[2]) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      sums[best][0] += p[0];
      sums[best][1] += p[1];
      sums[best][2] += p[2];
      sums[best][3] += 1;
    }
    for (let c = 0; c < k; c += 1) {
      if (sums[c][3] > 0) {
        centroids[c][0] = sums[c][0] / sums[c][3];
        centroids[c][1] = sums[c][1] / sums[c][3];
        centroids[c][2] = sums[c][2] / sums[c][3];
      }
    }
  }

  const seen = new Set();
  const colors = [];
  for (const ctr of centroids) {
    const hex = rgbToHex(ctr[0], ctr[1], ctr[2]);
    if (!seen.has(hex)) {
      seen.add(hex);
      colors.push(hex);
    }
  }
  self.postMessage({ colors });
};
