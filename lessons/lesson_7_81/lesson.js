/* Урок 7.81 «Составное алгебраическое расширение поля» (Куликов, гл. 17, § 3):
 * рисунок 1 «Башня полей» — для четырёх примеров 𝒬 ⊂ 𝒬(α) ⊂ 𝒬(α, β) (и одной башни из трёх этажей):
 *   минимальный полином каждого присоединённого элемента над предыдущим полем, базис этажа, степень этажа,
 *   таблица базиса B = {α_i β_k} из доказательства теоремы 3.3 и (флажок) примитивный элемент γ с его
 *   минимальным полиномом над 𝒬 (все полиномы проверены sympy.minimal_polynomial);
 * рисунок 2 «Примитивный элемент γ = α + cβ» — точки α_i + cβ_k на комплексной плоскости для трёх примеров,
 *   ползунок c; если γ совпадает с какой-нибудь точкой α_i + cβ_k при k ≥ 2 (то есть c ∈ M), условие (2)
 *   доказательства теоремы 3.7 нарушено. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      aria0: 'Башня полей: этажи и их степени',
      t1: 'Башня полей и базис $B = \\{\\alpha_i\\beta_k\\}$',
      t2: 'Примитивный элемент $\\gamma = \\alpha + c\\beta$',
      ex: 'пример',
      cols: ['поле', 'присоединяем', 'минимальный полином над предыдущим полем', 'базис над предыдущим полем', 'степень этажа'],
      grid: 'Базис $B$ поля $\\mathscr{F}$ над $\\mathscr{Q}$ (теорема 3.3): строки — базис $\\alpha_i$ нижнего поля, столбцы — базис $\\beta_k$ верхнего этажа, в клетке — произведение $\\alpha_i\\beta_k$.',
      prim: 'показать примитивный элемент',
      deg: 'степень $[\\mathscr{F} : \\mathscr{Q}]$', nb: 'элементов в $B$',
      primLine: (g, mp, n) => 'Примитивный элемент: $\\gamma = ' + g + '$, его минимальный полином над $\\mathscr{Q}$: $' + mp + '$ — степени $' + n + ' = [\\mathscr{F} : \\mathscr{Q}]$. Поэтому $\\mathscr{Q}(\\gamma) = \\mathscr{F}$ (теорема 3.7).',
      noPrim: 'Отметьте «показать примитивный элемент», чтобы увидеть, каким одним числом $\\gamma$ порождается всё поле.',
      c: '$c$', gam: '$\\gamma \\approx$', st: 'условие (2)',
      ok: 'выполнено', bad: 'нарушено',
      aria: 'Комплексная плоскость: точки α_i + cβ_k и точка γ = α + cβ',
      noteOk: (M) => 'Множество «плохих» значений: $' + M + '$. Сейчас $c \\notin M$: синяя точка $\\gamma$ не совпадает ни с одной оранжевой точкой $\\alpha_i + c\\beta_k$ ($k \\geqslant 2$), и по теореме 3.7 $\\mathscr{Q}(\\gamma) = \\mathscr{Q}(\\alpha, \\beta)$.',
      noteBad: (M, w) => 'Множество «плохих» значений: $' + M + '$. Сейчас $c \\in M$: $\\gamma$ совпала с $' + w + '$, условие (2) нарушено, и доказательство теоремы 3.7 для этого $c$ не проходит.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      aria0: 'A tower of fields: the steps and their degrees',
      t1: 'A tower of fields and the basis $B = \\{\\alpha_i\\beta_k\\}$',
      t2: 'A primitive element $\\gamma = \\alpha + c\\beta$',
      ex: 'example',
      cols: ['field', 'adjoin', 'minimal polynomial over the previous field', 'basis over the previous field', 'degree of the step'],
      grid: 'The basis $B$ of $\\mathscr{F}$ over $\\mathscr{Q}$ (Theorem 3.3): rows are the basis $\\alpha_i$ of the lower field, columns are the basis $\\beta_k$ of the upper step, each cell is the product $\\alpha_i\\beta_k$.',
      prim: 'show a primitive element',
      deg: 'degree $[\\mathscr{F} : \\mathscr{Q}]$', nb: 'elements in $B$',
      primLine: (g, mp, n) => 'A primitive element: $\\gamma = ' + g + '$, its minimal polynomial over $\\mathscr{Q}$ is $' + mp + '$ of degree $' + n + ' = [\\mathscr{F} : \\mathscr{Q}]$. Hence $\\mathscr{Q}(\\gamma) = \\mathscr{F}$ (Theorem 3.7).',
      noPrim: 'Tick “show a primitive element” to see the single number $\\gamma$ that generates the whole field.',
      c: '$c$', gam: '$\\gamma \\approx$', st: 'condition (2)',
      ok: 'holds', bad: 'fails',
      aria: 'The complex plane: the points α_i + cβ_k and the point γ = α + cβ',
      noteOk: (M) => 'The set of “bad” values: $' + M + '$. Now $c \\notin M$: the blue point $\\gamma$ coincides with none of the orange points $\\alpha_i + c\\beta_k$ ($k \\geqslant 2$), and by Theorem 3.7 $\\mathscr{Q}(\\gamma) = \\mathscr{Q}(\\alpha, \\beta)$.',
      noteBad: (M, w) => 'The set of “bad” values: $' + M + '$. Now $c \\in M$: $\\gamma$ coincides with $' + w + '$, condition (2) fails, and the proof of Theorem 3.7 does not work for this $c$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      aria0: 'Maydonlar minorasi: qavatlar va ularning darajalari',
      t1: 'Maydonlar minorasi va $B = \\{\\alpha_i\\beta_k\\}$ bazis',
      t2: 'Primitiv element $\\gamma = \\alpha + c\\beta$',
      ex: 'misol',
      cols: ['maydon', 'biriktiramiz', 'oldingi maydon ustidagi minimal polinom', 'oldingi maydon ustidagi bazis', 'qavat darajasi'],
      grid: '$\\mathscr{F}$ maydonning $\\mathscr{Q}$ ustidagi $B$ bazisi (3.3-teorema): satrlar — quyi maydonning $\\alpha_i$ bazisi, ustunlar — yuqori qavatning $\\beta_k$ bazisi, katakda — $\\alpha_i\\beta_k$ ko‘paytma.',
      prim: 'primitiv elementni ko‘rsatish',
      deg: '$[\\mathscr{F} : \\mathscr{Q}]$ daraja', nb: '$B$ dagi elementlar',
      primLine: (g, mp, n) => 'Primitiv element: $\\gamma = ' + g + '$, uning $\\mathscr{Q}$ ustidagi minimal polinomi $' + mp + '$, darajasi $' + n + ' = [\\mathscr{F} : \\mathscr{Q}]$. Shuning uchun $\\mathscr{Q}(\\gamma) = \\mathscr{F}$ (3.7-teorema).',
      noPrim: 'Butun maydonni qaysi bitta $\\gamma$ son yasashini ko‘rish uchun «primitiv elementni ko‘rsatish» belgisini qo‘ying.',
      c: '$c$', gam: '$\\gamma \\approx$', st: '(2) shart',
      ok: 'bajariladi', bad: 'buziladi',
      aria: 'Kompleks tekislik: α_i + cβ_k nuqtalar va γ = α + cβ nuqta',
      noteOk: (M) => '«Yomon» qiymatlar to‘plami: $' + M + '$. Hozir $c \\notin M$: ko‘k $\\gamma$ nuqta to‘q sariq $\\alpha_i + c\\beta_k$ ($k \\geqslant 2$) nuqtalarning hech biri bilan ustma-ust tushmaydi va 3.7-teoremaga ko‘ra $\\mathscr{Q}(\\gamma) = \\mathscr{Q}(\\alpha, \\beta)$.',
      noteBad: (M, w) => '«Yomon» qiymatlar to‘plami: $' + M + '$. Hozir $c \\in M$: $\\gamma$ son $' + w + '$ bilan ustma-ust tushdi, (2) shart buziladi va bu $c$ uchun 3.7-teorema isboti o‘tmaydi.',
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
  function wrapReadout(fig) {
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });
  }
  const tex = (s) => F.rich('$' + s + '$');

  /* -------------------- Рисунок 1: башня полей -------------------- */
  // Все минимальные полиномы проверены sympy.minimal_polynomial (в том числе над 𝒬(√2): x³ − 5 и x² − 3).
  const TOWERS = [
    {
      label: '$\\mathscr{Q}(\\sqrt{2}, \\sqrt{3})$',
      levels: [
        { field: '\\mathscr{Q}(\\sqrt{2})', add: '\\sqrt{2}', mp: 'x^2 - 2', basis: '1,\\ \\sqrt{2}', d: 2 },
        { field: '\\mathscr{Q}(\\sqrt{2}, \\sqrt{3})', add: '\\sqrt{3}', mp: 'x^2 - 3', basis: '1,\\ \\sqrt{3}', d: 2 },
      ],
      rows: ['1', '\\sqrt{2}'], cols: ['1', '\\sqrt{3}'],
      cells: [['1', '\\sqrt{3}'], ['\\sqrt{2}', '\\sqrt{6}']],
      g: '\\sqrt{2} + \\sqrt{3}', mp: 'x^4 - 10x^2 + 1',
      svg: ['Q', 'Q(√2)', 'Q(√2, √3)'],
    },
    {
      label: '$\\mathscr{Q}(\\sqrt{2}, \\sqrt[3]{5})$',
      levels: [
        { field: '\\mathscr{Q}(\\sqrt{2})', add: '\\sqrt{2}', mp: 'x^2 - 2', basis: '1,\\ \\sqrt{2}', d: 2 },
        { field: '\\mathscr{Q}(\\sqrt{2}, \\sqrt[3]{5})', add: '\\sqrt[3]{5}', mp: 'x^3 - 5', basis: '1,\\ \\sqrt[3]{5},\\ \\sqrt[3]{25}', d: 3 },
      ],
      rows: ['1', '\\sqrt{2}'], cols: ['1', '\\sqrt[3]{5}', '\\sqrt[3]{25}'],
      cells: [['1', '\\sqrt[3]{5}', '\\sqrt[3]{25}'], ['\\sqrt{2}', '\\sqrt{2}\\sqrt[3]{5}', '\\sqrt{2}\\sqrt[3]{25}']],
      g: '\\sqrt{2} + \\sqrt[3]{5}', mp: 'x^6 - 6x^4 - 10x^3 + 12x^2 - 60x + 17',
      svg: ['Q', 'Q(√2)', 'Q(√2, ∛5)'],
    },
    {
      label: '$\\mathscr{Q}(\\sqrt[3]{2}, i)$',
      levels: [
        { field: '\\mathscr{Q}(\\sqrt[3]{2})', add: '\\sqrt[3]{2}', mp: 'x^3 - 2', basis: '1,\\ \\sqrt[3]{2},\\ \\sqrt[3]{4}', d: 3 },
        { field: '\\mathscr{Q}(\\sqrt[3]{2}, i)', add: 'i', mp: 'x^2 + 1', basis: '1,\\ i', d: 2 },
      ],
      rows: ['1', '\\sqrt[3]{2}', '\\sqrt[3]{4}'], cols: ['1', 'i'],
      cells: [['1', 'i'], ['\\sqrt[3]{2}', 'i\\sqrt[3]{2}'], ['\\sqrt[3]{4}', 'i\\sqrt[3]{4}']],
      g: 'i + \\sqrt[3]{2}', mp: 'x^6 + 3x^4 - 4x^3 + 3x^2 + 12x + 5',
      svg: ['Q', 'Q(∛2)', 'Q(∛2, i)'],
    },
    {
      label: '$\\mathscr{Q}(\\sqrt{2}, \\sqrt{3}, \\sqrt{5})$',
      levels: [
        { field: '\\mathscr{Q}(\\sqrt{2})', add: '\\sqrt{2}', mp: 'x^2 - 2', basis: '1,\\ \\sqrt{2}', d: 2 },
        { field: '\\mathscr{Q}(\\sqrt{2}, \\sqrt{3})', add: '\\sqrt{3}', mp: 'x^2 - 3', basis: '1,\\ \\sqrt{3}', d: 2 },
        { field: '\\mathscr{Q}(\\sqrt{2}, \\sqrt{3}, \\sqrt{5})', add: '\\sqrt{5}', mp: 'x^2 - 5', basis: '1,\\ \\sqrt{5}', d: 2 },
      ],
      rows: ['1', '\\sqrt{2}', '\\sqrt{3}', '\\sqrt{6}'], cols: ['1', '\\sqrt{5}'],
      cells: [['1', '\\sqrt{5}'], ['\\sqrt{2}', '\\sqrt{10}'], ['\\sqrt{3}', '\\sqrt{15}'], ['\\sqrt{6}', '\\sqrt{30}']],
      g: '\\sqrt{2} + \\sqrt{3} + \\sqrt{5}', mp: 'x^8 - 40x^6 + 352x^4 - 960x^2 + 576',
      svg: ['Q', 'Q(√2)', 'Q(√2, √3)', 'Q(√2, √3, √5)'],
    },
  ];

  MC.widget('tower', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let ei = cfg.ex || 0;
    let showPrim = !!cfg.prim;
    const seg = F.seg(TOWERS.map((t, i) => ({ value: i, label: t.label })), ei, (v) => {
      ei = v;
      draw();
    }, T.ex);
    const chk = F.check(T.prim, showPrim, (v) => {
      showPrim = v;
      draw();
    });
    fig.controls.append(seg.el, chk.el);
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.deg },
      { key: 'n', label: T.nb },
    ]);
    wrapReadout(fig);

    function draw() {
      const X = TOWERS[ei];
      // таблица этажей
      const head = H('tr', null, ...T.cols.map((c) => H('th', null, c)));
      const rows = [H('tr', null, H('td', null, tex('\\mathscr{Q}')), H('td', null, '—'), H('td', null, '—'), H('td', null, '—'), H('td', null, '—'))];
      for (const L of X.levels) {
        rows.push(H('tr', null, H('td', null, tex(L.field)), H('td', null, tex(L.add)), H('td', null, tex(L.mp)), H('td', null, tex(L.basis)), H('td', null, tex(String(L.d)))));
      }
      const t1 = H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, ...rows)));
      // таблица базиса
      const gh = H('tr', null, H('th', null, tex('\\alpha_i \\backslash \\beta_k')), ...X.cols.map((c) => H('th', null, tex(c))));
      const gr = X.rows.map((r, i) => H('tr', null, H('th', null, tex(r)), ...X.cells[i].map((c) => H('td', null, tex(c)))));
      const t2 = H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, gh), H('tbody', null, ...gr)));
      t2.style.marginTop = '10px';
      const cap = H('p', { class: 'fig-note' }, F.rich(T.grid));
      cap.style.margin = '10px 0 0';
      // схема башни
      const W = width(fig);
      const nL = X.levels.length;
      const box = H('div');
      const Hh = 64 * nL + 44;
      const pl = new MC.Plot(box, { width: W, height: Hh, x: [0, 10], y: [-0.45, nL + 0.45], margin: { l: 8, r: 8, t: 8, b: 8 }, label: T.aria0 });
      const x0 = W < 460 ? 1.4 : 1.2;
      for (let i = 1; i <= nL; i++) {
        pl.seg(x0, i - 1, x0, i, 'curve accent');
        pl.text(x0, i - 0.5, String(X.levels[i - 1].d), 'lbl', { dx: -8, dy: 5, anchor: 'end' });
      }
      for (let i = 0; i <= nL; i++) {
        pl.dot(x0, i, i === nL ? 'accent' : '', 5);
        pl.text(x0, i, X.svg[i], 'lbl', { dx: 12, dy: 5 });
      }
      const xb = W < 460 ? 8.6 : 7.2;
      pl.seg(xb, 0, xb, nL, 'curve warm');
      pl.seg(xb - 0.15, 0, xb, 0, 'curve warm');
      pl.seg(xb - 0.15, nL, xb, nL, 'curve warm');
      pl.text(xb, nL / 2, String(X.levels.reduce((a, L) => a * L.d, 1)), 'lbl', { dx: 8, dy: 5 });
      fig.plot.replaceChildren(box, t1, cap, t2);
      const n = X.levels.reduce((a, L) => a * L.d, 1);
      ro.set('d', X.levels.map((L) => L.d).join(' · ') + ' = ' + n);
      ro.set('n', String(X.rows.length * X.cols.length));
      setNote(fig.note, showPrim ? T.primLine(X.g, X.mp, n) : T.noPrim);
    }
    draw();
    onResize(draw);
  });

  /* -------------------- Рисунок 2: примитивный элемент -------------------- */
  const C = (re, im = 0) => ({ re, im });
  const S2 = Math.SQRT2;
  const S3 = Math.sqrt(3);
  const R3 = Math.cbrt(2);
  const PRIMS = [
    {
      label: '$\\alpha = \\sqrt{2},\\ \\beta = \\sqrt{3}$',
      al: [C(S2), C(-S2)], be: [C(S3), C(-S3)],
      M: 'M = \\left\\{0,\\ -\\frac{\\sqrt{6}}{3}\\right\\}',
      w: ['\\alpha_1 + c\\beta_2 = \\sqrt{2}', '\\alpha_2 + c\\beta_2'],
    },
    {
      label: '$\\alpha = 1 + \\sqrt{2},\\ \\beta = \\sqrt{2}$',
      al: [C(1 + S2), C(1 - S2)], be: [C(S2), C(-S2)],
      M: 'M = \\{0,\\ -1\\}',
      w: ['\\alpha_1 + c\\beta_2 = 1 + \\sqrt{2}', '\\alpha_2 + c\\beta_2 = 1'],
    },
    {
      label: '$\\alpha = \\sqrt{2},\\ \\beta = \\sqrt[3]{2}$',
      al: [C(S2), C(-S2)], be: [C(R3), C(-R3 / 2, (R3 * S3) / 2), C(-R3 / 2, (-R3 * S3) / 2)],
      M: 'M = \\left\\{0,\\ \\frac{-2\\sqrt{2}}{\\sqrt[3]{2}\\,(1 - \\varepsilon)},\\ \\frac{-2\\sqrt{2}}{\\sqrt[3]{2}\\,(1 - \\varepsilon^2)}\\right\\},\\ \\varepsilon^2 + \\varepsilon + 1 = 0',
      w: ['\\alpha_1 + c\\beta_k = \\sqrt{2}', '\\alpha_2 + c\\beta_k'],
    },
  ];
  function cfmt(z, d = 3) {
    const k = Math.pow(10, d);
    const re = Math.round(z.re * k) / k;
    const im = Math.round(z.im * k) / k;
    if (im === 0) return U.fmt(re, d);
    const imS = (Math.abs(im) === 1 ? '' : U.fmt(Math.abs(im), d)) + 'i';
    if (re === 0) return (im < 0 ? '−' : '') + imS;
    return U.fmt(re, d) + (im < 0 ? ' − ' : ' + ') + imS;
  }

  MC.widget('primitive', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let ei = cfg.ex || 0;
    let c = cfg.c !== undefined ? cfg.c : 1;
    const seg = F.seg(PRIMS.map((p, i) => ({ value: i, label: p.label })), ei, (v) => {
      ei = v;
      draw();
    }, T.ex);
    const sc = F.slider({ label: T.c, min: -3, max: 3, step: 0.25, value: c, fmt: (v) => U.fmt(v, 2), oninput: (v) => {
      c = v;
      draw();
    } });
    fig.controls.append(seg.el, sc.el);
    const ro = F.readout(fig.readout, [
      { key: 'c', label: T.c },
      { key: 'g', label: T.gam },
      { key: 's', label: T.st },
    ]);
    wrapReadout(fig);

    let plot = null;
    let key = '';
    function build() {
      const W = width(fig);
      if (String(W) === key && plot) return;
      key = String(W);
      fig.plot.replaceChildren();
      const box = H('div');
      fig.plot.append(box);
      const Hh = Math.round(Math.min(W * 0.62, 400));
      const xr = 7.5;
      const yr = (xr * Hh) / W;
      plot = new MC.Plot(box, { width: W, height: Hh, x: [-xr, xr], y: [-yr, yr], label: T.aria });
      plot.axes({ xLabel: 'Re', yLabel: 'Im' });
    }

    function draw() {
      build();
      const P = PRIMS[ei];
      const W = width(fig);
      const r = W < 460 ? 3.5 : 4.5;
      plot.clear();
      const pt = (i, k) => C(P.al[i].re + c * P.be[k].re, P.al[i].im + c * P.be[k].im);
      const g = pt(0, 0);
      let hit = -1;
      for (let i = 0; i < P.al.length; i++) {
        for (let k = 0; k < P.be.length; k++) {
          const z = pt(i, k);
          if (k === 0) {
            if (i > 0) plot.dot(z.re, z.im, '', r - 1);
            continue;
          }
          plot.dot(z.re, z.im, 'warm', r);
          if (Math.hypot(z.re - g.re, z.im - g.im) < 1e-9 && hit < 0) hit = i;
        }
      }
      plot.dot(g.re, g.im, 'accent', r + 1.5);
      plot.text(g.re, g.im + 0.45, 'γ', 'lbl');
      ro.set('c', U.fmt(c, 2));
      ro.set('g', cfmt(g));
      ro.set('s', hit < 0 ? T.ok : T.bad);
      setNote(fig.note, hit < 0 ? T.noteOk(P.M) : T.noteBad(P.M, P.w[hit]));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
