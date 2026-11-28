import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist');

function walkJsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkJsFiles(full, out);
    } else if (entry.name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

const mode = process.argv[2] || 'build';

// 1. Check JS syntax across all /public/src/*.js modules and /public/sw.js
const jsFiles = walkJsFiles(path.join(publicDir, 'src'));
const swFile = path.join(publicDir, 'sw.js');
if (fs.existsSync(swFile)) jsFiles.push(swFile);
for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

// 2. Verify zero external CDN links in /public/index.html and /public/src/styles.css
const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(publicDir, 'src', 'styles.css'), 'utf8');
if (/https?:\/\//i.test(html) || /https?:\/\//i.test(css)) {
  console.error('External URL detected in public/index.html or public/src/styles.css');
  process.exit(1);
}

// 3. Verify vendored assets exist
const requiredAssets = [
  'vendor/jspdf.umd.min.js',
  'vendor/fonts/noto-sans-devanagari-devanagari-400-normal.woff2',
  'vendor/fonts/noto-sans-devanagari-devanagari-700-normal.woff2',
];
for (const rel of requiredAssets) {
  if (!fs.existsSync(path.join(publicDir, rel))) {
    console.error(`Missing vendored asset: public/${rel}`);
    process.exit(1);
  }
}

if (mode === 'lint') {
  console.log(`Lint passed: ${jsFiles.length} JS modules checked, zero external CDNs.`);
  process.exit(0);
}

// 4. Copy /public into /dist for static deployment
fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(publicDir, distDir, { recursive: true });
console.log(`Build passed: copied /public (${jsFiles.length} JS modules + vendored assets) to /dist.`);
