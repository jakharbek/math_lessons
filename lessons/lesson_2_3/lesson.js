/* Урок 2.3 «Правила дифференцирования»: прямоугольник u × v (product), теорема Лагранжа (mvt),
 * знаки f′ и f″ (signs). Чистая математика — MC.rulesLesson; её проверяет tests/js/lessons_calculus.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- математика ------------------------------------- */
  const run = {
    f: (x) => x / (x * x + 1),
    d: (x) => (1 - x * x) / (x * x + 1) ** 2,
    dd: (x) => (2 * x * (x * x - 3)) / (x * x + 1) ** 3,
  };
  /** Пары множителей: стороны прямоугольника u, v и их производные. */
  const PAIRS = {
    pow: { u: (x) => x * x, du: (x) => 2 * x, v: (x) => x ** 3, dv: (x) => 3 * x * x, x0: 1, label: '$x^2 \\cdot x^3$', un: 'u = x²', vn: 'v = x³' },
    exp: { u: (x) => x, du: () => 1, v: Math.exp, dv: Math.exp, x0: 1, label: '$x \\cdot e^x$', un: 'u = x', vn: 'v = eˣ' },
    run: { u: (x) => x, du: () => 1, v: (x) => 1 / (x * x + 1), dv: (x) => (-2 * x) / (x * x + 1) ** 2, x0: 1, label: '$x \\cdot \\frac{1}{x^2+1}$', un: 'u = x', vn: 'v = 1/(x²+1)' },
  };
  /** Куски приращения площади, делённые на шаг h. */
  function pieces(p, x, h) {
    const u = p.u(x);
    const v = p.v(x);
    const du = p.u(x + h) - u;
    const dv = p.v(x + h) - v;
    return { u, v, du, dv, a: (v * du) / h, b: (u * dv) / h, c: (du * dv) / h, sum: (p.u(x + h) * p.v(x + h) - u * v) / h, lim: p.du(x) * v + u * p.dv(x) };
  }
  const FN = {
    run: { ...run, x: [-4, 4], y: [-0.75, 0.75], dy: [-0.3, 1.15], ddy: [-1.7, 1.7], x0: 0.5, ab: [0, 3], label: '$\\frac{x}{x^2+1}$' },
    cub: { f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, dd: (x) => 6 * x, x: [-2.4, 2.4], y: [-7, 7], dy: [-4.5, 14.5], ddy: [-15, 15], x0: -1.6, ab: [-2, 1.6], label: '$x^3 - 3x$' },
    flat: { f: (x) => x ** 3, d: (x) => 3 * x * x, dd: (x) => 6 * x, x: [-1.6, 1.6], y: [-4.3, 4.3], dy: [-1.5, 8], ddy: [-10, 10], x0: -0.8, ab: [-1, 1.5], label: '$x^3$' },
    quart: { f: (x) => x ** 4 / 2 - x * x, d: (x) => 2 * x ** 3 - 2 * x, dd: (x) => 6 * x * x - 2, x: [-1.8, 1.8], y: [-0.8, 2.2], dy: [-8, 8], ddy: [-4, 17], x0: 0.5, ab: [-1.2, 1.5], label: '$\\frac{x^4}{2} - x^2$' },
    abs: { f: Math.abs, d: (x) => (x === 0 ? NaN : Math.sign(x)), x: [-2, 2], y: [-0.4, 2.3], ab: [-1, 1.5], kink: 0, label: '$|x|$' },
  };
  /** Все точки c ∈ (a; b), где f′(c) равна среднему наклону; излом (kink) точкой c не считается. */
  function mvtPoints(fn, a, b, n = 4000) {
    const k = (fn.f(b) - fn.f(a)) / (b - a);
    const g = (x) => fn.d(x) - k;
    const out = [];
    let p = null;
    for (let i = 1; i < n; i++) {
      const x = a + ((b - a) * i) / n;
      const v = g(x);
      if (fn.kink !== undefined && p && p.x < fn.kink && x > fn.kink) { p = { x, v }; continue; }
      if (p && p.v !== 0 && v !== 0 && p.v * v < 0) {
        let lo = p.x;
        let hi = x;
        for (let j = 0; j < 60; j++) {
          const m = (lo + hi) / 2;
          if (g(lo) * g(m) <= 0) hi = m;
          else lo = m;
        }
        out.push((lo + hi) / 2);
      } else if (v === 0 && fn.kink === undefined) out.push(x);
      p = { x, v };
    }
    return { k, c: out };
  }
  /** Что за точка: up / down, max / min / flat (f′ = 0 без смены знака), infl (f″ меняет знак). */
  function kindAt(fn, x, eps) {
    const root0 = (g) => { // ближайший ноль g в пределах eps
      for (let i = 0; i <= 40; i++) {
        const s = x - eps + (2 * eps * i) / 40;
        const t = s + eps / 20;
        if (g(s) === 0 || g(s) * g(t) < 0) return true;
      }
      return Math.abs(g(x)) < 1e-9;
    };
    const L = fn.d(x - 2 * eps);
    const R = fn.d(x + 2 * eps);
    if (L > 0 && R < 0) return 'max';
    if (L < 0 && R > 0) return 'min';
    if (Math.abs(fn.d(x)) < 3 * eps * eps + 1e-9 && L * R > 0) return 'flat';
    if (root0(fn.dd) && fn.dd(x - 2 * eps) * fn.dd(x + 2 * eps) < 0) return 'infl';
    return fn.d(x) > 0 ? 'up' : 'down';
  }
  MC.rulesLesson = { PAIRS, FN, pieces, mvtPoints, kindAt };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      func: 'Функция', pair: 'Множители', step: 'шаг $h$', x: 'точка $x$', a: 'левый конец $a$', b: 'правый конец $b$', none: 'нет',
      p: {
        kicker: 'Рисунок 1', title: 'Из чего складывается прирост площади $uv$', aria: 'Прямоугольник со сторонами u и v и его приращение',
        s1: '$v\\,\\Delta u/h$', s2: '$u\\,\\Delta v/h$', s3: 'уголок $/h$', s4: "$\\Delta(uv)/h \\to u'v + uv'$",
        note: (c, s, l) => 'Уголок, делённый на h: ' + c + '. Сумма трёх кусков ' + s + ', предел ' + l + '. Уменьшайте шаг.',
        small: (s, l) => 'Уголок почти исчез: ' + s + ' против предела ' + l + '. Остались две полоски — два слагаемых правила.',
        neg: ' Сторона v убывает: полоска под верхним краем отрезается, её вклад отрицателен.',
      },
      m: {
        kicker: 'Рисунок 2', title: 'Касательная, параллельная секущей', aria: 'График, секущая и параллельные ей касательные',
        k: 'наклон секущей', c: 'точки $c$', fc: "$f'(c)$",
        one: (c, k) => 'Точка c = ' + c + ': касательная в ней имеет наклон ' + k + ' — тот же, что у секущей.',
        many: (n, k) => 'Точек c с наклоном ' + k + ' здесь ' + n + '. Теорема обещает хотя бы одну, их может быть несколько.',
        bad: 'Точки c нет. Отрезок накрывает x = 0, где |x| не дифференцируема: условие теоремы нарушено.',
        all: 'Отрезок не содержит излома: функция на нём линейна, и подходит любая внутренняя точка.',
      },
      s: {
        kicker: 'Рисунок 3', title: "Как $f'$ и $f''$ описывают график", aria: 'Функция, раскрашенная по знаку производной', ariaD: 'График первой производной', ariaDD: 'График второй производной',
        tan: 'касательная',
        up: 'f′ > 0: функция растёт', down: 'f′ < 0: функция убывает', cup: 'f″ > 0: изгиб чашей.', dome: 'f″ < 0: изгиб куполом.',
        max: 'Локальный максимум: f′ меняет знак с «+» на «−», f″ < 0.', min: 'Локальный минимум: f′ меняет знак с «−» на «+», f″ > 0.',
        flat: 'f′ = 0, но знак f′ по обе стороны одинаков: экстремума нет, это «полочка» — и точка перегиба.', infl: 'Точка перегиба: f″ меняет знак, изгиб сменяется.',
      },
    },
    en: {
      func: 'Function', pair: 'Factors', step: 'step $h$', x: 'point $x$', a: 'left end $a$', b: 'right end $b$', none: 'none',
      p: {
        kicker: 'Figure 1', title: 'What the growth of the area $uv$ consists of', aria: 'A rectangle with sides u and v and its increment',
        s1: '$v\\,\\Delta u/h$', s2: '$u\\,\\Delta v/h$', s3: 'corner $/h$', s4: "$\\Delta(uv)/h \\to u'v + uv'$",
        note: (c, s, l) => 'The corner divided by h: ' + c + '. The three pieces add up to ' + s + ', the limit is ' + l + '. Decrease the step.',
        small: (s, l) => 'The corner has almost vanished: ' + s + ' against the limit ' + l + '. Two strips remain: the two terms of the rule.',
        neg: ' The side v decreases: the strip under the top edge is cut off, and its contribution is negative.',
      },
      m: {
        kicker: 'Figure 2', title: 'A tangent parallel to the secant', aria: 'A graph, its secant and the tangents parallel to it',
        k: 'secant slope', c: 'points $c$', fc: "$f'(c)$",
        one: (c, k) => 'The point c = ' + c + ': the tangent there has slope ' + k + ', the same as the secant.',
        many: (n, k) => 'Here there are ' + n + ' points c with slope ' + k + '. The theorem promises at least one; there may be several.',
        bad: 'There is no point c. The interval covers x = 0, where |x| is not differentiable: the condition of the theorem fails.',
        all: 'The interval does not contain the kink: the function is linear on it, and any interior point will do.',
      },
      s: {
        kicker: 'Figure 3', title: "How $f'$ and $f''$ describe the graph", aria: 'The function coloured by the sign of its derivative', ariaD: 'Graph of the first derivative', ariaDD: 'Graph of the second derivative',
        tan: 'tangent',
        up: 'f′ > 0: the function increases', down: 'f′ < 0: the function decreases', cup: 'f″ > 0: bends like a cup.', dome: 'f″ < 0: bends like a dome.',
        max: 'A local maximum: f′ changes sign from “+” to “−”, f″ < 0.', min: 'A local minimum: f′ changes sign from “−” to “+”, f″ > 0.',
        flat: 'f′ = 0, but f′ has the same sign on both sides: no extremum, just a flat spot, which is also an inflection point.', infl: 'An inflection point: f″ changes sign, and so does the bending.',
      },
    },
    uz: {
      func: 'Funksiya', pair: 'Ko‘paytuvchilar', step: '$h$ qadam', x: '$x$ nuqta', a: 'chap uch $a$', b: 'o‘ng uch $b$', none: 'yo‘q',
      p: {
        kicker: '1-rasm', title: '$uv$ yuzning o‘sishi nimalardan yig‘iladi', aria: 'Tomonlari u va v bo‘lgan to‘g‘ri to‘rtburchak va uning orttirmasi',
        s1: '$v\\,\\Delta u/h$', s2: '$u\\,\\Delta v/h$', s3: 'burchakcha $/h$', s4: "$\\Delta(uv)/h \\to u'v + uv'$",
        note: (c, s, l) => 'h ga bo‘lingan burchakcha: ' + c + '. Uch bo‘lak yig‘indisi ' + s + ', limit ' + l + '. Qadamni kamaytiring.',
        small: (s, l) => 'Burchakcha deyarli yo‘qoldi: ' + s + ', limit esa ' + l + '. Ikki yo‘lak qoldi — qoidaning ikki qo‘shiluvchisi.',
        neg: ' v tomon kamayadi: yuqori chet ostidagi yo‘lak kesib tashlanadi, hissasi manfiy.',
      },
      m: {
        kicker: '2-rasm', title: 'Kesuvchiga parallel urinma', aria: 'Grafik, kesuvchi va unga parallel urinmalar',
        k: 'kesuvchi qiyaligi', c: '$c$ nuqtalar', fc: "$f'(c)$",
        one: (c, k) => 'c = ' + c + ' nuqta: undagi urinma qiyaligi ' + k + ' — kesuvchinikidek.',
        many: (n, k) => 'Qiyaligi ' + k + ' bo‘lgan c nuqtalar bu yerda ' + n + ' ta. Teorema kamida bittasini va’da qiladi, ular bir nechta bo‘lishi mumkin.',
        bad: 'c nuqta yo‘q. Kesma x = 0 ni qoplaydi, u yerda |x| differensiallanuvchi emas: teorema sharti buzilgan.',
        all: 'Kesmada sinish yo‘q: funksiya unda chiziqli va istalgan ichki nuqta mos keladi.',
      },
      s: {
        kicker: '3-rasm', title: "$f'$ va $f''$ grafikni qanday tasvirlaydi", aria: 'Hosila ishorasi bo‘yicha bo‘yalgan funksiya', ariaD: 'Birinchi hosila grafigi', ariaDD: 'Ikkinchi hosila grafigi',
        tan: 'urinma',
        up: 'f′ > 0: funksiya o‘sadi', down: 'f′ < 0: funksiya kamayadi', cup: 'f″ > 0: kosa kabi egilgan.', dome: 'f″ < 0: gumbaz kabi egilgan.',
        max: 'Lokal maksimum: f′ ishorasi «+» dan «−» ga o‘zgaradi, f″ < 0.', min: 'Lokal minimum: f′ ishorasi «−» dan «+» ga o‘zgaradi, f″ > 0.',
        flat: 'f′ = 0, lekin f′ ishorasi ikki tomonda bir xil: ekstremum yo‘q, bu «tekis joy» — va burilish nuqtasi.', infl: 'Burilish nuqtasi: f″ ishorasini o‘zgartiradi, egilish almashadi.',
      },
    },
  });

  const F = MC.fig;
  const fmt = (v, d = 3) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const calm = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  /* ==================== рисунок 1: прямоугольник u × v ==================== */
  MC.widget('product', (el) => {
    const fig = F.shell(el, { kicker: T.p.kicker, title: T.p.title });
    const W = widthOf(fig.plot);
    const Hh = Math.round(W * (W < 520 ? 0.86 : 0.56));
    let key = 'pow';
    let x = 1;
    let h = 0.3;
    const p = new MC.Plot(fig.plot, { width: W, height: Hh, x: [0, 1], y: [0, 1], label: T.p.aria, margin: { l: 44, r: 18, t: 30, b: 50 } });
    const seg = F.seg(Object.keys(PAIRS).map((k) => ({ value: k, label: PAIRS[k].label })), key, (k) => { key = k; draw(); }, T.pair);
    const xs = F.slider({ label: T.x, min: 0.4, max: 1.6, step: 0.05, value: x, oninput: (v) => { x = v; draw(); } });
    const hs = F.slider({ label: T.step, min: -3, max: -0.301, step: 0.001, value: Math.log10(h), map: (v) => 10 ** v, fmt: (v) => fmt(v, v < 0.0995 ? 4 : 3), oninput: (v) => { h = v; draw(); } });
    let anim = null;
    const setH = (v) => { h = v; hs.set(Math.log10(v)); draw(); };
    const play = F.button('play', 'h → 0', () => {
      if (anim) return;
      if (calm()) return setH(0.001);
      const from = h < 0.0011 ? 0.5 : h;
      const t0 = performance.now();
      const tick = (t) => {
        const q = U.clamp((t - t0) / 2600, 0, 1);
        setH(from * (0.001 / from) ** q);
        anim = q < 1 && el.isConnected ? requestAnimationFrame(tick) : null;
      };
      anim = requestAnimationFrame(tick);
    });
    fig.controls.append(seg.el, xs.el, hs.el, play);
    const ro = F.readout(fig.readout, ['s1', 's2', 's3', 's4'].map((k) => ({ key: k, label: T.p[k] })));

    function draw() {
      const P = PAIRS[key];
      const q = pieces(P, x, h);
      const u1 = q.u + q.du;
      const v1 = q.v + q.dv;
      // масштаб — по прямоугольнику с шагом 0,5: при уменьшении h картинка не прыгает
      const big = pieces(P, x, 0.5);
      p.setDomain([0, (big.u + big.du) * 1.12], [0, Math.max(big.v, big.v + big.dv) * 1.14]);
      p.axes({ grid: false, xCount: W < 520 ? 4 : 7, yCount: 5 });
      p.clear();
      p.polygon([[0, 0], [q.u, 0], [q.u, q.v], [0, q.v]], 'cell', 'main');
      p.polygon([[q.u, 0], [u1, 0], [u1, q.v], [q.u, q.v]], 'area', 'main');
      p.polygon([[0, q.v], [q.u, q.v], [q.u, v1], [0, v1]], 'area warm', 'main');
      p.polygon([[q.u, q.v], [u1, q.v], [u1, v1], [q.u, v1]], 'cell', 'main');
      p.polygon([[q.u, q.v], [u1, q.v], [u1, v1], [q.u, v1]], 'poly faint', 'main');
      p.path([[0, q.v], [q.u, q.v], [q.u, 0]], 'curve thin');
      p.path([[0, v1], [u1, v1], [u1, 0]], q.dv < 0 ? 'curve dash' : 'curve');
      // подписи: внутри, если кусок достаточно широк
      const wx = Math.abs(p.sx(u1) - p.sx(q.u));
      const hy = Math.abs(p.sy(v1) - p.sy(q.v));
      const mid = (a, b) => (a + b) / 2;
      p.text(q.u / 2, Math.min(q.v, v1) / 2, 'uv', 'lbl ink', { anchor: 'middle', dy: 5 });
      if (wx > 34) p.text(mid(q.u, u1), Math.min(q.v, v1) / 2, 'v·Δu', 'lbl accent', { anchor: 'middle', dy: 5 });
      if (hy > 20) p.text(q.u / 2, mid(q.v, v1), (q.dv < 0 ? '−' : '') + 'u·' + (q.dv < 0 ? '|Δv|' : 'Δv'), 'lbl warm', { anchor: 'middle', dy: 5 });
      p.text(0, p.yd[1], P.vn, 'lbl', { dx: 8, dy: -12 });
      p.text(p.xd[1], 0, P.un, 'lbl', { anchor: 'end', dx: 0, dy: 42 });
      ro.set('s1', U.fixed(q.a, 3), 'accent');
      ro.set('s2', U.fixed(q.b, 3), 'warm');
      ro.set('s3', U.fixed(q.c, 3));
      ro.set('s4', U.fixed(q.sum, 2) + ' → ' + U.fixed(q.lim, 2));
      const small = Math.abs(q.c) < 0.02;
      setNote(fig, (small ? T.p.small(U.fixed(q.sum, 3), U.fixed(q.lim, 3)) : T.p.note(U.fixed(q.c, 3), U.fixed(q.sum, 3), U.fixed(q.lim, 3))) + (q.dv < 0 ? T.p.neg : ''), small ? 'ok' : '');
    }
    draw();
  });

  /* ==================== рисунок 2: теорема Лагранжа ==================== */
  MC.widget('mvt', (el) => {
    const fig = F.shell(el, { kicker: T.m.kicker, title: T.m.title });
    const W = widthOf(fig.plot);
    let key = 'cub';
    let fn = FN[key];
    let [a, b] = fn.ab;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.8 : 0.56)), x: fn.x, y: fn.y, label: T.m.aria, margin: { l: 40, r: 16, t: 14, b: 30 } });
    const seg = F.seg(['cub', 'run', 'abs'].map((k) => ({ value: k, label: FN[k].label })), key, (k) => { key = k; fn = FN[k]; [a, b] = fn.ab; setup(); }, T.func);
    fig.controls.append(seg.el);
    const ro = F.readout(fig.readout, [{ key: 'ab', label: '$[a; b]$'.replace('; ', U.sep()) }, { key: 'k', label: T.m.k }, { key: 'c', label: T.m.c }, { key: 'fc', label: T.m.fc }]);
    let ha;
    let hb;
    const GAP = () => (fn.x[1] - fn.x[0]) * 0.08;
    const setA = (v) => { a = U.clamp(v, fn.x[0], b - GAP()); draw(); };
    const setB = (v) => { b = U.clamp(v, a + GAP(), fn.x[1]); draw(); };
    function setup() {
      p.setDomain(fn.x, fn.y);
      p.axes({ xLabel: 'x', yLabel: 'y' });
      p.clear();
      ha = p.handle(a, fn.f(a), (q) => setA(q.x), 'warm');
      hb = p.handle(b, fn.f(b), (q) => setB(q.x), 'warm');
      const st = (fn.x[1] - fn.x[0]) / 80;
      keys(ha, (s) => setA(a + s * st));
      keys(hb, (s) => setB(b + s * st));
      draw();
    }
    let marks = [];
    function draw() {
      p.clear('main');
      marks.forEach((m) => m.remove());
      marks = [];
      const { k, c } = mvtPoints(fn, a, b);
      const linear = fn.kink !== undefined && !(a < fn.kink && b > fn.kink);
      p.fn(fn.f, 'curve faint', { n: 480 });
      p.fn(fn.f, 'curve', { from: a, to: b, n: 480 });
      p.seg(a, fn.f(a), b, fn.f(b), 'curve warm');
      const half = (fn.x[1] - fn.x[0]) * 0.17;
      const pts = linear ? [(a + b) / 2] : c;
      for (const x of pts) {
        p.seg(x - half, fn.f(x) - k * half, x + half, fn.f(x) + k * half, 'curve accent');
        const y0 = p.sy(fn.yd ? 0 : p.yd[0]);
        p.seg(x, fn.f(x), x, p.iy(y0), 'guide');
        marks.push(p.dot(x, fn.f(x), 'accent', 5));
        marks.push(p.text(x, p.yd[0], 'c', 'lbl accent', { dx: 6, dy: -8 }));
      }
      marks.push(p.text(a, fn.f(a), 'a', 'lbl warm', { dx: p.sx(a) < p.px[0] + 20 ? 12 : -18, dy: fn.f(a) > fn.f(b) ? -8 : 20 }));
      marks.push(p.text(b, fn.f(b), 'b', 'lbl warm', { dx: p.sx(b) > p.px[1] - 24 ? -20 : 12, dy: fn.f(b) >= fn.f(a) ? -8 : 20 }));
      ha.place(a, fn.f(a));
      hb.place(b, fn.f(b));
      ro.set('ab', '[' + fmt(a, 2) + U.sep() + fmt(b, 2) + ']');
      ro.set('k', fmt(k, 3), 'warm');
      ro.set('c', linear ? '(' + fmt(a, 2) + U.sep() + fmt(b, 2) + ')' : c.length ? c.map((x) => fmt(x, 2)).join(U.sep()) : T.none, 'accent');
      ro.set('fc', linear || c.length ? fmt(k, 3) : '—', 'accent');
      if (linear) setNote(fig, T.m.all, 'ok');
      else if (!c.length) setNote(fig, T.m.bad, 'bad');
      else setNote(fig, c.length === 1 ? T.m.one(fmt(c[0], 3), fmt(k, 3)) : T.m.many(c.length, fmt(k, 3)), 'ok');
    }
    setup();
  });

  /* ==================== рисунок 3: f, f′, f″ ==================== */
  MC.widget('signs', (el) => {
    const fig = F.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = widthOf(fig.plot);
    let key = 'run';
    let fn = FN[key];
    let x = fn.x0;
    let tan = true;
    const m = { l: 44, r: 16, t: 24, b: 26 };
    const mk = (hh, y, label) => new MC.Plot(fig.plot, { width: W, height: hh, x: fn.x, y, label, margin: m });
    const p0 = mk(Math.round(W * (W < 520 ? 0.62 : 0.42)), fn.y, T.s.aria);
    const p1 = mk(W < 520 ? 140 : 150, fn.dy, T.s.ariaD);
    const p2 = mk(W < 520 ? 140 : 150, fn.ddy, T.s.ariaDD);
    const seg = F.seg(['run', 'cub', 'quart', 'flat'].map((k) => ({ value: k, label: FN[k].label })), key, (k) => { key = k; fn = FN[k]; x = fn.x0; setup(); }, T.func);
    const ck = F.check(T.s.tan, tan, (v) => { tan = v; draw(); });
    fig.controls.append(seg.el, ck.el);
    const ro = F.readout(fig.readout, [{ key: 'x', label: '$x$' }, { key: 'f', label: '$f(x)$' }, { key: 'd', label: "$f'(x)$" }, { key: 'dd', label: "$f''(x)$" }]);
    let hd;
    const setX = (v) => { x = U.clamp(v, fn.x[0], fn.x[1]); draw(); };
    /** График по кускам знака f′: рост — оранжевый, спад — синий. */
    function coloured() {
      const n = 480;
      const at = (i) => fn.x[0] + ((fn.x[1] - fn.x[0]) * i) / n;
      let pts = [];
      let s = 0;
      for (let i = 0; i <= n; i++) {
        const v = at(i);
        const sg = Math.sign(fn.d(v + 1e-9)) || s;
        if (sg !== s && pts.length) {
          pts.push([v, fn.f(v)]);
          p0.path(pts, 'curve thick ' + (s > 0 ? 'warm' : 'accent'), 'back').setAttribute('clip-path', 'url(#' + p0.clipId + ')');
          pts = [];
        }
        pts.push([v, fn.f(v)]);
        s = sg;
      }
      p0.path(pts, 'curve thick ' + (s > 0 ? 'warm' : 'accent'), 'back').setAttribute('clip-path', 'url(#' + p0.clipId + ')');
    }
    function setup() {
      [[p0, fn.y, 'f'], [p1, fn.dy, 'f′'], [p2, fn.ddy, 'f″']].forEach(([p, y, name]) => {
        p.setDomain(fn.x, y);
        p.axes({ xLabel: 'x', yCount: p === p0 ? 5 : 3 });
        p.text(fn.x[0], y[1], name, 'lbl ink', { dy: -8, layer: 'back' });
        p.clear();
      });
      coloured();
      p1.fn(fn.d, 'curve thin', { layer: 'back' });
      p2.fn(fn.dd, 'curve thin', { layer: 'back' });
      hd = p0.handle(x, fn.f(x), (q) => setX(q.x), 'ink');
      keys(hd, (s) => setX(x + (s * (fn.x[1] - fn.x[0])) / 160));
      draw();
    }
    function draw() {
      p0.clear('main');
      p1.clear();
      p2.clear();
      // «прилипание» к круглым критическим точкам, чтобы в них можно было попасть
      const eps = (fn.x[1] - fn.x[0]) / 160;
      for (const c of [-Math.sqrt(3), -1, -1 / Math.sqrt(3), 0, 1 / Math.sqrt(3), 1, Math.sqrt(3)]) if (Math.abs(x - c) < eps * 0.75 && (Math.abs(fn.d(c)) < 1e-9 || Math.abs(fn.dd(c)) < 1e-9)) x = c;
      const y = fn.f(x);
      const d = fn.d(x);
      const dd = fn.dd(x);
      if (tan) p0.lineSlope(x, y, d, 'curve thin');
      const col = Math.abs(d) < 1e-9 ? 'ink' : d > 0 ? 'warm' : 'accent';
      for (const [p, v, c] of [[p1, d, col], [p2, dd, 'teal']]) {
        p.seg(x, p.yd[0], x, p.yd[1], 'guide');
        p.seg(x, 0, x, v, 'curve ' + c);
        p.dot(x, v, c === 'ink' ? '' : c, 5);
      }
      p0.seg(x, y, x, p0.yd[0], 'guide');
      hd.place(x, y);
      ro.set('x', fmt(x, 3));
      ro.set('f', fmt(y, 3));
      ro.set('d', fmt(d, 3), col === 'ink' ? '' : col);
      ro.set('dd', fmt(dd, 3), 'teal');
      const k = kindAt(fn, x, 1e-3);
      if (k === 'up' || k === 'down') setNote(fig, T.s[k] + '; ' + (dd > 0 ? T.s.cup : T.s.dome));
      else setNote(fig, T.s[k], k === 'infl' ? '' : k === 'flat' ? 'warn' : 'ok');
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
