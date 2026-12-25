/* Урок 7.76 «Полиномы над полем действительных чисел» (Куликов, гл. 16, § 2):
 * рисунок 1 «Сопряжённая пара корней» — корни c, α, β кубического полинома f = (x − c)(x − α)(x − β) на
 *   комплексной плоскости; в режиме «пара» β = ᾱ и коэффициенты f действительны (теорема 2.2, множитель
 *   (x − a)² + b²), в режиме «свободный β» коэффициенты действительны, только когда β = ᾱ;
 * рисунок 2 «Разложение над R» — полиномы упражнений: график y = f(x), корни на комплексной плоскости
 *   (сопряжённые пары), разложение на неприводимые над R множители и чётность числа корней (следствия 2.6–2.8). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Сопряжённая пара корней и действительные коэффициенты',
      t2: 'Разложение на неприводимые над $\\mathbf{R}$ множители',
      aria1: 'Комплексная плоскость: корни c, α и β кубического полинома',
      aria2: 'График полинома y = f(x) и его действительные корни',
      aria3: 'Все корни полинома на комплексной плоскости',
      mode: 'режим', mPair: 'Сопряжённая пара', mFree: 'Свободный корень $\\beta$',
      poly: 'полином',
      k2: 'при $x^2$', k1: 'при $x$', k0: 'свободный член',
      n: 'степень $n$', r: 'действительных $r$', m: 'мнимых', par: 'чётность',
      odd: '$n$ и $r$ нечётны', even: '$n$ и $r$ чётны',
      real: (tex) => 'Все коэффициенты действительны: $f = ' + tex + '$.',
      pairNote: (a, b) => 'Корни $\\alpha = ' + a + '$ и $\\overline{\\alpha} = ' + b + '$ зеркальны относительно действительной оси; их произведение $(x - \\alpha)(x - \\overline{\\alpha})$ — действительный трёхчлен.',
      onAxis: 'Корень $\\alpha$ лежит на оси — он действительный, и $\\overline{\\alpha} = \\alpha$ (двукратный корень).',
      freeBad: 'Коэффициенты не действительные: среди корней есть мнимый, а сопряжённого к нему нет. По теореме 2.2 так у полинома с действительными коэффициентами не бывает. Подведите $\\beta$ к отражению $\\alpha$ (пустой кружок) или поставьте $\\alpha$ и $\\beta$ на ось.',
      freeOk: (tex) => '$\\beta = \\overline{\\alpha}$: коэффициенты стали действительными, $f = ' + tex + '$.',
      freeReal: (tex) => 'Все три корня действительны, коэффициенты тоже: $f = ' + tex + '$.',
      fNote: (tex, n, r, m) => 'Над $\\mathbf{R}$: $f = ' + tex + '$. Степень $n = ' + n + '$: действительных корней $' + r + '$, мнимых $' + m + '$ ($' + m / 2 + '$ ' + (m / 2 === 1 ? 'пара' : m / 2 >= 2 && m / 2 <= 4 ? 'пары' : 'пар') + '), $n = ' + r + ' + ' + m + '$.',
      mult: ' Корень $0$ двукратный: с кратностью действительных корней два, различный — один.',
      approx: ' Коэффициенты множителей округлены до тысячных.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'A conjugate pair of roots and real coefficients',
      t2: 'Factoring into polynomials irreducible over $\\mathbf{R}$',
      aria1: 'Complex plane: roots c, α and β of a cubic polynomial',
      aria2: 'Graph of the polynomial y = f(x) and its real roots',
      aria3: 'All roots of the polynomial in the complex plane',
      mode: 'mode', mPair: 'Conjugate pair', mFree: 'Free root $\\beta$',
      poly: 'polynomial',
      k2: 'coefficient of $x^2$', k1: 'of $x$', k0: 'constant term',
      n: 'degree $n$', r: 'real $r$', m: 'imaginary', par: 'parity',
      odd: '$n$, $r$ odd', even: '$n$, $r$ even',
      real: (tex) => 'All coefficients are real: $f = ' + tex + '$.',
      pairNote: (a, b) => 'The roots $\\alpha = ' + a + '$ and $\\overline{\\alpha} = ' + b + '$ are mirror images in the real axis; their product $(x - \\alpha)(x - \\overline{\\alpha})$ is a real quadratic.',
      onAxis: 'The root $\\alpha$ lies on the axis — it is real, and $\\overline{\\alpha} = \\alpha$ (a double root).',
      freeBad: 'The coefficients are not real: one of the roots is imaginary, but its conjugate is not a root. By Theorem 2.2 this never happens for a polynomial with real coefficients. Move $\\beta$ to the reflection of $\\alpha$ (the hollow circle) or put both $\\alpha$ and $\\beta$ on the axis.',
      freeOk: (tex) => '$\\beta = \\overline{\\alpha}$: the coefficients became real, $f = ' + tex + '$.',
      freeReal: (tex) => 'All three roots are real, and so are the coefficients: $f = ' + tex + '$.',
      fNote: (tex, n, r, m) => 'Over $\\mathbf{R}$: $f = ' + tex + '$. Degree $n = ' + n + '$: $' + r + '$ real roots, $' + m + '$ imaginary ($' + m / 2 + '$ ' + (m / 2 === 1 ? 'pair' : 'pairs') + '), $n = ' + r + ' + ' + m + '$.',
      mult: ' The root $0$ is double: counted with multiplicity there are two real roots, one distinct.',
      approx: ' The coefficients of the factors are rounded to thousandths.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Qo‘shma ildizlar juftligi va haqiqiy koeffitsiyentlar',
      t2: '$\\mathbf{R}$ ustida keltirilmaydigan ko‘paytuvchilarga yoyish',
      aria1: 'Kompleks tekislik: kub polinomning c, α va β ildizlari',
      aria2: 'y = f(x) polinom grafigi va uning haqiqiy ildizlari',
      aria3: 'Polinomning barcha ildizlari kompleks tekislikda',
      mode: 'rejim', mPair: 'Qo‘shma juftlik', mFree: 'Erkin ildiz $\\beta$',
      poly: 'polinom',
      k2: '$x^2$ oldida', k1: '$x$ oldida', k0: 'ozod had',
      n: '$n$ daraja', r: 'haqiqiy $r$', m: 'mavhum', par: 'juft-toqlik',
      odd: '$n$, $r$ toq', even: '$n$, $r$ juft',
      real: (tex) => 'Barcha koeffitsiyentlar haqiqiy: $f = ' + tex + '$.',
      pairNote: (a, b) => '$\\alpha = ' + a + '$ va $\\overline{\\alpha} = ' + b + '$ ildizlar haqiqiy o‘qqa nisbatan simmetrik; ularning ko‘paytmasi $(x - \\alpha)(x - \\overline{\\alpha})$ — haqiqiy kvadrat uchhad.',
      onAxis: '$\\alpha$ ildiz o‘qda yotadi — u haqiqiy, $\\overline{\\alpha} = \\alpha$ (ikki karrali ildiz).',
      freeBad: 'Koeffitsiyentlar haqiqiy emas: ildizlar orasida mavhum ildiz bor, uning qo‘shmasi esa ildiz emas. 2.2-teoremaga ko‘ra haqiqiy koeffitsiyentli polinomda bunday bo‘lmaydi. $\\beta$ ni $\\alpha$ ning aksiga (bo‘sh doiracha) olib boring yoki $\\alpha$ va $\\beta$ ni o‘qqa qo‘ying.',
      freeOk: (tex) => '$\\beta = \\overline{\\alpha}$: koeffitsiyentlar haqiqiy bo‘ldi, $f = ' + tex + '$.',
      freeReal: (tex) => 'Uchala ildiz ham haqiqiy, koeffitsiyentlar ham: $f = ' + tex + '$.',
      fNote: (tex, n, r, m) => '$\\mathbf{R}$ ustida: $f = ' + tex + '$. Daraja $n = ' + n + '$: haqiqiy ildizlar $' + r + '$ ta, mavhum ildizlar $' + m + '$ ta ($' + m / 2 + '$ juft), $n = ' + r + ' + ' + m + '$.',
      mult: ' $0$ ildiz ikki karrali: karraliligi bilan haqiqiy ildizlar ikkita, turlisi — bitta.',
      approx: ' Ko‘paytuvchilar koeffitsiyentlari mingdan birgacha yaxlitlangan.',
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
  /** Число для табло: минус «−», десятичный разделитель по языку, до тысячных. */
  const num = (v) => {
    const r = Math.round(v * 1000) / 1000;
    if (Math.abs(r) < 1e-9) return '0';
    const s = Number.isInteger(r) ? String(Math.abs(r)) : U.fmt(Math.abs(r), 3);
    return (r < 0 ? '−' : '') + s;
  };
  /** То же для TeX: минус «-», запятая как {,}. */
  const tnum = (v) => num(v).replace('−', '-').replace(/,/g, '{,}');
  /** Комплексное число {re, im} в TeX. */
  function ctex(z) {
    const re = Math.abs(z.re) < 5e-3 ? 0 : z.re;
    const im = Math.abs(z.im) < 5e-3 ? 0 : z.im;
    if (im === 0) return tnum(re);
    const ai = Math.abs(im);
    const ip = (Math.abs(ai - 1) < 5e-3 ? '' : tnum(ai)) + 'i';
    if (re === 0) return (im < 0 ? '-' : '') + ip;
    return tnum(re) + (im < 0 ? ' - ' : ' + ') + ip;
  }
  /** Комплексное число для табло (без TeX). */
  function cstr(z) {
    const re = Math.abs(z.re) < 5e-3 ? 0 : z.re;
    const im = Math.abs(z.im) < 5e-3 ? 0 : z.im;
    if (im === 0) return num(re);
    const ai = Math.abs(im);
    const ip = (Math.abs(ai - 1) < 5e-3 ? '' : num(ai)) + 'i';
    if (re === 0) return (im < 0 ? '−' : '') + ip;
    return num(re) + (im < 0 ? ' − ' : ' + ') + ip;
  }
  const C = {
    add: (p, q) => ({ re: p.re + q.re, im: p.im + q.im }),
    mul: (p, q) => ({ re: p.re * q.re - p.im * q.im, im: p.re * q.im + p.im * q.re }),
    neg: (p) => ({ re: -p.re, im: -p.im }),
  };
  /** «(x − c)» в TeX. */
  const lin = (c) => (Math.abs(c) < 5e-3 ? 'x' : '(x ' + (c < 0 ? '+ ' + tnum(-c) : '- ' + tnum(c)) + ')');
  /** «[(x − a)^2 + b^2]» в TeX. */
  function quadTex(a, b) {
    const xa = Math.abs(a) < 5e-3 ? 'x^2' : '(x ' + (a < 0 ? '+ ' + tnum(-a) : '- ' + tnum(a)) + ')^2';
    const bb = Math.abs(Math.abs(b) - 1) < 5e-3 ? '1' : tnum(Math.abs(b)) + '^2';
    return '\\bigl[' + xa + ' + ' + bb + '\\bigr]';
  }

  /* ------------------- Рисунок 1: сопряжённая пара ------------------- */
  MC.widget('conjroots', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let mode = 'pair';
    const st = { a: { re: 1, im: 1.5 }, c: -1.5, b: { re: 0.5, im: -1 } };
    const seg = F.seg([{ value: 'pair', label: T.mPair }, { value: 'free', label: T.mFree }], mode, (v) => {
      mode = v;
      if (mode === 'free') st.b = { re: st.a.re - 0.8, im: -st.a.im + 0.6 };
      build();
    }, T.mode);
    fig.controls.append(seg.el);
    const ro = F.readout(fig.readout, [
      { key: 'k2', label: T.k2 },
      { key: 'k1', label: T.k1 },
      { key: 'k0', label: T.k0 },
    ]);
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });
    const snap = (v) => Math.round(v * 10) / 10;
    let p = null;
    let hA = null;
    let hC = null;
    let hB = null;
    let XD = [-3, 3];
    let YD = [-2.4, 2.4];

    function build() {
      const W = width(fig);
      const Hh = Math.round(Math.min(W * 0.7, 400));
      fig.plot.replaceChildren();
      p = new MC.Plot(fig.plot, { width: W, height: Hh, x: [-3, 3], y: [-2.4, 2.4], equal: true, label: T.aria1 });
      XD = p.xd.slice();
      YD = p.yd.slice();
      p.axes({ xLabel: 'Re', yLabel: 'Im' });
      const lim = (v, d) => U.clamp(v, d[0] + 0.2, d[1] - 0.2);
      hA = p.handle(st.a.re, st.a.im, (q) => {
        st.a = { re: snap(lim(q.x, XD)), im: snap(lim(q.y, YD)) };
        draw();
      }, 'accent');
      hC = p.handle(st.c, 0, (q) => {
        st.c = snap(lim(q.x, XD));
        draw();
      }, 'accent');
      hB = p.handle(st.b.re, st.b.im, (q) => {
        let b = { re: snap(lim(q.x, XD)), im: snap(lim(q.y, YD)) };
        if (Math.abs(b.re - st.a.re) < 0.25 && Math.abs(b.im + st.a.im) < 0.25) b = { re: st.a.re, im: -st.a.im };
        st.b = b;
        draw();
      }, 'warm');
      hB.el.style.display = mode === 'free' ? '' : 'none';
      draw();
    }

    function draw() {
      const W = width(fig);
      const small = W < 460;
      const a = st.a;
      const b = mode === 'pair' ? { re: a.re, im: -a.im } : st.b;
      const c = { re: st.c, im: 0 };
      p.clear('main');
      hA.place(a.re, a.im);
      hC.place(st.c, 0);
      if (mode === 'free') hB.place(b.re, b.im);
      // отражение α (пунктир) — куда должен попасть β
      const conj = { re: a.re, im: -a.im };
      if (Math.abs(a.im) > 1e-9) {
        p.seg(a.re, a.im, conj.re, conj.im, 'curve dash', 'main');
        if (mode === 'free') p.dot(conj.re, conj.im, 'hollow', small ? 6 : 7, 'main');
      }
      if (mode === 'pair') p.dot(b.re, b.im, 'warm', small ? 5 : 6, 'main');
      const lb = { layer: 'main', dx: 10, dy: -8 };
      p.text(a.re, a.im, 'α', 'lbl accent', lb);
      p.text(st.c, 0, 'c', 'lbl accent', { layer: 'main', dx: -4, dy: 22 });
      if (mode === 'pair') p.text(b.re, b.im, 'ᾱ', 'lbl warm', { layer: 'main', dx: 10, dy: 16 });
      else p.text(b.re, b.im, 'β', 'lbl warm', { layer: 'main', dx: 10, dy: 16 });

      // f = x³ − e1 x² + e2 x − e3
      const e1 = C.add(C.add(c, a), b);
      const e2 = C.add(C.add(C.mul(c, a), C.mul(c, b)), C.mul(a, b));
      const e3 = C.mul(C.mul(c, a), b);
      const k2 = C.neg(e1);
      const k1 = e2;
      const k0 = C.neg(e3);
      ro.set('k2', cstr(k2));
      ro.set('k1', cstr(k1));
      ro.set('k0', cstr(k0));
      const isReal = [k2, k1, k0].every((z) => Math.abs(z.im) < 5e-3);
      let tex;
      if (Math.abs(a.im) < 1e-9 && Math.abs(b.im) < 1e-9) tex = lin(c.re) + lin(a.re) + lin(b.re);
      else tex = lin(c.re) + quadTex(a.re, a.im);
      if (mode === 'pair') {
        let s = T.real(tex) + ' ';
        s += Math.abs(a.im) < 1e-9 ? T.onAxis : T.pairNote(ctex(a), ctex(conj));
        setNote(fig.note, s);
      } else if (!isReal) setNote(fig.note, T.freeBad);
      else if (Math.abs(a.im) < 1e-9) setNote(fig.note, T.freeReal(tex));
      else setNote(fig.note, T.freeOk(tex));
    }

    build();
    onResize(build);
  });

  /* ------------------- Рисунок 2: разложение над R ------------------- */
  const S3 = Math.sqrt(3);
  const c72 = Math.cos((2 * Math.PI) / 5);
  const s72 = Math.sin((2 * Math.PI) / 5);
  const c144 = Math.cos((4 * Math.PI) / 5);
  const s144 = Math.sin((4 * Math.PI) / 5);
  // Корни и разложения проверены sympy.factor / numpy.roots.
  const POLYS = [
    { label: '2 (a)', co: [1, 0, 1, 2], real: [-1], pairs: [[0.5, Math.sqrt(7) / 2]],
      tex: '(x + 1)(x^2 - x + 2)', x: [-2, 1.6], y: [-6, 8], cx: [-2, 2], cy: [-2, 2] },
    { label: '2 (b)', co: [1, 0, 2, 0, 4], real: [], pairs: [[Math.SQRT1_2, Math.sqrt(6) / 2], [-Math.SQRT1_2, Math.sqrt(6) / 2]],
      tex: '(x^2 - \\sqrt{2}x + 2)(x^2 + \\sqrt{2}x + 2)', x: [-1.8, 1.8], y: [-2, 16], cx: [-2, 2], cy: [-2, 2] },
    { label: '2 (c)', co: [1, 0, 0, 0, 0, -1], real: [1], pairs: [[c72, s72], [c144, s144]],
      tex: '(x - 1)\\bigl(x^2 + \\tfrac{1 - \\sqrt{5}}{2}x + 1\\bigr)\\bigl(x^2 + \\tfrac{1 + \\sqrt{5}}{2}x + 1\\bigr)', x: [-1.6, 1.6], y: [-6, 6], cx: [-1.6, 1.6], cy: [-1.6, 1.6] },
    { label: '2 (d)', co: [1, 0, -1, 0, 1], real: [], pairs: [[S3 / 2, 0.5], [-S3 / 2, 0.5]],
      tex: '(x^2 - \\sqrt{3}x + 1)(x^2 + \\sqrt{3}x + 1)', x: [-1.6, 1.6], y: [-1, 4], cx: [-1.6, 1.6], cy: [-1.6, 1.6] },
    { label: '3', co: [1, 0, 0, 0, 4], real: [], pairs: [[1, 1], [-1, 1]],
      tex: '(x^2 - 2x + 2)(x^2 + 2x + 2)', x: [-1.8, 1.8], y: [-2, 12], cx: [-2, 2], cy: [-2, 2] },
    { label: '1', co: [1, 4 - Math.PI, 10 - 4 * Math.PI, 12 - 10 * Math.PI, 8 - 12 * Math.PI, -8 * Math.PI], real: [Math.PI], pairs: [[-1, 1], [-1, S3]],
      tex: '(x - \\pi)(x^2 + 2x + 2)(x^2 + 2x + 4)', x: [-2.5, 3.6], y: [-160, 120], cx: [-2.5, 3.6], cy: [-2.2, 2.2] },
    { label: '$x^5 - x - 1$', co: [1, 0, 0, 0, -1, -1], real: [1.1673039783], pairs: [[0.1812324445, 1.0839541013], [-0.7648844336, 0.352471546]],
      tex: '(x - 1{,}167)(x^2 - 0{,}362x + 1{,}208)(x^2 + 1{,}530x + 0{,}709)', approx: true, x: [-1.5, 1.6], y: [-4, 4], cx: [-1.6, 1.6], cy: [-1.6, 1.6] },
    { label: '$x^4 + x^2$', co: [1, 0, 1, 0, 0], real: [0, 0], pairs: [[0, 1]],
      tex: 'x \\cdot x\\,(x^2 + 1)', mult: true, x: [-1.5, 1.5], y: [-1, 4], cx: [-1.6, 1.6], cy: [-1.6, 1.6] },
  ];
  const horner = (co, x) => co.reduce((s, c) => s * x + c, 0);

  MC.widget('realfactor', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.poly || 0;
    const seg = F.seg(POLYS.map((P, i) => ({ value: i, label: P.label })), pi, (v) => {
      pi = v;
      draw();
    }, T.poly);
    fig.controls.append(seg.el);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.n },
      { key: 'r', label: T.r },
      { key: 'm', label: T.m },
      { key: 'p', label: T.par },
    ]);
    const parCell = fig.readout.querySelectorAll('b')[3];

    function draw() {
      const P = POLYS[pi];
      const W = width(fig);
      const small = W < 460;
      fig.plot.replaceChildren();
      const box1 = H('div');
      const box2 = H('div');
      fig.plot.append(box1, box2);
      const p1 = new MC.Plot(box1, { width: W, height: Math.round(Math.min(W * 0.5, 260)), x: P.x, y: P.y, label: T.aria2, margin: { l: P.y[1] > 50 ? 48 : 40 } });
      p1.axes({ xLabel: 'x', yLabel: 'y' });
      p1.fn((x) => horner(P.co, x), 'curve');
      const seen = new Set();
      for (const r of P.real) {
        if (seen.has(r)) continue;
        seen.add(r);
        p1.dot(r, 0, 'accent', small ? 4.5 : 5.5);
      }
      const p2 = new MC.Plot(box2, { width: W, height: Math.round(Math.min(W * 0.55, 280)), x: P.cx, y: P.cy, equal: true, label: T.aria3 });
      p2.axes({ xLabel: 'Re', yLabel: 'Im' });
      for (const [a, b] of P.pairs) {
        p2.seg(a, b, a, -b, 'curve dash');
        p2.dot(a, b, 'warm', small ? 4.5 : 5.5);
        p2.dot(a, -b, 'warm', small ? 4.5 : 5.5);
      }
      const seen2 = new Set();
      for (const r of P.real) {
        if (seen2.has(r)) {
          p2.text(r, 0, '×2', 'lbl accent', { dx: 8, dy: -8 });
          p1.text(r, 0, '×2', 'lbl accent', { dx: 8, dy: -8 });
          continue;
        }
        seen2.add(r);
        p2.dot(r, 0, 'accent', small ? 4.5 : 5.5);
      }
      const n = P.co.length - 1;
      const r = P.real.length;
      const m = 2 * P.pairs.length;
      ro.set('n', String(n));
      ro.set('r', String(r));
      ro.set('m', String(m));
      parCell.replaceChildren(F.rich(n % 2 ? T.odd : T.even));
      let s = T.fNote(P.tex, n, r, m);
      if (P.mult) s += T.mult;
      if (P.approx) s += T.approx;
      setNote(fig.note, s);
    }

    draw();
    onResize(draw);
  });
})();
