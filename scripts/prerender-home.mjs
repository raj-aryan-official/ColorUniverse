import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(dir, '..');
const distHtmlPath = path.join(rootDir, 'dist', 'index.html');
const ssrEntryPath = path.join(rootDir, 'dist-ssr', 'entry-prerender.js');

const { renderHomeHtml } = await import(ssrEntryPath);
const appHtml = renderHomeHtml();
const html = fs.readFileSync(distHtmlPath, 'utf8');
const updated = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);

if (updated === html) {
  throw new Error('Failed to inject pre-rendered Home HTML into dist/index.html');
}

fs.writeFileSync(distHtmlPath, updated);
fs.rmSync(path.join(rootDir, 'dist-ssr'), { recursive: true, force: true });
console.log('Pre-rendered Home shell into dist/index.html');
