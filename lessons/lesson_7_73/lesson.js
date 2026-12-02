/* Урок 7.73 «Результант полиномов и исключение переменных» (Куликов, гл. 15, § 3):
 * рисунок 1 «Матрица Сильвестра» — определитель R для выбранных f и g: m строк из коэффициентов f (синий) и
 *   n строк из коэффициентов g (оранжевый), каждая следующая сдвинута на клетку вправо; значение R и НОД(f, g)
 *   (теорема 3.2: R = 0 ⇔ общий делитель положительной степени);
 * рисунок 2 «Исключение x: прямая y = β» — кривые f(x, y) = 0 и g(x, y) = 0, ползунок β и график R(y):
 *   при R(β) = 0 на прямой y = β у f(x, β) и g(x, β) общий корень (или a₀(β) = b₀(β) = 0). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Матрица Сильвестра и результант $R(f, g)$',
      t2: 'Исключение $x$: прямая $y = \\beta$ и корни $R(y)$',
      aria2: 'Кривые f(x, y) = 0 и g(x, y) = 0 на плоскости, горизонтальная прямая y = β и точки пересечения',
      aria3: 'График результанта R(y), корни R на оси',
      pair: 'пара $f$, $g$', sys: 'система', lam: 'число $\\lambda$', beta: 'прямая $y = \\beta$',
      order: 'порядок $m + n$', R: 'результант $R$', g: '$\\text{НОД}(f, g)$',
      Rb: '$R(\\beta)$', common: 'общий корень по $x$', none: 'нет', both0: '$a_0(\\beta) = b_0(\\beta) = 0$',
      zero: (g) => '$R = 0$: у $f$ и $g$ есть общий делитель $' + g + '$ положительной степени (теорема 3.2). Строки матрицы линейно зависимы.',
      nonzero: (r) => '$R = ' + r + ' \\neq 0$: общих делителей положительной степени нет, $\\text{НОД}(f, g) = 1$. Синие строки — сдвиги коэффициентов $f$ ($m$ штук), оранжевые — сдвиги коэффициентов $g$ ($n$ штук).',
      eNote: (b, r, c) => 'На прямой $y = ' + b + '$: $R(' + b + ') ' + r + '$. ' + c,
      eHit: (xs) => 'Есть общий корень $x = ' + xs + '$ — точка пересечения кривых на этой прямой (решение системы).',
      eBoth: 'Старшие коэффициенты $a_0(\\beta)$ и $b_0(\\beta)$ оба равны нулю — $R(\\beta) = 0$, хотя общей точки нет (следствие 3.3).',
      eMiss: 'Общего корня нет: прямая не проходит через точку пересечения. Двигайте $\\beta$ к корню $R(y)$ (синие точки на нижнем графике).',
      eMiss0: 'Общего корня нет: прямая не проходит через точку пересечения.',
      eNoRoots: ' У $R(y)$ нет действительных корней — кривые не пересекаются.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The Sylvester matrix and the resultant $R(f, g)$',
      t2: 'Eliminating $x$: the line $y = \\beta$ and the roots of $R(y)$',
      aria2: 'Curves f(x, y) = 0 and g(x, y) = 0 in the plane, the horizontal line y = β and the intersection points',
      aria3: 'Graph of the resultant R(y), roots of R on the axis',
      pair: 'pair $f$, $g$', sys: 'system', lam: 'number $\\lambda$', beta: 'line $y = \\beta$',
      order: 'order $m + n$', R: 'resultant $R$', g: '$\\gcd(f, g)$',
      Rb: '$R(\\beta)$', common: 'common root in $x$', none: 'none', both0: '$a_0(\\beta) = b_0(\\beta) = 0$',
      zero: (g) => '$R = 0$: $f$ and $g$ have the common divisor $' + g + '$ of positive degree (Theorem 3.2). The rows of the matrix are linearly dependent.',
      nonzero: (r) => '$R = ' + r + ' \\neq 0$: no common divisors of positive degree, $\\gcd(f, g) = 1$. Blue rows are shifts of the coefficients of $f$ ($m$ of them), orange rows are shifts of the coefficients of $g$ ($n$ of them).',
      eNote: (b, r, c) => 'On the line $y = ' + b + '$: $R(' + b + ') ' + r + '$. ' + c,
      eHit: (xs) => 'There is a common root $x = ' + xs + '$ — an intersection point of the curves on this line (a solution of the system).',
      eBoth: 'Both leading coefficients $a_0(\\beta)$ and $b_0(\\beta)$ vanish — $R(\\beta) = 0$ although there is no common point (Corollary 3.3).',
      eMiss: 'No common root: the line misses the intersection points. Move $\\beta$ to a root of $R(y)$ (blue dots on the lower graph).',
      eMiss0: 'No common root: the line misses the intersection points.',
      eNoRoots: ' $R(y)$ has no real roots — the curves do not meet.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Silvestr matritsasi va $R(f, g)$ rezultant',
      t2: '$x$ ni yo‘qotish: $y = \\beta$ to‘g‘ri chiziq va $R(y)$ ildizlari',
      aria2: 'Tekislikdagi f(x, y) = 0 va g(x, y) = 0 egri chiziqlar, y = β gorizontal to‘g‘ri chiziq va kesishish nuqtalari',
      aria3: 'R(y) rezultant grafigi, R ildizlari o‘qda',
      pair: '$f$, $g$ juftligi', sys: 'sistema', lam: '$\\lambda$ son', beta: '$y = \\beta$ to‘g‘ri chiziq',
      order: '$m + n$ tartib', R: '$R$ rezultant', g: '$\\text{EKUB}(f, g)$',
      Rb: '$R(\\beta)$', common: '$x$ bo‘yicha umumiy ildiz', none: 'yo‘q', both0: '$a_0(\\beta) = b_0(\\beta) = 0$',
      zero: (g) => '$R = 0$: $f$ va $g$ ning musbat darajali $' + g + '$ umumiy bo‘luvchisi bor (3.2-teorema). Matritsa satrlari chiziqli bog‘liq.',
      nonzero: (r) => '$R = ' + r + ' \\neq 0$: musbat darajali umumiy bo‘luvchi yo‘q, $\\text{EKUB}(f, g) = 1$. Ko‘k satrlar — $f$ koeffitsiyentlarining siljishlari ($m$ ta), to‘q sariq satrlar — $g$ koeffitsiyentlarining siljishlari ($n$ ta).',
      eNote: (b, r, c) => '$y = ' + b + '$ to‘g‘ri chiziqda: $R(' + b + ') ' + r + '$. ' + c,
      eHit: (xs) => 'Umumiy ildiz bor: $x = ' + xs + '$ — egri chiziqlarning shu to‘g‘ri chiziqdagi kesishish nuqtasi (sistema yechimi).',
      eBoth: '$a_0(\\beta)$ va $b_0(\\beta)$ bosh koeffitsiyentlar ikkalasi ham nol — umumiy nuqta yo‘q bo‘lsa ham $R(\\beta) = 0$ (3.3-natija).',
      eMiss: 'Umumiy ildiz yo‘q: to‘g‘ri chiziq kesishish nuqtasidan o‘tmaydi. $\\beta$ ni $R(y)$ ildiziga (pastki grafikdagi ko‘k nuqtalar) suring.',
      eMiss0: 'Umumiy ildiz yo‘q: to‘g‘ri chiziq kesishish nuqtasidan o‘tmaydi.',
      eNoRoots: ' $R(y)$ ning haqiqiy ildizlari yo‘q — egri chiziqlar kesishmaydi.',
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
  /** Число для таблиц и табло: минус «−», десятичный разделитель по языку. */
  const num = (v) => {
    const r = Math.round(v * 1000) / 1000;
    const s = Number.isInteger(r) ? String(Math.abs(r)) : U.fmt(Math.abs(r), 3);
    return (r < 0 ? '−' : '') + s;
  };
  /** Полином по убывающим степеням (co[0] — старший) в TeX. */
  function polyTex(co, v) {
    const n = co.length - 1;
    let out = '';
    co.forEach((a, i) => {
      if (Math.abs(a) < 1e-12) return;
      const e = n - i;
      const abs = Math.abs(a);
      const coef = abs === 1 && e > 0 ? '' : U.fmt(abs, 3);
      const pw = e === 0 ? '' : e === 1 ? v : v + '^{' + e + '}';
      const sign = a < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '';
      out += sign + coef + pw;
    });
    return out || '0';
  }
  /** Матрица Сильвестра: m строк из a (степень f = n), n строк из b (степень g = m). */
  function sylvester(a, b) {
    const n = a.length - 1;
    const m = b.length - 1;
    const N = n + m;
    const M = [];
    for (let i = 0; i < m; i++) {
      const row = new Array(N).fill(null);
      a.forEach((c, j) => (row[i + j] = c));
      M.push(row);
    }
    for (let i = 0; i < n; i++) {
      const row = new Array(N).fill(null);
      b.forEach((c, j) => (row[i + j] = c));
      M.push(row);
    }
    return M;
  }
  /** Определитель (пустые клетки — нули): метод Гаусса с выбором главного элемента. */
  function det(M) {
    const A = M.map((r) => r.map((v) => (v === null ? 0 : v)));
    const N = A.length;
    let d = 1;
    for (let k = 0; k < N; k++) {
      let p = k;
      for (let i = k + 1; i < N; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      if (Math.abs(A[p][k]) < 1e-14) return 0;
      if (p !== k) {
        [A[p], A[k]] = [A[k], A[p]];
        d = -d;
      }
      d *= A[k][k];
      for (let i = k + 1; i < N; i++) {
        const t = A[i][k] / A[k][k];
        for (let j = k; j < N; j++) A[i][j] -= t * A[k][j];
      }
    }
    return d;
  }
  /** НОД двух полиномов над Q (коэффициенты — небольшие целые): алгоритм Евклида, ответ нормирован. */
  function gcdPoly(a, b) {
    const trim = (p) => {
      let i = 0;
      while (i < p.length - 1 && Math.abs(p[i]) < 1e-9) i++;
      return p.slice(i);
    };
    let u = trim(a.slice());
    let v = trim(b.slice());
    while (!(v.length === 1 && Math.abs(v[0]) < 1e-9)) {
      let r = u.slice();
      while (r.length >= v.length && !(r.length === 1 && Math.abs(r[0]) < 1e-9)) {
        const t = r[0] / v[0];
        for (let j = 0; j < v.length; j++) r[j] -= t * v[j];
        r = r.slice(1);
        if (!r.length) r = [0];
        r = trim(r);
      }
      u = v;
      v = r;
    }
    return u.map((c) => c / u[0]);
  }

  /* ------------------- Рисунок 1: матрица Сильвестра ------------------- */
  const PAIRS = [
    { a: () => [1, -3, 2], b: () => [1, 0, -1], label: '$x^2 - 3x + 2,\\ x^2 - 1$' },
    { a: () => [2, -3, 2, 1], b: () => [1, 1, 3], label: '1 (a)' },
    { a: () => [1, 2, 2, -2], b: () => [1, -2, 4], label: '1 (b)' },
    { a: () => [1, 0, -3, 6], b: () => [1, 1, -1, -1], label: '1 (c)' },
    { a: (l) => [1, l, 0, -9], b: (l) => [1, l, -3], label: '2 (b)', lam: true },
  ];

  MC.widget('sylvester', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.pair || 0;
    let lam = 0;
    const seg = F.seg(PAIRS.map((P, i) => ({ value: i, label: P.label })), pi, (v) => {
      pi = v;
      draw();
    }, T.pair);
    const sl = F.slider({ label: T.lam, min: -4, max: 4, step: 1, value: lam, fmt: (v) => num(v), oninput: (v) => {
      lam = v;
      draw();
    } });
    fig.controls.append(seg.el, sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'o', label: T.order },
      { key: 'r', label: T.R },
      { key: 'g', label: T.g },
    ]);

    function draw() {
      const P = PAIRS[pi];
      sl.el.style.display = P.lam ? '' : 'none';
      const a = P.a(lam);
      const b = P.b(lam);
      const n = a.length - 1;
      const m = b.length - 1;
      const M = sylvester(a, b);
      const R = Math.round(det(M));
      const head = H('p', { class: 'fig-note' });
      head.appendChild(F.rich('$f = ' + polyTex(a, 'x') + '$ $(n = ' + n + ')$, $g = ' + polyTex(b, 'x') + '$ $(m = ' + m + ')$'));
      const rows = M.map((row, i) => {
        const isA = i < m;
        const cells = row.map((v) => {
          const td = H('td', null, v === null ? '' : num(v));
          if (v !== null) td.style.color = isA ? 'var(--accent)' : 'var(--warm)';
          return td;
        });
        const lab = H('td', null, i === 0 ? 'm = ' + m : i === m ? 'n = ' + n : '');
        lab.style.color = 'var(--fg3)';
        return H('tr', null, ...cells, lab);
      });
      const table = H('table', { class: 'data syl' }, H('tbody', null, ...rows));
      table.style.textAlign = 'center';
      fig.plot.replaceChildren(head, H('div', { class: 'table-wrap' }, table));
      ro.set('o', String(n + m));
      ro.set('r', num(R));
      const g = gcdPoly(a, b);
      const gTex = polyTex(g.map((c) => Math.round(c * 1e6) / 1e6), 'x');
      ro.set('g', gTex.replace(/ - /g, ' − ').replace(/\^\{?(\d)\}?/g, (s, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]));
      setNote(fig.note, R === 0 ? T.zero(gTex) : T.nonzero(num(R).replace('−', '-')));
    }
    draw();
  });

  /* ------------------- Рисунок 2: исключение x ------------------- */
  // Коэффициенты по убывающим степеням x как функции y; корни R(y) — точные (проверены sympy).
  const SYS = [
    {
      label: '4',
      f: (x, y) => y * y + x * x - y - 3 * x,
      g: (x, y) => y * y - 6 * x * y - x * x + 11 * y + 7 * x - 12,
      a: (y) => [1, -3, y * y - y],
      b: (y) => [-1, 7 - 6 * y, y * y + 11 * y - 12],
      roots: [-1, 0, 1, 2],
      x: [-2, 5], y: [-2.5, 3.5], b0: 0,
    },
    {
      label: '§ 3',
      f: (x, y) => x * x * y * y + x * x * y + y + x,
      g: (x, y) => x * y * y + 2 * x * y + 1,
      a: (y) => [y * y + y, 1, y],
      b: (y) => [y * y + 2 * y, 1],
      roots: [-1 - Math.SQRT2, -1, 0, -1 + Math.SQRT2],
      x: [-3, 3], y: [-3.2, 1.6], b0: 0.8,
    },
    {
      label: '3',
      f: (x, y) => x * x - 3 * x * y + y * y - 2,
      g: (x, y) => 2 * x * x - x * y + 3 * y * y - 1,
      a: (y) => [1, -3 * y, y * y - 2],
      b: (y) => [2, -y, 3 * y * y - 1],
      roots: [],
      x: [-3, 3], y: [-3, 3], b0: 0.5,
    },
  ];
  /** Нули функции на сетке (смена знака + бисекция) и точные нули сетки. */
  function zeros(fn, a, b, N) {
    const out = [];
    let xp = a;
    let fp = fn(a);
    for (let i = 1; i <= N; i++) {
      const x = a + ((b - a) * i) / N;
      const fx = fn(x);
      if (Math.abs(fx) < 1e-12) out.push(x);
      else if (fp * fx < 0 && Math.abs(fp) >= 1e-12) {
        let lo = xp;
        let hi = x;
        for (let j = 0; j < 60; j++) {
          const mid = (lo + hi) / 2;
          if (fn(lo) * fn(mid) <= 0) hi = mid;
          else lo = mid;
        }
        out.push((lo + hi) / 2);
      }
      xp = x;
      fp = fx;
    }
    return out;
  }
  /** Линия уровня f = 0 (марширующие квадраты) как список отрезков для Plot.path. */
  function zeroSet(f, xd, yd, nx, ny) {
    const pts = [];
    const xs = [];
    const ys = [];
    for (let i = 0; i <= nx; i++) xs.push(xd[0] + ((xd[1] - xd[0]) * i) / nx);
    for (let j = 0; j <= ny; j++) ys.push(yd[0] + ((yd[1] - yd[0]) * j) / ny);
    const v = ys.map((y) => xs.map((x) => f(x, y)));
    const L = (p, q, vp, vq) => p + (vp / (vp - vq)) * (q - p);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const c = [v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]];
        const P = [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]];
        const cross = [];
        for (let k = 0; k < 4; k++) {
          const k2 = (k + 1) % 4;
          if ((c[k] > 0) !== (c[k2] > 0)) {
            const t = c[k] / (c[k] - c[k2]);
            cross.push([P[k][0] + t * (P[k2][0] - P[k][0]), P[k][1] + t * (P[k2][1] - P[k][1])]);
          }
        }
        if (cross.length === 2) pts.push(cross[0], cross[1], null);
        else if (cross.length === 4) pts.push(cross[0], cross[1], null, cross[2], cross[3], null);
      }
    }
    void L;
    return pts;
  }

  MC.widget('elimination', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let si = cfg.system || 0;
    let beta = SYS[si].b0;
    const seg = F.seg(SYS.map((S, i) => ({ value: i, label: S.label })), si, (v) => {
      si = v;
      beta = SYS[si].b0;
      sl.input.min = String(SYS[si].y[0] + 0.1);
      sl.input.max = String(SYS[si].y[1] - 0.1);
      sl.set(beta);
      key = '';
      draw();
    }, T.sys);
    const snap = (v) => {
      for (const r of SYS[si].roots) if (Math.abs(v - r) < 0.06) return r;
      return v;
    };
    const sl = F.slider({ label: T.beta, min: SYS[si].y[0] + 0.1, max: SYS[si].y[1] - 0.1, step: 0.01, value: beta, fmt: (v) => U.fmt(snap(v), 3), oninput: (v) => {
      beta = snap(v);
      draw();
    } });
    fig.controls.append(seg.el, sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'r', label: T.Rb },
      { key: 'c', label: T.common },
    ]);
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });

    let p1 = null;
    let p2 = null;
    let key = '';
    function build() {
      const W = width(fig);
      const k = W + ':' + si;
      if (k === key && p1) return;
      key = k;
      const S = SYS[si];
      fig.plot.replaceChildren();
      const box1 = H('div');
      const box2 = H('div');
      fig.plot.append(box1, box2);
      const H1 = Math.round(Math.min(W * 0.75, 420));
      p1 = new MC.Plot(box1, { width: W, height: H1, x: S.x, y: S.y, equal: true, label: T.aria2 });
      p1.axes({ xLabel: 'x', yLabel: 'y' });
      // R(y) — график по горизонтали y
      const Rf = (y) => det(sylvester(S.a(y), S.b(y)));
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 300; i++) {
        const v = Rf(S.y[0] + ((S.y[1] - S.y[0]) * i) / 300);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      lo = Math.min(lo, 0);
      hi = Math.max(hi, 0);
      const pad = 0.1 * (hi - lo || 1);
      p2 = new MC.Plot(box2, { width: W, height: Math.round(Math.min(W * 0.36, 200)), x: S.y, y: [lo - pad, hi + pad], label: T.aria3 });
      p2.axes({ xLabel: 'y', yLabel: 'R(y)' });
    }

    function draw() {
      build();
      const S = SYS[si];
      const W = width(fig);
      const small = W < 460;
      p1.clear();
      const nx = small ? 140 : 220;
      const ny = Math.round((nx * (p1.yd[1] - p1.yd[0])) / (p1.xd[1] - p1.xd[0]));
      p1.path(zeroSet(S.f, p1.xd, p1.yd, nx, ny), 'curve accent');
      p1.path(zeroSet(S.g, p1.xd, p1.yd, nx, ny), 'curve warm');
      for (const r of S.roots) p1.seg(p1.xd[0], r, p1.xd[1], r, 'guide');
      p1.seg(p1.xd[0], beta, p1.xd[1], beta, 'curve thin');
      // корни f(x, β) и g(x, β) на прямой
      const fx = zeros((x) => S.f(x, beta), p1.xd[0], p1.xd[1], 1200);
      const gx = zeros((x) => S.g(x, beta), p1.xd[0], p1.xd[1], 1200);
      for (const x of fx) p1.dot(x, beta, 'accent', small ? 3.5 : 4.5);
      for (const x of gx) p1.dot(x, beta, 'warm', small ? 3.5 : 4.5);
      const common = fx.filter((x) => gx.some((t) => Math.abs(t - x) < 1e-6));
      for (const x of common) {
        p1.dot(x, beta, 'hollow', small ? 8 : 10);
        p1.dot(x, beta, 'accent', small ? 3.5 : 4.5);
      }
      p1.text(p1.xd[0], beta, 'y = β', 'lbl', { dx: 6, dy: -6 });

      p2.clear();
      const Rf = (y) => det(sylvester(S.a(y), S.b(y)));
      p2.fn(Rf, 'curve');
      for (const r of S.roots) p2.dot(r, 0, 'accent', small ? 3.5 : 4.5);
      p2.seg(beta, p2.yd[0], beta, p2.yd[1], 'guide');
      p2.dot(beta, Rf(beta), 'hollow', small ? 4 : 5);

      const Rb = Rf(beta);
      const isRoot = S.roots.some((r) => r === beta);
      ro.set('r', isRoot ? '0' : num(Rb));
      const a0 = S.a(beta)[0];
      const b0 = S.b(beta)[0];
      const fmtX = (v) => U.fmt(Math.round(v * 1000) / 1000, 3);
      let c;
      if (common.length) {
        ro.set('c', common.map(fmtX).join('; '));
        c = T.eHit(common.map((v) => fmtX(v).replace('−', '-').replace(/,/g, '{,}')).join(';\\ '));
      } else if (isRoot && Math.abs(a0) < 1e-12 && Math.abs(b0) < 1e-12) {
        ro.set('c', T.none);
        c = T.eBoth;
      } else {
        ro.set('c', T.none);
        c = S.roots.length ? T.eMiss : T.eMiss0;
      }
      const bTex = U.fmt(Math.round(beta * 1000) / 1000, 3).replace('−', '-').replace(/,/g, '{,}');
      setNote(fig.note, T.eNote(bTex, isRoot ? '= 0' : '\\approx ' + num(Rb).replace('−', '-').replace(/,/g, '{,}'), c) + (S.roots.length ? '' : T.eNoRoots));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
