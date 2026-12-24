/* Урок 2.7 «Ряд Тейлора»: рисунки taylor (многочлен и функция), errors (ошибка и оценка по n), model (модель второго
   порядка и шаг Ньютона). Чистые функции — MC.taylorLesson, работают и в Node (tests/js/lessons_calculus.test.js). */
(function (root) {
  'use strict';
  const MC = (root.MC = root.MC || {});

  /* ==================== ядро ==================== */
  const fact = (n) => { let p = 1; for (let k = 2; k <= n; k++) p *= k; return p; };
  const alt = (k) => (k % 2 ? -1 : 1);
  /** Функция f, коэффициенты Тейлора в нуле c(k), радиус сходимости R, кадр. */
  const FN = {
    exp: { label: '$e^x$', f: Math.exp, c: (k) => 1 / fact(k), R: Infinity, x: [-5, 5], y: [-4, 14], x0: 2 },
    sin: { label: '$\\sin x$', f: Math.sin, c: (k) => (k % 2 ? alt((k - 1) / 2) / fact(k) : 0), R: Infinity, x: [-10, 10], y: [-3, 3], x0: 2.5 },
    ln: { label: '$\\ln(1 + x)$', f: (x) => (x > -1 ? Math.log(1 + x) : NaN), c: (k) => (k ? -alt(k) / k : 0), R: 1, x: [-1.5, 3], y: [-3, 3], x0: 0.8 },
    rat: { label: '$\\frac{1}{1 + x^2}$', f: (x) => 1 / (1 + x * x), c: (k) => (k % 2 ? 0 : alt(k / 2)), R: 1, x: [-2.5, 2.5], y: [-0.8, 1.8], x0: 0.8 },
    flat: { label: '$e^{-1/x^2}$', f: (x) => (x ? Math.exp(-1 / (x * x)) : 0), c: () => 0, R: Infinity, x: [-2.5, 2.5], y: [-0.4, 1.2], x0: 1 },
  };
  for (const fn of Object.values(FN)) fn.cs = Array.from({ length: 141 }, (_, k) => fn.c(k));
  /** T_n(x) по схеме Горнера. */
  function poly(fn, n, x) {
    let s = 0;
    for (let k = n; k >= 0; k--) s = s * x + fn.cs[k];
    return s;
  }
  /** Остаток R_n(x) = f(x) − T_n(x); малый — суммой хвоста ряда, чтобы не терять знаки при вычитании. */
  function rest(fn, n, x) {
    const d = fn.f(x) - poly(fn, n, x);
    if (Math.abs(d) > 1e-6 || Math.abs(x) >= fn.R || fn === FN.flat) return d;
    let s = 0;
    for (let k = n + 1; k <= n + 120; k++) s += fn.cs[k] * x ** k;
    return s;
  }
  /** Оценка |R_n(x)| из текста урока. */
  function bound(key, n, x) {
    const p = Math.abs(x) ** (n + 1);
    if (key === 'ln') return x >= 0 ? p / (n + 1) : p / (1 + x);
    return ((key === 'exp' ? Math.exp(Math.max(0, x)) : 1) * p) / fact(n + 1);
  }
  /** Наибольшее r, при котором |R_n| ≤ tol на всём [−r; r] (в пределах кадра). */
  function reach(fn, n, tol = 0.01) {
    const max = Math.max(-fn.x[0], fn.x[1]);
    const st = max / 1000;
    let r = 0;
    for (let i = 1; i <= 1000; i++) {
      const x = i * st;
      if (!(Math.abs(fn.f(x) - poly(fn, n, x)) <= tol && Math.abs(fn.f(-x) - poly(fn, n, -x)) <= tol)) break;
      r = x;
    }
    return r;
  }
  /** Потери рисунка 3: L(w) = ln(1 + e^(−w)) + 0,1w². */
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const LOSS = {
    f: (w) => Math.log(1 + Math.exp(-w)) + 0.1 * w * w,
    d: (w) => -sig(-w) + 0.2 * w,
    dd: (w) => sig(w) * sig(-w) + 0.2,
    x: [-5.5, 6.5], y: [-2.4, 8],
  };
  const model = (w, h) => LOSS.f(w) + LOSS.d(w) * h + (LOSS.dd(w) * h * h) / 2;
  const newton = (w) => -LOSS.d(w) / LOSS.dd(w);
  MC.taylorLesson = { FN, poly, rest, bound, reach, LOSS, model, newton };
  if (!MC.widget || !root.document) return;

  /* ==================== тексты ==================== */
  const U = MC.util;
  const T = MC.i18n.pick({
    ru: {
      func: 'Функция', order: 'порядок $n$', point: 'точка $x$',
      t: {
        kicker: 'Рисунок 1', title: 'Многочлен Тейлора догоняет функцию', aria: 'График функции и её многочлена Тейлора в нуле',
        near: '|Rₙ| ≤ 0,01 при',
        ok: 'В этой точке многочлен почти неотличим от функции.', more: 'Ошибка заметна: увеличьте порядок или подойдите ближе к нулю.',
        out: 'Точка за радиусом сходимости: с ростом n ошибка растёт.', edge: 'Точка на границе сходимости: ошибка убывает медленно или не убывает вовсе.',
        undef: 'Здесь функция не определена, хотя значение многочлена посчитать можно.', flat: 'Все коэффициенты равны нулю: при любом n многочлен — нулевая прямая.',
      },
      e: {
        kicker: 'Рисунок 2', title: 'Ошибка и её оценка', aria: 'Ошибка многочлена Тейлора в зависимости от порядка, логарифмический масштаб', err: '|Rₙ(x)|', bnd: 'оценка',
        need: 'Ошибка ниже $10^{-6}$', at: (n) => 'при n = ' + n, no: 'нет до n = 20', r5: '$|R_5|$', b5: '$n = 5$: оценка',
        good: 'Ошибка всюду ниже оценки, обе уходят в ноль.', slow: 'Оценка убывает как 1/n: ряд сходится, но медленно.', slowN: 'Ряд сходится как геометрическая прогрессия: чем ближе x к −1, тем медленнее.', bad: 'x > 1: новые члены увеличивают ошибку, ряд расходится.', hump: 'Сначала ошибка растёт, но факториал догоняет степень, и дальше она падает.', zero: 'В центре ошибка равна нулю при любом n.',
      },
      m: {
        kicker: 'Рисунок 3', title: 'Парабола вместо потерь', aria: 'Потери, касательная и модель второго порядка в текущей точке', newton: 'Шаг Ньютона', desc: 'Шаг спуска', reset: 'Сначала', eta: 'темп $\\eta$',
        loss: 'L(w)', quad: 'модель', tan: 'касательная',
        start: (h) => 'Вершина параболы — на ' + h + ' от текущей точки. Сделайте шаг или передвиньте точку.',
        done: (n, a, b) => 'Шагов: ' + n + '. Модель обещала потери ' + a + ', получилось ' + b + '.',
        over: ' Потери выросли: шаг вышел за пределы, где модель верна.', min: (n) => 'Минимум: L′(w) = 0, шагов сделано ' + n + '.', min0: 'Минимум: L′(w) = 0.',
      },
    },
    en: {
      func: 'Function', order: 'order $n$', point: 'point $x$',
      t: {
        kicker: 'Figure 1', title: 'The Taylor polynomial catches up with the function', aria: 'Graph of a function and of its Taylor polynomial at zero',
        near: '|Rₙ| ≤ 0.01 for',
        ok: 'At this point the polynomial is almost indistinguishable from the function.', more: 'The error is visible: raise the order or move closer to zero.',
        out: 'The point lies beyond the radius of convergence: the error grows with n.', edge: 'The point is on the boundary of convergence: the error decreases slowly or not at all.',
        undef: 'The function is undefined here, although the polynomial still has a value.', flat: 'All coefficients are zero: for every n the polynomial is the zero line.',
      },
      e: {
        kicker: 'Figure 2', title: 'The error and its bound', aria: 'Error of the Taylor polynomial against its order, logarithmic scale', err: '|Rₙ(x)|', bnd: 'bound',
        need: 'Error below $10^{-6}$', at: (n) => 'at n = ' + n, no: 'not up to n = 20', r5: '$|R_5|$', b5: '$n = 5$: bound',
        good: 'The error is below the bound everywhere, and both go to zero.', slow: 'The bound decreases like 1/n: the series converges, but slowly.', slowN: 'The series converges like a geometric one: the closer x is to −1, the slower.', bad: 'x > 1: new terms increase the error, the series diverges.', hump: 'At first the error grows, but the factorial catches up with the power, and then it falls.', zero: 'At the centre the error is zero for every n.',
      },
      m: {
        kicker: 'Figure 3', title: 'A parabola in place of the loss', aria: 'The loss, its tangent and its second-order model at the current point', newton: 'Newton step', desc: 'Descent step', reset: 'Start over', eta: 'rate $\\eta$',
        loss: 'L(w)', quad: 'model', tan: 'tangent',
        start: (h) => 'The vertex of the parabola is ' + h + ' away from the current point. Take a step or move the point.',
        done: (n, a, b) => 'Steps: ' + n + '. The model promised a loss of ' + a + ', the result is ' + b + '.',
        over: ' The loss grew: the step went beyond the region where the model holds.', min: (n) => 'Minimum: L′(w) = 0, steps taken: ' + n + '.', min0: 'Minimum: L′(w) = 0.',
      },
    },
    uz: {
      func: 'Funksiya', order: '$n$ tartib', point: '$x$ nuqta',
      t: {
        kicker: '1-rasm', title: 'Teylor ko‘phadi funksiyaga yetib oladi', aria: 'Funksiya va uning noldagi Teylor ko‘phadi grafigi',
        near: '|Rₙ| ≤ 0,01 sohasi',
        ok: 'Bu nuqtada ko‘phad funksiyadan deyarli farq qilmaydi.', more: 'Xato seziladi: tartibni oshiring yoki nolga yaqinroq keling.',
        out: 'Nuqta yaqinlashish radiusidan tashqarida: n o‘sgani sari xato o‘sadi.', edge: 'Nuqta yaqinlashish chegarasida: xato sekin kamayadi yoki umuman kamaymaydi.',
        undef: 'Bu yerda funksiya aniqlanmagan, garchi ko‘phadning qiymatini hisoblash mumkin bo‘lsa ham.', flat: 'Barcha koeffitsientlar nolga teng: istalgan n da ko‘phad — nol chiziq.',
      },
      e: {
        kicker: '2-rasm', title: 'Xato va uning bahosi', aria: 'Teylor ko‘phadi xatosining tartibga bog‘liqligi, logarifmik masshtab', err: '|Rₙ(x)|', bnd: 'baho',
        need: 'Xato $10^{-6}$ dan kichik', at: (n) => 'n = ' + n + ' da', no: 'yo‘q (n ≤ 20)', r5: '$|R_5|$', b5: '$n = 5$: baho',
        good: 'Xato hamma joyda bahodan kichik, ikkalasi ham nolga intiladi.', slow: 'Baho 1/n kabi kamayadi: qator yaqinlashadi, lekin sekin.', slowN: 'Qator geometrik progressiyadek yaqinlashadi: x soni −1 ga qancha yaqin bo‘lsa, shuncha sekin.', bad: 'x > 1: yangi hadlar xatoni oshiradi, qator uzoqlashadi.', hump: 'Avval xato o‘sadi, lekin faktorial darajaga yetib oladi va keyin u kamayadi.', zero: 'Markazda istalgan n da xato nolga teng.',
      },
      m: {
        kicker: '3-rasm', title: 'Yo‘qotish o‘rniga parabola', aria: 'Yo‘qotish, urinma va joriy nuqtadagi ikkinchi tartibli model', newton: 'Nyuton qadami', desc: 'Tushish qadami', reset: 'Boshidan', eta: 'tezlik $\\eta$',
        loss: 'L(w)', quad: 'model', tan: 'urinma',
        start: (h) => 'Parabola uchi joriy nuqtadan ' + h + ' uzoqlikda. Qadam qo‘ying yoki nuqtani suring.',
        done: (n, a, b) => 'Qadamlar: ' + n + '. Model ' + a + ' yo‘qotishni va’da qilgan edi, ' + b + ' chiqdi.',
        over: ' Yo‘qotish o‘sdi: qadam model to‘g‘ri bo‘lgan sohadan chiqib ketdi.', min: (n) => 'Minimum: L′(w) = 0, qo‘yilgan qadamlar: ' + n + '.', min0: 'Minimum: L′(w) = 0.',
      },
    },
  });

  const F = MC.fig;
  const fmt = (v, d = 3) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const calm = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SUP = (n) => String(n).replace(/-/, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const SUB = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
  /** Малое число — с порядком: 2,7·10⁻⁶. */
  function sci(v) {
    const a = Math.abs(v);
    if (!Number.isFinite(v)) return '—';
    if (a === 0) return '0';
    if (a >= 0.001 && a < 1e5) return Number.isInteger(v) ? U.fmt(v, 0) : U.fixed(v, a < 1 ? 4 : a < 100 ? 2 : 0);
    let k = Math.floor(Math.log10(a));
    let m = Math.round((v / 10 ** k) * 10) / 10;
    if (Math.abs(m) >= 10) { m /= 10; k++; }
    return U.fmt(m, 1) + '·10' + SUP(k);
  }
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Клавиши ← → ↑ ↓ на перетаскиваемой точке. */
  function keys(h, move) {
    h.el.addEventListener('keydown', (e) => {
      const s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (!s) return;
      e.preventDefault();
      move(s * (e.shiftKey ? 5 : 1));
    });
  }

  /* ==================== рисунок 1: многочлен и функция ==================== */
  MC.widget('taylor', (el) => {
    const fig = F.shell(el, { kicker: T.t.kicker, title: T.t.title });
    const W = widthOf(fig.plot);
    let key = 'exp';
    let fn = FN[key];
    let n = 2;
    let x = fn.x0;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.84 : 0.56)), x: fn.x, y: fn.y, label: T.t.aria, margin: { l: 40, r: 16, t: 32, b: 30 } });
    const seg = F.seg(Object.keys(FN).map((k) => ({ value: k, label: FN[k].label })), key, (k) => { key = k; fn = FN[k]; x = fn.x0; setup(); }, T.func);
    const ns = F.slider({ label: T.order, min: 0, max: 20, step: 1, value: n, oninput: (v) => { n = Math.round(v); draw(); } });
    fig.controls.append(seg.el, ns.el);
    const ro = F.readout(fig.readout, [{ key: 'f', label: '$f(x)$' }, { key: 't', label: '$T_n(x)$' }, { key: 'r', label: '$|R_n(x)|$' }, { key: 'a', label: T.t.near }]);
    let hd;
    let tag;
    const st = () => (fn.x[1] - fn.x[0]) / 100;
    const setX = (v) => { x = U.clamp(Math.round(v / st()) * st(), fn.x[0], fn.x[1]); draw(); };
    /** Точка стоит на функции; где функции нет — на оси. */
    const yOf = () => { const y = fn.f(x); return Number.isFinite(y) ? U.clamp(y, p.yd[0], p.yd[1]) : 0; };
    function setup() {
      p.setDomain(fn.x, fn.y);
      p.axes({ yCount: W < 520 ? 5 : 6 });
      p.text(p.xd[1], 0, 'x', 'lbl', { anchor: 'end', dx: -4, dy: 16, layer: 'back' });
      p.text(p.xd[0], p.yd[1], 'f(x)', 'lbl ink', { dy: -12, layer: 'back' });
      tag = p.text(p.xd[0], p.yd[1], '', 'lbl accent', { dx: 44, dy: -12, layer: 'back' });
      p.clear();
      hd = p.handle(x, yOf(), (q) => setX(q.x), 'ink');
      keys(hd, (s) => setX(x + s * st()));
      draw();
    }
    function draw() {
      p.clear('main');
      const r = reach(fn, n);
      const full = r > Math.max(-fn.x[0], fn.x[1]) * 0.999;
      if (r > 0) p.polygon([[Math.max(-r, fn.x[0]), p.yd[0]], [Math.min(r, fn.x[1]), p.yd[0]], [Math.min(r, fn.x[1]), p.yd[1]], [Math.max(-r, fn.x[0]), p.yd[1]]], 'area teal', 'main');
      if (Number.isFinite(fn.R)) for (const b of [-fn.R, fn.R]) p.seg(b, p.yd[0], b, p.yd[1], 'curve faint dash');
      if (key === 'ln') p.fn(fn.f, 'curve', { from: -0.9999, n: 800 });
      else p.fn(fn.f, 'curve', { n: 480 });
      p.fn((v) => poly(fn, n, v), 'curve accent', { n: 600 });
      const y = fn.f(x);
      const t = poly(fn, n, x);
      if (Number.isFinite(y)) p.seg(x, U.clamp(y, p.yd[0], p.yd[1]), x, U.clamp(t, p.yd[0] - 1, p.yd[1] + 1), 'curve warm');
      if (t >= p.yd[0] && t <= p.yd[1]) p.dot(x, t, 'accent', 5, 'main');
      hd.place(x, yOf());
      tag.textContent = 'T' + SUB(n) + '(x)';
      const R = rest(fn, n, x);
      ro.set('f', sci(y));
      ro.set('t', sci(t), 'accent');
      ro.set('r', sci(Math.abs(R)), 'warm');
      ro.set('a', full ? '|x| ≤ ' + fmt(Math.max(-fn.x[0], fn.x[1]), 1) : r > 0 ? '|x| ≤ ' + fmt(r, 2) : 'x = 0', 'teal');
      if (key === 'flat') setNote(fig, T.t.flat, 'warn');
      else if (!Number.isFinite(y)) setNote(fig, T.t.undef, 'bad');
      else if (Math.abs(Math.abs(x) - fn.R) < 1e-9) setNote(fig, T.t.edge, 'warn');
      else if (Math.abs(x) > fn.R) setNote(fig, T.t.out, 'bad');
      else setNote(fig, Math.abs(R) <= 0.01 ? T.t.ok : T.t.more, Math.abs(R) <= 0.01 ? 'ok' : '');
    }
    setup();
  });

  /* ==================== рисунок 2: ошибка против оценки ==================== */
  MC.widget('errors', (el) => {
    const fig = F.shell(el, { kicker: T.e.kicker, title: T.e.title });
    const W = widthOf(fig.plot);
    const RANGE = { exp: [-5, 5, 1], sin: [0.1, 10, 3], ln: [-0.9, 1.5, 0.5] };
    const N = 20;
    const Y = [-16, 6];
    let key = 'exp';
    const xs = { exp: 1, sin: 3, ln: 0.5 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.9 : 0.58)), x: [-0.6, N + 0.6], y: Y, label: T.e.aria, margin: { l: 48, r: 16, t: 32, b: 34 } });
    p.axes({ labels: false, xTicks: [0, 5, 10, 15, 20], yTicks: [-16, -14, -12, -10, -8, -6, -4, -2, 0, 2, 4, 6] });
    for (const v of [0, 5, 10, 15, 20]) p.text(v, Y[0], String(v), 'tick-label', { anchor: 'middle', dy: 20, layer: 'back' });
    for (let v = -16; v <= 6; v += 4) p.text(p.xd[0], v, v === 0 ? '1' : '10' + SUP(v), 'tick-label', { anchor: 'end', dx: -8, dy: 4, layer: 'back' });
    p.text(p.xd[1], Y[0], 'n', 'lbl', { anchor: 'end', dy: -8, layer: 'back' });
    p.text(p.xd[0], Y[1], T.e.err, 'lbl accent', { dy: -12, layer: 'back' });
    p.text(p.xd[0], Y[1], T.e.bnd, 'lbl warm', { dx: 74, dy: -12, layer: 'back' });
    let sl;
    const box = MC.h('div', { style: 'display:contents' });
    const seg = F.seg(['exp', 'sin', 'ln'].map((k) => ({ value: k, label: FN[k].label })), key, (k) => { key = k; mount(); draw(); }, T.func);
    fig.controls.append(seg.el, box);
    function mount() {
      const [a, b] = RANGE[key];
      sl = F.slider({ label: T.point, min: a, max: b, step: 0.1, value: xs[key], fmt: (v) => fmt(v, 1), oninput: (v) => { xs[key] = Math.round(v * 10) / 10; draw(); } });
      box.replaceChildren(sl.el);
    }
    const ro = F.readout(fig.readout, [{ key: 'r', label: T.e.r5 }, { key: 'b', label: T.e.b5 }, { key: 'n', label: T.e.need }]);
    function draw() {
      const fn = FN[key];
      const x = xs[key];
      p.clear();
      const lg = (v) => Math.log10(v);
      const line = [];
      const E = [];
      for (let n = 0; n <= N; n++) {
        const b = bound(key, n, x);
        E[n] = Math.abs(rest(fn, n, x));
        if (b > 0) line.push([n, lg(b)]);
      }
      p.seg(p.xd[0], -6, p.xd[1], -6, 'curve faint dash');
      if (line.length) p.path(line, 'curve warm');
      for (let n = 0; n <= N; n++) if (E[n] > 0 && lg(E[n]) >= Y[0] && lg(E[n]) <= Y[1]) p.dot(n, lg(E[n]), 'accent', W < 520 ? 3 : 4.5);
      let need = -1;
      for (let n = N; n >= 0 && E[n] < 1e-6; n--) need = n;
      ro.set('r', sci(E[5]), 'accent');
      ro.set('b', sci(bound(key, 5, x)), 'warm');
      ro.set('n', need < 0 ? T.e.no : T.e.at(need));
      if (x === 0) setNote(fig, T.e.zero);
      else if (key === 'ln' && x > 1) setNote(fig, T.e.bad, 'bad');
      else if (key === 'ln' && x === 1) setNote(fig, T.e.slow, 'warn');
      else if (key === 'ln' && x < -0.5) setNote(fig, T.e.slowN, 'warn');
      else setNote(fig, Math.max(...E) > E[0] * 1.001 ? T.e.hump : T.e.good, 'ok');
    }
    mount();
    draw();
  });

  /* ==================== рисунок 3: модель второго порядка ==================== */
  MC.widget('model', (el) => {
    const fig = F.shell(el, { kicker: T.m.kicker, title: T.m.title });
    const W = widthOf(fig.plot);
    const { f, d, dd } = LOSS;
    let w = -2;
    let eta = 1;
    let trail = [];
    let last = null;
    let anim = null;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.84 : 0.56)), x: LOSS.x, y: LOSS.y, label: T.m.aria, margin: { l: 34, r: 16, t: 32, b: 30 } });
    p.axes({ xLabel: 'w', yCount: 5 });
    let lx = 0;
    for (const [s, c] of [[T.m.loss, 'ink'], [T.m.quad, 'accent'], [T.m.tan, '']]) {
      p.text(p.xd[0], p.yd[1], s, 'lbl ' + c, { dx: lx, dy: -12, layer: 'back' });
      lx += 24 + s.length * 8;
    }
    const stop = () => { if (anim) cancelAnimationFrame(anim); anim = null; };
    const place = (v) => { stop(); w = U.clamp(v, -5, 6); trail = []; last = null; draw(); };
    const hd = p.handle(w, f(w), (q) => place(Math.round(q.x * 20) / 20), 'ink');
    keys(hd, (s) => place(w + s * 0.05));
    function step(h) {
      if (anim) return;
      const from = w;
      const to = w + h;
      trail.push(from);
      last = { promise: model(from, h), was: f(from) };
      const end = () => { anim = null; w = to; draw(); };
      if (calm()) return end();
      const t0 = performance.now();
      const tick = (t) => {
        const q = U.clamp((t - t0) / 600, 0, 1);
        if (q >= 1 || !el.isConnected) return end();
        hd.place(from + h * q, p.iy(p.sy(f(from + h * q))));
        anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    }
    const es = F.slider({ label: T.m.eta, min: 0.2, max: 5, step: 0.1, value: eta, fmt: (v) => fmt(v, 1), oninput: (v) => { eta = v; } });
    fig.controls.append(F.button('play', T.m.newton, () => step(newton(w))), F.button('play', T.m.desc, () => step(-eta * d(w))), F.button('reset', T.m.reset, () => place(-2)), es.el);
    const ro = F.readout(fig.readout, [{ key: 'w', label: '$w$' }, { key: 'l', label: '$L(w)$' }, { key: 'd', label: "$L'(w)$" }, { key: 'h', label: "$-L'/L''$" }]);
    function draw() {
      p.clear('main');
      p.fn(f, 'curve', { n: 480 });
      p.lineSlope(w, f(w), d(w), 'curve faint dash').setAttribute('clip-path', 'url(#' + p.clipId + ')');
      p.fn((v) => model(w, v - w), 'curve accent', { n: 480 });
      const h = newton(w);
      const v = w + h;
      const m = model(w, h);
      p.seg(v, 0, v, m, 'guide');
      p.dot(v, m, 'accent', 4.5, 'main');
      trail.forEach((a) => p.dot(a, f(a), 'faint', 3.5, 'main'));
      hd.place(w, f(w));
      ro.set('w', fmt(w, 4));
      ro.set('l', fmt(f(w), 4));
      ro.set('d', fmt(d(w), 4), d(w) > 0 ? 'warm' : 'accent');
      ro.set('h', fmt(h, 4), 'accent');
      if (Math.abs(d(w)) < 5e-5) setNote(fig, trail.length ? T.m.min(trail.length) : T.m.min0, 'ok');
      else if (!last) setNote(fig, T.m.start(fmt(Math.abs(h), 2)));
      else {
        const worse = f(w) > last.was;
        setNote(fig, T.m.done(trail.length, fmt(last.promise, 3), fmt(f(w), 3)) + (worse ? T.m.over : ''), worse ? 'bad' : '');
      }
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
