/* Урок 7.55 «Алгоритм Евклида и конечные цепные дроби» (Куликов, гл. 11, § 3):
 * рисунок 1 «Алгоритм Евклида как нарезка прямоугольника» — прямоугольник a × b режется на квадраты,
 *   каждый шаг — одна строка цепочки (2): r_{k−2} = r_{k−1}·a_{k−1} + r_k; последний квадрат — нод(a, b);
 * рисунок 2 «Подходящие дроби» — схема Куликова (a_k, P_k, Q_k) и отклонения A_k − x, умноженные на Q_kQ_{k+1}
 *   (по следствию 3.5 они по модулю меньше 1 и чередуют знак). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Алгоритм Евклида: прямоугольник $a \\times b$ режется на квадраты',
      t2: 'Подходящие дроби $A_k = P_k/Q_k$ подходят к числу $x$ то снизу, то сверху',
      aria1: 'Прямоугольник, от которого по шагам отрезаются квадраты со стороной, равной меньшей стороне',
      aria2: 'Отклонения подходящих дробей от числа, умноженные на произведение соседних знаменателей',
      pair: 'пара $(a, b)$', number: 'число $x$', upto: 'показать до $k$',
      step: 'Шаг', reset: 'Заново',
      eq: 'равенство', quot: 'частные $a_0, a_1, \\ldots$', gcd: '$\\text{нод}(a, b)$',
      frac: '$P_k/Q_k$', dev: '$A_k - x$', bound: '$1/(Q_kQ_{k+1})$',
      start: (a, b) => 'Исходный прямоугольник $' + a + ' \\times ' + b + '$. Нажмите «Шаг»: от него отрежутся квадраты со стороной $' + b + '$.',
      did: (r0, r1, q, r2) => 'Отрезано квадратов $' + r1 + ' \\times ' + r1 + '$: ' + q + '. Равенство $' + r0 + ' = ' + r1 + ' \\cdot ' + q + ' + ' + r2 + '$; остался прямоугольник $' + r1 + ' \\times ' + r2 + '$, и $\\text{нод}$ у него тот же (предложение 3.1).',
      done: (a, b, g) => 'Остаток $0$: последний квадрат $' + g + ' \\times ' + g + '$ укладывается без остатка, поэтому $\\text{нод}(' + a + ', ' + b + ') = ' + g + '$ — последний ненулевой остаток.',
      rowA: '$a_k$', rowP: '$P_k$', rowQ: '$Q_k$',
      cfNote: (cf, irr, k, p, q, last) => 'Цепная дробь: $x = |' + cf + '|$' + irr + '. Показаны $A_0, \\ldots, A_{' + k + '}$; последняя $A_{' + k + '} = ' + p + '/' + q + '$' + (last ? ' — это само число $x$, отклонение $0$.' : '. Синие точки (чётные $k$) ниже нуля, оранжевые (нечётные) выше, все — не дальше пунктиров $\\pm 1$.'),
      irr: ' (цепная дробь бесконечна, показано начало)',
      yes: 'да',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The Euclidean algorithm: an $a \\times b$ rectangle is cut into squares',
      t2: 'Convergents $A_k = P_k/Q_k$ approach $x$ alternately from below and above',
      aria1: 'A rectangle from which squares with side equal to the shorter side are cut off step by step',
      aria2: 'Deviations of the convergents from the number, multiplied by the product of adjacent denominators',
      pair: 'pair $(a, b)$', number: 'number $x$', upto: 'show up to $k$',
      step: 'Step', reset: 'Reset',
      eq: 'equality', quot: 'quotients $a_0, a_1, \\ldots$', gcd: '$\\gcd(a, b)$',
      frac: '$P_k/Q_k$', dev: '$A_k - x$', bound: '$1/(Q_kQ_{k+1})$',
      start: (a, b) => 'The initial rectangle $' + a + ' \\times ' + b + '$. Press “Step”: squares of side $' + b + '$ will be cut off.',
      did: (r0, r1, q, r2) => 'Squares $' + r1 + ' \\times ' + r1 + '$ cut off: ' + q + '. Equality $' + r0 + ' = ' + r1 + ' \\cdot ' + q + ' + ' + r2 + '$; a $' + r1 + ' \\times ' + r2 + '$ rectangle remains, with the same gcd (Proposition 3.1).',
      done: (a, b, g) => 'Remainder $0$: the last $' + g + ' \\times ' + g + '$ square fits exactly, so $\\gcd(' + a + ', ' + b + ') = ' + g + '$, the last nonzero remainder.',
      rowA: '$a_k$', rowP: '$P_k$', rowQ: '$Q_k$',
      cfNote: (cf, irr, k, p, q, last) => 'Continued fraction: $x = |' + cf + '|$' + irr + '. Shown are $A_0, \\ldots, A_{' + k + '}$; the last one is $A_{' + k + '} = ' + p + '/' + q + '$' + (last ? ', the number $x$ itself, deviation $0$.' : '. Blue dots (even $k$) lie below zero, orange ones (odd $k$) above, none beyond the dashed lines $\\pm 1$.'),
      irr: ' (the continued fraction is infinite; its beginning is shown)',
      yes: 'yes',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Yevklid algoritmi: $a \\times b$ to‘g‘ri to‘rtburchak kvadratlarga kesiladi',
      t2: '$A_k = P_k/Q_k$ munosib kasrlar $x$ songa navbat bilan pastdan va yuqoridan yaqinlashadi',
      aria1: 'Qisqa tomoniga teng tomonli kvadratlar qadam-baqadam kesib olinadigan to‘g‘ri to‘rtburchak',
      aria2: 'Munosib kasrlarning sondan chetlanishlari, qo‘shni maxrajlar ko‘paytmasiga ko‘paytirilgan',
      pair: '$(a, b)$ juft', number: '$x$ soni', upto: '$k$ gacha ko‘rsatish',
      step: 'Qadam', reset: 'Qaytadan',
      eq: 'tenglik', quot: '$a_0, a_1, \\ldots$ bo‘linmalar', gcd: '$\\text{ekub}(a, b)$',
      frac: '$P_k/Q_k$', dev: '$A_k - x$', bound: '$1/(Q_kQ_{k+1})$',
      start: (a, b) => 'Boshlang‘ich to‘g‘ri to‘rtburchak $' + a + ' \\times ' + b + '$. «Qadam» tugmasini bosing: undan tomoni $' + b + '$ bo‘lgan kvadratlar kesib olinadi.',
      did: (r0, r1, q, r2) => '$' + r1 + ' \\times ' + r1 + '$ kvadratlar kesildi: ' + q + ' ta. Tenglik $' + r0 + ' = ' + r1 + ' \\cdot ' + q + ' + ' + r2 + '$; $' + r1 + ' \\times ' + r2 + '$ to‘g‘ri to‘rtburchak qoldi, uning $\\text{ekub}$ i o‘sha (3.1-tasdiq).',
      done: (a, b, g) => 'Qoldiq $0$: oxirgi $' + g + ' \\times ' + g + '$ kvadrat qoldiqsiz joylashadi, shuning uchun $\\text{ekub}(' + a + ', ' + b + ') = ' + g + '$ — oxirgi noldan farqli qoldiq.',
      rowA: '$a_k$', rowP: '$P_k$', rowQ: '$Q_k$',
      cfNote: (cf, irr, k, p, q, last) => 'Zanjir kasr: $x = |' + cf + '|$' + irr + '. $A_0, \\ldots, A_{' + k + '}$ ko‘rsatilgan; oxirgisi $A_{' + k + '} = ' + p + '/' + q + '$' + (last ? ' — bu $x$ sonning o‘zi, chetlanish $0$.' : '. Ko‘k nuqtalar (juft $k$) noldan pastda, to‘q sariqlari (toq $k$) yuqorida, hammasi $\\pm 1$ punktirlardan nariga chiqmaydi.'),
      irr: ' (zanjir kasr cheksiz, boshlanishi ko‘rsatilgan)',
      yes: 'ha',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  /** Малые числа — «−2,67·10⁻⁷», остальные — через MC.util.fmt. */
  function sci(v) {
    if (v === 0) return '0';
    if (Math.abs(v) >= 1e-3) return U.fmt(v, 5);
    const [m, e] = v.toExponential(2).split('e');
    return U.fmt(Number(m), 2) + '·10' + String(Number(e)).split('').map((c) => SUP[c]).join('');
  }
  const big = (n) => (Math.abs(n) >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') : String(n));

  /** Шаги алгоритма Евклида для a ≥ b ≥ 1: [{r0, r1, q, r2}]. */
  function euclid(a, b) {
    const out = [];
    while (b) {
      const q = Math.floor(a / b);
      out.push({ r0: a, r1: b, q, r2: a - b * q });
      [a, b] = [b, a - b * q];
    }
    return out;
  }

  /* ------------------- Рисунок 1: нарезка прямоугольника ------------------- */
  const PAIRS = [[1071, 462], [549, 387], [126, 37], [89, 55], [1920, 1080]];

  MC.widget('euclid-squares', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let idx = Math.max(0, PAIRS.findIndex((p) => p[0] === cfg.a && p[1] === cfg.b));
    let shown = 0;
    const seg = F.seg(PAIRS.map((p, i) => ({ value: i, label: '$' + p[0] + ' \\times ' + p[1] + '$' })), idx, (v) => {
      idx = v;
      shown = 0;
      draw();
    }, T.pair.replace(/\$/g, ''));
    const bStep = F.button(null, T.step, () => {
      const n = euclid(...PAIRS[idx]).length;
      if (shown < n) shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(MC.h('div', { class: 'ctl' }, F.rich(T.pair), seg.el), MC.h('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'eq', label: T.eq },
      { key: 'q', label: T.quot },
      { key: 'g', label: T.gcd },
    ]);

    let plot = null;
    let key = '';
    function build(a, b) {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const k = W + ':' + a + ':' + b;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      const H = Math.round(U.clamp((W - 16) * (b / a), 120, 460) + 16);
      plot = new MC.Plot(fig.plot, { width: W, height: H, x: [0, a], y: [0, b], equal: true, label: T.aria1, margin: { l: 8, r: 8, t: 8, b: 8 } });
      return plot;
    }

    function draw() {
      const [a, b] = PAIRS[idx];
      const steps = euclid(a, b);
      const p = build(a, b);
      p.clear();
      const pxPerUnit = (p.px[1] - p.px[0]) / (p.xd[1] - p.xd[0]);
      // оставшийся прямоугольник: левый нижний угол (x, y), ширина w, высота h
      let x = 0;
      let y = 0;
      let w = a;
      let h = b;
      for (let i = 0; i < shown; i++) {
        const s = Math.min(w, h);
        const cls = i % 2 === 0 ? 'accent' : 'warm';
        const q = steps[i].q;
        for (let j = 0; j < q; j++) {
          const sx = w >= h ? x + j * s : x;
          const sy = w >= h ? y : y + h - (j + 1) * s;
          const sq = [[sx, sy], [sx + s, sy], [sx + s, sy + s], [sx, sy + s]];
          if (cls === 'accent') p.polygon(sq, 'poly');
          else {
            p.polygon(sq, 'area warm');
            p.path(sq.concat([sq[0]]), 'curve warm thin');
          }
          if (j === 0 && s * pxPerUnit > 34) p.text(sx + s / 2, sy + s / 2, String(s), 'lbl ' + (cls === 'accent' ? 'accent' : 'warm'), { anchor: 'middle', dy: 5 });
        }
        if (w >= h) {
          x += q * s;
          w -= q * s;
        } else {
          h -= q * s;
        }
      }
      p.path([[0, 0], [a, 0], [a, b], [0, b], [0, 0]], 'curve thin');
      if (w > 0 && h > 0) p.path([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], 'curve dash thin');
      const qs = steps.slice(0, shown).map((s) => s.q);
      ro.set('q', qs.length ? qs.join(', ') : '—');
      const g = steps[steps.length - 1].r1;
      if (shown === 0) {
        ro.set('eq', '—');
        ro.set('g', '?');
        setNote(fig.note, T.start(a, b));
      } else {
        const st = steps[shown - 1];
        ro.set('eq', st.r0 + ' = ' + st.r1 + '·' + st.q + ' + ' + st.r2);
        if (shown === steps.length) {
          ro.set('g', String(g));
          setNote(fig.note, T.done(a, b, g));
        } else {
          ro.set('g', '?');
          setNote(fig.note, T.did(st.r0, st.r1, st.q, st.r2));
        }
      }
      bStep.disabled = shown >= steps.length;
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });

  /* ------------------- Рисунок 2: подходящие дроби ------------------- */
  // Рациональные числа — точно (алгоритм Евклида); π и e — начало их бесконечных цепных дробей.
  const NUMS = [
    { key: '126/37', label: '$\\frac{126}{37}$', p: 126, q: 37 },
    { key: '248/113', label: '$\\frac{248}{113}$', p: 248, q: 113 },
    { key: '43/30', label: '$\\frac{43}{30}$', p: 43, q: 30 },
    { key: '7857/9153', label: '$\\frac{7857}{9153}$', p: 7857, q: 9153 },
    { key: 'pi', label: '$\\pi$', x: Math.PI, cf: [3, 7, 15, 1, 292, 1, 1], tex: '\\pi' },
    { key: 'e', label: '$\\mathrm{e}$', x: Math.E, cf: [2, 1, 2, 1, 1, 4, 1, 1, 6], tex: '\\mathrm{e}' },
  ];
  function cfOf(item) {
    if (item.cf) return { cf: item.cf, x: item.x, exact: false };
    const cf = euclid(item.p, item.q).map((s) => s.q);
    return { cf, x: item.p / item.q, exact: true };
  }
  function convergents(cf) {
    const P = [1];
    const Q = [0];
    let p1 = 1, p0 = 0, q1 = 0, q0 = 1; // P_{k−1}, P_{k−2}, Q_{k−1}, Q_{k−2}
    const out = [];
    for (const a of cf) {
      const p = a * p1 + p0;
      const q = a * q1 + q0;
      out.push({ a, p, q });
      [p0, p1, q0, q1] = [p1, p, q1, q];
    }
    return { P, Q, list: out };
  }

  MC.widget('convergents', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let idx = Math.max(0, NUMS.findIndex((n) => n.key === cfg.x));
    let upto = null;
    const seg = F.seg(NUMS.map((n, i) => ({ value: i, label: n.label })), idx, (v) => {
      idx = v;
      upto = null;
      rebuildSlider();
      draw();
    }, T.number.replace(/\$/g, ''));
    const sBox = MC.h('div', { class: 'ctl-wrap' });
    let sK = null;
    function rebuildSlider() {
      const c = cfOf(NUMS[idx]);
      const n = c.cf.length - (c.exact ? 1 : 2);
      sK = F.slider({ label: T.upto, min: 0, max: n, step: 1, value: upto === null ? n : upto, fmt: (v) => String(Math.round(v)), oninput: (v) => {
        upto = Math.round(v);
        draw();
      } });
      sBox.replaceChildren(sK.el);
    }
    rebuildSlider();
    fig.controls.append(MC.h('div', { class: 'ctl' }, F.rich(T.number), seg.el), sBox);
    const ro = F.readout(fig.readout, [
      { key: 'f', label: T.frac },
      { key: 'd', label: T.dev },
      { key: 'b', label: T.bound },
    ]);
    const svgHost = MC.h('div');
    const tblHost = MC.h('div', { class: 'table-wrap' });
    fig.plot.append(svgHost, tblHost);

    let plot = null;
    let key = '';
    function build(n) {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const k = W + ':' + n;
      if (k === key && plot) return plot;
      key = k;
      svgHost.replaceChildren();
      plot = new MC.Plot(svgHost, { width: W, height: Math.round(W < 500 ? 240 : 280), x: [-0.6, n + 0.6], y: [-1.25, 1.25], label: T.aria2, margin: { l: 40, r: 12, t: 12, b: 28 } });
      return plot;
    }

    function draw() {
      const item = NUMS[idx];
      const { cf, x, exact } = cfOf(item);
      const n = cf.length - (exact ? 1 : 2); // у π и e последний элемент нужен только для Q_{k+1}
      const k = upto === null ? n : Math.min(upto, n);
      const { list } = convergents(cf);
      const p = build(n);
      p.clear();
      p.axes({ xTicks: Array.from({ length: n + 1 }, (_, i) => i), yTicks: [-1, 0, 1], zero: true });
      p.seg(-0.6, 1, n + 0.6, 1, 'guide');
      p.seg(-0.6, -1, n + 0.6, -1, 'guide');
      const pts = [];
      for (let i = 0; i <= k; i++) {
        const A = list[i].p / list[i].q;
        let y = 0;
        if (!(exact && i === n)) y = (A - x) * list[i].q * list[i + 1].q;
        pts.push([i, y]);
      }
      p.path(pts, 'curve faint thin');
      pts.forEach(([i, y]) => {
        p.seg(i, 0, i, y, 'leg');
        p.dot(i, y, i % 2 === 0 ? 'accent' : 'warm', 6);
      });
      // таблица-схема Куликова
      const H = MC.h;
      const row = (lab, first, vals) => H('tr', null, H('th', null, F.rich(lab)), H('td', null, first), ...vals.slice(0, n + 1).map((v) => H('td', null, v)));
      // min-width 0: таблица короткой дроби помещается в 390 px; длинная (π, e) прокручивается внутри .table-wrap
      const tbl = H('table', { class: 'data', style: { minWidth: '0' } },
        row(T.rowA, '', list.map((c) => String(c.a))),
        row(T.rowP, '1', list.map((c) => big(c.p))),
        row(T.rowQ, '0', list.map((c) => big(c.q))));
      tblHost.replaceChildren(tbl);
      const last = list[k];
      const A = last.p / last.q;
      ro.set('f', big(last.p) + '/' + big(last.q));
      ro.set('d', exact && k === n ? '0' : sci(A - x));
      ro.set('b', list[k + 1] ? sci(1 / (last.q * list[k + 1].q)) : '—');
      const cfStr = cf[0] + ';\\ ' + cf.slice(1, n + 1).join(', ') + (exact ? '' : ', \\ldots');
      setNote(fig.note, T.cfNote(cfStr, exact ? '' : T.irr, k, last.p, last.q, exact && k === n));
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });
})();
