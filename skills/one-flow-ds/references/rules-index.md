# Правила использования — где что лежит

Правила каждой страницы дизайн-системы лежат **в плагине**, дословно как на досках Figma: `references/rules/<страница>.md`.
Figma и доступ к библиотеке для этого не нужны. Перед работой с компонентом прочитай файл правил его страницы и спецификацию `references/components/<страница>.md`.

- Текст правил — копия досок «<страница> rules (DS2)» и досок основ (colors, fonts, layout, effects, layers, motion). Источник — `references/rules.json`; файлы `rules/*.md` генерирует `node scripts/build-rules.mjs`, руками их не правят.
- Пометка в начале файла (цитата со словом «Доска…») говорит, где доска расходится с компонентом или с более новым решением владельца DS. Тогда действует `components/*.md` и `decisions.md`.
- Решения, которых на досках нет (формы, таблица и фильтры, окна, лента, общие правила экрана), — `references/patterns.md`.
- Обновление (только владелец DS): `scripts/export-rules.figma.js` → `node scripts/build-rules.mjs --merge <файлы>` — навык `ds-sync`.

| Страница DS v2 | О чём | Правила в плагине | Доска в Figma (узел) |
|---|---|---|---|
| inputs | поля ввода, выбор, поиск, загрузка файлов | `references/rules/inputs.md` | inputs rules (DS2) `1209:106` |
| buttons | кнопки и кнопки-иконки | `references/rules/buttons.md` | buttons rules (DS2) `1209:176` |
| avatars | аватары и группы | `references/rules/avatars.md` | avatars rules (DS2) `1209:243` |
| tooltips | подсказка, поповер, подтверждение | `references/rules/tooltips.md` | tooltips rules (DS2) `1465:455` |
| link & divider | ссылка и разделитель | `references/rules/link-divider.md` | link & divider rules (DS2) `1211:106` |
| loading | спиннер, скелетон, прогресс | `references/rules/loading.md` | loading rules (DS2) `1211:137` |
| feedback | alert, toast, undo-toast, пустое состояние | `references/rules/feedback.md` | feedback rules (DS2) `1466:5618` |
| navigation | заголовок страницы, хлебные крошки, пагинация, шаги | `references/rules/navigation.md` | navigation rules (DS2) `1466:17563` |
| date picker | календарь и выбор даты, периода, времени | `references/rules/date-picker.md` | date picker rules (DS2) `1466:16711` |
| containers | шторка, аккордеон | `references/rules/containers.md` | containers rules (DS2) `1211:271` |
| context menu | меню действий | `references/rules/context-menu.md` | context menu rules (DS2) `1211:292` |
| list | строки списка, пользователь, дерево, лента событий | `references/rules/list.md` | list rules (DS2) `1211:317` |
| chips | чипы | `references/rules/chips.md` | chips rules (DS2) `1211:358` |
| badges | бейджи, счётчики, статусы | `references/rules/badges.md` | badges rules (DS2) `1466:364` |
| tabs | вкладки и сегменты | `references/rules/tabs.md` | tabs rules (DS2) `1211:416` |
| section controls | toggle, checkbox, radio, slider | `references/rules/section-controls.md` | section controls rules (DS2) `1211:444` |
| table | таблица | `references/rules/table.md` | table rules (DS2) `1466:12143`, Specs / table and filters `782:4907` |
| filters | фильтры | `references/rules/filters.md` | filters rules (DS2) `1466:3999` |
| nav-bar | шапка, меню профиля, поиск, чат поддержки, приложения | `references/rules/nav-bar.md` | nav-bar rules (DS2) `1211:550` |
| side-bar | боковое меню | `references/rules/side-bar.md` | side-bar rules (DS2) `1341:1666` |
| attendance | посещаемость | `references/rules/attendance.md` | attendance rules (DS2) `1211:607` |
| modals | окно и диалог | `references/rules/modals.md` | modals rules (DS2) `1466:5048` |
| cards | карточки | `references/rules/cards.md` | cards rules (DS2) `1466:19097` |
| post | пост, реакции, опрос, комментарии и ветки ответов | `references/rules/post.md` | post rules (DS2) `1211:722`, comment rules (DS2) `1140:4147` |
| widgets | виджеты главной | `references/rules/widgets.md` | widgets rules (DS2) `1211:690` |
| charts | графики и KPI | `references/rules/charts.md` | chart rules (DS2) `1083:1847` |
| logo | логотип, значок приложения, фавикон | `references/rules/logo.md` | logo rules (DS2) `1115:23` |
| colors | палитра, роли цвета, Spark, контраст, бренд клиента | `references/rules/colors.md` | brand (DS2) `1208:802`, colors `676:29` |
| fonts | шрифты и текстовые стили | `references/rules/fonts.md` | fonts `247:881` |
| layout | сетка, брейкпоинты, каркас страницы | `references/rules/layout.md` | layout `929:24` |
| effects | тени, фокус, стекло, затемнение | `references/rules/effects.md` | effects `898:29` |
| layers | порядок слоёв (z-index) | `references/rules/layers.md` | layers `932:34` |
| motion | движение: длительности, кривые, стили анимации, заставка | `references/rules/motion.md` | motion `917:33` |

Страница `spacing` правил не содержит: шкала отступов — токены `space/*` (`tokens.json`, `foundations.md`).

## Для тех, у кого есть доступ к Figma

Файл: `tlHFo5v7I0fXFxtlAApApw`. Ссылка на узел: `https://www.figma.com/design/tlHFo5v7I0fXFxtlAApApw/design-systems-v2?node-id=<id через дефис>`.
Если id не находится (доску пересобрали) — искать на странице фрейм с именем «<страница> rules (DS2)».
На каждой странице компонентов есть также `Specs / <страница>` (анатомия и свойства — перенесены в `components/*.md`) и `dark preview / …` (все варианты в тёмной теме — в плагине это доска `assets/components-preview.html`).

| Страница | Другое в Figma |
|---|---|
| table | `Specs / table and filters` `782:4907` — подробные правила таблицы и фильтров — дословно в `references/rules/table.md`, кратко в `components/table.md`, `components/filters.md` |
| side-bar | Specs `1341:2873`, тёмное превью `1341:1707` |
| motion | живые кадры `.logo reveal / layers` `1125:44`, `.motion styles / enter` `1206:44`, `/ exit` `1206:85` |
