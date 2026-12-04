#!/usr/bin/env node
// assets/icons.json → assets/icons.svg: спрайт <symbol id="i-<имя>-<line|solid>-<24|20|16>">.
// В странице: вставить содержимое icons.svg в начало <body> (скрыто), иконка — <svg class="of-icon"><use href="#i-plus-line-20"/></svg>.
// Новые иконки: scripts/export-icons.figma.js (файл Icons OneFlow) → дописать в icons.json → --hash сверить → пересобрать.
// Вся библиотека: --library <выгрузка.json> (все наборы Icons OneFlow, {"имя/line-24": "<svg…>"}) → assets/icons-library/<буква>.json + index.json.
//   В спрайт и на доску идёт только icons.json (иконки кита); screen.mjs берёт остальные из icons-library по мере надобности.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const icons = JSON.parse(readFileSync(join(root, 'assets/icons.json'), 'utf8'));
const li = process.argv.indexOf('--library');
if (li > -1) {
  const lib = JSON.parse(readFileSync(process.argv[li + 1], 'utf8')); const dir = join(root, 'assets/icons-library'); mkdirSync(dir, { recursive: true });
  const shard = k => /[a-z]/.test(k[0]) ? k[0] : '0'; const parts = {}, index = {};
  for (const k of Object.keys(lib).sort()) { const svg = icons[k] || lib[k]; (parts[shard(k)] = parts[shard(k)] || {})[k] = svg; const [n, v] = k.split('/'); (index[n] = index[n] || []).push(v); }
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) unlinkSync(join(dir, f));
  for (const [p, o] of Object.entries(parts)) writeFileSync(join(dir, p + '.json'), JSON.stringify(o, null, 0).replace(/","/g, '",\n"'));
  writeFileSync(join(dir, 'index.json'), JSON.stringify(index).replace(/\],"/g, '],\n"'));
  console.log('icons-library', Object.keys(lib).length, 'рисунков,', Object.keys(index).length, 'имён,', Object.keys(parts).length, 'частей'); process.exit(0);
}
if (process.argv.includes('--hash')) {
  const s = JSON.stringify(icons); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  console.log(h.toString(16), s.length); process.exit(0);
}
const symbols = Object.entries(icons).map(([k, svg]) => {
  const vb = svg.match(/viewBox="([^"]+)"/)[1];
  const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<symbol id="i-${k.replace('/', '-')}" viewBox="${vb}" fill="none">${inner}</symbol>`;
});
writeFileSync(join(root, 'assets/icons.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">\n${symbols.join('\n')}\n</svg>\n`);
console.log('icons.svg', symbols.length);
