let indexItems = [];

function editDistanceWithin(a, b, maxDist) {
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > maxDist) return maxDist + 1;
  const prev = new Array(bl + 1);
  const curr = new Array(bl + 1);
  for (let j = 0; j <= bl; j += 1) prev[j] = j;
  for (let i = 1; i <= al; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= bl; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= bl; j += 1) prev[j] = curr[j];
  }
  return prev[bl];
}

function fuzzyScore(q, cleanQ, item) {
  const title = item.titleLower;
  const hex = item.hexLower;
  const sub = item.subLower;

  if (hex && cleanQ && hex === cleanQ) return 140;
  if (title === q) return 120;
  if (title.startsWith(q)) return 95;
  if (hex && cleanQ && hex.startsWith(cleanQ)) return 90;

  const words = title.split(/[\s-]+/);
  if (words.some((w) => w.startsWith(q))) return 82;
  if (title.includes(q)) return 65;
  if (hex && cleanQ && hex.includes(cleanQ)) return 60;
  if (sub.includes(q)) return 45;

  if (q.length >= 3) {
    const maxDist = Math.max(1, Math.floor(q.length / 4));
    for (const w of words) {
      if (w.length < 2) continue;
      const slice = w.slice(0, Math.min(w.length, q.length + maxDist));
      const d = editDistanceWithin(q, slice, maxDist);
      if (d <= maxDist) return 35 - d * 8;
    }
    if (title.length <= q.length + 4) {
      const d = editDistanceWithin(q, title, maxDist);
      if (d <= maxDist) return 30 - d * 8;
    }
  }
  return 0;
}

self.onmessage = (event) => {
  const { type, payload } = event.data || {};
  if (type === 'init') {
    indexItems = Array.isArray(payload) ? payload : [];
    self.postMessage({ type: 'ready', count: indexItems.length });
    return;
  }

  if (type === 'search') {
    const q = String(payload?.query ?? '').trim().toLowerCase();
    const cleanQ = q.startsWith('#') ? q.slice(1) : q;

    if (!q) {
      self.postMessage({
        type: 'results',
        id: payload?.id,
        items: [],
      });
      return;
    }

    const scored = [];
    for (let i = 0; i < indexItems.length; i += 1) {
      const item = indexItems[i];
      const score = fuzzyScore(q, cleanQ, item);
      if (score > 0) scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
    self.postMessage({
      type: 'results',
      id: payload?.id,
      items: scored.slice(0, 120).map((s) => s.item),
    });
  }
};
