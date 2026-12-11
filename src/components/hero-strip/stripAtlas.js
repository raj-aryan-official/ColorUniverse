import familiesCatalog from '../../data/familiesCatalog';
import UI_PACKS from '../../data/packsCatalog';
import { anchoredScale, deriveRoles, hexToOklch, readableOn } from '../../lib/color';

const CELL_W = 256;
const CELL_H = 340;
const COLS = 8;
const ATLAS_SIZE = 2048;

export function buildStripItems(count = 28) {
  const chromatic = familiesCatalog.families
    .filter((f) => f.group !== 'Neutrals')
    .map((f) => ({ ...f, hue: hexToOklch(f.hex).h || 0 }))
    .sort((a, b) => a.hue - b.hue);

  const half = Math.ceil(count / 2);
  const colorStep = Math.max(1, Math.floor(chromatic.length / half));
  const packStep = Math.max(1, Math.floor(UI_PACKS.length / half));

  const items = [];
  for (let i = 0; i < count; i += 1) {
    if (i % 2 === 0) {
      const fam = chromatic[(Math.floor(i / 2) * colorStep) % chromatic.length];
      items.push({
        kind: 'color',
        slug: fam.slug,
        name: fam.name,
        hex: fam.hex,
        to: `/colors/${fam.slug}`,
      });
    } else {
      const pack = UI_PACKS[(Math.floor(i / 2) * packStep) % UI_PACKS.length];
      items.push({
        kind: 'pack',
        slug: pack.slug,
        name: pack.displayName || pack.name || pack.slug,
        hex: pack.primary,
        pack,
        to: `/packs/${encodeURIComponent(pack.slug)}`,
      });
    }
  }
  return items;
}

function drawNotches(ctx, x, y, bgHex) {
  ctx.fillStyle = bgHex;
  const notchW = 14;
  const notchH = 8;
  for (let i = 0; i < 6; i += 1) {
    const nx = x + 18 + i * 39;
    ctx.fillRect(nx, y + 8, notchW, notchH);
    ctx.fillRect(nx, y + CELL_H - 16, notchW, notchH);
  }
}

function drawColorFrame(ctx, x, y, item, bgHex, isDark) {
  ctx.fillStyle = item.hex;
  ctx.fillRect(x, y, CELL_W, CELL_H);

  if (isDark) {
    ctx.strokeStyle = 'rgba(237, 234, 226, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 3, y + 3, CELL_W - 6, CELL_H - 6);
  }

  drawNotches(ctx, x, y, bgHex);

  const fg = readableOn(item.hex);
  ctx.fillStyle = fg;
  ctx.font = '500 28px Georgia, serif';
  ctx.textBaseline = 'bottom';
  ctx.fillText(item.name.slice(0, 14), x + 18, y + CELL_H - 76);

  ctx.font = '600 20px monospace';
  ctx.fillText(item.hex, x + 18, y + CELL_H - 46);

  const scale = anchoredScale(item.hex);
  const steps = [scale[1], scale[3], scale[5], scale[7], scale[9]];
  const stepW = (CELL_W - 36) / 5;
  steps.forEach((s, idx) => {
    ctx.fillStyle = s.hex;
    ctx.fillRect(x + 18 + idx * stepW, y + CELL_H - 34, stepW - 2, 12);
  });
}

function drawPackFrame(ctx, x, y, item, bgHex, isDark) {
  const r = item.pack.bg && item.pack.surface ? item.pack : deriveRoles(item.hex);
  const baseBg = r.bg || (isDark ? '#1A1A22' : '#FFFFFF');
  ctx.fillStyle = baseBg;
  ctx.fillRect(x, y, CELL_W, CELL_H);

  if (isDark) {
    ctx.strokeStyle = 'rgba(237, 234, 226, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 3, y + 3, CELL_W - 6, CELL_H - 6);
  }

  drawNotches(ctx, x, y, bgHex);

  ctx.fillStyle = r.surface || '#F6F4EE';
  ctx.fillRect(x + 18, y + 34, CELL_W - 36, 168);

  ctx.fillStyle = r.primary;
  ctx.fillRect(x + 30, y + 48, 72, 14);
  ctx.fillStyle = r.accent;
  ctx.fillRect(x + 170, y + 48, 52, 14);

  const bars = [44, 78, 58, 92, 68];
  bars.forEach((h, i) => {
    ctx.fillStyle = i === 3 ? r.accent : r.primary;
    ctx.fillRect(x + 30 + i * 38, y + 176 - h, 24, h);
  });

  const labelInk = readableOn(baseBg);
  ctx.fillStyle = labelInk;
  ctx.font = '500 24px Georgia, serif';
  ctx.textBaseline = 'bottom';
  ctx.fillText(item.name.slice(0, 15), x + 18, y + CELL_H - 64);

  ctx.font = '600 18px monospace';
  ctx.fillText(r.primary, x + 18, y + CELL_H - 34);
}

export function buildStripAtlas(THREE, items, theme = 'light', maxAniso = 4) {
  const isDark = theme === 'dark';
  const bgHex = isDark ? '#0B0B0F' : '#F6F4EE';
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  const uvOffsets = [];
  items.forEach((item, idx) => {
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    const x = col * CELL_W;
    const y = row * CELL_H;
    if (item.kind === 'color') drawColorFrame(ctx, x, y, item, bgHex, isDark);
    else drawPackFrame(ctx, x, y, item, bgHex, isDark);

    const u0 = x / ATLAS_SIZE;
    const v0 = 1 - (y + CELL_H) / ATLAS_SIZE;
    const uScale = CELL_W / ATLAS_SIZE;
    const vScale = CELL_H / ATLAS_SIZE;
    uvOffsets.push(u0, v0, uScale, vScale);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(4, maxAniso);
  texture.needsUpdate = true;

  return { texture, uvOffsets };
}
