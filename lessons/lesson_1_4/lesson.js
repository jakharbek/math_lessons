/* Урок 1.4 «Показательная функция и логарифм»: степень и её шаг (exp-step), начисление процентов и число e
 * (compound), логарифм как обратная функция (log-inverse), логарифмическая шкала (log-scale).
 * Чистая математика — MC.expLesson, её проверяет tests/js/lessons_limits.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- математика ------------------------------------- */
  const logb = (a, b) => Math.log(b) / Math.log(a);
  /** Рубль под 100 % годовых, проценты начисляются n раз: нижняя и верхняя оценки числа e. */
  const lower = (n) => (1 + 1 / n) ** n;
  const upper = (n) => (1 + 1 / n) ** (n + 1);
  /** Точки ломаной счёта: внутри периода проценты растут линейно, в конце — присоединяются. */
  const account = (n) => Array.from({ length: n + 1 }, (_, k) => [k / n, (1 + 1 / n) ** k]);
  const NS = [1, 2, 3, 4, 6, 12, 24, 52, 365];
  const GROW = {
    ten: (t) => 1000 * 1.1 ** t,
    five: (t) => 1000 * 1.05 ** t,
    simple: (t) => 1000 + 100 * t,
  };
  const doubling = (q) => Math.LN2 / Math.log(q);
  /** Где может стоять x₀, чтобы и a^x₀, и a^(x₀+1) поместились на рисунок (высота до top). */
  function range(a, x, top) {
    const k = Math.log(a);
    let lo = x[0];
    let hi = x[1] - 1;
    if (k > 0) hi = Math.min(hi, Math.log(top) / k - 1);
    if (k < 0) lo = Math.max(lo, Math.log(top) / k);
    return [lo, hi];
  }
  MC.expLesson = { logb, lower, upper, account, NS, GROW, doubling, range };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      p: {
        kicker: 'Рисунок 1', title: 'Показательная функция: один шаг — одно умножение', aria: 'График показательной функции',
        base: 'Основание $a$', point: 'Точка $x_0$', mirror: 'график $(1/a)^x$', ratio: 'отношение', diff: 'прирост', times: '×',
        up: (a, d) => 'Шаг вправо на 1 умножает высоту на ' + a + '. Отношение не зависит от того, где стоит точка, а прирост зависит: сейчас он равен ' + d + '.',
        down: (a, d) => 'Основание меньше единицы: шаг вправо умножает высоту на ' + a + ', функция убывает. График подходит к оси x, но не касается её.',
        one: 'При a = 1 получается постоянная 1: логарифма с таким основанием нет.',
      },
      c: {
        kicker: 'Рисунок 2', title: 'Чем чаще начисляют проценты, тем ближе к $e$', aria: 'Рост единицы за год при n начислениях',
        n: 'Начислений за год $n$', low: 'снизу: $(1 + \\frac1n)^n$', high: 'сверху: $(1 + \\frac1n)^{n+1}$', gap: '$e$ минус оценка снизу',
        start: 'Одно начисление: 1 превращается ровно в 2. Проценты на проценты ещё не появились.',
        note: (n, l, u) => 'При n = ' + n + ' на счёте ' + l + '. Число e заключено между ' + l + ' и ' + u + '.',
        off: ' Верхняя оценка пока выше края рисунка.',
      },
      l: {
        kicker: 'Рисунок 3', title: 'Логарифм — отражение показательной функции', aria: 'Графики показательной функции и логарифма',
        base: 'Основание', exp: 'показатель $u$', val: 'число $b = a^u$', back: '$\\log_a b$', ln: '$\\ln b$',
        note: (b, u) => 'Точка (' + u + '; ' + b + ') на синем графике: показатель даёт число. Её отражение (' + b + '; ' + u + ') на оранжевом: число даёт показатель.',
        neg: ' Число b меньше 1, поэтому логарифм отрицателен.', zero: 'a⁰ = 1, поэтому логарифм единицы равен нулю при любом основании.',
        dec: ' Основание меньше 1: обе функции убывают.',
      },
      s: {
        kicker: 'Рисунок 4', title: 'Одни и те же данные на двух шкалах', aria: 'Рост вклада при разных процентах',
        view: 'Шкала', lin: 'Обычная', log: 'Логарифмическая', t: 'Год $t$', ten: 'сложные 10 %', five: 'сложные 5 %', simple: 'простые 10 %',
        l10: '10 %', l5: '5 %', l0: 'простые',
        linNote: (r) => 'Обычная шкала: равные отрезки вверх — равные прибавки. Первые годы сливаются у нуля, а отношение верхней кривой к прямой простых процентов сейчас равно ' + r + '.',
        logNote: (d) => 'Логарифмическая шкала: равные отрезки вверх — равные отношения. Сложные проценты стали прямыми; точки удвоения стоят через каждые ' + d + ' года на равной высоте друг от друга.',
      },
    },
    en: {
      p: {
        kicker: 'Figure 1', title: 'The exponential function: one step, one multiplication', aria: 'Graph of an exponential function',
        base: 'Base $a$', point: 'Point $x_0$', mirror: 'graph of $(1/a)^x$', ratio: 'ratio', diff: 'increase', times: '×',
        up: (a, d) => 'A step of 1 to the right multiplies the height by ' + a + '. The ratio does not depend on where the point is; the increase does: right now it is ' + d + '.',
        down: (a) => 'The base is less than one: a step to the right multiplies the height by ' + a + ', and the function decreases. The graph approaches the x-axis but never touches it.',
        one: 'For a = 1 we get the constant 1: there is no logarithm with this base.',
      },
      c: {
        kicker: 'Figure 2', title: 'The more often interest is added, the closer we get to $e$', aria: 'Growth of one unit over a year with n compoundings',
        n: 'Compoundings per year $n$', low: 'below: $(1 + \\frac1n)^n$', high: 'above: $(1 + \\frac1n)^{n+1}$', gap: '$e$ minus the lower bound',
        start: 'One compounding: 1 turns into exactly 2. There is no interest on interest yet.',
        note: (n, l, u) => 'With n = ' + n + ' the account holds ' + l + '. The number e lies between ' + l + ' and ' + u + '.',
        off: ' The upper bound is still above the edge of the figure.',
      },
      l: {
        kicker: 'Figure 3', title: 'The logarithm is a reflection of the exponential function', aria: 'Graphs of an exponential function and a logarithm',
        base: 'Base', exp: 'exponent $u$', val: 'number $b = a^u$', back: '$\\log_a b$', ln: '$\\ln b$',
        note: (b, u) => 'The point (' + u + ', ' + b + ') is on the blue graph: an exponent gives a number. Its reflection (' + b + ', ' + u + ') is on the orange one: a number gives an exponent.',
        neg: ' The number b is less than 1, so the logarithm is negative.', zero: 'a⁰ = 1, so the logarithm of one is zero for every base.',
        dec: ' The base is less than 1: both functions decrease.',
      },
      s: {
        kicker: 'Figure 4', title: 'The same data on two scales', aria: 'Growth of a deposit at different rates',
        view: 'Scale', lin: 'Linear', log: 'Logarithmic', t: 'Year $t$', ten: 'compound 10%', five: 'compound 5%', simple: 'simple 10%',
        l10: '10%', l5: '5%', l0: 'simple',
        linNote: (r) => 'Linear scale: equal distances upwards mean equal additions. The first years merge near zero, and the ratio of the top curve to the line of simple interest is now ' + r + '.',
        logNote: (d) => 'Logarithmic scale: equal distances upwards mean equal ratios. Compound interest has become straight lines; the doubling points come every ' + d + ' years, each the same distance above the last.',
      },
    },
    uz: {
      p: {
        kicker: '1-rasm', title: 'Ko‘rsatkichli funksiya: bir qadam — bitta ko‘paytirish', aria: 'Ko‘rsatkichli funksiya grafigi',
        base: 'Asos $a$', point: '$x_0$ nuqta', mirror: '$(1/a)^x$ grafigi', ratio: 'nisbat', diff: 'ortish', times: '×',
        up: (a, d) => 'O‘ngga 1 ga qadam balandlikni ' + a + ' ga ko‘paytiradi. Nisbat nuqta qayerda turganiga bog‘liq emas, ortish esa bog‘liq: hozir u ' + d + ' ga teng.',
        down: (a) => 'Asos birdan kichik: o‘ngga qadam balandlikni ' + a + ' ga ko‘paytiradi, funksiya kamayadi. Grafik x o‘qiga yaqinlashadi, lekin unga tegmaydi.',
        one: 'a = 1 da o‘zgarmas 1 hosil bo‘ladi: bunday asosli logarifm yo‘q.',
      },
      c: {
        kicker: '2-rasm', title: 'Foiz qanchalik tez-tez qo‘shilsa, $e$ ga shunchalik yaqin', aria: 'n marta foiz qo‘shilganda birning bir yildagi o‘sishi',
        n: 'Yiliga qo‘shishlar soni $n$', low: 'quyidan: $(1 + \\frac1n)^n$', high: 'yuqoridan: $(1 + \\frac1n)^{n+1}$', gap: '$e$ minus quyi baho',
        start: 'Bir marta qo‘shish: 1 roppa-rosa 2 ga aylanadi. Foizga foiz hali paydo bo‘lmagan.',
        note: (n, l, u) => 'n = ' + n + ' da hisobda ' + l + '. e soni ' + l + ' bilan ' + u + ' orasida.',
        off: ' Yuqori baho hozircha rasm chetidan balandda.',
      },
      l: {
        kicker: '3-rasm', title: 'Logarifm — ko‘rsatkichli funksiyaning aksi', aria: 'Ko‘rsatkichli funksiya va logarifm grafiklari',
        base: 'Asos', exp: 'ko‘rsatkich $u$', val: 'son $b = a^u$', back: '$\\log_a b$', ln: '$\\ln b$',
        note: (b, u) => 'Ko‘k grafikdagi (' + u + '; ' + b + ') nuqta: ko‘rsatkich sonni beradi. Uning to‘q sariq grafikdagi (' + b + '; ' + u + ') aksi: son ko‘rsatkichni beradi.',
        neg: ' b soni 1 dan kichik, shuning uchun logarifm manfiy.', zero: 'a⁰ = 1, shuning uchun birning logarifmi har qanday asosda nolga teng.',
        dec: ' Asos 1 dan kichik: ikkala funksiya ham kamayadi.',
      },
      s: {
        kicker: '4-rasm', title: 'Bir xil ma’lumotlar ikki shkalada', aria: 'Turli foizlarda omonatning o‘sishi',
        view: 'Shkala', lin: 'Oddiy', log: 'Logarifmik', t: 'Yil $t$', ten: 'murakkab 10 %', five: 'murakkab 5 %', simple: 'oddiy 10 %',
        l10: '10 %', l5: '5 %', l0: 'oddiy',
        linNote: (r) => 'Oddiy shkala: yuqoriga teng kesmalar — teng qo‘shimchalar. Birinchi yillar nol yonida qo‘shilib ketadi, yuqori egri chiziqning oddiy foizlar to‘g‘ri chizig‘iga nisbati esa hozir ' + r + ' ga teng.',
        logNote: (d) => 'Logarifmik shkala: yuqoriga teng kesmalar — teng nisbatlar. Murakkab foizlar to‘g‘ri chiziqqa aylandi; ikkilanish nuqtalari har ' + d + ' yilda, bir-biridan bir xil balandlikda turadi.',
      },
    },
  });

  const fmt = (v, d = 3) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Стрелки на клавиатуре двигают точку графика: Shift — крупный шаг. */
  function keys(h, step, move) {
    h.el.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      move(d * step * (e.shiftKey ? 5 : 1));
    });
  }

  /* ==================== рисунок 1: шаг показательной функции ==================== */
  MC.widget('exp-step', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.p.kicker, title: T.p.title });
    const W = widthOf(fig.plot);
    const X = [-3, 3];
    const TOP = 8;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.95 : 0.58)), x: X, y: [-0.6, TOP + 0.6], label: T.p.aria, margin: { l: 30, r: 14, t: 12, b: 28 } });
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: [-3, -2, -1, 1, 2, 3], yTicks: [1, 2, 4, 6, 8] });
    let a = 2;
    let x0 = 0.5;
    let mirror = false;
    const hd = p.handle(0, 1, (pt) => { x0 = pt.x; draw(); }, 'ink');
    p.front.removeChild(hd.el);
    const top = p.svg.appendChild(MC.svg('g'));
    top.appendChild(hd.el);
    keys(hd, 0.1, (d) => { x0 += d; draw(); });
    const sa = MC.fig.slider({ label: T.p.base, min: 0.25, max: 4, step: 0.05, value: a, oninput: (v) => { a = v; draw(); } });
    const cm = MC.fig.check(T.p.mirror, false, (on) => { mirror = on; draw(); });
    fig.controls.append(sa.el, cm.el);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'y0', label: '$a^{x_0}$' }, { key: 'y1', label: '$a^{x_0+1}$' }, { key: 'q', label: T.p.ratio }, { key: 'd', label: T.p.diff },
    ]);
    function draw() {
      const [lo, hi] = range(a, X, TOP);
      x0 = U.clamp(x0, lo, hi);
      const y0 = a ** x0;
      const y1 = a ** (x0 + 1);
      p.clear();
      if (mirror) p.fn((x) => a ** -x, 'curve faint dash');
      p.fn((x) => a ** x, 'curve accent');
      p.seg(x0, y0, x0 + 1, y0, 'leg');
      p.seg(x0 + 1, y0, x0 + 1, y1, 'curve warm');
      p.dot(0, 1, 'hollow', 4.5);
      p.dot(x0 + 1, y1, 'warm', 6);
      const left = p.sx(x0 + 1) > W - 70;
      p.text(x0 + 1, (y0 + y1) / 2, T.p.times + ' ' + fmt(a, 2), 'lbl warm', { dx: left ? -9 : 9, dy: 5, anchor: left ? 'end' : 'start' });
      hd.place(x0, y0);
      ro.set('y0', fmt(y0));
      ro.set('y1', fmt(y1), 'warm');
      ro.set('q', fmt(y1 / y0), 'accent');
      ro.set('d', fmt(y1 - y0));
      const one = Math.abs(a - 1) < 1e-9;
      setNote(fig, one ? T.p.one : a > 1 ? T.p.up(fmt(a, 2), fmt(y1 - y0)) : T.p.down(fmt(a, 2)));
    }
    draw();
  });

  /* ==================== рисунок 2: начисление процентов и число e ==================== */
  MC.widget('compound', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.95 : 0.6)), x: [0, 1], y: [0.9, 3.1], label: T.c.aria, margin: { l: 34, r: 26, t: 12, b: 28 } });
    p.axes({ xLabel: 't', xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [1, 1.5, 2, 2.5, 3], zero: true });
    p.fn(Math.exp, 'curve teal', { layer: 'back' });
    p.seg(0, Math.E, 1, Math.E, 'guide', 'back');
    p.text(1, Math.E, 'e', 'lbl teal', { dx: 8, dy: 5, layer: 'back' });
    p.text(0.62, Math.exp(0.62), 'eᵗ', 'lbl teal', { dx: -10, dy: -10, anchor: 'end', layer: 'back' });
    let n = 4;
    const s = MC.fig.slider({ label: T.c.n, min: 0, max: NS.length - 1, step: 1, value: NS.indexOf(n), map: (i) => NS[Math.round(i)], fmt: (v) => String(v), oninput: (v) => { n = v; draw(); } });
    fig.controls.append(s.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'l', label: T.c.low }, { key: 'u', label: T.c.high }, { key: 'g', label: T.c.gap }]);
    function draw() {
      const l = lower(n);
      const u = upper(n);
      const pts = account(n);
      p.clear();
      p.path(pts, 'curve accent');
      if (n <= 24) pts.forEach(([x, y]) => p.dot(x, y, 'accent small', n <= 12 ? 4 : 3));
      else p.dot(1, l, 'accent', 5);
      const shown = u <= 3.1;
      if (shown) {
        p.seg(0.8, u, 1, u, 'curve warm');
        p.dot(1, u, 'warm small', 4);
      }
      ro.set('l', U.fixed(l, 4), 'accent');
      ro.set('u', U.fixed(u, 4), 'warm');
      ro.set('g', U.fixed(Math.E - l, 4));
      setNote(fig, n === 1 ? T.c.start : T.c.note(n, U.fixed(l, 4), U.fixed(u, 4)) + (shown ? '' : T.c.off));
    }
    draw();
  });

  /* ==================== рисунок 3: логарифм как обратная функция ==================== */
  MC.widget('log-inverse', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.l.kicker, title: T.l.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 1 : 0.72)), x: [-3.2, 5.2], y: [-3.2, 5.2], equal: true, label: T.l.aria, margin: { l: 28, r: 12, t: 12, b: 28 } });
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: MC.fig.ticks(p.xd[0], p.xd[1], W < 520 ? 8 : 12), yTicks: [-3, -2, -1, 1, 2, 3, 4, 5] });
    const BASES = { half: 0.5, two: 2, e: Math.E, ten: 10 };
    let key = 'two';
    let u = 1.5;
    const LO = -3;
    const hd = p.handle(0, 1, (pt) => { u = pt.x; draw(); }, 'accent');
    p.front.removeChild(hd.el);
    p.svg.appendChild(MC.svg('g')).appendChild(hd.el);
    keys(hd, 0.1, (d) => { u += d; draw(); });
    const sg = MC.fig.seg([{ value: 'half', label: '$1/2$' }, { value: 'two', label: '$2$' }, { value: 'e', label: '$e$' }, { value: 'ten', label: '$10$' }], key, (k) => { key = k; draw(); }, T.l.base);
    const wrap = MC.h('div', { class: 'row' }, MC.h('span', null, T.l.base), sg.el);
    fig.controls.append(wrap);
    const ro = MC.fig.readout(fig.readout, [{ key: 'u', label: T.l.exp }, { key: 'b', label: T.l.val }, { key: 'k', label: T.l.back }, { key: 'ln', label: T.l.ln }]);
    function draw() {
      const a = BASES[key];
      const k = Math.log(a);
      const lim = Math.log(5) / k;
      u = k > 0 ? U.clamp(u, LO, lim) : U.clamp(u, lim, 3);
      u = Math.round(u * 100) / 100;
      const b = a ** u;
      p.clear();
      p.seg(-20, -20, 20, 20, 'curve faint dash');
      p.fn((x) => a ** x, 'curve accent', { n: 700 });
      p.fn((x) => (x > 0 ? Math.log(x) / k : NaN), 'curve warm', { from: 1e-6, n: 1200 });
      p.seg(u, b, b, u, 'guide');
      p.dot(b, u, 'warm', 6);
      hd.place(u, b);
      ro.set('u', fmt(u, 2), 'accent');
      ro.set('b', fmt(b));
      ro.set('k', fmt(logb(a, b), 2), 'warm');
      ro.set('ln', fmt(Math.log(b)));
      if (Math.abs(u) < 0.005) setNote(fig, T.l.zero, 'ok');
      else setNote(fig, T.l.note(fmt(b), fmt(u, 2)) + (k < 0 ? T.l.dec : b < 1 ? T.l.neg : ''));
    }
    draw();
  });

  /* ==================== рисунок 4: обычная и логарифмическая шкала ==================== */
  MC.widget('log-scale', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.95 : 0.58)), x: [0, 50], y: [0, 120000], label: T.s.aria, margin: { l: 58, r: 62, t: 14, b: 28 } });
    let log = false;
    let t = 20;
    const Y = (v) => (log ? Math.log10(v) : v);
    const sg = MC.fig.seg([{ value: 'lin', label: T.s.lin }, { value: 'log', label: T.s.log }], 'lin', (v) => { log = v === 'log'; setup(); }, T.s.view);
    const st = MC.fig.slider({ label: T.s.t, min: 0, max: 50, step: 1, value: t, fmt: (v) => String(v), oninput: (v) => { t = v; draw(); } });
    fig.controls.append(sg.el, st.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'ten', label: T.s.ten }, { key: 'five', label: T.s.five }, { key: 'simple', label: T.s.simple }]);
    const group = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
    function setup() {
      p.setDomain(null, log ? [2.9, 5.2] : [0, 120000]);
      const marks = log ? [1000, 2000, 5000, 10000, 20000, 50000, 100000] : [0, 20000, 40000, 60000, 80000, 100000, 120000];
      p.axes({ xTicks: [0, 10, 20, 30, 40, 50], yTicks: marks.map(Y), labels: false });
      p.back.appendChild(MC.svg('text', { class: 'lbl', x: p.px[1] + 22, y: p.py[0] + 21 }, 't'));
      for (const v of [0, 10, 20, 30, 40, 50]) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(v), y: p.py[0] + 20, 'text-anchor': 'middle' }, String(v)));
      for (const v of marks) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.px[0] - 8, y: p.sy(Y(v)) + 4, 'text-anchor': 'end' }, group(v)));
      draw();
    }
    const LINES = [['ten', 'accent', T.s.l10], ['five', 'teal', T.s.l5], ['simple', 'warm', T.s.l0]];
    function draw() {
      p.clear();
      p.seg(t, p.yd[0], t, p.yd[1], 'guide');
      for (const [k, cls, label] of LINES) {
        p.fn((x) => Y(GROW[k](x)), 'curve ' + cls);
        // подписи нижних кривых разводим: на обычной шкале они почти совпадают
        const dy = k === 'five' ? -2 : k === 'simple' ? 12 : 4;
        p.text(50, Y(GROW[k](50)), label, 'lbl ' + cls, { dx: 7, dy });
      }
      const D = doubling(1.1);
      for (let k = 0; k * D <= 50; k++) p.dot(k * D, Y(GROW.ten(k * D)), 'accent small', 3.5);
      for (const [k, cls] of LINES) p.dot(t, Y(GROW[k](t)), cls, 5.5);
      for (const [k, cls] of LINES) ro.set(k, group(GROW[k](t)), cls);
      setNote(fig, log ? T.s.logNote(fmt(D, 2)) : T.s.linNote(U.fixed(GROW.ten(t) / GROW.simple(t), 1)));
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
