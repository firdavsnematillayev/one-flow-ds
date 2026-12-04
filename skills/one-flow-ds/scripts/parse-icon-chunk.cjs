// Часть выгрузки всей библиотеки Icons OneFlow (см. export-icons-library.figma.js): SVG одной части → JSON {"имя/line-24": "<svg…>"}.
// Запуск: node scripts/parse-icon-chunk.cjs <часть.svg> <часть.json>. Координаты сдвигаются из сетки 50 × 32 px в поле иконки, цвет → currentColor.
// Печатает: сколько иконок, какие выходят за поле больше чем на 0,5 px, пустые и незнакомые теги — их проверить глазами.
const fs = require('fs');
const [,, inFile, outFile] = process.argv; const COLS = 50, CELL = 32;
const svg = fs.readFileSync(inFile, 'utf8');
const attrs = {}; for (const a of svg.matchAll(/ ([a-z-]+)="/g)) attrs[a[1]] = 1;
const body = svg.slice(svg.indexOf('<g id="chunk'));
const re = /<g id="k:([^"]*)"[^>]*>|<g[^>]*>|<\/g>|<path [^>]*\/>|<(?!\/?g[ >]|path )[a-zA-Z][^>]*>/g; let depth = 0, cur = null, m; const groups = []; const other = new Set();
const r = /<g id="chunk[^"]*"[^>]*>/.exec(body); re.lastIndex = r[0].length;
while ((m = re.exec(body))) { const t = m[0];
  if (m[1] && depth === 0) { cur = { k: m[1], p: [] }; depth = 1; }
  else if (t.startsWith('<g')) depth++;
  else if (t === '</g>') { if (depth === 0) break; depth--; if (depth === 0) { groups.push(cur); cur = null; } }
  else if (t.startsWith('<path')) { if (cur) cur.p.push(t); }
  else other.add(t.slice(0, 20)); }
const r2 = x => { const v = Math.round(x * 100) / 100; return String(Object.is(v, -0) ? 0 : v); };
const shift = (d, dx, dy) => { const toks = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g); let out = '', cmd = '', idx = 0;
  for (const t of toks) { if (/[A-Za-z]/.test(t)) { if (t !== t.toUpperCase()) throw new Error('relative cmd ' + t); cmd = t; idx = 0; out += t; continue; }
    const v = parseFloat(t); const nv = cmd === 'H' ? v - dx : cmd === 'V' ? v - dy : idx % 2 === 0 ? v - dx : v - dy; idx++;
    const s = r2(nv); out += (/[A-Z]$/.test(out) || s.startsWith('-') ? '' : ' ') + s; } return out; };
const out = {}, oob = [], empty = [];
groups.forEach((g, i) => { const dx = (i % COLS) * CELL, dy = Math.floor(i / COLS) * CELL; const size = +g.k.split('-').pop();
  const paths = g.p.map(p => p.replace(/ id="[^"]*"/, '').replace(/ (fill|stroke)="(?!none)[^"]*"/g, ' $1="currentColor"').replace(/ d="([^"]*)"/, (q, d) => ' d="' + shift(d, dx, dy).replace(/([ ,A-Za-z-])0\./g, '$1.').replace(/ -/g, '-') + '"'));
  if (!paths.length) empty.push(g.k);
  const s = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">${paths.join('')}</svg>`;
  for (const d of s.matchAll(/ d="([^"]*)"/g)) for (const n of d[1].match(/-?\d*\.?\d+/g) || []) { const v = +n; if (v < -0.5 || v > size + 0.5) { oob.push(g.k + ' ' + v); break; } }
  out[g.k] = s; });
fs.writeFileSync(outFile, JSON.stringify(out));
console.log(inFile, 'icons', groups.length, 'oob', oob.length, oob.slice(0, 5), 'empty', empty.length, empty.slice(0, 5), 'other', [...other].slice(0, 5), 'attrs', Object.keys(attrs).join(','), 'bytes', JSON.stringify(out).length);
