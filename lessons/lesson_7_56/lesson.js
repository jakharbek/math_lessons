/* Урок 7.56 «Целые систематические числа» (Куликов, гл. 11, § 4).
 * Рисунок 1 — сложение и вычитание «столбиком» в системе с основанием g по разрядам (переносы и займы).
 * Рисунок 2 — перевод числа в g-ичную систему делением с остатком по шагам. */
(function () {
  'use strict';
  const F = MC.fig;
  const S = MC.svg;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Сложение и вычитание «столбиком» в системе с основанием $g$',
      t2: 'Перевод числа в $g$-ичную систему делением с остатком',
      example: 'Пример',
      step: 'Шаг',
      reset: 'Заново',
      base: 'основание $g$',
      done: 'сделано разрядов',
      check: 'результат в десятичной',
      number: 'число $a$ (десятичное)',
      target: 'основание $g$',
      digits: 'цифры, найденные до сих пор',
      quotient: 'текущее частное',
      aria1: 'Запись столбиком: переносы, слагаемые, черта, результат',
      aria2: 'Таблица делений с остатком',
      carry: 'перенос',
      borrow: 'заём',
      start1: (op) => 'Исходные данные: два числа записаны одно под другим, разряды выровнены по правому краю. Нажмите «Шаг» — ' + (op === '+' ? 'сложим' : 'вычтем') + ' единицы, затем следующий разряд.',
      addStep: (k, x, y, c, s, g, d, nc) => 'Разряд ' + k + ': ' + x + ' + ' + y + (c ? ' + перенос ' + c : '') + ' = ' + s + (s >= g ? ' ⩾ ' + g + ' — пишем ' + s + ' − ' + g + ' = ' + d + ' и переносим 1 в следующий разряд.' : ' < ' + g + ' — пишем ' + d + ', переноса нет.'),
      addLast: (c) => c ? ' Разряды кончились, остался перенос 1 — он становится новой старшей цифрой.' : '',
      subStep: (k, x, b, y, g, d, nb) => 'Разряд ' + k + ': ' + x + (b ? ' − заём 1' : '') + ' − ' + y + (nb ? ' < 0 — занимаем единицу старшего разряда (она равна ' + g + ' единицам этого): ' + (x - b) + ' + ' + g + ' − ' + y + ' = ' + d + '.' : ' = ' + d + ', заём не нужен.'),
      finish: (a, b, op, r) => ' Готово. Проверка в десятичной системе: ' + a + ' ' + op + ' ' + b + ' = ' + r + '.',
      start2: (a, g) => 'Исходные данные: число ' + a + ' и основание ' + g + '. Нажмите «Шаг» — разделим ' + a + ' на ' + g + ' с остатком.',
      divStep: (q, g, q2, r, k) => q + ' = ' + g + ' · ' + q2 + ' + ' + r + ': остаток ' + r + ' — цифра разряда ' + k + ' (множитель при $g^' + k + '$). ',
      next: (q) => 'Дальше делим частное ' + q + '.',
      stop: (a, g, w) => 'Частное стало равно 0 — процесс окончен. Цифры читаются снизу вверх: ' + a + ' = (' + w + ')' + '_' + g + '. Остановка — по нулевому частному, а не по нулевому остатку: нулевой остаток может встретиться и раньше.',
      zeroEarly: ' Остаток 0, но частное ещё не 0 — останавливаться рано (см. разбор № 39).',
      letters: ' Цифры больше девяти записаны буквами: A = 10, B = 11, …, F = 15.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Column addition and subtraction in base $g$',
      t2: 'Converting a number to base $g$ by division with remainder',
      example: 'Example',
      step: 'Step',
      reset: 'Reset',
      base: 'base $g$',
      done: 'digits done',
      check: 'result in decimal',
      number: 'number $a$ (decimal)',
      target: 'base $g$',
      digits: 'digits found so far',
      quotient: 'current quotient',
      aria1: 'Column layout: carries, operands, rule, result',
      aria2: 'Table of divisions with remainder',
      carry: 'carry',
      borrow: 'borrow',
      start1: (op) => 'Initial data: the two numbers are written one under the other, aligned on the right. Press “Step” to ' + (op === '+' ? 'add' : 'subtract') + ' the units, then the next place.',
      addStep: (k, x, y, c, s, g, d, nc) => 'Place ' + k + ': ' + x + ' + ' + y + (c ? ' + carry ' + c : '') + ' = ' + s + (s >= g ? ' ≥ ' + g + ' — write ' + s + ' − ' + g + ' = ' + d + ' and carry 1.' : ' < ' + g + ' — write ' + d + ', no carry.'),
      addLast: (c) => c ? ' No places left, the carry 1 becomes the new leading digit.' : '',
      subStep: (k, x, b, y, g, d, nb) => 'Place ' + k + ': ' + x + (b ? ' − borrow 1' : '') + ' − ' + y + (nb ? ' < 0 — borrow one unit of the next place (worth ' + g + ' here): ' + (x - b) + ' + ' + g + ' − ' + y + ' = ' + d + '.' : ' = ' + d + ', no borrow.'),
      finish: (a, b, op, r) => ' Done. Decimal check: ' + a + ' ' + op + ' ' + b + ' = ' + r + '.',
      start2: (a, g) => 'Initial data: the number ' + a + ' and the base ' + g + '. Press “Step” to divide ' + a + ' by ' + g + ' with remainder.',
      divStep: (q, g, q2, r, k) => q + ' = ' + g + ' · ' + q2 + ' + ' + r + ': the remainder ' + r + ' is digit ' + k + ' (coefficient of $g^' + k + '$). ',
      next: (q) => 'Next we divide the quotient ' + q + '.',
      stop: (a, g, w) => 'The quotient is 0 — we stop. Read the digits bottom-up: ' + a + ' = (' + w + ')_' + g + '. Stop on a zero quotient, not on a zero remainder: a zero remainder may come earlier.',
      zeroEarly: ' The remainder is 0 but the quotient is not — too early to stop.',
      letters: ' Digits above nine are letters: A = 10, B = 11, …, F = 15.',
    },
    uz: {
      fig: (n) => (n + '-rasm'),
      t1: '$g$ asosli sistemada «ustun» usulida qo‘shish va ayirish',
      t2: 'Sonni qoldiqli bo‘lish yordamida $g$ asosli sistemaga o‘tkazish',
      example: 'Misol',
      step: 'Qadam',
      reset: 'Qaytadan',
      base: 'asos $g$',
      done: 'bajarilgan xonalar',
      check: 'natija o‘nlik sistemada',
      number: '$a$ son (o‘nlik)',
      target: 'asos $g$',
      digits: 'topilgan raqamlar',
      quotient: 'joriy bo‘linma',
      aria1: 'Ustun yozuvi: o‘tkazishlar, qo‘shiluvchilar, chiziq, natija',
      aria2: 'Qoldiqli bo‘lishlar jadvali',
      carry: 'o‘tkazish',
      borrow: 'qarz',
      start1: (op) => 'Boshlang‘ich ma’lumot: ikki son biri ikkinchisi ostiga yozilgan, xonalar o‘ng chetdan tekislangan. «Qadam»ni bosing — avval birlar ' + (op === '+' ? 'qo‘shiladi' : 'ayiriladi') + ', keyin keyingi xona.',
      addStep: (k, x, y, c, s, g, d, nc) => k + '-xona: ' + x + ' + ' + y + (c ? ' + o‘tkazish ' + c : '') + ' = ' + s + (s >= g ? ' ≥ ' + g + ' — ' + s + ' − ' + g + ' = ' + d + ' yoziladi, keyingi xonaga 1 o‘tkaziladi.' : ' < ' + g + ' — ' + d + ' yoziladi, o‘tkazish yo‘q.'),
      addLast: (c) => c ? ' Xonalar tugadi, o‘tkazilgan 1 yangi eng katta xona raqami bo‘ladi.' : '',
      subStep: (k, x, b, y, g, d, nb) => k + '-xona: ' + x + (b ? ' − qarz 1' : '') + ' − ' + y + (nb ? ' < 0 — katta xonadan bir birlik qarz olinadi (bu xonada u ' + g + ' ga teng): ' + (x - b) + ' + ' + g + ' − ' + y + ' = ' + d + '.' : ' = ' + d + ', qarz kerak emas.'),
      finish: (a, b, op, r) => ' Tayyor. O‘nlik sistemada tekshirish: ' + a + ' ' + op + ' ' + b + ' = ' + r + '.',
      start2: (a, g) => 'Boshlang‘ich ma’lumot: ' + a + ' soni va ' + g + ' asos. «Qadam»ni bosing — ' + a + ' ni ' + g + ' ga qoldiqli bo‘lamiz.',
      divStep: (q, g, q2, r, k) => q + ' = ' + g + ' · ' + q2 + ' + ' + r + ': ' + r + ' qoldiq — ' + k + '-xona raqami ($g^' + k + '$ koeffitsiyenti). ',
      next: (q) => 'Endi ' + q + ' bo‘linmani bo‘lamiz.',
      stop: (a, g, w) => 'Bo‘linma 0 ga teng — jarayon tugadi. Raqamlar pastdan yuqoriga o‘qiladi: ' + a + ' = (' + w + ')_' + g + '. To‘xtash nol bo‘linmada, nol qoldiqda emas: nol qoldiq oldinroq ham uchrashi mumkin.',
      zeroEarly: ' Qoldiq 0, lekin bo‘linma hali 0 emas — to‘xtashga erta (№ 39 tahliliga qarang).',
      letters: ' To‘qqizdan katta raqamlar harflar bilan yozilgan: A = 10, B = 11, …, F = 15.',
    },
  });

  const DIG = '0123456789ABCDEF';
  const word = (n, g) => {
    if (n === 0) return '0';
    let s = '';
    while (n > 0) {
      s = DIG[n % g] + s;
      n = Math.floor(n / g);
    }
    return s;
  };
  const val = (s, g) => s.split('').reduce((acc, ch) => acc * g + DIG.indexOf(ch), 0);

  /* ------------------- Рисунок 1: столбик ------------------- */
  const EX = {
    a6: { a: '4253', b: '2542', g: 6, op: '+', label: '$(4253)_6 + (2542)_6$' },
    a2: { a: '10011', b: '11001', g: 2, op: '+', label: '$(10011)_2 + (11001)_2$' },
    s5: { a: '42044', b: '23141', g: 5, op: '−', label: '$(42044)_5 - (23141)_5$' },
    a7: { a: '6543', b: '5666', g: 7, op: '+', label: '$(6543)_7 + (5666)_7$' },
    s2: { a: '100000', b: '1011', g: 2, op: '−', label: '$(100000)_2 - (1011)_2$' },
  };

  /** Все шаги столбика: по разрядам справа налево. */
  function columnSteps(E) {
    const A = E.a.split('').reverse().map((c) => DIG.indexOf(c));
    const B = E.b.split('').reverse().map((c) => DIG.indexOf(c));
    const L = Math.max(A.length, B.length);
    const steps = [];
    let c = 0;
    for (let k = 0; k < L; k++) {
      const x = A[k] || 0;
      const y = B[k] || 0;
      if (E.op === '+') {
        const s = x + y + c;
        steps.push({ k, x, y, c, s, d: s % E.g, nc: s >= E.g ? 1 : 0 });
        c = s >= E.g ? 1 : 0;
      } else {
        const t = x - c - y;
        const nb = t < 0 ? 1 : 0;
        steps.push({ k, x, y, c, d: t + nb * E.g, nc: nb });
        c = nb;
      }
    }
    return { steps, L, carryOut: E.op === '+' ? c : 0 };
  }

  MC.widget('column-add', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { key: cfg.example || 'a6', n: 0 };
    const seg = F.seg(Object.keys(EX).map((k) => ({ value: k, label: EX[k].label })), st.key, (v) => {
      st.key = v;
      st.n = 0;
      draw();
    }, T.example);
    const bStep = F.button('step', T.step, () => {
      const { steps } = columnSteps(EX[st.key]);
      if (st.n < steps.length) st.n++;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      st.n = 0;
      draw();
    });
    fig.controls.append(H('div', { class: 'ctl' }, H('span', null, T.example), seg.el), H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.base },
      { key: 'n', label: T.done },
      { key: 'chk', label: T.check },
    ]);
    let svg = null;

    function draw() {
      const E = EX[st.key];
      const { steps, L, carryOut } = columnSteps(E);
      const done = st.n >= steps.length;
      const cols = L + 2; // знак + запасной разряд + L разрядов
      const C = 40;
      const top = 34;
      const W = C * cols + 8;
      const Hh = top + C * 3 + 18;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl cayley', viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': T.aria1 });
      svg.style.maxWidth = Math.max(W * 1.2, 280) + 'px';
      const xOf = (k) => 4 + C * (cols - 1 - k) + C / 2; // k — номер разряда справа
      const txt = (x, y, s, style) => {
        const n = S('text', { class: 'cv', x, y }, s);
        if (style) n.setAttribute('style', style);
        svg.appendChild(n);
      };
      // подсветка текущего (только что сделанного) разряда
      if (st.n > 0) {
        const k = st.n - 1;
        svg.appendChild(S('rect', { x: xOf(k) - C / 2 + 2, y: 2, width: C - 4, height: Hh - 4, rx: 4, style: 'fill: var(--accent-soft)' }));
      }
      // строка переносов / займов
      for (let i = 0; i < st.n; i++) {
        const s = steps[i];
        if (s.nc && i + 1 < L + 1) txt(xOf(i + 1), 16, E.op === '+' ? '+1' : '−1', 'fill: var(--warm); font-size: 14px');
      }
      const rowA = E.a.split('').reverse();
      const rowB = E.b.split('').reverse();
      rowA.forEach((ch, k) => txt(xOf(k), top + C / 2, ch));
      rowB.forEach((ch, k) => txt(xOf(k), top + C * 1.5, ch));
      txt(4 + C / 2, top + C, E.op === '+' ? '+' : '−');
      svg.appendChild(S('line', { x1: 4 + 6, x2: W - 6, y1: top + C * 2 + 2, y2: top + C * 2 + 2, style: 'stroke: var(--fg); stroke-width: 1.5' }));
      for (let i = 0; i < st.n; i++) txt(xOf(i), top + C * 2.5 + 4, DIG[steps[i].d], 'fill: var(--accent)');
      if (done && carryOut) txt(xOf(L), top + C * 2.5 + 4, '1', 'fill: var(--accent)');
      fig.plot.appendChild(svg);

      ro.set('g', String(E.g));
      ro.set('n', st.n + ' / ' + steps.length, done ? 'accent' : '');
      const va = val(E.a, E.g);
      const vb = val(E.b, E.g);
      const vr = E.op === '+' ? va + vb : va - vb;
      ro.set('chk', done ? String(vr) : '—', done ? 'accent' : '');
      let msg;
      if (st.n === 0) msg = T.start1(E.op === '+' ? '+' : '−');
      else {
        const s = steps[st.n - 1];
        msg = E.op === '+' ? T.addStep(s.k, s.x, s.y, s.c, s.s, E.g, DIG[s.d], s.nc) : T.subStep(s.k, s.x, s.c, s.y, E.g, DIG[s.d], s.nc);
        if (done) {
          if (E.op === '+') msg += T.addLast(carryOut);
          let res = '';
          for (let i = steps.length - 1; i >= 0; i--) res += DIG[steps[i].d];
          if (carryOut) res = '1' + res;
          res = res.replace(/^0+(?=.)/, '');
          msg += T.finish('(' + E.a + ')_' + E.g, '(' + E.b + ')_' + E.g, E.op, '(' + res + ')_' + E.g + ' = ' + vr);
        }
      }
      fig.note.className = 'fig-note' + (done ? ' ok' : '');
      fig.note.replaceChildren(F.rich(msg.replace(/\((\w+)\)_(\d+)/g, '$(\\mathrm{$1})_{$2}$')));
    }
    draw();
  });

  /* ------------------- Рисунок 2: перевод ------------------- */
  function divisions(a, g) {
    const rows = [];
    let q = a;
    let k = 0;
    while (q > 0) {
      rows.push({ q, q2: Math.floor(q / g), r: q % g, k });
      q = Math.floor(q / g);
      k++;
    }
    return rows;
  }

  MC.widget('base-convert', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { a: cfg.a || 5378, g: cfg.g || 6, n: 0 };
    const gSeg = F.seg([2, 3, 5, 6, 7, 8, 12, 16].map((g) => ({ value: g, label: String(g) })), st.g, (v) => {
      st.g = v;
      st.n = 0;
      draw();
    }, T.target);
    const aS = F.slider({ label: T.number, min: 1, max: 9999, step: 1, value: st.a, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      st.a = Math.round(v);
      st.n = 0;
      draw();
    } });
    const bStep = F.button('step', T.step, () => {
      if (st.n < divisions(st.a, st.g).length) st.n++;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      st.n = 0;
      draw();
    });
    fig.controls.append(aS.el, H('div', { class: 'ctl' }, H('span', null, F.rich(T.target)), gSeg.el), H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'q', label: T.quotient },
      { key: 'd', label: T.digits },
    ]);
    let svg = null;

    function draw() {
      const rows = divisions(st.a, st.g);
      const done = st.n >= rows.length;
      const C = 34;
      const W = 330;
      const Hh = Math.max(1, st.n) * C + 12;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl cayley', viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': T.aria2 });
      svg.style.maxWidth = W * 1.4 + 'px';
      const txt = (x, y, s, style, anchor) => {
        const n = S('text', { class: 'cv', x, y }, s);
        let st2 = style || '';
        if (anchor) st2 += '; text-anchor: ' + anchor;
        if (st2) n.setAttribute('style', st2);
        svg.appendChild(n);
      };
      if (st.n === 0) txt(70, C / 2 + 4, String(st.a), 'fill: var(--accent)', 'end');
      for (let i = 0; i < st.n; i++) {
        const R = rows[i];
        const y = C * (i + 0.5) + 4;
        if (i === st.n - 1) svg.appendChild(S('rect', { x: 4, y: y - C / 2 + 1, width: W - 8, height: C - 2, rx: 4, style: 'fill: var(--accent-soft)' }));
        txt(70, y, String(R.q), '', 'end');
        txt(78, y, '= ' + st.g + ' · ' + R.q2 + ' +', '', 'start');
        txt(222, y, DIG[R.r], 'fill: var(--warm)');
        txt(262, y, 'a', 'font-style: italic; font-size: 16px; fill: var(--fg3)', 'end');
        txt(264, y + 6, String(R.k), 'font-size: 12px; fill: var(--fg3)', 'start');
        txt(304, y, R.q2 === 0 ? '■' : '↓', 'font-size: 14px; fill: var(--fg3)');
      }
      fig.plot.appendChild(svg);

      let w = '';
      for (let i = st.n - 1; i >= 0; i--) w += DIG[rows[i].r];
      ro.set('q', st.n === 0 ? String(st.a) : String(rows[st.n - 1].q2), done ? 'accent' : '');
      ro.set('d', st.n === 0 ? '—' : (done ? '' : '…') + w, done ? 'accent' : 'warm');
      let msg;
      if (st.n === 0) msg = T.start2(st.a, st.g);
      else {
        const R = rows[st.n - 1];
        msg = T.divStep(R.q, st.g, R.q2, DIG[R.r], R.k);
        if (done) msg += T.stop(st.a, st.g, word(st.a, st.g));
        else {
          msg += T.next(R.q2);
          if (R.r === 0) msg += T.zeroEarly;
        }
      }
      if (st.g > 10) msg += T.letters;
      fig.note.className = 'fig-note' + (done ? ' ok' : '');
      fig.note.replaceChildren(F.rich(msg.replace(/= \((\w+)\)_(\d+)/g, '= $(\\mathrm{$1})_{$2}$')));
    }
    draw();
  });

  if (typeof module !== 'undefined') module.exports = { word, val, columnSteps, divisions, EX };
})();
