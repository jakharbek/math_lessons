/* Урок 6.5 «Метод Ньютона»: чистое ядро MC.newtonLesson (работает и в Node) и рисунки
   nt-tangent (корень по касательным), nt-model (парабола-модель), nt-scale (масштаб координат). */
(function () {
  'use strict';
  const MC = (globalThis.MC = globalThis.MC || {});

  /* ------------------------------- ядро ------------------------------- */

  /** Уравнения g(x) = 0 для рисунка 1: функция, производная, корень, область, старт. */
  const EQ = {
    sqrt: { g: (x) => x * x - 2, d: (x) => 2 * x, roots: [Math.SQRT2, -Math.SQRT2], x: [-1, 4.2], y: [-3, 9], start: 3 },
    double: { g: (x) => (x - 1) ** 2, d: (x) => 2 * (x - 1), roots: [1], x: [-1, 4.2], y: [-1.5, 6.5], start: 3 },
    cycle: { g: (x) => x ** 3 - 2 * x + 2, d: (x) => 3 * x * x - 2, roots: [-1.7692923542386314], x: [-3, 2.4], y: [-5, 7], start: 0 },
  };

  /** Функции для минимизации (рисунок 2): f и две производные; dom — область определения. */
  const FN = {
    rate: { f: (x) => x - Math.log(x), d: (x) => 1 - 1 / x, h: (x) => 1 / (x * x), min: 1, dom: (x) => x > 0, x: [-0.3, 3.3], y: [0.6, 3.2], start: 0.5, lo: 0.08 },
    cosh: { f: (x) => Math.abs(x) - Math.LN2 + Math.log1p(Math.exp(-2 * Math.abs(x))), d: Math.tanh, h: (x) => 1 / Math.cosh(x) ** 2, min: 0, dom: () => true, x: [-3.4, 3.4], y: [-0.6, 3], start: 1 },
    well: { f: (x) => x ** 4 / 4 - x * x / 2, d: (x) => x ** 3 - x, h: (x) => 3 * x * x - 1, min: 1, dom: () => true, x: [-1.9, 1.9], y: [-0.7, 1.1], start: 0.75 },
  };

  /** Корень по касательным: x ← x − g/g'. Останавливается, если g' = 0 или числа ушли за 1e6. */
  function tangents(eq, x0, n) {
    const xs = [x0];
    for (let i = 0; i < n; i++) {
      const x = xs[xs.length - 1];
      const d = eq.d(x);
      if (Math.abs(eq.g(x)) < 1e-15 || Math.abs(d) < 1e-12 || Math.abs(x) > 1e6) break;
      xs.push(x - eq.g(x) / d);
    }
    return xs;
  }

  /** Минимизация: шаги Ньютона, полные или с дроблением по Армихо. why — почему остановились. */
  function newton(fn, x0, n, damped, c = 0.25) {
    const xs = [x0];
    const etas = [];
    let why = '';
    for (let i = 0; i < n; i++) {
      const x = xs[xs.length - 1];
      const g = fn.d(x);
      const h = fn.h(x);
      if (Math.abs(g) < 1e-13) { why = 'done'; break; }
      if (Math.abs(h) < 1e-9) { why = 'flat'; break; }
      const s = -g / h;
      let eta = 1;
      if (damped) {
        if (g * s > 0) { why = 'up'; break; }
        while (eta > 1e-12 && !(fn.dom(x + eta * s) && fn.f(x + eta * s) <= fn.f(x) + c * eta * g * s + 1e-15)) eta /= 2;
      }
      const z = x + eta * s;
      xs.push(z);
      etas.push(eta);
      if (!fn.dom(z)) { why = 'out'; break; }
      if (Math.abs(z) > 1e4) { why = 'far'; break; }
    }
    return { xs, etas, why };
  }

  /** Функция двух переменных в прежних единицах (u, v); y = v/s — новая единица второй координаты. */
  const F2 = (u, v) => Math.exp(u + v - 0.1) + Math.exp(u - v - 0.1) + Math.exp(-u - 0.1);
  const MIN2 = { u: -Math.LN2 / 2, v: 0 };
  MIN2.f = F2(MIN2.u, 0);

  /** Градиент и гессиан f(x, y) = F2(x, s·y). */
  function deriv2(x, y, s) {
    const a = Math.exp(x + s * y - 0.1);
    const b = Math.exp(x - s * y - 0.1);
    const c = Math.exp(-x - 0.1);
    return { g: [a + b - c, s * (a - b)], H: [[a + b + c, s * (a - b)], [s * (a - b), s * s * (a + b)]] };
  }

  /** Спуск с возвратом по Армихо от η = 1; how: 'newton' | 'grad'. Точки — в единицах (u, v). */
  function descend2(how, s, u0, v0, tol = 1e-6, max = 400) {
    let x = u0;
    let y = v0 / s;
    const pts = [[u0, v0]];
    const c = how === 'newton' ? 0.25 : 0.5;
    const f = (p, q) => F2(p, s * q);
    while (f(x, y) - MIN2.f > tol && pts.length <= max) {
      const { g, H } = deriv2(x, y, s);
      let d = [-g[0], -g[1]];
      if (how === 'newton') {
        const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
        d = [-(H[1][1] * g[0] - H[0][1] * g[1]) / det, -(H[0][0] * g[1] - H[1][0] * g[0]) / det];
      }
      const k = g[0] * d[0] + g[1] * d[1];
      let eta = 1;
      while (eta > 1e-14 && !(f(x + eta * d[0], y + eta * d[1]) <= f(x, y) + c * eta * k)) eta /= 2;
      x += eta * d[0];
      y += eta * d[1];
      pts.push([x, y * s]);
    }
    return pts;
  }

  MC.newtonLesson = { EQ, FN, tangents, newton, F2, MIN2, deriv2, descend2 };
  if (!MC.widget) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      steps: 'Сделано шагов $t$', fn: 'Функция', start: 'Старт',
      a: {
        kicker: 'Рисунок 1', title: 'Корень по касательным', aria: 'График функции g, касательные и точки приближений',
        names: { sqrt: '$x^2 - 2$', double: '$(x - 1)^2$', cycle: '$x^3 - 2x + 2$' },
        x: '$x_t$', g: '$g(x_t)$', e: 'ошибка $|x_t - x^*|$', r: 'во сколько раз меньше прежней',
        go: 'Касательная в x₀ пересекает ось в x₁. Прибавьте шаг.',
        fast: 'Каждый шаг примерно удваивает число верных знаков.',
        lin: 'Корень кратный: g′(1) = 0. Ошибка лишь делится на 2 за шаг.',
        cycle: 'Касательные водят по кругу: 0, 1, 0, 1. К корню метод не придёт.',
        wander: 'Касательные бросают точку из стороны в сторону: рядом с корнем она ещё не была.',
        flat: 'Касательная горизонтальна и ось не пересекает: следующей точки нет.',
        done: 'Ошибка меньше 0,00001: дальше упираемся в точность чисел.',
      },
      b: {
        kicker: 'Рисунок 2', title: 'Шаг в вершину параболы', aria: 'График функции, парабола второго порядка в текущей точке и её вершина',
        names: { rate: '$x - \\ln x$', cosh: '$\\ln\\operatorname{ch}x$', well: '$\\frac{x^4}{4} - \\frac{x^2}{2}$' },
        damp: 'Дробить шаг по Армихо', x: '$x_t$', d: '$f\'(x_t)$', h: '$f\'\'(x_t)$', next: 'следующая точка',
        no: 'нет', out: 'Вершина параболы лежит при x ≤ 0, где функции нет. Включите дробление шага.',
        up: 'Здесь f″ < 0: у параболы вершина — максимум, и шаг ведёт вверх. Дробление не поможет, метод остановлен.',
        down: 'Здесь f″ < 0: вершина параболы — максимум, полный шаг идёт к нему.',
        max: 'Метод пришёл в x = 0. Это точка f′ = 0, но здесь максимум.',
        flat: 'Здесь f″ = 0: параболы нет, есть прямая без вершины.',
        near: 'Парабола почти неотличима от функции у минимума: шаг попадает почти точно.',
        far: 'Вершина параболы дальше от минимума, чем текущая точка: полный шаг ухудшает дело.',
        ok: 'Вершина параболы (пустой кружок) — следующая точка.',
        cut: (v) => 'Полный шаг слишком длинный, правило Армихо оставило от него ' + v + '.',
        gone: 'Шаги растут, точка ушла далеко за край рисунка.',
      },
      c: {
        kicker: 'Рисунок 3', title: 'Другие единицы — другой спуск', aria: 'Линии уровня и пути метода Ньютона и градиентного спуска',
        s: 'Во сколько раз крупнее единица $y$', n: 'шагов Ньютона', g: 'шагов градиентного', fn: 'Ньютон: $f - f^*$ за 2 шага', fg: 'градиентный: $f - f^*$ за 2 шага',
        one: 'Единицы согласованы: градиентный спуск тоже быстрый.',
        many: (a, b) => 'Путь Ньютона прежний, ' + a + '. Градиентному в новых единицах нужно ' + b + '.',
      },
    },
    en: {
      steps: 'Steps made $t$', fn: 'Function', start: 'Start',
      a: {
        kicker: 'Figure 1', title: 'A root by tangents', aria: 'Graph of the function g, tangents and the approximations',
        names: { sqrt: '$x^2 - 2$', double: '$(x - 1)^2$', cycle: '$x^3 - 2x + 2$' },
        x: '$x_t$', g: '$g(x_t)$', e: 'error $|x_t - x^*|$', r: 'times smaller than before',
        go: 'The tangent at x₀ crosses the axis at x₁. Add a step.',
        fast: 'Every step roughly doubles the number of correct digits.',
        lin: 'A multiple root: g′(1) = 0. The error is only halved at each step.',
        cycle: 'The tangents lead in a circle: 0, 1, 0, 1. The method will never reach the root.',
        wander: 'The tangents throw the point from side to side: it has not been near the root yet.',
        flat: 'The tangent is horizontal and does not cross the axis: there is no next point.',
        done: 'The error is below 0.00001: further on we run into the precision of numbers.',
      },
      b: {
        kicker: 'Figure 2', title: 'A step to the vertex of a parabola', aria: 'Graph of the function, the second-order parabola at the current point and its vertex',
        names: { rate: '$x - \\ln x$', cosh: '$\\ln\\cosh x$', well: '$\\frac{x^4}{4} - \\frac{x^2}{2}$' },
        damp: 'Shorten the step by Armijo', x: '$x_t$', d: '$f\'(x_t)$', h: '$f\'\'(x_t)$', next: 'next point',
        no: 'none', out: 'The vertex of the parabola lies at x ≤ 0, where the function does not exist. Turn on step shortening.',
        up: 'Here f″ < 0: the vertex of the parabola is a maximum, and the step leads up. Shortening will not help, the method has stopped.',
        down: 'Here f″ < 0: the vertex of the parabola is a maximum, and the full step goes to it.',
        max: 'The method has come to x = 0. It is a point with f′ = 0, but a maximum.',
        flat: 'Here f″ = 0: there is no parabola, only a line without a vertex.',
        near: 'Near the minimum the parabola is almost the function itself: the step lands almost exactly.',
        far: 'The vertex of the parabola is farther from the minimum than the current point: the full step makes things worse.',
        ok: 'The vertex of the parabola (the hollow circle) is the next point.',
        cut: (v) => 'The full step is too long, the Armijo rule has kept ' + v + ' of it.',
        gone: 'The steps keep growing, the point has left the figure far behind.',
      },
      c: {
        kicker: 'Figure 3', title: 'Other units, another descent', aria: 'Level curves and the paths of Newton’s method and gradient descent',
        s: 'How many times larger the unit of $y$ is', n: 'Newton steps', g: 'gradient steps', fn: 'Newton: $f - f^*$ after 2 steps', fg: 'gradient: $f - f^*$ after 2 steps',
        one: 'The units match: gradient descent is fast too.',
        many: (a, b) => 'Newton’s path is the same, ' + a + '. Gradient descent needs ' + b + ' in the new units.',
      },
    },
    uz: {
      steps: 'Qo‘yilgan qadamlar $t$', fn: 'Funksiya', start: 'Boshlanish',
      a: {
        kicker: '1-rasm', title: 'Urinmalar bo‘yicha ildiz', aria: 'g funksiya grafigi, urinmalar va yaqinlashish nuqtalari',
        names: { sqrt: '$x^2 - 2$', double: '$(x - 1)^2$', cycle: '$x^3 - 2x + 2$' },
        x: '$x_t$', g: '$g(x_t)$', e: 'xato $|x_t - x^*|$', r: 'oldingisidan necha marta kichik',
        go: 'x₀ dagi urinma o‘qni x₁ da kesadi. Qadam qo‘shing.',
        fast: 'Har qadam to‘g‘ri raqamlar sonini taxminan ikki marta oshiradi.',
        lin: 'Ildiz karrali: g′(1) = 0. Xato har qadamda faqat 2 ga bo‘linadi.',
        cycle: 'Urinmalar doira bo‘ylab olib yuradi: 0, 1, 0, 1. Usul ildizga yetmaydi.',
        wander: 'Urinmalar nuqtani u yoqdan bu yoqqa otadi: u hali ildiz yonida bo‘lmagan.',
        flat: 'Urinma gorizontal va o‘qni kesmaydi: keyingi nuqta yo‘q.',
        done: 'Xato 0,00001 dan kichik: bundan keyin sonlar aniqligiga taqalamiz.',
      },
      b: {
        kicker: '2-rasm', title: 'Parabola uchiga qadam', aria: 'Funksiya grafigi, joriy nuqtadagi ikkinchi tartibli parabola va uning uchi',
        names: { rate: '$x - \\ln x$', cosh: '$\\ln\\operatorname{ch}x$', well: '$\\frac{x^4}{4} - \\frac{x^2}{2}$' },
        damp: 'Qadamni Armiho bo‘yicha qisqartirish', x: '$x_t$', d: '$f\'(x_t)$', h: '$f\'\'(x_t)$', next: 'keyingi nuqta',
        no: 'yo‘q', out: 'Parabola uchi x ≤ 0 da, u yerda funksiya yo‘q. Qadamni qisqartirishni yoqing.',
        up: 'Bu yerda f″ < 0: parabola uchi maksimum, qadam yuqoriga olib boradi. Qisqartirish yordam bermaydi, usul to‘xtadi.',
        down: 'Bu yerda f″ < 0: parabola uchi maksimum, to‘liq qadam unga boradi.',
        max: 'Usul x = 0 ga keldi. Bu f′ = 0 nuqta, lekin bu yerda maksimum.',
        flat: 'Bu yerda f″ = 0: parabola yo‘q, uchi yo‘q to‘g‘ri chiziq bor.',
        near: 'Minimum yonida parabola funksiyadan deyarli farq qilmaydi: qadam deyarli aniq tushadi.',
        far: 'Parabola uchi minimumdan joriy nuqtaga qaraganda uzoqroq: to‘liq qadam vaziyatni yomonlashtiradi.',
        ok: 'Parabola uchi (bo‘sh doiracha) keyingi nuqta bo‘ladi.',
        cut: (v) => 'To‘liq qadam juda uzun, Armiho qoidasi undan ' + v + ' qismini qoldirdi.',
        gone: 'Qadamlar o‘sib boryapti, nuqta rasm chetidan uzoqqa chiqib ketdi.',
      },
      c: {
        kicker: '3-rasm', title: 'Boshqa birliklar — boshqa tushish', aria: 'Sath chiziqlari, Nyuton usuli va gradiyent tushish yo‘llari',
        s: '$y$ birligi necha marta yirik', n: 'Nyuton qadamlari', g: 'gradiyent qadamlari', fn: 'Nyuton: 2 qadamda $f - f^*$', fg: 'gradiyent: 2 qadamda $f - f^*$',
        one: 'Birliklar mos: gradiyent tushish ham tez.',
        many: (a, b) => 'Nyuton yo‘li o‘zgarmadi, ' + a + '. Gradiyent tushishga yangi birliklarda ' + b + ' kerak.',
      },
    },
  });

  const U = MC.util;
  const F = MC.fig;
  const fmt = (v, d = 3) => U.fmt(v, d);
  /** Малые числа — с тремя значащими цифрами, совсем малые — «< 0,00001». */
  const small = (v) => {
    const a = Math.abs(v);
    if (a >= 1e5) return (v < 0 ? '< −' : '> ') + '100000';
    if (a < 1e-12) return '0';
    if (a < 1e-5) return '< ' + U.fixed(1e-5, 5);
    return a >= 0.01 ? fmt(v, a >= 100 ? 1 : 4) : fmt(v, 2 - Math.floor(Math.log10(a)));
  };
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const setNote = (fig, text, cls) => {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  };
  const wide = (s) => {
    s.el.style.flexBasis = '100%';
    return s.el;
  };
  const labeled = (label, sg) => MC.h('div', { class: 'ctl', style: { flexBasis: '100%', flexWrap: 'wrap' } }, F.rich(label), sg.el);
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
  const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈'];

  /* ==================== рисунок 1: корень по касательным ==================== */
  MC.widget('nt-tangent', (el) => {
    const fig = F.shell(el, { kicker: T.a.kicker, title: T.a.title });
    const W = widthOf(fig.plot);
    let key = 'sqrt';
    let eq = EQ[key];
    const st = { x: eq.start, n: 2 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.86 : 0.58)), x: eq.x, y: eq.y, label: T.a.aria });
    const choose = F.seg(Object.keys(EQ).map((k) => ({ value: k, label: T.a.names[k] })), key, (k) => {
      key = k;
      eq = EQ[k];
      st.x = eq.start;
      setup();
    }, T.fn);
    const nS = F.slider({ label: T.steps, min: 0, max: 6, step: 1, value: st.n, oninput: (v) => {
      st.n = v;
      draw();
    } });
    fig.controls.append(choose.el, wide(nS));
    const ro = F.readout(fig.readout, [
      { key: 'x', label: T.a.x },
      { key: 'g', label: T.a.g },
      { key: 'e', label: T.a.e },
      { key: 'r', label: T.a.r },
    ]);
    const put = (x) => {
      const w = eq.x[1] - eq.x[0];
      st.x = Math.round(U.clamp(x, eq.x[0] + 0.03 * w, eq.x[1] - 0.03 * w) * 100) / 100;
      draw();
    };
    const hd = handle(p, T.start, (pt) => put(pt.x), (dx) => put(st.x + dx * 0.05), 'ink');
    function setup() {
      p.setDomain(eq.x, eq.y);
      p.axes({ xLabel: 'x', yLabel: 'g(x)' });
      draw();
    }
    function draw() {
      p.clear('main');
      const xs = tangents(eq, st.x, st.n);
      const n = xs.length - 1;
      const err = xs.map((x) => Math.min(...eq.roots.map((r) => Math.abs(x - r))));
      p.fn(eq.g, 'curve', { n: 500 });
      for (let i = 0; i < n; i++) {
        p.seg(xs[i], eq.g(xs[i]), xs[i + 1], 0, 'curve accent' + (i < n - 1 ? ' thin' : ''));
        p.seg(xs[i + 1], 0, xs[i + 1], eq.g(xs[i + 1]), 'guide');
      }
      p.seg(xs[0], 0, xs[0], eq.g(xs[0]), 'guide');
      for (const r of eq.roots) p.dot(r, 0, 'teal', 4, 'main');
      const seen = [];
      xs.forEach((x, i) => {
        if (x < eq.x[0] || x > eq.x[1]) return;
        if (i) p.dot(x, 0, 'accent', 4, 'main');
        if (seen.every((s) => Math.abs(p.sx(s) - p.sx(x)) > 24)) {
          p.text(x, 0, 'x' + SUB[i], 'lbl', { anchor: 'middle', dy: eq.g(x) >= 0 ? 18 : -10, layer: 'main' });
          seen.push(x);
        }
      });
      hd.place(st.x, eq.g(st.x));
      ro.set('x', small(xs[n]) === '0' ? '0' : fmt(xs[n], 6));
      ro.set('g', small(eq.g(xs[n])));
      ro.set('e', small(err[n]), 'accent');
      ro.set('r', n && err[n] > 1e-12 && err[n] < err[n - 1] ? fmt(err[n - 1] / err[n], err[n - 1] / err[n] > 100 ? 0 : 2) : '—');
      if (n < st.n && err[n] > 1e-6) setNote(fig, T.a.flat, 'warn');
      else if (err[n] < 1e-6) setNote(fig, T.a.done, 'ok');
      else if (!n) setNote(fig, T.a.go);
      else if (key === 'double') setNote(fig, T.a.lin, 'warn');
      else if (err[n] < 1e-5) setNote(fig, T.a.done, 'ok');
      else if (n > 1 && Math.abs(xs[n] - xs[n - 2]) < 1e-3 && err[n] > 0.1) setNote(fig, T.a.cycle, 'warn');
      else if (err[n] < 0.5) setNote(fig, T.a.fast, 'ok');
      else if (key === 'cycle') setNote(fig, T.a.wander, 'warn');
      else setNote(fig, T.a.go);
    }
    setup();
  });

  /* ==================== рисунок 2: парабола второго порядка ==================== */
  MC.widget('nt-model', (el) => {
    const fig = F.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const W = widthOf(fig.plot);
    let key = 'rate';
    let fn = FN[key];
    const st = { x: fn.start, n: 0, damp: false };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.86 : 0.58)), x: fn.x, y: fn.y, label: T.b.aria });
    const choose = F.seg(Object.keys(FN).map((k) => ({ value: k, label: T.b.names[k] })), key, (k) => {
      key = k;
      fn = FN[k];
      st.x = fn.start;
      setup();
    }, T.fn);
    const nS = F.slider({ label: T.steps, min: 0, max: 6, step: 1, value: st.n, oninput: (v) => {
      st.n = v;
      draw();
    } });
    const ck = F.check(T.b.damp, st.damp, (v) => {
      st.damp = v;
      draw();
    });
    fig.controls.append(choose.el, wide(nS), ck.el);
    const ro = F.readout(fig.readout, [
      { key: 'x', label: T.b.x },
      { key: 'd', label: T.b.d },
      { key: 'h', label: T.b.h },
      { key: 'n', label: T.b.next },
    ]);
    const put = (x) => {
      const w = fn.x[1] - fn.x[0];
      st.x = Math.round(U.clamp(x, fn.lo || fn.x[0] + 0.03 * w, fn.x[1] - 0.03 * w) * 100) / 100;
      draw();
    };
    const hd = handle(p, T.start, (pt) => put(pt.x), (dx) => put(st.x + dx * 0.05), 'ink');
    function setup() {
      p.setDomain(fn.x, fn.y);
      p.axes({ xLabel: 'x', yLabel: key === 'rate' ? '' : 'f(x)' });
      draw();
    }
    function draw() {
      p.clear('main');
      const run = newton(fn, st.x, st.n, st.damp);
      const xs = run.xs;
      const x = xs[xs.length - 1];
      const inDom = fn.dom(x);
      p.fn((t) => (fn.dom(t) ? fn.f(t) : NaN), 'curve', { n: 600 });
      if (key === 'rate') p.text(3, fn.f(3), 'f(x)', 'lbl', { anchor: 'end', dy: -10, layer: 'main' });
      const dist = (t) => Math.abs((key === 'well' ? Math.abs(t) : t) - fn.min);
      let next = null;
      if (inDom && Math.abs(x) < 1e4) {
        const g = fn.d(x);
        const h = fn.h(x);
        const f0 = fn.f(x);
        const one = newton(fn, x, 1, st.damp);
        p.fn((t) => f0 + g * (t - x) + (h / 2) * (t - x) ** 2, 'curve accent', { n: 600 });
        const vert = Math.abs(h) > 1e-9 ? x - g / h : NaN;
        if (Number.isFinite(vert)) {
          const vy = f0 - (g * g) / (2 * h);
          p.seg(vert, Math.min(vy, fn.dom(vert) ? fn.f(vert) : vy), vert, Math.max(vy, fn.dom(vert) ? fn.f(vert) : vy), 'guide');
          p.dot(vert, vy, 'hollow', 5, 'main');
        }
        if (one.xs.length > 1) next = one.xs[1];
        else if (one.why === 'done') next = x;
        xs.forEach((t, i) => {
          if (i && i < xs.length - 1) p.dot(t, fn.f(t), 'accent', 3, 'main');
        });
        if (xs.length > 1) p.dot(x, f0, 'accent', 5.5, 'main');
        ro.set('x', small(x) === '0' ? '0' : fmt(x, 5));
        ro.set('d', small(g));
        ro.set('h', small(h), h < 0 ? 'warm' : '');
        ro.set('n', next === null ? T.b.no : Math.abs(next) >= 1e5 ? small(next) : Math.abs(next) < 1e-12 ? '0' : fmt(next, 5), 'accent');
        const eta = one.etas[0];
        if (one.why === 'flat') setNote(fig, T.b.flat, 'warn');
        else if (key === 'well' && Math.abs(x) < 1e-3) setNote(fig, T.b.max, 'warn');
        else if (one.why === 'up') setNote(fig, T.b.up, 'warn');
        else if (h < 0) setNote(fig, T.b.down, 'warn');
        else if (next !== null && !fn.dom(next)) setNote(fig, T.b.out, 'warn');
        else if (Math.abs(x) > 20) setNote(fig, T.b.gone, 'warn');
        else if (st.damp && eta < 1) setNote(fig, T.b.cut(fmt(eta, 6)));
        else if (dist(x) < 0.12) setNote(fig, T.b.near, 'ok');
        else if (next !== null && dist(next) > dist(x)) setNote(fig, T.b.far, 'warn');
        else setNote(fig, T.b.ok);
      } else {
        ro.set('x', small(x));
        ro.set('d', '—');
        ro.set('h', '—');
        ro.set('n', T.b.no);
        setNote(fig, inDom ? T.b.gone : T.b.out, 'warn');
      }
      hd.place(st.x, fn.f(st.x));
    }
    setup();
  });

  /* ==================== рисунок 3: масштаб координат ==================== */
  MC.widget('nt-scale', (el) => {
    const fig = F.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = widthOf(fig.plot);
    const st = { s: 5, u: -2, v: 1.4 };
    const D = { x: [-3, 1.6], y: [-1.9, 1.9] };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.86 : 0.62)), x: D.x, y: D.y, label: T.c.aria });
    const sS = F.seg([1, 2, 5, 10].map((v) => ({ value: v, label: String(v) })), st.s, (v) => {
      st.s = v;
      axes();
      draw();
    }, T.c.s.replace(/\$/g, ''));
    fig.controls.append(labeled(T.c.s, sS));
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.c.n },
      { key: 'fn', label: T.c.fn },
      { key: 'g', label: T.c.g },
      { key: 'fg', label: T.c.fg },
    ]);
    const put = (u, v) => {
      st.u = Math.round(U.clamp(u, -2.8, 1.4) * 100) / 100;
      st.v = Math.round(U.clamp(v, -1.75, 1.75) * 100) / 100;
      draw();
    };
    const hd = handle(p, T.start, (pt) => put(pt.x, pt.y), (dx, dy) => put(st.u + dx * 0.05, st.v + dy * 0.05), 'ink');
    function axes() {
      p.axes({ grid: false, xLabel: 'x', yLabel: st.s === 1 ? 'y' : st.s + '·y' });
      p.contours(F2, [0.02, 0.1, 0.3, 0.7, 1.4, 2.5, 4, 6, 9, 13].map((v) => MIN2.f + v), { nx: 120, major: (c, i) => i % 3 === 0 });
    }
    function draw() {
      p.clear('main');
      const a = descend2('newton', st.s, st.u, st.v);
      const b = descend2('grad', st.s, st.u, st.v);
      p.path(b, 'curve warm' + (b.length > 25 ? ' thin' : ''));
      p.path(a, 'curve accent');
      if (b.length <= 40) b.slice(1).forEach((q) => p.dot(q[0], q[1], 'warm', 2.5, 'main'));
      a.slice(1).forEach((q) => p.dot(q[0], q[1], 'accent', 4, 'main'));
      p.dot(MIN2.u, 0, 'ink', 3, 'main');
      hd.place(st.u, st.v);
      const val = (m) => small(F2(...m[Math.min(2, m.length - 1)]) - MIN2.f);
      ro.set('n', String(a.length - 1), 'accent');
      ro.set('g', String(b.length - 1), 'warm');
      ro.set('fn', val(a), 'accent');
      ro.set('fg', val(b), 'warm');
      const cnt = (k) => MC.i18n.count(k, { ru: ['шаг', 'шага', 'шагов'], en: ['step', 'steps'], uz: 'qadam' });
      setNote(fig, st.s === 1 ? T.c.one : T.c.many(cnt(a.length - 1), cnt(b.length - 1)));
    }
    axes();
    draw();
  });
})();
