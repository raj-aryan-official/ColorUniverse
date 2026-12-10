import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

const PUBLIC = path.join(process.cwd(), 'public');
fs.mkdirSync(PUBLIC, { recursive: true });

// 1. Flat SVG favicon (no gradients)
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#F6F4EE"/>
  <circle cx="32" cy="32" r="14" fill="#14130F"/>
  <ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(-22 32 32)" fill="none" stroke="#14130F" stroke-width="2.5"/>
  <circle cx="53" cy="23" r="5" fill="#2F45D9"/>
</svg>
`;
fs.writeFileSync(path.join(PUBLIC, 'favicon.svg'), FAVICON_SVG, 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'color-universe.svg'), FAVICON_SVG, 'utf8');

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tag = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])), 0);
  return Buffer.concat([len, tag, data, crc]);
}

function encodePng(width, height, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', deflateSync(raw)),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function drawCircle(raw, w, h, cx, cy, r, rgb) {
  const rowSize = 1 + w * 4;
  const r2 = r * r;
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        const idx = y * rowSize + 1 + x * 4;
        raw[idx] = rgb[0];
        raw[idx + 1] = rgb[1];
        raw[idx + 2] = rgb[2];
        raw[idx + 3] = 255;
      }
    }
  }
}

// 2. 180x180 apple-touch-icon.png (flat paper, central disc + accent dot)
{
  const w = 180;
  const h = 180;
  const rowSize = 1 + w * 4;
  const raw = Buffer.alloc(rowSize * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * rowSize] = 0;
    for (let x = 0; x < w; x += 1) {
      const idx = y * rowSize + 1 + x * 4;
      raw[idx] = 246;
      raw[idx + 1] = 244;
      raw[idx + 2] = 238;
      raw[idx + 3] = 255;
    }
  }
  drawCircle(raw, w, h, 90, 90, 38, [20, 19, 15]);
  drawCircle(raw, w, h, 142, 66, 13, [47, 69, 217]);
  fs.writeFileSync(path.join(PUBLIC, 'apple-touch-icon.png'), encodePng(w, h, raw));
}

// 3. 1200x630 og-image-1200x630.png (flat OKLCH specimen dots, no gradients)
{
  const w = 1200;
  const h = 630;
  const rowSize = 1 + w * 4;
  const raw = Buffer.alloc(rowSize * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * rowSize] = 0;
    for (let x = 0; x < w; x += 1) {
      const idx = y * rowSize + 1 + x * 4;
      raw[idx] = 246;
      raw[idx + 1] = 244;
      raw[idx + 2] = 238;
      raw[idx + 3] = 255;
    }
  }
  const dots = [
    [220, 315, 58, [230, 57, 70]],
    [370, 260, 50, [249, 115, 22]],
    [520, 350, 54, [250, 204, 21]],
    [680, 250, 52, [34, 197, 94]],
    [830, 335, 62, [47, 69, 217]],
    [985, 275, 48, [168, 85, 247]],
  ];
  for (const [cx, cy, r, rgb] of dots) drawCircle(raw, w, h, cx, cy, r, rgb);
  fs.writeFileSync(path.join(PUBLIC, 'og-image-1200x630.png'), encodePng(w, h, raw));
}

console.log('Generated flat brand assets in public/.');
