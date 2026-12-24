/* Урок 1.2 «Функция»: вертикальная прямая (vertical), цепочка композиции на трёх шкалах (compose),
 * горизонтальная прямая и обратная функция (inverse), модель с двумя параметрами (model).
 * MC.functionLesson проверяет tests/js/lessons_functions.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- вычисления ------------------------------------- */
  // сквозной пример урока: время доставки f, штраф за опоздание p, перевод минут в часы h
  const f = (x) => 4 * x + 10;
  const p = (t) => Math.max(0, t - 30);
  const h = (t) => t / 60;
  /** Кривые первого рисунка: at(x) — все y, для которых точка (x; y) лежит на кривой. */
  const CURVES = {
    parabola: { at: (x) => [x * x - 2], isFn: true },
    circle: { at: (x) => (Math.abs(x) > 2 ? [] : Math.abs(x) === 2 ? [0] : [Math.sqrt(4 - x * x), -Math.sqrt(4 - x * x)]), isFn: false },
    half: { at: (x) => (Math.abs(x) > 2 ? [] : [Math.sqrt(Math.max(0, 4 - x * x))]), isFn: true },
    side: { at: (x) => (x < -2 ? [] : x === -2 ? [0] : [Math.sqrt(x + 2), -Math.sqrt(x + 2)]), isFn: false },
  };
  /** Функции третьего рисунка: solve(y) — все решения f(x) = y. */
  const INV = {
    line: { f: (x) => 2 * x - 1, solve: (y) => [(y + 1) / 2] },
    cube: { f: (x) => (x * x * x) / 4, solve: (y) => [Math.cbrt(4 * y)] },
    sq: { f: (x) => x * x, solve: (y) => (y < 0 ? [] : y === 0 ? [0] : [-Math.sqrt(y), Math.sqrt(y)]) },
    sqr: { f: (x) => (x < 0 ? NaN : x * x), solve: (y) => (y < 0 ? [] : [Math.sqrt(y)]) },
  };
  const DATA = [[1, 15], [3, 21], [5, 31], [8, 41]];
  /** Средний квадрат ошибки модели ŷ = wx + b на данных урока. */
  const mse = (w, b) => DATA.reduce((s, [x, y]) => s + (w * x + b - y) ** 2, 0) / DATA.length;
  /** Лучшие w и b (наименьший средний квадрат ошибки). */
  function best() {
    const n = DATA.length;
    const mx = DATA.reduce((s, d) => s + d[0], 0) / n;
    const my = DATA.reduce((s, d) => s + d[1], 0) / n;
    const w = DATA.reduce((s, d) => s + (d[0] - mx) * (d[1] - my), 0) / DATA.reduce((s, d) => s + (d[0] - mx) ** 2, 0);
    return { w, b: my - w * mx };
  }
  const CHAINS = {
    pf: { g1: f, g2: p, d1: [0, 10], d2: [0, 50], d3: [0, 50], t1: 1, t2: 10, t3: 10 },
    fp: { g1: p, g2: f, d1: [0, 10], d2: [0, 50], d3: [0, 50], t1: 1, t2: 10, t3: 10 },
    hf: { g1: f, g2: h, d1: [0, 10], d2: [0, 50], d3: [0, 1], t1: 1, t2: 10, t3: 0.2 },
  };
  MC.functionLesson = { f, p, h, CURVES, INV, DATA, mse, best, CHAINS };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      v: {
        kicker: 'Рисунок 1', title: 'Тест вертикальной прямой', aria: 'Кривая и вертикальная прямая', curve: 'Кривая', half: 'полуокружность', x0: 'Прямая $x = x_0$', grip: 'Вертикальная прямая',
        n: 'точек пересечения', y: 'значения $y$', v: 'вся кривая', yes: 'график функции', no: 'не график',
        two: 'Одному входу x₀ отвечают два значения y. Одной такой прямой достаточно: кривая — не график функции.',
        oneBad: 'На этой прямой одна точка, но это ничего не доказывает: сдвиньте прямую — у других входов значений два.',
        zero: 'Пересечений нет: x₀ не входит в область определения. Это не нарушает определения функции.',
        one: 'Ровно одно значение. У этой кривой так на каждой прямой, которая её пересекает: это график функции.',
      },
      c: {
        kicker: 'Рисунок 2', title: 'Композиция: два шага подряд', aria: 'Три шкалы: вход, промежуточное значение, выход', order: 'Порядок', x: 'Вход $x$',
        opt: { pf: '$p(f(x))$', fp: '$f(p(x))$', hf: '$h(f(x))$' },
        rows: { pf: ['x, км', 'f(x), мин', 'p(f(x)), штраф'], fp: ['x', 'p(x)', 'f(p(x))'], hf: ['x, км', 'f(x), мин', 'h(f(x)), ч'] },
        in: 'вход', mid: 'после первого шага', out: 'выход',
        pf0: 'Успели: время не больше 30 минут, штраф равен нулю. Все входы от 0 до 5 км склеились в одно значение — восстановить расстояние по штрафу нельзя.',
        pf1: (x, t, y) => 'Доставка на ' + x + ' км занимает ' + t + ' мин, опоздание — ' + y + ' мин. Правее 5 км разные входы снова дают разные выходы.',
        fp: 'Порядок другой — функция другая: p(x) = 0 при всех x до 30, и на выходе всегда 10. К тому же p получает километры вместо минут — формула посчиталась, но смысла в ней нет.',
        hf: 'Оба шага различают входы: разные x дают разные выходы, линии не сходятся в одну точку. Такую цепочку можно пройти назад.',
      },
      i: {
        kicker: 'Рисунок 3', title: 'Горизонтальная прямая и обратная функция', aria: 'График функции, горизонтальная прямая и отражение в прямой y = x', fn: 'Функция', y0: 'Уровень $y_0$', show: 'отражение в $y = x$', grip: 'Горизонтальная прямая',
        opt: { line: '$2x - 1$', cube: '$x^3/4$', sq: '$x^2$', sqr: '$x^2,\\ x \\ge 0$' },
        n: 'решений $f(x) = y_0$', s: 'решения', inv: 'обратная', yes: 'есть', no: 'нет',
        two: (a, b) => 'Уровню отвечают два входа: ' + a + ' и ' + b + '. Обратная должна была бы вернуть оба сразу — это невозможно. Отражённая кривая не проходит тест вертикальной прямой.',
        none: 'Решений нет: y₀ не входит в множество значений, и обратная в этой точке не определена.',
        one: (y, x) => 'Единственное решение: f⁻¹(' + y + ') = ' + x + '. Точка (x; y) графика f и точка (y; x) графика f⁻¹ симметричны относительно прямой y = x.',
        touch: 'На этом уровне решение одно, но на любом уровне выше их два — обратной функции нет.',
      },
      m: {
        kicker: 'Рисунок 4', title: 'Одна формула — два взгляда', aria1: 'Данные и прямая модели', aria2: 'Плоскость параметров: точка — пара (w; b)', cap1: 'функция от $x$ при выбранных $w$, $b$', cap2: 'та же модель — точка $(w; b)$',
        w: 'Вес $w$', b: 'Сдвиг $b$', L: 'потери $L(w, b)$', y6: '$\\hat y(6)$', worst: 'наибольшая ошибка', grip: 'Параметры модели',
        low: 'Почти лучшая прямая для этих четырёх точек: наименьшие возможные потери здесь — 0,77.',
        slope: 'Прямая слишком пологая или слишком крутая: меняйте w — наклон, прибавку минут на каждый километр.',
        shift: 'Ошибки в среднем одного знака: прямая идёт мимо точек целиком. Меняйте b — он сдвигает её вверх и вниз.',
      },
    },
    en: {
      v: {
        kicker: 'Figure 1', title: 'The vertical line test', aria: 'A curve and a vertical line', curve: 'Curve', half: 'semicircle', x0: 'Line $x = x_0$', grip: 'Vertical line',
        n: 'intersection points', y: 'values of $y$', v: 'the whole curve', yes: 'a graph', no: 'not a graph',
        two: 'One input x₀ corresponds to two values of y. A single line like this is enough: the curve is not the graph of a function.',
        oneBad: 'There is one point on this line, but that proves nothing: move the line and other inputs will have two values.',
        zero: 'No intersections: x₀ is not in the domain. This does not violate the definition of a function.',
        one: 'Exactly one value. For this curve it is so on every line that meets it: it is the graph of a function.',
      },
      c: {
        kicker: 'Figure 2', title: 'Composition: two steps in a row', aria: 'Three scales: input, intermediate value, output', order: 'Order', x: 'Input $x$',
        opt: { pf: '$p(f(x))$', fp: '$f(p(x))$', hf: '$h(f(x))$' },
        rows: { pf: ['x, km', 'f(x), min', 'p(f(x)), penalty'], fp: ['x', 'p(x)', 'f(p(x))'], hf: ['x, km', 'f(x), min', 'h(f(x)), h'] },
        in: 'input', mid: 'after the first step', out: 'output',
        pf0: 'On time: at most 30 minutes, so the penalty is zero. All inputs from 0 to 5 km are glued into one value — the distance cannot be recovered from the penalty.',
        pf1: (x, t, y) => 'A delivery over ' + x + ' km takes ' + t + ' min and is late by ' + y + ' min. To the right of 5 km different inputs give different outputs again.',
        fp: 'A different order is a different function: p(x) = 0 for all x up to 30, and the output is always 10. Besides, p receives kilometers instead of minutes: the formula computes, but it makes no sense.',
        hf: 'Both steps tell inputs apart: different x give different outputs, the lines never meet at one point. Such a chain can be walked backwards.',
      },
      i: {
        kicker: 'Figure 3', title: 'The horizontal line and the inverse function', aria: 'The graph of a function, a horizontal line and the reflection in the line y = x', fn: 'Function', y0: 'Level $y_0$', show: 'reflection in $y = x$', grip: 'Horizontal line',
        opt: { line: '$2x - 1$', cube: '$x^3/4$', sq: '$x^2$', sqr: '$x^2,\\ x \\ge 0$' },
        n: 'solutions of $f(x) = y_0$', s: 'solutions', inv: 'inverse', yes: 'exists', no: 'none',
        two: (a, b) => 'Two inputs correspond to this level: ' + a + ' and ' + b + '. The inverse would have to return both at once, which is impossible. The reflected curve fails the vertical line test.',
        none: 'No solutions: y₀ is not in the range, and the inverse is undefined at this point.',
        one: (y, x) => 'A single solution: f⁻¹(' + y + ') = ' + x + '. The point (x, y) of the graph of f and the point (y, x) of the graph of f⁻¹ are symmetric about the line y = x.',
        touch: 'There is one solution at this level, but at every higher level there are two — the inverse function does not exist.',
      },
      m: {
        kicker: 'Figure 4', title: 'One formula, two views', aria1: 'The data and the line of the model', aria2: 'The parameter plane: a point is a pair (w, b)', cap1: 'a function of $x$ for the chosen $w$, $b$', cap2: 'the same model as a point $(w, b)$',
        w: 'Weight $w$', b: 'Bias $b$', L: 'loss $L(w, b)$', y6: '$\\hat y(6)$', worst: 'largest error', grip: 'Model parameters',
        low: 'Almost the best line for these four points: the smallest possible loss here is 0.77.',
        slope: 'The line is too flat or too steep: change w, the slope — the extra minutes per kilometer.',
        shift: 'The errors have the same sign on average: the line misses the points as a whole. Change b — it moves the line up and down.',
      },
    },
    uz: {
      v: {
        kicker: '1-rasm', title: 'Vertikal to‘g‘ri chiziq testi', aria: 'Egri chiziq va vertikal to‘g‘ri chiziq', curve: 'Egri chiziq', half: 'yarim aylana', x0: '$x = x_0$ chizig‘i', grip: 'Vertikal to‘g‘ri chiziq',
        n: 'kesishish nuqtalari', y: '$y$ qiymatlari', v: 'butun egri chiziq', yes: 'funksiya grafigi', no: 'grafik emas',
        two: 'Bitta x₀ kirishga y ning ikki qiymati mos keladi. Shunday bitta chiziq yetarli: egri chiziq — funksiya grafigi emas.',
        oneBad: 'Bu chiziqda bitta nuqta bor, lekin bu hech narsani isbotlamaydi: chiziqni suring — boshqa kirishlarda qiymat ikkita.',
        zero: 'Kesishish yo‘q: x₀ aniqlanish sohasiga kirmaydi. Bu funksiya ta’rifini buzmaydi.',
        one: 'Rosa bitta qiymat. Bu egri chiziqda uni kesadigan har bir chiziqda shunday: bu funksiya grafigi.',
      },
      c: {
        kicker: '2-rasm', title: 'Kompozitsiya: ketma-ket ikki qadam', aria: 'Uch shkala: kirish, oraliq qiymat, chiqish', order: 'Tartib', x: '$x$ kirish',
        opt: { pf: '$p(f(x))$', fp: '$f(p(x))$', hf: '$h(f(x))$' },
        rows: { pf: ['x, km', 'f(x), daq', 'p(f(x)), jarima'], fp: ['x', 'p(x)', 'f(p(x))'], hf: ['x, km', 'f(x), daq', 'h(f(x)), soat'] },
        in: 'kirish', mid: 'birinchi qadamdan keyin', out: 'chiqish',
        pf0: 'Ulgurildi: vaqt 30 daqiqadan oshmaydi, jarima nol. 0 dan 5 km gacha barcha kirishlar bitta qiymatga yopishdi — jarimaga qarab masofani tiklab bo‘lmaydi.',
        pf1: (x, t, y) => x + ' km ga yetkazish ' + t + ' daqiqa oladi, kechikish — ' + y + ' daqiqa. 5 km dan o‘ngda har xil kirishlar yana har xil chiqish beradi.',
        fp: 'Tartib boshqa — funksiya ham boshqa: 30 gacha barcha x larda p(x) = 0, chiqishda esa doim 10. Ustiga-ustak p daqiqa o‘rniga kilometr oladi — formula hisoblanadi, lekin ma’nosi yo‘q.',
        hf: 'Ikkala qadam ham kirishlarni farqlaydi: har xil x har xil chiqish beradi, chiziqlar bir nuqtada uchrashmaydi. Bunday zanjirni orqaga yurib chiqish mumkin.',
      },
      i: {
        kicker: '3-rasm', title: 'Gorizontal to‘g‘ri chiziq va teskari funksiya', aria: 'Funksiya grafigi, gorizontal to‘g‘ri chiziq va y = x ga nisbatan aks', fn: 'Funksiya', y0: '$y_0$ sathi', show: '$y = x$ ga nisbatan aks', grip: 'Gorizontal to‘g‘ri chiziq',
        opt: { line: '$2x - 1$', cube: '$x^3/4$', sq: '$x^2$', sqr: '$x^2,\\ x \\ge 0$' },
        n: '$f(x) = y_0$ yechimlari soni', s: 'yechimlar', inv: 'teskari funksiya', yes: 'bor', no: 'yo‘q',
        two: (a, b) => 'Bu sathga ikki kirish mos keladi: ' + a + ' va ' + b + '. Teskari funksiya ikkalasini birdan qaytarishi kerak bo‘lardi — bu mumkin emas. Aks etgan egri chiziq vertikal to‘g‘ri chiziq testidan o‘tmaydi.',
        none: 'Yechim yo‘q: y₀ qiymatlar to‘plamiga kirmaydi, teskari funksiya bu nuqtada aniqlanmagan.',
        one: (y, x) => 'Yagona yechim: f⁻¹(' + y + ') = ' + x + '. f grafigining (x; y) nuqtasi va f⁻¹ grafigining (y; x) nuqtasi y = x to‘g‘ri chiziqqa nisbatan simmetrik.',
        touch: 'Bu sathda yechim bitta, lekin undan yuqori har qanday sathda ikkita — teskari funksiya yo‘q.',
      },
      m: {
        kicker: '4-rasm', title: 'Bitta formula — ikki nigoh', aria1: 'Ma’lumotlar va model to‘g‘ri chizig‘i', aria2: 'Parametrlar tekisligi: nuqta — (w; b) juft', cap1: 'tanlangan $w$, $b$ da $x$ ning funksiyasi', cap2: 'o‘sha model — $(w; b)$ nuqta',
        w: '$w$ vazn', b: '$b$ siljish', L: '$L(w, b)$ yo‘qotish', y6: '$\\hat y(6)$', worst: 'eng katta xato', grip: 'Model parametrlari',
        low: 'Bu to‘rt nuqta uchun deyarli eng yaxshi to‘g‘ri chiziq: bu yerda mumkin bo‘lgan eng kichik yo‘qotish — 0,77.',
        slope: 'To‘g‘ri chiziq juda yotiq yoki juda tik: w ni — qiyalikni, har bir kilometrga qo‘shiladigan daqiqalarni o‘zgartiring.',
        shift: 'Xatolar o‘rtacha bir xil ishorali: to‘g‘ri chiziq nuqtalardan butunlay chetda. b ni o‘zgartiring — u chiziqni yuqoriga va pastga suradi.',
      },
    },
  });

  const F = MC.fig;
  const K = MC.lineKit;
  const H = MC.h;
  const fmt = (v, d = 2) => U.fmt(v, d);

  /* ==================== рисунок 1: вертикальная прямая ==================== */
  MC.widget('vertical', (el) => {
    const fig = F.shell(el, { kicker: T.v.kicker, title: T.v.title });
    const W = K.widthOf(fig.plot);
    const p1 = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.max(280, W * 0.52)), x: [-3, 3], y: [-3, 3], equal: true, label: T.v.aria });
    const st = { key: 'circle', x: 1 };
    p1.axes({ xLabel: 'x', yLabel: 'y' });
    const seg = F.seg([{ value: 'parabola', label: '$y = x^2 - 2$' }, { value: 'circle', label: '$x^2 + y^2 = 4$' }, { value: 'half', label: T.v.half }, { value: 'side', label: '$x = y^2 - 2$' }], st.key, (k) => { st.key = k; draw(); }, T.v.curve);
    const s = F.slider({ label: T.v.x0, min: -3, max: 3, step: 0.05, value: st.x, oninput: (v) => { st.x = v; draw(); } });
    fig.controls.append(seg.el, s.el);
    const ro = F.readout(fig.readout, [{ key: 'x', label: '$x_0$' }, { key: 'n', label: T.v.n }, { key: 'y', label: T.v.y }, { key: 'v', label: T.v.v }]);
    const g = K.grip(p1, { x: st.x, y: 0, line: true, step: 0.05, label: T.v.grip, text: () => fmt(st.x), onmove(pt) {
      st.x = Math.round(U.clamp(pt.x, -3, 3) * 20) / 20;
      s.set(st.x);
      draw();
    } });
    function draw() {
      const c = CURVES[st.key];
      p1.clear();
      const ts = Array.from({ length: 241 }, (_, i) => (i / 240) * 2 * Math.PI);
      if (st.key === 'circle') p1.path(ts.map((t) => [2 * Math.cos(t), 2 * Math.sin(t)]), 'curve');
      else if (st.key === 'half') p1.path(ts.map((t) => [2 * Math.cos(t / 2), 2 * Math.sin(t / 2)]), 'curve');
      else if (st.key === 'side') p1.path(ts.map((t) => { const y = -3 + (6 * t) / (2 * Math.PI); return [y * y - 2, y]; }), 'curve');
      else p1.fn((x) => x * x - 2, 'curve');
      const ys = c.at(st.x);
      p1.seg(st.x, p1.yd[0], st.x, p1.yd[1], 'curve dash ' + (ys.length > 1 ? 'warm' : 'accent'));
      ys.forEach((y) => p1.dot(st.x, y, ys.length > 1 ? 'warm' : 'accent'));
      g.place(st.x, 0);
      ro.set('x', fmt(st.x), 'accent');
      ro.set('n', String(ys.length));
      ro.set('y', ys.length ? ys.map((y) => fmt(y)).join('; ') : '—', ys.length > 1 ? 'warm' : '');
      ro.set('v', c.isFn ? T.v.yes : T.v.no);
      K.note(fig, ys.length > 1 ? T.v.two : ys.length === 0 ? T.v.zero : c.isFn ? T.v.one : T.v.oneBad, ys.length > 1 ? 'warn' : ys.length && c.isFn ? 'ok' : '');
    }
    draw();
  });

  /* ==================== рисунок 2: композиция на трёх шкалах ==================== */
  MC.widget('compose', (el) => {
    const fig = F.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = K.widthOf(fig.plot);
    const p1 = new MC.Plot(fig.plot, { width: W, height: 310, x: [0, 1], y: [0, 310], label: T.c.aria, margin: { l: 22, r: 22, t: 0, b: 0 } });
    const st = { key: 'pf', x: 7 };
    const Y = [262, 152, 42];
    const seg = F.seg(['pf', 'fp', 'hf'].map((k) => ({ value: k, label: T.c.opt[k] })), st.key, (k) => { st.key = k; axes(); draw(); }, T.c.order);
    const s = F.slider({ label: T.c.x, min: 0, max: 10, step: 0.5, value: st.x, oninput: (v) => { st.x = v; draw(); } });
    fig.controls.append(seg.el, s.el);
    const ro = F.readout(fig.readout, [{ key: 'a', label: T.c.in }, { key: 'b', label: T.c.mid }, { key: 'c', label: T.c.out }]);
    const g = K.grip(p1, { x: 0.7, y: Y[0], line: true, step: 0.05, label: T.c.in, text: () => fmt(st.x, 1), onmove(pt) {
      st.x = Math.round(U.clamp(pt.x, 0, 1) * 20) / 2;
      s.set(st.x);
      draw();
    } });
    const norm = (v, d) => (v - d[0]) / (d[1] - d[0]);
    function axes() {
      const c = CHAINS[st.key];
      p1.back.replaceChildren();
      [[c.d1, c.t1], [c.d2, c.t2], [c.d3, c.t3]].forEach(([d, t], i) => {
        const n = Math.round((d[1] - d[0]) / t);
        K.line(p1, Y[i], Array.from({ length: n + 1 }, (_, k) => ({ x: k / n, text: fmt(d[0] + k * t, 2) })));
      });
    }
    function draw() {
      const c = CHAINS[st.key];
      const pts = (x) => {
        const u = c.g1(x);
        return [norm(x, c.d1), norm(u, c.d2), norm(c.g2(u), c.d3), u, c.g2(u)];
      };
      p1.clear();
      for (let x = 0; x <= 10; x++) {
        const q = pts(x);
        p1.seg(q[0], Y[0] - 26, q[1], Y[1] + 3, 'curve faint'); // под числами верхней шкалы
        p1.seg(q[1], Y[1] - 26, q[2], Y[2] + 3, 'curve faint');
      }
      const q = pts(st.x);
      p1.arrow(q[0], Y[0] - 26, q[1], Y[1] + 7, 'accent');
      p1.arrow(q[1], Y[1] - 26, q[2], Y[2] + 7, 'warm');
      p1.dot(q[1], Y[1], 'accent', 5.5);
      p1.dot(q[2], Y[2], 'warm', 5.5);
      T.c.rows[st.key].forEach((t, i) => {
        // подпись шкалы — с того края, куда не приходят линии
        const right = i > 0 && (st.key === 'fp' || (st.key === 'pf' && i === 2));
        K.halo(p1.text(right ? 1 : 0, Y[i], t, 'lbl' + (i === 0 ? ' ink' : i === 1 ? ' accent' : ' warm'), { dx: right ? 8 : -8, dy: i ? -12 : -24, anchor: right ? 'end' : 'start' }));
      });
      g.place(q[0], Y[0]);
      ro.set('a', 'x = ' + fmt(st.x, 1));
      ro.set('b', fmt(q[3], 1), 'accent');
      ro.set('c', fmt(q[4], 3), 'warm');
      K.note(fig, st.key === 'pf' ? (q[4] === 0 ? T.c.pf0 : T.c.pf1(fmt(st.x, 1), fmt(q[3], 1), fmt(q[4], 1))) : T.c[st.key], st.key === 'hf' ? 'ok' : st.key === 'fp' ? 'warn' : '');
    }
    axes();
    draw();
  });

  /* ==================== рисунок 3: обратная функция ==================== */
  MC.widget('inverse', (el) => {
    const fig = F.shell(el, { kicker: T.i.kicker, title: T.i.title });
    const W = K.widthOf(fig.plot);
    const p1 = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.max(300, W * 0.58)), x: [-3, 3], y: [-3, 3], equal: true, label: T.i.aria });
    p1.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { key: 'sq', y: 2.25, show: true };
    const seg = F.seg(['line', 'cube', 'sq', 'sqr'].map((k) => ({ value: k, label: T.i.opt[k] })), st.key, (k) => { st.key = k; draw(); }, T.i.fn);
    const s = F.slider({ label: T.i.y0, min: -2.75, max: 2.75, step: 0.25, value: st.y, oninput: (v) => { st.y = v; draw(); } });
    const ch = F.check(T.i.show, true, (on) => { st.show = on; draw(); });
    fig.controls.append(seg.el, s.el, ch.el);
    const ro = F.readout(fig.readout, [{ key: 'y', label: '$y_0$' }, { key: 'n', label: T.i.n }, { key: 's', label: T.i.s }, { key: 'i', label: T.i.inv }]);
    const g = K.grip(p1, { x: 0, y: st.y, line: true, step: 0.25, label: T.i.grip, text: () => fmt(st.y), onmove(pt) {
      // стрелки двигают по горизонтали «прямой» (o.line) — переводим их в сдвиг уровня
      const y = pt.y === st.y && pt.x !== 0 ? st.y + Math.sign(pt.x) * Math.max(0.25, Math.abs(pt.x)) : pt.y;
      st.y = U.clamp(Math.round(y * 4) / 4, -2.75, 2.75);
      s.set(st.y);
      draw();
    } });
    function draw() {
      const c = INV[st.key];
      p1.clear();
      const pts = [];
      for (let i = 0; i <= 600; i++) {
        const x = p1.xd[0] + ((p1.xd[1] - p1.xd[0]) * i) / 600;
        const y = c.f(x);
        pts.push(Number.isFinite(y) ? [x, y] : null);
      }
      if (st.show) {
        p1.seg(-3, -3, 3, 3, 'guide');
        const at = st.y > 0 ? -2.3 : 2.3; // подпись — с той стороны, где нет линии уровня
        K.halo(p1.text(at, at, 'y = x', 'lbl', { dx: 10, dy: 14 }));
        p1.path(pts.map((q) => q && [q[1], q[0]]), 'curve warm' + (st.key === 'sq' ? ' dash' : ''));
      }
      p1.path(pts, 'curve');
      p1.seg(p1.xd[0], st.y, p1.xd[1], st.y, 'curve dash accent thin');
      const xs = c.solve(st.y);
      const small = W < 480;
      xs.forEach((x) => {
        p1.seg(x, st.y, x, 0, 'guide');
        p1.dot(x, st.y, 'accent');
        p1.dot(x, 0, 'accent', 3.5);
        if (st.show) {
          p1.dot(st.y, x, 'warm');
          p1.seg(x, st.y, st.y, x, 'curve faint dash');
        }
      });
      if (!small) p1.text(p1.xd[0], st.y, 'y = y₀', 'lbl accent', { dx: 6, dy: -7 });
      g.place(0, st.y);
      const has = st.key !== 'sq';
      ro.set('y', fmt(st.y), 'accent');
      ro.set('n', String(xs.length));
      ro.set('s', xs.length ? xs.map((x) => fmt(x)).join('; ') : '—');
      ro.set('i', has ? T.i.yes : T.i.no, has ? '' : 'warm');
      if (xs.length > 1) K.note(fig, T.i.two(fmt(xs[0]), fmt(xs[1])), 'warn');
      else if (!xs.length) K.note(fig, T.i.none);
      else if (!has) K.note(fig, T.i.touch);
      else K.note(fig, T.i.one(fmt(st.y), fmt(xs[0])), 'ok');
    }
    draw();
  });

  /* ==================== рисунок 4: модель и её параметры ==================== */
  MC.widget('model', (el) => {
    const fig = F.shell(el, { kicker: T.m.kicker, title: T.m.title });
    const W = K.widthOf(fig.plot);
    const two = W >= 600;
    const cw = two ? Math.floor((W - 20) / 2) : W;
    const grid = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    const c1 = H('div', { class: 'p3-cell' }, H('div', { class: 'p3-cap' }, F.rich(T.m.cap1)));
    const c2 = H('div', { class: 'p3-cell' }, H('div', { class: 'p3-cap' }, F.rich(T.m.cap2)));
    grid.append(c1, c2);
    fig.plot.appendChild(grid);
    const hh = Math.round(cw * (two ? 0.9 : 0.72));
    const a = new MC.Plot(c1, { width: cw, height: hh, x: [0, 10], y: [0, 60], label: T.m.aria1, margin: { l: 34, r: 12 } });
    const b = new MC.Plot(c2, { width: cw, height: hh, x: [0, 8], y: [0, 30], label: T.m.aria2, margin: { l: 34, r: 12 } });
    a.axes({ xLabel: 'x', yLabel: 'y' });
    b.axes({ xLabel: 'w', yLabel: 'b', grid: false });
    b.contours(mse, [2, 10, 30, 70, 130, 210, 320, 460, 640], { nx: 110 });
    const st = { w: 2, b: 24 };
    const sw = F.slider({ label: T.m.w, min: 0, max: 8, step: 0.1, value: st.w, oninput: (v) => { st.w = v; draw(); } });
    const sb = F.slider({ label: T.m.b, min: 0, max: 30, step: 0.5, value: st.b, oninput: (v) => { st.b = v; draw(); } });
    fig.controls.append(sw.el, sb.el);
    const ro = F.readout(fig.readout, [{ key: 'w', label: '$(w' + (MC.lang === 'en' ? ', ' : '; ') + 'b)$' }, { key: 'y', label: T.m.y6 }, { key: 'e', label: T.m.worst }, { key: 'L', label: T.m.L }]);
    const g = K.grip(b, { x: st.w, y: st.b, step: 0.1, label: T.m.grip, text: () => U.pt(st.w, st.b, 1), onmove(pt) {
      // по w шаг 0,1, по b — 0,5 (стрелка сдвигает b сразу на деление)
      const db = pt.y - st.b;
      st.w = Math.round(U.clamp(pt.x, 0, 8) * 10) / 10;
      st.b = U.clamp(Math.abs(Math.abs(db) - 0.1) < 1e-9 ? st.b + Math.sign(db) * 0.5 : Math.round(pt.y * 2) / 2, 0, 30);
      sw.set(st.w);
      sb.set(st.b);
      draw();
    } });
    function draw() {
      a.clear();
      const m = (x) => st.w * x + st.b;
      a.fn(m, 'curve accent');
      let worst = 0;
      let mean = 0;
      for (const [x, y] of DATA) {
        a.seg(x, y, x, m(x), 'curve thin warm');
        a.dot(x, y, 'ink', 4.5);
        const e = m(x) - y;
        if (Math.abs(e) > Math.abs(worst)) worst = e;
        mean += e / DATA.length;
      }
      g.place(st.w, st.b);
      const L = mse(st.w, st.b);
      ro.set('w', U.pt(st.w, st.b, 1), 'accent');
      ro.set('y', fmt(m(6), 1));
      ro.set('e', fmt(worst, 1), 'warm');
      ro.set('L', fmt(L, 2));
      if (L < 1.5) K.note(fig, T.m.low, 'ok');
      else K.note(fig, mean * mean > L / 2 ? T.m.shift : T.m.slope);
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
