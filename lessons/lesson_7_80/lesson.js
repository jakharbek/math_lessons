/* Урок 7.80 «Простое алгебраическое расширение поля» (Куликов, гл. 17, § 2):
 * рисунок 1 «Элементы 𝒬(α) как векторы» — β = c₀ + c₁α + … + c_{n−1}α^{n−1} в базисе 1, α, …, α^{n−1}
 *   (теорема 2.5), матрица умножения на β (столбцы — координаты β·α^j после приведения по g) и обратный элемент
 *   β⁻¹ — решение системы M·x = e₁ в точных дробях; кнопки «Упражнение 2», «Упражнение 3» ставят знаменатели упражнений;
 * рисунок 2 «Освобождение от иррациональности по шагам» — алгоритм Евклида для g и h с остатками в виде s·g + t·h,
 *   кнопки «Шаг» и «Заново», в конце — u = t/c, uh + vg = 1 и 1/h(α) = u(α).
 * Все ответы (−(1 + ∛4)/5, (4·∜8 + √2 + 2·∜2 − 3)/21, √2 − 1, ∛2 − 1) проверены sympy (gcdex, radsimp). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Элементы $\\mathscr{Q}(\\alpha)$ как векторы в базисе $1, \\alpha, \\ldots, \\alpha^{n-1}$',
      t2: 'Освобождение от иррациональности по шагам',
      field: 'поле', ex2: 'Упражнение 2', ex3: 'Упражнение 3',
      coef: (i) => '$c_{' + i + '}$',
      deg: 'степень $n$', val: '$\\beta \\approx$', inv: '$\\beta^{-1} \\approx$', det: 'определитель матрицы',
      beta: 'Элемент', matrix: 'Матрица умножения на $\\beta$: столбец $j$ — координаты $\\beta\\alpha^{j}$ после замены по $g(\\alpha) = 0$.',
      invLine: 'Обратный элемент (решение $M\\boldsymbol{x} = (1, 0, \\ldots, 0)$):',
      zero: 'Нуль не обратим: выберите ненулевые коэффициенты.',
      ok: (d) => 'Определитель $' + d + ' \\neq 0$, поэтому $\\beta^{-1}$ существует и снова лежит в $\\mathscr{Q}(\\alpha)$ — это и есть «освобождение от иррациональности в знаменателе».',
      frac: 'дробь', step: 'Шаг', reset: 'Заново',
      hdrStep: 'шаг', hdrDiv: 'деление с остатком', hdrComb: 'остаток через $g$ и $h$',
      s0: (g, h) => 'Минимальный полином $g = ' + g + '$, знаменатель $h(\\alpha)$, $h = ' + h + '$. Нажмите «Шаг»: делим $g$ на $h$.',
      sk: (k) => 'Шаг ' + k + ': делим предыдущий остаток на последний и выражаем новый остаток через $g$ и $h$.',
      done: (u, ans) => 'Остаток — ненулевое число, значит $g$ и $h$ взаимно просты. Делим на него: $u = ' + u + '$, и $uh + vg = 1$. При $x = \\alpha$: $\\dfrac{1}{h(\\alpha)} = u(\\alpha) = ' + ans + '$.',
      hv: '$h(\\alpha) \\approx$', uv: '$u(\\alpha) \\approx$', prod: '$h(\\alpha)\\,u(\\alpha) \\approx$',
      aria1g: 'График минимального полинома g (цвет текста) и полинома β(x) (синий); точка над x = α — значение β',
      aria2g: 'Графики g (цвет текста), h (синий) и u (оранжевый); точки над x = α — h(α) и u(α)',
      aria1: 'Матрица умножения на элемент поля Q(α) и обратный элемент',
      aria2: 'Шаги алгоритма Евклида для минимального полинома и знаменателя',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Elements of $\\mathscr{Q}(\\alpha)$ as vectors in the basis $1, \\alpha, \\ldots, \\alpha^{n-1}$',
      t2: 'Rationalizing the denominator step by step',
      field: 'field', ex2: 'Exercise 2', ex3: 'Exercise 3',
      coef: (i) => '$c_{' + i + '}$',
      deg: 'degree $n$', val: '$\\beta \\approx$', inv: '$\\beta^{-1} \\approx$', det: 'matrix determinant',
      beta: 'Element', matrix: 'Matrix of multiplication by $\\beta$: column $j$ holds the coordinates of $\\beta\\alpha^{j}$ after reducing by $g(\\alpha) = 0$.',
      invLine: 'The inverse (solution of $M\\boldsymbol{x} = (1, 0, \\ldots, 0)$):',
      zero: 'Zero is not invertible: choose non-zero coefficients.',
      ok: (d) => 'The determinant is $' + d + ' \\neq 0$, so $\\beta^{-1}$ exists and again lies in $\\mathscr{Q}(\\alpha)$ — this is “rationalizing the denominator”.',
      frac: 'fraction', step: 'Step', reset: 'Reset',
      hdrStep: 'step', hdrDiv: 'division with remainder', hdrComb: 'remainder via $g$ and $h$',
      s0: (g, h) => 'Minimal polynomial $g = ' + g + '$, denominator $h(\\alpha)$, $h = ' + h + '$. Press “Step”: divide $g$ by $h$.',
      sk: (k) => 'Step ' + k + ': divide the previous remainder by the last one and express the new remainder via $g$ and $h$.',
      done: (u, ans) => 'The remainder is a non-zero number, so $g$ and $h$ are coprime. Divide by it: $u = ' + u + '$, and $uh + vg = 1$. At $x = \\alpha$: $\\dfrac{1}{h(\\alpha)} = u(\\alpha) = ' + ans + '$.',
      hv: '$h(\\alpha) \\approx$', uv: '$u(\\alpha) \\approx$', prod: '$h(\\alpha)\\,u(\\alpha) \\approx$',
      aria1g: 'Graph of the minimal polynomial g and of the polynomial β(x); the point above x = α is the value β',
      aria2g: 'Graphs of g, h and u; the points above x = α are h(α) and u(α)',
      aria1: 'Matrix of multiplication by an element of Q(α) and the inverse element',
      aria2: 'Steps of the Euclidean algorithm for the minimal polynomial and the denominator',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$\\mathscr{Q}(\\alpha)$ elementlari $1, \\alpha, \\ldots, \\alpha^{n-1}$ bazisdagi vektorlar sifatida',
      t2: 'Irratsionallikdan qadamma-qadam qutqarish',
      field: 'maydon', ex2: '2-mashq', ex3: '3-mashq',
      coef: (i) => '$c_{' + i + '}$',
      deg: '$n$ daraja', val: '$\\beta \\approx$', inv: '$\\beta^{-1} \\approx$', det: 'matritsa determinanti',
      beta: 'Element', matrix: '$\\beta$ ga ko‘paytirish matritsasi: $j$-ustun — $g(\\alpha) = 0$ bo‘yicha almashtirilgandan keyingi $\\beta\\alpha^{j}$ koordinatalari.',
      invLine: 'Teskari element ($M\\boldsymbol{x} = (1, 0, \\ldots, 0)$ yechimi):',
      zero: 'Nol teskarilanmaydi: noldan farqli koeffitsiyentlarni tanlang.',
      ok: (d) => 'Determinant $' + d + ' \\neq 0$, shuning uchun $\\beta^{-1}$ mavjud va yana $\\mathscr{Q}(\\alpha)$ da yotadi — bu «maxrajni irratsionallikdan qutqarish».',
      frac: 'kasr', step: 'Qadam', reset: 'Qaytadan',
      hdrStep: 'qadam', hdrDiv: 'qoldiqli bo‘lish', hdrComb: 'qoldiq $g$ va $h$ orqali',
      s0: (g, h) => 'Minimal polinom $g = ' + g + '$, maxraj $h(\\alpha)$, $h = ' + h + '$. «Qadam» tugmasini bosing: $g$ ni $h$ ga bo‘lamiz.',
      sk: (k) => k + '-qadam: oldingi qoldiqni oxirgisiga bo‘lamiz va yangi qoldiqni $g$ va $h$ orqali ifodalaymiz.',
      done: (u, ans) => 'Qoldiq — noldan farqli son, demak $g$ va $h$ o‘zaro tub. Unga bo‘lamiz: $u = ' + u + '$ va $uh + vg = 1$. $x = \\alpha$ da: $\\dfrac{1}{h(\\alpha)} = u(\\alpha) = ' + ans + '$.',
      hv: '$h(\\alpha) \\approx$', uv: '$u(\\alpha) \\approx$', prod: '$h(\\alpha)\\,u(\\alpha) \\approx$',
      aria1g: 'g minimal polinom (matn rangida) va β(x) polinom (ko‘k) grafiklari; x = α ustidagi nuqta — β qiymati',
      aria2g: 'g (matn rangida), h (ko‘k) va u (to‘q sariq) grafiklari; x = α ustidagi nuqtalar — h(α) va u(α)',
      aria1: 'Q(α) maydon elementiga ko‘paytirish matritsasi va teskari element',
      aria2: 'Minimal polinom va maxraj uchun Yevklid algoritmi qadamlari',
    },
  });

  /* ---------------- точные дроби (BigInt) ---------------- */
  const babs = (a) => (a < 0n ? -a : a);
  function bgcd(a, b) {
    a = babs(a);
    b = babs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  }
  function Q(n, d = 1n) {
    n = BigInt(n);
    d = BigInt(d);
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bgcd(n, d) || 1n;
    return { n: n / g, d: d / g };
  }
  const add = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
  const sub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
  const mul = (a, b) => Q(a.n * b.n, a.d * b.d);
  const div = (a, b) => Q(a.n * b.d, a.d * b.n);
  const isZero = (a) => a.n === 0n;
  const num = (a) => Number(a.n) / Number(a.d);
  /** Дробь в TeX без знака; знак — отдельно. */
  function qTex(a) {
    const n = babs(a.n);
    return a.d === 1n ? String(n) : '\\frac{' + n + '}{' + a.d + '}';
  }

  /* ---------------- полиномы: массивы дробей, индекс = степень ---------------- */
  const trim = (p) => {
    const q = p.slice();
    while (q.length && isZero(q[q.length - 1])) q.pop();
    return q;
  };
  const deg = (p) => trim(p).length - 1;
  function padd(a, b) {
    const n = Math.max(a.length, b.length);
    const out = [];
    for (let i = 0; i < n; i++) out.push(add(a[i] || Q(0), b[i] || Q(0)));
    return trim(out);
  }
  const pneg = (a) => a.map((c) => Q(-c.n, c.d));
  const psub = (a, b) => padd(a, pneg(b));
  function pmul(a, b) {
    if (!a.length || !b.length) return [];
    const out = Array.from({ length: a.length + b.length - 1 }, () => Q(0));
    a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = add(out[i + j], mul(x, y)))));
    return trim(out);
  }
  function pdivmod(a, b) {
    let r = trim(a);
    const bb = trim(b);
    const q = [];
    const db = bb.length - 1;
    while (r.length - 1 >= db && r.length) {
      const k = r.length - 1 - db;
      const c = div(r[r.length - 1], bb[db]);
      q[k] = c;
      const t = Array(k).fill(Q(0)).concat(bb.map((x) => mul(x, c)));
      r = psub(r, t);
    }
    for (let i = 0; i < q.length; i++) if (!q[i]) q[i] = Q(0);
    return [trim(q), r];
  }
  /** Полином в TeX по убывающим степеням; v — имя переменной. */
  function pTex(p, v = 'x') {
    const t = trim(p);
    let out = '';
    for (let e = t.length - 1; e >= 0; e--) {
      const c = t[e];
      if (isZero(c)) continue;
      const neg = c.n < 0n;
      const one = babs(c.n) === 1n && c.d === 1n;
      const coef = one && e > 0 ? '' : qTex(c);
      const pw = e === 0 ? '' : e === 1 ? v : v + '^{' + e + '}';
      out += (neg ? (out ? ' - ' : '-') : out ? ' + ' : '') + coef + pw;
    }
    return out || '0';
  }
  /** То же по возрастающим степеням элемента α (запись β = c₀ + c₁α + …). */
  function eTex(p, a) {
    const t = trim(p);
    let out = '';
    for (let e = 0; e < t.length; e++) {
      const c = t[e];
      if (isZero(c)) continue;
      const neg = c.n < 0n;
      const one = babs(c.n) === 1n && c.d === 1n;
      const coef = one && e > 0 ? '' : qTex(c);
      const pw = e === 0 ? '' : a[e];
      out += (neg ? (out ? ' - ' : '-') : out ? ' + ' : '') + coef + (coef && pw ? '\\,' : '') + pw;
    }
    return out || '0';
  }
  const P = (arr) => trim(arr.map((x) => Q(x)));
  const evalNum = (p, x) => trim(p).reduceRight((s, c) => s * x + num(c), 0);

  /* Поля 𝒬(α): g — минимальный полином (коэффициенты по возрастанию), a — запись степеней α в TeX. */
  const FIELDS = [
    { label: '$\\sqrt{2}$', g: [-2, 0, 1], val: Math.SQRT2, a: ['1', '\\sqrt{2}'] },
    { label: '$\\frac{1 + \\sqrt{5}}{2}$', g: [-1, -1, 1], val: (1 + Math.sqrt(5)) / 2, a: ['1', '\\alpha'] },
    { label: '$\\sqrt[3]{2}$', g: [-2, 0, 0, 1], val: Math.cbrt(2), a: ['1', '\\sqrt[3]{2}', '\\sqrt[3]{4}'] },
    { label: '$\\sqrt[4]{2}$', g: [-2, 0, 0, 0, 1], val: Math.pow(2, 0.25), a: ['1', '\\sqrt[4]{2}', '\\sqrt{2}', '\\sqrt[4]{8}'] },
  ];

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const line = (str) => {
    const p = H('p', { class: 'fig-note' });
    p.style.margin = '0.35em 0';
    p.appendChild(F.rich(str));
    return p;
  };

  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  /** График: curves [{p, cls}], отмеченные точки dots [{y, cls}] над x = α, вертикаль x = α. */
  function graph(fig, alpha, curves, dots, aria) {
    const W = width(fig);
    const box = H('div');
    const M = Math.max(4, ...dots.map((d) => Math.abs(d.y) * 1.3));
    const Y = Math.ceil(M);
    const p = new MC.Plot(box, { width: W, height: Math.round(Math.min(W * 0.5, 280)), x: [-2.5, 2.5], y: [-Y, Y], label: aria });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    p.seg(alpha, -Y, alpha, Y, 'guide');
    for (const c of curves) p.fn((x) => evalNum(c.p, x), c.cls, { n: 500 });
    p.dot(alpha, 0, 'hollow', W < 460 ? 4 : 5);
    for (const d of dots) p.dot(alpha, d.y, d.cls, W < 460 ? 4 : 5);
    p.text(alpha, 0, 'α', 'lbl', { dx: 6, dy: 16 });
    return box;
  }

  /* ------------------- Рисунок 1: элементы 𝒬(α) как векторы ------------------- */
  MC.widget('ext-vector', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let fi = cfg.field || 2;
    let c = (cfg.c || [1, 1, 0, 0]).slice();
    const seg = F.seg(FIELDS.map((f, i) => ({ value: i, label: f.label })), fi, (v) => {
      fi = v;
      draw();
    }, T.field);
    const sl = [0, 1, 2, 3].map((i) => F.slider({ label: T.coef(i), min: -3, max: 3, step: 1, value: c[i], fmt: (v) => U.fmt(v, 0), oninput: (v) => {
      c[i] = v;
      draw();
    } }));
    const preset = (f, cs) => () => {
      fi = f;
      c = cs.slice();
      seg.set(fi);
      sl.forEach((s, i) => s.set(c[i]));
      draw();
    };
    const b2 = F.button(null, T.ex2, preset(2, [-1, -2, 1, 0]));
    const b3 = F.button(null, T.ex3, preset(3, [-1, 2, 1, 0]));
    fig.controls.append(seg.el, ...sl.map((s) => s.el), H('div', { class: 'ctl' }, b2, b3));
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.deg },
      { key: 'b', label: T.val },
      { key: 'i', label: T.inv },
    ]);

    function draw() {
      const Fd = FIELDS[fi];
      const g = P(Fd.g);
      const n = g.length - 1;
      sl.forEach((s, i) => (s.el.style.display = i < n ? '' : 'none'));
      const beta = P(c.slice(0, n));
      // столбцы: β·α^j mod g
      const cols = [];
      for (let j = 0; j < n; j++) {
        const xj = Array(j).fill(Q(0)).concat([Q(1)]);
        const r = pdivmod(pmul(beta, xj), g)[1];
        cols.push(Array.from({ length: n }, (_, i) => r[i] || Q(0)));
      }
      // решение M x = e1 методом Гаусса в дробях
      const A = Array.from({ length: n }, (_, i) => cols.map((col) => col[i]).concat([Q(i === 0 ? 1 : 0)]));
      let det = Q(1);
      let ok = true;
      for (let k = 0; k < n && ok; k++) {
        let p = k;
        while (p < n && isZero(A[p][k])) p++;
        if (p === n) {
          ok = false;
          break;
        }
        if (p !== k) {
          [A[p], A[k]] = [A[k], A[p]];
          det = Q(-det.n, det.d);
        }
        det = mul(det, A[k][k]);
        for (let i = 0; i < n; i++) {
          if (i === k || isZero(A[i][k])) continue;
          const f = div(A[i][k], A[k][k]);
          for (let j = k; j <= n; j++) A[i][j] = sub(A[i][j], mul(f, A[k][j]));
        }
      }
      const parts = [line(T.beta + ' $\\beta = ' + eTex(beta, Fd.a) + '$, $\\quad g = ' + pTex(g) + '$.'), line(T.matrix)];
      const head = H('tr', null, H('th', null, ''), ...Fd.a.map((a, j) => {
        const th = H('th');
        th.appendChild(F.rich('$\\beta \\cdot ' + a + '$'));
        return th;
      }));
      const rows = Fd.a.map((a, i) => {
        const th = H('th');
        th.appendChild(F.rich('$' + a + '$'));
        return H('tr', null, th, ...cols.map((col) => {
          const td = H('td');
          td.appendChild(F.rich('$' + (col[i].n < 0n ? '-' : '') + qTex(col[i]) + '$'));
          return td;
        }));
      });
      const table = H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, ...rows));
      table.style.minWidth = '0';
      table.setAttribute('aria-label', T.aria1);
      parts.push(H('div', { class: 'table-wrap' }, table));
      ro.set('n', String(n));
      const bv = evalNum(beta, Fd.val);
      ro.set('b', U.fmt(bv, 6));
      if (!beta.length || !ok) {
        parts.push(line(T.zero));
        ro.set('i', '—');
        setNote(fig.note, T.zero);
      } else {
        const inv = A.map((row, i) => div(row[n], row[i]));
        parts.push(line(T.invLine), line('$\\beta^{-1} = ' + eTex(inv, Fd.a) + '$'));
        ro.set('i', U.fmt(evalNum(inv, Fd.val), 6));
        setNote(fig.note, T.ok((det.n < 0n ? '-' : '') + qTex(det)));
      }
      const dots = [{ y: bv, cls: 'accent' }];
      fig.plot.replaceChildren(graph(fig, Fd.val, [{ p: g, cls: 'curve' }, { p: beta, cls: 'curve accent' }], dots, T.aria1g), ...parts);
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: освобождение от иррациональности по шагам ------------------- */
  const PROBLEMS = [
    { label: '$\\frac{1}{1 + \\sqrt{2}}$', f: 0, h: [1, 1] },
    { label: '$\\frac{1}{1 + \\sqrt[3]{2} + \\sqrt[3]{4}}$', f: 2, h: [1, 1, 1] },
    { label: '2', f: 2, h: [-1, -2, 1] },
    { label: '3', f: 3, h: [-1, 2, 1] },
  ];

  MC.widget('euclid-free', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.problem || 0;
    let k = 0;
    const seg = F.seg(PROBLEMS.map((p, i) => ({ value: i, label: p.label })), pi, (v) => {
      pi = v;
      k = 0;
      draw();
    }, T.frac);
    const bStep = F.button('step', T.step, () => {
      k++;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      k = 0;
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'h', label: T.hv },
      { key: 'u', label: T.uv },
      { key: 'p', label: T.prod },
    ]);

    /** Расширенный алгоритм Евклида: r₀ = g, r₁ = h; r_{i+1} = r_{i−1} − q·r_i = s·g + t·h. */
    function run(g, h) {
      const R = [{ r: g, s: P([1]), t: [] }, { r: h, s: [], t: P([1]) }];
      const steps = [];
      while (deg(R[R.length - 1].r) > 0) {
        const a = R[R.length - 2];
        const b = R[R.length - 1];
        const [q, r] = pdivmod(a.r, b.r);
        const s = psub(a.s, pmul(q, b.s));
        const t = psub(a.t, pmul(q, b.t));
        R.push({ r, s, t });
        steps.push({ a: a.r, b: b.r, q, r, s, t });
      }
      return steps;
    }

    function draw() {
      const pr = PROBLEMS[pi];
      const Fd = FIELDS[pr.f];
      const g = P(Fd.g);
      const h = P(pr.h);
      const steps = run(g, h);
      const last = steps[steps.length - 1];
      const m = steps.length;
      const shown = Math.min(k, m);
      bStep.disabled = k > m;
      const parts = [line('$g = ' + pTex(g) + '$, $\\quad h = ' + pTex(h) + '$, $\\quad h(\\alpha) = ' + eTex(h, Fd.a) + '$')];
      if (shown > 0) {
        const head = H('tr', null, H('th', null, T.hdrStep), H('th', null, F.rich(T.hdrDiv)), H('th', null, F.rich(T.hdrComb)));
        const rows = steps.slice(0, shown).map((st, i) => {
          const wrap = (s) => {
            const td = H('td');
            td.appendChild(F.rich(s));
            return td;
          };
          const bb = trim(st.b).length > 1 ? '(' + pTex(st.b) + ')' : pTex(st.b);
          const qq = trim(st.q).length > 1 ? '(' + pTex(st.q) + ')' : pTex(st.q);
          const term = (p, name) => {
            const t = pTex(p);
            if (t === '0') return '';
            if (t === '1') return name;
            if (t === '-1') return '-' + name;
            return (trim(p).length > 1 ? '(' + t + ')' : t) + '\\,' + name;
          };
          const sT = term(st.s, 'g');
          const tT = term(st.t, 'h');
          const comb = pTex(st.r) + ' = ' + sT + (sT && tT ? (tT.startsWith('-') ? ' ' : ' + ') : '') + tT;
          return H('tr', null, H('td', null, String(i + 1)), wrap('$' + pTex(st.a) + ' = ' + bb + '\\cdot ' + qq + (pTex(st.r).startsWith('-') ? ' ' : ' + ') + pTex(st.r) + '$'), wrap('$' + comb + '$'));
        });
        const table = H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, ...rows));
        table.setAttribute('aria-label', T.aria2);
        table.style.whiteSpace = 'nowrap';
        parts.push(H('div', { class: 'table-wrap' }, table));
      }
      const hv = evalNum(h, Fd.val);
      ro.set('h', U.fmt(hv, 6));
      const curves = [{ p: g, cls: 'curve' }, { p: h, cls: 'curve accent' }];
      const dots = [{ y: hv, cls: 'accent' }];
      if (k > m) {
        const cst = last.r[0];
        const u = last.t.map((x) => div(x, cst));
        const uv = evalNum(u, Fd.val);
        curves.push({ p: u, cls: 'curve warm' });
        dots.push({ y: uv, cls: 'warm' });
        ro.set('u', U.fmt(uv, 6));
        ro.set('p', U.fmt(hv * uv, 6));
        setNote(fig.note, T.done(pTex(u), eTex(u, Fd.a)));
      } else {
        ro.set('u', '—');
        ro.set('p', '—');
        setNote(fig.note, k === 0 ? T.s0(pTex(g), pTex(h)) : T.sk(k));
      }
      fig.plot.replaceChildren(graph(fig, Fd.val, curves, dots, T.aria2g), ...parts);
    }
    draw();
    onResize(draw);
  });
})();
