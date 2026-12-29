import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const root = process.cwd();
const order = ['config.ts', 'audio.ts', 'logic.ts', 'mud_fx.ts', 'render.ts', 'main.ts'];

let combined = '(function(){\n"use strict";\n';

for (const file of order) {
  const full = path.join(root, 'src', file);
  const tsCode = fs.readFileSync(full, 'utf8');
  let jsCode = stripTypeScriptTypes(tsCode, { mode: 'transform' });
  // Strip local ES module import/export keywords so modules share clean IIFE scope
  jsCode = jsCode
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(const|let|var|function|class)\s+/gm, '$1 ')
    .replace(/^\s*export\s+\{[^}]*\};?\s*$/gm, '');
  combined += `\n// --- ${file} ---\n` + jsCode + '\n';
}

combined += '\n})();\n';

const tpl = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const outHtml = tpl.replace('<!-- BUNDLE_SCRIPT -->', `<script>\n${combined}\n</script>`);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const outPath = path.join(root, 'dist', 'index.html');
fs.writeFileSync(outPath, outHtml, 'utf8');

const sizeKb = (Buffer.byteLength(outHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built ${outPath} (${sizeKb} KB)`);
