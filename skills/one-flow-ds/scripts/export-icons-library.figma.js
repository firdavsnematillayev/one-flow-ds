// Выгрузка всей библиотеки Icons OneFlow (файл 2hQBxCgrpDogWTTJJ4oP5C) — для владельца DS, когда в библиотеке появились новые иконки.
// Ответ use_figma ограничен ~48 КБ, поэтому рисунки идут не через ответ, а через SVG-экспорт кадров:
//   1. MODE = 'make', CH = [0, 1, 2, 3] → на временной странице «_tmp export (удалить)» кадры «chunk N» по 600 наборов
//      (экземпляры в сетке 50 × 32 px, имя экземпляра — k:<имя>/<line|solid>-<размер>). Ответ — id кадров. Повторить для следующих CH.
//   2. Каждый кадр: download_assets (defaultFormat svg) → curl в chunkN.svg → node scripts/parse-icon-chunk.cjs chunkN.svg chunkN.json.
//   3. Склеить все chunkN.json в один файл → node scripts/build-icons.mjs --library <файл.json>.
//   4. MODE = 'clean' — удалить временную страницу. Проверить: число рисунков = сумме n из ответов, выход за поле — глазами.
const MODE = 'make', CH = [0, 1, 2, 3], PER = 600, COLS = 50, CELL = 32, TMP = '_tmp export (удалить)';
const main = figma.root.children.find(p => p.name === 'Main'); await figma.setCurrentPageAsync(main);
let tmp = figma.root.children.find(p => p.name === TMP);
if (MODE === 'clean') { if (tmp) tmp.remove(); return { removed: !!tmp }; }
if (!tmp) { tmp = figma.createPage(); tmp.name = TMP; }
const sets = main.findAllWithCriteria({ types: ['COMPONENT_SET'] }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
const out = [];
for (const c of CH) {
  const part = sets.slice(c * PER, c * PER + PER); if (!part.length) continue;
  const fr = figma.createFrame(); fr.name = 'chunk ' + c; fr.fills = []; fr.clipsContent = false; tmp.appendChild(fr); fr.y = c * 2000;
  let i = 0;
  for (const s of part) for (const v of s.children) { const m = v.name.match(/style=(\w+), size=(\d+)/); const inst = v.createInstance(); fr.appendChild(inst);
    inst.name = 'k:' + s.name.replace(/^.*?\//, '') + '/' + m[1] + '-' + m[2]; inst.x = (i % COLS) * CELL; inst.y = Math.floor(i / COLS) * CELL; inst.clipsContent = true; i++; }
  fr.resize(COLS * CELL, Math.ceil(i / COLS) * CELL); out.push({ c, id: fr.id, n: i, sets: part.length });
}
return { total: sets.length, chunks: Math.ceil(sets.length / PER), out };
