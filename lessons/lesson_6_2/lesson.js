/* Урок 6.2 «Выпуклость»: хорда над графиком (cvx-chord), касательная и парабола снизу (cvx-support),
 * потери вдоль отрезка в пространстве параметров (cvx-segment).
 * Чистое ядро MC.convexLesson (функции, наибольшее μ в точке, потери моделей) проверяет tests/js/lessons_optimization.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------------- ядро ------------------------------------- */
  const softplus = (z) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));
  /** Функции одной переменной: значение, производная, вторая производная;
   *  mAt(x) — наибольшее μ, при котором парабола с кривизной μ, касающаяся графика в x, лежит под ним; mu — то же для всех точек сразу. */
  const FN = {
    loss: {
      f: (w) => 2.5 * w * w - 9 * w + 8.5, d: (w) => 5 * w - 9, d2: () => 5,
      x: [-0.4, 4], y: [-1, 11], pts: [1, 3], arg: 'w', name: 'L', convex: true,
    },
    abs: {
      f: Math.abs, d: Math.sign, d2: () => 0,
      x: [-3, 3], y: [-0.4, 3.4], pts: [-1, 2], arg: 'x', name: 'f', convex: true,
    },
    soft: {
      f: (x) => softplus(-x), d: (x) => -1 / (1 + Math.exp(x)), d2: (x) => 1 / ((1 + Math.exp(x)) * (1 + Math.exp(-x))),
      x: [-4, 4], y: [-1.5, 4.5], pts: [-3, 2], arg: 'x', name: 'f', convex: true, mAt: () => 0, mu: 0,
    },
    wells: {
      f: (x) => x ** 4 - 3 * x * x + x, d: (x) => 4 * x ** 3 - 6 * x + 1, d2: (x) => 12 * x * x - 6,
      x: [-2.2, 2.2], y: [-5, 5], pts: [-1.3, 1.13], arg: 'x', name: 'f', convex: false, mAt: (x) => 4 * x * x - 6, mu: -6,
    },
    quart: {
      f: (x) => x ** 4 / 12 + (x * x) / 4, d: (x) => x ** 3 / 3 + x / 2, d2: (x) => x * x + 0.5,
      x: [-3, 3], y: [-1.5, 6], pts: [-1, 2], arg: 'x', name: 'f', convex: true, mAt: (x) => 0.5 + (x * x) / 3, mu: 0.5,
    },
    sq: {
      f: (x) => x * x, d: (x) => 2 * x, d2: () => 2,
      x: [-3, 3], y: [-1.5, 6], pts: [-1, 2], arg: 'x', name: 'f', convex: true, mAt: () => 2, mu: 2,
    },
  };
  const FOUR = [[-2, 0], [-0.5, 1], [0.5, 0], [2, 1]]; // признак и класс для логистической регрессии
  /** Потери трёх моделей как функции двух параметров. */
  const LOSS2 = {
    reg: {
      f: (w, b) => ((w + b - 1) ** 2 + (2 * w + b - 4) ** 2) / 2,
      x: [-1, 7], y: [-7, 3], vars: ['w', 'b'], P: [0.5, -5], Q: [5, 1.5], convex: true,
      levels: Array.from({ length: 12 }, (_, i) => 0.12 * (i + 1) ** 2.4),
    },
    log: {
      f: (w, b) => FOUR.reduce((s, [x, y]) => s + softplus((1 - 2 * y) * (w * x + b)), 0) / 4,
      x: [-3, 5], y: [-4, 4], vars: ['w', 'b'], P: [-1.5, 2.5], Q: [3.5, -2], convex: true,
      levels: Array.from({ length: 13 }, (_, i) => 0.52 + 0.022 * (i + 1) ** 2),
    },
    net: {
      f: (u, v) => 2.5 * (u * v) ** 2 - 9 * u * v + 8.5,
      x: [-3, 3], y: [-3, 3], vars: ['u', 'v'], P: [-Math.sqrt(1.8), -Math.sqrt(1.8)], Q: [Math.sqrt(1.8), Math.sqrt(1.8)], convex: false,
      levels: [0.6, 1.2, 2.5, 5, 8.5, 14, 24, 40, 65, 100],
    },
  };
  const lerp = (a, b, t) => (1 - t) * a + t * b;
  /** Функция и хорда на отрезке: значения в доле t и наибольшее превышение функции над хордой. */
  function along(f, P, Q, n = 200) {
    const fp = f(P[0], P[1]);
    const fq = f(Q[0], Q[1]);
    const pts = [];
    let worst = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const v = f(lerp(P[0], Q[0], t), lerp(P[1], Q[1], t));
      pts.push([t, v]);
      worst = Math.max(worst, v - lerp(fp, fq, t));
    }
    return { fp, fq, pts, worst };
  }
  MC.convexLesson = { FN, LOSS2, FOUR, softplus, along, lerp };
  if (!MC.widget) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      fn: 'Функция', reset: 'Сначала',
      a: {
        kicker: 'Рисунок 1', title: 'Хорда и график', aria: 'График функции, хорда между двумя точками и точка отрезка',
        names: { loss: 'потери $L(w)$', abs: '$|x|$', soft: '$\\ln(1 + e^{-x})$', wells: '«две ямы»' },
        t: 'Доля $t$', z: 'точка отрезка', chord: 'высота хорды', val: 'значение функции', gap: 'хорда − функция',
        left: 'левая точка', right: 'правая точка',
        above: 'Хорда не ниже графика на всём отрезке. У этой функции так будет для любых двух точек: она выпукла.',
        flat: 'Обе точки на одном луче: график совпадает с хордой. Функция выпукла, но не строго.',
        same: 'Точки совпали: отрезка нет. Разведите их.',
        lucky: 'Между этими точками хорда над графиком, но для выпуклости так должно быть при любых двух точках. Возьмите точки в разных ямах.',
        fail: (g) => 'График поднимается над хордой, наибольшее превышение ' + g + '. Одной такой пары точек достаточно: функция не выпукла.',
      },
      b: {
        kicker: 'Рисунок 2', title: 'Касательная и парабола под графиком', aria: 'График функции, касательная и касательная парабола с кривизной μ',
        names: { quart: '$\\frac{x^4}{12} + \\frac{x^2}{4}$', sq: '$x^2$', soft: '$\\ln(1 + e^{-x})$', wells: '«две ямы»' },
        mu: 'Кривизна $\\mu$', x: 'Точка $x$',
        d2: '$f\'\'(x)$', here: 'наибольшее $\\mu$ из этой точки', all: 'наибольшее $\\mu$ для всех точек', none: 'нет',
        good: 'Парабола под графиком — из этой точки и из любой другой: функция сильно выпукла с таким μ.',
        zero: 'μ = 0: проверяется только касательная. Она под графиком: функция выпукла.',
        here1: (m) => 'Из этой точки парабола ещё под графиком, но для всех точек годится только μ ≤ ' + m + '. Сдвиньте точку к нулю.',
        soft: 'Далеко справа функция почти прямая, и любая парабола с μ > 0 рано или поздно её обгонит, даже если на рисунке этого не видно. Функция выпукла, но не сильно.',
        cross: 'Парабола вышла над графиком (оранжевый участок): такое μ слишком велико.',
        nonconvex: 'Сама касательная пересекает график, значит, функция не выпукла: не помогает никакое μ ≥ 0.',
        lucky: 'Из этой точки касательная под графиком, но из точек между ямами — нет. Функция не выпукла.',
      },
      c: {
        kicker: 'Рисунок 3', title: 'Потери вдоль отрезка между двумя наборами параметров', ariaMap: 'Линии уровня потерь и отрезок между точками P и Q', aria2: 'Потери и хорда вдоль отрезка',
        names: { reg: '$\\hat y = wx + b$, MSE', log: 'логистическая, log-loss', net: '$\\hat y = uvx$, MSE' },
        map: 'пространство параметров', prof: 'потери на отрезке PQ, по горизонтали — t', t: 'Доля $t$',
        P: 'потери в $P$', Q: 'потери в $Q$', z: 'в точке отрезка', chord: 'на хорде',
        ok: 'Потери на всём отрезке не выше хорды. У этой модели так для любых P и Q: потери выпуклы.',
        lucky: 'Здесь хорда над графиком, но это случайность. Нажмите «Сначала»: между двумя минимумами потери поднимаются до 8,5.',
        bad: (v) => 'Потери поднимаются над хордой на ' + v + '. Потери модели с произведением параметров не выпуклы.',
        same: 'Точки P и Q совпали. Разведите их.',
      },
    },
    en: {
      fn: 'Function', reset: 'Reset',
      a: {
        kicker: 'Figure 1', title: 'The chord and the graph', aria: 'Graph of a function, the chord between two points and a point of the segment',
        names: { loss: 'loss $L(w)$', abs: '$|x|$', soft: '$\\ln(1 + e^{-x})$', wells: '“two wells”' },
        t: 'Fraction $t$', z: 'point of the segment', chord: 'height of the chord', val: 'value of the function', gap: 'chord − function',
        left: 'left point', right: 'right point',
        above: 'The chord is nowhere below the graph on the segment. For this function it is so for any two points: it is convex.',
        flat: 'Both points are on one ray: the graph coincides with the chord. The function is convex, but not strictly.',
        same: 'The points coincide: there is no segment. Move them apart.',
        lucky: 'Between these points the chord is above the graph, but convexity demands it for any two points. Take points in different wells.',
        fail: (g) => 'The graph rises above the chord, by at most ' + g + '. One such pair of points is enough: the function is not convex.',
      },
      b: {
        kicker: 'Figure 2', title: 'The tangent and a parabola under the graph', aria: 'Graph of a function, its tangent and the tangent parabola with curvature μ',
        names: { quart: '$\\frac{x^4}{12} + \\frac{x^2}{4}$', sq: '$x^2$', soft: '$\\ln(1 + e^{-x})$', wells: '“two wells”' },
        mu: 'Curvature $\\mu$', x: 'Point $x$',
        d2: '$f\'\'(x)$', here: 'largest $\\mu$ from this point', all: 'largest $\\mu$ for all points', none: 'none',
        good: 'The parabola is under the graph — from this point and from any other: the function is strongly convex with this μ.',
        zero: 'μ = 0: only the tangent is tested. It is under the graph: the function is convex.',
        here1: (m) => 'From this point the parabola is still under the graph, but only μ ≤ ' + m + ' works for all points. Move the point towards zero.',
        soft: 'Far to the right the function is almost a straight line, and any parabola with μ > 0 overtakes it sooner or later, even if the figure does not show it. The function is convex, but not strongly.',
        cross: 'The parabola has come out above the graph (the orange part): this μ is too large.',
        nonconvex: 'The tangent itself crosses the graph, so the function is not convex: no μ ≥ 0 helps.',
        lucky: 'From this point the tangent is under the graph, but not from the points between the wells. The function is not convex.',
      },
      c: {
        kicker: 'Figure 3', title: 'The loss along the segment between two sets of parameters', ariaMap: 'Level curves of the loss and the segment between the points P and Q', aria2: 'The loss and the chord along the segment',
        names: { reg: '$\\hat y = wx + b$, MSE', log: 'logistic, log-loss', net: '$\\hat y = uvx$, MSE' },
        map: 'parameter space', prof: 'the loss on the segment PQ, t on the horizontal axis', t: 'Fraction $t$',
        P: 'loss at $P$', Q: 'loss at $Q$', z: 'at the point of the segment', chord: 'on the chord',
        ok: 'On the whole segment the loss is not above the chord. For this model it is so for any P and Q: the loss is convex.',
        lucky: 'Here the chord is above the graph, but that is a coincidence. Press “Reset”: between the two minima the loss rises to 8.5.',
        bad: (v) => 'The loss rises above the chord by ' + v + '. The loss of a model with a product of parameters is not convex.',
        same: 'The points P and Q coincide. Move them apart.',
      },
    },
    uz: {
      fn: 'Funksiya', reset: 'Boshidan',
      a: {
        kicker: '1-rasm', title: 'Vatar va grafik', aria: 'Funksiya grafigi, ikki nuqta orasidagi vatar va kesma nuqtasi',
        names: { loss: 'yo‘qotish $L(w)$', abs: '$|x|$', soft: '$\\ln(1 + e^{-x})$', wells: '«ikki chuqurlik»' },
        t: '$t$ ulush', z: 'kesma nuqtasi', chord: 'vatar balandligi', val: 'funksiya qiymati', gap: 'vatar − funksiya',
        left: 'chap nuqta', right: 'o‘ng nuqta',
        above: 'Butun kesmada vatar grafikdan past emas. Bu funksiyada istalgan ikki nuqta uchun shunday: u qavariq.',
        flat: 'Ikkala nuqta bitta nurda: grafik vatar bilan ustma-ust tushadi. Funksiya qavariq, lekin qat’iy emas.',
        same: 'Nuqtalar ustma-ust tushdi: kesma yo‘q. Ularni ajrating.',
        lucky: 'Bu nuqtalar orasida vatar grafikdan yuqorida, lekin qavariqlik uchun istalgan ikki nuqtada shunday bo‘lishi kerak. Nuqtalarni turli chuqurliklardan oling.',
        fail: (g) => 'Grafik vatardan yuqoriga ko‘tariladi, eng katta farq ' + g + '. Bitta shunday juft yetarli: funksiya qavariq emas.',
      },
      b: {
        kicker: '2-rasm', title: 'Grafik ostidagi urinma va parabola', aria: 'Funksiya grafigi, urinma va egriligi μ bo‘lgan urinma parabola',
        names: { quart: '$\\frac{x^4}{12} + \\frac{x^2}{4}$', sq: '$x^2$', soft: '$\\ln(1 + e^{-x})$', wells: '«ikki chuqurlik»' },
        mu: 'Egrilik $\\mu$', x: '$x$ nuqta',
        d2: '$f\'\'(x)$', here: 'shu nuqtadan eng katta $\\mu$', all: 'hamma nuqtalar uchun eng katta $\\mu$', none: 'yo‘q',
        good: 'Parabola grafik ostida — shu nuqtadan ham, istalgan boshqasidan ham: funksiya bunday μ bilan kuchli qavariq.',
        zero: 'μ = 0: faqat urinma tekshiriladi. U grafik ostida: funksiya qavariq.',
        here1: (m) => 'Bu nuqtadan parabola hali grafik ostida, lekin hamma nuqtalar uchun faqat μ ≤ ' + m + ' yaraydi. Nuqtani nolga suring.',
        soft: 'O‘ngda uzoqda funksiya deyarli to‘g‘ri chiziq, va μ > 0 bo‘lgan har qanday parabola ertami-kechmi undan o‘zib ketadi, rasmda ko‘rinmasa ham. Funksiya qavariq, lekin kuchli emas.',
        cross: 'Parabola grafikdan yuqoriga chiqdi (to‘q sariq qism): bunday μ juda katta.',
        nonconvex: 'Urinmaning o‘zi grafikni kesib o‘tadi, demak, funksiya qavariq emas: hech qanday μ ≥ 0 yordam bermaydi.',
        lucky: 'Bu nuqtadan urinma grafik ostida, lekin chuqurliklar orasidagi nuqtalardan unday emas. Funksiya qavariq emas.',
      },
      c: {
        kicker: '3-rasm', title: 'Ikki parametrlar to‘plami orasidagi kesma bo‘ylab yo‘qotish', ariaMap: 'Yo‘qotishning sath chiziqlari va P bilan Q nuqtalar orasidagi kesma', aria2: 'Kesma bo‘ylab yo‘qotish va vatar',
        names: { reg: '$\\hat y = wx + b$, MSE', log: 'logistik, log-loss', net: '$\\hat y = uvx$, MSE' },
        map: 'parametrlar fazosi', prof: 'PQ kesmadagi yo‘qotish, gorizontalda — t', t: '$t$ ulush',
        P: '$P$ dagi yo‘qotish', Q: '$Q$ dagi yo‘qotish', z: 'kesma nuqtasida', chord: 'vatarda',
        ok: 'Butun kesmada yo‘qotish vatardan yuqori emas. Bu modelda istalgan P va Q uchun shunday: yo‘qotish qavariq.',
        lucky: 'Bu yerda vatar grafikdan yuqorida, lekin bu tasodif. «Boshidan» ni bosing: ikki minimum orasida yo‘qotish 8,5 gacha ko‘tariladi.',
        bad: (v) => 'Yo‘qotish vatardan ' + v + ' ga yuqori ko‘tariladi. Parametrlar ko‘paytmasi bor model yo‘qotishi qavariq emas.',
        same: 'P va Q nuqtalar ustma-ust tushdi. Ularni ajrating.',
      },
    },
  });

  const U = MC.util;
  const H = MC.h;
  const F = MC.fig;
  const fmt = (v, d = 3) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const setNote = (fig, text, cls) => {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  };
  const wide = (s) => {
    s.el.style.flexBasis = '100%';
    return s.el;
  };
  /** Ручка с клавиатурой: стрелки двигают точку на step. move(dx, dy) — сдвиг в единицах данных. */
  function handle(p, label, onMove, move, cls) {
    const h = p.handle(0, 0, onMove, cls);
    h.el.setAttribute('aria-label', label);
    h.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      move(d[0], d[1]);
    });
    return h;
  }

  /* ==================== рисунок 1: хорда ==================== */
  MC.widget('cvx-chord', (el) => {
    const fig = F.shell(el, { kicker: T.a.kicker, title: T.a.title });
    const W = widthOf(fig.plot);
    let key = 'loss';
    let fn = FN[key];
    const st = { x: fn.pts.slice(), t: 0.5 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.82 : 0.56)), x: fn.x, y: fn.y, label: T.a.aria });
    const choose = F.seg(['loss', 'abs', 'soft', 'wells'].map((k) => ({ value: k, label: T.a.names[k] })), key, (k) => {
      key = k;
      fn = FN[k];
      st.x = fn.pts.slice();
      setup();
    }, T.fn);
    const tS = F.slider({ label: T.a.t, min: 0, max: 1, step: 0.01, value: st.t, oninput: (v) => {
      st.t = v;
      draw();
    } });
    fig.controls.append(choose.el, wide(tS));
    const ro = F.readout(fig.readout, [
      { key: 'z', label: T.a.z },
      { key: 'c', label: T.a.chord },
      { key: 'f', label: T.a.val },
      { key: 'g', label: T.a.gap },
    ]);
    const put = (i, x) => {
      st.x[i] = U.clamp(x, fn.x[0] + 0.02 * (fn.x[1] - fn.x[0]), fn.x[1] - 0.02 * (fn.x[1] - fn.x[0]));
      draw();
    };
    const hd = [0, 1].map((i) => handle(p, i ? T.a.right : T.a.left, (pt) => put(i, pt.x), (dx) => put(i, st.x[i] + dx * 0.05), 'accent'));
    function setup() {
      p.setDomain(fn.x, fn.y);
      p.axes({ xLabel: fn.arg, yLabel: fn.name + '(' + fn.arg + ')' });
      draw();
    }
    function draw() {
      p.clear('main');
      const [a, b] = st.x;
      const fa = fn.f(a);
      const fb = fn.f(b);
      const z = lerp(a, b, st.t);
      const c = lerp(fa, fb, st.t);
      const v = fn.f(z);
      const over = [];
      let worst = 0;
      for (let i = 0; i <= 200; i++) {
        const t = i / 200;
        const x = lerp(a, b, t);
        const ch = lerp(fa, fb, t);
        const val = fn.f(x);
        worst = Math.max(worst, val - ch);
        over.push(val > ch + 1e-6 ? [x, val] : null);
      }
      p.fn(fn.f, 'curve', { n: 600 });
      if (worst > 1e-6) p.path(over, 'curve thick warm');
      p.seg(a, fa, b, fb, 'curve accent');
      p.seg(z, fn.y[0], z, Math.max(v, c), 'guide');
      p.seg(z, v, z, c, 'curve thick ' + (v > c + 1e-9 ? 'warm' : 'teal'));
      p.dot(z, c, 'accent', 4.5, 'main');
      p.dot(z, v, v > c + 1e-9 ? 'warm' : 'teal', 4.5, 'main');
      hd[0].place(a, fa);
      hd[1].place(b, fb);
      ro.set('z', fmt(z));
      ro.set('c', fmt(c), 'accent');
      ro.set('f', fmt(v), v > c + 1e-9 ? 'warm' : 'teal');
      ro.set('g', fmt(Math.abs(c - v) < 1e-9 ? 0 : c - v), c - v < -1e-9 ? 'warm' : '');
      if (Math.abs(a - b) < 1e-6) setNote(fig, T.a.same);
      else if (worst > 1e-6) setNote(fig, T.a.fail(fmt(worst, 2)), 'warn');
      else if (key === 'wells') setNote(fig, T.a.lucky);
      else if (key === 'abs' && a * b >= 0) setNote(fig, T.a.flat, 'ok');
      else setNote(fig, T.a.above, 'ok');
    }
    setup();
  });

  /* ==================== рисунок 2: касательная и парабола снизу ==================== */
  MC.widget('cvx-support', (el) => {
    const fig = F.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const W = widthOf(fig.plot);
    let key = 'quart';
    let fn = FN[key];
    const st = { x: 1.2, mu: 0.5 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.86 : 0.6)), x: fn.x, y: fn.y, label: T.b.aria });
    const choose = F.seg(['quart', 'sq', 'soft', 'wells'].map((k) => ({ value: k, label: T.b.names[k] })), key, (k) => {
      key = k;
      fn = FN[k];
      setup();
    }, T.fn);
    const xS = F.slider({ label: T.b.x, min: -2, max: 2, step: 0.01, value: st.x, oninput: (v) => {
      st.x = v;
      draw();
    } });
    const mS = F.slider({ label: T.b.mu, min: 0, max: 2.5, step: 0.05, value: st.mu, oninput: (v) => {
      st.mu = v;
      draw();
    } });
    fig.controls.append(choose.el, wide(xS), wide(mS));
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.b.d2 },
      { key: 'h', label: T.b.here },
      { key: 'a', label: T.b.all },
    ]);
    const put = (x) => {
      st.x = U.clamp(x, -2, 2);
      xS.set(st.x);
      draw();
    };
    const hd = handle(p, T.b.x.replace(/\$/g, ''), (pt) => put(pt.x), (dx) => put(st.x + dx * 0.05), 'ink');
    function setup() {
      p.setDomain(fn.x, fn.y);
      p.axes({ xLabel: 'x', yLabel: 'f(x)' });
      draw();
    }
    function draw() {
      p.clear('main');
      const { x, mu } = st;
      const fx = fn.f(x);
      const d = fn.d(x);
      const par = (y) => fx + d * (y - x) + (mu / 2) * (y - x) ** 2;
      p.fn(fn.f, 'curve', { n: 600 });
      p.fn((y) => fx + d * (y - x), 'curve teal thin');
      p.fn(par, 'curve accent');
      const bad = [];
      for (let i = 0; i <= 600; i++) {
        const y = lerp(fn.x[0], fn.x[1], i / 600);
        bad.push(par(y) > fn.f(y) + 1e-6 && Math.abs(y - x) > 1e-3 ? [y, par(y)] : null);
      }
      p.path(bad, 'curve thick warm');
      hd.place(x, fx);
      const here = fn.mAt(x);
      ro.set('d', fmt(fn.d2(x)));
      ro.set('h', here < 0 ? T.b.none : fmt(here), 'accent');
      ro.set('a', fn.mu < 0 ? T.b.none : fmt(fn.mu));
      if (here < 0) setNote(fig, T.b.nonconvex, 'warn');
      else if (key === 'wells') setNote(fig, mu > here + 1e-9 ? T.b.cross : T.b.lucky, mu > here + 1e-9 ? 'warn' : '');
      else if (mu === 0) setNote(fig, T.b.zero, 'ok');
      else if (key === 'soft') setNote(fig, T.b.soft);
      else if (mu <= fn.mu + 1e-9) setNote(fig, T.b.good, 'ok');
      else if (mu <= here + 1e-9) setNote(fig, T.b.here1(fmt(fn.mu)));
      else setNote(fig, T.b.cross, 'warn');
    }
    setup();
  });

  /* ==================== рисунок 3: потери вдоль отрезка ==================== */
  MC.widget('cvx-segment', (el) => {
    const fig = F.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = widthOf(fig.plot);
    const two = W >= 600;
    const cw = two ? Math.floor((W - 20) / 2) : Math.min(W, 460);
    const c1 = H('div', { class: 'p3-cell' }, H('div', { class: 'p3-cap' }, T.c.map));
    const c2 = H('div', { class: 'p3-cell' }, H('div', { class: 'p3-cap' }, T.c.prof));
    fig.plot.appendChild(H('div', { class: 'p3-side' + (two ? ' two' : '') }, c1, c2));
    let key = 'net';
    let fn = LOSS2[key];
    const st = { P: fn.P.slice(), Q: fn.Q.slice(), t: 0.5 };
    const map = new MC.Plot(c1, { width: cw, height: Math.round(cw * 0.92), x: fn.x, y: fn.y, label: T.c.ariaMap, margin: { l: 32, r: 10, t: 14, b: 28 } });
    const pr = new MC.Plot(c2, { width: cw, height: Math.round(cw * (two ? 0.92 : 0.66)), x: [0, 1], y: [0, 1], label: T.c.aria2, margin: { l: 40, r: 14, t: 22, b: 28 } });
    const choose = F.seg(['net', 'reg', 'log'].map((k) => ({ value: k, label: T.c.names[k] })), key, (k) => {
      key = k;
      fn = LOSS2[k];
      restart();
      setup();
    }, T.fn);
    const tS = F.slider({ label: T.c.t, min: 0, max: 1, step: 0.01, value: st.t, oninput: (v) => {
      st.t = v;
      draw();
    } });
    const restart = () => {
      st.P = fn.P.slice();
      st.Q = fn.Q.slice();
      st.t = 0.5;
      tS.set(0.5);
    };
    fig.controls.append(choose.el, wide(tS), F.button('reset', T.reset, () => {
      restart();
      draw();
    }));
    const ro = F.readout(fig.readout, [
      { key: 'P', label: T.c.P },
      { key: 'Q', label: T.c.Q },
      { key: 'z', label: T.c.z },
      { key: 'c', label: T.c.chord },
    ]);
    const put = (k, x, y) => {
      const mx = 0.03 * (fn.x[1] - fn.x[0]);
      const my = 0.03 * (fn.y[1] - fn.y[0]);
      st[k] = [U.clamp(x, fn.x[0] + mx, fn.x[1] - mx), U.clamp(y, fn.y[0] + my, fn.y[1] - my)];
      draw();
    };
    const hd = {};
    for (const k of ['P', 'Q']) hd[k] = handle(map, k, (pt) => put(k, pt.x, pt.y), (dx, dy) => put(k, st[k][0] + dx * 0.1, st[k][1] + dy * 0.1), 'accent');
    function setup() {
      map.setDomain(fn.x, fn.y);
      map.axes({ grid: false, xLabel: fn.vars[0], yLabel: fn.vars[1] });
      map.contours(fn.f, fn.levels, { nx: 130, major: (c, i) => i % 3 === 0 });
      draw();
    }
    function draw() {
      const { P, Q, t } = st;
      const A = along(fn.f, P, Q);
      const z = [lerp(P[0], Q[0], t), lerp(P[1], Q[1], t)];
      const v = fn.f(z[0], z[1]);
      const c = lerp(A.fp, A.fq, t);
      const bad = A.worst > 1e-6;
      map.clear('main');
      map.seg(P[0], P[1], Q[0], Q[1], 'curve accent', 'main');
      map.dot(z[0], z[1], bad && v > c ? 'warm' : 'teal', 5, 'main');
      for (const k of ['P', 'Q']) {
        const right = st[k][0] > (fn.x[0] + fn.x[1]) / 2;
        map.text(st[k][0], st[k][1], k, 'lbl ink', { dx: right ? 14 : -14, dy: right ? -8 : 18, anchor: right ? 'start' : 'end', layer: 'main' });
        hd[k].place(st[k][0], st[k][1]);
      }
      const hi = Math.max(A.fp, A.fq, ...A.pts.map((q) => q[1]));
      pr.setDomain([0, 1], [0, Math.max(hi * 1.12, 0.5)]);
      pr.axes({ yLabel: 'L', xTicks: [0, 0.25, 0.5, 0.75, 1], zero: true });
      pr.clear();
      pr.path(A.pts, 'curve');
      if (bad) pr.path(A.pts.map((q) => (q[1] > lerp(A.fp, A.fq, q[0]) + 1e-6 ? q : null)), 'curve thick warm');
      pr.seg(0, A.fp, 1, A.fq, 'curve accent');
      pr.seg(t, v, t, c, 'guide');
      pr.dot(t, c, 'accent', 4.5);
      pr.dot(t, v, bad && v > c ? 'warm' : 'teal', 4.5);
      ro.set('P', fmt(A.fp));
      ro.set('Q', fmt(A.fq));
      ro.set('z', fmt(v), bad && v > c ? 'warm' : 'teal');
      ro.set('c', fmt(c), 'accent');
      if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 1e-6) setNote(fig, T.c.same);
      else if (bad) setNote(fig, T.c.bad(fmt(A.worst, 2)), 'warn');
      else setNote(fig, fn.convex ? T.c.ok : T.c.lucky, fn.convex ? 'ok' : '');
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
