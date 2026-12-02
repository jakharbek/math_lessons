/* Урок 7.68 «Полиномы над полем» (Куликов, гл. 14, § 2):
 * рисунок 1 «Деление с остатком по шагам» — как в доказательстве теоремы 2.1: из текущего g (сначала g = f)
 *   вычитается a_n b_m^{-1} x^{n-m} h, старшие члены сокращаются, степень g падает; когда deg g < deg h
 *   (или g = 0), g — остаток. График: f, h·q (набранное частное) и g = f − hq; таблица шагов;
 * рисунок 2 «Алгоритм Евклида для полиномов» — цепочка делений b_{j−1} = b_j q_j + b_{j+1} над Q с точной
 *   арифметикой дробей; лестница степеней deg b_j строго убывает; в конце — нормированный НОД и линейное
 *   представление λ₁a + λ₂b (расширенный алгоритм Евклида). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Деление с остатком по шагам доказательства теоремы 2.1',
      t2: 'Алгоритм Евклида для полиномов над полем $\\mathscr{Q}$',
      aria1: 'Графики делимого f, произведения делителя на набранное частное и текущего полинома g',
      aria2: 'Степени остатков алгоритма Евклида по номерам шагов',
      pair: 'пара $f$, $h$', pairE: 'пара $a$, $b$',
      step: 'Шаг', reset: 'Заново',
      k: 'шаг', q: 'частное $q$', g: 'текущий $g$', deg: '$\\deg g$ / $\\deg h$',
      kE: 'шаг', last: 'последний остаток', gcd: 'нормированный НОД', degE: 'степени остатков',
      hStep: 'шаг', hMono: 'одночлен частного', hG: 'полином $g$ после шага', hDeg: '$\\deg g$',
      hJ: '$j$', hQ: 'частное $q_j$', hR: 'остаток $b_{j+1}$', hDegR: '$\\deg b_{j+1}$',
      zero: 'нуль', none: 'нет',
      lf: 'f', lhq: 'h·q', lg: 'g',
      dStart: (f, h) => 'Начало: $g = f = ' + f + '$, делитель $h = ' + h + '$. Нажмите «Шаг»: вычтем из $g$ одночлен частного, умноженный на $h$.',
      dStep: (t, h, g) => 'Вычли $(' + t + ')\\cdot(' + h + ')$: старшие члены сократились, теперь $g = ' + g + '$.',
      dDone: (f, h, q, r) => 'Деление закончено: $' + f + ' = (' + h + ')(' + q + ') + ' + r + '$, и остаток $' + r + '$ — нулевой или степени меньше $\\deg h$ (теорема 2.1).',
      eStart: (a, b) => 'Начало: $b_0 = a = ' + a + '$, $b_1 = b = ' + b + '$. Нажмите «Шаг»: разделим $b_0$ на $b_1$ с остатком.',
      eStep: (j, x, y, q, r) => 'Шаг ' + j + ': $' + x + ' = (' + y + ')(' + q + ') + ' + r + '$. По лемме 2.5 НОД пары не изменился, а степень остатка уменьшилась.',
      eLast: (j, x, y, q) => 'Шаг ' + j + ': $' + x + ' = (' + y + ')(' + q + ') + 0$ — деление нацело.',
      eDone: (g, la, lb) => 'Остаток стал нулём. Последний ненулевой остаток, делённый на старший коэффициент, — нормированный НОД $' + g + '$. Линейное представление: $' + g + ' = (' + la + ')\\,a + (' + lb + ')\\,b$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Division with remainder step by step, as in the proof of Theorem 2.1',
      t2: 'The Euclidean algorithm for polynomials over the field $\\mathscr{Q}$',
      aria1: 'Graphs of the dividend f, of the divisor times the quotient built so far and of the current polynomial g',
      aria2: 'Degrees of the remainders of the Euclidean algorithm by step number',
      pair: 'pair $f$, $h$', pairE: 'pair $a$, $b$',
      step: 'Step', reset: 'Reset',
      k: 'step', q: 'quotient $q$', g: 'current $g$', deg: '$\\deg g$ / $\\deg h$',
      kE: 'step', last: 'last remainder', gcd: 'monic GCD', degE: 'degrees of remainders',
      hStep: 'step', hMono: 'quotient monomial', hG: 'polynomial $g$ after the step', hDeg: '$\\deg g$',
      hJ: '$j$', hQ: 'quotient $q_j$', hR: 'remainder $b_{j+1}$', hDegR: '$\\deg b_{j+1}$',
      zero: 'zero', none: 'none',
      lf: 'f', lhq: 'h·q', lg: 'g',
      dStart: (f, h) => 'Start: $g = f = ' + f + '$, divisor $h = ' + h + '$. Press “Step” to subtract a quotient monomial times $h$ from $g$.',
      dStep: (t, h, g) => 'Subtracted $(' + t + ')\\cdot(' + h + ')$: the leading terms cancelled, now $g = ' + g + '$.',
      dDone: (f, h, q, r) => 'Division is complete: $' + f + ' = (' + h + ')(' + q + ') + ' + r + '$, and the remainder $' + r + '$ is zero or of degree less than $\\deg h$ (Theorem 2.1).',
      eStart: (a, b) => 'Start: $b_0 = a = ' + a + '$, $b_1 = b = ' + b + '$. Press “Step” to divide $b_0$ by $b_1$ with remainder.',
      eStep: (j, x, y, q, r) => 'Step ' + j + ': $' + x + ' = (' + y + ')(' + q + ') + ' + r + '$. By Lemma 2.5 the GCD of the pair did not change, and the degree of the remainder dropped.',
      eLast: (j, x, y, q) => 'Step ' + j + ': $' + x + ' = (' + y + ')(' + q + ') + 0$, an exact division.',
      eDone: (g, la, lb) => 'The remainder became zero. The last nonzero remainder divided by its leading coefficient is the monic GCD $' + g + '$. Linear representation: $' + g + ' = (' + la + ')\\,a + (' + lb + ')\\,b$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '2.1-teorema isbotidagi kabi qoldiqli bo‘lish qadamma-qadam',
      t2: '$\\mathscr{Q}$ maydon ustida ko‘phadlar uchun Yevklid algoritmi',
      aria1: 'Bo‘linuvchi f, bo‘luvchining yig‘ilgan bo‘linmaga ko‘paytmasi va joriy g ko‘phad grafiklari',
      aria2: 'Yevklid algoritmi qoldiqlarining darajalari qadam raqamlari bo‘yicha',
      pair: '$f$, $h$ juftlik', pairE: '$a$, $b$ juftlik',
      step: 'Qadam', reset: 'Qaytadan',
      k: 'qadam', q: '$q$ bo‘linma', g: 'joriy $g$', deg: '$\\deg g$ / $\\deg h$',
      kE: 'qadam', last: 'oxirgi qoldiq', gcd: 'normallangan EKUB', degE: 'qoldiqlar darajalari',
      hStep: 'qadam', hMono: 'bo‘linma birhadi', hG: 'qadamdan keyingi $g$ ko‘phad', hDeg: '$\\deg g$',
      hJ: '$j$', hQ: '$q_j$ bo‘linma', hR: '$b_{j+1}$ qoldiq', hDegR: '$\\deg b_{j+1}$',
      zero: 'nol', none: 'yo‘q',
      lf: 'f', lhq: 'h·q', lg: 'g',
      dStart: (f, h) => 'Boshlanishi: $g = f = ' + f + '$, bo‘luvchi $h = ' + h + '$. «Qadam» tugmasini bosing: $g$ dan bo‘linma birhadining $h$ ga ko‘paytmasini ayiramiz.',
      dStep: (t, h, g) => '$(' + t + ')\\cdot(' + h + ')$ ayirildi: bosh hadlar qisqardi, endi $g = ' + g + '$.',
      dDone: (f, h, q, r) => 'Bo‘lish tugadi: $' + f + ' = (' + h + ')(' + q + ') + ' + r + '$, $' + r + '$ qoldiq esa nol yoki darajasi $\\deg h$ dan kichik (2.1-teorema).',
      eStart: (a, b) => 'Boshlanishi: $b_0 = a = ' + a + '$, $b_1 = b = ' + b + '$. «Qadam» tugmasini bosing: $b_0$ ni $b_1$ ga qoldiqli bo‘lamiz.',
      eStep: (j, x, y, q, r) => j + '-qadam: $' + x + ' = (' + y + ')(' + q + ') + ' + r + '$. 2.5-lemmaga ko‘ra juftlikning EKUBi o‘zgarmadi, qoldiq darajasi esa kamaydi.',
      eLast: (j, x, y, q) => j + '-qadam: $' + x + ' = (' + y + ')(' + q + ') + 0$ — qoldiqsiz bo‘linadi.',
      eDone: (g, la, lb) => 'Qoldiq nolga teng bo‘ldi. Oxirgi noldan farqli qoldiqni bosh koeffitsiyentiga bo‘lsak, normallangan EKUB $' + g + '$ hosil bo‘ladi. Chiziqli ifoda: $' + g + ' = (' + la + ')\\,a + (' + lb + ')\\,b$.',
    },
  });

  /* ------------------- точные дроби (BigInt) ------------------- */
  const bgcd = (a, b) => {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a;
  };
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
  const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
  const qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
  const qmul = (a, b) => Q(a.n * b.n, a.d * b.d);
  const qdiv = (a, b) => Q(a.n * b.d, a.d * b.n);
  const qzero = (a) => a.n === 0n;

  /* ------------------- полиномы: массив дробей, индекс = степень ------------------- */
  const trim = (p) => {
    const c = p.slice();
    while (c.length && qzero(c[c.length - 1])) c.pop();
    return c;
  };
  const fromHigh = (arr) => trim(arr.slice().reverse().map((v) => Q(v)));
  const deg = (p) => p.length - 1; // −1 у нулевого
  const lc = (p) => p[p.length - 1];
  function padd(a, b) {
    const n = Math.max(a.length, b.length);
    const out = [];
    for (let i = 0; i < n; i++) out.push(qadd(a[i] || Q(0), b[i] || Q(0)));
    return trim(out);
  }
  const pneg = (a) => a.map((c) => Q(-c.n, c.d));
  const psub = (a, b) => padd(a, pneg(b));
  function pmul(a, b) {
    if (!a.length || !b.length) return [];
    const out = Array.from({ length: a.length + b.length - 1 }, () => Q(0));
    a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = qadd(out[i + j], qmul(x, y)))));
    return trim(out);
  }
  const pscale = (a, c) => trim(a.map((x) => qmul(x, c)));
  const mono = (c, k) => trim([...Array.from({ length: k }, () => Q(0)), c]);
  function pdivmod(a, b) {
    let q = [];
    let r = a.slice();
    while (r.length && deg(r) >= deg(b)) {
      const t = mono(qdiv(lc(r), lc(b)), deg(r) - deg(b));
      q = padd(q, t);
      r = psub(r, pmul(t, b));
    }
    return { q, r };
  }
  const pval = (p, x) => p.reduceRight((acc, c) => acc * x + Number(c.n) / Number(c.d), 0);

  /** Запись полинома: tex — для формул, иначе — простой текст для табло (−, ², дроби a/b). */
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function ptex(p, txt) {
    if (!p.length) return '0';
    const minus = txt ? '−' : '-';
    let s = '';
    for (let k = p.length - 1; k >= 0; k--) {
      const c = p[k];
      if (qzero(c)) continue;
      const neg = c.n < 0n;
      const an = neg ? -c.n : c.n;
      const one = an === 1n && c.d === 1n;
      let coef;
      if (c.d === 1n) coef = one && k > 0 ? '' : String(an);
      else coef = txt ? an + '/' + c.d + (k > 0 ? '·' : '') : '\\tfrac{' + an + '}{' + c.d + '}';
      const pw = k === 0 ? '' : k === 1 ? 'x' : txt ? 'x' + String(k).split('').map((d) => SUP[d]).join('') : 'x^{' + k + '}';
      const term = coef + pw;
      if (!s) s = (neg ? minus : '') + term;
      else s += (neg ? ' ' + minus + ' ' : ' + ') + term;
    }
    return s;
  }

  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const cell = (tag, str) => H(tag, { style: { whiteSpace: 'nowrap' } }, F.rich(str));

  /* ------------------- Рисунок 1: деление с остатком ------------------- */
  const DIV = [
    { f: [1, 1, 2, 1, 1], h: [1, 0, 0, -1] },
    { f: [2, 3, -1, 5], h: [2, -1] },
    { f: [1, -4, 0, 0, 1], h: [1, -3, 0, 1] },
  ];
  function divSteps(f, h) {
    const steps = [];
    let g = f.slice();
    let q = [];
    while (g.length && deg(g) >= deg(h)) {
      const t = mono(qdiv(lc(g), lc(h)), deg(g) - deg(h));
      q = padd(q, t);
      g = psub(g, pmul(t, h));
      steps.push({ t, g, q });
    }
    return steps;
  }

  MC.widget('poly-division', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.pair || 0;
    let shown = 0;
    let f;
    let h;
    let st;
    const load = () => {
      f = fromHigh(DIV[pi].f);
      h = fromHigh(DIV[pi].h);
      st = divSteps(f, h);
      shown = 0;
    };
    load();
    const segP = F.seg(DIV.map((P, i) => ({ value: i, label: '$' + ptex(fromHigh(P.f)) + '$, $' + ptex(fromHigh(P.h)) + '$' })), pi, (v) => {
      pi = v;
      load();
      draw();
    }, T.pair);
    const bStep = F.button(null, T.step, () => {
      shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(segP.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.k },
      { key: 'q', label: T.q },
      { key: 'g', label: T.g },
      { key: 'd', label: T.deg },
    ]);
    // длинные полиномы в табло переносятся, а не обрезаются многоточием
    fig.readout.querySelectorAll('b').forEach((b) => Object.assign(b.style, { whiteSpace: 'normal', overflowWrap: 'anywhere', textOverflow: 'clip' }));
    const svgHost = H('div');
    const tblHost = H('div', { class: 'table-wrap' });
    fig.plot.append(svgHost, tblHost);

    let plot = null;
    let key = '';
    function build() {
      const W = width(fig);
      const k = W + ':' + pi;
      if (k === key && plot) return plot;
      key = k;
      svgHost.replaceChildren();
      let M = 0;
      for (let x = -1.5; x <= 1.5001; x += 0.05) M = Math.max(M, Math.abs(pval(f, x)));
      M = U.clamp(Math.ceil(M * 1.2), 4, 30);
      plot = new MC.Plot(svgHost, { width: W, height: Math.round(U.clamp(W * 0.55, 240, 320)), x: [-2, 2], y: [-M, M], label: T.aria1, margin: { l: 36, r: 10, t: 10, b: 26 } });
      return plot;
    }

    function draw() {
      if (shown > st.length) shown = st.length;
      const cur = shown === 0 ? { g: f, q: [] } : st[shown - 1];
      const p = build();
      p.clear();
      p.axes({});
      const hq = pmul(h, cur.q);
      p.fn((x) => pval(f, x), 'curve');
      if (shown > 0) p.fn((x) => pval(hq, x), 'curve warm dash');
      p.fn((x) => pval(cur.g, x), 'curve accent');
      const W = width(fig);
      const xl = 2 - (W < 460 ? 0.35 : 0.25);
      const lab = (fun, txt, cls, dy) => {
        const y = fun(xl);
        const [y0, y1] = p.yd;
        if (y > y0 && y < y1) p.text(xl, y, txt, 'lbl ' + cls, { dx: 4, dy });
      };
      lab((x) => pval(f, x), T.lf, 'ink', -6);
      if (shown > 0) lab((x) => pval(hq, x), T.lhq, 'warm', 14);
      lab((x) => pval(cur.g, x), T.lg, 'accent', -6);

      const rows = [H('tr', null, cell('th', T.hStep), cell('th', T.hMono), cell('th', T.hG), cell('th', T.hDeg))];
      rows.push(H('tr', null, H('td', null, '0'), H('td', null, '—'), cell('td', '$' + ptex(f) + '$'), H('td', null, String(deg(f)))));
      for (let i = 0; i < shown; i++) {
        const s = st[i];
        rows.push(H('tr', { class: i === shown - 1 ? 'hl' : null }, H('td', null, String(i + 1)), cell('td', '$' + ptex(s.t) + '$'), cell('td', '$' + ptex(s.g) + '$'), H('td', null, s.g.length ? String(deg(s.g)) : T.none)));
      }
      tblHost.replaceChildren(H('table', { class: 'data', style: { minWidth: '0' } }, ...rows));

      ro.set('k', shown + ' / ' + st.length);
      ro.set('q', shown ? ptex(cur.q, true) : '0');
      ro.set('g', ptex(cur.g, true));
      ro.set('d', (cur.g.length ? deg(cur.g) : T.none) + ' / ' + deg(h));
      if (shown === 0) setNote(fig.note, T.dStart(ptex(f), ptex(h)));
      else if (shown === st.length) setNote(fig.note, T.dStep(ptex(cur.t), ptex(h), ptex(cur.g)) + ' ' + T.dDone(ptex(f), ptex(h), ptex(cur.q), ptex(cur.g)));
      else setNote(fig.note, T.dStep(ptex(cur.t), ptex(h), ptex(cur.g)));
      bStep.disabled = shown >= st.length;
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });

  /* ------------------- Рисунок 2: алгоритм Евклида ------------------- */
  const EU = [
    { a: [1, 1, 2, 1, 1], b: [1, 0, 0, -1] },
    { a: [1, -4, 0, 0, 1], b: [1, -3, 0, 1] },
    { a: [1, 0, 0, 0, -1], b: [1, 1, -1, -1] },
  ];
  function euclid(a, b) {
    const steps = [];
    let r0 = a;
    let r1 = b;
    let s0 = [Q(1)];
    let s1 = [];
    let t0 = [];
    let t1 = [Q(1)];
    while (r1.length) {
      const { q, r } = pdivmod(r0, r1);
      steps.push({ x: r0, y: r1, q, r });
      [s0, s1] = [s1, psub(s0, pmul(q, s1))];
      [t0, t1] = [t1, psub(t0, pmul(q, t1))];
      r0 = r1;
      r1 = r;
    }
    const c = qdiv(Q(1), lc(r0));
    return { steps, last: r0, g: pscale(r0, c), la: pscale(s0, c), lb: pscale(t0, c) };
  }

  MC.widget('poly-euclid', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.pair || 0;
    let shown = 0;
    let a;
    let b;
    let run;
    const load = () => {
      a = fromHigh(EU[pi].a);
      b = fromHigh(EU[pi].b);
      run = euclid(a, b);
      shown = 0;
    };
    load();
    const segP = F.seg(EU.map((P, i) => ({ value: i, label: '$' + ptex(fromHigh(P.a)) + '$, $' + ptex(fromHigh(P.b)) + '$' })), pi, (v) => {
      pi = v;
      load();
      draw();
    }, T.pairE);
    const bStep = F.button(null, T.step, () => {
      shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(segP.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.kE },
      { key: 'l', label: T.last },
      { key: 'g', label: T.gcd },
      { key: 'd', label: T.degE },
    ]);
    // длинные полиномы в табло переносятся, а не обрезаются многоточием
    fig.readout.querySelectorAll('b').forEach((b) => Object.assign(b.style, { whiteSpace: 'normal', overflowWrap: 'anywhere', textOverflow: 'clip' }));
    const svgHost = H('div');
    const tblHost = H('div', { class: 'table-wrap' });
    fig.plot.append(svgHost, tblHost);

    let plot = null;
    let key = '';
    function build() {
      const W = width(fig);
      const n = run.steps.length;
      const k = W + ':' + pi;
      if (k === key && plot) return plot;
      key = k;
      svgHost.replaceChildren();
      plot = new MC.Plot(svgHost, { width: W, height: Math.round(W < 500 ? 220 : 250), x: [-0.5, n + 1.5], y: [-1.1, deg(a) + 0.6], label: T.aria2, margin: { l: 36, r: 12, t: 12, b: 26 } });
      return plot;
    }

    function draw() {
      const st = run.steps;
      if (shown > st.length) shown = st.length;
      const n = st.length;
      const p = build();
      p.clear();
      p.axes({ xTicks: Array.from({ length: n + 2 }, (_, i) => i), yTicks: Array.from({ length: deg(a) + 1 }, (_, i) => i), zero: true });
      p.seg(-0.5, -0.7, n + 1.5, -0.7, 'guide');
      // b_0 = a, b_1 = b, b_{j+1} — остаток шага j
      const seq = [a, b, ...st.slice(0, shown).map((s) => s.r)];
      const pts = [];
      seq.forEach((r, j) => {
        if (r.length) pts.push([j, deg(r)]);
      });
      p.path(pts, 'curve faint thin');
      seq.forEach((r, j) => {
        if (r.length) {
          p.dot(j, deg(r), j < 2 ? 'warm' : 'accent', 6);
          p.text(j, deg(r), 'b' + (j <= 9 ? String.fromCharCode(0x2080 + j) : j), 'lbl ' + (j < 2 ? 'warm' : 'accent'), { dx: 8, dy: -8 });
        } else {
          const e = 0.12;
          p.seg(j - e, -0.7 - 0.25, j + e, -0.7 + 0.25, 'curve accent');
          p.seg(j - e, -0.7 + 0.25, j + e, -0.7 - 0.25, 'curve accent');
          p.text(j, -0.7, T.zero, 'lbl accent', { dx: -12, dy: -8, anchor: 'end' });
        }
      });

      const rows = [H('tr', null, cell('th', T.hJ), cell('th', T.hQ), cell('th', T.hR), cell('th', T.hDegR))];
      for (let i = 0; i < shown; i++) {
        const s = st[i];
        rows.push(H('tr', { class: i === shown - 1 ? 'hl' : null }, H('td', null, String(i + 1)), cell('td', '$' + ptex(s.q) + '$'), cell('td', '$' + ptex(s.r) + '$'), H('td', null, s.r.length ? String(deg(s.r)) : T.none)));
      }
      tblHost.replaceChildren(shown ? H('table', { class: 'data', style: { minWidth: '0' } }, ...rows) : '');

      const done = shown === n;
      ro.set('k', shown + ' / ' + n);
      const lastNZ = shown === 0 ? b : st[shown - 1].r.length ? st[shown - 1].r : st[shown - 1].y;
      ro.set('l', ptex(lastNZ, true));
      ro.set('g', done ? ptex(run.g, true) : '—');
      ro.set('d', seq.filter((r) => r.length).map((r) => deg(r)).join(' > '));
      if (shown === 0) setNote(fig.note, T.eStart(ptex(a), ptex(b)));
      else {
        const s = st[shown - 1];
        let msg = (s.r.length ? T.eStep : T.eLast)(shown, ptex(s.x), ptex(s.y), ptex(s.q), ptex(s.r));
        if (done) msg += ' ' + T.eDone(ptex(run.g), ptex(run.la), ptex(run.lb));
        setNote(fig.note, msg);
      }
      bStep.disabled = done;
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
