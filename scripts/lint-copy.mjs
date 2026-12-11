import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BANNED_WORDS = ['unleash', 'stunning', 'seamless', 'elevate', 'magical', 'effortless'];
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const ROOT_FILES = ['index.html'];

function collectFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name !== 'data' && name !== 'utils') out.push(...collectFiles(full));
    } else if (/\.(jsx?|html|css)$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

const files = [...ROOT_FILES, ...collectFiles('src')];
const errors = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (EMOJI_RE.test(text)) {
    errors.push(`Emoji found in ${file}`);
  }
  const lower = text.toLowerCase();
  for (const word of BANNED_WORDS) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
      errors.push(`Banned word "${word}" found in ${file}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`copy-lint passed (${files.length} files checked)`);
