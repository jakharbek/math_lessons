/* Урок 7.69 «Факториальность кольца полиномов над факториальным кольцом» (Куликов, гл. 14, § 3):
 * рисунок 1 «Лемма Гаусса на коэффициентах» — таблица коэффициентов f, g и fg; для выбранного простого p
 *   выделены a_r и b_s (первые коэффициенты, не кратные p) и c_{r+s}, который не делится на p (лемма 3.4);
 * рисунок 2 «От разложения над Q к разложению над Z» — доказательство леммы 3.5 по шагам (кнопки «Шаг»,
 *   «Заново»): bg = c·g1, dh = e·h1, (bd)f = (ce)g1h1, f = ε·g1h1. */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Лемма Гаусса: коэффициент $c_{r+s}$ не делится на $p$',
      t2: 'Лемма 3.5: от разложения над $\\mathbf{Q}$ к разложению над $\\mathbf{Z}$',
      aria1: 'Схема коэффициентов f, g и fg: заполненные точки не делятся на p, пустые делятся; стрелки от a_r и b_s к c_{r+s}',
      aria2: 'График полинома f и корни множителей g1 и h1 на оси x',
      pair: 'пара $f$, $g$', prime: 'простое $p$', example: 'пример',
      step: 'Шаг', reset: 'Заново',
      deg: 'степень',
      r: '$r$', s: '$s$', crs: '$c_{r+s}$', conts: 'содержания $f$, $g$, $fg$',
      none: 'нет',
      noteOk: (p, r, s, ar, bs, crs) => 'Первый коэффициент $f$, не кратный $' + p + '$: $a_{' + r + '} = ' + ar + '$; у $g$: $b_{' + s + '} = ' + bs + '$. Тогда $c_{' + (r + s) + '} = ' + crs + '$ не делится на $' + p + '$: слагаемое $a_{' + r + '}b_{' + s + '}$ не кратно $' + p + '$, а ' + (r + s === 0 ? 'других слагаемых нет.' : 'все остальные слагаемые кратны (в каждом есть ' + [r ? '$a_i$ с $i &lt; ' + r + '$' : '', s ? '$b_j$ с $j &lt; ' + s + '$' : ''].filter(Boolean).join(' или ') + ').'),
      noteF: (p, who) => 'Все коэффициенты $' + who + '$ делятся на $' + p + '$: этот полином не примитивен, и $' + p + '$ делит все коэффициенты $fg$. Лемма Гаусса здесь неприменима; содержание произведения равно произведению содержаний.',
      liftRows: ['(1) в $\\mathbf{Q}[x]$', '(2)', '(3)', '(4)', 'итог'],
      s0: 'Начало: $f$ с целыми коэффициентами разложен в $\\mathbf{Q}[x]$ на множители $g$ и $h$ положительной степени с дробными коэффициентами. Нажмите «Шаг».',
      s1: 'Формула (2): $b$ — произведение знаменателей коэффициентов $g$, полином $bg$ уже целый; выносим его содержание $c$ и получаем примитивный $g_1$.',
      s2: 'Формула (3): то же для $h$ — $d$ — произведение знаменателей, $e$ — содержание $dh$, $h_1$ — примитивная часть.',
      s3: 'Формула (4): $(bd)f = (bg)(dh) = (ce)g_1h_1$, обе части совпадают; по лемме Гаусса $g_1h_1$ примитивен.',
      s4: (eps) => 'Лемма 3.2: $bd \\sim ce$ и $f = \\varepsilon g_1h_1$ с $\\varepsilon = ' + eps + '$. Разложение над $\\mathbf{Z}$ найдено — множители тех же степеней, что $g$ и $h$, но без дробей.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Gauss’s lemma: the coefficient $c_{r+s}$ is not divisible by $p$',
      t2: 'Lemma 3.5: from a factorization over $\\mathbf{Q}$ to one over $\\mathbf{Z}$',
      aria1: 'Diagram of the coefficients of f, g and fg: filled points are not divisible by p, hollow ones are; arrows from a_r and b_s to c_{r+s}',
      aria2: 'Graph of the polynomial f and the roots of the factors g1 and h1 on the x-axis',
      pair: 'pair $f$, $g$', prime: 'prime $p$', example: 'example',
      step: 'Step', reset: 'Reset',
      deg: 'degree',
      r: '$r$', s: '$s$', crs: '$c_{r+s}$', conts: 'contents of $f$, $g$, $fg$',
      none: 'none',
      noteOk: (p, r, s, ar, bs, crs) => 'The first coefficient of $f$ not divisible by $' + p + '$ is $a_{' + r + '} = ' + ar + '$; for $g$ it is $b_{' + s + '} = ' + bs + '$. Then $c_{' + (r + s) + '} = ' + crs + '$ is not divisible by $' + p + '$: the term $a_{' + r + '}b_{' + s + '}$ is not a multiple of $' + p + '$, ' + (r + s === 0 ? 'and there are no other terms.' : 'and every other term is (each contains ' + [r ? '$a_i$ with $i &lt; ' + r + '$' : '', s ? '$b_j$ with $j &lt; ' + s + '$' : ''].filter(Boolean).join(' or ') + ').'),
      noteF: (p, who) => 'All coefficients of $' + who + '$ are divisible by $' + p + '$: this polynomial is not primitive, and $' + p + '$ divides every coefficient of $fg$. Gauss’s lemma does not apply; the content of the product is the product of the contents.',
      liftRows: ['(1) in $\\mathbf{Q}[x]$', '(2)', '(3)', '(4)', 'result'],
      s0: 'Start: $f$ with integer coefficients is factored in $\\mathbf{Q}[x]$ into $g$ and $h$ of positive degree with fractional coefficients. Press “Step”.',
      s1: 'Formula (2): $b$ is the product of the denominators of the coefficients of $g$, so $bg$ has integer coefficients; we pull out its content $c$ and get a primitive $g_1$.',
      s2: 'Formula (3): the same for $h$ — $d$ is the product of the denominators, $e$ the content of $dh$, $h_1$ the primitive part.',
      s3: 'Formula (4): $(bd)f = (bg)(dh) = (ce)g_1h_1$, both sides agree; by Gauss’s lemma $g_1h_1$ is primitive.',
      s4: (eps) => 'Lemma 3.2: $bd \\sim ce$ and $f = \\varepsilon g_1h_1$ with $\\varepsilon = ' + eps + '$. A factorization over $\\mathbf{Z}$ is found — factors of the same degrees as $g$ and $h$, but without fractions.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Gauss lemmasi: $c_{r+s}$ koeffitsiyent $p$ ga bo‘linmaydi',
      t2: '3.5-lemma: $\\mathbf{Q}$ ustidagi yoyilmadan $\\mathbf{Z}$ ustidagi yoyilmaga',
      aria1: 'f, g va fg koeffitsiyentlari sxemasi: to‘ldirilgan nuqtalar p ga bo‘linmaydi, bo‘shlari bo‘linadi; a_r va b_s dan c_{r+s} ga strelkalar',
      aria2: 'f polinom grafigi va g1, h1 ko‘paytuvchilarning x o‘qidagi ildizlari',
      pair: '$f$, $g$ juftlik', prime: '$p$ tub element', example: 'misol',
      step: 'Qadam', reset: 'Qaytadan',
      deg: 'daraja',
      r: '$r$', s: '$s$', crs: '$c_{r+s}$', conts: '$f$, $g$, $fg$ mazmunlari',
      none: 'yo‘q',
      noteOk: (p, r, s, ar, bs, crs) => '$f$ ning $' + p + '$ ga karrali bo‘lmagan birinchi koeffitsiyenti: $a_{' + r + '} = ' + ar + '$; $g$ niki: $b_{' + s + '} = ' + bs + '$. U holda $c_{' + (r + s) + '} = ' + crs + '$ soni $' + p + '$ ga bo‘linmaydi: $a_{' + r + '}b_{' + s + '}$ qo‘shiluvchi $' + p + '$ ga karrali emas, ' + (r + s === 0 ? 'boshqa qo‘shiluvchilar yo‘q.' : 'qolgan barcha qo‘shiluvchilar esa karrali (har birida ' + [r ? '$i &lt; ' + r + '$ bo‘lgan $a_i$' : '', s ? '$j &lt; ' + s + '$ bo‘lgan $b_j$' : ''].filter(Boolean).join(' yoki ') + ' bor).'),
      noteF: (p, who) => '$' + who + '$ ning barcha koeffitsiyentlari $' + p + '$ ga bo‘linadi: bu polinom primitiv emas va $' + p + '$ soni $fg$ ning barcha koeffitsiyentlarini bo‘ladi. Gauss lemmasi bu yerda qo‘llanilmaydi; ko‘paytmaning mazmuni mazmunlar ko‘paytmasiga teng.',
      liftRows: ['(1) $\\mathbf{Q}[x]$ da', '(2)', '(3)', '(4)', 'natija'],
      s0: 'Boshlanishi: butun koeffitsiyentli $f$ polinom $\\mathbf{Q}[x]$ da kasr koeffitsiyentli, musbat darajali $g$ va $h$ ko‘paytuvchilarga yoyilgan. «Qadam» tugmasini bosing.',
      s1: '(2) formula: $b$ — $g$ koeffitsiyentlari maxrajlarining ko‘paytmasi, $bg$ polinom endi butun; uning $c$ mazmunini chiqaramiz va primitiv $g_1$ ni olamiz.',
      s2: '(3) formula: $h$ uchun ham shunday — $d$ — maxrajlar ko‘paytmasi, $e$ — $dh$ ning mazmuni, $h_1$ — primitiv qismi.',
      s3: '(4) formula: $(bd)f = (bg)(dh) = (ce)g_1h_1$, ikkala tomon teng; Gauss lemmasiga ko‘ra $g_1h_1$ primitiv.',
      s4: (eps) => '3.2-lemma: $bd \\sim ce$ va $f = \\varepsilon g_1h_1$, bunda $\\varepsilon = ' + eps + '$. $\\mathbf{Z}$ ustidagi yoyilma topildi — ko‘paytuvchilar $g$ va $h$ bilan bir xil darajali, lekin kasrsiz.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str.replace(/&lt;/g, '<')));
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  };
  const SUP = (k) => String(k).split('').map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('');
  const width = (fig) => Math.max(300, Math.min(720, Math.round(fig.plot.clientWidth || 720)));
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  /** Действительные корни полинома степени 1 или 2 (коэффициенты по возрастанию). */
  function roots(P) {
    if (P.length === 2) return [-P[0] / P[1]];
    const [c, b, a] = P;
    const D = b * b - 4 * a * c;
    if (D < 0) return [];
    return [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)];
  }
  const evalP = (P, x) => P.reduceRight((acc, a) => acc * x + a, 0);
  const content = (P) => P.reduce((g, a) => gcd(g, a), 0);
  function mul(A, B) {
    const C = new Array(A.length + B.length - 1).fill(0);
    A.forEach((a, i) => B.forEach((b, j) => (C[i + j] += a * b)));
    return C;
  }
  /** Полином (коэффициенты по возрастанию степеней) → TeX по убыванию степеней; коэффициенты — [числитель, знаменатель] или число. */
  function tex(P) {
    let out = '';
    for (let k = P.length - 1; k >= 0; k--) {
      const c = Array.isArray(P[k]) ? P[k] : [P[k], 1];
      if (c[0] === 0) continue;
      const neg = c[0] < 0;
      const n = Math.abs(c[0]);
      const d = c[1];
      let mag = d === 1 ? String(n) : '\\tfrac{' + n + '}{' + d + '}';
      if (k > 0 && n === 1 && d === 1) mag = '';
      const xp = k === 0 ? '' : k === 1 ? 'x' : 'x^' + k;
      out += (out ? (neg ? ' - ' : ' + ') : neg ? '-' : '') + mag + xp;
    }
    return out || '0';
  }
  const wrapTex = (s) => (/[+-]/.test(s.slice(1)) ? '(' + s + ')' : s);

  /* ------------------- Рисунок 1: лемма Гаусса ------------------- */
  const PAIRS = [
    { f: [2, 4, 3], g: [3, 1, 2] },
    { f: [6, 10, 15], g: [10, 6, 15] },
    { f: [2, 4], g: [3, 6, 9] },
  ];
  const PRIMES = [2, 3, 5, 7];

  MC.widget('gauss-lemma', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.preset || 0;
    let p = cfg.p || 2;
    const segP = F.seg(PAIRS.map((P, i) => ({ value: i, label: '$f = ' + tex(P.f) + ',\\ g = ' + tex(P.g) + '$' })), pi, (v) => {
      pi = v;
      draw();
    }, T.pair);
    const segQ = F.seg(PRIMES.map((q) => ({ value: q, label: '$p = ' + q + '$' })), p, (v) => {
      p = v;
      draw();
    }, T.prime);
    fig.controls.append(segP.el, segQ.el);
    const ro = F.readout(fig.readout, [
      { key: 'r', label: T.r },
      { key: 's', label: T.s },
      { key: 'c', label: T.crs },
      { key: 'k', label: T.conts },
    ]);
    const svgBox = H('div');
    const wrap = H('div', { class: 'table-wrap' });
    fig.plot.append(svgBox, wrap);
    let plot = null;
    let key = '';
    function build(N) {
      const W = width(fig);
      const k = W + ':' + N;
      if (k === key && plot) return plot;
      key = k;
      svgBox.replaceChildren();
      const Hh = Math.round(Math.min(220, Math.max(170, W * 0.32)));
      plot = new MC.Plot(svgBox, { width: W, height: Hh, x: [-1.1, N - 0.4], y: [-0.85, 2.5], label: T.aria1, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }
    function diagram(f, g, fg, r, s) {
      const N = fg.length;
      const P = build(N);
      P.clear();
      const small = P.W < 460;
      const R = small ? 6 : 7.5;
      const rows = [[f, 2, 'f'], [g, 1, 'g'], [fg, 0, 'fg']];
      for (const [, y, name] of rows) P.text(-0.75, y, name, 'lbl ink', { anchor: 'middle', dy: 5 });
      for (let k = 0; k < N; k++) P.text(k, -0.6, 'x' + (k === 1 ? '' : SUP(k)), 'lbl', { anchor: 'middle', dy: 5 });
      if (r >= 0 && s >= 0) {
        P.arrow(r, 2, r + s, 0, 'accent', 'main', small ? 7 : 9);
        P.arrow(s, 1, r + s, 0, 'warm', 'main', small ? 7 : 9);
        P.dot(r + s, 0, 'hollow', R + 5);
      }
      rows.forEach(([A, y], ri) => {
        for (let k = 0; k < A.length; k++) {
          let cls = A[k] % p === 0 ? 'hollow' : '';
          if (ri === 0 && k === r) cls = 'accent';
          if (ri === 1 && k === s) cls = 'warm';
          if (ri === 2 && r >= 0 && s >= 0 && k === r + s) cls = 'accent';
          P.dot(k, y, cls, R);
        }
      });
    }

    function draw() {
      const { f, g } = PAIRS[pi];
      const fg = mul(f, g);
      const N = fg.length;
      const r = f.findIndex((a) => a % p !== 0);
      const s = g.findIndex((b) => b % p !== 0);
      const blue = { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: '600' };
      const orange = { background: 'var(--warm-soft)', color: 'var(--warm)', fontWeight: '600' };
      const faint = { color: 'var(--fg4)' };
      const ring = { boxShadow: 'inset 0 0 0 2px var(--accent)', fontWeight: '600' };
      const base = { width: 'auto', minWidth: '40px', padding: '0 6px' };
      const row = (name, P, mark) => {
        const cells = [];
        for (let k = 0; k < N; k++) {
          if (k >= P.length) {
            cells.push(H('td', { style: Object.assign({}, base, faint) }, '·'));
            continue;
          }
          const v = P[k];
          let st = v % p === 0 ? faint : null;
          if (mark && mark(k)) st = mark(k);
          cells.push(H('td', { style: Object.assign({}, base, st || {}) }, String(v).replace('-', '−')));
        }
        return H('tr', null, H('th', { style: { padding: '0 8px' } }, F.rich('$' + name + '$')), cells);
      };
      const head = [];
      for (let k = 0; k < N; k++) head.push(H('th', { style: { padding: '0 6px' } }, F.rich(k === 0 ? '$x^0$' : k === 1 ? '$x$' : '$x^' + k + '$')));
      const tbl = H('table', { class: 'optable' },
        H('tr', null, H('th', null, ''), head),
        row('f', f, (k) => (k === r ? blue : null)),
        row('g', g, (k) => (k === s ? orange : null)),
        row('fg', fg, (k) => (r >= 0 && s >= 0 && k === r + s ? ring : null)));
      wrap.replaceChildren(tbl);
      diagram(f, g, fg, r, s);
      const cf = content(f);
      const cg = content(g);
      ro.set('k', cf + ', ' + cg + ', ' + content(fg));
      if (r >= 0 && s >= 0) {
        ro.set('r', String(r), 'accent');
        ro.set('s', String(s), 'warm');
        ro.set('c', String(fg[r + s]));
        setNote(fig.note, T.noteOk(p, r, s, f[r], g[s], fg[r + s]));
      } else {
        ro.set('r', r >= 0 ? String(r) : T.none);
        ro.set('s', s >= 0 ? String(s) : T.none);
        ro.set('c', '—');
        setNote(fig.note, T.noteF(p, r < 0 ? 'f' : 'g'));
      }
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });

  /* ------------------- Рисунок 2: лемма 3.5 по шагам ------------------- */
  // коэффициенты по возрастанию степеней, каждый — [числитель, знаменатель]
  const LIFTS = [
    { g: [[1, 1], [3, 2]], h: [[-2, 1], [4, 1]] },
    { g: [[-1, 1], [2, 3]], h: [[9, 1], [6, 1]] },
    { g: [[-1, 2], [0, 1], [1, 2]], h: [[-4, 1], [2, 1]] },
    { g: [[-1, 2], [-1, 1]], h: [[-2, 1], [2, 1]] },
  ];
  /** Произведение знаменателей (как у Куликова: b = b0·b1…bn), целая часть b·g, содержание со знаком старшего коэффициента. */
  function lift(G) {
    const b = G.reduce((m, c) => m * c[1], 1);
    const bg = G.map((c) => (c[0] * b) / c[1]);
    const lead = bg[bg.length - 1];
    const c = content(bg) * Math.sign(lead);
    return { dens: G.map((q) => q[1]), b, bg, c, g1: bg.map((v) => v / c) };
  }
  function fracMul(A, B) {
    const C = new Array(A.length + B.length - 1).fill(0).map(() => [0, 1]);
    A.forEach((a, i) => B.forEach((b, j) => {
      const n = C[i + j][0] * a[1] * b[1] + a[0] * b[0] * C[i + j][1];
      const d = C[i + j][1] * a[1] * b[1];
      const q = gcd(n, d) || 1;
      C[i + j] = [n / q, d / q];
    }));
    return C.map((c) => {
      if (c[1] !== 1) throw new Error('f не целый');
      return c[0];
    });
  }

  MC.widget('gauss-lift', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let li = cfg.preset || 0;
    let shown = 0;
    const fOf = (L) => fracMul(L.g, L.h);
    const segL = F.seg(LIFTS.map((L, i) => ({ value: i, label: '$' + tex(fOf(L)) + '$' })), li, (v) => {
      li = v;
      shown = 0;
      draw();
    }, T.example);
    const bStep = F.button(null, T.step, () => {
      shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(segL.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'b', label: '$b$, $c$' },
      { key: 'd', label: '$d$, $e$' },
      { key: 'e', label: '$\\varepsilon$' },
    ]);
    const svgBox = H('div');
    const box = H('div', { class: 'table-wrap' });
    fig.plot.append(svgBox, box);
    function graph(f, g1, h1) {
      const W = width(fig);
      const rg = roots(g1);
      const rh = roots(h1);
      const all = rg.concat(rh);
      const lo = Math.min(...all);
      const hi = Math.max(...all);
      const pad = Math.max(0.8, (hi - lo) * 0.35);
      const x0 = lo - pad;
      const x1 = hi + pad;
      let ymin = 0;
      let ymax = 0;
      for (let i = 0; i <= 200; i++) {
        const y = evalP(f, x0 + ((x1 - x0) * i) / 200);
        ymin = Math.min(ymin, y);
        ymax = Math.max(ymax, y);
      }
      const span = ymax - ymin || 1;
      svgBox.replaceChildren();
      const P = new MC.Plot(svgBox, { width: W, height: Math.round(Math.min(300, Math.max(200, W * 0.42))), x: [x0, x1], y: [ymin - 0.08 * span, ymax + 0.12 * span], label: T.aria2, margin: { l: 40, r: 12, t: 12, b: 28 } });
      P.axes({ xLabel: 'x', yLabel: 'y' });
      P.fn((x) => evalP(f, x), 'curve');
      const R = W < 460 ? 5 : 6;
      rg.forEach((x) => P.dot(x, 0, 'accent', R + 1));
      rh.forEach((x) => P.dot(x, 0, 'warm', R));
    }

    function draw() {
      const L = LIFTS[li];
      const f = fOf(L);
      const G = lift(L.g);
      const Hh = lift(L.h);
      const bd = G.b * Hh.b;
      const ce = G.c * Hh.c;
      const eps = ce / bd;
      const lhs = f.map((v) => v * bd);
      const rhs = mul(G.g1, Hh.g1).map((v) => v * ce);
      const n = (v) => String(v).replace('-', '−');
      const k = (c) => (c < 0 ? '(' + c + ')' : String(c));
      const lines = [
        ['f = ' + tex(f), '= ' + wrapTex(tex(L.g)) + wrapTex(tex(L.h))],
        ['b = ' + G.dens.join(' \\cdot ') + ' = ' + G.b, 'bg = ' + tex(G.bg) + ' = ' + k(G.c) + ' \\cdot ' + wrapTex(tex(G.g1)), 'c = ' + G.c + ',\\ g_1 = ' + tex(G.g1)],
        ['d = ' + Hh.dens.join(' \\cdot ') + ' = ' + Hh.b, 'dh = ' + tex(Hh.bg) + ' = ' + k(Hh.c) + ' \\cdot ' + wrapTex(tex(Hh.g1)), 'e = ' + Hh.c + ',\\ h_1 = ' + tex(Hh.g1)],
        ['(bd)f = ' + bd + wrapTex(tex(f)) + ' = ' + tex(lhs), '(ce)g_1h_1 = ' + k(ce) + wrapTex(tex(G.g1)) + wrapTex(tex(Hh.g1)), '= ' + tex(rhs)],
        ['\\varepsilon = ' + eps, 'f = ' + (eps === 1 ? '' : eps === -1 ? '-' : eps) + wrapTex(tex(G.g1)) + wrapTex(tex(Hh.g1))],
      ];
      const rows = [];
      lines.slice(0, shown + 1).forEach((grp, i) => grp.forEach((t, j) => rows.push(H('tr', null,
        H('th', { style: { padding: '0 10px', whiteSpace: 'nowrap', width: 'auto' } }, j === 0 ? F.rich(T.liftRows[i]) : ''),
        H('td', { style: { width: 'auto', padding: '4px 12px', textAlign: 'left', whiteSpace: 'nowrap', height: 'auto' } }, F.rich('$' + t + '$'))))));
      box.replaceChildren(H('table', { class: 'optable' }, rows));
      ro.set('b', shown >= 1 ? n(G.b) + ', ' + n(G.c) : '—');
      ro.set('d', shown >= 2 ? n(Hh.b) + ', ' + n(Hh.c) : '—');
      ro.set('e', shown >= 4 ? n(eps) : '—', shown >= 4 ? 'accent' : '');
      const notes = [T.s0, T.s1, T.s2, T.s3, T.s4(eps)];
      setNote(fig.note, notes[shown]);
      bStep.disabled = shown >= 4;
      if (lhs.some((v, i) => v !== rhs[i])) throw new Error('(4) не выполнено');
      graph(f, G.g1, Hh.g1);
    }
    draw();
    onResize(draw);
  });
})();
