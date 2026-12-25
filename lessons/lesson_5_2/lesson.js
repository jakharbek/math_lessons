/* Урок 5.2 «Случайная величина»: распределение и функция распределения (dist), среднее как точка равновесия (balance),
 * ковариация (cov), распределение выборочного среднего (sample-mean).
 * Случайность — Mulberry32 по зерну. Чистая математика — MC.rvLesson, её проверяет
 * tests/js/lessons_probability.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------------- вычисления ------------------------------------- */
  /** Генератор Mulberry32: зерно → функция, которая выдаёт числа из [0; 1). */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** P(X = k) для биномиального распределения. */
  function binom(n, p, k) {
    if (k < 0 || k > n || k !== Math.floor(k)) return 0;
    let c = 1;
    for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
    return c * p ** k * (1 - p) ** (n - k);
  }
  /** Распределения рисунка 1: f — вероятность значения или плотность, F — функция распределения. */
  const DIST = {
    binom: { discrete: true, f: (x) => binom(10, 0.2, x), F: (x) => {
      let s = 0;
      for (let k = 0; k <= Math.min(10, Math.floor(x + 1e-9)); k++) s += binom(10, 0.2, k);
      return s;
    }, mean: 2, var: 1.6 },
    unif: { f: (x) => (x >= 2 && x <= 8 ? 1 / 6 : 0), F: (x) => (x < 2 ? 0 : x > 8 ? 1 : (x - 2) / 6), mean: 5, var: 3 },
    exp: { f: (x) => (x < 0 ? 0 : 0.5 * Math.exp(-0.5 * x)), F: (x) => (x < 0 ? 0 : 1 - Math.exp(-0.5 * x)), mean: 2, var: 4 },
  };
  /** Среднее и дисперсия распределения с вероятностями p[i] в точках i. */
  function moments(p) {
    const m = p.reduce((s, q, i) => s + q * i, 0);
    const m2 = p.reduce((s, q, i) => s + q * i * i, 0);
    return { mean: m, second: m2, var: p.reduce((s, q, i) => s + q * (i - m) ** 2, 0) };
  }
  /** Вероятность точки i становится v, остальные меняются пропорционально: сумма остаётся 1. */
  function setProb(p, i, v) {
    const rest = 1 - p[i];
    return p.map((q, j) => (j === i ? v : rest > 1e-9 ? (q * (1 - v)) / rest : (1 - v) / (p.length - 1)));
  }
  const PRESETS = {
    spam: [0, 1, 2, 3, 4, 5, 6].map((k) => binom(3, 0.2, k)),
    die: [0, 1, 1, 1, 1, 1, 1].map((v) => v / 6),
    ends: [0.5, 0, 0, 0, 0, 0, 0.5],
  };
  /** Облако точек. line — выборочная корреляция равна rho точно; parabola и ring — зависимость при нулевой ковариации. */
  function cloud(kind, rho, n = 80) {
    if (kind === 'parabola') return Array.from({ length: n }, (_, i) => -2 + (4 * i) / (n - 1)).map((x) => [x, x * x - 1.4]);
    if (kind === 'ring') return Array.from({ length: n }, (_, i) => (2 * Math.PI * (i + 0.5)) / n).map((a) => [1.8 * Math.cos(a), 1.8 * Math.sin(a)]);
    const r = rng(3);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    const std = (a) => {
      const m = a.reduce((s, v) => s + v, 0) / n;
      const s = Math.sqrt(a.reduce((q, v) => q + (v - m) ** 2, 0) / n);
      return a.map((v) => (v - m) / s);
    };
    const u = std(Array.from({ length: n }, gauss));
    let v = std(Array.from({ length: n }, gauss));
    const c = u.reduce((s, x, i) => s + x * v[i], 0) / n;
    v = std(v.map((y, i) => y - c * u[i]));
    return u.map((x, i) => [x, rho * x + Math.sqrt(1 - rho * rho) * v[i]]);
  }
  function covOf(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n;
    const my = pts.reduce((s, p) => s + p[1], 0) / n;
    const cov = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / n;
    const sx = Math.sqrt(pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0) / n);
    const sy = Math.sqrt(pts.reduce((s, p) => s + (p[1] - my) ** 2, 0) / n);
    return { mx, my, cov, sx, sy, rho: cov / (sx * sy) };
  }
  /** Источники рисунка 4: draw — одно значение, mu и sd — точные, eps — порог отклонения, x — область графика. */
  const SRC = {
    spam: { draw: (r) => (r() < 0.2 ? 1 : 0), mu: 0.2, sd: 0.4, eps: 0.1, x: [0, 1], lattice: true },
    exp: { draw: (r) => -Math.log(1 - r()), mu: 1, sd: 1, eps: 0.25, x: [0, 3] },
    unif: { draw: (r) => r(), mu: 0.5, sd: Math.sqrt(1 / 12), eps: 0.1, x: [0, 1] },
  };
  /** m выборочных средних по n наблюдений. */
  function means(kind, n, m, seed) {
    const r = rng(seed);
    const s = SRC[kind];
    return Array.from({ length: m }, () => {
      let t = 0;
      for (let i = 0; i < n; i++) t += s.draw(r);
      return t / n;
    });
  }
  MC.rvLesson = { rng, binom, DIST, moments, setProb, PRESETS, cloud, covOf, SRC, means };
  if (!MC.widget || !MC.Plot) return;

  const U = MC.util;
  const H = MC.h;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      d: {
        kicker: 'Рисунок 1', title: 'Распределение и функция распределения', aria1: 'Вероятности значений или плотность', aria2: 'Функция распределения F',
        kind: 'Распределение', binom: 'спам из 10', unif: 'равномерное', exp: 'показательное', x: 'точка $x$',
        cap1: 'вероятности $P(X = k)$', cap1c: 'плотность $f$: вероятность — площадь', cap2: 'функция распределения $F(x) = P(X \\le x)$',
        F: '$P(X \\le x)$', G: '$P(X \\gt x)$', at: '$P(X = x)$', f: 'плотность $f(x)$',
        jump: (k, p) => 'В точке ' + k + ' сосредоточена вероятность ' + p + ' — на столько и подскакивает F.',
        flat: 'Между целыми числами значений нет: F здесь горизонтальна.',
        cont: (p) => 'Закрашенная площадь ' + p + ' — это высота F в точке x. Отдельная точка имеет вероятность 0: F не подскакивает.',
        out: 'Здесь плотность равна нулю: площадь не накапливается, F горизонтальна.',
      },
      b: {
        kicker: 'Рисунок 2', title: 'Среднее — точка равновесия', aria: 'Столбики вероятностей на рычаге, опора под средним',
        set: 'Пример', spam: 'спам из 3', die: 'кость', ends: 'две крайности', m: '$\\mathbb{E}[X]$', v: '$\\mathrm{Var}(X)$', s: '$\\sigma$', big: 'самое вероятное', none: 'нет одного',
        weight: (k) => 'Вероятность значения ' + k,
        note: (m, s) => 'Опора стоит в точке ' + m + ': слева и справа моменты вероятностей равны. Отрезок под рычагом — от E[X] − σ до E[X] + σ, σ = ' + s + '.',
        odd: (m) => ' Самого значения ' + m + ' величина принять не может — это среднее, а не прогноз одного опыта.',
        one: 'Вся вероятность в одной точке: величина постоянна, дисперсия равна нулю.',
      },
      c: {
        kicker: 'Рисунок 3', title: 'Ковариация: знаки произведений', aria: 'Точки (X; Y) и прямые средних',
        kind: 'Данные', line: 'облако', parabola: 'парабола', ring: 'кольцо', rho: 'корреляция $\\rho$', cov: 'ковариация', r: 'корреляция $\\rho$', plus: 'произведение > 0', minus: 'произведение < 0',
        pos: 'Перевешивают синие: когда X выше своего среднего, Y в среднем тоже выше.',
        neg: 'Перевешивают оранжевые: когда X выше своего среднего, Y в среднем ниже.',
        zero: 'Вклады синих и оранжевых точек погасили друг друга. Связи по прямой нет.',
        full: 'Точки лежат на прямой: |ρ| = 1.',
        dep: 'Ковариация равна нулю, но Y зависит от X: зная X, мы сильно сужаем круг возможных Y. Нулевая ковариация не означает независимости.',
      },
      m: {
        kicker: 'Рисунок 4', title: 'Как сжимается распределение среднего', aria: 'Гистограмма выборочных средних',
        src: 'Наблюдения', spam: 'спам 0/1', exp: 'показательные', unif: 'равномерные', n: 'наблюдений $n$', again: 'Другие выборки',
        y: 'доля опытов', th: '$\\sigma/\\sqrt{n}$', sd: 'разброс средних', far: (e) => 'отклонений ≥ ' + e, ch: 'оценка Чебышёва',
        one: 'При n = 1 среднее — это само наблюдение: видно исходное распределение.',
        note: (n, q) => 'Чтобы полоса сузилась вдвое, n надо увеличить вчетверо. Сейчас n = ' + n + ': разброс одного наблюдения делится на √n = ' + q + '.',
      },
    },
    en: {
      d: {
        kicker: 'Figure 1', title: 'The distribution and the distribution function', aria1: 'Probabilities of the values or the density', aria2: 'Distribution function F',
        kind: 'Distribution', binom: 'spam out of 10', unif: 'uniform', exp: 'exponential', x: 'point $x$',
        cap1: 'probabilities $P(X = k)$', cap1c: 'density $f$: probability is area', cap2: 'distribution function $F(x) = P(X \\le x)$',
        F: '$P(X \\le x)$', G: '$P(X \\gt x)$', at: '$P(X = x)$', f: 'density $f(x)$',
        jump: (k, p) => 'The point ' + k + ' carries the probability ' + p + ' — this is how much F jumps there.',
        flat: 'There are no values between the integers: F is flat here.',
        cont: (p) => 'The shaded area ' + p + ' is the height of F at the point x. A single point has probability 0: F does not jump.',
        out: 'The density is zero here: no area accumulates, F is flat.',
      },
      b: {
        kicker: 'Figure 2', title: 'The mean is the balance point', aria: 'Bars of probability on a lever with the support under the mean',
        set: 'Example', spam: 'spam out of 3', die: 'die', ends: 'two extremes', m: '$\\mathbb{E}[X]$', v: '$\\mathrm{Var}(X)$', s: '$\\sigma$', big: 'most likely', none: 'not unique',
        weight: (k) => 'Probability of the value ' + k,
        note: (m, s) => 'The support stands at ' + m + ': the moments of the probabilities on the left and on the right are equal. The segment under the lever runs from E[X] − σ to E[X] + σ, σ = ' + s + '.',
        odd: (m) => ' The variable cannot take the value ' + m + ' itself — this is a mean, not a forecast of one experiment.',
        one: 'All the probability is at one point: the variable is constant, the variance is zero.',
      },
      c: {
        kicker: 'Figure 3', title: 'Covariance: the signs of the products', aria: 'Points (X, Y) and the lines of the means',
        kind: 'Data', line: 'cloud', parabola: 'parabola', ring: 'ring', rho: 'correlation $\\rho$', cov: 'covariance', r: 'correlation $\\rho$', plus: 'product > 0', minus: 'product < 0',
        pos: 'The blue points outweigh: when X is above its mean, Y is on average above too.',
        neg: 'The orange points outweigh: when X is above its mean, Y is on average below.',
        zero: 'The contributions of the blue and orange points cancelled out. There is no straight-line relation.',
        full: 'The points lie on a straight line: |ρ| = 1.',
        dep: 'The covariance is zero, but Y depends on X: knowing X, we narrow the range of possible Y a lot. Zero covariance does not mean independence.',
      },
      m: {
        kicker: 'Figure 4', title: 'How the distribution of the mean shrinks', aria: 'Histogram of sample means',
        src: 'Observations', spam: 'spam 0/1', exp: 'exponential', unif: 'uniform', n: 'observations $n$', again: 'Other samples',
        y: 'share of experiments', th: '$\\sigma/\\sqrt{n}$', sd: 'spread of the means', far: (e) => 'deviations ≥ ' + e, ch: 'Chebyshev’s bound',
        one: 'For n = 1 the mean is the observation itself: you see the original distribution.',
        note: (n, q) => 'To make the band twice as narrow, n has to grow four times. Now n = ' + n + ': the spread of one observation is divided by √n = ' + q + '.',
      },
    },
    uz: {
      d: {
        kicker: '1-rasm', title: 'Taqsimot va taqsimot funksiyasi', aria1: 'Qiymatlar ehtimolliklari yoki zichlik', aria2: 'F taqsimot funksiyasi',
        kind: 'Taqsimot', binom: '10 tadan spam', unif: 'tekis', exp: 'ko‘rsatkichli', x: 'nuqta $x$',
        cap1: 'ehtimolliklar $P(X = k)$', cap1c: 'zichlik $f$: ehtimollik — yuza', cap2: 'taqsimot funksiyasi $F(x) = P(X \\le x)$',
        F: '$P(X \\le x)$', G: '$P(X \\gt x)$', at: '$P(X = x)$', f: 'zichlik $f(x)$',
        jump: (k, p) => k + ' nuqtada ' + p + ' ehtimollik to‘plangan — F aynan shunchaga sakraydi.',
        flat: 'Butun sonlar orasida qiymatlar yo‘q: F bu yerda gorizontal.',
        cont: (p) => 'Bo‘yalgan ' + p + ' yuza — F ning x nuqtadagi balandligi. Alohida nuqtaning ehtimolligi 0: F sakramaydi.',
        out: 'Bu yerda zichlik nolga teng: yuza to‘planmaydi, F gorizontal.',
      },
      b: {
        kicker: '2-rasm', title: 'O‘rtacha — muvozanat nuqtasi', aria: 'Richagdagi ehtimollik ustunchalari, tayanch o‘rtacha ostida',
        set: 'Misol', spam: '3 tadan spam', die: 'soqqa', ends: 'ikki chekka', m: '$\\mathbb{E}[X]$', v: '$\\mathrm{Var}(X)$', s: '$\\sigma$', big: 'eng ehtimolli', none: 'bitta emas',
        weight: (k) => k + ' qiymatining ehtimolligi',
        note: (m, s) => 'Tayanch ' + m + ' nuqtada turibdi: chap va o‘ngda ehtimolliklar momentlari teng. Richag ostidagi kesma — E[X] − σ dan E[X] + σ gacha, σ = ' + s + '.',
        odd: (m) => ' Miqdor ' + m + ' qiymatining o‘zini qabul qila olmaydi — bu o‘rtacha, bitta tajriba prognozi emas.',
        one: 'Butun ehtimollik bitta nuqtada: miqdor o‘zgarmas, dispersiya nolga teng.',
      },
      c: {
        kicker: '3-rasm', title: 'Kovariatsiya: ko‘paytmalar ishoralari', aria: '(X; Y) nuqtalar va o‘rtachalar to‘g‘ri chiziqlari',
        kind: 'Ma’lumotlar', line: 'bulut', parabola: 'parabola', ring: 'halqa', rho: 'korrelyatsiya $\\rho$', cov: 'kovariatsiya', r: 'korrelyatsiya $\\rho$', plus: 'ko‘paytma > 0', minus: 'ko‘paytma < 0',
        pos: 'Ko‘klar ustun: X o‘z o‘rtachasidan yuqori bo‘lsa, Y ham o‘rtacha yuqori.',
        neg: 'To‘q sariqlar ustun: X o‘z o‘rtachasidan yuqori bo‘lsa, Y o‘rtacha past.',
        zero: 'Ko‘k va to‘q sariq nuqtalar hissalari bir-birini yo‘qotdi. To‘g‘ri chiziqli bog‘lanish yo‘q.',
        full: 'Nuqtalar to‘g‘ri chiziqda yotibdi: |ρ| = 1.',
        dep: 'Kovariatsiya nolga teng, lekin Y miqdor X ga bog‘liq: X ni bilsak, mumkin bo‘lgan Y lar doirasi ancha torayadi. Nol kovariatsiya bog‘liqsizlikni bildirmaydi.',
      },
      m: {
        kicker: '4-rasm', title: 'O‘rtacha taqsimoti qanday siqiladi', aria: 'Tanlanma o‘rtachalari gistogrammasi',
        src: 'Kuzatuvlar', spam: 'spam 0/1', exp: 'ko‘rsatkichli', unif: 'tekis', n: 'kuzatuvlar $n$', again: 'Boshqa tanlanmalar',
        y: 'tajribalar ulushi', th: '$\\sigma/\\sqrt{n}$', sd: 'o‘rtachalar tarqoqligi', far: (e) => 'chetlanishlar ≥ ' + e, ch: 'Chebishev bahosi',
        one: 'n = 1 da o‘rtacha — kuzatuvning o‘zi: dastlabki taqsimot ko‘rinadi.',
        note: (n, q) => 'Tasma ikki baravar torayishi uchun n ni to‘rt baravar oshirish kerak. Hozir n = ' + n + ': bitta kuzatuv tarqoqligi √n = ' + q + ' ga bo‘linadi.',
      },
    },
  });
  const fmt = (v, d = 3) => U.fmt(v, d);
  const signed = (v, d = 3) => (Math.abs(v) < 0.5 * 10 ** -d ? '0' : (v > 0 ? '+' : '') + U.fmt(v, d));
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Оранжевый столбик: заливка и контур видны и в тёмной теме. */
  function bar(plot, pts, cls) {
    const el = plot.polygon(pts, cls === 'poly' ? 'poly' : 'area warm');
    if (cls !== 'poly') plot.path(pts.concat([pts[0]]), 'curve warm thin');
    return el;
  }
  /** Стрелки на клавиатуре для перетаскиваемой точки. */
  function keys(handle, fn, label) {
    if (label) handle.el.setAttribute('aria-label', label);
    handle.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      fn(d * (e.shiftKey ? 5 : 1));
    });
  }

  /* ==================== рисунок 1: распределение и F ==================== */
  MC.widget('dist', (el) => {
    const t = T.d;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const X = [-1, 11];
    const M = { l: 42, r: 14, t: 10, b: 26 };
    const cap = H('div', { class: 'p3-cap' });
    fig.plot.append(cap);
    const a = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 168 : 200, x: X, y: [0, 0.55], label: t.aria1, margin: M });
    fig.plot.append(H('div', { class: 'p3-cap' }, MC.fig.rich(t.cap2)));
    const b = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 168 : 200, x: X, y: [0, 1.08], label: t.aria2, margin: M });
    let kind = 'binom';
    let x = 2;
    const choose = MC.fig.seg(['binom', 'unif', 'exp'].map((v) => ({ value: v, label: t[v] })), kind, (v) => {
      kind = v;
      draw();
    }, t.kind);
    const put = (v) => {
      x = U.clamp(Math.round(v * 20) / 20, -1, 11);
      sl.set(x);
      draw();
    };
    const sl = MC.fig.slider({ label: t.x, min: -1, max: 11, step: 0.05, value: x, oninput: (v) => {
      x = v;
      draw();
    } });
    fig.controls.append(choose.el, sl.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'F', label: t.F }, { key: 'G', label: t.G }, { key: 'p', label: t.at }]);
    const xt = W < 520 ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    a.axes({ xTicks: xt, yTicks: [0, 0.2, 0.4], zero: true });
    b.axes({ xTicks: xt, yTicks: [0, 0.5, 1], zero: true });
    b.clear();
    const hd = b.handle(x, 0, (pt) => put(pt.x), 'accent');
    keys(hd, (d) => put(x + d * 0.1), 'x');
    function draw() {
      const D = DIST[kind];
      cap.replaceChildren(MC.fig.rich(D.discrete ? t.cap1 : t.cap1c));
      a.clear('main');
      a.clear('front');
      b.clear('main');
      if (D.discrete) {
        for (let k = 0; k <= 10; k++) {
          const on = k <= x + 1e-9;
          bar(a, [[k - 0.28, 0], [k + 0.28, 0], [k + 0.28, D.f(k)], [k - 0.28, D.f(k)]], on ? 'poly' : 'poly warm');
          b.seg(k, D.F(k), k + 1, D.F(k), 'curve');
          b.seg(k, k ? D.F(k - 1) : 0, k, D.F(k), 'guide');
          if (D.f(k) > 0.004) b.dot(k, D.F(k), 'small', 3.5, 'main');
        }
        b.seg(-1, 0, 0, 0, 'curve');
      } else {
        const lo = kind === 'unif' ? 2 : 0;
        const hi = kind === 'unif' ? 8 : 11;
        const area = (p, q, cls) => {
          if (q <= p) return;
          const pts = [[p, 0]];
          for (let i = 0; i <= 80; i++) pts.push([p + ((q - p) * i) / 80, D.f(p + ((q - p) * i) / 80)]);
          a.polygon(pts.concat([[q, 0]]), cls);
        };
        area(lo, Math.min(hi, x), 'area');
        area(Math.max(lo, x), hi, 'area warm');
        if (x < hi) a.seg(Math.max(lo, x), 0, hi, 0, 'curve warm');
        a.path([[-1, 0], [lo, 0], null], 'curve');
        a.fn(D.f, 'curve', { from: lo, to: hi });
        a.path([[lo, 0], [lo, D.f(lo)]], 'guide');
        if (hi < 11) {
          a.path([[hi, 0], [hi, D.f(hi)]], 'guide');
          a.seg(hi, 0, 11, 0, 'curve');
        }
        b.fn(D.F, 'curve', { n: 600 });
      }
      a.seg(x, 0, x, 0.55, 'guide');
      const F = D.F(x);
      b.seg(x, 0, x, F, 'curve accent');
      b.seg(-1, F, x, F, 'guide');
      hd.place(x, F);
      const at = D.discrete ? D.f(Math.round(x * 100) / 100) : 0;
      ro.set('F', fmt(F, 4), 'accent');
      ro.set('G', fmt(1 - F, 4), 'warm');
      ro.set('p', fmt(at, 4));
      if (D.discrete) setNote(fig, at > 0 ? t.jump(fmt(x, 0), fmt(at, 4)) : t.flat);
      else setNote(fig, D.f(x) > 0 ? t.cont(fmt(F, 4)) : t.out);
    }
    draw();
  });

  /* ==================== рисунок 2: равновесие ==================== */
  MC.widget('balance', (el) => {
    const t = T.b;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.82 : 0.52)), x: [-0.6, 6.6], y: [0, 1.04], label: t.aria, margin: { l: 38, r: 12, t: 10, b: 72 } });
    let p = PRESETS.spam.slice();
    const choose = MC.fig.seg(['spam', 'die', 'ends'].map((v) => ({ value: v, label: t[v] })), 'spam', (v) => {
      p = PRESETS[v].slice();
      draw();
    }, t.set);
    fig.controls.append(choose.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'm', label: t.m }, { key: 'v', label: t.v }, { key: 's', label: t.s }, { key: 'b', label: t.big }]);
    // ось — рычаг: сетка и подписи только у вероятностей, числа значений — под рычагом
    plot.axes({ xTicks: [], yTicks: [0, 0.25, 0.5, 0.75, 1], labels: false, grid: false });
    plot.back.querySelectorAll('.axis').forEach((x) => x.remove());
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      plot.seg(-0.6, v, 6.6, v, 'grid', 'back');
      plot.text(-0.6, v, fmt(v, 2), 'tick-label', { dx: -8, dy: 4, anchor: 'end', layer: 'back' });
    }
    plot.clear();
    // слой под рычагом: рабочая область графика обрезает всё, что ниже оси
    const under = MC.svg('g', { 'pointer-events': 'none' });
    plot.svg.appendChild(under);
    const below = (x, dy, text, cls, anchor = 'middle') => under.appendChild(MC.svg('text', { class: cls, x: plot.sx(x), y: plot.sy(0) + dy, 'text-anchor': anchor }, text));
    const hs = p.map((q, i) => {
      const put = (v) => {
        p = setProb(p, i, U.clamp(Math.round(v * 100) / 100, 0, 1));
        choose.set(null);
        draw();
      };
      const h = plot.handle(i, q, (pt) => put(pt.y), 'accent');
      keys(h, (d) => put(p[i] + d * 0.01), t.weight(i));
      return h;
    });
    function draw() {
      const { mean, var: v } = moments(p);
      const s = Math.sqrt(v);
      plot.clear('main');
      under.replaceChildren();
      p.forEach((q, i) => {
        plot.polygon([[i - 0.16, 0], [i + 0.16, 0], [i + 0.16, q], [i - 0.16, q]], 'poly');
        below(i, 32, String(i), 'tick-label');
        hs[i].place(i, q);
      });
      plot.seg(-0.6, 0, 6.6, 0, 'curve');
      // под рычагом сверху вниз: опора, числа значений, отрезок ±σ, подпись
      const tri = 8;
      const cx = plot.sx(mean);
      const cy = plot.sy(0);
      under.appendChild(MC.svg('polygon', { class: 'dot warm', points: cx + ',' + (cy + 1) + ' ' + (cx - tri) + ',' + (cy + 15) + ' ' + (cx + tri) + ',' + (cy + 15) }));
      if (s > 1e-6) {
        const l = plot.sx(mean - s);
        const r = plot.sx(mean + s);
        under.appendChild(MC.svg('path', { class: 'curve warm', d: 'M' + l + ' ' + (cy + 45) + 'H' + r + 'M' + l + ' ' + (cy + 40) + 'v10M' + r + ' ' + (cy + 40) + 'v10' }));
      }
      below(mean, 66, 'E[X]', 'lbl warm', mean > 5.6 ? 'end' : mean < 0.4 ? 'start' : 'middle');
      const top = Math.max(...p);
      const best = p.map((q, i) => i).filter((i) => p[i] > top - 1e-9);
      ro.set('m', fmt(mean, 3), 'warm');
      ro.set('v', fmt(v, 3));
      ro.set('s', fmt(s, 3), 'warm');
      ro.set('b', best.length === 1 ? String(best[0]) : t.none, 'accent');
      if (s < 1e-6) setNote(fig, t.one, 'ok');
      else setNote(fig, t.note(fmt(mean, 3), fmt(s, 3)) + (Math.abs(mean - Math.round(mean)) > 1e-6 || p[Math.round(mean)] < 1e-9 ? t.odd(fmt(mean, 3)) : ''));
    }
    draw();
  });

  /* ==================== рисунок 3: ковариация ==================== */
  MC.widget('cov', (el) => {
    const t = T.c;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.95 : 0.62)), x: [-3.2, 3.2], y: [-3.2, 3.2], equal: true, label: t.aria, margin: { l: 34, r: 12, t: 30, b: 28 } });
    let kind = 'line';
    let rho = 0.7;
    plot.axes({ grid: false, xLabel: 'X', yLabel: 'Y' });
    plot.text(plot.xd[0], plot.yd[1], t.plus, 'bar-lbl accent-t', { dx: 0, dy: -12, layer: 'back' });
    plot.text(plot.xd[1], plot.yd[1], t.minus, 'lbl warm', { dx: 0, dy: -12, anchor: 'end', layer: 'back' }).setAttribute('style', 'font-family: var(--sans); font-style: normal; font-size: 12.5px');
    const choose = MC.fig.seg(['line', 'parabola', 'ring'].map((v) => ({ value: v, label: t[v] })), kind, (v) => {
      kind = v;
      sl.input.disabled = v !== 'line';
      sl.el.style.opacity = v === 'line' ? '' : '0.45';
      draw();
    }, t.kind);
    const sl = MC.fig.slider({ label: t.rho, min: -1, max: 1, step: 0.05, value: rho, oninput: (v) => {
      rho = v;
      draw();
    } });
    fig.controls.append(choose.el, sl.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'c', label: t.cov }, { key: 'r', label: t.r }]);
    function draw() {
      const pts = cloud(kind, rho);
      const c = covOf(pts);
      plot.clear();
      plot.seg(c.mx, plot.yd[0], c.mx, plot.yd[1], 'guide');
      plot.seg(plot.xd[0], c.my, plot.xd[1], c.my, 'guide');
      for (const [x, y] of pts) {
        const pr = (x - c.mx) * (y - c.my);
        plot.dot(x, y, pr > 1e-9 ? 'accent small' : pr < -1e-9 ? 'warm small' : 'small', 4, 'main');
      }
      ro.set('c', signed(c.cov, 3), c.cov > 5e-4 ? 'accent' : c.cov < -5e-4 ? 'warm' : '');
      ro.set('r', signed(c.rho, 3), c.rho > 5e-4 ? 'accent' : c.rho < -5e-4 ? 'warm' : '');
      if (kind !== 'line') setNote(fig, t.dep, 'warn');
      else setNote(fig, Math.abs(rho) > 0.999 ? t.full : Math.abs(rho) < 1e-9 ? t.zero : rho > 0 ? t.pos : t.neg);
    }
    draw();
  });

  /* ==================== рисунок 4: распределение среднего ==================== */
  MC.widget('sample-mean', (el) => {
    const t = T.m;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const EXP = 2000;
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.72 : 0.46)), x: [0, 1], y: [0, 1], label: t.aria, margin: { l: 16, r: 16, t: 28, b: 44 } });
    let kind = 'spam';
    let n = 16;
    let seed = 1;
    const choose = MC.fig.seg(['spam', 'exp', 'unif'].map((v) => ({ value: v, label: t[v] })), kind, (v) => {
      kind = v;
      draw();
    }, t.src);
    const sl = MC.fig.slider({ label: t.n, min: 0, max: 10, step: 1, value: 4, map: (v) => 2 ** v, fmt: (v) => String(v), oninput: (v) => {
      n = v;
      draw();
    } });
    const again = MC.fig.button('reset', t.again, () => {
      seed += 1;
      draw();
    });
    fig.controls.append(choose.el, sl.el, again);
    const far = H('span');
    const ro = MC.fig.readout(fig.readout, [{ key: 't', label: t.th }, { key: 's', label: t.sd }, { key: 'f', label: '' }, { key: 'c', label: t.ch }]);
    fig.readout.children[2].firstChild.replaceChildren(far);
    function draw() {
      const D = SRC[kind];
      const v = means(kind, n, EXP, seed * 1000 + n);
      const span = D.x[1] - D.x[0];
      // у долей k/n столбик охватывает целое число возможных значений — иначе гистограмма «гребёнкой»
      const step = D.lattice ? Math.max(1, Math.ceil((span / 50) * n)) / n : span / 60;
      const at0 = D.lattice ? -0.5 / n : D.x[0];
      const bins = new Map();
      let out = 0;
      let s1 = 0;
      let s2 = 0;
      for (const m of v) {
        const k = Math.floor((m - at0) / step + 1e-9);
        bins.set(k, (bins.get(k) || 0) + 1);
        if (Math.abs(m - D.mu) >= D.eps - 1e-12) out++;
        s1 += m;
        s2 += m * m;
      }
      const sd = Math.sqrt(s2 / EXP - (s1 / EXP) ** 2);
      const top = Math.max(...bins.values()) / EXP;
      plot.setDomain(D.lattice ? [-0.25, 1.08] : D.x, [0, top * 1.08]);
      plot.axes({ yTicks: [], ...(D.lattice ? { xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1] } : { xCount: W < 520 ? 4 : 6 }), zero: true });
      plot.text(plot.xd[0], plot.yd[1], t.y, 'lbl', { dy: -10, layer: 'back' });
      plot.clear();
      const gap = Math.min(0.1 * step, 0.004 * span);
      for (const [k, c] of bins) {
        const mid = at0 + (k + 0.5) * step;
        const half = Math.min(step / 2 - gap, D.lattice ? 0.03 : step);
        const l = mid - half;
        const r = mid + half;
        bar(plot, [[l, 0], [r, 0], [r, c / EXP], [l, c / EXP]], Math.abs(mid - D.mu) >= D.eps - 1e-9 ? 'poly warm' : 'poly');
      }
      plot.seg(D.mu, 0, D.mu, plot.yd[1], 'curve teal thin');
      const se = D.sd / Math.sqrt(n);
      const yb = plot.sy(0) + 34;
      const S = MC.svg;
      const a = Math.max(plot.px[0], plot.sx(D.mu - se));
      const b = Math.min(plot.px[1], plot.sx(D.mu + se));
      plot.front.appendChild(S('path', { class: 'curve teal', d: 'M' + a + ' ' + yb + 'H' + b + 'M' + a + ' ' + (yb - 4) + 'v8M' + b + ' ' + (yb - 4) + 'v8' }));
      far.textContent = t.far(fmt(D.eps, 2));
      ro.set('t', fmt(se, 4), 'teal');
      ro.set('s', fmt(sd, 4));
      ro.set('f', fmt(out / EXP, 4), 'warm');
      ro.set('c', '≤ ' + fmt(Math.min(1, (D.sd * D.sd) / (n * D.eps * D.eps)), 4));
      setNote(fig, n === 1 ? t.one : t.note(n, fmt(Math.sqrt(n), 2)));
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
