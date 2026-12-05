/* Редактор формулы: полноэкранное окно с калькуляторной клавиатурой.
   Поле → кнопка рядом с ним → окно: лист «Поле» и черновики (+), большая отрисованная формула, значение в точке,
   клавиатура (цифры и действия, функции), «Применить» — формула уходит в поле, окно закрывается.
   MC.calc.open(opts); чистые функции — MC.calc._pure (проверяются в tests/js/calc.test.js). */
(function (root) {
  'use strict';
  const MC = (root.MC = root.MC || {});

  const STR = {
    ru: {
      title: 'Редактор формулы', close: 'Закрыть без изменений (Esc)', field: 'Поле', draft: (n) => 'Черновик ' + n,
      add: 'Новый черновик', addTitle: 'Новый лист для промежуточной формулы (до 6)', drop: 'Закрыть черновик',
      empty: 'Наберите формулу кнопками ниже или с клавиатуры', inputLabel: 'Формула', fix: (t) => 'Дописать «' + t + '»',
      at: 'Посчитать при', atTitle: 'Значение формулы в точке: можно писать и выражения — pi/4, sqrt(2)',
      need: (v) => 'задайте ' + v, undef: 'в этой точке не определено',
      ins: 'Вставить черновик:', insTitle: 'Вставить на место курсора (в скобках, если нужно)',
      willGo: 'В поле пойдёт:', cancel: 'Отмена', apply: 'Применить', applyTitle: 'Записать формулу в поле и закрыть окно (Enter)',
      insertAt: 'Вставить на место курсора', insertAtTitle: 'Добавить черновик в формулу поля там, где стоял курсор, и закрыть окно',
      pads: 'Клавиатура', padNum: '123', padFn: 'f(x)', padAbc: 'abc', padGreek: 'αβγ', padGreekLabel: 'Греческие буквы', capital: 'заглавная', vars: 'Переменные', shift: 'Заглавные буквы', space: 'Пробел',
      greek: 'альфа бета гамма дельта эпсилон дзета эта тета йота каппа лямбда мю ню кси омикрон пи ро сигма тау ипсилон фи хи пси омега',
      k: { back: 'Стереть', clear: 'Очистить', left: 'Курсор влево', right: 'Курсор вправо', undo: 'Отменить', kbd: 'Клавиатура устройства', sq: 'квадрат', pow: 'степень', inv: 'единица, делённая на', abs: 'модуль', cbrt: 'кубический корень', sqrt: 'квадратный корень', exp: 'e в степени' },
    },
    en: {
      title: 'Formula editor', close: 'Close without changes (Esc)', field: 'Box', draft: (n) => 'Draft ' + n,
      add: 'New draft', addTitle: 'A new sheet for an intermediate formula (up to 6)', drop: 'Close the draft',
      empty: 'Type a formula with the keys below or the keyboard', inputLabel: 'Formula', fix: (t) => 'Add “' + t + '”',
      at: 'Evaluate at', atTitle: 'The value of the formula at a point: expressions work too — pi/4, sqrt(2)',
      need: (v) => 'set ' + v, undef: 'undefined at this point',
      ins: 'Insert a draft:', insTitle: 'Insert at the cursor (in brackets if needed)',
      willGo: 'Goes into the box:', cancel: 'Cancel', apply: 'Apply', applyTitle: 'Write the formula into the box and close (Enter)',
      insertAt: 'Insert at the cursor', insertAtTitle: 'Add the draft to the box formula where the cursor was, and close',
      pads: 'Keypad', padNum: '123', padFn: 'f(x)', padAbc: 'abc', padGreek: 'αβγ', padGreekLabel: 'Greek letters', capital: 'capital', vars: 'Variables', shift: 'Capital letters', space: 'Space',
      greek: 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega',
      k: { back: 'Delete', clear: 'Clear', left: 'Cursor left', right: 'Cursor right', undo: 'Undo', kbd: 'Device keyboard', sq: 'square', pow: 'power', inv: 'one over', abs: 'absolute value', cbrt: 'cube root', sqrt: 'square root', exp: 'e to the power' },
    },
    uz: {
      title: 'Formula muharriri', close: 'O‘zgartirmasdan yopish (Esc)', field: 'Maydon', draft: (n) => 'Qoralama ' + n,
      add: 'Yangi qoralama', addTitle: 'Oraliq formula uchun yangi varaq (6 tagacha)', drop: 'Qoralamani yopish',
      empty: 'Formulani pastdagi tugmalar yoki klaviatura bilan yozing', inputLabel: 'Formula', fix: (t) => '«' + t + '» qo‘shish',
      at: 'Hisoblash:', atTitle: 'Formulaning nuqtadagi qiymati: ifoda ham yozish mumkin — pi/4, sqrt(2)',
      need: (v) => v + ' ni bering', undef: 'bu nuqtada aniqlanmagan',
      ins: 'Qoralamani qo‘yish:', insTitle: 'Kursor turgan joyga qo‘yish (kerak bo‘lsa, qavsda)',
      willGo: 'Maydonga tushadi:', cancel: 'Bekor qilish', apply: 'Qo‘llash', applyTitle: 'Formulani maydonga yozish va oynani yopish (Enter)',
      insertAt: 'Kursor joyiga qo‘yish', insertAtTitle: 'Qoralamani maydon formulasiga kursor turgan joyga qo‘shish va yopish',
      pads: 'Klaviatura', padNum: '123', padFn: 'f(x)', padAbc: 'abc', padGreek: 'αβγ', padGreekLabel: 'Grek harflari', capital: 'bosh harf', vars: 'O‘zgaruvchilar', shift: 'Bosh harflar', space: 'Bo‘sh joy',
      greek: 'alfa beta gamma delta epsilon dzeta eta teta yota kappa lyambda myu nyu ksi omikron pi ro sigma tau ipsilon fi xi psi omega',
      k: { back: 'O‘chirish', clear: 'Tozalash', left: 'Kursor chapga', right: 'Kursor o‘ngga', undo: 'Bekor qilish', kbd: 'Qurilma klaviaturasi', sq: 'kvadrat', pow: 'daraja', inv: 'birni bo‘lish', abs: 'modul', cbrt: 'kub ildiz', sqrt: 'kvadrat ildiz', exp: 'e ning darajasi' },
    },
  };
  const S = (lang) => STR[lang] || STR.ru;
  const GREEK_LIST = 'αβγδεζηθικλμνξοπρστυφχψω'.split('');
  // названия греческих букв: строка из 24 слов → {α: 'альфа', …}
  Object.values(STR).forEach((t) => (t.greek = Object.fromEntries(GREEK_LIST.map((l, i) => [l, t.greek.split(' ')[i]]))));

  const MAX_DRAFTS = 6;
  const MAX_LEN = 400;
  // имена функций, которые «⌫» стирает целиком вместе со скобкой
  const FN_NAMES = new Set(['sin', 'cos', 'tan', 'cot', 'tg', 'ctg', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'arccot', 'arctg', 'sinh', 'cosh', 'tanh', 'exp', 'ln', 'log', 'lg', 'log2', 'sqrt', 'cbrt', 'abs', 'sigma', 'softplus']);

  /* ------------------------------------ чистые функции ----------------------------------- */

  /**
   * Правка текста клавишей. value — текст, [a, z) — выделение, op — {ins: '…'} или
   * 'back' | 'del' | 'left' | 'right' | 'home' | 'end' | 'clear'. Ответ: {value, caret}.
   * Вставка при выделении: функция или «(» оборачивает его (sin → sin(4x)); степень берёт его основанием ((x+1)^2).
   * «⌫» стирает имя функции со скобкой целиком (sin( → ничего) и пустую пару скобок.
   */
  function edit(value, a, z, op) {
    value = String(value == null ? '' : value);
    const n = value.length;
    const clamp = (k) => Math.max(0, Math.min(n, Number.isFinite(k) ? k : n));
    const lo = Math.min(clamp(a), clamp(z));
    const hi = Math.max(clamp(a), clamp(z));
    const sel = value.slice(lo, hi);
    const out = (v, c) => ({ value: v, caret: c });
    if (op && typeof op === 'object' && op.ins != null) {
      const ins = String(op.ins);
      let text = ins;
      let back = 0; // курсор на столько знаков левее конца вставки
      if (/^\^/.test(ins)) {
        const base = sel ? (/^[A-Za-z0-9.,]+$/.test(sel) ? sel : '(' + sel + ')') : '';
        text = base + ins + (/\($/.test(ins) ? ')' : '');
        back = /\($/.test(ins) ? 1 : 0;
      } else if (sel && /\($/.test(ins)) text = ins + sel + ')';
      return out(value.slice(0, lo) + text + value.slice(hi), lo + text.length - back);
    }
    switch (op) {
      case 'back': {
        if (sel) return out(value.slice(0, lo) + value.slice(hi), lo);
        if (!lo) return out(value, 0);
        const before = value.slice(0, lo);
        const m = before.match(/([A-Za-z]+[0-9]?)\($/);
        if (m && FN_NAMES.has(m[1].toLowerCase())) {
          const cut = lo - m[0].length;
          const tail = value[lo] === ')' && !before.slice(cut + m[0].length) ? value.slice(lo + 1) : value.slice(lo);
          return out(value.slice(0, cut) + tail, cut);
        }
        if (value[lo - 1] === '(' && value[lo] === ')') return out(value.slice(0, lo - 1) + value.slice(lo + 1), lo - 1);
        return out(value.slice(0, lo - 1) + value.slice(lo), lo - 1);
      }
      case 'del':
        if (sel) return out(value.slice(0, lo) + value.slice(hi), lo);
        return out(value.slice(0, lo) + value.slice(lo + 1), lo);
      case 'left':
        return out(value, sel ? lo : Math.max(0, lo - 1));
      case 'right':
        return out(value, sel ? hi : Math.min(n, hi + 1));
      case 'home':
        return out(value, 0);
      case 'end':
        return out(value, n);
      case 'clear':
        return out('', 0);
      default:
        return out(value, hi);
    }
  }

  /** Число из поля «x = …»: допускаются выражения без переменных (pi/4, sqrt(2), 0,5). NaN — не число. */
  function pointValue(text) {
    const t = String(text == null ? '' : text).trim();
    if (!t || !MC.expr) return NaN;
    const c = MC.expr.compile(t, []);
    if (!c.ok) return NaN;
    try {
      const v = c.eval({});
      return Number.isFinite(v) ? v : NaN;
    } catch (e) {
      return NaN;
    }
  }

  /**
   * Значение формулы. vars — допустимые переменные, point — {имя: текст или число}.
   * Ответ: {status: 'empty' | 'parse' | 'need' | 'undef' | 'ok', value?, missing?, used?, error?, constant?}.
   */
  function evaluate(src, vars, point) {
    const t = String(src == null ? '' : src).trim();
    if (!t) return { status: 'empty' };
    const c = MC.expr.compile(t, vars || []);
    if (!c.ok) return { status: 'parse', error: c.error };
    const used = (vars || []).filter((v) => c.vars.includes(v));
    const scope = {};
    const missing = [];
    for (const v of used) {
      const raw = point ? point[v] : undefined;
      const x = typeof raw === 'number' ? raw : pointValue(raw);
      if (Number.isFinite(x)) scope[v] = x;
      else missing.push(v);
    }
    const constant = !used.length;
    if (missing.length) return { status: 'need', missing, used, constant };
    let value;
    try {
      value = c.eval(scope);
    } catch (e) {
      value = NaN;
    }
    if (!Number.isFinite(value)) return { status: 'undef', used, constant };
    return { status: 'ok', value, used, constant };
  }

  /** Формула для вставки внутрь другой: сумма, разность или минус впереди — в скобках. */
  function wrapForInsert(src, vars) {
    const t = String(src == null ? '' : src).trim();
    if (!t) return '';
    const c = MC.expr && MC.expr.compile(t, vars || []);
    if (c && c.ok && ['add', 'sub', 'neg'].includes(c.ast.t)) return '(' + t + ')';
    if (c && !c.ok && /[+\-−]/.test(t.replace(/^\(.*\)$/, ''))) return '(' + t + ')';
    return t;
  }

  /** Черновики из хранилища: до 6 строк, каждая до 400 знаков. */
  function cleanDrafts(v) {
    if (!Array.isArray(v)) return [];
    return v.filter((x) => typeof x === 'string').map((x) => x.slice(0, MAX_LEN)).slice(0, MAX_DRAFTS);
  }

  /* -------------------------------------- окно ------------------------------------------ */

  // кнопки клавиатуры: [надпись, действие, класс, подпись для экранного диктора]
  function numKeys(dec, K) {
    return [
      ['7', { ins: '7' }], ['8', { ins: '8' }], ['9', { ins: '9' }], ['÷', { ins: '/' }, 'op'], ['⌫', 'back', 'tool', K.back],
      ['4', { ins: '4' }], ['5', { ins: '5' }], ['6', { ins: '6' }], ['×', { ins: '*' }, 'op'], ['C', 'clear', 'tool', K.clear],
      ['1', { ins: '1' }], ['2', { ins: '2' }], ['3', { ins: '3' }], ['−', { ins: '-' }, 'op'], ['(', { ins: '(' }, 'op'],
      ['0', { ins: '0' }], [dec, { ins: dec }], ['π', { ins: 'pi' }, 'cst'], ['+', { ins: '+' }, 'op'], [')', { ins: ')' }, 'op'],
      ['←', 'left', 'tool', K.left], ['→', 'right', 'tool', K.right], ['e', { ins: 'e' }, 'cst'], ['xⁿ', { ins: '^(' }, 'op', K.pow], ['x²', { ins: '^2' }, 'op', K.sq],
    ];
  }
  // обозначения функций — как принято в языке: tg, ctg, sh в русской и узбекской школе, tan, cot, sinh — в английской
  function fnKeys(K, lang) {
    const en = lang === 'en';
    return [
      ['sin', { ins: 'sin(' }], ['cos', { ins: 'cos(' }], [en ? 'tan' : 'tg', { ins: 'tan(' }], [en ? 'cot' : 'ctg', { ins: 'cot(' }],
      ['arcsin', { ins: 'arcsin(' }], ['arccos', { ins: 'arccos(' }], [en ? 'arctan' : 'arctg', { ins: 'arctan(' }], ['√', { ins: 'sqrt(' }, null, K.sqrt],
      [en ? 'sinh' : 'sh', { ins: 'sinh(' }], [en ? 'cosh' : 'ch', { ins: 'cosh(' }], [en ? 'tanh' : 'th', { ins: 'tanh(' }], ['∛', { ins: 'cbrt(' }, null, K.cbrt],
      ['ln', { ins: 'ln(' }], ['lg', { ins: 'lg(' }], ['eˣ', { ins: 'e^(' }, null, K.exp], ['|x|', { ins: 'abs(' }, null, K.abs],
      ['1/x', { ins: '1/(' }, null, K.inv], ['σ', { ins: 'sigma(' }], ['·', { ins: '*' }], ['↶', 'undo', 'tool', K.undo],
    ];
  }

  /** Буквы латинского алфавита рядами, как на клавиатуре: [[q, w, …], [a, s, …], [z, x, …]] — все 26. */
  const LETTER_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => r.split(''));
  /** Греческий алфавит по порядку: 24 строчные буквы рядами по 8 (заглавные — через ⇧). */
  const GREEK = 'αβγδεζηθικλμνξοπρστυφχψω'.split('');
  const GREEK_ROWS = [GREEK.slice(0, 8), GREEK.slice(8, 16), GREEK.slice(16)];

  /**
   * Переменные черновика: переменные поля и любые одиночные буквы — латинские (кроме e — это константа) и греческие
   * (кроме π — константа — и σ — логистическая функция), строчные и заглавные. Черновик — черновая бумага.
   */
  const FREE_VARS = LETTER_ROWS.flat().filter((l) => l !== 'e').concat(LETTER_ROWS.flat().map((l) => l.toUpperCase()))
    .concat(GREEK.filter((l) => l !== 'π' && l !== 'σ'), GREEK.map((l) => l.toUpperCase()));
  function DRAFT_VARS(vars) {
    return Array.from(new Set((vars || []).concat(FREE_VARS)));
  }

  let openDlg = null;

  /**
   * Открыть редактор.
   * opts: {value, selStart, selEnd, vars, lhs (TeX слева от формулы), label (что за поле), lang, decimal,
   *   drafts (массив строк), onDrafts(drafts), point ({имя: число} — начальная точка), message(error) → текст ошибки,
   *   fmt(число) → строка, fixParens(src) → исправленная формула или null, onApply(text, caret)}.
   */
  function open(opts) {
    const doc = root.document;
    if (openDlg) openDlg.close();
    const H = MC.h;
    const icon = MC.ui.icon;
    const lang = opts.lang || MC.lang || 'ru';
    const L = S(lang);
    const vars = (opts.vars || []).slice();
    // в листе «Поле» — только переменные поля (формула пойдёт туда); в черновике — любые буквы
    const varsOf = (sheet) => (sheet && sheet.field ? vars : DRAFT_VARS(vars));
    const dec = opts.decimal === '.' || lang === 'en' ? '.' : ',';
    const fmt = opts.fmt || ((v) => String(+v.toFixed(6)));
    const message = opts.message || ((e) => e.code);
    const coarse = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
    const orig = String(opts.value || '');
    const origSel = [opts.selStart != null ? opts.selStart : orig.length, opts.selEnd != null ? opts.selEnd : orig.length];

    // листы: 0 — само поле, дальше черновики (хранятся у примера)
    const sheets = [{ text: orig, undo: [], field: true }].concat(cleanDrafts(opts.drafts).map((t) => ({ text: t, undo: [] })));
    let cur = 0;
    const point = {};
    vars.forEach((v) => (point[v] = opts.point && opts.point[v] != null ? String(opts.point[v]) : ''));
    let draftTimer = null;
    const saveDrafts = () => {
      clearTimeout(draftTimer);
      draftTimer = setTimeout(flushDrafts, 250);
    };
    function flushDrafts() {
      clearTimeout(draftTimer);
      if (opts.onDrafts) opts.onDrafts(sheets.slice(1).map((s) => s.text.slice(0, MAX_LEN)));
    }

    /* ---- разметка ---- */
    const dlg = H('dialog', { class: 'mc-calc', 'aria-label': L.title });
    const closeBtn = H('button', { type: 'button', class: 'icon-btn mc-calc-x', title: L.close, 'aria-label': L.close }, icon('close'));
    const forEl = H('span', { class: 'mc-calc-for' });
    if (opts.label) forEl.textContent = opts.label;
    const head = H('header', { class: 'mc-calc-head' }, H('h2', null, L.title), forEl, closeBtn);

    const tabs = H('div', { class: 'mc-calc-tabs', role: 'tablist', 'aria-label': L.title });
    const show = H('div', { class: 'mc-calc-show', 'aria-live': 'polite' });
    const msg = H('div', { class: 'mc-calc-msg' });
    const input = H('input', { class: 'mc-calc-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: String(MAX_LEN), 'aria-label': L.inputLabel, placeholder: L.empty });
    const kbd = coarse ? H('button', { type: 'button', class: 'icon-btn mc-calc-kbd', title: L.k.kbd, 'aria-label': L.k.kbd, 'aria-pressed': 'false' }, icon('keyboard')) : null;
    if (coarse) input.inputMode = 'none';
    // отмена — рядом со строкой ввода, видна на любой странице клавиатуры
    const undoBtn = H('button', { type: 'button', class: 'icon-btn mc-calc-undo', title: L.k.undo + ' (Ctrl+Z)', 'aria-label': L.k.undo }, icon('undo'));
    const screen = H('section', { class: 'mc-calc-screen' }, show, msg, H('div', { class: 'mc-calc-line' }, input, undoBtn, kbd));

    const atRow = H('div', { class: 'mc-calc-at', title: L.atTitle });
    const insRow = H('div', { class: 'mc-calc-ins' });

    const varRow = H('div', { class: 'mc-calc-vars', role: 'group', 'aria-label': L.vars });
    const padSeg = H('div', { class: 'mc-calc-seg', role: 'tablist', 'aria-label': L.pads });
    const padNum = H('div', { class: 'mc-calc-pad num', role: 'group', 'aria-label': L.padNum });
    const padFn = H('div', { class: 'mc-calc-pad fn', role: 'group', 'aria-label': L.padFn });
    const padAbc = H('div', { class: 'mc-calc-pad abc', role: 'group', 'aria-label': L.padAbc });
    // на широком экране цифры видны всегда, слева — функции или буквы; на телефоне — одна из трёх страниц
    const wide = !(root.matchMedia && root.matchMedia('(max-width: 720px)').matches);
    const padGreek = H('div', { class: 'mc-calc-pad gr', role: 'group', 'aria-label': L.padGreekLabel });
    const pads = H('div', { class: 'mc-calc-pads show-' + (wide ? 'fn' : 'num') }, padFn, padAbc, padGreek, padNum);
    const keyArea = H('div', { class: 'mc-calc-keys' }, H('div', { class: 'mc-calc-keybar' }, varRow, padSeg), pads);

    const goEl = H('span', { class: 'mc-calc-go' });
    const cancelBtn = MC.ui.button(L.cancel, { small: true });
    const insertBtn = MC.ui.button(L.insertAt, { small: true, icon: 'plus', title: L.insertAtTitle });
    const applyBtn = MC.ui.button(L.apply, { kind: 'primary', small: true, icon: 'check', title: L.applyTitle });
    const foot = H('footer', { class: 'mc-calc-foot' }, H('div', { class: 'mc-calc-will' }, H('span', { class: 'mc-calc-will-l' }, L.willGo), goEl), H('div', { class: 'mc-calc-btns' }, cancelBtn, insertBtn, applyBtn));

    const body = H('div', { class: 'mc-calc-body' }, screen, atRow, insRow);
    dlg.append(H('div', { class: 'mc-calc-in' }, head, tabs, body, keyArea, foot));

    /* ---- клавиши ---- */
    function key(label, act, cls, aria) {
      const b = H('button', { type: 'button', class: 'mc-key' + (cls ? ' ' + cls : ''), tabindex: '-1', 'data-k': label, title: aria || null, 'aria-label': aria || null }, label);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => press(act));
      return b;
    }
    numKeys(dec, L.k).forEach(([l, a, c, t]) => padNum.append(key(l, a, c, t)));
    fnKeys(L.k, lang).forEach(([l, a, c, t]) => padFn.append(key(l, a, c || 'fn', t)));
    vars.forEach((v) => varRow.append(key(v, { ins: v }, 'var')));
    /**
     * Страница букв: ряды, ⇧ — заглавные (у каждой страницы своя), ⌫; у латиницы — пробел (x sin x).
     * id — префикс data-k («abc», «gr»), names — подписи букв для подсказки и диктора.
     */
    function letterPad(pad, rows, id, names) {
      let upper = false;
      const btns = [];
      const label = (l) => (upper ? l.toUpperCase() : l);
      const title = (l) => (names ? names[l] + (upper ? ' (' + L.capital + ')' : '') : null);
      rows.forEach((row, r) => {
        const line = H('div', { class: 'mc-calc-row r' + r });
        const last = r === rows.length - 1;
        if (last) {
          const sh = H('button', { type: 'button', class: 'mc-key tool shift', tabindex: '-1', 'data-k': id + '-shift', title: L.shift, 'aria-label': L.shift, 'aria-pressed': 'false' }, '⇧');
          sh.addEventListener('mousedown', (e) => e.preventDefault());
          sh.addEventListener('click', () => {
            upper = !upper;
            sh.setAttribute('aria-pressed', String(upper));
            btns.forEach((b) => {
              b.textContent = label(b.dataset.l);
              if (names) {
                b.title = title(b.dataset.l);
                b.setAttribute('aria-label', b.title);
              }
            });
          });
          line.append(sh);
        }
        row.forEach((l) => {
          const b = H('button', { type: 'button', class: 'mc-key let', tabindex: '-1', 'data-k': id + '-' + l, 'data-l': l, title: title(l), 'aria-label': title(l) }, l);
          b.addEventListener('mousedown', (e) => e.preventDefault());
          b.addEventListener('click', () => press({ ins: label(l) }));
          btns.push(b);
          line.append(b);
        });
        if (last) {
          const bk = key('⌫', 'back', 'tool back', L.k.back);
          bk.dataset.k = id + '-back';
          line.append(bk);
        }
        pad.append(line);
      });
    }
    letterPad(padAbc, LETTER_ROWS, 'abc', null);
    padAbc.append(H('div', { class: 'mc-calc-row r3' }, key(L.space, { ins: ' ' }, 'tool space', L.space)));
    letterPad(padGreek, GREEK_ROWS, 'gr', L.greek);
    [['num', L.padNum], ['fn', L.padFn], ['abc', L.padAbc], ['greek', L.padGreek]].forEach(([k, label]) => {
      const b = H('button', { type: 'button', role: 'tab', 'aria-selected': String(pads.classList.contains('show-' + k)), 'data-pad': k }, label);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => {
        pads.className = 'mc-calc-pads show-' + k;
        padSeg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      });
      padSeg.append(b);
    });

    /* ---- правка ---- */
    let lastPush = 0;
    function pushUndo(force) {
      const s = sheets[cur];
      const now = Date.now();
      if (!force && now - lastPush < 700) return;
      lastPush = now;
      if (s.undo[s.undo.length - 1] !== s.text) s.undo.push(s.text);
      if (s.undo.length > 60) s.undo.shift();
    }
    function press(act) {
      const s = sheets[cur];
      if (act === 'undo') {
        if (!s.undo.length) return;
        s.text = s.undo.pop();
        input.value = s.text;
        input.setSelectionRange(s.text.length, s.text.length);
        lastPush = 0;
        return changed();
      }
      const a = input.selectionStart != null ? input.selectionStart : input.value.length;
      const z = input.selectionEnd != null ? input.selectionEnd : a;
      const r = edit(input.value, a, z, act);
      if (r.value !== input.value) pushUndo(true);
      input.value = r.value.slice(0, MAX_LEN);
      input.focus({ preventScroll: true });
      input.setSelectionRange(Math.min(r.caret, input.value.length), Math.min(r.caret, input.value.length));
      if (r.value !== s.text) changed();
    }
    input.addEventListener('input', () => {
      pushUndo(false);
      changed();
    });
    function changed() {
      const s = sheets[cur];
      s.text = input.value;
      if (!s.field) saveDrafts();
      render();
    }

    /* ---- листы ---- */
    function renderTabs() {
      tabs.replaceChildren();
      sheets.forEach((s, k) => {
        const name = s.field ? L.field : L.draft(k);
        const t = H('button', { type: 'button', role: 'tab', class: 'mc-tab' + (s.field ? ' field' : ''), 'aria-selected': String(k === cur), 'data-sheet': String(k) }, name);
        t.addEventListener('click', () => select(k));
        const wrap = H('span', { class: 'mc-tab-w' + (k === cur ? ' on' : '') }, t);
        if (!s.field) {
          const x = H('button', { type: 'button', class: 'mc-tab-x', title: L.drop + ' — ' + name, 'aria-label': L.drop + ' — ' + name }, icon('close'));
          x.addEventListener('click', () => drop(k));
          wrap.append(x);
        }
        tabs.append(wrap);
      });
      const add = H('button', { type: 'button', class: 'mc-tab-add', title: L.addTitle, 'aria-label': L.add, disabled: sheets.length > MAX_DRAFTS ? true : null }, icon('plus'), H('span', null, L.add));
      add.addEventListener('click', () => {
        if (sheets.length > MAX_DRAFTS) return;
        sheets.push({ text: '', undo: [] });
        saveDrafts();
        select(sheets.length - 1);
      });
      tabs.append(add);
    }
    function select(k) {
      cur = Math.max(0, Math.min(sheets.length - 1, k));
      input.value = sheets[cur].text;
      renderTabs();
      render();
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
    }
    function drop(k) {
      if (!k || !sheets[k]) return;
      sheets.splice(k, 1);
      flushDrafts();
      select(cur >= k ? cur - 1 : cur);
    }

    /* ---- отрисовка ---- */
    const texOf = (src) => {
      const c = MC.expr.compile(src, DRAFT_VARS(vars));
      return c.ok ? c.tex(dec) : null;
    };
    function setMath(el, tex, display) {
      if (MC.math && MC.math.set) MC.math.set(el, tex, display);
      else el.textContent = tex;
    }
    function render() {
      const s = sheets[cur];
      const src = s.text.trim();
      const lhs = s.field && opts.lhs ? opts.lhs + ' ' : '';
      const c = src ? MC.expr.compile(src, varsOf(sheets[cur])) : null;
      // экран: формула как в тетради
      if (!src) {
        show.replaceChildren(H('span', { class: 'mc-calc-ph' }, L.empty));
        show.dataset.s = 'empty';
      } else if (c.ok) {
        setMath(show, lhs + c.tex(dec), true);
        show.dataset.s = 'ok';
      } else {
        show.replaceChildren(H('code', null, src));
        show.dataset.s = 'bad';
      }
      // строка под экраном: ошибка с «Дописать «)»» или значение числа
      msg.replaceChildren();
      msg.dataset.s = '';
      if (c && !c.ok) {
        msg.dataset.s = 'bad';
        msg.append(H('span', null, message(c.error)));
        const fixed = c.error.code === 'paren' && opts.fixParens ? opts.fixParens(src) : null;
        if (fixed) {
          const fb = H('button', { type: 'button', class: 'tr-link small mc-calc-fix' }, L.fix(fixed.slice(src.length)));
          fb.addEventListener('mousedown', (e) => e.preventDefault());
          fb.addEventListener('click', () => {
            pushUndo(true);
            input.value = fixed;
            input.setSelectionRange(fixed.length, fixed.length);
            changed();
          });
          msg.append(' ', fb);
        }
      }
      renderAt(c);
      renderIns();
      // подвал: что уйдёт в поле
      const tex = src && c && c.ok ? c.tex(dec) : null;
      if (!src) goEl.replaceChildren(H('span', { class: 'muted' }, '—'));
      else if (tex) setMath(goEl, (opts.lhs ? opts.lhs + ' ' : '') + tex);
      else goEl.replaceChildren(H('code', null, src));
      insertBtn.hidden = s.field || !orig.trim() || !src;
      undoBtn.disabled = !s.undo.length;
    }
    function renderAt(c) {
      atRow.replaceChildren();
      atRow.hidden = true;
      if (!c || !c.ok) return;
      const src = sheets[cur].text;
      const r = evaluate(src, varsOf(sheets[cur]), point);
      const res = H('span', { class: 'mc-calc-res', 'data-s': r.status });
      if (r.status === 'ok') res.textContent = (Math.abs(r.value - Number(r.value.toFixed(6))) < 1e-12 ? '= ' : '≈ ') + fmt(r.value);
      else if (r.status === 'undef') res.textContent = L.undef;
      else if (r.status === 'need') res.textContent = L.need(r.missing.join(', '));
      // одно число без действий — значение не нужно
      const a = c.ast.t === 'neg' ? c.ast.a : c.ast;
      if (r.constant && a.t === 'num') return;
      atRow.hidden = false;
      if (r.used && r.used.length) {
        atRow.append(H('span', { class: 'mc-calc-at-l' }, L.at));
        r.used.forEach((v) => {
          const f = H('input', { class: 'mc-calc-pt', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', 'aria-label': v, value: point[v] || '', 'data-var': v, size: '6' });
          f.addEventListener('input', () => {
            point[v] = f.value;
            const rr = evaluate(sheets[cur].text, varsOf(sheets[cur]), point);
            res.dataset.s = rr.status;
            res.textContent = rr.status === 'ok' ? (Math.abs(rr.value - Number(rr.value.toFixed(6))) < 1e-12 ? '= ' : '≈ ') + fmt(rr.value) : rr.status === 'undef' ? L.undef : rr.status === 'need' ? L.need(rr.missing.join(', ')) : '';
          });
          f.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              input.focus();
            }
          });
          atRow.append(H('label', { class: 'mc-calc-pv' }, H('i', null, v), ' = ', f));
        });
      }
      atRow.append(res);
    }
    function renderIns() {
      insRow.replaceChildren();
      const others = sheets.map((s, k) => ({ s, k })).filter(({ s, k }) => k !== cur && !s.field && s.text.trim());
      insRow.hidden = !others.length;
      if (!others.length) return;
      insRow.append(H('span', { class: 'mc-calc-ins-l' }, L.ins));
      others.forEach(({ s, k }) => {
        const b = H('button', { type: 'button', class: 'mc-chip', title: L.insTitle, 'data-sheet': String(k) }, H('span', { class: 'mc-chip-n' }, L.draft(k)));
        const tex = texOf(s.text.trim());
        const f = H('span', { class: 'mc-chip-f' });
        if (tex) setMath(f, tex);
        else f.textContent = s.text.trim();
        b.append(f);
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', () => press({ ins: wrapForInsert(s.text, DRAFT_VARS(vars)) }));
        insRow.append(b);
      });
    }

    /* ---- закрытие ---- */
    let result = null;
    function finish(text, caret) {
      result = { text, caret };
      dlg.close();
    }
    applyBtn.addEventListener('click', () => finish(sheets[cur].text.trim()));
    insertBtn.addEventListener('click', () => {
      const r = edit(orig, origSel[0], origSel[1], { ins: wrapForInsert(sheets[cur].text, DRAFT_VARS(vars)) });
      finish(r.value, r.caret);
    });
    undoBtn.addEventListener('mousedown', (e) => e.preventDefault());
    undoBtn.addEventListener('click', () => press('undo'));
    cancelBtn.addEventListener('click', () => dlg.close());
    closeBtn.addEventListener('click', () => dlg.close());
    if (kbd) {
      kbd.addEventListener('click', () => {
        const on = input.inputMode === 'none';
        input.inputMode = on ? 'text' : 'none';
        kbd.setAttribute('aria-pressed', String(on));
        input.blur();
        input.focus();
      });
    }
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyBtn.click();
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'я' || e.code === 'KeyZ')) {
        e.preventDefault();
        press('undo');
      }
    });
    dlg.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        applyBtn.click();
      }
    });
    dlg.addEventListener('close', () => {
      flushDrafts();
      doc.documentElement.classList.remove('mc-calc-open');
      dlg.remove();
      if (openDlg === dlg) openDlg = null;
      if (result && opts.onApply) opts.onApply(result.text, result.caret);
      else if (opts.onCancel) opts.onCancel();
    });

    doc.body.append(dlg);
    doc.documentElement.classList.add('mc-calc-open');
    openDlg = dlg;
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute('open', '');
    input.value = sheets[0].text;
    renderTabs();
    render();
    input.focus({ preventScroll: true });
    input.setSelectionRange(origSel[0], origSel[1]);
    return {
      dialog: dlg,
      close: () => dlg.close(),
    };
  }

  MC.calc = { open, isOpen: () => !!openDlg, STR, MAX_DRAFTS, _pure: { edit, pointValue, evaluate, wrapForInsert, cleanDrafts, fnKeys, numKeys, LETTER_ROWS, GREEK, GREEK_ROWS, DRAFT_VARS, STR } };
})(typeof window !== 'undefined' ? window : globalThis);
