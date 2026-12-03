---
name: dev-handoff
description: >
  This skill should be used when a developer or designer asks to "передать в разработку", "сделать спецификацию",
  "выгрузить токены", "токены в CSS", "как сверстать этот компонент", "какие состояния у компонента",
  "dev handoff", "export tokens", "implement this One Flow component", or needs CSS variables,
  component specs or behaviour rules of One Flow DS v2 for code.
metadata:
  version: "0.4.1"
---

# Передать DS v2 в код

Загрузить навык `one-flow-ds`. Значения не придумывать.

## Шаг 0 — готовый кит
Сначала отдать то, что уже снято с Figma и сверено: `assets/tokens.css` + `assets/typography.css` + `assets/motion.css` (все токены, 4 режима темы, текстовые стили, стили анимации), `assets/components.css` (все компоненты `.of-*`), `assets/kit.js` (поведение), `assets/icons.svg`, `assets/logo/`, спецификации `references/components/*.md`, правила использования `references/rules/*.md`, исходные значения `references/tokens.json`. Как собрать экран — `references/code-screen.md`. Для этого доступ к Figma не нужен: разработчик без Figma получает всё из плагина.
Figma читать, только если нужно то, чего в плагине нет (новый компонент, свежая правка в библиотеке), и доступ есть. Нет доступа — сказать, что данные взяты из плагина, и назвать дату выгрузки (`tokens.json` → `meta.exported`).

## Что бывает нужно

### Токены в CSS
0. Есть готовые: `assets/tokens.css` (имена — ниже). Если в проекте свои имена — сделать таблицу соответствия к ним, значения не копировать руками. Шаги 1–6 — когда токены нужно снять заново.
1. Прочитать переменные: `get_variable_defs` по узлу или `use_figma` в файле библиотеки (`figma.variables.getLocalVariableCollectionsAsync`, значения по режимам).
2. Имена: путь Figma → CSS, `/` → `-`: `surface/brand/brand` → `--surface-brand-brand`, `space/16` → `--space-16`, `radius/xl` → `--radius-xl`, `brand/600` → `--brand-600`. Если в проекте уже есть свои имена — спросить и сделать таблицу соответствия.
3. Режимы: `colors` Light — `:root`, Dark — `[data-theme="dark"]` и `@media (prefers-color-scheme: dark)`, контрастные — `[data-contrast="more"]`. Шкала `brand` — одна (One Flow): цвета под клиента не меняются, блока `[data-brand]` в коде нет.
4. Ссылки между переменными сохранять ссылками (`--surface-brand-brand: var(--brand-600)`), сырые HEX — только в шкалах (`palette`, `brand`).
5. Шрифты: Onest, JetBrains Mono; стили — набор классов или переменных `font` по таблице `foundations.md`.
6. Движение: `--duration-*`, `--easing-*` и готовые стили анимации `assets/motion.css` (`--motion-enter-*`, `--motion-exit-*`, атрибут `data-motion`; состав каждого — `tokens.json` → `animations`) + обязательный блок `@media (prefers-reduced-motion: reduce)`.

### Спецификация компонента
0. Сначала `references/components/<страница>.md`, правила `references/rules/<страница>.md` и блок компонента в `assets/components.css` — там анатомия, токены по состояниям, правила доски, разметка и расхождения. Готовый образец разметки: `node scripts/screen.mjs classes <слово>`.
1. Если нужно свежее или подробнее и доступ к Figma есть — найти компонент (`search_design_system`), прочитать описание и Specs на его странице (`rules-index.md`), `get_design_context` по варианту.
2. Отдать: назначение; свойства и варианты (как props); размеры, отступы, радиусы — именами токенов; состояния (hover, focus, disabled, loading, error) и что в них меняется; поведение и движение (токены длительности и кривой); доступность (роль, клавиатура, фокус, aria-подписи, мин. зона нажатия 24 px веб / 44 px мобильный); тексты на языке продукта; правила использования с доски.
3. Формат по запросу: markdown-спецификация, интерфейс props (TypeScript), или код компонента в стеке пользователя. Стек не угадывать — спросить или посмотреть в проекте.

### Экран
Свёрстанный экран — по `references/code-screen.md`: `scripts/screen.mjs new` → разметка из кита → `scripts/screen.mjs build` (проверяет и собирает один файл). Экран из макета: `get_design_context` по фрейму → сопоставить слои с компонентами DS (по имени главного компонента) → перечислить, какие компоненты и токены используются, и где в макете есть отступления от DS (прогнать `scripts/lint.js`).

## Правила
- Не вставлять HEX там, где есть роль.
- Не выдумывать значения: если токена нет — сказать и предложить ближайший.
- Тёмная тема обязательна с первого дня — роли, а не цвета. Цвета под клиента не меняются.
