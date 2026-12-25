/* Урок 7.66 «Кольца главных идеалов» (Куликов, гл. 13, § 3):
 * рисунок 1 «Деление с остатком в кольце гауссовых чисел» — решётка кратных bq, точка a, ближайшее кратное bq,
 *   остаток r = a − bq (стрелка), окружность радиуса |b| вокруг a; кнопки «Шаг Евклида», «Заново»;
 * рисунок 2 «Цепочка главных идеалов в кольце целых чисел» — идеалы (d) ⊇ (n), d | n, по ярусам Ω(d);
 *   выделена одна возрастающая цепочка (n) ⊊ … ⊊ (1); кнопка «Другая цепочка». */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Деление с остатком в кольце $\\mathfrak{Z}[i]$ целых гауссовых чисел',
      t2: 'Возрастающая цепочка главных идеалов в кольце $\\mathfrak{Z}$',
      aria1: 'Решётка кратных числа b на комплексной плоскости, точка a, ближайшее кратное bq и остаток r',
      aria2: 'Главные идеалы (d), содержащие идеал (n), расположенные ярусами, и выделенная цепочка от (n) до (1)',
      ar: 'Re $a$', ai: 'Im $a$', br: 'Re $b$', bi: 'Im $b$', n: 'число $n$',
      step: 'Шаг Евклида', reset: 'Заново', other: 'Другая цепочка',
      q: '$q$', r: '$r = a - bq$', hr: '$h(r)$', hb: '$h(b)$', ab: '$a/b = \\sigma + \\tau i$',
      omega: 'шагов $\\Omega(n)$', tau: 'идеалов $(d) \\supseteq (n)$', fact: 'разложение',
      zero: 'Выберите $b \\neq 0$: на нуль не делят (условие $(\\alpha)$ требует $b \\neq 0$).',
      div: (a, b, q, r, hr, hb) => '$' + a + ' = (' + b + ')(' + q + ') + (' + r + ')$, $h(r) = ' + hr + ' &lt; h(b) = ' + hb + '$. Синие точки — кратные $bq$, оранжевая стрелка — остаток от ближайшего кратного до $a$; пунктирная окружность радиуса $|b|$ с центром $a$ содержит это кратное.',
      done: (g, k) => 'Остаток $0$ на шаге ' + k + '. Последний ненулевой остаток $' + g + '$ — общий делитель исходных чисел, который делится на любой их общий делитель (наибольший общий делитель, § 4).',
      hist: 'Шаги: ',
      chain: (list, n, f) => '$' + list + '$. Каждое звено получено делением на простой множитель; цепочка обрывается на $(1)$ (предложение 3.12), а множители по пути дают разложение $' + n + ' = ' + f + '$ (теорема 3.13).',
      prime: (n) => '$' + n + '$ — простое: между $(' + n + ')$ и $(1)$ нет других идеалов, цепочка из двух звеньев.',
      one: 'При $n = 1$ идеал $(1)$ — всё кольцо, цепочка из одного идеала.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Division with remainder in the ring $\\mathfrak{Z}[i]$ of Gaussian integers',
      t2: 'An ascending chain of principal ideals in the ring $\\mathfrak{Z}$',
      aria1: 'Lattice of multiples of b in the complex plane, the point a, the nearest multiple bq and the remainder r',
      aria2: 'Principal ideals (d) containing the ideal (n), arranged in levels, with a chain from (n) to (1) highlighted',
      ar: 'Re $a$', ai: 'Im $a$', br: 'Re $b$', bi: 'Im $b$', n: 'number $n$',
      step: 'Euclid step', reset: 'Reset', other: 'Another chain',
      q: '$q$', r: '$r = a - bq$', hr: '$h(r)$', hb: '$h(b)$', ab: '$a/b = \\sigma + \\tau i$',
      omega: 'steps $\\Omega(n)$', tau: 'ideals $(d) \\supseteq (n)$', fact: 'factorization',
      zero: 'Choose $b \\neq 0$: one does not divide by zero (condition $(\\alpha)$ requires $b \\neq 0$).',
      div: (a, b, q, r, hr, hb) => '$' + a + ' = (' + b + ')(' + q + ') + (' + r + ')$, $h(r) = ' + hr + ' &lt; h(b) = ' + hb + '$. Blue points are the multiples $bq$, the orange arrow is the remainder from the nearest multiple to $a$; the dashed circle of radius $|b|$ centred at $a$ contains this multiple.',
      done: (g, k) => 'Remainder $0$ at step ' + k + '. The last nonzero remainder $' + g + '$ is a common divisor of the original numbers divisible by every common divisor (a greatest common divisor, § 4).',
      hist: 'Steps: ',
      chain: (list, n, f) => '$' + list + '$. Each link comes from dividing by a prime factor; the chain stops at $(1)$ (Proposition 3.12), and the factors along the way give the factorization $' + n + ' = ' + f + '$ (Theorem 3.13).',
      prime: (n) => '$' + n + '$ is prime: there are no other ideals between $(' + n + ')$ and $(1)$, the chain has two links.',
      one: 'For $n = 1$ the ideal $(1)$ is the whole ring, a chain of one ideal.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$\\mathfrak{Z}[i]$ butun Gauss sonlari halqasida qoldiqli bo‘lish',
      t2: '$\\mathfrak{Z}$ halqada bosh ideallarning o‘suvchi zanjiri',
      aria1: 'Kompleks tekislikda b ning karralilari panjarasi, a nuqta, unga eng yaqin bq karrali va r qoldiq',
      aria2: '(n) idealni o‘z ichiga olgan (d) bosh ideallar qavat-qavat joylashgan, (n) dan (1) gacha zanjir ajratib ko‘rsatilgan',
      ar: 'Re $a$', ai: 'Im $a$', br: 'Re $b$', bi: 'Im $b$', n: '$n$ son',
      step: 'Yevklid qadami', reset: 'Qaytadan', other: 'Boshqa zanjir',
      q: '$q$', r: '$r = a - bq$', hr: '$h(r)$', hb: '$h(b)$', ab: '$a/b = \\sigma + \\tau i$',
      omega: '$\\Omega(n)$ qadam', tau: '$(d) \\supseteq (n)$ ideallar', fact: 'yoyilma',
      zero: '$b \\neq 0$ ni tanlang: nolga bo‘lib bo‘lmaydi ($(\\alpha)$ shart $b \\neq 0$ ni talab qiladi).',
      div: (a, b, q, r, hr, hb) => '$' + a + ' = (' + b + ')(' + q + ') + (' + r + ')$, $h(r) = ' + hr + ' &lt; h(b) = ' + hb + '$. Ko‘k nuqtalar — $bq$ karralilar, to‘q sariq strelka — eng yaqin karralidan $a$ gacha qoldiq; markazi $a$, radiusi $|b|$ bo‘lgan punktir aylana shu karralini o‘z ichiga oladi.',
      done: (g, k) => k + '-qadamda qoldiq $0$. Noldan farqli oxirgi qoldiq $' + g + '$ — dastlabki sonlarning umumiy bo‘luvchisi, u ularning istalgan umumiy bo‘luvchisiga bo‘linadi (eng katta umumiy bo‘luvchi, 4-§).',
      hist: 'Qadamlar: ',
      chain: (list, n, f) => '$' + list + '$. Har bir bo‘g‘in tub ko‘paytuvchiga bo‘lishdan hosil bo‘ladi; zanjir $(1)$ da uziladi (3.12-tasdiq), yo‘ldagi ko‘paytuvchilar esa $' + n + ' = ' + f + '$ yoyilmani beradi (3.13-teorema).',
      prime: (n) => '$' + n + '$ — tub: $(' + n + ')$ va $(1)$ orasida boshqa ideal yo‘q, zanjir ikki bo‘g‘indan iborat.',
      one: '$n = 1$ da $(1)$ ideal — butun halqa, bitta idealdan iborat zanjir.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str.replace(/&lt;/g, '<')));
  const M = (v) => (v < 0 ? '-' + Math.abs(v) : String(v));
  /** Гауссово число x + yi как TeX: «3 - 2i», «-i», «4». */
  function cx(x, y) {
    if (y === 0) return M(x);
    const yi = (Math.abs(y) === 1 ? '' : String(Math.abs(y))) + 'i';
    if (x === 0) return (y < 0 ? '-' : '') + yi;
    return M(x) + (y < 0 ? ' - ' : ' + ') + yi;
  }
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const nrm = (a) => a[0] * a[0] + a[1] * a[1];
  /** Целочисленное округление p/d (d > 0) к ближайшему, половина — вверх: ⌊(2p + d) / 2d⌋. */
  const rnd = (p, d) => Math.floor((2 * p + d) / (2 * d));
  /** Деление с остатком в Z[i]: q — ближайшее к a/b гауссово число, r = a − bq. */
  function gdiv(a, b) {
    const d = nrm(b);
    const p = a[0] * b[0] + a[1] * b[1];
    const s = a[1] * b[0] - a[0] * b[1];
    const q = [rnd(p, d), rnd(s, d)];
    const bq = mul(b, q);
    return { sigma: p / d, tau: s / d, q, bq, r: [a[0] - bq[0], a[1] - bq[1]] };
  }
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);

  /* ------------------- Рисунок 1: деление с остатком в Z[i] ------------------- */
  MC.widget('gauss-division', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const a0 = (cfg.a || [11, 3]).slice();
    const b0 = (cfg.b || [1, 8]).slice();
    let A = a0.slice();
    let B = b0.slice();
    let hist = [];
    const int = (v) => String(Math.round(v));
    const mk = (label, min, max, get, put) => F.slider({ label, min, max, step: 1, value: get(), fmt: int, oninput: (v) => {
      put(Math.round(v));
      hist = [];
      draw();
    } });
    const sAr = mk(T.ar, -30, 30, () => A[0], (v) => (A[0] = v));
    const sAi = mk(T.ai, -30, 30, () => A[1], (v) => (A[1] = v));
    const sBr = mk(T.br, -12, 12, () => B[0], (v) => (B[0] = v));
    const sBi = mk(T.bi, -12, 12, () => B[1], (v) => (B[1] = v));
    const syncSliders = () => {
      sAr.set(U.clamp(A[0], -30, 30));
      sAi.set(U.clamp(A[1], -30, 30));
      sBr.set(U.clamp(B[0], -12, 12));
      sBi.set(U.clamp(B[1], -12, 12));
    };
    const bStep = F.button(null, T.step, () => {
      if (nrm(B) === 0) return;
      const { q, r } = gdiv(A, B);
      hist.push('$' + cx(A[0], A[1]) + ' = (' + cx(B[0], B[1]) + ')(' + cx(q[0], q[1]) + ') + (' + cx(r[0], r[1]) + ')$');
      A = B;
      B = r;
      syncSliders();
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      A = a0.slice();
      B = b0.slice();
      hist = [];
      syncSliders();
      draw();
    });
    fig.controls.append(sAr.el, sAi.el, sBr.el, sBi.el, MC.h('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'ab', label: T.ab },
      { key: 'q', label: T.q },
      { key: 'r', label: T.r },
      { key: 'hr', label: T.hr },
      { key: 'hb', label: T.hb },
    ]);

    let plot = null;
    let key = '';
    function draw() {
      const W = width(fig);
      const H = Math.round(Math.min(W * 0.75, 460));
      const zero = nrm(B) === 0;
      const lb = zero ? 1 : Math.sqrt(nrm(B));
      const half = Math.max(2.4 * lb, 4);
      const k = [W, H, A[0], A[1], half].join(':');
      if (k !== key || !plot) {
        key = k;
        fig.plot.replaceChildren();
        plot = new MC.Plot(fig.plot, { width: W, height: H, x: [A[0] - half, A[0] + half], y: [A[1] - half, A[1] + half], equal: true, label: T.aria1, margin: { l: 34, r: 10, t: 10, b: 26 } });
      }
      const p = plot;
      p.clear();
      p.axes({ xCount: W < 480 ? 4 : 7, yCount: 5 });
      const [x0, x1] = p.xd;
      const [y0, y1] = p.yd;
      const inView = (z) => z[0] >= x0 && z[0] <= x1 && z[1] >= y0 && z[1] <= y1;
      // точки решётки Z[i], если их не слишком много
      const unit = Math.abs(p.sx(1) - p.sx(0));
      if (unit >= 6) {
        for (let x = Math.ceil(x0); x <= x1; x++) for (let y = Math.ceil(y0); y <= y1; y++) p.dot(x, y, 'small', 1.2, 'main');
      }
      p.dot(0, 0, 'hollow', 4);
      if (zero) {
        ro.set('ab', '—');
        ro.set('q', '—');
        ro.set('r', '—');
        ro.set('hr', '—');
        ro.set('hb', '0');
        p.dot(A[0], A[1], 'warm', 6);
        p.text(A[0], A[1], 'a', 'lbl', { dx: 8, dy: -8 });
        setNote(fig.note, hist.length ? T.done(cx(A[0], A[1]), hist.length) + ' ' + T.hist + hist.join('; ') + '.' : T.zero);
        bStep.disabled = true;
        return;
      }
      bStep.disabled = false;
      const g = gdiv(A, B);
      // клетка решётки кратных, содержащая a: вершины b(s + ti), s ∈ {⌊σ⌋, ⌊σ⌋+1}, t ∈ {⌊τ⌋, ⌊τ⌋+1}
      const s0 = Math.floor(g.sigma);
      const t0 = Math.floor(g.tau);
      const cell = [[s0, t0], [s0 + 1, t0], [s0 + 1, t0 + 1], [s0, t0 + 1]].map((q) => mul(B, q));
      p.polygon(cell, 'poly', 'main');
      // кратные bq в окне
      const R = Math.ceil((half * 1.6) / lb) + 2;
      const cs = Math.round(g.sigma);
      const ct = Math.round(g.tau);
      for (let s = cs - R; s <= cs + R; s++) {
        for (let t = ct - R; t <= ct + R; t++) {
          const z = mul(B, [s, t]);
          if (inView(z)) p.dot(z[0], z[1], 'accent', 3.2);
        }
      }
      // окружность радиуса |b| вокруг a
      const ring = [];
      for (let j = 0; j <= 96; j++) ring.push([A[0] + lb * Math.cos((2 * Math.PI * j) / 96), A[1] + lb * Math.sin((2 * Math.PI * j) / 96)]);
      p.path(ring, 'curve dash');
      p.dot(g.bq[0], g.bq[1], 'accent', 6);
      p.arrow(g.bq[0], g.bq[1], A[0], A[1], 'warm');
      p.dot(A[0], A[1], 'warm', 5);
      // подписи — по разные стороны от стрелки r
      const dx = A[0] - g.bq[0];
      const dy = A[1] - g.bq[1];
      const L = Math.hypot(dx, dy);
      const ux = L ? dx / L : 0.7;
      const uy = L ? -dy / L : -0.7; // экранная ось y направлена вниз
      p.text(A[0], A[1], 'a', 'lbl ink', { anchor: 'middle', dx: ux * 14, dy: uy * 14 + 5 });
      p.text(g.bq[0], g.bq[1], 'bq', 'lbl ink', { anchor: 'middle', dx: L ? -ux * 18 : 18, dy: L ? -uy * 18 + 5 : 22 });
      ro.set('ab', U.fmt(g.sigma, 3) + (g.tau < 0 ? ' − ' : ' + ') + U.fmt(Math.abs(g.tau), 3) + 'i');
      ro.set('q', cx(g.q[0], g.q[1]).replace(/-/g, '−'));
      ro.set('r', cx(g.r[0], g.r[1]).replace(/-/g, '−'));
      ro.set('hr', String(nrm(g.r)));
      ro.set('hb', String(nrm(B)));
      let txt = T.div(cx(A[0], A[1]), cx(B[0], B[1]), cx(g.q[0], g.q[1]), cx(g.r[0], g.r[1]), nrm(g.r), nrm(B));
      if (hist.length) txt += ' ' + T.hist + hist.join('; ') + '.';
      setNote(fig.note, txt);
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: цепочка главных идеалов в Z ------------------- */
  MC.widget('ideal-chain', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let n = cfg.n || 360;
    let variant = 0;
    const sN = F.slider({ label: T.n, min: 1, max: 360, step: 1, value: n, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      n = Math.round(v);
      variant = 0;
      draw();
    } });
    const bOther = F.button(null, T.other, () => {
      variant++;
      draw();
    });
    fig.controls.append(sN.el, MC.h('div', { class: 'ctl' }, bOther));
    const ro = F.readout(fig.readout, [
      { key: 'f', label: T.fact },
      { key: 'o', label: T.omega },
      { key: 't', label: T.tau },
    ]);
    /** Простые множители с повторениями, по возрастанию. */
    const factor = (m) => {
      const out = [];
      for (let p = 2; p * p <= m; p++) while (m % p === 0) {
        out.push(p);
        m /= p;
      }
      if (m > 1) out.push(m);
      return out;
    };
    /** Различные перестановки мультимножества (в лексикографическом порядке). */
    function perms(arr) {
      const res = [];
      const a = arr.slice().sort((x, y) => x - y);
      for (;;) {
        res.push(a.slice());
        let i = a.length - 2;
        while (i >= 0 && a[i] >= a[i + 1]) i--;
        if (i < 0) return res;
        let j = a.length - 1;
        while (a[j] <= a[i]) j--;
        [a[i], a[j]] = [a[j], a[i]];
        for (let l = i + 1, r = a.length - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
        if (res.length > 720) return res;
      }
    }
    let plot = null;
    let key = '';
    function draw() {
      const W = width(fig);
      const fs = factor(n);
      const levels = fs.length + 1;
      const H = Math.max(160, Math.min(70 * levels + 20, 520));
      const k = W + ':' + H;
      if (k !== key || !plot) {
        key = k;
        fig.plot.replaceChildren();
        plot = new MC.Plot(fig.plot, { width: W, height: H, x: [0, 1], y: [0, 1], label: T.aria2, margin: { l: 8, r: 8, t: 8, b: 8 } });
      }
      const p = plot;
      p.clear();
      const divs = [];
      for (let d = 1; d <= n; d++) if (n % d === 0) divs.push(d);
      const om = (d) => factor(d).length;
      const byLev = [];
      for (let i = 0; i < levels; i++) byLev.push([]);
      for (const d of divs) byLev[om(d)].push(d);
      const pos = new Map();
      byLev.forEach((row, i) => {
        const y = levels === 1 ? 0.5 : 0.92 - (0.84 * i) / (levels - 1);
        row.forEach((d, j) => pos.set(d, [(j + 1) / (row.length + 1), y]));
      });
      const ps = perms(fs);
      const pick = ps[variant % ps.length] || [];
      const chain = [n];
      for (const q of pick) chain.push(chain[chain.length - 1] / q);
      const onChain = new Set(chain);
      const isEdge = (d, e) => chain.some((c, i) => i + 1 < chain.length && ((c === d && chain[i + 1] === e) || (c === e && chain[i + 1] === d)));
      // рёбра: d — d·p
      for (const d of divs) {
        for (const q of new Set(fs)) {
          const e = d * q;
          if (n % e === 0) {
            const [xa, ya] = pos.get(d);
            const [xb, yb] = pos.get(e);
            p.seg(xa, ya, xb, yb, isEdge(d, e) ? 'curve accent' : 'guide');
          }
        }
      }
      const small = W < 480 && divs.length > 12;
      for (const d of divs) {
        const [x, y] = pos.get(d);
        p.dot(x, y, onChain.has(d) ? 'accent' : 'hollow', small ? 4 : 5);
        p.text(x, y, '(' + d + ')', 'lbl' + (onChain.has(d) ? ' ink' : ''), { anchor: 'middle', dy: -9 });
      }
      ro.set('f', fs.length ? fs.join('·') : '1');
      ro.set('o', String(fs.length));
      ro.set('t', String(divs.length));
      bOther.disabled = ps.length < 2;
      if (n === 1) setNote(fig.note, T.one);
      else if (fs.length === 1) setNote(fig.note, T.prime(n));
      else setNote(fig.note, T.chain(chain.map((c) => '(' + c + ')').join(' \\subsetneq '), n, fs.slice().sort((x, y) => x - y).join(' \\cdot ')));
    }
    draw();
    onResize(draw);
  });
})();
