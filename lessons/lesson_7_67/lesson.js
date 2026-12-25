/* Урок 7.67 «Наибольший общий делитель. Наименьшее общее кратное» (Куликов, гл. 13, § 4):
 * рисунок 1 «Делители, НОД и НОК» — решётка делителей числа N (диаграмма Хассе); для выбранных a и b
 *   синим выделены общие делители (это ровно делители НОД, предложение 4.1), оранжевым — общие кратные
 *   среди делителей N (это кратные НОК, предложение 4.8);
 * рисунок 2 «Алгоритм Евклида в кольце целых гауссовых чисел» — деление с остатком x = yq + r на решётке Z[i]
 *   (кнопки «Шаг», «Заново»): q — ближайшая к x/y точка решётки, |r| < |y|; последний ненулевой остаток — НОД,
 *   и он линейно выражается через a и b (теорема 4.4). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Общие делители — делители НОД, общие кратные — кратные НОК',
      t2: 'Алгоритм Евклида в кольце целых гауссовых чисел $\\mathbf{Z}[i]$',
      aria1: 'Диаграмма делителей числа N: точки — делители, отрезки — умножение на простое число',
      aria2: 'Решётка целых гауссовых чисел, делимое, делитель, его кратные и остаток',
      N: 'число $N$', a: 'элемент $a$', b: 'элемент $b$', pair: 'пара $a$, $b$',
      step: 'Шаг', reset: 'Заново',
      gcd: 'НОД', lcm: 'НОК', cd: 'общих делителей', prod: 'НОД · НОК = ab',
      k: 'шаг', q: 'частное $q$', r: 'остаток $r$', norms: '$N(r)$ / $N(y)$',
      latNote: (a, b, g, l, cds, cms, N) => 'Общие делители $' + a + '$ и $' + b + '$: ' + cds + ' — ровно делители $\\text{НОД} = ' + g + '$ (предложение 4.1). '
        + (l <= N ? 'Общие кратные среди делителей $' + N + '$: ' + cms + ' — кратные $\\text{НОК} = ' + l + '$ (предложение 4.8). ' : '$\\text{НОК} = ' + l + '$ не делит $' + N + '$, поэтому общих кратных на диаграмме нет. ')
        + 'Проверка предложения 4.14: $' + g + ' \\cdot ' + l + ' = ' + a + ' \\cdot ' + b + '$.',
      gStart: (a, b) => 'Начало: $a = ' + a + '$ (синяя точка), $b = ' + b + '$ (оранжевая). Нажмите «Шаг»: разделим $a$ на $b$ с остатком.',
      gStep: (x, y, q, r, nr, ny) => '$' + x + ' = (' + y + ')(' + q + ') + (' + r + ')$. Частное $q$ — точка решётки, ближайшая к $x/y$; оранжевые линии — кратные $y$, синяя стрелка — остаток $r$ от $yq$ до $x$: $N(r) = ' + nr + ' &lt; N(y) = ' + ny + '$.',
      gDone: (g, assoc, la, lb, a, b) => 'Остаток стал $0$: последний ненулевой остаток $' + g + '$ — наибольший общий делитель, вместе с ассоциированными ' + assoc + '. Теорема 4.4: $(' + la + ')(' + a + ') + (' + lb + ')(' + b + ') = ' + g + '$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Common divisors are the divisors of the GCD, common multiples are the multiples of the LCM',
      t2: 'The Euclidean algorithm in the ring of Gaussian integers $\\mathbf{Z}[i]$',
      aria1: 'Divisor diagram of N: points are divisors, segments are multiplication by a prime',
      aria2: 'The lattice of Gaussian integers with the dividend, the divisor, its multiples and the remainder',
      N: 'number $N$', a: 'element $a$', b: 'element $b$', pair: 'pair $a$, $b$',
      step: 'Step', reset: 'Reset',
      gcd: 'GCD', lcm: 'LCM', cd: 'common divisors', prod: 'GCD · LCM = ab',
      k: 'step', q: 'quotient $q$', r: 'remainder $r$', norms: '$N(r)$ / $N(y)$',
      latNote: (a, b, g, l, cds, cms, N) => 'Common divisors of $' + a + '$ and $' + b + '$: ' + cds + ', exactly the divisors of $\\gcd = ' + g + '$ (Proposition 4.1). '
        + (l <= N ? 'Common multiples among the divisors of $' + N + '$: ' + cms + ', the multiples of $\\operatorname{lcm} = ' + l + '$ (Proposition 4.8). ' : '$\\operatorname{lcm} = ' + l + '$ does not divide $' + N + '$, so the diagram has no common multiples. ')
        + 'Check of Proposition 4.14: $' + g + ' \\cdot ' + l + ' = ' + a + ' \\cdot ' + b + '$.',
      gStart: (a, b) => 'Start: $a = ' + a + '$ (blue point), $b = ' + b + '$ (orange). Press “Step” to divide $a$ by $b$ with remainder.',
      gStep: (x, y, q, r, nr, ny) => '$' + x + ' = (' + y + ')(' + q + ') + (' + r + ')$. The quotient $q$ is the lattice point nearest to $x/y$; the orange lines are the multiples of $y$, the blue arrow is the remainder $r$ from $yq$ to $x$: $N(r) = ' + nr + ' &lt; N(y) = ' + ny + '$.',
      gDone: (g, assoc, la, lb, a, b) => 'The remainder is $0$: the last nonzero remainder $' + g + '$ is a greatest common divisor, together with its associates ' + assoc + '. Theorem 4.4: $(' + la + ')(' + a + ') + (' + lb + ')(' + b + ') = ' + g + '$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Umumiy bo‘luvchilar — EKUB bo‘luvchilari, umumiy karralilar — EKUK karralilari',
      t2: 'Butun Gauss sonlari halqasi $\\mathbf{Z}[i]$ da Yevklid algoritmi',
      aria1: 'N sonining bo‘luvchilari diagrammasi: nuqtalar — bo‘luvchilar, kesmalar — tub songa ko‘paytirish',
      aria2: 'Butun Gauss sonlari panjarasi, bo‘linuvchi, bo‘luvchi, uning karralilari va qoldiq',
      N: '$N$ soni', a: '$a$ element', b: '$b$ element', pair: '$a$, $b$ juftlik',
      step: 'Qadam', reset: 'Qaytadan',
      gcd: 'EKUB', lcm: 'EKUK', cd: 'umumiy bo‘luvchilar soni', prod: 'EKUB · EKUK = ab',
      k: 'qadam', q: '$q$ bo‘linma', r: '$r$ qoldiq', norms: '$N(r)$ / $N(y)$',
      latNote: (a, b, g, l, cds, cms, N) => '$' + a + '$ va $' + b + '$ ning umumiy bo‘luvchilari: ' + cds + ' — aynan $\\text{EKUB} = ' + g + '$ ning bo‘luvchilari (4.1-tasdiq). '
        + (l <= N ? '$' + N + '$ bo‘luvchilari orasidagi umumiy karralilar: ' + cms + ' — $\\text{EKUK} = ' + l + '$ ning karralilari (4.8-tasdiq). ' : '$\\text{EKUK} = ' + l + '$ soni $' + N + '$ ni bo‘lmaydi, shuning uchun diagrammada umumiy karralilar yo‘q. ')
        + '4.14-tasdiqni tekshirish: $' + g + ' \\cdot ' + l + ' = ' + a + ' \\cdot ' + b + '$.',
      gStart: (a, b) => 'Boshlanishi: $a = ' + a + '$ (ko‘k nuqta), $b = ' + b + '$ (to‘q sariq). «Qadam» tugmasini bosing: $a$ ni $b$ ga qoldiqli bo‘lamiz.',
      gStep: (x, y, q, r, nr, ny) => '$' + x + ' = (' + y + ')(' + q + ') + (' + r + ')$. $q$ bo‘linma — $x/y$ ga eng yaqin panjara nuqtasi; to‘q sariq chiziqlar — $y$ ning karralilari, ko‘k strelka — $yq$ dan $x$ gacha $r$ qoldiq: $N(r) = ' + nr + ' &lt; N(y) = ' + ny + '$.',
      gDone: (g, assoc, la, lb, a, b) => 'Qoldiq $0$ bo‘ldi: noldan farqli oxirgi qoldiq $' + g + '$ — eng katta umumiy bo‘luvchi, u bilan assotsiatsiyalanganlar bilan birga: ' + assoc + '. 4.4-teorema: $(' + la + ')(' + a + ') + (' + lb + ')(' + b + ') = ' + g + '$.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str.replace(/&lt;/g, '<')));
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  };
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);

  /* ------------------- Рисунок 1: решётка делителей ------------------- */
  const PR = [2, 3, 5];
  function expo(n) {
    return PR.map((p) => {
      let e = 0;
      while (n % p === 0) {
        n /= p;
        e++;
      }
      return e;
    });
  }
  function divisors(N) {
    const out = [];
    for (let d = 1; d <= N; d++) if (N % d === 0) out.push(d);
    return out;
  }

  MC.widget('divisor-lattice', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let N = cfg.N || 72;
    let divs = divisors(N);
    let a = cfg.a || 12;
    let b = cfg.b || 18;
    const fmtD = (v) => String(divs[Math.round(v)]);
    const sA = F.slider({ label: T.a, min: 0, max: divs.length - 1, step: 1, value: divs.indexOf(a), fmt: fmtD, oninput: (v) => {
      a = divs[Math.round(v)];
      draw();
    } });
    const sB = F.slider({ label: T.b, min: 0, max: divs.length - 1, step: 1, value: divs.indexOf(b), fmt: fmtD, oninput: (v) => {
      b = divs[Math.round(v)];
      draw();
    } });
    const segN = F.seg([{ value: 72, label: '$72 = 2^3 \\cdot 3^2$' }, { value: 360, label: '$360 = 2^3 \\cdot 3^2 \\cdot 5$' }], N, (v) => {
      N = v;
      divs = divisors(N);
      if (N % a) a = 12;
      if (N % b) b = 18;
      [sA, sB].forEach((s) => (s.input.max = String(divs.length - 1)));
      sA.set(divs.indexOf(a));
      sB.set(divs.indexOf(b));
      draw();
    }, T.N);
    fig.controls.append(segN.el, sA.el, sB.el);
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.gcd },
      { key: 'l', label: T.lcm },
      { key: 'c', label: T.cd },
      { key: 'p', label: T.prod },
    ]);

    let plot = null;
    let key = '';
    const pos = (d) => {
      const [e2, e3, e5] = expo(d);
      return [e2 + 0.55 * e5, e3 + 0.72 * e5];
    };
    function build() {
      const W = width(fig);
      const has5 = N % 5 === 0;
      const H = Math.round(Math.min(W * (has5 ? 0.78 : 0.7), 400));
      const k = W + ':' + N;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: H, x: [-0.45, (has5 ? 3.55 : 3) + 0.55], y: [-0.4, (has5 ? 2.72 : 2) + 0.4], label: T.aria1, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }

    function draw() {
      const p = build();
      p.clear();
      const g = gcd(a, b);
      const l = (a / g) * b;
      const isCD = (d) => a % d === 0 && b % d === 0;
      const isCM = (d) => d % a === 0 && d % b === 0;
      // рёбра: d — d·p
      for (const d of divs) {
        for (const q of PR) {
          const e = d * q;
          if (N % e) continue;
          const [x1, y1] = pos(d);
          const [x2, y2] = pos(e);
          let cls = 'curve faint thin';
          if (isCD(d) && isCD(e)) cls = 'curve accent';
          else if (isCM(d) && isCM(e)) cls = 'curve warm';
          p.seg(x1, y1, x2, y2, cls);
        }
      }
      const W = width(fig);
      const small = W < 460;
      for (const d of divs) {
        const [x, y] = pos(d);
        if (d === a || d === b) p.dot(x, y, 'hollow', small ? 9 : 11);
        const cls = isCD(d) ? 'accent' : isCM(d) ? 'warm' : 'hollow';
        p.dot(x, y, cls, small ? 4.5 : 5.5);
        const ink = d === a || d === b || d === g || d === l;
        p.text(x, y, String(d), 'lbl' + (isCD(d) ? ' accent' : isCM(d) ? ' warm' : '') + (ink && !isCD(d) && !isCM(d) ? ' ink' : ''), { dx: small ? 7 : 9, dy: small ? -6 : -8 });
      }
      const cds = divs.filter(isCD);
      const cms = divs.filter(isCM);
      ro.set('g', String(g));
      ro.set('l', String(l));
      ro.set('c', String(cds.length));
      ro.set('p', g * l + ' = ' + a * b);
      setNote(fig.note, T.latNote(a, b, g, l, cds.join(', '), cms.join(', '), N));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });

  /* ------------------- Рисунок 2: алгоритм Евклида в Z[i] ------------------- */
  const gm = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
  const gs = (x, y) => [x[0] - y[0], x[1] - y[1]];
  const gn = (x) => x[0] * x[0] + x[1] * x[1];
  const nearest = (num, n) => Math.floor((2 * num + n) / (2 * n)); // ближайшее целое к num/n, n > 0
  function gdiv(x, y) {
    const n = gn(y);
    const t = gm(x, [y[0], -y[1]]);
    const q = [nearest(t[0], n), nearest(t[1], n)];
    return { q, r: gs(x, gm(y, q)) };
  }
  /** Запись гауссова числа: tex — для формул ($…$), txt — для табло (минус «−»). */
  function gstr(z, txt) {
    const [x, y] = z;
    const minus = txt ? '−' : '-';
    if (y === 0) return (x < 0 ? minus : '') + Math.abs(x);
    const im = (Math.abs(y) === 1 ? '' : String(Math.abs(y))) + 'i';
    if (x === 0) return (y < 0 ? minus : '') + im;
    return (x < 0 ? minus : '') + Math.abs(x) + (y < 0 ? ' ' + minus + ' ' : ' + ') + im;
  }
  function euclid(a, b) {
    const steps = [];
    let x = a;
    let y = b;
    let s0 = [1, 0];
    let s1 = [0, 0];
    let t0 = [0, 0];
    let t1 = [1, 0];
    while (y[0] !== 0 || y[1] !== 0) {
      const { q, r } = gdiv(x, y);
      steps.push({ x, y, q, r });
      [s0, s1] = [s1, gs(s0, gm(q, s1))];
      [t0, t1] = [t1, gs(t0, gm(q, t1))];
      x = y;
      y = r;
    }
    return { steps, g: x, la: s0, lb: t0 };
  }
  const PAIRS = [
    { a: [11, 3], b: [1, 8] },
    { a: [5, 0], b: [3, 1] },
    { a: [13, 0], b: [5, 1] },
  ];

  MC.widget('gauss-euclid', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.pair || 0;
    let shown = 0;
    let run = euclid(PAIRS[pi].a, PAIRS[pi].b);
    const segP = F.seg(PAIRS.map((P, i) => ({ value: i, label: '$' + gstr(P.a) + ',\\ ' + gstr(P.b) + '$' })), pi, (v) => {
      pi = v;
      run = euclid(PAIRS[pi].a, PAIRS[pi].b);
      shown = 0;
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
    fig.controls.append(segP.el, MC.h('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.k },
      { key: 'q', label: T.q },
      { key: 'r', label: T.r },
      { key: 'n', label: T.norms },
    ]);

    let plot = null;
    let key = '';
    function build(R) {
      const W = width(fig);
      const H = Math.round(Math.min(W * 0.8, 440));
      const k = W + ':' + R;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: H, x: [-R, R], y: [-R, R], equal: true, label: T.aria2, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }

    function draw() {
      const st = run.steps;
      if (shown > st.length) shown = st.length;
      const cur = shown === 0 ? { x: PAIRS[pi].a, y: PAIRS[pi].b } : st[shown - 1];
      const x = cur.x;
      const y = cur.y;
      const R = Math.max(4, Math.ceil(Math.max(Math.sqrt(gn(x)), Math.sqrt(gn(y))) * 1.25 + 1));
      const p = build(R);
      p.clear();
      const [x0, x1] = p.xd;
      const [y0, y1] = p.yd;
      // решётка Z[i]
      for (let v = Math.ceil(x0); v <= x1; v++) p.seg(v, y0, v, y1, v === 0 ? 'tgrid axisline' : 'tgrid');
      for (let v = Math.ceil(y0); v <= y1; v++) p.seg(x0, v, x1, v, v === 0 ? 'tgrid axisline' : 'tgrid');
      p.text(x1, 0, 'Re', 'lbl', { dx: -22, dy: -6 });
      p.text(0, y1, 'Im', 'lbl', { dx: 6, dy: 16 });
      // кратные y: прямые y·(t + n i) и y·(n + t i)
      if (shown > 0) {
        const ny = Math.sqrt(gn(y));
        const M = Math.ceil((R * 1.5) / ny) + 1;
        for (let n = -M; n <= M; n++) {
          const A = gm(y, [-M, n]);
          const B = gm(y, [M, n]);
          p.seg(A[0], A[1], B[0], B[1], 'curve warm thin');
          const C = gm(y, [n, -M]);
          const D = gm(y, [n, M]);
          p.seg(C[0], C[1], D[0], D[1], 'curve warm thin');
        }
        const yq = gm(y, cur.q);
        p.dot(yq[0], yq[1], 'warm', 6);
        if (cur.r[0] !== 0 || cur.r[1] !== 0) p.arrow(yq[0], yq[1], x[0], x[1], 'accent');
        if (cur.r[0] !== 0 || cur.r[1] !== 0) p.text(yq[0], yq[1], 'yq', 'lbl warm', { dx: 8, dy: 16 });
      }
      p.dot(y[0], y[1], 'warm', 6);
      p.text(y[0], y[1], (shown ? 'y = ' : 'b = ') + gstr(y, true), 'lbl warm', { dx: 8, dy: -8 });
      p.dot(x[0], x[1], 'accent', 6);
      p.text(x[0], x[1], (shown ? 'x = ' : 'a = ') + gstr(x, true), 'lbl accent', { dx: 8, dy: -8 });
      p.dot(0, 0, 'hollow', 3.5);

      ro.set('k', shown + ' / ' + st.length);
      if (shown === 0) {
        ro.set('q', '—');
        ro.set('r', '—');
        ro.set('n', '—');
        setNote(fig.note, T.gStart(gstr(PAIRS[pi].a), gstr(PAIRS[pi].b)));
      } else {
        ro.set('q', gstr(cur.q, true));
        ro.set('r', gstr(cur.r, true));
        ro.set('n', gn(cur.r) + ' / ' + gn(y));
        const isLast = shown === st.length;
        if (isLast) {
          const g = run.g;
          const assoc = [gm(g, [-1, 0]), gm(g, [0, 1]), gm(g, [0, -1])].map((z) => '$' + gstr(z) + '$').join(', ');
          setNote(fig.note, T.gStep(gstr(x), gstr(y), gstr(cur.q), gstr(cur.r), gn(cur.r), gn(y)) + ' ' + T.gDone(gstr(g), assoc, gstr(run.la), gstr(run.lb), gstr(PAIRS[pi].a), gstr(PAIRS[pi].b)));
        } else {
          setNote(fig.note, T.gStep(gstr(x), gstr(y), gstr(cur.q), gstr(cur.r), gn(cur.r), gn(y)));
        }
      }
      bStep.disabled = shown >= st.length;
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
