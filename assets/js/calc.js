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
      done: 'Готово', doneTitle: 'Закрыть редактор: черновики сохранятся у примера (Esc)',
      ex: { def: 'Пример', parts: 'Части', partsTitle: 'Щелчок по части — вставить её на место курсора; значок рядом — скопировать',
        src: 'Запись', srcLabel: 'Запись выражения: выделите любой кусок, чтобы скопировать или вставить его', copy: 'Копировать', copyTitle: 'Скопировать выражение — или выделенный в записи кусок — в буфер обмена',
        insert: 'Вставить', insertTitle: 'Вставить выражение — или выделенный в записи кусок — на место курсора', copyPart: (t) => 'Скопировать ' + t, insertPart: (t) => 'Вставить ' + t,
        copied: (t) => 'Скопировано: ' + t, inserted: (t) => 'Вставлено: ' + t, fail: 'Браузер не дал скопировать: выделите запись и нажмите Ctrl+C',
        sel: 'Выделено:', selBad: 'выделен не целый кусок выражения — вставится как есть', hide: 'Свернуть пример', show: 'Развернуть пример', region: 'Пример, к которому относится поле' },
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
      done: 'Done', doneTitle: 'Close the editor: drafts stay with the problem (Esc)',
      ex: { def: 'Problem', parts: 'Parts', partsTitle: 'Click a part to insert it at the cursor; the icon next to it copies it',
        src: 'Text', srcLabel: 'The expression as text: select any piece to copy or insert it', copy: 'Copy', copyTitle: 'Copy the expression — or the piece selected in the text — to the clipboard',
        insert: 'Insert', insertTitle: 'Insert the expression — or the piece selected in the text — at the cursor', copyPart: (t) => 'Copy ' + t, insertPart: (t) => 'Insert ' + t,
        copied: (t) => 'Copied: ' + t, inserted: (t) => 'Inserted: ' + t, fail: 'The browser did not allow copying: select the text and press Ctrl+C',
        sel: 'Selected:', selBad: 'not a whole piece of the expression — it will be inserted as is', hide: 'Collapse the problem', show: 'Expand the problem', region: 'The problem this box belongs to' },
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
      done: 'Tayyor', doneTitle: 'Muharrirni yopish: qoralamalar misolda saqlanadi (Esc)',
      ex: { def: 'Misol', parts: 'Qismlar', partsTitle: 'Qism ustiga bosing — kursor turgan joyga qo‘yiladi; yonidagi belgi — nusxa oladi',
        src: 'Yozuv', srcLabel: 'Ifoda yozuvi: nusxa olish yoki qo‘yish uchun istalgan bo‘lagini belgilang', copy: 'Nusxa olish', copyTitle: 'Ifodani — yoki yozuvda belgilangan bo‘lakni — buferga nusxalash',
        insert: 'Qo‘yish', insertTitle: 'Ifodani — yoki yozuvda belgilangan bo‘lakni — kursor turgan joyga qo‘yish', copyPart: (t) => 'Nusxa olish: ' + t, insertPart: (t) => 'Qo‘yish: ' + t,
        copied: (t) => 'Nusxa olindi: ' + t, inserted: (t) => 'Qo‘yildi: ' + t, fail: 'Brauzer nusxa olishga ruxsat bermadi: yozuvni belgilab, Ctrl+C ni bosing',
        sel: 'Belgilangan:', selBad: 'ifodaning butun bo‘lagi emas — shundayligicha qo‘yiladi', hide: 'Misolni yig‘ish', show: 'Misolni ochish', region: 'Maydon tegishli bo‘lgan misol' },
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


  /**
   * Части выражения примера — от целого к внутренним (по слоям): [{text, tex, node}].
   * Скобки не считаются частью (берётся то, что внутри); числа, буквы и константы — тоже: их проще набрать.
   * Одинаковые по записи части — один раз; не больше max. Ответ: {ast, parts} или null, если запись не разобрать.
   */
  function exampleParts(src, vars, decimal, max = 16) {
    const c = MC.expr.compile(String(src == null ? '' : src), vars || []);
    if (!c.ok) return null;
    const out = [];
    const seen = new Set();
    const queue = [c.ast];
    while (queue.length && out.length < max) {
      let n = queue.shift();
      while (n && n.t === 'paren') n = n.a;
      if (!n) continue;
      if (!['num', 'var', 'const'].includes(n.t)) {
        const text = MC.expr.toText(n);
        if (!seen.has(text)) {
          seen.add(text);
          out.push({ text, tex: MC.expr.toTeX(n, decimal), node: n });
        }
      }
      if (n.a) queue.push(n.a);
      if (n.b) queue.push(n.b);
    }
    return { ast: c.ast, parts: out };
  }

  /**
   * TeX выражения, в котором часть target выделена цветом on, а остальное — цветом off (цвета — #rrggbb).
   * Часть заменяется готовым TeX-фрагментом в узле-«букве»: так скобки и знаки вокруг остаются прежними.
   */
  function markTeX(ast, target, decimal, on, off) {
    const hex = (c, d) => (/^#[0-9a-f]{3,8}$/i.test(String(c || '').trim()) ? String(c).trim() : d);
    const mark = { t: 'var', n: '{\\color{' + hex(on, '#3E6AE1') + '}{' + MC.expr.toTeX(target, decimal) + '}}' };
    let hit = false;
    const swap = (n) => {
      if (!n) return n;
      if (n === target) {
        hit = true;
        return mark;
      }
      const o = Object.assign({}, n);
      if (n.a) o.a = swap(n.a);
      if (n.b) o.b = swap(n.b);
      return o;
    };
    const tex = MC.expr.toTeX(swap(ast), decimal);
    return hit ? '{\\color{' + hex(off, '#888888') + '}{' + tex + '}}' : MC.expr.toTeX(ast, decimal);
  }

  /** Скопировать текст: Clipboard API, иначе — через временное поле и execCommand. Ответ — Promise<boolean>. */
  function copyText(text) {
    const doc = root.document;
    const legacy = () => {
      try {
        const ta = doc.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        (doc.querySelector('dialog[open]') || doc.body).append(ta);
        ta.select();
        const ok = doc.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) {
        return false;
      }
    };
    const nav = root.navigator;
    if (nav && nav.clipboard && nav.clipboard.writeText) return nav.clipboard.writeText(text).then(() => true, () => legacy());
    return Promise.resolve(legacy());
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
   *   fmt(число) → строка, fixParens(src) → исправленная формула или null, onApply(text, caret),
   *   example — пример, из которого открыт редактор (см. buildExample): показывается на самом верху окна,
   *   standalone — без поля (кнопка у примера): только черновики, первый — firstDraft, в подвале «Готово»}.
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
    // свой TeX имён поля (eta → η, x0 → x₀): opts.names = {имя: TeX}
    const texOpt = opts.names ? { names: opts.names } : undefined;
    const message = opts.message || ((e) => e.code);
    const coarse = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
    const orig = String(opts.value || '');
    const origSel = [opts.selStart != null ? opts.selStart : orig.length, opts.selEnd != null ? opts.selEnd : orig.length];

    // листы: 0 — само поле, дальше черновики (хранятся у примера)
    // без поля (standalone: редактор открыт кнопкой у примера) — только черновики; первый, если их нет, — запись примера
    const standalone = !!opts.standalone;
    const base = standalone ? 0 : 1;
    const drafts0 = cleanDrafts(opts.drafts);
    if (standalone && !drafts0.length) drafts0.push(String(opts.firstDraft || ''));
    const sheets = (standalone ? [] : [{ text: orig, undo: [], field: true }]).concat(drafts0.map((t) => ({ text: t, undo: [] })));
    const draftName = (k) => L.draft(k - base + 1);
    let dirty = false;
    let cur = 0;
    const point = {};
    vars.forEach((v) => (point[v] = opts.point && opts.point[v] != null ? String(opts.point[v]) : ''));
    let draftTimer = null;
    const saveDrafts = () => {
      dirty = true;
      clearTimeout(draftTimer);
      draftTimer = setTimeout(flushDrafts, 250);
    };
    function flushDrafts() {
      clearTimeout(draftTimer);
      if (!dirty) return;
      if (opts.onDrafts) opts.onDrafts(sheets.slice(base).map((s) => s.text.slice(0, MAX_LEN)));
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

    if (standalone) {
      // без поля: в подвале только «Готово» — черновики сохраняются сами
      applyBtn.replaceChildren(icon('check'), L.done);
      applyBtn.title = L.doneTitle;
      cancelBtn.hidden = true;
      foot.firstChild.hidden = true;
    }
    const body = H('div', { class: 'mc-calc-body' }, screen, atRow, insRow);
    // пример, из которого открыт редактор, — на самом верху: условие, части выражения, запись для выделения
    const exBox = opts.example ? H('section', { class: 'mc-calc-ex', 'aria-label': L.ex.region }) : null;
    dlg.append(H('div', { class: 'mc-calc-in' }, head, exBox, tabs, body, keyArea, foot));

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
        const name = s.field ? L.field : draftName(k);
        const t = H('button', { type: 'button', role: 'tab', class: 'mc-tab' + (s.field ? ' field' : ''), 'aria-selected': String(k === cur), 'data-sheet': String(k) }, name);
        t.addEventListener('click', () => select(k));
        const wrap = H('span', { class: 'mc-tab-w' + (k === cur ? ' on' : '') }, t);
        if (!s.field && !(standalone && sheets.length === 1)) {
          const x = H('button', { type: 'button', class: 'mc-tab-x', title: L.drop + ' — ' + name, 'aria-label': L.drop + ' — ' + name }, icon('close'));
          x.addEventListener('click', () => drop(k));
          wrap.append(x);
        }
        tabs.append(wrap);
      });
      const add = H('button', { type: 'button', class: 'mc-tab-add', title: L.addTitle, 'aria-label': L.add, disabled: sheets.length - base >= MAX_DRAFTS ? true : null }, icon('plus'), H('span', null, L.add));
      add.addEventListener('click', () => {
        if (sheets.length - base >= MAX_DRAFTS) return;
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
      if (k < base || !sheets[k] || sheets.length - base <= (standalone ? 1 : 0)) return;
      dirty = true;
      sheets.splice(k, 1);
      flushDrafts();
      select(cur >= k ? Math.max(0, cur - 1) : cur);
    }

    /* ---- отрисовка ---- */
    const texOf = (src) => {
      const c = MC.expr.compile(src, DRAFT_VARS(vars));
      return c.ok ? c.tex(dec, texOpt) : null;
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
        setMath(show, lhs + c.tex(dec, texOpt), true);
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
      const tex = src && c && c.ok ? c.tex(dec, texOpt) : null;
      if (!src) goEl.replaceChildren(H('span', { class: 'muted' }, '—'));
      else if (tex) setMath(goEl, (opts.lhs ? opts.lhs + ' ' : '') + tex);
      else goEl.replaceChildren(H('code', null, src));
      insertBtn.hidden = standalone || s.field || !orig.trim() || !src;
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
        const b = H('button', { type: 'button', class: 'mc-chip', title: L.insTitle, 'data-sheet': String(k) }, H('span', { class: 'mc-chip-n' }, draftName(k)));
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

    /* ---- пример ---- */
    /**
     * opts.example: {label ('Пример 3'), title, task (текст с $…$), lhs (TeX: f(x)), expr (запись в синтаксисе поля),
     *   vars (переменные записи), tex (TeX условия — если запись не разобрать)}.
     * Части выражения — кнопки: щелчок вставляет часть на место курсора, значок рядом копирует; наведение подсвечивает
     * часть в формуле. Запись — поле только для чтения: выделенный в нём кусок копируется или вставляется кнопками.
     */
    function buildExample(ex) {
      const X = L.ex;
      const exVars = ex.vars && ex.vars.length ? ex.vars : vars;
      const src = String(ex.expr || '').trim();
      const parsed = src ? exampleParts(src, DRAFT_VARS(exVars), dec) : null;
      const text = parsed ? MC.expr.toText(parsed.ast) : src;
      const lhs = ex.lhs ? ex.lhs + ' = ' : '';
      const restTex = parsed ? lhs + MC.expr.toTeX(parsed.ast, dec) : ex.tex || '';
      // свёрнут ли пример — общий выбор для всех примеров; по умолчанию свёрнут только на очень низком экране
      const low = !!(root.matchMedia && root.matchMedia('(max-height: 560px)').matches);
      let folded = !!MC.storage.get('calc-example', low);

      const kicker = H('span', { class: 'mc-calc-ex-k' }, ex.label || X.def);
      const task = H('span', { class: 'mc-calc-ex-task' });
      if (ex.task) {
        task.textContent = ex.task;
        if (MC.math && MC.math.render) MC.math.render(task);
      }
      const mini = H('span', { class: 'mc-calc-ex-mini', 'aria-hidden': 'true' });
      setMath(mini, restTex);
      const fold = H('button', { type: 'button', class: 'icon-btn mc-calc-ex-fold' });
      const formula = H('div', { class: 'mc-calc-ex-f' });
      const colors = () => {
        const cs = root.getComputedStyle(doc.documentElement);
        return [cs.getPropertyValue('--accent'), cs.getPropertyValue('--fg4')];
      };
      let lit; // undefined — формула ещё не нарисована
      function light(node) {
        if (node === lit) return;
        lit = node;
        if (!parsed || !node) return setMath(formula, restTex, true);
        const [on, off] = colors();
        setMath(formula, lhs + markTeX(parsed.ast, node, dec, on, off), true);
      }
      light(null);

      const note = H('div', { class: 'mc-calc-ex-note', role: 'status', 'aria-live': 'polite' });
      let noteTimer = null;
      function say(t, bad) {
        clearTimeout(noteTimer);
        note.textContent = t;
        note.dataset.s = bad ? 'bad' : 'ok';
        noteTimer = setTimeout(() => (note.textContent = ''), 2600);
      }
      const short = (t) => (t.length > 40 ? t.slice(0, 38) + '…' : t);
      function doCopy(t) {
        copyText(t).then((ok) => (ok ? say(X.copied(short(t))) : say(X.fail, true)));
      }
      function doInsert(t) {
        press({ ins: wrapForInsert(t, DRAFT_VARS(exVars)) });
        say(X.inserted(short(t)));
      }

      // части выражения
      const partsRow = H('div', { class: 'mc-calc-ex-parts', role: 'group', 'aria-label': X.parts, title: X.partsTitle });
      if (parsed && parsed.parts.length) {
        partsRow.append(H('span', { class: 'mc-calc-ex-l' }, X.parts));
        const list = H('div', { class: 'mc-calc-ex-list' });
        parsed.parts.forEach((q, k) => {
          const ins = H('button', { type: 'button', class: 'mc-calc-part-i', 'data-part': String(k), title: X.insertPart(q.text), 'aria-label': X.insertPart(q.text) });
          setMath(ins, q.tex);
          const cp = H('button', { type: 'button', class: 'mc-calc-part-c', title: X.copyPart(q.text), 'aria-label': X.copyPart(q.text) }, icon('copy'));
          [ins, cp].forEach((b) => {
            b.addEventListener('mousedown', (e) => e.preventDefault());
            b.addEventListener('mouseenter', () => light(q.node));
            b.addEventListener('focus', () => light(q.node));
            b.addEventListener('mouseleave', () => light(selNode));
            b.addEventListener('blur', () => light(selNode));
          });
          ins.addEventListener('click', () => doInsert(q.text));
          cp.addEventListener('click', () => doCopy(q.text));
          list.append(H('span', { class: 'mc-calc-part' + (k ? '' : ' whole') }, ins, cp));
        });
        partsRow.append(list);
      } else partsRow.hidden = true;

      // запись: выделите кусок — кнопки работают с ним
      const srcIn = H('input', { class: 'mc-calc-ex-src', type: 'text', readonly: '', value: text, autocomplete: 'off', spellcheck: 'false', 'aria-label': X.srcLabel, title: X.srcLabel });
      srcIn.value = text;
      const selOut = H('span', { class: 'mc-calc-ex-sel' });
      // на телефоне у кнопок остаётся только значок (подпись — в aria-label), чтобы пример занимал одну-две строки
      const exBtn = (label, ic, title) => H('button', { type: 'button', class: 'b2 small', title, 'aria-label': label }, icon(ic), H('span', { class: 'mc-calc-ex-bl' }, label));
      const copyBtn = exBtn(X.copy, 'copy', X.copyTitle);
      const insBtn = exBtn(X.insert, 'plus', X.insertTitle);
      copyBtn.classList.add('mc-calc-ex-copy');
      insBtn.classList.add('mc-calc-ex-ins');
      [copyBtn, insBtn].forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
      let selNode = null;
      const picked = () => {
        const a = srcIn.selectionStart;
        const z = srcIn.selectionEnd;
        const t = a != null && z != null && z > a ? srcIn.value.slice(a, z).trim() : '';
        return t || text;
      };
      function syncSel() {
        const a = srcIn.selectionStart;
        const z = srcIn.selectionEnd;
        const t = a != null && z != null && z > a ? srcIn.value.slice(a, z).trim() : '';
        selOut.replaceChildren();
        selNode = null;
        if (t && t !== text) {
          const c = MC.expr.compile(t, DRAFT_VARS(exVars));
          selOut.append(H('span', { class: 'mc-calc-ex-l' }, X.sel), ' ');
          if (c.ok) {
            const f = H('span', { class: 'mc-calc-ex-self' });
            setMath(f, c.tex(dec));
            selOut.append(f);
            const norm = MC.expr.toText(c.ast);
            const hit = parsed && parsed.parts.find((q) => q.text === norm);
            selNode = hit ? hit.node : null;
          } else selOut.append(H('span', { class: 'muted' }, X.selBad));
        }
        light(selNode);
      }
      ['select', 'keyup', 'mouseup', 'touchend'].forEach((ev) => srcIn.addEventListener(ev, syncSel));
      srcIn.addEventListener('blur', () => setTimeout(syncSel, 0));
      srcIn.addEventListener('dblclick', () => {
        srcIn.select();
        syncSel();
      });
      copyBtn.addEventListener('click', () => doCopy(picked()));
      insBtn.addEventListener('click', () => doInsert(picked()));
      const srcRow = H('div', { class: 'mc-calc-ex-srcrow' }, H('span', { class: 'mc-calc-ex-l' }, X.src), srcIn, H('span', { class: 'mc-calc-ex-btns' }, copyBtn, insBtn));
      if (!text) srcRow.hidden = true;

      const detail = H('div', { class: 'mc-calc-ex-body' }, formula, partsRow, srcRow, selOut);
      function setFold(v) {
        folded = v;
        exBox.classList.toggle('folded', v);
        detail.hidden = v;
        fold.replaceChildren(icon(v ? 'expand' : 'shrink'));
        fold.title = v ? X.show : X.hide;
        fold.setAttribute('aria-label', fold.title);
        fold.setAttribute('aria-expanded', String(!v));
      }
      fold.addEventListener('click', () => {
        setFold(!folded);
        MC.storage.set('calc-example', folded);
      });
      exBox.append(H('div', { class: 'mc-calc-ex-head' }, kicker, ex.title ? H('span', { class: 'mc-calc-ex-title' }, ex.title) : null, task, mini, fold), detail, note);
      setFold(folded);
      // тема сменилась — цвета подсветки тоже
      const off = MC.bus.on('themechange', () => {
        const n = lit;
        lit = undefined;
        light(n);
      });
      dlg.addEventListener('close', off);
    }
    if (exBox) buildExample(opts.example);

    /* ---- закрытие ---- */
    let result = null;
    function finish(text, caret) {
      result = { text, caret };
      dlg.close();
    }
    applyBtn.addEventListener('click', () => (standalone ? dlg.close() : finish(sheets[cur].text.trim())));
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
        if (!standalone) applyBtn.click();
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
    if (standalone) input.setSelectionRange(input.value.length, input.value.length);
    else input.setSelectionRange(origSel[0], origSel[1]);
    return {
      dialog: dlg,
      close: () => dlg.close(),
    };
  }

  MC.calc = { open, isOpen: () => !!openDlg, copyText, STR, MAX_DRAFTS, _pure: { edit, pointValue, evaluate, wrapForInsert, cleanDrafts, exampleParts, markTeX, fnKeys, numKeys, LETTER_ROWS, GREEK, GREEK_ROWS, DRAFT_VARS, STR } };
})(typeof window !== 'undefined' ? window : globalThis);
