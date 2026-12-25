/* Урок 7.73 «Симметрические полиномы» (Куликов, гл. 15, § 2):
 * рисунок 1 «Алгоритм основной теоремы» — симметрический полином от x₁, x₂, x₃ по шагам выражается через
 *   σ₁, σ₂, σ₃: высший член (лексикографически) → вычитаем a·σ₁^(k₁−k₂)σ₂^(k₂−k₃)σ₃^k₃ (лемма 2.5) → … → 0
 *   (кнопки «Шаг», «Заново»);
 * рисунок 2 «Формулы Виета» — три перетаскиваемых корня на оси, график (z − c₁)(z − c₂)(z − c₃), значения
 *   σ₁, σ₂, σ₃ и коэффициенты a₁ = −σ₁, a₂ = σ₂, a₃ = −σ₃; сумма квадратов корней = σ₁² − 2σ₂. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Алгоритм основной теоремы: выражение через $\\sigma_1, \\sigma_2, \\sigma_3$',
      t2: 'Формулы Виета: корни и коэффициенты',
      aria1: 'Решётка показателей: члены текущего полинома как точки (k₁, k₂), высший член выделен',
      aria2: 'График полинома третьей степени с тремя перетаскиваемыми корнями на оси абсцисс',
      poly: 'полином', step: 'Шаг', reset: 'Заново',
      k: 'шаг', lt: 'высший член', vec: 'вектор показателей',
      cur: (j) => 'Текущий полином $f_{' + j + '}$:',
      hj: 'шаг', hlt: 'высший член', hsub: 'вычитаем',
      acc: 'Найдено:',
      hStart: 'Исходный полином $f_0 = f$. Нажмите «Шаг»: будет найден высший член и вычтено произведение степеней $\\sigma_j$ с тем же высшим членом.',
      hStep: (lt, sub) => 'Высший член $' + lt + '$; вычитаем $' + sub + '$ — его высший член тот же (лемма 2.5), поэтому новый полином ниже прежнего.',
      hDone: (g) => 'Остался нуль: $f = ' + g + '$.',
      roots: 'корни $c_1, c_2, c_3$',
      s1: '$\\sigma_1$ и $a_1 = -\\sigma_1$', s2: '$\\sigma_2$ и $a_2 = \\sigma_2$', s3: '$\\sigma_3$ и $a_3 = -\\sigma_3$',
      vNote: (c, d, f) => 'Сумма квадратов корней: прямо $' + c + ' = ' + d + '$; по коэффициентам $\\sigma_1^2 - 2\\sigma_2 = ' + f + '$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The algorithm of the fundamental theorem: expressing via $\\sigma_1, \\sigma_2, \\sigma_3$',
      t2: 'Vieta’s formulas: roots and coefficients',
      aria1: 'Exponent lattice: the terms of the current polynomial as points (k₁, k₂), the leading term highlighted',
      aria2: 'Graph of a cubic polynomial with three draggable roots on the x-axis',
      poly: 'polynomial', step: 'Step', reset: 'Reset',
      k: 'step', lt: 'leading term', vec: 'exponent vector',
      cur: (j) => 'Current polynomial $f_{' + j + '}$:',
      hj: 'step', hlt: 'leading term', hsub: 'subtract',
      acc: 'Found so far:',
      hStart: 'The initial polynomial $f_0 = f$. Press “Step”: the leading term is found and a product of powers of $\\sigma_j$ with the same leading term is subtracted.',
      hStep: (lt, sub) => 'Leading term $' + lt + '$; subtract $' + sub + '$ — it has the same leading term (Lemma 2.5), so the new polynomial is lower than the previous one.',
      hDone: (g) => 'Zero is left: $f = ' + g + '$.',
      roots: 'roots $c_1, c_2, c_3$',
      s1: '$\\sigma_1$ and $a_1 = -\\sigma_1$', s2: '$\\sigma_2$ and $a_2 = \\sigma_2$', s3: '$\\sigma_3$ and $a_3 = -\\sigma_3$',
      vNote: (c, d, f) => 'Sum of squares of the roots: directly $' + c + ' = ' + d + '$; from the coefficients $\\sigma_1^2 - 2\\sigma_2 = ' + f + '$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Asosiy teorema algoritmi: $\\sigma_1, \\sigma_2, \\sigma_3$ orqali ifodalash',
      t2: 'Viyet formulalari: ildizlar va koeffitsiyentlar',
      aria1: 'Ko‘rsatkichlar panjarasi: joriy polinom hadlari (k₁, k₂) nuqtalar sifatida, yuqori had ajratilgan',
      aria2: 'Abssissa o‘qida uchta suriladigan ildizli uchinchi darajali polinom grafigi',
      poly: 'polinom', step: 'Qadam', reset: 'Qaytadan',
      k: 'qadam', lt: 'yuqori had', vec: 'ko‘rsatkichlar vektori',
      cur: (j) => 'Joriy polinom $f_{' + j + '}$:',
      hj: 'qadam', hlt: 'yuqori had', hsub: 'ayiramiz',
      acc: 'Topilgani:',
      hStart: 'Boshlang‘ich polinom $f_0 = f$. «Qadam» tugmasini bosing: yuqori had topiladi va $\\sigma_j$ darajalarining yuqori hadi xuddi shunday bo‘lgan ko‘paytmasi ayiriladi.',
      hStep: (lt, sub) => 'Yuqori had $' + lt + '$; $' + sub + '$ ni ayiramiz — uning yuqori hadi ham shu (2.5-lemma), shuning uchun yangi polinom avvalgisidan quyi.',
      hDone: (g) => 'Nol qoldi: $f = ' + g + '$.',
      roots: '$c_1, c_2, c_3$ ildizlar',
      s1: '$\\sigma_1$ va $a_1 = -\\sigma_1$', s2: '$\\sigma_2$ va $a_2 = \\sigma_2$', s3: '$\\sigma_3$ va $a_3 = -\\sigma_3$',
      vNote: (c, d, f) => 'Ildizlar kvadratlari yig‘indisi: bevosita $' + c + ' = ' + d + '$; koeffitsiyentlar bo‘yicha $\\sigma_1^2 - 2\\sigma_2 = ' + f + '$.',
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

  /* ---------- полиномы от x₁, x₂, x₃: Map «a,b,c» → целый коэффициент ---------- */
  const key = (e) => e.join(',');
  const unkey = (k) => k.split(',').map(Number);
  function clean(p) {
    for (const [k, v] of p) if (v === 0) p.delete(k);
    return p;
  }
  function add(p, q, s = 1) {
    const r = new Map(p);
    for (const [k, v] of q) r.set(k, (r.get(k) || 0) + s * v);
    return clean(r);
  }
  function mul(p, q) {
    const r = new Map();
    for (const [k1, v1] of p) {
      const e1 = unkey(k1);
      for (const [k2, v2] of q) {
        const e2 = unkey(k2);
        const k = key(e1.map((x, i) => x + e2[i]));
        r.set(k, (r.get(k) || 0) + v1 * v2);
      }
    }
    return clean(r);
  }
  const ONE = () => new Map([['0,0,0', 1]]);
  function pow(p, n) {
    let r = ONE();
    for (let i = 0; i < n; i++) r = mul(r, p);
    return r;
  }
  const mono = (c, e) => new Map([[key(e), c]]);
  const lexCmp = (a, b) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };
  /** Члены по убыванию в лексикографическом порядке: [[коэффициент, вектор], …]. */
  const terms = (p) => [...p].map(([k, v]) => [v, unkey(k)]).sort((u, v) => lexCmp(v[1], u[1]));
  /** Одночлен в TeX; vars — имена переменных. */
  function monoTex(c, e, vars, first) {
    const body = e.map((d, i) => (d === 0 ? '' : d === 1 ? vars[i] : vars[i] + '^{' + d + '}')).join('');
    const abs = Math.abs(c);
    const coef = abs === 1 && body ? '' : String(abs);
    const sign = c < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ';
    return sign + coef + body;
  }
  const X = ['x_1', 'x_2', 'x_3'];
  const S = ['\\sigma_1', '\\sigma_2', '\\sigma_3'];
  function polyTex(p, vars) {
    const t = terms(p);
    if (!t.length) return '0';
    return t.map(([c, e], i) => monoTex(c, e, vars, i === 0)).join('');
  }
  /** Сумма по всем различным перестановкам вектора показателей (моном-симметрический полином). */
  function sym(e) {
    const r = new Map();
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const pm of perms) r.set(key(pm.map((i) => e[i])), 1);
    return r;
  }
  const sig = [
    new Map([['1,0,0', 1], ['0,1,0', 1], ['0,0,1', 1]]),
    new Map([['1,1,0', 1], ['1,0,1', 1], ['0,1,1', 1]]),
    new Map([['1,1,1', 1]]),
  ];
  const lin = (i, j) => new Map([[key([0, 1, 2].map((t) => (t === i ? 1 : 0))), 1], [key([0, 1, 2].map((t) => (t === j ? 1 : 0))), -1]]);
  const disc = pow(mul(mul(lin(0, 1), lin(0, 2)), lin(1, 2)), 2);

  const PRESETS = [
    { label: '$\\sum x_1^2$', p: sym([2, 0, 0]) },
    { label: '$\\sum x_1^3$', p: sym([3, 0, 0]) },
    { label: '$\\sum x_1^2x_2$', p: sym([2, 1, 0]) },
    { label: '$\\sum x_1^2x_2^2$', p: sym([2, 2, 0]) },
    { label: '$\\Delta^2$', p: disc },
  ];

  /* ------------------- Рисунок 1: алгоритм основной теоремы ------------------- */
  MC.widget('sym-reduce', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.preset || 0;
    let shown = 0;
    const seg = F.seg(PRESETS.map((P, i) => ({ value: i, label: P.label })), pi, (v) => {
      pi = v;
      shown = 0;
      draw();
    }, T.poly);
    const bStep = F.button(null, T.step, () => {
      shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.k },
      { key: 'lt', label: T.lt },
      { key: 'v', label: T.vec },
    ]);
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });

    /** Все шаги алгоритма для полинома p. */
    function run(p) {
      const steps = [];
      let f = p;
      let g = new Map();
      for (let guard = 0; f.size && guard < 40; guard++) {
        const [c, k] = terms(f)[0];
        const ex = [k[0] - k[1], k[1] - k[2], k[2]];
        const prod = mul(mono(c, [0, 0, 0]), mul(mul(pow(sig[0], ex[0]), pow(sig[1], ex[1])), pow(sig[2], ex[2])));
        const next = add(f, prod, -1);
        g = add(g, mono(c, ex));
        steps.push({ f, c, k, ex, next, g });
        f = next;
      }
      return steps;
    }

    const uniSup = (n) => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
    const uniMono = (c, e, vars) => {
      const body = e.map((d, i) => (d === 0 ? '' : vars[i] + (d === 1 ? '' : uniSup(d)))).join('');
      const abs = Math.abs(c);
      return (c < 0 ? '−' : '') + (abs === 1 && body ? '' : String(abs)) + body;
    };

    function draw() {
      const P = PRESETS[pi];
      const steps = run(P.p);
      if (shown > steps.length) shown = steps.length;
      const cur = shown === 0 ? P.p : steps[shown - 1].next;
      const blocks = [];
      const curLine = H('p', { class: 'sym-cur' });
      curLine.append(F.rich(T.cur(shown) + ' $' + polyTex(cur, X) + '$'));
      blocks.push(curLine);
      if (shown > 0) {
        const head = H('tr', null, H('th', null, T.hj), H('th', null, T.hlt), H('th', null, T.hsub));
        const rows = steps.slice(0, shown).map((s, j) => H('tr', null,
          H('td', null, String(j + 1)),
          H('td', null, F.rich('$' + monoTex(s.c, s.k, X, true) + '$')),
          H('td', null, F.rich('$' + monoTex(s.c, s.ex, S, true) + '$'))));
        blocks.push(H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, ...rows))));
        const accLine = H('p', null);
        accLine.append(F.rich(T.acc + ' $' + polyTex(steps[shown - 1].g, S) + '$'));
        blocks.push(accLine);
      }
      // решётка показателей: все пресеты однородны, поэтому член задаётся парой (k₁, k₂), а k₃ = d − k₁ − k₂
      const all = terms(P.p);
      const deg = all[0][1].reduce((a, b) => a + b, 0);
      const W = width(fig);
      const gbox = H('div');
      const pl = new MC.Plot(gbox, { width: W, height: Math.round(Math.min(W * 0.5, 260)), x: [-0.6, deg + 0.6], y: [-0.6, deg + 0.6], label: T.aria1 });
      const it = Array.from({ length: deg + 1 }, (_, i) => i);
      pl.axes({ xLabel: 'k₁', yLabel: 'k₂', xTicks: it, yTicks: it.filter((v) => v > 0) });
      for (let a = 0; a <= deg; a++) for (let b = 0; a + b <= deg; b++) pl.dot(a, b, 'small', 2);
      const ct = terms(cur);
      ct.forEach(([c, e], i) => pl.dot(e[0], e[1], i === 0 ? 'accent' : 'warm', i === 0 ? 6 : 4));
      blocks.splice(1, 0, gbox);
      fig.plot.replaceChildren(...blocks);
      fig.plot.querySelectorAll('.sym-cur .katex').forEach((k) => {
        k.style.whiteSpace = 'normal';
      });

      ro.set('k', shown + ' / ' + steps.length);
      if (cur.size) {
        const [c, k] = terms(cur)[0];
        ro.set('lt', uniMono(c, k, ['x₁', 'x₂', 'x₃']), 'accent');
        ro.set('v', '(' + k.join(U.sep() + ' ') + ')');
      } else {
        ro.set('lt', '—');
        ro.set('v', '—');
      }
      if (shown === 0) setNote(fig.note, T.hStart);
      else {
        const s = steps[shown - 1];
        let txt = T.hStep(monoTex(s.c, s.k, X, true), monoTex(s.c, s.ex, S, true));
        if (!s.next.size) txt += ' ' + T.hDone(polyTex(s.g, S));
        setNote(fig.note, txt);
      }
      bStep.disabled = shown >= steps.length;
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: формулы Виета ------------------- */
  MC.widget('vieta', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const c = [-1.5, 0.5, 2];
    const ro = F.readout(fig.readout, [
      { key: 'r', label: T.roots },
      { key: 's1', label: T.s1 },
      { key: 's2', label: T.s2 },
      { key: 's3', label: T.s3 },
    ]);
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });
    const f = (z) => (z - c[0]) * (z - c[1]) * (z - c[2]);
    let plot = null;
    let handles = [];
    let built = 0;
    function build() {
      const W = width(fig);
      if (W === built && plot) return;
      built = W;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.min(W * 0.62, 380)), x: [-3.2, 3.2], y: [-9, 9], label: T.aria2 });
      plot.axes({ xLabel: 'z', yLabel: 'y' });
      handles = c.map((v, i) => plot.handle(v, 0, (pt) => {
        c[i] = Math.round(U.clamp(pt.x, -3, 3) * 4) / 4;
        draw();
      }));
    }
    const n = (v) => U.fmt(Math.abs(v) < 1e-12 ? 0 : v, 4);
    function draw() {
      build();
      plot.clear('main');
      plot.fn(f, 'curve accent');
      handles.forEach((h, i) => h.place(c[i], 0));
      c.forEach((v, i) => plot.text(v, 0, 'c' + '₁₂₃'[i], 'lbl', { dx: -6, dy: i % 2 ? 26 : -14, layer: 'main' }));
      const s1 = c[0] + c[1] + c[2];
      const s2 = c[0] * c[1] + c[0] * c[2] + c[1] * c[2];
      const s3 = c[0] * c[1] * c[2];
      ro.set('r', c.map(n).join(U.sep() + ' '));
      ro.set('s1', n(s1) + ';  a₁ = ' + n(-s1).replace('-', '−'));
      ro.set('s2', n(s2) + ';  a₂ = ' + n(s2).replace('-', '−'));
      ro.set('s3', n(s3) + ';  a₃ = ' + n(-s3).replace('-', '−'));
      const sq = c.map((v) => v * v);
      const direct = sq.reduce((a, b) => a + b, 0);
      const t = (v) => n(v).replace('−', '-').replace(',', '{,}');
      setNote(fig.note, T.vNote(sq.map(t).join(' + '), t(direct), t(s1 * s1 - 2 * s2)));
    }
    draw();
    onResize(() => {
      built = 0;
      draw();
    });
  });
})();
