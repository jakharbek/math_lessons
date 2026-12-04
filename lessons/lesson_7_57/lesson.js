/* Урок 7.57 «Распределение простых чисел» (Куликов, гл. 11, § 5).
 * Рисунок 1 — график π(x) рядом с x/log x, границами теоремы 5.2 и формулой Лежандра.
 * Рисунок 2 — простые числа в прогрессиях 4n + 3, 6n + 5, 4n + 1: таблица остатков, счёт по классам
 * и число из доказательства (4n! − 1, 6n! − 1, (n!)² + 1) с разложением на простые множители. */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;
  const S = MC.svg;
  const U = MC.util;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      title1: 'Функция $\\pi(x)$ и неравенства Чебышева',
      title2: 'Простые числа в арифметических прогрессиях',
      range: 'до $x$',
      point: 'точка $x$',
      pi: '$\\pi(x)$',
      xlog: '$x/\\log x$',
      low: 'нижняя граница',
      up: 'верхняя граница',
      ratio: '$\\pi(x)\\log x/x$',
      legPi: 'π(x)',
      legX: 'x/log x',
      legB: 'границы теоремы 5.2',
      legL: 'формула Лежандра',
      aria1: 'График функции π(x), x/log x и границ теоремы 5.2',
      note1: (x, p, lo, up) => 'При x = ' + x + ': ' + lo + ' < π(x) = ' + p + ' < ' + up + ' — неравенства теоремы 5.2 выполнены.',
      prog: 'прогрессия',
      N: '$N$',
      n: '$n$',
      cnt: (r, m) => '≡ ' + r + ' (mod ' + m + ')',
      count: 'простых $\\leqslant N$ в классе',
      Mlab: 'число из доказательства',
      fac: 'разложение',
      found: 'нужный множитель',
      none: 'нет',
      aria2: 'Таблица чисел по остаткам и число простых в каждом классе',
      rows: 'остаток',
      barsTitle: (N) => 'Число простых ≤ ' + N + ' в каждом классе остатков',
      note2: (form, n, M, f, q) => 'n = ' + n + ': M = ' + form + ' = ' + M + ' = ' + f + '; простой множитель ' + q + ' имеет нужный вид и больше n = ' + n + '.',
      noteN1: 'При n = 1 число (1!)² + 1 = 2 чётное — поэтому в доказательстве теоремы 5.5 берётся n > 1.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      title1: 'The function $\\pi(x)$ and Chebyshev’s inequalities',
      title2: 'Primes in arithmetic progressions',
      range: 'up to $x$',
      point: 'point $x$',
      pi: '$\\pi(x)$',
      xlog: '$x/\\log x$',
      low: 'lower bound',
      up: 'upper bound',
      ratio: '$\\pi(x)\\log x/x$',
      legPi: 'π(x)',
      legX: 'x/log x',
      legB: 'bounds of Theorem 5.2',
      legL: 'Legendre’s formula',
      aria1: 'Graph of π(x), x/log x and the bounds of Theorem 5.2',
      note1: (x, p, lo, up) => 'At x = ' + x + ': ' + lo + ' < π(x) = ' + p + ' < ' + up + ' — the inequalities of Theorem 5.2 hold.',
      prog: 'progression',
      N: '$N$',
      n: '$n$',
      cnt: (r, m) => '≡ ' + r + ' (mod ' + m + ')',
      count: 'primes $\\leqslant N$ in the class',
      Mlab: 'number from the proof',
      fac: 'factorization',
      found: 'required factor',
      none: 'none',
      aria2: 'Table of numbers by residues and the number of primes in each class',
      rows: 'residue',
      barsTitle: (N) => 'Number of primes ≤ ' + N + ' in each residue class',
      note2: (form, n, M, f, q) => 'n = ' + n + ': M = ' + form + ' = ' + M + ' = ' + f + '; the prime factor ' + q + ' has the required form and exceeds n = ' + n + '.',
      noteN1: 'For n = 1 the number (1!)² + 1 = 2 is even — this is why the proof of Theorem 5.5 takes n > 1.',
    },
    uz: {
      fig: (n) => 'Rasm ' + n,
      title1: '$\\pi(x)$ funksiya va Chebishev tengsizliklari',
      title2: 'Arifmetik progressiyalardagi tub sonlar',
      range: '$x$ gacha',
      point: '$x$ nuqta',
      pi: '$\\pi(x)$',
      xlog: '$x/\\log x$',
      low: 'quyi chegara',
      up: 'yuqori chegara',
      ratio: '$\\pi(x)\\log x/x$',
      legPi: 'π(x)',
      legX: 'x/log x',
      legB: '5.2-teorema chegaralari',
      legL: 'Lejandr formulasi',
      aria1: 'π(x), x/log x va 5.2-teorema chegaralari grafigi',
      note1: (x, p, lo, up) => 'x = ' + x + ' da: ' + lo + ' < π(x) = ' + p + ' < ' + up + ' — 5.2-teorema tengsizliklari bajariladi.',
      prog: 'progressiya',
      N: '$N$',
      n: '$n$',
      cnt: (r, m) => '≡ ' + r + ' (mod ' + m + ')',
      count: 'sinfdagi $\\leqslant N$ tub sonlar',
      Mlab: 'isbotdagi son',
      fac: 'yoyilma',
      found: 'kerakli ko‘paytuvchi',
      none: 'yo‘q',
      aria2: 'Sonlarning qoldiqlar bo‘yicha jadvali va har bir sinfdagi tub sonlar soni',
      rows: 'qoldiq',
      barsTitle: (N) => 'Har bir qoldiqlar sinfidagi ≤ ' + N + ' tub sonlar soni',
      note2: (form, n, M, f, q) => 'n = ' + n + ': M = ' + form + ' = ' + M + ' = ' + f + '; ' + q + ' tub ko‘paytuvchi kerakli ko‘rinishda va n = ' + n + ' dan katta.',
      noteN1: 'n = 1 da (1!)² + 1 = 2 juft son — shuning uchun 5.5-teorema isbotida n > 1 olinadi.',
    },
  });

  /* ------------------------------ решето до 100 000 ------------------------------ */
  const NMAX = 100000;
  const isP = new Uint8Array(NMAX + 1).fill(1);
  isP[0] = 0;
  isP[1] = 0;
  for (let i = 2; i * i <= NMAX; i++) if (isP[i]) for (let j = i * i; j <= NMAX; j += i) isP[j] = 0;
  const PI = new Uint32Array(NMAX + 1);
  for (let i = 1; i <= NMAX; i++) PI[i] = PI[i - 1] + isP[i];
  const pi = (x) => (x < 2 ? 0 : PI[Math.min(NMAX, Math.floor(x))]);

  const LN2 = Math.log(2);
  const lower = (x) => (LN2 * x) / Math.log(x) - 2;
  const upper = (x) => (4 * LN2 * x) / Math.log(x) + Math.log2(x);
  const xlog = (x) => x / Math.log(x);
  const legendre = (x) => x / (Math.log(x) - 1.08366);

  const plotWidth = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const big = (n) => {
    // целое с узким пробелом между разрядами (как в тексте урока), без десятичной части
    const s = String(Math.round(n));
    return s.length <= 4 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, MC.lang === 'en' ? ',' : ' ');
  };
  function onResize(fig, getW, draw) {
    let tm = null;
    window.addEventListener('resize', () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (plotWidth(fig.plot) !== getW()) draw();
      }, 150);
    });
  }
  function legend(items) {
    const box = H('div', { class: 'fig-legend' });
    box.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;color:var(--fg2)';
    items.forEach(([color, dash, label]) => {
      const sw = H('span');
      sw.style.cssText = 'display:inline-block;width:22px;height:0;border-top:2px ' + (dash ? 'dashed ' : 'solid ') + color + ';vertical-align:middle;margin-right:6px';
      box.appendChild(H('span', null, sw, label));
    });
    return box;
  }

  /* ---------------------- Рисунок 1: π(x), x/log x, границы ---------------------- */
  MC.widget('prime-count', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.title1 });
    const RANGES = [100, 1000, 10000, 100000];
    const st = { X: RANGES.includes(cfg.range) ? cfg.range : 100, t: 0.5 };
    const sx = () => 2 + st.t * (st.X - 2);
    const seg = F.seg(
      RANGES.map((v) => ({ value: v, label: v >= 10000 ? '$10^' + Math.round(Math.log10(v)) + '$' : String(v) })),
      st.X,
      (v) => {
        st.X = v;
        draw();
      },
      T.range.replace(/\$/g, ''),
    );
    const sl = F.slider({
      label: T.point,
      min: 0,
      max: 1,
      step: 0.001,
      value: st.t,
      fmt: () => U.fmt(sx(), sx() < 100 ? 1 : 0),
      oninput: (v) => {
        st.t = v;
        draw();
      },
    });
    fig.controls.append(H('div', { class: 'ctl' }, H('span', null, F.rich(T.range)), seg.el), sl.el,
      legend([['var(--accent)', false, T.legPi], ['var(--fg)', false, T.legX], ['var(--warm)', false, T.legB], ['var(--teal)', true, T.legL]]));
    const ro = F.readout(fig.readout, [
      { key: 'pi', label: T.pi },
      { key: 'xl', label: T.xlog },
      { key: 'lo', label: T.low },
      { key: 'up', label: T.up },
      { key: 'r', label: T.ratio },
    ]);

    let p = null;
    let W = 0;
    function build() {
      W = plotWidth(fig.plot);
      fig.plot.replaceChildren();
      p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.85 : 0.55)), x: [0, st.X], y: [0, 1], label: T.aria1, margin: { l: 52, r: 14, t: 14, b: 30 } });
    }
    function stairs(X) {
      const pts = [];
      if (X <= 1000) {
        pts.push([0, 0], [2, 0]);
        for (let k = 2; k <= X; k++) {
          if (isP[k]) {
            pts.push([k, PI[k] - 1], [k, PI[k]]);
          }
        }
        pts.push([X, PI[X]]);
      } else {
        const n = 900;
        for (let i = 0; i <= n; i++) {
          const x = (X * i) / n;
          pts.push([x, pi(x)]);
        }
      }
      return pts;
    }
    function draw() {
      if (!p || plotWidth(fig.plot) !== W) build();
      const ymax = upper(st.X) * 1.04;
      p.setDomain([0, st.X], [0, ymax]);
      p.clear();
      p.axes({ xLabel: 'x', yLabel: '' });
      p.fn(lower, 'curve warm', { from: 2, to: st.X, n: 300 });
      p.fn(upper, 'curve warm', { from: 2, to: st.X, n: 300 });
      p.fn(legendre, 'curve teal dash thin', { from: Math.max(6, st.X * 0.01), to: st.X, n: 300 });
      p.fn(xlog, 'curve', { from: 2, to: st.X, n: 300 });
      p.path(stairs(st.X), 'curve accent');
      sl.set(st.t);
      const x = sx();
      const pv = pi(x);
      p.seg(x, 0, x, ymax, 'guide');
      p.dot(x, pv, 'accent', 5);
      const d = x < 100 ? 2 : x < 1000 ? 1 : 0;
      ro.set('pi', String(pv), 'accent');
      ro.set('xl', U.fmt(xlog(x), d));
      ro.set('lo', U.fmt(lower(x), d), 'warm');
      ro.set('up', U.fmt(upper(x), d), 'warm');
      ro.set('r', U.fmt((pv * Math.log(x)) / x, 3));
      fig.note.textContent = T.note1(U.fmt(x, x < 100 ? 1 : 0), pv, U.fmt(lower(x), d), U.fmt(upper(x), d));
    }
    draw();
    onResize(fig, () => W, draw);
  });

  /* -------------------- Рисунок 2: простые в прогрессиях -------------------- */
  const MODES = {
    a: { m: 4, r: 3, label: '$4n + 3$', M: (n, f) => 4 * f - 1, form: (n) => '4·' + n + '! − 1' },
    b: { m: 6, r: 5, label: '$6n + 5$', M: (n, f) => 6 * f - 1, form: (n) => '6·' + n + '! − 1' },
    c: { m: 4, r: 1, label: '$4n + 1$', M: (n, f) => f * f + 1, form: (n) => '(' + n + '!)² + 1' },
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const fact = (n) => {
    let f = 1;
    for (let i = 2; i <= n; i++) f *= i;
    return f;
  };
  function factorize(N) {
    // N < 2^53; пробные деления до √N (для (10!)² + 1 ≈ 1,3·10^13 — до 3,7·10^6)
    const out = [];
    let x = N;
    for (let d = 2; d * d <= x; d += d === 2 ? 1 : 2) {
      while (x % d === 0) {
        out.push(d);
        x /= d;
      }
    }
    if (x > 1) out.push(x);
    return out;
  }

  MC.widget('prime-progressions', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.title2 });
    const st = { mode: 'a', N: 1000, n: 4 };
    const seg = F.seg(Object.keys(MODES).map((k) => ({ value: k, label: MODES[k].label })), st.mode, (v) => {
      st.mode = v;
      draw();
    }, T.prog);
    const sN = F.slider({
      label: T.N,
      min: 2,
      max: 5,
      step: 0.01,
      value: 3,
      map: (v) => Math.round(Math.pow(10, v)),
      fmt: (v) => big(v),
      oninput: (v) => {
        st.N = v;
        draw();
      },
    });
    const sn = F.slider({
      label: T.n,
      min: 1,
      max: 10,
      step: 1,
      value: st.n,
      fmt: (v) => String(v),
      oninput: (v) => {
        st.n = v;
        draw();
      },
    });
    fig.controls.append(H('div', { class: 'ctl' }, H('span', null, T.prog), seg.el), sN.el, sn.el);
    const ro = F.readout(fig.readout, [
      { key: 'cnt', label: T.count },
      { key: 'M', label: T.Mlab },
      { key: 'f', label: T.fac },
      { key: 'q', label: T.found },
    ]);

    let W = 0;
    function draw() {
      W = plotWidth(fig.plot);
      const md = MODES[st.mode];
      const m = md.m;
      const R = m === 4 ? 10 : 8;
      const left = 0;
      const head = 26;
      const cw = Math.floor((W - left) / m);
      const ch = 28;
      const gridH = head + R * ch;
      const barTop = gridH + 34;
      const bh = 22;
      const height = barTop + m * (bh + 6) + 8;
      const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + height, width: W, height, role: 'img', 'aria-label': T.aria2 });
      for (let r = 0; r < m; r++) {
        const x = left + r * cw;
        svg.appendChild(S('text', { x: x + cw / 2, y: head / 2 + 2, style: 'font-size: 13px; fill: var(--fg3); text-anchor: middle; dominant-baseline: central' }, T.cnt(r, m)));
        if (r === md.r) svg.appendChild(S('rect', { x: x + 2, y: head, width: cw - 4, height: R * ch, rx: 4, style: 'fill: var(--accent-soft)' }));
        for (let k = 0; k < R; k++) {
          const v = k * m + r;
          const y = head + k * ch;
          const pr = isP[v] === 1;
          const target = pr && r === md.r;
          if (pr) svg.appendChild(S('rect', { x: x + cw / 2 - 20, y: y + 3, width: 40, height: ch - 6, rx: 4, style: 'fill: none; stroke: ' + (target ? 'var(--accent)' : 'var(--line2)') + '; stroke-width: ' + (target ? 2 : 1.2) }));
          svg.appendChild(S('text', { x: x + cw / 2, y: y + ch / 2, style: 'font-family: var(--math); font-size: 16px; text-anchor: middle; dominant-baseline: central; fill: ' + (target ? 'var(--accent)' : pr ? 'var(--fg)' : 'var(--fg4)') }, String(v)));
        }
      }
      // счёт простых по классам
      const counts = new Array(m).fill(0);
      for (let v = 2; v <= st.N; v++) if (isP[v]) counts[v % m]++;
      const cmax = Math.max(...counts, 1);
      svg.appendChild(S('text', { x: 0, y: gridH + 18, style: 'font-size: 13px; fill: var(--fg3); dominant-baseline: central' }, T.barsTitle(big(st.N))));
      const lab = 92;
      const bw = W - lab - 64;
      for (let r = 0; r < m; r++) {
        const y = barTop + r * (bh + 6);
        const cop = gcd(r, m) === 1;
        const col = r === md.r ? 'var(--accent)' : cop ? 'var(--fg3)' : 'var(--fg4)';
        svg.appendChild(S('text', { x: 0, y: y + bh / 2, style: 'font-size: 13px; fill: var(--fg2); dominant-baseline: central' }, T.cnt(r, m)));
        svg.appendChild(S('rect', { x: lab, y, width: Math.max(1, (bw * counts[r]) / cmax), height: bh, rx: 3, style: 'fill: ' + col + (r === md.r ? '' : '; opacity: .45') }));
        svg.appendChild(S('text', { x: lab + Math.max(1, (bw * counts[r]) / cmax) + 6, y: y + bh / 2, style: 'font-family: var(--math); font-size: 15px; fill: var(--fg); dominant-baseline: central' }, big(counts[r])));
      }
      fig.plot.replaceChildren(svg);
      ro.set('cnt', T.cnt(md.r, md.m) + ': ' + big(counts[md.r]), 'accent');

      // число из доказательства
      const n = st.n;
      if (st.mode === 'c' && n === 1) {
        ro.set('M', '2');
        ro.set('f', '2');
        ro.set('q', T.none, 'warm');
        fig.note.textContent = T.noteN1;
        return;
      }
      const M = md.M(n, fact(n));
      const fs = factorize(M);
      const q = fs.find((d) => d % md.m === md.r && d > n);
      const fstr = fs.join(' · ');
      ro.set('M', md.form(n) + ' = ' + big(M));
      ro.set('f', fstr);
      ro.set('q', q ? big(q) : T.none, q ? 'accent' : 'warm');
      fig.note.textContent = q ? T.note2(md.form(n), n, big(M), fstr, big(q)) : '';
    }
    draw();
    onResize(fig, () => W, draw);
  });
})();
