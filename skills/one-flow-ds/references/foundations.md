# Основы DS v2

Точные значения — в `references/tokens.json` (сняты с Figma и сверены контрольной суммой; дата — в поле `meta.exported`) и в `assets/tokens.css`. Этого достаточно: читать Figma, чтобы узнать значение, не нужно. Ниже — обзор.

## Стили Figma → где они в плагине

Всё, что в Figma лежит в панели Styles и в переменных, хранится в плагине целиком:

| В Figma | Сколько | Данные | Для кода |
|---|---|---|---|
| Text styles: `web/*`, `web-m/*`, `app/*`, `mono/*` | 50 | `tokens.json` → `text` | `assets/typography.css`: класс `.text-web-body` или `font: var(--text-web-body); letter-spacing: var(--tracking-web-body)` |
| Effect styles: `shadow/xs…xl`, `focus/ring`, `effect/glass` | 7 | `tokens.json` → `effects` | `assets/tokens.css`: `var(--shadow-xs…xl)`, `var(--focus-ring)`, `var(--effect-glass)` |
| Animation styles: `Motion/Enter/*`, `Motion/Exit/*`, `Motion/Brand/*` | 10 | `tokens.json` → `animations` | `assets/motion.css`: `data-motion="rise"` или `animation: var(--motion-enter-rise)` |
| Layout guide styles: `grid/content`, `grid/page`, `grid/8 px` | 3 | `tokens.json` → `grids` | `var(--grid-columns)`, `var(--grid-gutter)`, `var(--grid-margin)`, `var(--content-max-width)`; каркас `.of-shell` |
| Переменные: `colors`, `palette`, `brand`, `space`, `radius`, `size`, `typography`, `motion`, `layout`, `layer` | все | `tokens.json` (по коллекциям) | `assets/tokens.css`: имя в Figma, «/» → «-» |
| Правила использования — доски «rules (DS2)» | 36 досок | `references/rules.json` | читать `references/rules/<страница>.md` |

Сверка с Figma — контрольными суммами (`references/figma-fingerprint.json`); обновляет владелец DS навыком `ds-sync`.

## Коллекции переменных

| Коллекция | Режимы | Что внутри |
|---|---|---|
| `colors` | Light · Dark · Light · contrast · Dark · contrast | роли цвета — **только их** ставить в макетах |
| `brand` | One Flow · Client example | шкала бренда `brand/50…950`; в макетах напрямую не используется, на неё ссылаются роли. В продукте действует только режим One Flow: цвета под клиента не меняются |
| `palette` | Value | сырые шкалы (blue, orange, neutral, success, warning, danger, info, signal…) — в макетах не использовать |
| `space` | — | `space/2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64` |
| `radius` | — | `radius/xs 4, s 8, m 12, l 16, xl 24, full 999` |
| `size` | — | `control/xs 24, s 32, m 36, l 44, xl 52`; `icon/s 16, m 20, l 24` |
| `typography` | — | семейства Onest / JetBrains Mono, размеры и интерлиньяжи всех стилей |
| `motion` | — | `duration/instant 100, quick 200, base 320, slow 560, brand 4000`; `easing/flow (0.22,1,0.36,1)`, `exit (0.55,0,1,0.45)`, `standard (0.4,0,0.2,1)` |
| `layout` | Desktop · Tablet · Mobile | `breakpoint/min-width 1024`, `grid/columns 12`, `gutter 16`, `margin 24`, `content/max-width 1104`, `content/rail 304`, `shell/nav-bar/height 82`, `shell/side-bar/expanded 284`, `collapsed 72` |
| `layer` | — | z-index: `base 0, raised 10, sticky 100, dropdown 200, panel 300, scrim 400, modal 500, toast 600, tooltip 700` |

## Роли цвета (`colors`)

- **Поверхности:** `surface/page` (серый фон страницы), `surface/default` (белые карточки, окна, шторки), `surface/elevated` (+ `-hover`, `-pressed`; меню, поповеры, тосты, календарь), `surface/inverse`, `surface/scrim` (затемнение под окном), `surface/disabled`.
- **Бренд:** `surface/brand/brand|hover|pressed|disabled`, `surface/brand-subtle/default|hover|pressed`, `label/brand/brand|strong|on-subtle|disabled`, `outline/brand`, `root/brand/50…950`.
- **Нейтральные контролы:** `surface/neutral/default|hover|pressed`, `surface/neutral-strong/*`, `surface/ghost/hover|pressed`, `surface/segmented/thumb`.
- **Текст:** `label/primary`, `label/secondary`, `label/tertiary`, `label/disabled`, `label/inverse`.
- **Границы:** `outline/default`, `outline/subtle`, `outline/hover`, `outline/control`, `outline/focus`, `outline/elevated`, `outline/disabled`, `outline/danger`.
- **Статусы:** `surface/{success|warning|info|danger}` + `-subtle` + `-strong`, `label/{success|warning|info|danger}`. `surface/danger/default|hover|pressed` — опасные кнопки.
- **Spark:** `surface/signal`, `surface/signal-subtle`, `label/signal`, `label/on-signal` (на тёмном сами становятся Sky).
- **Графики:** `chart/1, 2, 3, 4, other, highlight`.
- **Скелетон:** `surface/skeleton/base`, `surface/skeleton/highlight`.
- **Стекло:** `surface/glass/brand|neutral|dark`, `outline/glass` — только поверх фото и картинок, вместе с эффектом `effect/glass`.
- **Тени и фокус:** `shadow/key`, `shadow/ambient`, `shadow/focus`.

## Текстовые стили

- **web/** (веб ≥1024): `display 72/76 ExtraBold`, `large-title 48/56`, `title-1 36/44`, `title-2 28/36`, `title-3 22/28 SemiBold`, `headline 18/26 SemiBold`, `body 16/24` (+ `-medium`, `-semibold`), `callout 16/24`, `subheadline 14/20` (+ `-medium`, `-semibold`), `footnote 14/20`, `caption-1 12/16 Medium` (+ `-semibold`), `caption-2 12/16`, `overline 12/16 JetBrains Mono Medium`.
- **web-m/** (мобильный веб): те же имена, меньше размеры (title-1 28/34, body 16/24…).
- **app/** (приложения iOS/Android): `large-title 34/40` … `body 16/22` … `caption-2 12/16`.
- Размеры шрифта только чётные, не меньше 12 px (решение 2026-11-23).
- **mono/** (JetBrains Mono): `caption-1/2`, `subheadline`, `body` (+ `-medium`), `title-2`, `title-3` — цифры, время, ID, суммы, ключевые показатели.

## Эффекты и сетки

- Тени: `shadow/xs`, `sm`, `md`, `lg`, `xl`. Фокус: `focus/ring`. Стекло: `effect/glass` (размытие фона 20).
- Сетки: `grid/page`, `grid/content`, `grid/8 px`.

## Стили анимации (Figma Motion)

Точный состав каждого стиля — `tokens.json` → `animations`; для кода — `assets/motion.css` (собирает `scripts/build-tokens.mjs`).

| Стиль | Что внутри | Длительность · кривая | В коде | Где |
|---|---|---|---|---|
| `Motion/Enter/Fade in` | прозрачность 0 → 100 % | quick 200 · flow | `data-motion="fade-in"` | подсказка, текст в кнопке после загрузки |
| `Motion/Enter/Pop in` | прозрачность + масштаб 96 → 100 % | quick 200 · flow | `pop-in` | меню, поповер, список выбора, календарь |
| `Motion/Enter/Rise` | прозрачность + подъём 24 px | base 320 · flow | `rise` | тост, окно, новый пост, карточки ленты |
| `Motion/Enter/Slide from right` | сдвиг 400 px справа | base 320 · flow | `slide-from-right` | шторка, панель фильтров |
| `Motion/Enter/Content in` | прозрачность + подъём 16 px | slow 560 · flow | `content-in` | контент вместо скелетона, смена страницы |
| `Motion/Exit/Fade out`, `Pop out`, `Sink`, `Slide to right` | те же движения обратно | тот же токен · exit | `fade-out`, `pop-out`, `sink`, `slide-to-right` | закрытие меню, окна, тоста, шторки |
| `Motion/Brand/Name reveal` | буквы выходят из размытия 12 px, подъём 24 px | 750 · flow | `var(--motion-brand-name-reveal)` | только заставка и видео, не экраны продукта |

Переменной: `animation: var(--motion-enter-rise)`, `var(--motion-exit-sink)`. В ките окна, шторки, меню и тосты уже двигаются этими стилями (`assets/kit.js`).
Что чем двигается: наведение 100 + standard; переключатели, вкладки, реакции 200 + standard; меню, подсказки 200 + flow; окна, шторки, тосты 320 + flow; контент вместо скелетона 560 + flow; любой уход — тот же токен + exit. Скелетон переливается 1200 ms по кругу; обратный отсчёт undo-toast — 5000 ms линейно.

## Каркас страницы (веб)

Верхняя панель 82 → боковое меню 284 (от 1440 px) или 72 (меньше 1440) → контент max 1104 по центру, фон `surface/page`. Главная: лента 784 + колонка 304. Контент не растягивается шире 1104 — по бокам остаются поля.
