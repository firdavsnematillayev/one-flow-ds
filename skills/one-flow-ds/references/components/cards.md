# cards — room-card

Снято с Figma `tlHFo5v7I0fXFxtlAApApw`, страница `cards`, 2026-11-17. Код — `.of-room-card` в `assets/components.css`.

## room-card `817:426`
`layout` vertical 360 (сетка) · horizontal 760 (список); `state` default · hover · inactive · loading; `Show photo`.

**vertical**: отступы 12, gap 16, `radius/xl`, `surface/default`.
- **Фото** 196, `radius/l`, `surface/neutral/default`; без фото — иконка `photo` 24 `label/tertiary` по центру.
  - статус в углу (10, 10): пилюля `surface/elevated` + `shadow/sm`, отступы 4 10 4 8, внутри status m — точка + слово;
  - точки фотографий внизу по центру: подложка `surface/scrim` 45 %, отступы 6, gap 4; текущая 16 × 6, остальные 6 × 6, `label/inverse` 55 %.
- **Текст**, отступы 0 4, gap 8:
  - название `web/headline` (до двух строк);
  - факты через 16: `stack-2` · этаж, `dimensions` · м², `users` · мест — иконка 20 `label/tertiary`, число `web/body-medium` `label/primary`, единица `web/body` `label/secondary`;
  - часы: `clock` 20 + `web/body-medium`.
- **Кнопки** l поровну через 8: «Подробнее» neutral, «Забронировать» primary.

**horizontal**: строка через 16 — фото 224 × 148, текст (отступ сверху 4, gap 10), кнопки m внизу справа.

Состояния:
- **hover** — `shadow/md` и стрелки по фото: icon-button neutral s round на `surface/elevated` + `shadow/sm`, по 8 от краёв.
- **inactive**:
  - фото под слоем `surface/default` 55 %;
  - статус neutral «Неактивна», вместо часов «Недоступна»;
  - «Забронировать» выключена, «Подробнее» работает.
- **loading** — скелетоны того же размера.

## Правила (доска «cards rules (DS2)» `1466:19097`)
- Переговорная: фото, статус, название, этаж · площадь · места, время.
- Белая карточка с радиусом 24 на сером фоне страницы.
- Одна главная кнопка на карточку («Забронировать»). «Подробнее» тихая — то же открывается кликом по карточке.
- Статус — точка + слово.
- Загрузка — скелетон того же размера, чтобы страница не прыгала.
- Недоступна — фото затемнено, кнопка выключена.

## Расхождения в Figma
1. **Слова состояния.** В описании компонента статус недоступной карточки назван «Unavailable», а в макете стоит «Inactive», и «Unavailable» вынесено вместо часов. В коде — как в макете.
2. **Числа вместо токенов**: место статуса 10 / 10 и скругление 3 у точек — числами.

## card-head `1466:30290`
Заголовок блока в карточке (таблица, график, список). Код: `<header class="of-card__head"><h2 class="of-card__title">…</h2><p class="of-card__desc">…</p></header>`.
- `[titles gap space/4: title web/headline label/primary · description web/subheadline label/secondary] [actions gap space/8: more — icon-button ghost s, dots 20]`, между частями `space/16`, по верху.
- Свойства: `Title`, `Description`, `Show description` (да), `Show actions` (да).
- Пояснение — что внутри и за какой период: «7 сотрудников», «23–27 ноя 2026 · Табель». Действия блока (переключатель вида, «Ещё») — справа на линии названия; название переносится. Пример — `.card-head example / in card` `1466:30299`.
