let indexItems = [];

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
        items: indexItems.slice(0, 24),
      });
      return;
    }

    const scored = [];
    for (let i = 0; i < indexItems.length; i += 1) {
      const item = indexItems[i];
      const title = item.titleLower;
      const hex = item.hexLower;
      const sub = item.subLower;
      let score = 0;
      if (title === q || hex === cleanQ) score = 100;
      else if (title.startsWith(q) || hex.startsWith(cleanQ)) score = 70;
      else if (title.includes(q) || hex.includes(cleanQ) || sub.includes(q)) score = 40;
      if (score > 0) scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
    self.postMessage({
      type: 'results',
      id: payload?.id,
      items: scored.slice(0, 36).map((s) => s.item),
    });
  }
};
