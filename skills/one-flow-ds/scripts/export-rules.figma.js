// Выгрузка текста досок правил DS v2 из Figma → references/rules.json (только чтение, файл не меняется).
// Запуск: use_figma в файле tlHFo5v7I0fXFxtlAApApw, вставить весь текст.
//   MODE = 'hash' — только контрольные суммы всех досок (быстрая сверка с rules.json: node scripts/build-rules.mjs --hashes);
//   MODE = 'data' — текст досок части PART (ответ одной части — до ~45 КБ). Забрать: node scripts/grab-figma-result.cjs <журнал> RULES-PART-<n> <файл>,
//   затем node scripts/build-rules.mjs --merge <файл> [<файл>…] — обновит rules.json и references/rules/*.md.
// Строка доски: [глубина, текстовый стиль, текст] — видимые текстовые слои в порядке документа.
// Фильтр оставляет текст правил и убирает содержимое образцов (примеры комментариев, плашки цветов, экземпляры компонентов).
const MODE = 'hash', PART = 1;
const BOARDS = [ // [id доски, страница, часть]
  ['1209:106', 'inputs', 1], ['1209:176', 'buttons', 1], ['1209:243', 'avatars', 1], ['1465:455', 'tooltips', 1], ['1211:106', 'link & divider', 1],
  ['1211:137', 'loading', 1], ['1466:5618', 'feedback', 1], ['1466:17563', 'navigation', 1], ['1466:16711', 'date picker', 1], ['1211:271', 'containers', 1],
  ['1211:292', 'context menu', 1], ['1211:317', 'list', 1], ['1211:358', 'chips', 1], ['1466:364', 'badges', 1], ['1211:416', 'tabs', 1], ['1211:444', 'section controls', 1],
  ['1466:12143', 'table', 2], ['782:4907', 'table', 2], ['1466:3999', 'filters', 2], ['1211:550', 'nav-bar', 2], ['1341:1666', 'side-bar', 2], ['1211:607', 'attendance', 2],
  ['1466:5048', 'modals', 2], ['1466:19097', 'cards', 2], ['1211:722', 'post', 2], ['1140:4147', 'post', 2], ['1211:690', 'widgets', 2],
  ['1083:1847', 'charts', 3], ['1115:23', 'logo', 3], ['1208:802', 'colors', 3],
  ['247:881', 'fonts', 4], ['929:24', 'layout', 4], ['898:29', 'effects', 4], ['932:34', 'layers', 4],
  ['917:33', 'motion', 5], ['676:29', 'colors', 5]
];
const FILTER = {
  '1140:4147': l => l[0] <= 5, // comment rules: глубже — примеры комментариев
  '1208:802': l => l[0] <= 4 && l[1] !== 'mono/subheadline', // brand: без шагов шкалы и экземпляров
  '676:29': l => (['web/title-1', 'web/title-3', 'web/headline', 'web/body', 'web/subheadline'].includes(l[1]) && l[0] <= 3) || (l[1] === 'mono/caption-1' && l[0] <= 5) // colors: без плашек и экземпляров (значения — в tokens.json)
};
const H = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const sc = {}; const sn = async id => { if (!id || typeof id !== 'string') return ''; if (!(id in sc)) { const s = await figma.getStyleByIdAsync(id); sc[id] = s ? s.name : ''; } return sc[id]; };
const want = BOARDS.filter(b => MODE === 'hash' || b[2] === PART);
const boards = [], missing = [];
for (const p of figma.root.children) {
  const here = want.filter(b => b[1] === p.name); if (!here.length) continue;
  await p.loadAsync();
  for (const [id] of here) {
    const b = p.children.find(c => c.id === id) || await figma.getNodeByIdAsync(id); if (!b) { missing.push(id); continue; }
    const lines = [];
    const walk = async (n, d) => { if (n.visible === false) return; if (n.type === 'TEXT') { lines.push([d, await sn(n.textStyleId), n.characters]); return; } if ('children' in n) for (const k of n.children) await walk(k, d + 1); };
    await walk(b, 0);
    const kept = FILTER[id] ? lines.filter(FILTER[id]) : lines;
    boards.push({ id, page: p.name, name: b.name, hash: H(JSON.stringify(kept)), lines: kept });
  }
}
for (const [id] of want) if (!boards.find(b => b.id === id) && !missing.includes(id)) missing.push(id);
if (MODE === 'hash') return { marker: 'RULES-HASH', missing, hashes: Object.fromEntries(boards.map(b => [b.id, b.hash + ' ' + b.lines.length])) };
const data = JSON.stringify(boards);
return { marker: 'RULES-PART-' + PART, hash: H(data), len: data.length, missing, boards };
