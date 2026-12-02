/* Урок 7.76 «Уравнения третьей и четвертой степени» (Куликов, гл. 16, § 3):
 * рисунок 1 «Кубика x³ + px + q» — график y = x³ + px + q и его действительные корни, плоскость (p, q) с кривой
 *   Δ = 0 (27q² = −4p³), табло: Δ, числа u, v формулы Кардано (uv = −p/3) и три корня по формулам (II);
 * рисунок 2 «Метод Феррари по шагам» — для примера урока и упражнений 2 (a)–(c): запись (2), резольвента (3),
 *   её корень y₀, числа m, n (2mn = коэффициенту при x), два квадратных уравнения и корни; на графике — y = f(x),
 *   парабола x² + ax/2 + y₀/2 и прямые ±(mx + n). Все точные выкладки рисунка 2 проверены sympy. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Кубика $x^3 + px + q$: знак $\\Delta$ и формула Кардано',
      t2: 'Метод Феррари по шагам',
      aria1: 'График y = x³ + px + q и его действительные корни',
      aria2: 'Плоскость (p, q): кривая Δ = 0 и текущая точка',
      aria3: 'График четвертой степени, парабола и две прямые метода Феррари',
      p: '$p$', q: '$q$', ex: 'пример',
      delta: '$\\Delta = \\frac{q^2}{4} + \\frac{p^3}{27}$', uv: '$u$, $v$', roots: 'корни $x_1$, $x_2$, $x_3$',
      pos: (d) => '$\\Delta = ' + d + ' > 0$: один действительный корень $x_1 = u + v$ и два мнимых сопряжённых; $u$ и $v$ действительны и различны (точка снаружи «клюва»).',
      zero: (d) => '$\\Delta = ' + d + '$: все корни действительны, есть кратный ($u = v$, $x_2 = x_3 = -u$); точка на кривой $27q^2 = -4p^3$.',
      neg: (d) => '$\\Delta = ' + d + ' < 0$: неприводимый случай — $u$ и $v$ мнимые сопряжённые, а все три корня действительны и различны (точка внутри «клюва»).',
      eq: 'уравнение', step: 'Шаг', reset: 'Заново', stepN: 'шаг', y0: '$y_0$', mn: '$m$, $n$',
      s: [
        'Уравнение (1):',
        'Запись (2) с параметром $y$:',
        'Резольвента (3) и её корень $y_0$:',
        'Коэффициенты правой части при $y = y_0$ и числа $m$, $n$ с $2mn = B$:',
        'Уравнение (4):',
        'Два квадратных уравнения:',
        'Корни:',
      ],
      done: 'Все шаги пройдены. Синяя парабола и оранжевые прямые пересекаются над действительными корнями (точки на оси).',
      more: (k, n) => 'Показано шагов: ' + k + ' из ' + n + '. Нажмите «Шаг».',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The cubic $x^3 + px + q$: the sign of $\\Delta$ and Cardano’s formula',
      t2: 'Ferrari’s method step by step',
      aria1: 'Graph of y = x³ + px + q and its real roots',
      aria2: 'The (p, q) plane: the curve Δ = 0 and the current point',
      aria3: 'Graph of the quartic, the parabola and the two lines of Ferrari’s method',
      p: '$p$', q: '$q$', ex: 'example',
      delta: '$\\Delta = \\frac{q^2}{4} + \\frac{p^3}{27}$', uv: '$u$, $v$', roots: 'roots $x_1$, $x_2$, $x_3$',
      pos: (d) => '$\\Delta = ' + d + ' > 0$: one real root $x_1 = u + v$ and two complex conjugate ones; $u$ and $v$ are real and distinct (the point is outside the “beak”).',
      zero: (d) => '$\\Delta = ' + d + '$: all roots are real and one is multiple ($u = v$, $x_2 = x_3 = -u$); the point lies on the curve $27q^2 = -4p^3$.',
      neg: (d) => '$\\Delta = ' + d + ' < 0$: the irreducible case — $u$ and $v$ are complex conjugates, yet all three roots are real and distinct (the point is inside the “beak”).',
      eq: 'equation', step: 'Step', reset: 'Reset', stepN: 'step', y0: '$y_0$', mn: '$m$, $n$',
      s: [
        'Equation (1):',
        'Form (2) with the parameter $y$:',
        'The resolvent (3) and its root $y_0$:',
        'Coefficients of the right-hand side at $y = y_0$ and numbers $m$, $n$ with $2mn = B$:',
        'Equation (4):',
        'Two quadratic equations:',
        'Roots:',
      ],
      done: 'All steps are shown. The blue parabola and the orange lines meet above the real roots (dots on the axis).',
      more: (k, n) => 'Steps shown: ' + k + ' of ' + n + '. Press “Step”.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$x^3 + px + q$ kubik: $\\Delta$ ishorasi va Kardano formulasi',
      t2: 'Ferrari usuli qadamma-qadam',
      aria1: 'y = x³ + px + q grafigi va uning haqiqiy ildizlari',
      aria2: '(p, q) tekisligi: Δ = 0 egri chiziq va joriy nuqta',
      aria3: 'To‘rtinchi darajali grafik, Ferrari usulining parabolasi va ikki to‘g‘ri chizig‘i',
      p: '$p$', q: '$q$', ex: 'misol',
      delta: '$\\Delta = \\frac{q^2}{4} + \\frac{p^3}{27}$', uv: '$u$, $v$', roots: '$x_1$, $x_2$, $x_3$ ildizlar',
      pos: (d) => '$\\Delta = ' + d + ' > 0$: bitta haqiqiy ildiz $x_1 = u + v$ va ikkita qo‘shma mavhum ildiz; $u$ va $v$ haqiqiy va har xil (nuqta «tumshuq»dan tashqarida).',
      zero: (d) => '$\\Delta = ' + d + '$: barcha ildizlar haqiqiy, karralisi bor ($u = v$, $x_2 = x_3 = -u$); nuqta $27q^2 = -4p^3$ egri chiziqda.',
      neg: (d) => '$\\Delta = ' + d + ' < 0$: keltirilmaydigan hol — $u$ va $v$ qo‘shma mavhum sonlar, lekin uchala ildiz haqiqiy va har xil (nuqta «tumshuq» ichida).',
      eq: 'tenglama', step: 'Qadam', reset: 'Qaytadan', stepN: 'qadam', y0: '$y_0$', mn: '$m$, $n$',
      s: [
        '(1) tenglama:',
        '$y$ parametrli (2) yozuv:',
        '(3) rezolventa va uning $y_0$ ildizi:',
        '$y = y_0$ da o‘ng tomon koeffitsiyentlari va $2mn = B$ shartli $m$, $n$ sonlar:',
        '(4) tenglama:',
        'Ikkita kvadrat tenglama:',
        'Ildizlar:',
      ],
      done: 'Barcha qadamlar ko‘rsatildi. Ko‘k parabola va to‘q sariq to‘g‘ri chiziqlar haqiqiy ildizlar ustida kesishadi (o‘qdagi nuqtalar).',
      more: (k, n) => 'Ko‘rsatilgan qadamlar: ' + k + ' / ' + n + '. «Qadam» tugmasini bosing.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  /** Перенос длинных значений табло вместо обрезки. */
  function wrapReadout(fig) {
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });
  }

  /* ------------------------- комплексные числа ------------------------- */
  const C = (re, im = 0) => ({ re, im });
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const sub = (a, b) => C(a.re - b.re, a.im - b.im);
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const scl = (a, k) => C(a.re * k, a.im * k);
  const div = (a, b) => {
    const d = b.re * b.re + b.im * b.im;
    return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  };
  const abs = (a) => Math.hypot(a.re, a.im);
  const csqrt = (x) => (x >= 0 ? C(Math.sqrt(x)) : C(0, Math.sqrt(-x)));
  /** Кубический корень: из действительного числа — действительный (как у Куликова), иначе — главное значение. */
  function cbrt(z) {
    if (Math.abs(z.im) < 1e-12) return C(Math.cbrt(z.re));
    const r = Math.cbrt(abs(z));
    const t = Math.atan2(z.im, z.re) / 3;
    return C(r * Math.cos(t), r * Math.sin(t));
  }
  /** Число для табло: минус «−», запятая по языку, мнимая единица i. */
  function cfmt(z, d = 3) {
    const k = Math.pow(10, d);
    const re = Math.round(z.re * k) / k;
    const im = Math.round(z.im * k) / k;
    if (im === 0) return U.fmt(re, d);
    const imS = (Math.abs(im) === 1 ? '' : U.fmt(Math.abs(im), d)) + 'i';
    if (re === 0) return (im < 0 ? '−' : '') + imS;
    return U.fmt(re, d) + (im < 0 ? ' − ' : ' + ') + imS;
  }
  /** Число в TeX (для подписи): десятичная запятая {,} в ru/uz, минус. */
  const tnum = (v, d = 3) => U.fmt(v, d).replace('−', '-').replace(',', '{,}');

  /* -------------------- Рисунок 1: x³ + px + q -------------------- */
  function cardano(p, q) {
    const D = (q * q) / 4 + (p * p * p) / 27;
    const s = csqrt(D);
    const z1 = add(C(-q / 2), s);
    const z2 = sub(C(-q / 2), s);
    let u;
    let v;
    if (abs(z1) > 1e-12) {
      u = cbrt(z1);
      v = div(C(-p / 3), u);
    } else if (abs(z2) > 1e-12) {
      v = cbrt(z2);
      u = div(C(-p / 3), v);
    } else {
      u = C(0);
      v = C(0);
    }
    const sum = add(u, v);
    const dif = sub(u, v);
    const h = Math.sqrt(3) / 2;
    const x1 = sum;
    const x2 = add(scl(sum, -0.5), mul(C(0, h), dif));
    const x3 = sub(scl(sum, -0.5), mul(C(0, h), dif));
    return { D, u, v, xs: [x1, x2, x3] };
  }

  const EXAMPLES = [
    { label: '$\\Delta > 0$', p: 6, q: -20 },
    { label: '$\\Delta = 0$', p: -3, q: 2 },
    { label: '$\\Delta < 0$', p: -7, q: 6 },
  ];

  MC.widget('cubic', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let p = cfg.p !== undefined ? cfg.p : -7;
    let q = cfg.q !== undefined ? cfg.q : 6;
    const exIndex = () => EXAMPLES.findIndex((e) => e.p === p && e.q === q);
    const seg = F.seg(EXAMPLES.map((e, i) => ({ value: i, label: e.label })), exIndex(), (i) => {
      p = EXAMPLES[i].p;
      q = EXAMPLES[i].q;
      sp.set(p);
      sq.set(q);
      draw();
    }, T.ex);
    const sp = F.slider({ label: T.p, min: -10, max: 10, step: 0.5, value: p, fmt: (v) => U.fmt(v, 2), oninput: (v) => {
      p = v;
      seg.set(exIndex());
      draw();
    } });
    const sq = F.slider({ label: T.q, min: -24, max: 24, step: 0.5, value: q, fmt: (v) => U.fmt(v, 2), oninput: (v) => {
      q = v;
      seg.set(exIndex());
      draw();
    } });
    fig.controls.append(seg.el, sp.el, sq.el);
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.delta },
      { key: 'uv', label: T.uv },
      { key: 'x', label: T.roots },
    ]);
    wrapReadout(fig);

    let p1 = null;
    let p2 = null;
    let key = '';
    function build() {
      const W = width(fig);
      if (String(W) === key && p1) return;
      key = String(W);
      fig.plot.replaceChildren();
      const box1 = H('div');
      const box2 = H('div');
      fig.plot.append(box1, box2);
      p1 = new MC.Plot(box1, { width: W, height: Math.round(Math.min(W * 0.62, 380)), x: [-5, 5], y: [-30, 30], label: T.aria1 });
      p1.axes({ xLabel: 'x', yLabel: 'y' });
      p2 = new MC.Plot(box2, { width: W, height: Math.round(Math.min(W * 0.5, 280)), x: [-10, 10], y: [-24, 24], label: T.aria2 });
      p2.axes({ xLabel: 'p', yLabel: 'q' });
    }

    function draw() {
      build();
      const W = width(fig);
      const r = W < 460 ? 3.5 : 4.5;
      const f = (x) => x * x * x + p * x + q;
      p1.clear();
      p1.fn(f, 'curve');
      const res = cardano(p, q);
      const real = res.xs.filter((z) => Math.abs(z.im) < 1e-7).map((z) => z.re);
      for (const x of real) p1.dot(x, 0, 'accent', r);

      p2.clear();
      const beak = (sgn) => {
        const pts = [];
        for (let i = 0; i <= 200; i++) {
          const pp = -10 + (10 * i) / 200;
          pts.push([pp, sgn * 2 * Math.pow(-pp / 3, 1.5)]);
        }
        return pts;
      };
      p2.path(beak(1), 'curve warm');
      p2.path(beak(-1), 'curve warm');
      p2.dot(p, q, res.D < -1e-9 ? 'accent' : res.D > 1e-9 ? '' : 'warm', r + 1);

      const zeroD = Math.abs(res.D) < 1e-9;
      const dS = zeroD ? '0' : U.fmt(res.D, 3);
      ro.set('d', dS);
      ro.set('uv', cfmt(res.u) + ';  ' + cfmt(res.v));
      ro.set('x', res.xs.map((z) => cfmt(z)).join(';  '));
      const dT = zeroD ? '0' : tnum(res.D, 3);
      setNote(fig.note, zeroD ? T.zero(dT) : res.D > 0 ? T.pos(dT) : T.neg(dT));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });

  /* -------------------- Рисунок 2: метод Феррари -------------------- */
  // Точные строки TeX проверены sympy; числа для графика — те же величины в плавающей точке.
  const S6 = Math.sqrt(6);
  const S29 = Math.sqrt(29);
  const QUARTICS = [
    {
      label: 'x⁴ − 2x² + 8x − 3',
      co: [0, -2, 8, -3], y0: 2, m: 2, n: -2,
      tex: [
        'x^4 - 2x^2 + 8x - 3 = 0,\\quad a = 0,\\ b = -2,\\ c = 8,\\ d = -3',
        '\\left(x^2 + \\frac{y}{2}\\right)^2 = (2 + y)\\,x^2 - 8x + \\frac{y^2}{4} + 3',
        'y^3 + 2y^2 + 12y - 40 = (y - 2)(y^2 + 4y + 20) = 0,\\quad y_0 = 2',
        'A = 4,\\ B = -8,\\ C = 4;\\quad m = 2,\\ n = -2',
        '(x^2 + 1)^2 = (2x - 2)^2',
        'x^2 - 2x + 3 = 0,\\qquad x^2 + 2x - 1 = 0',
        'x = 1 \\pm i\\sqrt{2},\\qquad x = -1 \\pm \\sqrt{2}',
      ],
      roots: [-1 + Math.SQRT2, -1 - Math.SQRT2],
    },
    {
      label: '2 (a)',
      co: [2, 2, 1, -7], y0: 1, m: 0, n: S29 / 2,
      tex: [
        'x^4 + 2x^3 + 2x^2 + x - 7 = 0,\\quad a = 2,\\ b = 2,\\ c = 1,\\ d = -7',
        '\\left(x^2 + x + \\frac{y}{2}\\right)^2 = (y - 1)\\,x^2 + (y - 1)\\,x + \\frac{y^2}{4} + 7',
        'y^3 - 2y^2 + 30y - 29 = (y - 1)(y^2 - y + 29) = 0,\\quad y_0 = 1',
        'A = 0,\\ B = 0,\\ C = \\frac{29}{4};\\quad m = 0,\\ n = \\frac{\\sqrt{29}}{2}',
        '\\left(x^2 + x + \\frac{1}{2}\\right)^2 = \\left(\\frac{\\sqrt{29}}{2}\\right)^2',
        'x^2 + x + \\frac{1 - \\sqrt{29}}{2} = 0,\\qquad x^2 + x + \\frac{1 + \\sqrt{29}}{2} = 0',
        'x = \\frac{-1 \\pm \\sqrt{2\\sqrt{29} - 1}}{2},\\qquad x = \\frac{-1 \\pm i\\sqrt{2\\sqrt{29} + 1}}{2}',
      ],
      roots: [(-1 + Math.sqrt(2 * S29 - 1)) / 2, (-1 - Math.sqrt(2 * S29 - 1)) / 2],
    },
    {
      label: '2 (b)',
      co: [-1, -1, 2, -2], y0: -1, m: 0.5, n: -1.5,
      tex: [
        'x^4 - x^3 - x^2 + 2x - 2 = 0,\\quad a = -1,\\ b = -1,\\ c = 2,\\ d = -2',
        '\\left(x^2 - \\frac{x}{2} + \\frac{y}{2}\\right)^2 = \\left(\\frac{5}{4} + y\\right)x^2 - \\left(\\frac{y}{2} + 2\\right)x + \\frac{y^2}{4} + 2',
        'y^3 + y^2 + 6y + 6 = (y + 1)(y^2 + 6) = 0,\\quad y_0 = -1',
        'A = \\frac{1}{4},\\ B = -\\frac{3}{2},\\ C = \\frac{9}{4};\\quad m = \\frac{1}{2},\\ n = -\\frac{3}{2}',
        '\\left(x^2 - \\frac{x}{2} - \\frac{1}{2}\\right)^2 = \\left(\\frac{x}{2} - \\frac{3}{2}\\right)^2',
        'x^2 - x + 1 = 0,\\qquad x^2 - 2 = 0',
        'x = \\frac{1 \\pm i\\sqrt{3}}{2},\\qquad x = \\pm\\sqrt{2}',
      ],
      roots: [Math.SQRT2, -Math.SQRT2],
    },
    {
      label: '2 (c)',
      co: [0, 0, 12, 3], y0: 6, m: S6, n: -S6,
      tex: [
        'x^4 + 12x + 3 = 0,\\quad a = 0,\\ b = 0,\\ c = 12,\\ d = 3',
        '\\left(x^2 + \\frac{y}{2}\\right)^2 = y\\,x^2 - 12x + \\frac{y^2}{4} - 3',
        'y^3 - 12y - 144 = (y - 6)(y^2 + 6y + 24) = 0,\\quad y_0 = 6',
        'A = 6,\\ B = -12,\\ C = 6;\\quad m = \\sqrt{6},\\ n = -\\sqrt{6}',
        '(x^2 + 3)^2 = (\\sqrt{6}\\,x - \\sqrt{6})^2',
        'x^2 - \\sqrt{6}\\,x + 3 + \\sqrt{6} = 0,\\qquad x^2 + \\sqrt{6}\\,x + 3 - \\sqrt{6} = 0',
        'x = \\frac{\\sqrt{6} \\pm i\\sqrt{6 + 4\\sqrt{6}}}{2},\\qquad x = \\frac{-\\sqrt{6} \\pm \\sqrt{4\\sqrt{6} - 6}}{2}',
      ],
      roots: [(-S6 + Math.sqrt(4 * S6 - 6)) / 2, (-S6 - Math.sqrt(4 * S6 - 6)) / 2],
    },
  ];

  MC.widget('ferrari', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let ei = cfg.eq || 0;
    let k = 1; // показано строк вывода (первая — исходное уравнение)
    const seg = F.seg(QUARTICS.map((Q, i) => ({ value: i, label: Q.label })), ei, (v) => {
      ei = v;
      k = 1;
      draw();
    }, T.eq);
    const bStep = F.button(null, T.step, () => {
      if (k < 7) k++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      k = 1;
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.stepN },
      { key: 'y', label: T.y0 },
      { key: 'mn', label: T.mn },
    ]);
    wrapReadout(fig);

    let plot = null;
    let lines = null;
    let key = '';
    function build() {
      const W = width(fig);
      if (String(W) === key && plot) return;
      key = String(W);
      fig.plot.replaceChildren();
      lines = H('div', { class: 'table-wrap' });
      lines.style.marginBottom = '12px';
      const box = H('div');
      fig.plot.append(lines, box);
      plot = new MC.Plot(box, { width: W, height: Math.round(Math.min(W * 0.62, 380)), x: [-3.5, 3.5], y: [-10, 14], label: T.aria3 });
      plot.axes({ xLabel: 'x', yLabel: 'y' });
    }

    function draw() {
      build();
      const Q = QUARTICS[ei];
      const [a, b, c, d] = Q.co;
      const W = width(fig);
      const r = W < 460 ? 3.5 : 4.5;
      // строки вывода
      const rows = [];
      for (let i = 0; i < k; i++) {
        const row = H('p', { class: 'fig-note' });
        row.style.margin = '4px 0';
        row.appendChild(F.rich(T.s[i] + ' $' + Q.tex[i] + '$'));
        rows.push(row);
      }
      lines.replaceChildren(...rows);
      // график
      plot.clear();
      const f = (x) => x * x * x * x + a * x * x * x + b * x * x + c * x + d;
      plot.fn(f, 'curve');
      if (k >= 5) {
        const P = (x) => x * x + (a * x) / 2 + Q.y0 / 2;
        plot.fn(P, 'curve accent');
        plot.fn((x) => Q.m * x + Q.n, 'curve warm');
        plot.fn((x) => -(Q.m * x + Q.n), 'curve warm dash');
        for (const x of Q.roots) {
          plot.seg(x, 0, x, P(x), 'guide');
          plot.dot(x, P(x), 'warm', r - 0.5);
        }
      }
      for (const x of Q.roots) plot.dot(x, 0, 'accent', r);
      ro.set('k', k + ' / 7');
      ro.set('y', k >= 3 ? U.fmt(Q.y0, 3) : '—');
      ro.set('mn', k >= 4 ? U.fmt(Q.m, 3) + ';  ' + U.fmt(Q.n, 3) : '—');
      setNote(fig.note, k >= 7 ? T.done : T.more(k, 7));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
