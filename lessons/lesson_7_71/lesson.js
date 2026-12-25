/* Урок 7.71 «Формальная производная полинома. Неприводимые кратные множители» (Куликов, гл. 14, § 4):
 * рисунок 1 «Повторная схема Горнера» — таблица делений полинома и частных на x − c по шагам (кнопки «Шаг»,
 *   «Заново»); остатки r_k — коэффициенты разложения по степеням x − c, и r_k = f^(k)(c)/k! (формула Тейлора);
 * рисунок 2 «Кратные корни: f и f′» — графики f и f′ для семейств x³ − 3x + s и x⁴ − 2x² + s; кратный корень —
 *   общий корень f и f′ (предложение 4.5), НОД(f, f′) ≠ 1 (следствие 4.4). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Повторная схема Горнера: разложение по степеням $x - c$',
      t2: 'Кратные корни: графики $f$ и $f\'$',
      aria1: 'График полинома f и суммы найденных членов его разложения по степеням x − c',
      aria2: 'Графики полинома f и его производной, корни f на оси абсцисс',
      poly: 'полином и $c$', fam: 'семейство', s: 'число $s$',
      step: 'Шаг', reset: 'Заново',
      k: 'шаг', r: 'остаток', check: 'проверка',
      g: '$\\text{НОД}(f, f\')$', roots: 'корни $f$ (кратность)', none: 'нет действительных',
      hStart: (f, c) => 'Исходные коэффициенты $f = ' + f + '$ (верхняя строка), $c = ' + c + '$. Нажмите «Шаг»: строка схемы Горнера делит полином на $x ' + (c[0] === '-' ? '+ ' + c.slice(1) : '- ' + c) + '$.',
      hStep: (k, r) => 'Строка ' + k + ': деление ' + (k === 1 ? '$f$' : 'частного $q_{' + (k - 1) + '}$') + ' на $x - c$; последняя клетка — остаток $r_{' + (k - 1) + '} = ' + r + '$ (синий), остальные — коэффициенты следующего частного.',
      hDone: (exp, chk) => 'Готово: $f = ' + exp + '$. Проверка формулой Тейлора: ' + chk + '.',
      rNote: (mult, g, two) => (mult ? (two ? 'Кратные корни (кольца): ' + mult + ' — общие корни' : 'Кратный корень (кольцо): ' + mult + ' — общий корень') + ' $f$ и $f\'$, поэтому $\\text{НОД}(f, f\') = ' + g + '$ (следствие 4.4, предложение 4.5). В кратном корне график касается оси.' : 'Общих корней у $f$ и $f\'$ нет: $\\text{НОД}(f, f\') = 1$, все корни простые — график пересекает ось. Подберите $s$, при котором корень $f$ попадёт на корень $f\'$.'),
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Repeated Horner scheme: expansion in powers of $x - c$',
      t2: 'Multiple roots: the graphs of $f$ and $f\'$',
      aria1: 'Graph of the polynomial f and of the sum of the terms of its expansion in powers of x − c found so far',
      aria2: 'Graphs of the polynomial f and its derivative, roots of f on the x-axis',
      poly: 'polynomial and $c$', fam: 'family', s: 'number $s$',
      step: 'Step', reset: 'Reset',
      k: 'step', r: 'remainder', check: 'check',
      g: '$\\gcd(f, f\')$', roots: 'roots of $f$ (multiplicity)', none: 'no real roots',
      hStart: (f, c) => 'Initial coefficients $f = ' + f + '$ (top row), $c = ' + c + '$. Press “Step”: a row of the Horner scheme divides the polynomial by $x ' + (c[0] === '-' ? '+ ' + c.slice(1) : '- ' + c) + '$.',
      hStep: (k, r) => 'Row ' + k + ': division of ' + (k === 1 ? '$f$' : 'the quotient $q_{' + (k - 1) + '}$') + ' by $x - c$; the last cell is the remainder $r_{' + (k - 1) + '} = ' + r + '$ (blue), the others are the coefficients of the next quotient.',
      hDone: (exp, chk) => 'Done: $f = ' + exp + '$. Check by Taylor’s formula: ' + chk + '.',
      rNote: (mult, g, two) => (mult ? (two ? 'Multiple roots (rings): ' + mult + ' are common roots' : 'Multiple root (ring): ' + mult + ' is a common root') + ' of $f$ and $f\'$, so $\\gcd(f, f\') = ' + g + '$ (Corollary 4.4, Proposition 4.5). At a multiple root the graph touches the axis.' : '$f$ and $f\'$ have no common roots: $\\gcd(f, f\') = 1$, all roots are simple and the graph crosses the axis. Find $s$ for which a root of $f$ lands on a root of $f\'$.'),
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Takroriy Gorner sxemasi: $x - c$ darajalari bo‘yicha yoyish',
      t2: 'Karrali ildizlar: $f$ va $f\'$ grafiklari',
      aria1: 'f polinom grafigi va uning x − c darajalari bo‘yicha yoyilmasining topilgan hadlari yig‘indisi',
      aria2: 'f polinom va uning hosilasi grafiklari, f ning ildizlari abssissa o‘qida',
      poly: 'polinom va $c$', fam: 'oila', s: '$s$ son',
      step: 'Qadam', reset: 'Qaytadan',
      k: 'qadam', r: 'qoldiq', check: 'tekshirish',
      g: '$\\text{EKUB}(f, f\')$', roots: '$f$ ildizlari (karralilik)', none: 'haqiqiy ildiz yo‘q',
      hStart: (f, c) => 'Boshlang‘ich koeffitsiyentlar $f = ' + f + '$ (yuqori satr), $c = ' + c + '$. «Qadam» tugmasini bosing: Gorner sxemasining satri polinomni $x ' + (c[0] === '-' ? '+ ' + c.slice(1) : '- ' + c) + '$ ga bo‘ladi.',
      hStep: (k, r) => k + '-satr: ' + (k === 1 ? '$f$ ' : '$q_{' + (k - 1) + '}$ bo‘linma') + 'ni $x - c$ ga bo‘lish; oxirgi katak — $r_{' + (k - 1) + '} = ' + r + '$ qoldiq (ko‘k), qolganlari — keyingi bo‘linma koeffitsiyentlari.',
      hDone: (exp, chk) => 'Tayyor: $f = ' + exp + '$. Teylor formulasi bilan tekshirish: ' + chk + '.',
      rNote: (mult, g, two) => (mult ? (two ? 'Karrali ildizlar (aylanachalar): ' + mult + ' — $f$ va $f\'$ ning umumiy ildizlari' : 'Karrali ildiz (aylanacha): ' + mult + ' — $f$ va $f\'$ ning umumiy ildizi') + ', shuning uchun $\\text{EKUB}(f, f\') = ' + g + '$ (4.4-natija, 4.5-tasdiq). Karrali ildizda grafik o‘qqa urinadi.' : '$f$ va $f\'$ ning umumiy ildizi yo‘q: $\\text{EKUB}(f, f\') = 1$, barcha ildizlar oddiy — grafik o‘qni kesib o‘tadi. $f$ ning ildizi $f\'$ ning ildiziga tushadigan $s$ ni toping.'),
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
  /** Целое число для табло и таблиц (минус «−»). */
  const num = (v) => (v < 0 ? '−' + Math.abs(v) : String(v));
  /** Полином по убывающим степеням (коэффициенты co[0] — старший) в TeX. */
  function polyTex(co, v) {
    const n = co.length - 1;
    let out = '';
    co.forEach((a, i) => {
      if (a === 0) return;
      const e = n - i;
      const abs = Math.abs(a);
      const coef = abs === 1 && e > 0 ? '' : String(abs);
      const pw = e === 0 ? '' : e === 1 ? v : v + '^{' + e + '}';
      const sign = a < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '';
      out += sign + coef + pw;
    });
    return out || '0';
  }
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = (k) => '⁽' + String(k).split('').map((d) => SUP[+d]).join('') + '⁾';
  const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
  /** k-я производная в точке c (коэффициенты по убывающим степеням). */
  function derivAt(co, k, c) {
    let a = co.slice();
    for (let j = 0; j < k; j++) {
      const n = a.length - 1;
      a = a.slice(0, n).map((x, i) => x * (n - i));
      if (!a.length) return 0;
    }
    return a.reduce((acc, x) => acc * c + x, 0);
  }

  /* ------------------- Рисунок 1: повторная схема Горнера ------------------- */
  const PRESETS = [
    { co: [1, 0, -3, 2], c: 1 },
    { co: [1, -5, 0, 3, 0, 0, -1], c: 1 },
    { co: [1, 4, -1, -29, -14, -1], c: 2 },
    { co: [1, 0, 3, -5, 1], c: -1 },
  ];

  MC.widget('taylor-horner', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.preset || 0;
    let shown = 0;
    const seg = F.seg(PRESETS.map((P, i) => ({ value: i, label: '$' + polyTex(P.co, 'x') + ',\\ c = ' + P.c + '$' })), pi, (v) => {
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
      { key: 'r', label: T.r },
      { key: 'v', label: T.check },
    ]);

    function rowsOf(co, c) {
      const rows = [];
      let cur = co.slice();
      while (cur.length > 1) {
        const b = [cur[0]];
        for (let i = 1; i < cur.length; i++) b.push(c * b[i - 1] + cur[i]);
        rows.push(b);
        cur = b.slice(0, -1);
      }
      return rows;
    }

    function draw() {
      const P = PRESETS[pi];
      const n = P.co.length - 1;
      const rows = rowsOf(P.co, P.c);
      if (shown > n) shown = n;
      const td = (txt, cls) => H('td', cls ? { class: cls } : null, txt);
      const head = H('tr', null, H('th', null, ''), ...P.co.map((a) => H('th', null, num(a))));
      const body = [];
      for (let k = 0; k < shown; k++) {
        const r = rows[k];
        const cells = [td(k === 0 ? num(P.c) : '')];
        r.forEach((v, i) => {
          const isRem = i === r.length - 1;
          const isLead = k === n - 1 && i === 0;
          cells.push(td(num(v), isRem || isLead ? 'hl' : ''));
        });
        while (cells.length < n + 2) cells.push(td(''));
        body.push(H('tr', null, ...cells));
      }
      const table = H('table', { class: 'data horner' }, H('thead', null, head), H('tbody', null, ...body));
      const gbox = H('div', { class: 'horner-plot' });
      fig.plot.replaceChildren(H('div', { class: 'table-wrap' }, table), gbox);
      // график: f (цвет текста) и сумма уже найденных членов разложения по степеням x − c (синий)
      const W = width(fig);
      const ev = (co, x) => co.reduce((acc, a) => acc * x + a, 0);
      const xs = [P.c - 1.6, P.c + 1.6];
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 200; i++) {
        const v = ev(P.co, xs[0] + ((xs[1] - xs[0]) * i) / 200);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      const pad = 0.12 * (hi - lo || 1);
      const pl = new MC.Plot(gbox, { width: W, height: Math.round(Math.min(W * 0.5, 300)), x: xs, y: [lo - pad, hi + pad], label: T.aria1 });
      pl.axes({ xLabel: 'x', yLabel: 'y' });
      pl.fn((x) => ev(P.co, x), 'curve');
      if (shown > 0) {
        const rs = rows.slice(0, shown).map((row) => row[row.length - 1]);
        if (shown === n) rs.push(P.co[0]);
        pl.fn((x) => rs.reduce((acc, a, k) => acc + a * (x - P.c) ** k, 0), 'curve accent');
      }
      pl.dot(P.c, ev(P.co, P.c), 'accent', 5);
      fig.plot.querySelectorAll('td.hl').forEach((c) => {
        c.style.color = 'var(--accent)';
        c.style.fontWeight = '600';
      });

      ro.set('k', shown + ' / ' + n);
      const cTex = String(P.c);
      if (shown === 0) {
        ro.set('r', '—');
        ro.set('v', '—');
        setNote(fig.note, T.hStart(polyTex(P.co, 'x'), cTex));
      } else {
        const r = rows[shown - 1];
        const rk = r[r.length - 1];
        ro.set('r', 'r' + (shown - 1) + ' = ' + num(rk));
        const d = derivAt(P.co, shown - 1, P.c);
        const k1 = shown - 1;
        ro.set('v', (k1 === 0 ? 'f(c)' : 'f' + sup(k1) + '(c)/' + k1 + '!') + ' = ' + num(d / fact(k1)));
        if (shown === n) {
          const rs = rows.map((row) => row[row.length - 1]);
          rs.push(P.co[0]);
          const xc = P.c < 0 ? '(x + ' + -P.c + ')' : '(x - ' + P.c + ')';
          let exp = '';
          rs.forEach((a, k) => {
            if (a === 0) return;
            const abs = Math.abs(a);
            const pw = k === 0 ? '' : k === 1 ? xc : xc + '^{' + k + '}';
            const coef = abs === 1 && k > 0 ? '' : String(abs);
            exp += (a < 0 ? (exp ? ' - ' : '-') : exp ? ' + ' : '') + coef + pw;
          });
          const chk = rs.map((a, k) => '$f^{(' + k + ')}(' + P.c + ') = ' + derivAt(P.co, k, P.c) + ' = ' + k + '! \\cdot ' + (a < 0 ? '(' + a + ')' : a) + '$').join(', ');
          setNote(fig.note, T.hStep(shown, num(rk).replace('−', '-')) + ' ' + T.hDone(exp, chk));
        } else {
          setNote(fig.note, T.hStep(shown, num(rk).replace('−', '-')));
        }
      }
      bStep.disabled = shown >= n;
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: f и f′, кратные корни ------------------- */
  const FAM = [
    { label: '$x^3 - 3x + s$', f: (x, s) => x * x * x - 3 * x + s, d: (x) => 3 * x * x - 3, dRoots: [-1, 1], s: [-3, 3], y: [-6, 6], tex: (s) => 'x^3 - 3x' },
    { label: '$x^4 - 2x^2 + s$', f: (x, s) => x ** 4 - 2 * x * x + s, d: (x) => 4 * x ** 3 - 4 * x, dRoots: [-1, 0, 1], s: [-1.5, 1.5], y: [-2.5, 3.5], tex: (s) => 'x^4 - 2x^2' },
  ];

  MC.widget('root-mult', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let fi = cfg.family || 0;
    let s = cfg.s !== undefined ? cfg.s : 1;
    const sl = F.slider({ label: T.s, min: FAM[fi].s[0], max: FAM[fi].s[1], step: 0.25, value: s, fmt: (v) => U.fmt(v, 2), oninput: (v) => {
      s = v;
      draw();
    } });
    const seg = F.seg(FAM.map((P, i) => ({ value: i, label: P.label })), fi, (v) => {
      fi = v;
      sl.input.min = String(FAM[fi].s[0]);
      sl.input.max = String(FAM[fi].s[1]);
      s = U.clamp(s, FAM[fi].s[0], FAM[fi].s[1]);
      sl.set(s);
      key = '';
      draw();
    }, T.fam);
    fig.controls.append(seg.el, sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.g },
      { key: 'r', label: T.roots },
    ]);
    // длинный список корней переносится, а не обрезается многоточием
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });

    let plot = null;
    let key = '';
    function build() {
      const W = width(fig);
      const Hh = Math.round(Math.min(W * 0.62, 380));
      const k = W + ':' + fi;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: Hh, x: [-2.4, 2.4], y: FAM[fi].y, label: T.aria2 });
      plot.axes({ xLabel: 'x', yLabel: 'y' });
      return plot;
    }

    function draw() {
      const P = FAM[fi];
      const p = build();
      p.clear();
      p.fn((x) => P.d(x), 'curve warm');
      p.fn((x) => P.f(x, s), 'curve accent');
      // кратные корни: корни f', в которых f = 0 (s кратно 0,25 — вычисление точное)
      const mult = P.dRoots.filter((c) => Math.abs(P.f(c, s)) < 1e-12);
      // простые корни: смена знака f на сетке + бисекция
      const simple = [];
      const N = 2400;
      const a0 = -3;
      const b0 = 3;
      let xPrev = a0;
      let fPrev = P.f(xPrev, s);
      for (let i = 1; i <= N; i++) {
        const x = a0 + ((b0 - a0) * i) / N;
        const fx = P.f(x, s);
        if (fx === 0) {
          if (!mult.some((c) => Math.abs(c - x) < 1e-6)) simple.push(x);
        } else if (fPrev * fx < 0) {
          let lo = xPrev;
          let hi = x;
          for (let j = 0; j < 60; j++) {
            const m = (lo + hi) / 2;
            if (P.f(lo, s) * P.f(m, s) <= 0) hi = m;
            else lo = m;
          }
          const r = (lo + hi) / 2;
          if (!mult.some((c) => Math.abs(c - r) < 1e-6)) simple.push(r);
        }
        xPrev = x;
        fPrev = fx;
      }
      const small = width(fig) < 460;
      for (const c of P.dRoots) p.dot(c, 0, 'warm', small ? 3 : 3.5);
      for (const r of simple) p.dot(r, 0, 'accent', small ? 4.5 : 5.5);
      for (const c of mult) {
        p.dot(c, 0, 'hollow', small ? 9 : 11);
        p.dot(c, 0, 'accent', small ? 4.5 : 5.5);
      }
      // подписи кривых — в самой правой точке, где кривая ещё внутри области
      const [y0, y1] = P.y;
      const lab = (g, txt, cls, dy) => {
        for (let x = 2.3; x > 0.2; x -= 0.01) {
          const v = g(x);
          if (v > y0 + 0.08 * (y1 - y0) && v < y1 - 0.08 * (y1 - y0)) {
            p.text(x, v, txt, cls, { dx: 8, dy });
            return;
          }
        }
      };
      lab((x) => P.f(x, s), 'f', 'lbl accent', 4);
      lab(P.d, 'f′', 'lbl warm', 14);

      const fmtR = (v) => U.fmt(Math.round(v * 1000) / 1000, 3);
      const all = simple.map((r) => ({ r, m: 1 })).concat(mult.map((c) => ({ r: c, m: 2 }))).sort((u, v) => u.r - v.r);
      ro.set('r', all.length ? all.map((o) => fmtR(o.r) + ' (' + o.m + ')').join('; ') : T.none);
      const lin = (c) => (c === 0 ? 'x' : c < 0 ? 'x + ' + -c : 'x - ' + c);
      let gTex = '1';
      if (mult.length === 1) gTex = lin(mult[0]);
      else if (mult.length === 2) gTex = 'x^2 - 1';
      ro.set('g', gTex.replace(/ - /g, ' − ').replace('^2', '²'));
      setNote(fig.note, T.rNote(mult.map((c) => '$' + U.fmt(c, 0) + '$').join(', '), gTex, mult.length > 1));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
