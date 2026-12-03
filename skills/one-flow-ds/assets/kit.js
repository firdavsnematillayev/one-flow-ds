/* One Flow DS v2 — поведение кита. Вставляется в экран целиком командой scripts/screen.mjs build. Руками не править.
   Что работает само, без своего кода на экране:
   - тема: экран открывается светлым; кнопки [data-scheme="light|dark|auto"] переключают и запоминают выбор;
   - всплывающие панели: кнопка [aria-controls="id"] показывает и прячет #id (атрибут hidden), клик мимо и Esc закрывают;
     слой с атрибутом data-anchor="start|end|field|side" сам встаёт у нажатой кнопки и не обрезается прокруткой (side — подменю сбоку от своего меню);
     у одного слоя может быть много кнопок (меню строки таблицы); слой, открытый из окна, сам встаёт поверх окна;
   - меню: выбор пункта [role="menuitem"] закрывает меню (пункт с подменю, пункт-переключатель и недоступный пункт — нет); стрелки ↑ ↓ Home End ходят по пунктам;
     пункты [role="menuitemradio"] и [role="menuitemcheckbox"] отмечаются сами, меню шлёт событие change;
   - окно, диалог и шторка: [data-open="id"] открывает #id (.of-modal-backdrop), [data-close] / Esc / клик по фону закрывают; фокус встаёт в первое поле, Tab ходит только внутри окна,
     после закрытия фокус возвращается на кнопку, которая открыла (если это был пункт меню — на кнопку меню); диалог поверх окна встаёт выше него в любом месте разметки;
   - строка таблицы открывается кнопкой .of-table__open в главной ячейке (CSS растягивает её на строку); старый способ — tr[data-open] / tabindex="0" — тоже нажимается Enter и пробелом;
   - календарь у поля даты: название месяца — кнопка выбора месяца (month-picker), PageUp/PageDown — месяц, с Shift — год, data-start="month" — сразу выбор месяца;
   - подсказка появляется через 200 ms (соседняя — сразу), уходит через 200 ms, на неё можно навести курсор;
   - тост: кнопка [data-toast="id"] или ofKit.toast(id) показывает тост из .of-toast-region (снизу по центру, один за раз, 5 секунд, на наведении и фокусе таймер стоит; тост с ошибкой сам не уходит);
   - несохранённые данные: перед закрытием окна крестиком, Esc или кликом по фону идёт событие of:before-close — e.preventDefault() оставит окно открытым; ofKit.close(id) закрывает без вопроса;
   - из своего скрипта: ofKit.open(id), ofKit.close(id), ofKit.popup(id, true|false, кнопка), ofKit.toast(id), ofKit.toast(id, false); события of:open и of:close на слое
     (detail.trigger — нажатый элемент, detail.origin — куда вернётся фокус: для пункта меню строки это кнопка «Ещё» этой строки);
   - боковое меню: ниже 1440 px сворачивается, [data-toggle="sidebar"] — «Скрыть», выбор запоминается; разделы меню раскрываются;
   - вкладки [role="tab"] и переключатели [role="radio"] отмечают выбранный пункт, стрелки ← → переходят между ними; у пункта с aria-controls меняется панель;
     группа [role="radiogroup"] шлёт событие change (detail.value — data-value пункта или его текст);
   - список выбора: нажатый [role="option"] отмечается, его текст пишется в поле (.of-input role="combobox"), список закрывается, поле шлёт событие change (detail.value, detail.option);
     с клавиатуры: Enter / пробел / ↓ открывают, ↑ ↓ Home End ходят по вариантам, Enter выбирает, Esc и Tab закрывают;
   - поле даты: <label class="of-input" data-picker="date"> — по клику (или ↓) под полем открывается календарь .of-picker, выбранный день пишется в поле как ДД.ММ.ГГГГ (события input и change);
     дату можно и ввести руками — календарь идёт за введённым; границы — data-min="ДД.ММ.ГГГГ" и data-max на поле;
   - подсказка: у кнопки-иконки — её aria-label, у остальных элементов — атрибут title (обрезанный текст, число без подписи периода); показывается компонентом .of-tooltip
     (наведение и фокус с клавиатуры); у текста, который виден целиком, подсказки нет;
   - выбранная вкладка в адресе страницы: у группы вкладок или сегмента data-param="view" → ?view=значение, при открытии по такой ссылке пункт выбран сразу;
   - события кита of:open, of:close, of:before-close, of:clear не всплывают — слушать на самом слое; кнопка с data-close и data-toast показывает тост, только если окно закрылось;
   - поиск .of-search: крестик очищает поле (событие input), клавиша из подсказки поля («/», «/ + SHIFT») ставит в него курсор;
   - панель фильтров: поле слева <button class="of-filter-category" aria-controls="id значений"> показывает свои значения справа; «только» оставляет один флажок; «Очистить» в шапке значений снимает все
     (флажки шлют обычное change, панель значений — событие of:clear);
   - движение по стилям Motion (assets/motion.css): меню и поповеры — pop-in / pop-out, окно — rise / sink, шторка — slide-from-right / slide-to-right. */
(function () {
  var doc = document, html = doc.documentElement;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var byId = function (id) { return id ? doc.getElementById(id) : null; };
  var visible = function (el) { return !!el && doc.contains(el) && el.getClientRects().length > 0; };
  var off = function (el) { return !el || el.disabled || el.getAttribute('aria-disabled') === 'true'; };
  var textOf = function (el) { return el.textContent.replace(/\s+/g, ' ').trim(); };
  var emit = function (el, name, detail, cancelable) { try { return el.dispatchEvent(new CustomEvent(name, { bubbles: name.indexOf('of:') !== 0 /* события кита of:… не всплывают: слушать на самом слое, иначе окно получало бы of:open своего списка и календаря */, cancelable: !!cancelable, detail: detail || {} })); } catch (e) { return true; } };
  var native = function (el, name) { try { el.dispatchEvent(new Event(name, { bubbles: true })); } catch (e) {} };
  var fire = function (el, name, t, origin) { emit(el, name, { trigger: t || null, origin: origin || t || null }); };

  /* ---- тема ---- */
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  var scheme = store.get('of-theme') || 'light';
  var real = function () { return scheme === 'auto' ? (mq && mq.matches ? 'dark' : 'light') : scheme; };
  function applyTheme() {
    if (html.getAttribute('data-theme') !== real()) html.setAttribute('data-theme', real());
    $$('[data-scheme]').forEach(function (b) { var on = b.getAttribute('data-scheme') === scheme;
      if (b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', on); if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', on);
      var r = b.querySelector('input[type="radio"]'); if (r) r.checked = on; });
  }
  /* страница-хозяин (например, просмотр артифакта) может менять data-theme — возвращаем выбранную тему */
  new MutationObserver(applyTheme).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);

  /* ---- движение: стили Motion из assets/motion.css (data-motion). Появление — сразу, уход — сначала анимация, потом hidden ---- */
  function stopMotion(el) { if (el._ofStop) el._ofStop(); el.removeAttribute('data-motion'); }
  function enter(el, name) { if (!el) return; stopMotion(el); el.removeAttribute('data-enter'); el.setAttribute('data-motion', name); }
  function leave(el, name, done) {
    if (!el) { done(); return; } stopMotion(el); el.removeAttribute('data-enter'); el.setAttribute('data-motion', name);
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.animationName === 'none' || !(parseFloat(cs.animationDuration) > 0)) { el.removeAttribute('data-motion'); done(); return; } /* «уменьшить движение» или стиля нет — сразу */
    var timer = 0, onEnd = function (e) { if (e.target === el) finish(); };
    function clear() { clearTimeout(timer); el.removeEventListener('animationend', onEnd); el._ofStop = null; }
    function finish() { clear(); done(); el.removeAttribute('data-motion'); }
    el._ofStop = clear; el.addEventListener('animationend', onEnd); timer = setTimeout(finish, parseFloat(cs.animationDuration) * 1000 + 200);
  }
  /* плавающий слой (меню, поповер, список выбора) узнаётся по тени или по положению поверх страницы; блок, который раскрывается на месте, слоем не считается */
  var floats = function (el) { var cs = getComputedStyle(el); return cs.position === 'absolute' || cs.position === 'fixed' || cs.boxShadow !== 'none'; };

  /* ---- всплывающие панели ---- */
  var trig = {}; /* id слоя → кнопка, которая открыла его последней */
  var live = []; /* открытые слои в порядке открытия */
  var NOT_POP = ':not([role="tab"]):not([role="radio"]):not(.of-filter-category)';
  var MENU = '[role="menu"], .of-menu, .of-profile-menu';
  var triggerOf = function (id) { var t = trig[id]; return t && doc.contains(t) ? t : doc.querySelector('[aria-controls="' + id + '"]'); };
  var focusOf = function (t) { return t && t.matches('label') ? t.querySelector('input, textarea') || t : t; };
  /* слой с data-anchor встаёт у своей кнопки: под ней (или над ней, если снизу нет места), отступ 4, от края окна — не ближе 8; side — сбоку от меню, в котором стоит кнопка, отступ 8 */
  function place(el) { if (!el || el.hidden || !el.hasAttribute('data-anchor')) return; var t = triggerOf(el.id); if (!t) return;
    var lay = t.closest('.of-modal-backdrop'); if (lay && !lay.contains(el)) el.setAttribute('data-over', lay.getAttribute('data-level') || '1'); else el.removeAttribute('data-over'); /* кнопка в окне, слой вне окна — слой поверх окна */
    var mode = el.getAttribute('data-anchor'), r = t.getBoundingClientRect(), gap = 4, edge = 8;
    if (mode === 'field') el.style.width = r.width + 'px';
    el.style.left = '0px'; el.style.top = '0px';
    var o = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, ox = o.left - (w - o.width) / 2, oy = o.top - (h - o.height) / 2; /* начало координат слоя: окно браузера или предок со сдвигом */
    var x, y;
    if (mode === 'side') { var hr = (t.closest(MENU) || t).getBoundingClientRect(), sg = 8; x = hr.left - sg - w; if (x < edge) x = hr.right + sg;
      y = Math.max(edge, Math.min(r.top - (parseFloat(getComputedStyle(el).paddingTop) || 0), window.innerHeight - h - edge)); }
    else { x = mode === 'end' ? r.right - w : r.left; y = r.bottom + gap; if (y + h > window.innerHeight - edge && r.top - gap - h >= edge) y = r.top - gap - h; }
    x = Math.max(edge, Math.min(x, html.clientWidth - w - edge));
    el.style.left = Math.round(x - ox) + 'px'; el.style.top = Math.round(y - oy) + 'px'; }
  var isPopup = function (el) { return !!el && !el.matches('.of-modal-backdrop, .of-drawer, [role="tabpanel"], .of-sidebar-group__items, .of-filter-values') && floats(el); };
  var openPopups = function () {
    live = live.filter(function (p) { return doc.contains(p) && !p.hidden; });
    $$('[aria-controls][aria-expanded="true"]' + NOT_POP).forEach(function (t) { var p = byId(t.getAttribute('aria-controls')); if (p && !p.hidden && live.indexOf(p) < 0 && isPopup(p)) live.push(p); });
    return live.slice(); };
  function setActive(list, opt) { $$('[role="option"][data-active]', list).forEach(function (x) { x.removeAttribute('data-active'); }); var t = triggerOf(list.id);
    if (opt) { opt.setAttribute('data-active', ''); if (!opt.id) opt.id = (list.id || 'of-list') + '-' + $$('[role="option"]', list).indexOf(opt); if (opt.scrollIntoView) opt.scrollIntoView({ block: 'nearest' }); }
    if (t) { if (opt) t.setAttribute('aria-activedescendant', opt.id); else t.removeAttribute('aria-activedescendant'); } }
  function setPopup(el, on, by) { if (!el) return; if (on && by) trig[el.id] = by; var t = triggerOf(el.id), pop = isPopup(el);
    $$('[aria-controls="' + el.id + '"]').forEach(function (x) { x.setAttribute('aria-expanded', !!on && x === t); });
    if (t && t.matches('.of-input[role="combobox"]') && (!t.hasAttribute('data-state') || t.getAttribute('data-state') === 'focus')) { if (on) t.setAttribute('data-state', 'focus'); else t.removeAttribute('data-state'); } /* открытое поле выбора выглядит как поле в фокусе */
    if (on) { stopMotion(el); el.hidden = false; place(el); if (pop) { if (live.indexOf(el) < 0) live.push(el); enter(el, 'pop-in'); } fire(el, 'of:open', t); }
    else { live = live.filter(function (p) { return p !== el; }); if (el.matches('[role="listbox"]')) setActive(el, null);
      if (!el.hidden) { if (pop) leave(el, 'pop-out', function () { el.hidden = true; }); else el.hidden = true; fire(el, 'of:close', t); } }
    if (!on) $$('[aria-controls]' + NOT_POP, el).forEach(function (c) { setPopup(byId(c.getAttribute('aria-controls')), false); }); }
  function closePopups(except) { openPopups().forEach(function (p) { if (!except || except.indexOf(p) < 0) setPopup(p, false); }); }
  var itemsOf = function (menu) { return $$('[role^="menuitem"]', menu).filter(function (i) { return !off(i) && visible(i) && i.closest(MENU) === menu; }); };
  var optionsOf = function (list) { return $$('[role="option"]', list).filter(function (o) { return !off(o) && !o.hidden; }); };
  function intoPopup(el) { /* слой открыт с клавиатуры: в меню фокус встаёт на первый пункт, в списке выбора подсвечивается выбранный вариант */
    if (el.matches('[role="listbox"]')) { var os = optionsOf(el); setActive(el, os.filter(function (o) { return o.getAttribute('aria-selected') === 'true'; })[0] || os[0] || null); }
    else if (el.matches(MENU)) { var f = itemsOf(el)[0]; if (f) f.focus(); }
    else { var g = $$(TABBABLE, el).filter(visible)[0]; if (g) g.focus(); } } /* поповер и панель фильтров: фокус — на первый элемент внутри */

  /* ---- окно и шторка ---- */
  var layers = []; /* открытые окна в порядке открытия */
  var layerOf = function (el) { return el.closest('.of-modal-backdrop') || el.closest('.of-drawer'); };
  var openLayers = function () { layers = layers.filter(function (l) { return doc.contains(l) && !l.hidden && l.hasAttribute('data-opened'); }); return layers.slice(); };
  var topLayer = function () { var l = openLayers(); return l[l.length - 1] || null; };
  /* фокус при открытии: data-autofocus → первое поле → первая кнопка действий («Отмена») → любая кнопка */
  var FIRST = ['[data-autofocus]', 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), [role="combobox"]', '.of-modal__footer .of-button, .of-dialog__actions .of-button, .of-drawer__footer .of-button', 'button'];
  var firstFocus = function (el) { for (var i = 0; i < FIRST.length; i++) { var f = el.querySelector(FIRST[i]); if (f) return f; } return null; };
  var TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  var boxOf = function (el) { return el.matches('.of-modal, .of-dialog, .of-drawer') ? el : el.querySelector('.of-modal, .of-dialog, .of-drawer'); };
  function lock(on) { /* страница под окном не прокручивается; место полосы прокрутки остаётся, чтобы страница не вздрагивала */
    if (!on) { html.style.overflow = ''; html.style.paddingRight = ''; return; } if (html.style.overflow === 'hidden') return;
    var sb = window.innerWidth - html.clientWidth; html.style.overflow = 'hidden'; if (sb > 0) html.style.paddingRight = sb + 'px'; }
  function openLayer(el, by) { if (!el || (!el.hidden && el.hasAttribute('data-opened'))) return;
    var act = by || doc.activeElement, ret = act, pops = openPopups(), guard = 0;
    var inPop = function (x) { return pops.filter(function (p) { return x && p.contains(x); })[0]; };
    for (var p = inPop(act); p && guard++ < 5; p = inPop(ret)) { var tr = triggerOf(p.id); if (!tr || tr === ret) break; ret = tr; } /* открыл пункт меню: меню закроется, фокус вернётся на его кнопку */
    el._ofReturn = ret; closePopups(); var n = openLayers().length; if (n) el.setAttribute('data-level', Math.min(n + 1, 3)); else el.removeAttribute('data-level');
    el.hidden = false; el.setAttribute('data-opened', ''); layers.push(el);
    var box = boxOf(el); if (box) enter(box, box.matches('.of-drawer') ? 'slide-from-right' : 'rise'); /* окно — Rise, шторка — Slide from right */
    lock(true); var f = firstFocus(el); if (f) f.focus(); fire(el, 'of:open', act, ret); }
  function closeLayer(el, force) { if (!el || !el.hasAttribute('data-opened')) return;
    if (!force && !emit(el, 'of:before-close', null, true)) return; /* экран может остановить закрытие: e.preventDefault() — и спросить про несохранённое */
    el.removeAttribute('data-opened'); layers = layers.filter(function (l) { return l !== el; }); closePopups();
    var r = focusOf(el._ofReturn); el._ofReturn = null; if (r && visible(r) && r.focus) r.focus(); else { var tl = topLayer(), f = tl && firstFocus(tl); if (f) f.focus(); }
    fire(el, 'of:close');
    var box = boxOf(el); leave(box, box && box.matches('.of-drawer') ? 'slide-to-right' : 'sink', function () { if (el.hasAttribute('data-opened')) return; el.hidden = true; el.removeAttribute('data-level'); if (!openLayers().length) lock(false); }); }

  /* ---- тост: снизу по центру, один за раз, 5 секунд; на наведении и фокусе таймер стоит; тост с ошибкой сам не уходит ---- */
  var toasts = {};
  var ms = function (v) { v = String(v || '').trim(); var n = parseFloat(v); return !(n > 0) ? 0 : /ms$/.test(v) ? n : /s$/.test(v) ? n * 1000 : n; };
  function hideToast(el) { if (!el || el.hidden) return; var st = toasts[el.id || '_']; if (st) clearTimeout(st.t); leave(el, 'sink', function () { el.hidden = true; }); fire(el, 'of:close'); }
  function showToast(el) { if (!el) return; $$('.of-toast-region > *').forEach(function (x) { if (x !== el && !x.hidden) { stopMotion(x); x.hidden = true; } });
    var key = el.id || '_', st = toasts[key] = toasts[key] || {}; clearTimeout(st.t); stopMotion(el); el.hidden = true; void el.offsetWidth; el.hidden = false; enter(el, 'rise'); fire(el, 'of:open');
    if (el.matches('.of-toast[data-tone="danger"]')) return;
    st.left = ms(getComputedStyle(el).getPropertyValue('--of-undo')) || 5000; st.paused = false;
    st.run = function () { st.paused = false; st.at = Date.now(); clearTimeout(st.t); st.t = setTimeout(function () { hideToast(el); }, st.left); };
    st.pause = function () { if (st.paused) return; st.paused = true; clearTimeout(st.t); st.left = Math.max(0, st.left - (Date.now() - st.at)); };
    if (!st.bound) { st.bound = true; el.addEventListener('mouseenter', function () { st.pause(); }); el.addEventListener('focusin', function () { st.pause(); });
      el.addEventListener('mouseleave', function () { if (!el.hidden && !el.contains(doc.activeElement)) st.run(); }); el.addEventListener('focusout', function () { if (!el.hidden && !el.matches(':hover')) st.run(); }); }
    st.run(); }

  /* ---- боковое меню ---- */
  function applySidebar() { var saved = store.get('of-sidebar'), auto = window.innerWidth < 1440 ? 'collapsed' : 'expanded', mode = saved || auto;
    $$('.of-shell > .of-sidebar').forEach(function (s) { if (mode === 'collapsed') s.setAttribute('data-mode', 'collapsed'); else s.removeAttribute('data-mode'); }); }
  window.addEventListener('resize', applySidebar);

  /* ---- переключатели и вкладки ---- */
  function pickRadio(radio) { if (off(radio)) return; var g = radio.parentElement, was = radio.getAttribute('aria-checked') === 'true';
    $$('[role="radio"]', g).forEach(function (x) { var on = x === radio; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; var p = byId(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
    if (!was) { emit(g, 'change', { value: valueOf(radio), option: radio }); remember(g, radio); } }
  function pickTab(tab) { if (off(tab) || !tab.parentElement) return; var was = tab.getAttribute('aria-selected') === 'true'; $$('[role="tab"]', tab.parentElement).forEach(function (x) { var on = x === tab; x.setAttribute('aria-selected', on);
    var p = byId(x.getAttribute('aria-controls')); if (p) p.hidden = !on; }); if (!was) { emit(tab.parentElement, 'change', { value: valueOf(tab), option: tab }); remember(tab.parentElement, tab); } }
  /* выбранная вкладка в адресе страницы: у группы data-param="view" → ?view=значение; при открытии страницы по такой ссылке вкладка выбрана сразу */
  var valueOf = function (x) { return x.getAttribute('data-value') || textOf(x); };
  function remember(g, x) { var p = g.getAttribute('data-param'); if (!p) return; try { var u = new URL(location.href); u.searchParams.set(p, valueOf(x)); history.replaceState(history.state, '', u); } catch (e) {} }
  function recall() { var q; try { q = new URL(location.href).searchParams; } catch (e) { return; }
    $$('[data-param]').forEach(function (g) { var v = q.get(g.getAttribute('data-param')); if (v === null) return; var x = $$('[role="tab"], [role="radio"]', g).filter(function (o) { return valueOf(o) === v; })[0];
      if (x && !off(x)) { if (x.getAttribute('role') === 'tab') pickTab(x); else pickRadio(x); } }); }
  function setChecks(pane, want) { $$('input[type="checkbox"]', pane).forEach(function (c) { var v = !c.disabled && want(c); if (c.checked !== v) { c.checked = v; native(c, 'change'); } }); }

  /* ---- календарь у поля даты: <label class="of-input" data-picker="date"> ---- */
  var MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'], WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var fmtDate = function (d) { return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); };
  var parseDate = function (s) { var m = /^\s*(\d{2})\.(\d{2})\.(\d{4})\s*$/.exec(s || ''); if (!m) return null; var d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null; };
  var sameDay = function (a, b) { return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
  var dp = { el: null, field: null, view: null, mode: 'days' };
  var MON3 = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  var dateInput = function (f) { return f ? f.querySelector('.of-input__value') : null; };
  var arrow = function (step, label, name) { return '<button class="of-icon-button" data-style="ghost" data-size="s" data-shape="round" type="button" tabindex="-1" data-step="' + step + '" aria-label="' + label + '"><svg class="of-icon"><use href="#i-' + name + '-line-20"/></svg></button>'; };
  function drawPicker() { var f = dp.field, inp = dateInput(f), sel = parseDate(inp && inp.value), today = new Date(), v = dp.view, min = parseDate(f.getAttribute('data-min')), max = parseDate(f.getAttribute('data-max'));
    if (dp.mode === 'months') { dp.el.setAttribute('data-type', 'month'); var y = v.getFullYear(), ms = '';
      for (var m = 0; m < 12; m++) { var first = new Date(y, m, 1), last = new Date(y, m + 1, 0), off2 = (min && last < min) || (max && first > max), stM = off2 ? 'disabled' : sel && sel.getFullYear() === y && sel.getMonth() === m ? 'selected' : today.getFullYear() === y && today.getMonth() === m ? 'current' : '';
        ms += '<button class="of-month" type="button" tabindex="-1" data-month="' + m + '" aria-label="' + MONTHS[m] + ' ' + y + '"' + (stM ? ' data-state="' + stM + '"' : '') + (off2 ? ' disabled' : '') + '>' + MON3[m] + '</button>'; }
      dp.el.innerHTML = '<div class="of-calendar__head"><span class="of-picker__year" aria-live="polite">' + y + '</span>' + arrow(-12, 'Предыдущий год', 'chevron-left') + arrow(12, 'Следующий год', 'chevron-right') + '</div><div class="of-months">' + ms + '</div>'; return; }
    dp.el.removeAttribute('data-type');
    var shift = (v.getDay() + 6) % 7, days = new Date(v.getFullYear(), v.getMonth() + 1, 0).getDate(), d = new Date(v.getFullYear(), v.getMonth(), 1 - shift), cells = '';
    for (var i = 0, n = Math.ceil((shift + days) / 7) * 7; i < n; i++) { var dis = (min && d < min) || (max && d > max), on = sameDay(d, sel);
      var st = on ? 'selected' : dis ? 'disabled' : sameDay(d, today) ? 'today' : d.getMonth() !== v.getMonth() ? 'outside' : i % 7 > 4 ? 'weekend' : '';
      cells += '<button class="of-calendar__day" type="button" tabindex="-1" data-date="' + fmtDate(d) + '"' + (st ? ' data-state="' + st + '"' : '') + (dis ? ' disabled' : '') + (on ? ' aria-pressed="true"' : '') + (sameDay(d, today) ? ' aria-current="date"' : '') + '>' + d.getDate() + '</button>';
      d.setDate(d.getDate() + 1); }
    dp.el.innerHTML = '<div class="of-calendar"><div class="of-calendar__head"><button class="of-calendar__month" type="button" tabindex="-1" data-mode="months" aria-live="polite" aria-label="' + MONTHS[v.getMonth()] + ' ' + v.getFullYear() + ', выбрать месяц">' + MONTHS[v.getMonth()] + ' ' + v.getFullYear() + '<svg class="of-icon"><use href="#i-chevron-down-line-16"/></svg></button>' + arrow(-1, 'Предыдущий месяц', 'chevron-left') + arrow(1, 'Следующий месяц', 'chevron-right') + '</div>' +
      '<div class="of-calendar__grid" role="grid">' + WD.map(function (w, k) { return '<span class="of-calendar__wd"' + (k > 4 ? ' data-weekend' : '') + '>' + w + '</span>'; }).join('') + cells + '</div></div>'; }
  function openPicker(f) { var inp = dateInput(f); if (!inp || inp.disabled || inp.readOnly) return;
    if (!dp.el) { dp.el = doc.createElement('div'); dp.el.className = 'of-picker'; dp.el.id = 'of-date-picker'; dp.el.setAttribute('role', 'dialog'); dp.el.setAttribute('aria-label', 'Выбор даты'); dp.el.setAttribute('data-anchor', 'start'); dp.el.hidden = true; }
    if (dp.field === f && !dp.el.hidden && dp.el.getAttribute('data-motion') !== 'pop-out') return;
    var host = f.closest('.of-modal-backdrop') || doc.querySelector('.of-app') || doc.body; if (dp.el.parentNode !== host) host.appendChild(dp.el);
    closePopups(openPopups().filter(function (p) { return p.contains(f); })); dp.field = f; var s = parseDate(inp.value) || new Date(); dp.view = new Date(s.getFullYear(), s.getMonth(), 1); dp.mode = !parseDate(inp.value) && f.getAttribute('data-start') === 'month' ? 'months' : 'days'; drawPicker(); setPopup(dp.el, true, f); }
  function stepPicker(n) { dp.view = new Date(dp.view.getFullYear(), dp.view.getMonth() + n, 1); drawPicker(); place(dp.el); }
  function pickDate(s) { var inp = dateInput(dp.field); if (!inp) return; inp.value = s; native(inp, 'input'); native(inp, 'change'); setPopup(dp.el, false); inp.focus(); }
  doc.addEventListener('input', function (e) { var t = e.target; if (dp.el && !dp.el.hidden && dp.field && dp.field.contains(t)) { var d = parseDate(t.value); if (d) { dp.view = new Date(d.getFullYear(), d.getMonth(), 1); drawPicker(); } } });

  /* ---- подсказка: title → .of-tooltip ---- */
  var tip = { el: null, by: null };
  var LIGHT_TIP = '.of-menu, .of-profile-menu, .of-modal, .of-dialog, .of-drawer, .of-popover, .of-picker, .of-table-bulk, .of-toast, .of-undo-toast, .of-stat-tile[data-layout="highlight"]'; /* на тёмном фоне и на поверхностях с тенью подсказка светлая, на странице — тёмная */
  function hideTip() { if (tip.el && !tip.el.hidden) { stopMotion(tip.el); tip.el.hidden = true; } tip.by = null; }
  function showTip(el) { if (el.hasAttribute('title')) { var own = el.getAttribute('title'); el.removeAttribute('title'); if (own) { el.setAttribute('data-tip', own); if (!el.getAttribute('aria-label') && !textOf(el)) el.setAttribute('aria-label', own); } }
    var s = el.getAttribute('data-tip') || (el.matches('.of-icon-button') ? el.getAttribute('aria-label') : ''); /* у кнопки-иконки подсказка есть всегда: её название */ if (!s ||(textOf(el) === s.replace(/\s+/g, ' ').trim() && el.scrollWidth <= el.clientWidth)) return; /* текст виден целиком — подсказка не нужна */
    if (!tip.el) { tip.el = doc.createElement('div'); tip.el.className = 'of-tooltip'; tip.el.id = 'of-tip'; tip.el.setAttribute('role', 'tooltip'); tip.el.setAttribute('data-floating', ''); }
    var host = doc.querySelector('.of-app') || doc.body; if (tip.el.parentNode !== host) host.appendChild(tip.el);
    tip.el.textContent = s; if (el.closest(LIGHT_TIP)) tip.el.removeAttribute('data-tone'); else tip.el.setAttribute('data-tone', 'dark'); tip.el.hidden = false; tip.by = el;
    var r = el.getBoundingClientRect(), w = tip.el.offsetWidth, h = tip.el.offsetHeight, gap = 8, edge = 8, up = r.top - gap - h >= edge, cx = r.left + r.width / 2, x = cx - w / 2, pl = up ? 'top' : 'bottom';
    if (x < edge) { x = Math.max(edge, cx - 20); pl += '-start'; } else if (x + w > html.clientWidth - edge) { x = Math.min(html.clientWidth - edge - w, cx + 20 - w); pl += '-end'; } /* стрелка у края стоит в 20 px от угла — она смотрит в центр элемента */
    tip.el.setAttribute('data-placement', pl); tip.el.style.left = Math.round(x) + 'px'; tip.el.style.top = Math.round(up ? r.top - gap - h : r.bottom + gap) + 'px'; enter(tip.el, 'fade-in'); }
  var tipHost = function (t) { return t && t.closest ? t.closest('[title], [data-tip], .of-icon-button[aria-label]') : null; };
  /* наведение (доска tooltips: «Появление 200 ms, без задержки при переходе между соседними иконками»): показ через duration/quick (200), уход — тоже через 200; на подсказку можно перевести курсор; соседняя подсказка сразу после прошлой — без задержки; фокус с клавиатуры — сразу (WCAG 1.4.13) */
  var tipT = { show: 0, hide: 0, last: 0 }, msOf = function (v, d) { var n = parseFloat(getComputedStyle(html).getPropertyValue(v)); return isNaN(n) ? d : n; };
  var clearTipT = function () { clearTimeout(tipT.show); clearTimeout(tipT.hide); };
  var hideTipNow = function () { clearTipT(); if (tip.el && !tip.el.hidden) tipT.last = Date.now(); hideTip(); };
  doc.addEventListener('mouseover', function (e) { if (tip.el && tip.el.contains(e.target)) { clearTimeout(tipT.hide); return; } var el = tipHost(e.target); if (el && el === tip.by) { clearTimeout(tipT.hide); return; }
    clearTimeout(tipT.show); if (!el) { if (tip.by) { clearTimeout(tipT.hide); tipT.hide = setTimeout(hideTipNow, msOf('--duration-quick', 200)); } return; }
    var quick = (tip.el && !tip.el.hidden) || Date.now() - tipT.last < msOf('--duration-base', 320);
    var go = function () { clearTimeout(tipT.hide); if (tip.el && !tip.el.hidden) tipT.last = Date.now(); hideTip(); showTip(el); };
    if (quick) go(); else tipT.show = setTimeout(go, msOf('--duration-quick', 200)); });
  doc.addEventListener('focusin', function (e) { var el = tipHost(e.target); if (el && el.matches(':focus-visible') && !el.matches('input, textarea')) { clearTipT(); hideTip(); showTip(el); } });
  doc.addEventListener('focusout', hideTipNow); doc.addEventListener('mousedown', function (e) { if (!(tip.el && tip.el.contains(e.target))) hideTipNow(); }); html.addEventListener('mouseleave', hideTipNow);

  var skipClick = 0; /* выбор с клавиатуры на кнопке не должен тут же открыть слой заново */
  doc.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentElement; if (!t) return;
    if (dp.el && dp.el.contains(t)) { var day = t.closest('.of-calendar__day'), st = t.closest('[data-step]');
      var mon = t.closest('.of-month'), md = t.closest('[data-mode]');
      if (day && !day.disabled) pickDate(day.getAttribute('data-date')); else if (mon && !mon.disabled) { dp.view = new Date(dp.view.getFullYear(), +mon.getAttribute('data-month'), 1); dp.mode = 'days'; drawPicker(); place(dp.el); } else if (md) { dp.mode = 'months'; drawPicker(); place(dp.el); } else if (st) stepPicker(+st.getAttribute('data-step')); return; }
    var pf = t.closest('.of-input[data-picker]'); if (pf) { openPicker(pf); return; }
    var sch = t.closest('[data-scheme]'); if (sch) { scheme = sch.getAttribute('data-scheme'); store.set('of-theme', scheme); applyTheme(); return; }
    var op = t.closest('[data-open]'); if (op) { e.preventDefault(); if (!off(op)) openLayer(byId(op.getAttribute('data-open')), op); return; }
    var tt = t.closest('[data-toast]'), cl = t.closest('[data-close]'); if (tt && off(tt)) tt = null; /* кнопка может и закрыть окно, и показать тост */
    if (cl) { e.preventDefault(); var ts = cl.closest('.of-toast, .of-undo-toast'), lay = ts ? null : layerOf(cl); if (ts) hideToast(ts); else closeLayer(lay);
      if (tt && !(lay && lay.hasAttribute('data-opened'))) showToast(byId(tt.getAttribute('data-toast'))); /* закрытие остановили (of:before-close) — тоста об успехе нет */ return; }
    if (tt) showToast(byId(tt.getAttribute('data-toast')));
    if (t.matches('.of-modal-backdrop')) { closeLayer(t); return; }
    var sb = t.closest('[data-toggle="sidebar"]'); if (sb) { var s = sb.closest('.of-sidebar'); store.set('of-sidebar', s.getAttribute('data-mode') === 'collapsed' ? 'expanded' : 'collapsed'); applySidebar(); return; }
    var sc = t.closest('.of-search__clear'); if (sc) { var si = sc.closest('.of-search').querySelector('.of-search__value'); if (si) { si.value = ''; native(si, 'input'); si.focus(); } return; }
    var tab = t.closest('[role="tab"]'); if (tab) { pickTab(tab); return; }
    var radio = t.closest('[role="radiogroup"] > [role="radio"]'); if (radio && !radio.hasAttribute('data-scheme')) { pickRadio(radio); return; }
    var grp = t.closest('.of-sidebar-group > .of-sidebar-item'); if (grp && !grp.hasAttribute('aria-controls')) { grp.setAttribute('aria-expanded', grp.getAttribute('aria-expanded') !== 'true'); return; }
    var cat = t.closest('.of-filter-category[aria-controls]'); if (cat) { $$('.of-filter-category[aria-controls]', cat.closest('.of-filter-panel') || cat.parentElement).forEach(function (x) { var on = x === cat; x.setAttribute('aria-pressed', on);
      var p = byId(x.getAttribute('aria-controls')); if (p) p.hidden = !on; }); return; }
    var only = t.closest('.of-filter-option__only'); if (only) { e.preventDefault(); var row = only.closest('.of-filter-option'), mine = row && row.querySelector('input[type="checkbox"]'); if (mine && !mine.disabled) setChecks(only.closest('.of-filter-values') || row.parentElement, function (c) { return c === mine; }); return; }
    var clr = t.closest('.of-filter-values__head .of-link'); if (clr) { e.preventDefault(); var pane = clr.closest('.of-filter-values'); setChecks(pane, function () { return false; }); emit(pane, 'of:clear'); return; }
    var opt = t.closest('[role="listbox"] > [role="option"]');
    if (opt) { var lb = opt.parentElement, field = lb.id ? triggerOf(lb.id) : null;
      if (off(opt) || lb.getAttribute('aria-multiselectable') === 'true') return;
      $$('[role="option"]', lb).forEach(function (x) { x.setAttribute('aria-selected', x === opt); });
      var label = opt.getAttribute('data-label') || textOf(opt);
      if (field && field.matches('.of-input')) { var val = field.querySelector('.of-input__value'); if (val) { if (val.tagName === 'INPUT') val.value = label; else val.textContent = label; } field.removeAttribute('data-empty'); }
      else if (field) { var bl = field.querySelector('.of-button__label'); if (bl) bl.textContent = label; } /* кнопка со списком («Строк на странице») показывает выбранное */
      if (field) { setPopup(lb, false); field.focus(); emit(field, 'change', { value: opt.getAttribute('data-value') || label, option: opt }); }
      else emit(lb, 'change', { value: opt.getAttribute('data-value') || label, option: opt });
      return; }
    var ctl = t.closest('[aria-controls]');
    if (ctl) { var target = byId(ctl.getAttribute('aria-controls')); if (target) { if (off(ctl) || Date.now() - skipClick < 400) return; var shown = !target.hidden && target.getAttribute('data-motion') !== 'pop-out'; /* слой, который ещё уходит, считается закрытым */
      var on = !shown || (isPopup(target) && triggerOf(target.id) !== ctl); /* открытый слой, нажата другая его кнопка — открыть у неё */
      if (isPopup(target)) { var keep = openPopups().filter(function (p) { return p.contains(ctl); }); closePopups(keep); }
      setPopup(target, on, ctl); if (on && e.detail === 0) intoPopup(target); return; } }
    var mi = t.closest('[role^="menuitem"]');
    if (mi) { if (off(mi)) return; var role = mi.getAttribute('role'), menu = mi.closest(MENU);
      if (role === 'menuitemradio') { $$('[role="menuitemradio"]', mi.parentElement).forEach(function (x) { var on = x === mi; x.setAttribute('aria-checked', on); var r = x.querySelector('input[type="radio"]'); if (r) r.checked = on; });
        if (menu) emit(menu, 'change', { value: mi.getAttribute('data-value') || textOf(mi), option: mi }); return; }
      if (role === 'menuitemcheckbox') { var now = mi.getAttribute('aria-checked') !== 'true'; mi.setAttribute('aria-checked', now); var c = mi.querySelector('input[type="checkbox"]'); if (c) c.checked = now;
        if (menu) emit(menu, 'change', { value: mi.getAttribute('data-value') || textOf(mi), option: mi, checked: now }); return; }
      var root = openPopups()[0], back = root && root.contains(mi) ? triggerOf(root.id) : null; closePopups(); if (back && visible(back)) back.focus(); return; } /* выбор пункта закрывает меню; фокус — на его кнопку */
    if (!openPopups().some(function (p) { return p.contains(t); })) closePopups();
  });

  doc.addEventListener('keydown', function (e) {
    var k = e.key, t = e.target, act = doc.activeElement, pops = openPopups(), top = pops[pops.length - 1];
    if (k === 'Escape') { hideTip(); if (top) { var tr = focusOf(triggerOf(top.id)); setPopup(top, false); if (tr && tr.focus) tr.focus(); return; } var tl = topLayer(); if (tl) closeLayer(tl); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (k === 'Tab') { hideTip(); pops.forEach(function (p) { if (p.matches(MENU + ', [role="listbox"], .of-picker')) setPopup(p, false); }); /* Tab уводит из меню, списка и календаря — они закрываются */
      var lay = topLayer(); if (lay) { var fs = $$(TABBABLE, lay).filter(visible), first = fs[0], last = fs[fs.length - 1]; if (!first) { e.preventDefault(); return; }
        if (!lay.contains(act)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && act === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); } }
      return; }
    var typing = t.matches && t.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]');
    /* поиск: клавиша из подсказки поля */
    if (!typing && (e.code === 'Slash' || k === '/' || k === '?')) { var want = e.shiftKey ? '/+SHIFT' : '/', scope = topLayer() || doc;
      var box = $$('.of-search', scope).filter(function (s) { var h = s.querySelector('.of-search__shortcut'), i = s.querySelector('.of-search__value'); return h && i && !i.disabled && visible(s) && h.textContent.replace(/\s+/g, '').toUpperCase() === want; })[0];
      if (box) { e.preventDefault(); box.querySelector('.of-search__value').focus(); } return; }
    var enter2 = k === 'Enter' || k === ' ', down = k === 'ArrowDown', up = k === 'ArrowUp';
    /* поле даты */
    var pf = typing && t.closest('.of-input[data-picker]'); if (pf && down) { e.preventDefault(); openPicker(pf); return; }
    if (pf && dp.el && !dp.el.hidden && dp.field === pf && (k === 'PageUp' || k === 'PageDown')) { e.preventDefault(); stepPicker((k === 'PageUp' ? -1 : 1) * (e.shiftKey || dp.mode === 'months' ? 12 : 1)); return; } /* PageUp / PageDown — месяц, с Shift — год */
    /* список выбора */
    var cb = t.closest && t.closest('[aria-controls][aria-haspopup="listbox"], .of-input[role="combobox"][aria-controls]'), list = cb && byId(cb.getAttribute('aria-controls'));
    if (list && !off(cb)) { var open = !list.hidden && list.getAttribute('data-motion') !== 'pop-out', os = optionsOf(list), cur = os.indexOf(list.querySelector('[role="option"][data-active]'));
      if (!open) { if (down || up || (enter2 && cb.tagName !== 'BUTTON')) { e.preventDefault(); closePopups(pops.filter(function (p) { return p.contains(cb); })); setPopup(list, true, cb); intoPopup(list); } return; }
      if (down || up || k === 'Home' || k === 'End') { e.preventDefault(); if (os.length) setActive(list, os[k === 'Home' ? 0 : k === 'End' ? os.length - 1 : (cur + (down ? 1 : -1) + os.length) % os.length]); return; }
      if (enter2) { e.preventDefault(); if (cur > -1) { skipClick = Date.now(); os[cur].click(); } else { setPopup(list, false); } return; }
      return; }
    /* меню */
    var menu = top && top.matches(MENU) ? top : null;
    if (menu && (down || up || k === 'Home' || k === 'End') && (menu.contains(act) || act === triggerOf(menu.id))) { var its = itemsOf(menu), at = its.indexOf(act); if (!its.length) return; e.preventDefault();
      its[k === 'Home' ? 0 : k === 'End' ? its.length - 1 : at < 0 ? (down ? 0 : its.length - 1) : (at + (down ? 1 : -1) + its.length) % its.length].focus(); return; }
    /* переключатели и вкладки: стрелки */
    var rt = t.closest && t.closest('[role="radiogroup"] > [role="radio"], [role="tablist"] > [role="tab"]');
    if (rt && (k === 'ArrowRight' || k === 'ArrowLeft' || down || up)) { var role = rt.getAttribute('role'), sib = $$('[role="' + role + '"]', rt.parentElement).filter(function (x) { return !off(x) && visible(x); }), nx = sib[(sib.indexOf(rt) + (k === 'ArrowRight' || down ? 1 : -1) + sib.length) % sib.length];
      if (nx && nx !== rt) { e.preventDefault(); nx.focus(); if (nx.hasAttribute('data-scheme')) nx.click(); else if (role === 'radio') pickRadio(nx); else pickTab(nx); } return; }
    /* строка таблицы и другой не-кнопочный элемент, который открывает окно */
    if (enter2 && t === act && t.matches && t.matches('[data-open], tr[tabindex="0"], [role="button"][tabindex="0"]') && !t.matches('button, a[href], input, textarea, summary')) { e.preventDefault(); t.click(); }
  });

  /* прокрутка и размер окна: привязанные слои идут за своей кнопкой, подсказка прячется */
  var follow = function (e) { hideTip(); var pops = openPopups(); if (!pops.length) return; var t = e && e.target; if (t && t.nodeType === 1 && pops.some(function (p) { return p.contains(t); })) return; pops.forEach(place); };
  window.addEventListener('scroll', follow, true); window.addEventListener('resize', follow);
  /* окно доехало на место — слой, открытый в нём раньше, встаёт заново (пока окно движется, координаты считаются от него) */
  doc.addEventListener('animationend', function (e) { if (e.target.matches && e.target.matches('.of-modal, .of-dialog, .of-drawer')) openPopups().forEach(place); }, true);

  /* для своего скрипта экрана */
  window.ofKit = { open: function (id) { openLayer(byId(id)); }, close: function (id) { closeLayer(byId(id), true); },
    toast: function (id, on) { if (on === false) hideToast(byId(id)); else showToast(byId(id)); },
    popup: function (id, on, trigger) { var el = byId(id); if (!el) return; if (on === undefined) on = el.hidden; if (on) closePopups(openPopups().filter(function (p) { return trigger && p.contains(trigger); })); setPopup(el, !!on, trigger); } };

  function init() { applyTheme(); applySidebar(); $$('[data-indeterminate]').forEach(function (el) { el.indeterminate = true; });
    $$('[role="radiogroup"]').forEach(function (g) { var rs = $$('[role="radio"]', g).filter(function (r) { return r.parentElement === g; }), on = rs.filter(function (r) { return r.getAttribute('aria-checked') === 'true'; })[0] || rs[0];
      rs.forEach(function (r) { r.tabIndex = r === on ? 0 : -1; }); }); /* в группу переключателей Tab заходит один раз, дальше — стрелки */
    recall();
    $$('.of-modal-backdrop').forEach(function (l) { if (!l.hidden) openLayer(l); }); /* окно без hidden открыто сразу */ }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
