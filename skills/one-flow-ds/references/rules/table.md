<!-- СГЕНЕРИРОВАНО из references/rules.json (scripts/build-rules.mjs). Руками не править: текст — дословно с досок Figma, выгрузка 2026-12-04. -->

> Доска «table rules (DS2)», страница `table`, узел `1466:12143`. Если правило расходится с компонентом — действует `components/*.md` (раздел «Расхождения в Figma») и `decisions.md`.
>
> Числа: доска требует JetBrains Mono, в компоненте ячейка-число набрана `web/body`; панель массовых действий в компоненте висит внизу по центру. В макетах и коде — как в компоненте (`decisions.md`, вопросы 19 и 20).

# Таблица — как использовать

Таблица лежит в белой карточке на сером фоне страницы. Над ней — панель фильтров, под ней — футер с пагинацией. Подробные правила — во фрейме «Specs / table and filters».

### Строки

- **m 56** — основная высота; кнопки s 32
- **s 44** — плотные таблицы; кнопки xs 24

### Нумерация и выбор

- Первая колонка — номер строки. При наведении номер становится флажком (если роль может выбирать).
- Номер — позиция в текущем виде, не ID. В группированной таблице нумерация идёт через все группы.
- Выбраны строки — вместо панели фильтров появляется table-bulk-bar с действиями над ними.

### Действия в строке

- Одна кнопка «Ещё» — горизонтальное троеточие — в последней колонке. Редактирование внутри её меню.
- Строка целиком нажимается, если у объекта есть карточка (страница или шторка): главная ячейка — кнопка с именем на всю строку; Tab встаёт на строку, Enter открывает. «Ещё» и флажок строку не открывают.
- Строка открывает карточку — пункта «Открыть» в «Ещё» нет; «Удалить» — последним.

### Колонки

- Текст — влево, числа и суммы — вправо, JetBrains Mono.
- Сортировка — по нажатию на заголовок; стрелка показывает направление.
- Широкая таблица: № , главная колонка и «Ещё» закреплены, остальное прокручивается внутри карточки.
- Шапка таблицы закреплена при прокрутке.

### Группировка

- Страницы считают группы: 10 групп на страницу.
- В группе первые 10 строк и «Показать ещё N».
- У заголовка группы — флажок для всей группы.

### Футер

- Записей больше 10 — футер всегда: слева «1–10 из 48», затем «Строк на странице: 10 / 20 / 50 / 100», справа — пагинация; на единственной странице стрелки недоступны.
- Записей 10 и меньше — футера нет; число записей — в пояснении над таблицей («7 сотрудников»).

### Состояния

- loading — скелетон строк той же высоты.
- empty — empty-state внутри карточки вместо строк: шапка, поиск и фильтры остаются, заголовков колонок и футера нет; отступ space/48 сверху и снизу (в виджете space/32).
- Пока пусто — «Заявок пока нет / Создайте первую — она появится здесь» и кнопка создания, если есть право.
- Ничего не найдено — «Ничего не найдено / Измените условия или сбросьте фильтры» и «Сбросить фильтры» (очищает и поиск); кнопки создания нет.
- error — что не загрузилось и кнопка «Повторить».

> Доска «Specs / table and filters», страница `table`, узел `782:4907`. Если правило расходится с компонентом — действует `components/*.md` (раздел «Расхождения в Figma») и `decisions.md`.
>
> Знак «⋮» в тексте — кнопка «Ещё действия»; её значок — горизонтальное троеточие (`dots`), как на доске table rules и в компоненте. Подсказка поиска: в компоненте «/ + SHIFT» (`decisions.md`, вопрос 21).

## Table and filters — specs

What each part is for, which properties it has and the rules agreed for the product. The old «Specs» frame on the left describes the previous «table box» and is kept only for reference.

### table-cell

One cell. A row is assembled from cells.

**AL**

**Anna Lee**

Product designer

Text

Status

**Waiting**

Text

**Properties**

type — text · two-line · number · user · status · badge · checkbox · actions

size — m (56 px row) · s (44 px row)

Text, Description — the content of text cells

**Rules**

- Numbers are right-aligned; everything else is left-aligned.
- Long text is cut with an ellipsis, it never wraps to a second line.
- Row actions live behind one «⋮» button; there is no separate edit icon.
- One cell in a row is set to «Fill» so the row stretches with the table.

### table-index-cell · table-header-index

First column: the row number that turns into a checkbox.

**№**

`1`

**Properties**

table-index-cell: state — number · hover · selected; size — m · s; Number

table-header-index: state — default («№») · hover · some-selected · all-selected

**Rules**

- By default the cell shows the row number.
- On row hover (or keyboard focus) the number becomes a checkbox; a selected row keeps the checked box.
- Only for roles that may select rows — otherwise the number never changes.
- Numbers are positions in the current view, not IDs. Without grouping they continue across pages (11–20 on page 2); with grouping they run through all groups.

### table-header-cell

Column title with sorting.

**Column** · **Column** · **Column** · **Column**

**Properties**

sort — none · asc · desc

align — left · right (numbers)

state — default · hover (short resize handle on the right edge) · resizing (brand edge) · dragging (lifted, grip)

Label

**Rules**

- The header is a gray rounded bar (radius 12), 40 px high.
- Click cycles: ascending → descending → off. Only one column is sorted at a time.

### Column width and order

Every user can make a table wider where they need it and put columns in their own order. Taken from the reference video: only resizing and moving.

**Department** · **Department** · **Department**

`264 px`

**Parts**

table-header-cell — state hover · resizing · dragging (see above)

table-resize-guide — brand line through the table at the new edge + width in px above the header; Width

Examples: «table page example / resizing a column», «table page example / moving a column»

**Rules — width**

- Drag the right edge of a header. On hover the edge shows a short handle and the cursor becomes a two-way arrow; while dragging a brand line runs through the whole table and the width is shown in px.
- Only this column changes; the main column (Employee) gives or takes the rest. When columns no longer fit, the table scrolls sideways inside the card — № and ⋮ stay in place.
- Limits: at least 80 px (numbers, statuses, dates) and 160 px for the main column; at most 480 px. Text that does not fit is cut with «…» and shown in full in a tooltip.
- Double-click on the edge fits the column to its widest value.
- № and ⋮ columns have a fixed width.
**Rules — order**

- Grab a header and drag it left or right. The drag starts after 4 px of movement, so a plain click still sorts.
- The whole column lifts (header + cells, surface/elevated, shadow/lg, grip in the header). Neighbours slide aside at once (duration/base, easing/standard) and an empty slot shows where it will land.
- Release — the column settles into the slot (duration/quick, easing/flow). Esc or releasing outside the table — it goes back. With reduced motion the columns swap without sliding.
- № and ⋮ never move and nothing can be placed before № or after ⋮.
**Rules — both**

- Width and order are saved for this user and this table and survive reloads and other devices.
- Keyboard: focus a header — Shift + ← / → changes the width by 16 px, Alt + ← / → moves the column one place.
- Sorting, filters and grouping keep working as before; moving a column does not change the sort.

### table-group-row · table-more-row

Grouped table: header of a group and the «show more» row.

**Group**

12

**Properties**

table-group-row: state — expanded · collapsed; selection — none · hover · partial · all; Label, Count, Show status

table-more-row: Left («8 left»), nested link text

**Rules**

- Pages count groups, not rows: 10 groups per page by default. A group is never cut by a page.
- Inside a group the first 10 rows are shown, then «Show N more».
- The first cell follows the number → checkbox rule and selects the whole group.
- Empty groups are not shown.

### table-toolbar · table-footer

Above the table: filters, grouping, main action. Under it: range, page size, pages.

1–10 of 48 · Rows per page

**10**

**1** · **2** · **3** · **…** · **12**

**Properties**

table-toolbar: nested filter-bar, «Group: …» button, optional primary action

table-footer: Range; «Rows per page» 10 · 20 · 50 · 100 (becomes «Groups per page» when grouped)

**Rules**

- Footer order: range first («1–10 of 48»), then rows per page, pagination on the right.
- If the page header already has the main action, hide it in the toolbar.
- Pages are white cards (radius 24) on the gray page background.

### filter-bar

One filter for every page: search + «Filters».

Search

/ + SHIFT

**Filters · 3**

**Department: Design, Engineering**

**Manager: Me** · **Hire date: This month** · **Reset**

**Properties**

state — default · active · overflow

**Rules**

- Nothing but search and «Filters» until a filter is on.
- With filters on: «Filters · N» turns blue; every active filter is a chip in the row below; «Reset» is always last.
- The chip row never wraps: what does not fit collapses into «+N», which opens the list of hidden filters.
- Filters apply at once — there is no «Apply» button.
- «Reset» clears everything and shows undo-toast for 5 seconds; «Undo» restores the filters exactly.

### filter-panel · filter-category · filter-option

The two-pane window opened by «Filters».

Category · Category

**Category**

**Properties**

filter-panel: kind — list · search · date

filter-category: pinned — false · true; state — default · hover · selected; Label, Show count

filter-option: value — text · badge; state — default · hover · selected · disabled; Label, Count, Show icon, Show avatar

**Rules**

- Left pane: ready-made filters first, then fields. Right pane: values of the chosen field.
- Pin works like a pinned chat: the field moves to the top of the list and stays there. It never leaves the panel.
- Hover on a field shows the drag handle, the pin and «…» (move to top / up / down / to bottom).
- Every value shows how many rows it gives; a value with zero rows is disabled, not hidden.
- «only» (on hover) keeps just this value. Long lists get a search field; «me» is always first in lists of people.
- The footer shows «Found N of M» and «Reset all».

### Long, wide and sorted tables · buttons · states

Rules for the cases that are not a separate component.

**Rules**

- Long table: the gray header bar sticks to the top while the page scrolls; in a grouped table the header of the current group sticks right under it. The toolbar and the footer scroll with the page.
- Wide table: «№», the main column (name) and «⋮» stay in place; the columns between them scroll horizontally inside the card, with a soft shadow on the fixed edge. The page itself never scrolls sideways.
- Sorting in a grouped table orders the rows inside each group. Groups keep their own order: statuses in their natural sequence, everything else A–Z.
- Buttons in a row: size s (32 px) in a 56 px row, size xs (24 px) in a 44 px row — table-cell type=button. A bigger button makes the row look cramped.
- Keyboard: Tab moves through rows; a focused row shows the checkbox with a focus ring (table-index-cell state=focus), Space selects it.
- States: table / loading (placeholders, only if loading is longer than about half a second), table / empty (nothing matches or no data yet), table / error (loading failed, «Try again»).
- Disabled text in the dark theme uses gray 500 so that values with zero results stay readable.
