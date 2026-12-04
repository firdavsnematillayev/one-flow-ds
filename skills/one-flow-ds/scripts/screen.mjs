#!/usr/bin/env node
// Экран One Flow в коде: проверка разметки по киту и сборка одного готового HTML-файла. Без зависимостей, Node 18+.
//
//   node scripts/screen.mjs new <шаблон> <файл.html>     начать с эталонной страницы (assets/templates): shell | list | modal-form | analytics | home
//   node scripts/screen.mjs check <файл.html>            проверить разметку: только компоненты кита, только токены
//   node scripts/screen.mjs build <файл.html> [-o out]   проверить и собрать: кит (токены, компоненты, иконки) вставляется целиком
//   node scripts/screen.mjs build <файл.html> --artifact  то же + <файл>.artifact.html — страница для публикации артифактом (без <html>/<head>/<body>)
//   node scripts/screen.mjs serve <файл.built.html> [порт] открыть собранный экран в браузере: http://localhost:8791/
//   node scripts/screen.mjs classes [слово]              какие классы .of-* есть в ките: разметка из комментария и готовый образец
//   node scripts/screen.mjs icons [слово]                какие иконки есть (вся библиотека Icons OneFlow, «кит» — иконки компонентов и частые)
//
// Исходник экрана — фрагмент: необязательные <title> и <style> (только раскладка, только var(--…)), затем разметка.
// CSS кита в исходник не копируется и не пересказывается — его подставляет build. Сборка с ошибками не выполняется.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, basename, resolve } from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const A = f => readFileSync(join(root, 'assets', f), 'utf8');
const [, , cmd, ...args] = process.argv;

// ---------- что есть в ките ----------
const tokensCss = A('tokens.css'), typoCss = A('typography.css'), motionCss = A('motion.css'), compCss = A('components.css');
const kitCss = tokensCss + '\n' + typoCss + '\n' + motionCss + '\n' + compCss;
const icons = JSON.parse(A('icons.json')); // иконки кита: компоненты DS и частые иконки продукта
// вся библиотека Icons OneFlow (9 694 имени): assets/icons-library/<первая буква>.json, список имён — index.json; части читаются по мере надобности
const LIB = join(root, 'assets', 'icons-library'), libPart = {};
const libIndex = existsSync(join(LIB, 'index.json')) ? JSON.parse(readFileSync(join(LIB, 'index.json'), 'utf8')) : {};
const iconSvg = k => { if (icons[k]) return icons[k]; const p = /[a-z]/.test(k[0]) ? k[0] : '0';
  if (!(p in libPart)) libPart[p] = existsSync(join(LIB, p + '.json')) ? JSON.parse(readFileSync(join(LIB, p + '.json'), 'utf8')) : {}; return libPart[p][k]; };
const iconVariants = n => libIndex[n] || Object.keys(icons).filter(k => k.startsWith(n + '/')).map(k => k.split('/')[1]);
const iconNames = () => [...new Set(Object.keys(libIndex).concat(Object.keys(icons).map(k => k.split('/')[0])))].sort();
const KNOWN_CLASSES = new Set([...compCss.matchAll(/\.(of-[a-zA-Z0-9_-]+)/g)].map(m => m[1]).concat([...typoCss.matchAll(/\.(text-[a-zA-Z0-9_-]+)/g)].map(m => m[1])));
for (const m of compCss.matchAll(/class="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) if (/^of-[a-zA-Z0-9_-]+$/.test(c)) KNOWN_CLASSES.add(c); // классы-метки из разметки в комментариях кита (без своего правила CSS)
const KNOWN_VARS = new Set([...kitCss.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map(m => m[1]));
const ATTR = {}; // data-* → набор известных значений
for (const m of (compCss + motionCss).matchAll(/\[?(data-[a-z-]+)(?:[~|^$*]?="([^"]*)")?\]?/g)) { (ATTR[m[1]] = ATTR[m[1]] || new Set()); if (m[2]) for (const v of m[2].split('|')) ATTR[m[1]].add(v.trim()); }
// значения атрибута у конкретного компонента: .of-button[data-size="s"] → ATTR_OF['of-button']['data-size'] = {s, …}
const ATTR_OF = {}; const noteAttr = (c, k, v) => { const o = (ATTR_OF[c] = ATTR_OF[c] || {}); const set = (o[k] = o[k] || new Set()); for (const x of v.split('|')) if (x.trim()) set.add(x.trim()); };
for (const r of compCss.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)) for (const sel of r[1].split(/,(?![^()]*\))/)) {
  let cur = null; for (const t of sel.matchAll(/\.(of-[a-zA-Z0-9_-]+)|\[(data-[a-z-]+)[~|^$*]?="([^"]*)"\]/g)) { if (t[1]) cur = t[1]; else if (cur) noteAttr(cur, t[2], t[3]); } }
for (const c of compCss.matchAll(/\/\*([\s\S]*?)\*\//g)) for (const tag of c[1].matchAll(/<[a-z0-9]+\s[^<>]*class="([^"]+)"[^<>]*>/g)) { const cls = tag[1].split(/\s+/).filter(x => x.startsWith('of-'));
  for (const a of tag[0].matchAll(/\[?(data-[a-z-]+)="([^"]+)"\]?/g)) for (const k of cls) noteAttr(k, a[1], a[2]); }
const VARIANT_ATTRS = new Set(['data-size', 'data-style', 'data-tone', 'data-shape', 'data-type', 'data-kind', 'data-layout']);
// на каком теге стоит компонент (по разметке из комментариев кита): .of-button — только <button> или <a>
const TAGS_OF = {}; for (const c of compCss.matchAll(/\/\*([\s\S]*?)\*\//g)) for (const tag of c[1].matchAll(/<([a-z0-9]+)\s[^<>]*class="([^"]+)"/g)) for (const k of tag[2].split(/\s+/)) if (k.startsWith('of-')) (TAGS_OF[k] = TAGS_OF[k] || new Set()).add(tag[1]);
const ACTION_TAGS = new Set(['button', 'a', 'input', 'textarea', 'label', 'summary']);
// доска компонентов — эталон разметки: теги и значения атрибутов, которые на ней есть, верны
if (existsSync(join(root, 'assets', 'components-preview.html'))) { const all = A('components-preview.html'); const from = all.lastIndexOf('</style>'); const to = all.indexOf('<script', from); const board = all.slice(from, to < 0 ? undefined : to);
  for (const tag of board.matchAll(/<([a-z0-9]+)\s[^<>]*class="([^"]+)"[^<>]*>/g)) { const cls = tag[2].split(/\s+/).filter(x => x.startsWith('of-')); if (!cls.length) continue;
    for (const k of cls) (TAGS_OF[k] = TAGS_OF[k] || new Set()).add(tag[1]);
    for (const at of tag[0].matchAll(/\s(data-[a-z-]+)="([^"]+)"/g)) for (const k of cls) noteAttr(k, at[1], at[2]); } }
const FREE_ATTRS = new Set(['data-span', 'data-param', 'data-picker', 'data-min', 'data-max', 'data-over', 'data-level', 'data-floating', 'data-active', 'data-tip', 'data-step', 'data-date', 'data-resizable', 'data-anchor', 'data-toast', 'data-theme', 'data-scheme', 'data-contrast', 'data-open', 'data-close', 'data-toggle', 'data-action', 'data-t', 'data-id', 'data-value', 'data-label', 'data-empty', 'data-pinned', 'data-indeterminate', 'data-enter', 'data-autofocus', 'data-opened']);

if (cmd === 'classes' || cmd === 'icons') {
  const q = (args[0] || '').toLowerCase();
  if (cmd === 'icons') { const kit = new Set(Object.keys(icons).map(k => k.split('/')[0])); const hit = iconNames().filter(n => n.includes(q));
    hit.sort((a, b) => (kit.has(b) - kit.has(a)) || (a.length - b.length) || (a < b ? -1 : 1));
    for (const n of hit.slice(0, q ? 200 : 1e6)) console.log(n + '  ' + iconVariants(n).join(' ') + (kit.has(n) ? '  · кит' : ''));
    if (q && hit.length > 200) console.log(`… и ещё ${hit.length - 200}: уточните слово`); if (!hit.length) console.log('нет таких иконок — попробуйте слово по-английски, как в tabler.io/icons'); process.exit(0); }
  // разметка компонента — комментарий перед его блоком в components.css
  const blocks = [...compCss.matchAll(/\/\*([\s\S]*?)\*\//g)].map(m => m[1].trim()).filter(c => /class="of-/.test(c));
  if (!q) { console.log([...KNOWN_CLASSES].filter(c => c.startsWith('of-') && !c.includes('__')).sort().join('  ')); process.exit(0); }
  const cls = [...KNOWN_CLASSES].filter(c => c.startsWith('of-') && c.includes(q.replace(/^\.?(of-)?/, '')));
  const exact = cls.find(c => c === q.replace(/^\./, '') || c === 'of-' + q) || cls.filter(c => !c.includes('__')).sort((a, b) => a.length - b.length)[0];
  const has = (c, k) => new RegExp('class="[^"]*\\b' + k + '(?![\\w-])').test(c);
  let hit = exact ? blocks.filter(c => has(c, exact)) : []; if (!hit.length) hit = blocks.filter(c => c.toLowerCase().includes(q));
  hit.sort((a, b) => (a.indexOf('class="' + exact) < 0 ? 1e6 : a.indexOf('class="' + exact)) - (b.indexOf('class="' + exact) < 0 ? 1e6 : b.indexOf('class="' + exact)));
  // свой блок компонента — комментарий прямо перед его первым правилом CSS; остальные блоки лишь упоминают класс
  let own = null; if (exact) { const rule = compCss.search(new RegExp('^\\.' + exact + '(?![\\w-])', 'm')); if (rule > -1) { const end = compCss.lastIndexOf('*/', rule), start = compCss.lastIndexOf('/*', end); if (start > -1 && !/\}/.test(compCss.slice(end, rule))) own = compCss.slice(start + 2, end).trim(); } }
  if (own && /class="of-/.test(own)) hit = [own, ...hit.filter(c => c !== own && c.indexOf('class="' + exact) > -1 && c.indexOf('class="' + exact) < 160).slice(0, 1)];
  if (!hit.length) { console.log('В ките нет разметки со словом «' + q + '». Классы: ' + (cls.join(' ') || 'нет')); process.exit(0); }
  console.log('Разметка и правила из кита (в квадратных скобках — необязательное, «…» — содержимое):\n\n' + hit.slice(0, 3).join('\n\n---\n\n'));
  if (hit.length > 3) console.log('\n… ещё упоминается в ' + (hit.length - 3) + ' блоках — уточни слово.');
  // готовый образец — первый такой элемент на доске компонентов (та же разметка, что сверена с Figma)
  if (exact && existsSync(join(root, 'assets', 'components-preview.html'))) { const html = A('components-preview.html'); const start = html.lastIndexOf('</style>');
    const re = new RegExp('<([a-z0-9]+)\\b[^<>]*\\bclass="(?:[^"]*\\s)?' + exact + '(?:\\s[^"]*)?"[^<>]*>', 'g'); re.lastIndex = Math.max(start, 0);
    const found = []; // образцы с доски: сначала обычный вид (без атрибутов варианта), затем один другой вариант
    for (let m; found.length < 12 && (m = re.exec(html));) { const tag = m[1]; let depth = 0, end = -1; const t = new RegExp('<(/?)' + tag + '\\b[^<>]*>', 'g'); t.lastIndex = m.index;
      for (let k; (k = t.exec(html));) { if (k[1]) { if (--depth === 0) { end = k.index + k[0].length; break; } } else if (!/\/>$/.test(k[0])) depth++; }
      if (end < 0 || end - m.index > 9000) continue;
      const sample = html.slice(m.index, end).replace(/\s*data-t="\d+"/g, '').replace(/\s*data-state="(hover|pressed|focus|dragging)"/g, '').replace(/src="data:image[^"]*"/g, 'src="placeholder:photo"').replace(/ onclick="return false"/g, '')
        .replace(/class="([^"]*)"/g, (c, v) => { const keep = v.split(/\s+/).filter(x => /^(of-|text-)/.test(x)); return keep.length ? 'class="' + keep.join(' ') + '"' : ''; }) // классы самой доски (col, wrap…) к киту не относятся
        .replace(/(<button\b(?![^>]*\bdata-close)[^>]*aria-label="Закрыть"[^>]*)>/g, '$1 data-close>').replace(/<(div|span)\s*>/g, '<$1>').replace(/ {2,}(?=[a-z-]+=|>)/g, ' ').replace(/ >/g, '>');
      const variant = (m[0].match(/data-(layout|type|kind|style|tone|cap|orientation)="[^"]+"/g) || []).join(' ');
      found.push({ sample, variant, at: m.index, state: /\sdata-state="/.test(m[0].replace(/\s*data-state="(hover|pressed|focus|dragging)"/, '')) }); }
    const plain = found.find(f => !f.variant && !f.state) || found.find(f => !f.state) || found[0], /* образец — обычный вид, не состояние (muted, disabled…) */ other = found.find(f => f !== plain && f.variant && f.variant !== plain.variant && /data-(layout|type|kind)=/.test(f.variant));
    if (plain) console.log('\n=== Готовый образец .' + exact + (plain.variant ? ' · ' + plain.variant : '') + ' (с доски компонентов; бери разметку отсюда) ===\n' + plain.sample);
    if (other) console.log('\n=== Ещё вариант · ' + other.variant + ' ===\n' + other.sample);
    if (plain) console.log('\nИмена и подписи в образце — как в макете Figma. На экране — свои данные: имя полностью (имя, фамилия, отчество), id и связи (aria-controls, data-open) — свои.'); }
  process.exit(0);
}

if (cmd === 'new') {
  const dir = join(root, 'assets', 'templates'); const list = readdirSync(dir).filter(f => f.endsWith('.html')).map(f => f.replace('.html', ''));
  const [name, out] = args;
  if (!name || !out || !list.includes(name)) { console.log('Шаблоны: ' + list.join(' | ') + '\nЗапуск: node scripts/screen.mjs new <шаблон> <файл.html>'); process.exit(name ? 1 : 0); }
  if (existsSync(out)) { console.log('Файл уже есть: ' + out); process.exit(1); }
  writeFileSync(out, readFileSync(join(dir, name + '.html'), 'utf8'));
  console.log('Создан ' + out + ' из шаблона «' + name + '». Меняй содержимое, каркас и компоненты оставь. Затем: node scripts/screen.mjs build ' + out);
  process.exit(0);
}

if (cmd === 'serve') {
  const target = args[0] && resolve(args[0]); if (!target || !existsSync(target)) { console.log('Запуск: node scripts/screen.mjs serve <файл.built.html> [порт]'); process.exit(1); }
  const port = +args[1] || 8791;
  createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(readFileSync(target)); }).listen(port, '127.0.0.1', () => console.log('Экран: http://localhost:' + port + '/  (Ctrl+C — остановить). После новой сборки просто обнови страницу.'));
} else
if (!['check', 'build'].includes(cmd) || !args[0]) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 13).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 1 : 0); }
else {

// ---------- разбор исходника ----------
const file = args[0]; let src = readFileSync(file, 'utf8');
// сокращённая запись иконки из комментариев кита: <svg class="of-icon">plus 20</svg> → <use href="#i-plus-line-20"/>
src = src.replace(/<svg([^>]*class="[^"]*of-icon[^"]*"[^>]*)>\s*([a-z0-9-]+?)(?:\s+(line|solid))?\s+(16|20|24)\s*<\/svg>/g, (_, at, n, st, sz) => `<svg${at}><use href="#i-${n}-${st || 'line'}-${sz}"/></svg>`);
const lineOf = i => src.slice(0, i).split('\n').length;
const issues = []; const add = (level, i, msg) => issues.push({ level, line: typeof i === 'number' ? lineOf(i) : 0, msg });

const title = (src.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || basename(file, '.html');
const styles = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => ({ css: m[1], at: m.index }));
const scripts = [...src.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)].map(m => m[0]);
let body = src;
const bm = src.match(/<body[^>]*>([\s\S]*)<\/body>/i); if (bm) body = bm[1];
const blank = s => s.replace(/[^\n]/g, ' ');
// для проверки: стили, скрипты и комментарии заменяются пробелами — номера строк остаются верными
const scan = src.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, blank).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, blank).replace(/<!--[\s\S]*?-->/g, blank);

// ---------- проверка своих стилей ----------
const LAYOUT = /^(width|height|min-width|max-width|min-height|max-height|flex|flex-grow|flex-shrink|flex-basis|flex-direction|flex-wrap|flex-flow|grid(-[a-z-]+)?|place-[a-z]+|align-(self|items|content)|justify-(self|items|content)|order|margin(-[a-z]+)?|position|top|left|right|bottom|inset(-[a-z-]+)?|display|overflow(-[xy])?|z-index|gap|row-gap|column-gap|visibility|box-sizing|aspect-ratio|transform|translate|white-space|text-align|vertical-align|float|clear|object-fit|object-position|scroll-[a-z-]+|pointer-events|cursor|container(-[a-z]+)?|contain)$/;
// у этих компонентов высота задана размером (data-size) — своя высота меняет их вид
const FIXED_W = /\bof-(chart-bar|chart-marker|chart-point|icon|avatar|checkbox|radio|toggle)(?![\w-])/; // ширина этих элементов — часть их вида
const FIXED_H = /\.of-(button|icon-button|input|search|chip|filter-chip|badge|tab|segmented|segmented__item|checkbox|radio|toggle|avatar|status|link|counter|pagination__item|menu__item|select-option)(?![\w-])/;
const SPACING = /^(padding(-[a-z-]+)?|margin(-[a-z-]+)?|gap|row-gap|column-gap)$/;
const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\(|\b(white|black|red|green|blue|gray|grey|silver|orange|yellow|purple|pink|navy|teal)\b/;
const VISUAL = /^(background|border|box-shadow|outline|filter|backdrop-filter|-webkit-backdrop-filter|text-shadow)/; // вид поверхности: у своих элементов его нет — поверхность берётся из кита
const outside = []; // свои элементы, помеченные «нет в DS»
function checkDecl(prop, val, at, where, onKit, own) {
  const v = val.replace(/url\([^)]*\)/g, '').replace(/!important/, '').trim();
  if (/url\(\s*['"]?https?:/i.test(val)) add('error', at, `${where}: картинка по ссылке из сети — в файл экрана она не попадёт; только заглушки кита и свои данные`);
  for (const m of v.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) { if (!KNOWN_VARS.has(m[1]) && !LOCAL_VARS.has(m[1])) add('error', at, `${where}: переменной ${m[1]} нет в токенах`);
    if (m[1].startsWith('--palette-')) add('error', at, `${where}: ${m[1]} — шаг шкалы. В экранах только роли: var(--surface-…), var(--label-…), var(--outline-…)`); }
  if (own && VISUAL.test(prop) && !/^(none|0|0px|transparent|inherit|unset|initial)$/i.test(v)) { if (own.marked) { if (!outside.includes(own.marked)) outside.push(own.marked); }
    else add('error', at, `${where}: «${prop}» рисует свою поверхность (фон, рамка, тень, скругление). Возьми компонент кита: блок страницы — .of-card, остальное — node scripts/screen.mjs classes. Если такого элемента в DS правда нет — поставь в это правило комментарий /* нет в DS: что это */ и скажи об этом пользователю`); }
  if (prop.startsWith('--')) { if (COLOR_LITERAL.test(v)) add('error', at, `${where}: цвет «${v}» задан вручную — только var(--surface-…|--label-…|--outline-…)`); return; }
  if (onKit && !LAYOUT.test(prop)) add('error', at, `${where}: «${prop}» меняет вид компонента кита. У компонентов .of-* можно задавать только раскладку (ширина, положение, внешний отступ); вид — атрибутами data-style / data-size / data-state`);
  if (onKit && prop === 'transform' && /(scale|rotate|skew|matrix|perspective)/i.test(v)) add('error', at, `${where}: «transform: ${v}» меняет вид компонента кита (масштаб, поворот). Сдвиг — translate(…); размер — data-size`);
  if (onKit && /^(min-|max-)?height$/.test(prop) && FIXED_H.test(where) && !/^(auto|inherit|unset)$/.test(v)) add('error', at, `${where}: «${prop}» — высота этого компонента задана его размером: data-size`);
  if (onKit && /^(min-|max-)?width$/.test(prop) && FIXED_W.test(where) && !(/\bof-chart-bar/.test(where) && (!where.startsWith('<style>') || /horizontal/.test(where))) /* у полосы (horizontal) ширина — это значение */ && /\d(px|rem|em)\b/.test(v)) add('error', at, `${where}: «${prop}: ${v}» — ширина этого элемента задана китом (столбец графика — 24, иконка и аватар — размером data-size)`);
  if (onKit && /^(max-)?height$/.test(prop) && /\bof-chart-plot(__area)?(?![\w-])/.test(where) && /^\d+px$/.test(v) && parseInt(v, 10) < 240) add('error', at, `${where}: «${prop}: ${v}» — высота графика не меньше 240 (доска charts)`);
  if (prop !== 'box-shadow' && COLOR_LITERAL.test(v) && !/^(transparent|currentcolor|inherit|none)$/i.test(v)) add('error', at, `${where}: цвет «${v}» задан вручную — только роли: var(--surface-…), var(--label-…), var(--outline-…)`);
  if (/^(font-size|font-family|font-weight|line-height|letter-spacing)$/.test(prop) && !/^(inherit|var\()/.test(v)) add('error', at, `${where}: «${prop}: ${v}» — текст задаётся только стилем: font: var(--text-web-…) или класс .text-web-…`);
  if (prop === 'font' && !/^(inherit|var\(--text-)/.test(v)) add('error', at, `${where}: «font: ${v}» — только var(--text-web-…|--text-mono-…)`);
  if (SPACING.test(prop) && /(^|[\s(-])\d*\.?\d+(px|rem|em)\b/.test(v.replace(/\b0(px)?\b/g, '0').replace(/(^|\s)-?1px\b/g, ' '))) add('error', at, `${where}: «${prop}: ${v}» — отступ числом. Только var(--space-2|4|6|8|10|12|16|20|24|32|40|48|64), var(--grid-gutter), var(--grid-margin)`);
  if (/^border(-[a-z-]+)?-radius$/.test(prop) && /\d(px|rem|em|%)/.test(v) && !/^(50%|0)$/.test(v)) add('error', at, `${where}: «${prop}: ${v}» — радиус числом. Только var(--radius-xs|s|m|l|xl|full)`);
  if (prop === 'box-shadow' && !/^(none|inherit|var\()/.test(v) && !/var\(/.test(v)) add('error', at, `${where}: тень задана вручную — только var(--shadow-xs…xl), var(--focus-ring)`);
  if (prop === 'z-index' && /^\d+$/.test(v) && +v > 1) add('warning', at, `${where}: z-index числом — слои: var(--layer-raised|sticky|dropdown|panel|scrim|modal|toast|tooltip)`);
  if (prop === 'animation' && !/^(none|inherit|var\(--motion-)/.test(v)) add('warning', at, `${where}: своя анимация — появление и уход берутся из стилей Motion: атрибут data-motion="pop-in|rise|slide-from-right|content-in|fade-in…" или animation: var(--motion-enter-…|--motion-exit-…)`);
  if (/^(transition|animation)(-duration)?$/.test(prop) && /\d(ms|s)\b/.test(v)) add('warning', at, `${where}: длительность числом — var(--duration-instant|quick|base|slow) и var(--easing-flow|exit|standard)`);
}
const LOCAL_VARS = new Set();
for (const s of styles) for (const m of s.css.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) LOCAL_VARS.add(m[1]);
for (const m of scan.matchAll(/style="([^"]*)"/g)) for (const d of m[1].matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) LOCAL_VARS.add(d[1]);
let ownDecls = 0; const OWN_CLASSES = new Set();
// свои классы, которые стоят на элементе кита (class="of-select-menu screen-size-list"): правило по такому классу задевает компонент — в нём допустима только раскладка
const MIXED = new Map(); for (const m of [...scan.matchAll(/\sclass="([^"]*)"/g), ...scripts.join('\n').matchAll(/\bclass=\\?["']([^"'\\]*)/g)]) { /* и разметка страницы, и разметка, которую собирает скрипт */ const c = m[1].split(/\s+/).filter(Boolean); if (c.some(x => x.startsWith('of-') && !/^of-(shell(__main|__content)?|app)$/.test(x))) { const k = c.filter(x => x.startsWith('of-')); for (const x of c) if (!x.startsWith('of-') && !x.startsWith('text-')) { if (!MIXED.has(x)) MIXED.set(x, new Set()); for (const y of k) MIXED.get(x).add(y); } } }
const STRUCT_SEL = /\.of-(shell(__main|__content)?|app)(?![\w-])/g;
for (const s of styles) {
  const css = s.css.replace(/\/\*[\s\S]*?\*\//g, blank);
  for (const m of css.matchAll(/\.([a-zA-Z_][\w-]*)/g)) if (!m[1].startsWith('of-')) OWN_CLASSES.add(m[1]);
  for (const r of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = r[1].trim(); if (/^@(keyframes|font-face)/.test(sel)) continue;
    if (/^@/.test(sel)) continue;
    // правило задевает компонент кита, если его последнее звено — класс .of-* или тег без класса внутри компонента кита (.of-table td); правило по одному тегу (td, button) задевает всё сразу
    const parts = sel.split(/,(?![^()]*\))/).map(x => x.trim());
    const onKit = parts.some(p => { const chain = p.split(/[\s>+~]+/).filter(Boolean); const lastC = chain[chain.length - 1] || ''; const before = chain.slice(0, -1).join(' ').replace(STRUCT_SEL, '');
      if (/\.of-[a-z]/.test(lastC.replace(STRUCT_SEL, ''))) return true; const bare = lastC.replace(/:[a-z-]+(\([^)]*\))?/g, '');
      if ([...bare.matchAll(/\.([a-zA-Z_][\w-]*)/g)].some(c => MIXED.has(c[1]))) return true; // свой класс, который стоит на элементе кита
      if (bare === '*' || bare === '') return /\S/.test(before); // «.блок > *» задевает всё, что внутри, — и компоненты кита
      if (/[.#]/.test(bare)) return false; return /\.of-[a-z]/.test(before) || !/[.#]/.test(before); });
    const raw = s.css.slice(r.index, r.index + r[0].length); const mk = raw.match(/\/\*\s*нет в DS:\s*([^*]+?)\s*\*\//i);
    if (mk && !outside.includes(mk[1])) outside.push(mk[1]); // всё, что помечено «нет в DS», попадает в отчёт — с поверхностью или без
    const own = onKit ? null : { marked: mk ? mk[1] : '' };
    const sits = [...new Set([...sel.matchAll(/\.([a-zA-Z_][\w-]*)/g)].flatMap(c => [...(MIXED.get(c[1]) || [])]))]; const onWhat = sits.length ? ' (стоит на .' + sits.join(', .') + ')' : ''; // свой класс на элементе кита: проверки размеров видят, на каком
    // имена компонентов кита в селекторе нужны проверке высоты (FIXED_H) — в подпись идёт селектор целиком
    for (const d of r[2].split(';')) { const k = d.indexOf(':'); if (k < 0) continue; const prop = d.slice(0, k).trim().toLowerCase(), val = d.slice(k + 1).trim(); if (!prop) continue; ownDecls++;
      checkDecl(prop, val, s.at + s.css.indexOf(d.trim()), `<style> ${sel.slice(0, 80)}${onWhat}`, onKit, own); }
  }
}
if (ownDecls > 80) add('warning', 0, `своих объявлений CSS — ${ownDecls}. Похоже, компонент перерисован вручную: найди готовый (node scripts/screen.mjs classes <слово>) и убери свои стили`);

// ---------- проверка разметки ----------
// где кит сам оформляет тег без класса (например, кнопки внутри .of-role-switch__track) — там тег без класса разрешён
const BARE = {};
for (const r of compCss.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)) for (const sel of r[1].split(',')) {
  const tags = [...sel.matchAll(/(?:^|[\s>+~(])(button|input|textarea|table|svg|img|a)(?![\w-])/g)].map(m => m[1]); if (!tags.length) continue;
  const cls = [...sel.matchAll(/\.(of-[a-zA-Z0-9_-]+)/g)].map(m => m[1]); for (const t of tags) for (const c of cls) (BARE[t] = BARE[t] || new Set()).add(c); }
const VOID = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'use', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'source', 'wbr', 'col', 'stop']);
const SKIP = new Set(['html', 'head', 'body', 'meta', 'link', 'title', 'use', 'path', 'g', 'circle', 'rect', 'line', 'polyline', 'polygon', 'defs', 'symbol', 'ellipse', 'br', 'wbr', 'source', 'template', 'slot', 'stop', 'lineargradient', 'clippath', 'mask', 'text', 'tspan']);
const STRUCT = new Set(['of-shell', 'of-shell__main', 'of-shell__content', 'of-app']);
const usedIcons = new Set(); let kitEls = 0, ownEls = 0; const stack = []; let last = 0;
const checkText = (raw, at) => { const t = raw.trim(); if (!t) return;
  if (/\p{Extended_Pictographic}/u.test(t.replace(/[©®™↑↓←→↔·–—…✓✕]/g, ''))) add('error', at, `эмодзи в интерфейсе: «${t.slice(0, 40)}» — только иконки кита`);
  if (/[а-яёa-z]!/i.test(t)) add('warning', at, `восклицательный знак: «${t.slice(0, 40)}»`);
  if (/\b(1Flow|OneFlow|ONE FLOW|Oneflow)\b/.test(t)) add('error', at, `бренд пишется «One Flow»: «${t.slice(0, 40)}»`);
  const short = t.match(/[А-ЯЁ][а-яё]{2,}\s[А-ЯЁ]\.\s?[А-ЯЁ]\.|[А-ЯЁ]\.\s?[А-ЯЁ]\.\s?[А-ЯЁ][а-яё]{2,}|^[А-ЯЁ][а-яё]{2,}\s[А-ЯЁ]\.$|^[А-ЯЁ]\.\s?[А-ЯЁ][а-яё]{2,}$/); if (short) add('error', at, `имя сокращено: «${short[0]}» — в продукте имя пишется полностью: имя, фамилия, отчество (длинное обрезается многоточием, полное — в подсказке title)`);
  if (/^(ОК|OK|Ок|Ok|Да|Нет|Yes|No)$/.test(t) && stack.some(s => s.tag === 'button' || s.kitCls.includes('of-button'))) add('error', at, `кнопка «${t}»: кнопка называет действие — «Удалить», «Отправить заявку», «Отмена»`); };
// проверки одного элемента кита: тег и варианты — общие для разметки страницы и для разметки, собранной в скрипте
function kitChecks(tag, kit, attrs, at, pre) {
  for (const c of kit) { const tg = TAGS_OF[c]; if (tg && [...tg].every(x => ACTION_TAGS.has(x)) && !tg.has(tag) && !(ACTION_TAGS.has(tag) && (tag === 'a' || tag === 'button') && (tg.has('a') || tg.has('button')))) add('error', at, `${pre}.${c} стоит на <${tag}> — в ките это <${[...tg].join('> или <')}>: иначе не работают клавиатура и состояния`); }
  for (const [k, v] of Object.entries(attrs)) { if (!k.startsWith('data-') || FREE_ATTRS.has(k) || k === 'data-motion' || /[${}+'`]/.test(v)) continue;
    const mine = new Set(kit.flatMap(c => [...((ATTR_OF[c] || {})[k] || [])]));
    if (!ATTR[k]) add('warning', at, `${pre}атрибута ${k} нет в ките (у .${kit[0]}) — он ничего не изменит`);
    else if (v && v !== 'default' && VARIANT_ATTRS.has(k) && ATTR[k].size && !ATTR[k].has(v) && !/^\d+$/.test(v)) add('error', at, `${pre}${k}="${v}" у .${kit[0]}: такого варианта в ките нет` + (mine.size ? ` — есть: ${[...mine].join(' | ')}` : ''));
    else if (v && !/^(default|neutral)$/.test(v) && VARIANT_ATTRS.has(k) && mine.size && !mine.has(v)) add('warning', at, `${pre}${k}="${v}" у .${kit[0]}: у этого компонента такого варианта нет (есть: ${[...mine].join(' | ')}) — останется вид по умолчанию`);
    else if (v && ATTR[k].size && !ATTR[k].has(v) && !/^\d+$/.test(v) && v !== 'default') add('warning', at, `${pre}${k}="${v}" у .${kit[0]}: такого значения в ките нет — есть: ${[...ATTR[k]].slice(0, 14).join(' | ')}`); }
}
const allJs = scripts.join('\n'); const IDS = new Map(); const REFS = []; // id на странице и ссылки на них
for (const m of scan.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+(?:"[^"]*"|'[^']*'|[^<>"'])*)?)>/g)) {
  checkText(scan.slice(last, m.index), last); last = m.index + m[0].length;
  const tag = m[2].toLowerCase(), at = m.index;
  if (m[1]) { for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === tag) { stack.length = i; break; } continue; }
  const attrs = {};
  for (const a of m[3].matchAll(/([a-zA-Z_:@][a-zA-Z0-9_:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
  const cls = (attrs.class || '').split(/\s+/).filter(Boolean); const kit = cls.filter(c => c.startsWith('of-'));
  const inSvg = stack.some(s => s.tag === 'svg'); const up = new Set(stack.flatMap(s => s.kitCls));
  const styledByKit = BARE[tag] && [...BARE[tag]].some(c => up.has(c));
  if (!VOID.has(tag) && !/\/\s*$/.test(m[3])) stack.push({ tag, kit: kit.some(c => !STRUCT.has(c)) || stack.some(s => s.kit), kitCls: kit });
  if ('data-brand' in attrs) add('error', at, 'data-brand: цвета под клиента не меняются — клиента показывают логотип и название');
  if (tag === 'use') { const h = attrs.href || attrs['xlink:href'] || ''; const im = h.match(/^#i-(.+)-(line|solid)-(16|20|24)$/);
    if (im) { const key = im[1] + '/' + im[2] + '-' + im[3]; if (iconSvg(key)) usedIcons.add(key); else { const have = iconVariants(im[1]);
      add('error', at, `иконки ${h} нет в ките` + (have.length ? ` — у «${im[1]}» есть: ${have.join(', ')}` : ` — похожие: ${iconNames().filter(n => n.includes(im[1].split('-')[0])).slice(0, 8).join(', ') || 'нет'} (node scripts/screen.mjs icons <слово>). В ките вся библиотека Icons OneFlow; подходящей нет — взять ближайшую по смыслу, самим не рисовать`)); } }
    else add('error', at, `<use href="${h}">: иконка пишется #i-<имя>-<line|solid>-<16|20|24>`); }
  if (inSvg && /^(path|circle|rect|line|polyline|polygon|ellipse|g)$/.test(tag) && stack.some(s => s.tag === 'svg' && s.kitCls.includes('of-icon'))) add('error', at, 'иконка нарисована вручную внутри .of-icon — только <use href="#i-имя-line-20"/> (node scripts/screen.mjs icons <слово>)');
  if (SKIP.has(tag) || inSvg) continue;
  { const par = stack[stack.length - 1 - (!VOID.has(tag) && !/\/\s*$/.test(m[3]) ? 1 : 0)]; /* части компонента без своего класса (tr, td, dt, dd, span внутри кита) — не «свои» */ if (kit.length || (!attrs.class && !attrs.style && par && par.kit)) kitEls++; else ownEls++; }
  if (attrs.id) { if (IDS.has(attrs.id)) add('error', at, `id="${attrs.id}" повторяется (первый — строка ${lineOf(IDS.get(attrs.id))}): кнопки и подписи найдут не тот элемент`); else IDS.set(attrs.id, at); }
  for (const k of ['data-open', 'data-toast', 'aria-controls', 'aria-labelledby', 'aria-describedby']) if (attrs[k]) for (const id of attrs[k].split(/\s+/).filter(Boolean)) REFS.push({ k, id, at });
  if (kit.length) kitChecks(tag, kit, attrs, at, '');
  if (kit.includes('of-status') && attrs['data-tone'] === 'brand' && !up.has('of-home-banner__info')) add('error', at, 'статус с тоном brand: фирменный цвет — не статус. Отпуск, командировка, в работе, на согласовании — info; ждёт вашего решения — warning (code-screen.md, «Тон статуса»)');
  if (tag === 'tr' && ('data-open' in attrs || attrs.tabindex === '0')) add('warning', at, 'строка открывается через tr: экранный диктор не слышит кнопку. Главную ячейку оберни в <button class="of-table__open" type="button" data-open="id">…</button> — клик по строке останется (node scripts/screen.mjs classes of-table__open)');
  if (kit.includes('of-icon-button') && !(attrs['aria-label'] || '').trim()) add('error', at, 'кнопка-иконка без aria-label — у неё нет ни названия, ни подсказки. Напиши aria-label="Что делает кнопка": кит покажет его подсказкой');
  // одно главное действие на блок: шапка страницы, футер окна, диалога, шторки
  if (kit.includes('of-button') && (!attrs['data-style'] || attrs['data-style'] === 'primary')) { const box = stack.slice(0, -1).reverse().find(s => s.kitCls.some(c => /^of-(page-header|modal__footer|dialog__actions|drawer__footer|table-toolbar)$/.test(c)));
    if (box && (box.primary = (box.primary || 0) + 1) === 2) add('error', at, `вторая главная кнопка в .${box.kitCls.find(c => /^of-/.test(c))} — главное действие в блоке одно; остальным data-style="neutral" (или neutral-strong, ghost)`); }
  if (kit.includes('of-chart-bar') && attrs['data-tone'] === 'highlight') { const plot = stack.slice(0, -1).reverse().find(s => s.kitCls.some(c => /^of-chart-(plot|card)$/.test(c)));
    if (plot && (plot.hl = (plot.hl || 0) + 1) === 2) add('error', at, 'data-tone="highlight" у нескольких столбцов — это не цвет серии, а одна метка на график (цель, выброс). Серии — data-tone="1|2|3|4|other"'); }
  if (kit.includes('of-modal-backdrop') && stack.slice(0, -1).some(s => s.kitCls.some(c => /^of-(modal-backdrop|modal|dialog|drawer)$/.test(c)))) add('error', at, 'окно внутри окна — каждое .of-modal-backdrop лежит отдельно, в конце экрана; диалог поверх окна кит поднимет сам');
  if (tag === 'input' && kit.some(c => /^of-(checkbox|radio|toggle)$/.test(c)) && !/^(checkbox|radio)$/.test(attrs.type || '')) add('error', at, `<input class="${kit[0]}"> без type — пиши type="checkbox" (у .of-radio — type="radio"), иначе это текстовое поле`);
  if (kit.includes('of-input') && attrs.role === 'combobox' && (!('tabindex' in attrs) || !attrs['aria-controls'])) add('error', at, 'поле выбора (.of-input role="combobox") без tabindex="0" или aria-controls="id списка" — оно не откроет список и не получит фокус с клавиатуры');
  if ('data-picker' in attrs && (attrs['data-picker'] !== 'date' || !kit.includes('of-input') || tag !== 'label')) add('error', at, 'data-picker: календарь открывается только у поля даты — <label class="of-input" data-picker="date">');
  if (tag === 'button' && attrs['aria-label'] === 'Закрыть' && !('data-close' in attrs) && !attrs.id && !attrs['data-action'] && !attrs.onclick && stack.some(s => s.kitCls.some(c => /^of-(modal|drawer|dialog|toast|undo-toast)$/.test(c)))) add('error', at, 'кнопка «Закрыть» без data-close — она ничего не закроет (окно, шторку, диалог и тост закрывает атрибут data-close)');
  if (tag === 'tr' && 'data-open' in attrs && attrs.tabindex !== '0') add('error', at, 'строка открывает окно (data-open), но с клавиатуры до неё не дойти — добавь tabindex="0"');
  if (!kit.length && !ACTION_TAGS.has(tag) && tag !== 'tr' && ((attrs.onclick && !/^\s*return false;?\s*$/.test(attrs.onclick)) || attrs.role === 'button')) add('error', at, `<${tag}> с нажатием без компонента кита — нажимается только кнопка или ссылка кита: .of-button, .of-icon-button, .of-link, .of-menu__item`);
  for (const c of cls) if (!c.startsWith('of-') && !c.startsWith('text-') && !OWN_CLASSES.has(c)) add('warning', at, `класс .${c} нигде не описан — он ничего не делает. Метка для своего скрипта — id или data-action`);
  for (const c of kit) if (!KNOWN_CLASSES.has(c)) { const base = c.split('__')[0]; const word = c.replace(/^of-/, '').split(/[-_]/)[0]; const near = [...KNOWN_CLASSES].filter(k => k.startsWith(base) || (word.length > 2 && k.includes(word))).slice(0, 10);
    add('error', at, `класса .${c} нет в ките` + (near.length ? ` — есть: ${near.map(x => '.' + x).join(' ')}` : '') + '. Разметка компонента: node scripts/screen.mjs classes <слово>'); }
  for (const c of cls) if (c.startsWith('text-') && !KNOWN_CLASSES.has(c)) add('error', at, `текстового стиля .${c} нет — есть .text-web-*, .text-mono-* (assets/typography.css)`);
  if ('data-motion' in attrs && !ATTR['data-motion'].has(attrs['data-motion'])) add('error', at, `data-motion="${attrs['data-motion']}": такого стиля анимации нет — есть: ${[...ATTR['data-motion']].join(' | ')}`);
  if (!kit.length && !styledByKit) {
    if (tag === 'button') add('error', at, '<button> без компонента кита — .of-button, .of-icon-button, .of-link, .of-menu__item… (кнопку не рисовать самим)');
    if (tag === 'input' && !['hidden', 'file'].includes(attrs.type)) add('error', at, '<input> без компонента кита — поле: .of-input + .of-input__value; флажок: .of-checkbox; переключатель: .of-toggle; поиск: .of-search');
    if (tag === 'textarea') add('error', at, '<textarea> без компонента кита — .of-textarea');
    if (tag === 'table') add('error', at, '<table> без .of-table (таблица страницы — в .of-table-card; вид «Таблица» у графика — в .of-chart-card__view)');
    if (tag === 'svg') add('error', at, '<svg> нарисован вручную — иконки только из кита: <svg class="of-icon"><use href="#i-имя-line-20"/></svg>');
    if (tag === 'a' && !cls.length && attrs.href) add('warning', at, 'ссылка без компонента — .of-link');
  }
  if (tag === 'select') add('error', at, '<select>: выбор — это .of-input role="combobox" с chevron-down 24 и .of-select-menu (см. code-screen.md)');
  if (tag === 'img' && !('alt' in attrs)) add('warning', at, '<img> без alt');
  if (tag === 'img' && /^(https?:)?\/\//i.test(attrs.src || '')) add('error', at, `<img src="${attrs.src.slice(0, 40)}…">: картинка по ссылке из сети в файл экрана не попадёт — src="placeholder:photo" / "placeholder:face", логотип — src="logo/logo-app-icon.svg"`);
  if (attrs.style) for (const d of attrs.style.split(';')) { const k = d.indexOf(':'); if (k < 0) continue; checkDecl(d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim(), at, `style="" у <${tag}${kit.length ? ' class="' + kit[0] + '"' : ''}>`, kit.length > 0, kit.length > 0 ? null : { marked: '' }); }
}
checkText(scan.slice(last), last);
// ссылки на id: кнопка должна вести к слою, который есть на странице (или создаётся своим скриптом)
for (const r of REFS) if (!IDS.has(r.id) && !allJs.includes(r.id)) add('error', r.at, `${r.k}="${r.id}": элемента с id="${r.id}" на странице нет — ${r.k === 'data-open' ? 'окно не откроется' : r.k === 'data-toast' ? 'тост не покажется' : r.k === 'aria-controls' ? 'слой не откроется' : 'подпись не прочитается'}`);
if (/\sdata-picker=/.test(scan) || /data-picker/.test(allJs)) for (const k of ['chevron-left/line-20', 'chevron-right/line-20', 'chevron-down/line-16']) if (iconSvg(k)) usedIcons.add(k); // стрелки календаря, который рисует kit.js
// свой скрипт: разметка и стили, собранные в нём, проверяются так же, как в самой странице
for (const m of src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) { const js = m[1], base = m.index + m[0].indexOf(js); const at = i => base + i;
  for (const c of js.matchAll(/(?<![\w-])of-[a-z0-9]+(?:(?:--|__|-)[a-z0-9]+)*/g)) if (!KNOWN_CLASSES.has(c[0]) && !/^of-(theme|sidebar|date-picker|tip)$/.test(c[0]) && !/(Item|Storage\[?)\(?\s*['"`]$/.test(js.slice(Math.max(0, c.index - 24), c.index)) && js[c.index + c[0].length] !== ':') add('error', at(c.index), `<script>: класса .${c[0]} нет в ките. Разметка компонента: node scripts/screen.mjs classes <слово>`);
  for (const c of js.matchAll(/#i-(?:['"`]\s*\+|\$\{)|['"`]#i['"`]\s*\+/g)) add('error', at(c.index), '<script>: id иконки собран из частей — такой иконки не будет в файле. Пиши id целиком: \'#i-arrow-up-line-16\' (выбор — через объект { up: \'#i-arrow-up-line-16\', down: \'#i-arrow-down-line-16\' })');
  for (const c of js.matchAll(/\.style\.cssText\b|\.setAttribute\(\s*['"`]style['"`]|\.style\.setProperty\(\s*['"`](?!--)(?:color|background|font|border|box-shadow|outline|opacity|padding|margin)/g)) add('error', at(c.index), `<script>: «${c[0].slice(0, 40)}» — вид из скрипта не задаётся. Меняй класс, атрибут data-* или hidden; свою раскладку — в <style> токенами`);
  for (const c of js.matchAll(/<([a-z0-9]+)\s([^<>]*?\bclass=\\?["']([^"'\\]*\bof-[^"'\\]*)\\?["'][^<>]*)>/g)) { const kit = c[3].split(/\s+/).filter(x => /^of-[a-z0-9_-]+$/.test(x)); if (!kit.length) continue; const attrs = {};
    for (const a of c[2].matchAll(/(data-[a-z-]+)=\\?["']([^"'\\]*)\\?["']/g)) attrs[a[1]] = a[2]; kitChecks(c[1].toLowerCase(), kit, attrs, at(c.index), '<script>: '); } // разметка, которую собирает скрипт, проверяется так же
  for (const c of js.matchAll(/#i-([a-z0-9-]+?)-(line|solid)-(16|20|24)(?![\w-])/g)) { const key = c[1] + '/' + c[2] + '-' + c[3]; if (iconSvg(key)) usedIcons.add(key); else add('error', at(c.index), `<script>: иконки ${c[0]} нет в ките (node scripts/screen.mjs icons <слово>)`); }
  for (const c of js.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])|\b(?:rgba?|hsla?|oklch)\(/g)) add('error', at(c.index), `<script>: цвет «${c[0]}» задан вручную — цвет меняется классом или атрибутом компонента (data-tone, data-style), не из скрипта`);
  for (const c of js.matchAll(/\.style\.(color|background|backgroundColor|backgroundImage|fontSize|fontFamily|fontWeight|lineHeight|border[A-Za-z]*|boxShadow|outline|opacity|padding[A-Za-z]*|margin[A-Za-z]*)\s*=/g)) add('error', at(c.index), `<script>: .style.${c[1]} — вид из скрипта не задаётся. Меняй класс, атрибут data-* или hidden; свою раскладку — в <style> токенами`);
  for (const c of js.matchAll(/style=\\?["']([^"'\\]*)/g)) for (const d of c[1].split(';')) { const k = d.indexOf(':'); if (k < 0 || /\$\{/.test(d) && /^\s*(width|height|left|top|flex|--[a-z-]+)\s*:/.test(d)) continue; checkDecl(d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim(), at(c.index), '<script> style=""', false, { marked: '' }); }
  for (const c of js.matchAll(/<(button|input|textarea|select|table)\b(?![^>]*\bclass=)[^>]*>/g)) add('error', at(c.index), `<script>: <${c[1]}> без компонента кита`);
  for (const c of js.matchAll(/\p{Extended_Pictographic}/gu)) if (!/[©®™↑↓←→↔✓✕]/.test(c[0])) add('error', at(c.index), `<script>: эмодзи «${c[0]}» — только иконки кита`);
}
if (!/class="[^"]*of-shell\b/.test(scan) && !/class="[^"]*of-(modal|dialog|drawer)\b/.test(scan)) add('warning', 0, 'нет каркаса .of-shell (шапка + меню + контент 1104) — начни с шаблона: node scripts/screen.mjs new shell <файл>');
if (kitEls + ownEls > 20 && ownEls > kitEls) add('warning', 0, `элементов кита ${kitEls}, своих ${ownEls} — слишком много своей вёрстки, проверь, нет ли готовых компонентов (node scripts/screen.mjs classes)`);

// ---------- отчёт ----------
const errs = issues.filter(i => i.level === 'error'), warns = issues.filter(i => i.level === 'warning');
const fmt = i => `  ${i.level === 'error' ? 'ОШИБКА' : 'замечание'}${i.line ? ' · строка ' + i.line : ''} · ${i.msg}`;
const uniq = l => { const seen = new Map(); for (const i of l) { const k = i.msg; if (seen.has(k)) seen.get(k).n++; else seen.set(k, { ...i, n: 1 }); } return [...seen.values()]; };
for (const i of uniq(errs).slice(0, 400)) console.log(fmt(i) + (i.n > 1 ? ` (× ${i.n})` : ''));
for (const i of uniq(warns).slice(0, 30)) console.log(fmt(i) + (i.n > 1 ? ` (× ${i.n})` : ''));
console.log(`${basename(file)}: элементов кита ${kitEls}, своих ${ownEls}, своих объявлений CSS ${ownDecls}, иконок ${usedIcons.size} · ошибок ${errs.length}, замечаний ${warns.length}`);
if (outside.length) console.log(`Вне DS (${outside.length}) — перечисли пользователю, это не компоненты дизайн-системы: ${outside.join('; ')}`);
if (cmd === 'check') process.exit(errs.length ? 1 : 0);
if (errs.length) { console.log('Не собрано: сначала исправь ошибки. Обойти проверку нельзя — она и есть правило «только компоненты и токены».'); process.exit(1); }

// ---------- сборка ----------
const oi = args.indexOf('-o'); const out = oi > -1 ? args[oi + 1] : file.replace(/\.html$/, '') + '.built.html';
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">';
const sprite = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">' + [...usedIcons].sort().map(k => { const svg = iconSvg(k); const vb = svg.match(/viewBox="([^"]+)"/)[1];
  return `<symbol id="i-${k.replace('/', '-')}" viewBox="${vb}" fill="none">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</symbol>`; }).join('') + '</svg>';
let markup = body.replace(/<title>[\s\S]*?<\/title>/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->\s*/g, '').trim(); // пояснения из шаблона в готовый файл не идут
const kitOut = kitCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n+/g, '\n').trim(); // в готовый файл кит идёт без комментариев с разметкой — они нужны только при сборке
const PH = { photo: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#c9d4e6"/><circle cx="300" cy="80" r="36" fill="#e6ecf5"/><path d="M0 240 L120 150 L220 220 L300 170 L400 240 L400 300 L0 300Z" fill="#9aabc6"/></svg>',
  face: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 54"><circle cx="27" cy="27" r="24" fill="#f5c84a"/><circle cx="19" cy="22" r="3" fill="#5b3b10"/><circle cx="35" cy="22" r="3" fill="#5b3b10"/><path d="M17 32 Q27 41 37 32" stroke="#5b3b10" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' };
// картинки-заглушки и логотип кита подставляются сами: src="placeholder:photo|face", src="logo/logo-app-icon.svg"
markup = markup.replace(/src="placeholder:(photo|face)"/g, (_, k) => `src="data:image/svg+xml,${encodeURIComponent(PH[k])}"`)
  .replace(/src="(?:assets\/)?logo\/(logo-[a-z-]+\.svg)"/g, (m, f) => existsSync(join(root, 'assets', 'logo', f)) ? `src="data:image/svg+xml;base64,${readFileSync(join(root, 'assets', 'logo', f)).toString('base64')}"` : m);
const html = `<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.trim()}</title>
${FONTS}
<style>/* One Flow DS v2 — кит плагина one-flow-ds, вставлен scripts/screen.mjs. Руками не править. */
${kitOut}</style>
${styles.length ? '<style>/* раскладка экрана */\n' + styles.map(s => s.css.trim()).join('\n') + '\n</style>' : ''}
</head>
<body class="of-app">
${sprite}
${markup}
<script>${A('kit.js')}</script>
${scripts.join('\n')}
</body>
</html>
`;
writeFileSync(out, html);
console.log(`Собрано: ${out} (${Math.round(html.length / 1024)} КБ). Открой (node scripts/screen.mjs serve ${out}) и проверь в светлой и тёмной теме на 1440 и 1280.`);
if (args.includes('--artifact')) { // страница артифакта: без <!doctype>, <html>, <head>, <body> — их добавляет публикация; класс .of-app стоит на обёртке
  const art = out.replace(/\.built\.html$/, '').replace(/\.html$/, '') + '.artifact.html';
  writeFileSync(art, `<title>${title.trim()}</title>
${FONTS}
<style>/* One Flow DS v2 — кит плагина one-flow-ds, вставлен scripts/screen.mjs. Руками не править. */
html, body { margin: 0; background: var(--surface-page); }
${kitOut}</style>
${styles.length ? '<style>/* раскладка экрана */\n' + styles.map(s => s.css.trim()).join('\n') + '\n</style>' : ''}
<div class="of-app">
${sprite}
${markup}
</div>
<script>${A('kit.js')}</script>
${scripts.join('\n')}
`);
  console.log(`Для артифакта: ${art} — публикуй этот файл как есть.`); }
}
