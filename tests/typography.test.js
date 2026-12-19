import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_FONTS = new Set([
  'Bagel Fat One',
  'Nunito Variable',
  'var(--round-type)',
  'var(--reading-type)',
  'system-ui',
  'Fraunces Variable',
  'Fraunces Fallback',
  'Instrument Sans Variable',
  'Instrument Sans Fallback',
  'JetBrains Mono Variable',
  'Noto Sans Devanagari',
  'Noto Serif Devanagari',
]);

function walkSrc(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSrc(full, out);
    else if (/\.(jsx?|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('Typography System Lint', () => {
  const files = walkSrc('src');

  it('restricts font families to the design system', () => {
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const matches = [...content.matchAll(/font-family:\s*([^;]+);/g)];
      for (const m of matches) {
        const primary = m[1].split(',')[0].replace(/['"]/g, '').trim();
        expect(ALLOWED_FONTS.has(primary), `Unexpected font "${primary}" in ${file}`).toBe(true);
      }
    }
  });

  it('enforces >= 12px minimum text size (no text-[8px..11px])', () => {
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Sub-12px class in ${file}`).not.toMatch(/text-\[(8|9|10|11)px\]/);
    }
  });
});
