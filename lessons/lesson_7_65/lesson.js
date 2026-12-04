/* Урок 7.65 «Поле частных области целостности» (Куликов, гл. 13, § 2):
 * рисунок 1 «Пары ⟨a, b⟩ на решётке» — пара ⟨a, b⟩ кольца Z — точка (b, a); сравнимые пары (ad = bc) лежат
 *   на одной прямой через начало координат, класс [a, b] — все точки этой прямой (ось b = 0 исключена);
 * рисунок 2 «Операции не зависят от представителей» — для классов [a, b], [c, d] берутся представители
 *   ⟨ka, kb⟩, ⟨mc, md⟩; все результаты ⊕ (или ⊙) лежат на одной прямой — одном классе (конгруэнция). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const fp = (x) => (x < 0 ? '(' + U.fmt(x) + ')' : U.fmt(x));
  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Пары $\\langle a, b\\rangle$ на решётке: класс $[a, b]$ — прямая через начало координат',
      t2: 'Сумма и произведение классов не зависят от выбора представителей',
      aria1: 'Точки решётки (b, a) с b ≠ 0; прямая через начало координат и точку первой пары; точка второй пары',
      aria2: 'Результаты операции для всех выбранных представителей: точки (знаменатель, числитель) на одной прямой',
      p1a: 'числитель $a$', p1b: 'знаменатель $b$', p2c: 'числитель $c$', p2d: 'знаменатель $d$',
      reduce: 'Сократить', twice: 'Умножить на −2',
      ad: '$ad$', bc: '$bc$', same: 'сравнимы?', cls: 'класс $[a, b]$', yes: 'да', no: 'нет',
      bad: (a) => 'Пара $\\langle ' + a + ', 0\\rangle$ не лежит в $K \\times K^*$: знаменатель должен быть ненулевым.',
      bad2: 'Вторая пара не лежит в $K \\times K^*$: $d = 0$.',
      eqv: (a, b, c, d, n) => '$\\langle ' + U.fmt(a) + ', ' + U.fmt(b) + '\\rangle \\equiv \\langle ' + U.fmt(c) + ', ' + U.fmt(d) + '\\rangle$: $' + U.fmt(a) + ' \\cdot ' + fp(d) + ' = ' + U.fmt(b) + ' \\cdot ' + fp(c) + '$. Обе точки на синей прямой. Пар на ней в окне: ' + n + ', и все они представляют один класс.',
      neq: (a, b, c, d) => '$\\langle ' + U.fmt(a) + ', ' + U.fmt(b) + '\\rangle \\not\\equiv \\langle ' + U.fmt(c) + ', ' + U.fmt(d) + '\\rangle$: $' + U.fmt(a) + ' \\cdot ' + fp(d) + ' \\neq ' + U.fmt(b) + ' \\cdot ' + fp(c) + '$, оранжевая точка не на синей прямой.',
      op: 'операция', add: '$\\oplus$', mul: '$\\odot$',
      fa: 'числитель $a$', fb: 'знаменатель $b$', fc: 'числитель $c$', fd: 'знаменатель $d$',
      k: 'множитель $k$', m: 'множитель $m$',
      reps: 'представители', res: 'результат', rcls: 'класс',
      ops: (rep1, rep2, sym, r, cl, n) => '$' + rep1 + ' ' + sym + ' ' + rep2 + ' = ' + r + '$. Все ' + n + ' вариантов представителей ($k, m = \\pm 1, \\pm 2, \\pm 3$) дают точки одной прямой — класс $' + cl + '$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Pairs $\\langle a, b\\rangle$ on the lattice: the class $[a, b]$ is a line through the origin',
      t2: 'Sums and products of classes do not depend on the choice of representatives',
      aria1: 'Lattice points (b, a) with b ≠ 0; the line through the origin and the first pair; the point of the second pair',
      aria2: 'Results of the operation for all chosen representatives: points (denominator, numerator) on one line',
      p1a: 'numerator $a$', p1b: 'denominator $b$', p2c: 'numerator $c$', p2d: 'denominator $d$',
      reduce: 'Reduce', twice: 'Multiply by −2',
      ad: '$ad$', bc: '$bc$', same: 'equivalent?', cls: 'class $[a, b]$', yes: 'yes', no: 'no',
      bad: (a) => 'The pair $\\langle ' + a + ', 0\\rangle$ is not in $K \\times K^*$: the denominator must be nonzero.',
      bad2: 'The second pair is not in $K \\times K^*$: $d = 0$.',
      eqv: (a, b, c, d, n) => '$\\langle ' + U.fmt(a) + ', ' + U.fmt(b) + '\\rangle \\equiv \\langle ' + U.fmt(c) + ', ' + U.fmt(d) + '\\rangle$: $' + U.fmt(a) + ' \\cdot ' + fp(d) + ' = ' + U.fmt(b) + ' \\cdot ' + fp(c) + '$. Both points lie on the blue line; it holds ' + n + ' pairs in the window, all representing one class.',
      neq: (a, b, c, d) => '$\\langle ' + U.fmt(a) + ', ' + U.fmt(b) + '\\rangle \\not\\equiv \\langle ' + U.fmt(c) + ', ' + U.fmt(d) + '\\rangle$: $' + U.fmt(a) + ' \\cdot ' + fp(d) + ' \\neq ' + U.fmt(b) + ' \\cdot ' + fp(c) + '$, the orange point is off the blue line.',
      op: 'operation', add: '$\\oplus$', mul: '$\\odot$',
      fa: 'numerator $a$', fb: 'denominator $b$', fc: 'numerator $c$', fd: 'denominator $d$',
      k: 'multiplier $k$', m: 'multiplier $m$',
      reps: 'representatives', res: 'result', rcls: 'class',
      ops: (rep1, rep2, sym, r, cl, n) => '$' + rep1 + ' ' + sym + ' ' + rep2 + ' = ' + r + '$. All ' + n + ' choices of representatives ($k, m = \\pm 1, \\pm 2, \\pm 3$) give points of one line, the class $' + cl + '$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Panjaradagi $\\langle a, b\\rangle$ juftlar: $[a, b]$ sinf — koordinatalar boshidan o‘tuvchi to‘g‘ri chiziq',
      t2: 'Sinflarning yig‘indisi va ko‘paytmasi vakillarni tanlashga bog‘liq emas',
      aria1: 'b ≠ 0 bo‘lgan (b, a) panjara nuqtalari; koordinatalar boshi va birinchi juft orqali o‘tuvchi to‘g‘ri chiziq; ikkinchi juft nuqtasi',
      aria2: 'Tanlangan barcha vakillar uchun amal natijalari: bitta to‘g‘ri chiziqdagi (maxraj, surat) nuqtalar',
      p1a: '$a$ surat', p1b: '$b$ maxraj', p2c: '$c$ surat', p2d: '$d$ maxraj',
      reduce: 'Qisqartirish', twice: '−2 ga ko‘paytirish',
      ad: '$ad$', bc: '$bc$', same: 'taqqoslanadimi?', cls: '$[a, b]$ sinf', yes: 'ha', no: 'yo‘q',
      bad: (a) => '$\\langle ' + a + ', 0\\rangle$ jufti $K \\times K^*$ ga tegishli emas: maxraj noldan farqli bo‘lishi kerak.',
      bad2: 'Ikkinchi juft $K \\times K^*$ ga tegishli emas: $d = 0$.',
      eqv: (a, b, c, d, n) => '$\\langle ' + U.fmt(a) + ', ' + U.fmt(b) + '\\rangle \\equiv \\langle ' + U.fmt(c) + ', ' + U.fmt(d) + '\\rangle$: $' + U.fmt(a) + ' \\cdot ' + fp(d) + ' = ' + U.fmt(b) + ' \\cdot ' + fp(c) + '$. Ikkala nuqta ko‘k to‘g‘ri chiziqda; oynada unda ' + n + ' ta juft bor — barchasi bitta sinfni ifodalaydi.',
      neq: (a, b, c, d) => '$\\langle ' + U.fmt(a) + ', ' + U.fmt(b) + '\\rangle \\not\\equiv \\langle ' + U.fmt(c) + ', ' + U.fmt(d) + '\\rangle$: $' + U.fmt(a) + ' \\cdot ' + fp(d) + ' \\neq ' + U.fmt(b) + ' \\cdot ' + fp(c) + '$, to‘q sariq nuqta ko‘k chiziqda emas.',
      op: 'amal', add: '$\\oplus$', mul: '$\\odot$',
      fa: '$a$ surat', fb: '$b$ maxraj', fc: '$c$ surat', fd: '$d$ maxraj',
      k: '$k$ ko‘paytuvchi', m: '$m$ ko‘paytuvchi',
      reps: 'vakillar', res: 'natija', rcls: 'sinf',
      ops: (rep1, rep2, sym, r, cl, n) => '$' + rep1 + ' ' + sym + ' ' + rep2 + ' = ' + r + '$. Vakillarning barcha ' + n + ' varianti ($k, m = \\pm 1, \\pm 2, \\pm 3$) bitta to‘g‘ri chiziq nuqtalarini — $' + cl + '$ sinfni beradi.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const gcd = (x, y) => {
    x = Math.abs(x);
    y = Math.abs(y);
    while (y) [x, y] = [y, x % y];
    return x;
  };
  /** Несократимый представитель с положительным знаменателем. */
  const reduce = (a, b) => {
    const g = gcd(a, b) || 1;
    const s = b < 0 ? -1 : 1;
    return [(s * a) / g, (s * b) / g];
  };
  const n = (v) => U.fmt(v); // минус — «−»
  const pair = (a, b) => '\\langle ' + n(a) + ', ' + n(b) + '\\rangle';
  const cls = (a, b) => '[' + n(a) + ', ' + n(b) + ']';
  const intSlider = (label, min, max, value, oninput) =>
    F.slider({ label, min, max, step: 1, value, fmt: (v) => n(Math.round(v)), oninput: (v) => oninput(Math.round(v)) });

  function onResize(draw) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  }

  /* ------------------- Рисунок 1: пары на решётке ------------------- */
  MC.widget('pair-lattice', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const R = 6;
    let a = cfg.a !== undefined ? cfg.a : 1;
    let b = cfg.b !== undefined ? cfg.b : 2;
    let c = cfg.c !== undefined ? cfg.c : -2;
    let d = cfg.d !== undefined ? cfg.d : -4;
    const sa = intSlider(T.p1a, -R, R, a, (v) => ((a = v), draw()));
    const sb = intSlider(T.p1b, -R, R, b, (v) => ((b = v), draw()));
    const sc = intSlider(T.p2c, -R, R, c, (v) => ((c = v), draw()));
    const sd = intSlider(T.p2d, -R, R, d, (v) => ((d = v), draw()));
    const bRed = F.button(null, T.reduce, () => {
      if (b === 0) return;
      [c, d] = reduce(a, b);
      sc.set(c);
      sd.set(d);
      draw();
    });
    const bTw = F.button(null, T.twice, () => {
      if (b === 0 || Math.abs(2 * a) > R || Math.abs(2 * b) > R) return;
      c = -2 * a;
      d = -2 * b;
      sc.set(c);
      sd.set(d);
      draw();
    });
    fig.controls.append(sa.el, sb.el, sc.el, sd.el, H('div', { class: 'ctl' }, bRed, bTw));
    const ro = F.readout(fig.readout, [
      { key: 'ad', label: T.ad },
      { key: 'bc', label: T.bc },
      { key: 'same', label: T.same },
      { key: 'cls', label: T.cls },
    ]);

    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 520), 300, 560);
      if (String(W) === key && plot) return plot;
      key = String(W);
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: W, x: [-R - 0.7, R + 0.7], y: [-R - 0.7, R + 0.7], equal: true, label: T.aria1, margin: { l: 30, r: 10, t: 10, b: 26 } });
      return plot;
    }

    function draw() {
      const P = build();
      P.clear();
      P.axes({ xTicks: [-6, -4, -2, 2, 4, 6], yTicks: [-6, -4, -2, 2, 4, 6], xLabel: 'b', yLabel: 'a' });
      const small = P.W < 380;
      P.seg(0, -R - 0.7, 0, R + 0.7, 'dash', 'main');
      const ok1 = b !== 0;
      let cnt = 0;
      if (ok1) {
        // прямая через (0, 0) и (b, a)
        const t = (R + 0.7) / Math.max(Math.abs(a), Math.abs(b));
        P.seg(-b * t, -a * t, b * t, a * t, 'curve accent', 'main');
      }
      for (let x = -R; x <= R; x++) {
        if (x === 0) continue;
        for (let y = -R; y <= R; y++) {
          const on = ok1 && a * x === b * y;
          if (on) cnt++;
          P.dot(x, y, on ? 'accent' : 'hollow', on ? (small ? 3.5 : 4.5) : (small ? 1.8 : 2.4));
        }
      }
      P.dot(0, 0, 'hollow', small ? 3 : 4);
      if (ok1) P.dot(b, a, 'accent', small ? 6 : 7);
      if (d !== 0) P.dot(d, c, 'warm', small ? 5 : 6);
      if (!ok1) {
        ro.set('ad', '—');
        ro.set('bc', '—');
        ro.set('same', '—');
        ro.set('cls', '—');
        setNote(fig.note, T.bad(n(a)));
        return;
      }
      ro.set('ad', n(a * d));
      ro.set('bc', n(b * c));
      const [ra, rb] = reduce(a, b);
      ro.set('cls', '[' + n(ra) + ', ' + n(rb) + ']', 'accent');
      if (d === 0) {
        ro.set('same', '—');
        setNote(fig.note, T.bad2);
        return;
      }
      const eq = a * d === b * c;
      ro.set('same', eq ? T.yes : T.no, eq ? 'accent' : 'warm');
      setNote(fig.note, eq ? T.eqv(a, b, c, d, cnt) : T.neq(a, b, c, d));
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: операции и представители ------------------- */
  const MULTS = [-3, -2, -1, 1, 2, 3];

  MC.widget('pair-ops', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let a = cfg.a || 1;
    let b = cfg.b || 2;
    let c = cfg.c || 1;
    let d = cfg.d || 3;
    let k = 2;
    let m = -1;
    let op = 'add';
    const segOp = F.seg([{ value: 'add', label: T.add }, { value: 'mul', label: T.mul }], op, (v) => ((op = v), draw()), T.op.replace(/\$/g, ''));
    const s = [
      intSlider(T.fa, -4, 4, a, (v) => ((a = v), draw())),
      intSlider(T.fb, 1, 4, b, (v) => ((b = v), draw())),
      intSlider(T.fc, -4, 4, c, (v) => ((c = v), draw())),
      intSlider(T.fd, 1, 4, d, (v) => ((d = v), draw())),
    ];
    const mk = (label, val, set) =>
      F.slider({ label, min: 0, max: 5, step: 1, value: MULTS.indexOf(val), fmt: (v) => n(MULTS[Math.round(v)]), oninput: (v) => (set(MULTS[Math.round(v)]), draw()) });
    const sk = mk(T.k, k, (v) => (k = v));
    const sm = mk(T.m, m, (v) => (m = v));
    fig.controls.append(H('div', { class: 'ctl' }, F.rich(T.op), segOp.el), ...s.map((x) => x.el), sk.el, sm.el);
    const ro = F.readout(fig.readout, [
      { key: 'reps', label: T.reps },
      { key: 'res', label: T.res },
      { key: 'cls', label: T.rcls },
    ]);

    let plot = null;
    let key = '';
    const apply = (p, q, r, t) => (op === 'add' ? [p * t + q * r, q * t] : [p * r, q * t]);

    function draw() {
      const all = [];
      for (const kk of MULTS) for (const mm of MULTS) all.push(apply(kk * a, kk * b, mm * c, mm * d));
      let M = 1;
      for (const [x, y] of all) M = Math.max(M, Math.abs(x), Math.abs(y));
      M = Math.ceil(M * 1.08);
      const W = U.clamp(Math.round(fig.plot.clientWidth || 520), 300, 560);
      const kk = W + ':' + M;
      if (kk !== key || !plot) {
        key = kk;
        fig.plot.replaceChildren();
        plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * 0.8), x: [-M, M], y: [-M, M], label: T.aria2, margin: { l: 40, r: 10, t: 10, b: 26 } });
      }
      const P = plot;
      P.clear();
      P.axes({ xCount: W < 380 ? 4 : 6, yCount: 5 });
      const [p0, q0] = all[0];
      if (p0 === 0) P.seg(-M, 0, M, 0, 'curve accent', 'main');
      else {
        const t = M / Math.max(Math.abs(p0), Math.abs(q0));
        P.seg(-q0 * t, -p0 * t, q0 * t, p0 * t, 'curve accent', 'main');
      }
      const small = W < 380;
      for (const [x, y] of all) P.dot(y, x, 'accent', small ? 3 : 3.5);
      const r1 = [k * a, k * b];
      const r2 = [m * c, m * d];
      const [rx, ry] = apply(r1[0], r1[1], r2[0], r2[1]);
      P.dot(ry, rx, 'warm', small ? 6 : 7);
      const [ca, cb] = reduce(rx, ry);
      ro.set('reps', '⟨' + n(r1[0]) + ', ' + n(r1[1]) + '⟩, ⟨' + n(r2[0]) + ', ' + n(r2[1]) + '⟩');
      ro.set('res', '⟨' + n(rx) + ', ' + n(ry) + '⟩', 'warm');
      ro.set('cls', cls(ca, cb), 'accent');
      setNote(fig.note, T.ops(pair(r1[0], r1[1]), pair(r2[0], r2[1]), op === 'add' ? '\\oplus' : '\\odot', pair(rx, ry), cls(ca, cb), all.length));
    }
    draw();
    onResize(draw);
  });
})();
