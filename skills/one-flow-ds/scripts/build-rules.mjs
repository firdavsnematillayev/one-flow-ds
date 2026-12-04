#!/usr/bin/env node
// references/rules.json (дословный текст досок правил из Figma) → references/rules/<страница>.md. Без зависимостей, Node 18+.
//   node scripts/build-rules.mjs                       собрать .md из rules.json
//   node scripts/build-rules.mjs --merge a.json b.json  обновить rules.json выгрузками scripts/export-rules.figma.js и собрать .md
//   node scripts/build-rules.mjs --hashes              суммы досок — сверка с ответом export-rules.figma.js в режиме MODE = 'hash'
// Текст досок не редактируется: правим доску в Figma → выгружаем заново. Пометки о расхождениях — в NOTES ниже.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'references/rules.json');
const H = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const args = process.argv.slice(2);
let R = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { meta: {}, boards: [] };

if (args[0] === '--merge') {
  for (const f of args.slice(1).filter(a => !a.startsWith('--'))) for (const b of JSON.parse(readFileSync(f, 'utf8'))) {
    const board = { id: b.id, page: b.page, name: b.name, hash: H(JSON.stringify(b.lines)), lines: b.lines };
    const i = R.boards.findIndex(x => x.id === b.id); if (i < 0) R.boards.push(board); else R.boards[i] = board;
  }
  R.meta = { source: 'Figma tlHFo5v7I0fXFxtlAApApw «design systems v2»', exported: new Date().toISOString().slice(0, 10),
    note: 'Дословный текст досок правил. Строка: [глубина, текстовый стиль, текст]. Выгрузка: scripts/export-rules.figma.js; руками не править.' };
  writeFileSync(file, JSON.stringify(R, null, 1) + '\n');
}
if (args[0] === '--hashes') { for (const b of R.boards) console.log(b.id, H(JSON.stringify(b.lines)), b.lines.length, b.name); process.exit(0); }

// ---------- пометки: где доска расходится с действующим решением ----------
const NOTES = {
  '1208:802': '**Доска устарела.** Действует решение владельца DS от 2026-11-24: в экранах продукта цвета под клиента не меняются, режим коллекции `brand` не переключается. Клиента показывают логотип и название. Текст ниже — как на доске в Figma, для справки; правило о логотипе клиента действует.',
  '676:29': 'Слова «при white-label меняется она одна» устарели: цвета под клиента не меняются (решение владельца DS от 2026-11-24). Значения шкал и ролей — в `tokens.json` и `assets/tokens.css`.',
  '1209:106': 'Размеры «m 36 / l 44» на доске не совпадают с компонентом: у поля в библиотеке один размер — 52. В макетах и коде — как в компоненте (см. `components/inputs.md`, «Расхождения в Figma»).',
  '782:4907': 'Знак «⋮» в тексте — кнопка «Ещё действия»; её значок — горизонтальное троеточие (`dots`), как на доске table rules и в компоненте. Подсказка поиска: в компоненте «/ + SHIFT» (`decisions.md`, вопрос 21).',
  '1466:5048': 'Кнопки футера: доска говорит «пилюли», в компоненте modal и dialog — обычные (`radius/m`). В макетах и коде — как в компоненте (`decisions.md`, вопрос 18).',
  '1466:12143': 'Числа: доска требует JetBrains Mono, в компоненте ячейка-число набрана `web/body`; панель массовых действий в компоненте висит внизу по центру. В макетах и коде — как в компоненте (`decisions.md`, вопросы 19 и 20).'
};
const FILE = { // страница Figma → файл
  'link & divider': 'link-divider', 'date picker': 'date-picker', 'context menu': 'context-menu', 'section controls': 'section-controls'
};
const fileOf = page => FILE[page] || page.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

// ---------- доска → markdown ----------
const LABEL = /^(web\/(body-medium|body-semibold|subheadline-semibold|subheadline-medium|caption-1-semibold)|mono\/subheadline-medium)$/;
const HEAD = { 'web/title-1': '# ', 'web/title-2': '## ', 'web/title-3': '## ', 'web/headline': '### ' };
const esc = t => t.replace(/^•\s+/, '').replace(/\r?\n/g, ' ⏎ ').replace(/\|/g, '\\|').trim();
const cell = (l, bold) => { const t = esc(l[2]); return l[1].startsWith('mono/') ? '`' + t + '`' : bold ? '**' + t + '**' : t; };
const key = l => l[0] + '|' + l[1];
function period(lines, i, by) { // повторяющийся ряд (строка таблицы) начиная с i: длина p и число повторов k
  for (let p = 2; p <= 8; p++) {
    if (i + 2 * p > lines.length) break;
    const pat = lines.slice(i, i + p); if (pat.some(l => HEAD[l[1]] || /^(— |•\s)/.test(l[2]))) continue;
    if (new Set(pat.map(by)).size < 2) continue;
    let k = 1; while (i + (k + 1) * p <= lines.length && lines.slice(i + k * p, i + (k + 1) * p).every((l, j) => by(l) === by(pat[j]) && !/^(— |•\s)/.test(l[2]))) k++;
    if (k >= (by === key ? 2 : 3)) return { p, k };
  }
  return null;
}
function row(cells) {
  const first = LABEL.test(cells[0][1]), last = !first && LABEL.test(cells[cells.length - 1][1]) && cells.length === 2;
  if (last) return '- ' + cell(cells[0]) + ' → ' + cell(cells[1], true);
  return '- ' + cell(cells[0], first) + ' — ' + cells.slice(1).map(c => cell(c)).join(' · ');
}
const ROWS_BY_DEPTH = new Set(['247:881']); // fonts: ряд «имя — размер — образец», образец набран своим стилем
function render(lines, id) {
  const out = []; let i = 0, cols = 0; // cols — число колонок последней шапки таблицы
  while (i < lines.length) {
    const l = lines[i];
    if (HEAD[l[1]] && l[0] <= 3) { out.push('', HEAD[l[1]] + esc(l[2]), ''); i++; cols = 0; continue; }
    if (/^(— |•\s)/.test(l[2])) { out.push('- ' + esc(l[2].replace(/^— /, ''))); i++; continue; }
    const per = period(lines, i, key) || (ROWS_BY_DEPTH.has(id) ? period(lines, i, x => String(x[0])) : null);
    if (per) { for (let r = 0; r < per.k; r++) out.push(row(lines.slice(i + r * per.p, i + (r + 1) * per.p))); out.push(''); i += per.p * per.k; continue; }
    let j = i; while (j < lines.length && key(lines[j]) === key(l) && lines[j][2].length <= 28 && !/^(— |•\s)/.test(lines[j][2])) j++;
    if (j - i >= 2) { // ряд коротких ячеек: шапка таблицы, строки таблицы из одинаковых ячеек, шкала
      if (cols > 1 && !LABEL.test(l[1]) && (j - i) > cols && (j - i) % cols === 0) { for (let r = i; r < j; r += cols) out.push('- ' + lines.slice(r, r + cols).map(c => cell(c)).join(' · ')); out.push(''); }
      else out.push(lines.slice(i, j).map(c => cell(c, LABEL.test(c[1]))).join(' · '), '');
      cols = LABEL.test(l[1]) ? j - i : 0; i = j; continue; }
    out.push(cell(l, LABEL.test(l[1])), ''); i++;
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const dir = join(root, 'references/rules'); mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.endsWith('.md')) unlinkSync(join(dir, f));
const pages = {}; for (const b of R.boards) (pages[b.page] = pages[b.page] || []).push(b);
const index = [];
for (const [page, boards] of Object.entries(pages)) {
  let md = `<!-- СГЕНЕРИРОВАНО из references/rules.json (scripts/build-rules.mjs). Руками не править: текст — дословно с досок Figma, выгрузка ${R.meta.exported}. -->\n`;
  for (const b of boards) {
    md += `\n> Доска «${b.name}», страница \`${b.page}\`, узел \`${b.id}\`. Если правило расходится с компонентом — действует \`components/*.md\` (раздел «Расхождения в Figma») и \`decisions.md\`.\n`;
    if (NOTES[b.id]) md += `>\n> ${NOTES[b.id]}\n`;
    md += '\n' + render(b.lines, b.id) + '\n';
  }
  writeFileSync(join(dir, fileOf(page) + '.md'), md);
  index.push([page, fileOf(page) + '.md', boards.map(b => b.name + ' `' + b.id + '`').join(', '), boards.reduce((n, b) => n + b.lines.length, 0)]);
}
console.log('rules', index.length, 'files,', R.boards.length, 'boards,', R.boards.reduce((n, b) => n + b.lines.length, 0), 'lines');
if (args.includes('--index')) for (const r of index) console.log('| ' + r[0] + ' | `rules/' + r[1] + '` | ' + r[2] + ' |');
