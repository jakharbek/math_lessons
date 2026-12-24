/* Урок 5.3 «Нормальное распределение»: колокол и вероятность отрезка (bell), центральная предельная теорема
 * на точных распределениях (clt), среднее по ходу наблюдений — нормальное и Коши (running-mean),
 * доверительные интервалы (ci-series). Чистая математика — MC.normalLesson, её проверяет
 * tests/js/lessons_statistics.test.js. Случайные числа — Mulberry32 по зерну. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- математика ------------------------------------- */
  const SQ = Math.sqrt(2 * Math.PI);
  const phi = (z) => Math.exp((-z * z) / 2) / SQ;
  const pdf = (x, mu, s) => phi((x - mu) / s) / s;
  /** Φ(z): ряд φ(z)·(z + z³/3 + z⁵/(3·5) + …); при |z| > 8 — 0 или 1 с точностью double. */
  function Phi(z) {
    if (z > 8) return 1;
    if (z < -8) return 0;
    let t = z;
    let s = z;
    for (let k = 3; Math.abs(t) > 1e-17 * Math.abs(s) && k < 400; k += 2) {
      t *= (z * z) / k;
      s += t;
    }
    return 0.5 + phi(z) * s;
  }
  const between = (a, b, mu, s) => Phi((b - mu) / s) - Phi((a - mu) / s);

  /** Генератор Mulberry32: одно зерно — одна и та же серия на любой машине. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Стандартная нормальная величина: полярные координаты (Бокс — Мюллер). */
  const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const cauchy = (r) => Math.tan(Math.PI * (r() - 0.5));

  /* Источники слагаемых: дискретные — вероятности значений 0, 1, 2, …; показательное — плотность e^{−x}. */
  const SRC = { die: Array(6).fill(1 / 6), rare: [0.9, 0.1], exp: null };
  function moments(p) {
    const m = p.reduce((s, q, k) => s + q * k, 0);
    return [m, p.reduce((s, q, k) => s + q * (k - m) ** 2, 0)];
  }
  /** Распределение суммы n независимых слагаемых: свёртка вероятностей. */
  function convolve(p, n) {
    let r = [1];
    for (let i = 0; i < n; i++) {
      const q = new Array(r.length + p.length - 1).fill(0);
      r.forEach((a, j) => p.forEach((b, k) => (q[j + k] += a * b)));
      r = q;
    }
    return r;
  }
  /** Сумма n показательных: плотность и функция распределения (распределение Эрланга). */
  function erlang(n, x) {
    if (x <= 0) return { f: n === 1 && x === 0 ? 1 : 0, F: 0 };
    let t = Math.exp(-x);
    let s = t;
    for (let k = 1; k < n; k++) {
      t *= x / k;
      s += t;
    }
    return { f: t, F: 1 - s };
  }
  /** Распределение нормированной суммы Z_n: столбцы (z, высота, ширина) или кривая, и наибольший зазор с Φ. */
  function zsum(key, n) {
    let gap = 0;
    if (key === 'exp') {
      const curve = [];
      const r = Math.sqrt(n);
      for (let i = 0; i <= 2400; i++) {
        const z = -4 + (9 * i) / 2400;
        const e = erlang(n, n + z * r);
        gap = Math.max(gap, Math.abs(e.F - Phi(z)));
        curve.push([z, z < -r ? 0 : e.f * r]);
      }
      return { curve, gap: Math.max(gap, Phi(-r)) };
    }
    const [m, v] = moments(SRC[key]);
    const sd = Math.sqrt(n * v);
    let F = 0;
    const bars = convolve(SRC[key], n).map((q, k) => {
      const z = (k - n * m) / sd;
      gap = Math.max(gap, Math.abs(F - Phi(z)));
      F += q;
      gap = Math.max(gap, Math.abs(F - Phi(z)));
      return { z, h: q * sd, w: 1 / sd };
    });
    return { bars, gap };
  }
  /** Средние по ходу наблюдений: первые n значений нормальной величины и величины Коши. */
  function running(seed, N) {
    const r = rng(seed);
    const out = { normal: [], cauchy: [], big: [] };
    let a = 0;
    let b = 0;
    let big = 0;
    for (let i = 1; i <= N; i++) {
      a += gauss(r);
      const c = cauchy(r);
      b += c;
      if (Math.abs(c) > Math.abs(big)) big = c;
      out.normal.push(a / i);
      out.cauchy.push(b / i);
      out.big.push(big);
    }
    return out;
  }
  const PACK = { mu: 250, sigma: 4 };
  /** Серия из k выборок по n пачек: доверительные интервалы x̄ ± z·σ/√n. */
  function ciSeries(seed, k, n, z) {
    const r = rng(seed);
    return Array.from({ length: k }, () => {
      let s = 0;
      for (let i = 0; i < n; i++) s += PACK.mu + PACK.sigma * gauss(r);
      const m = s / n;
      const h = (z * PACK.sigma) / Math.sqrt(n);
      return { m, lo: m - h, hi: m + h, hit: Math.abs(m - PACK.mu) <= h };
    });
  }
  MC.normalLesson = { phi, pdf, Phi, between, rng, gauss, cauchy, SRC, moments, convolve, erlang, zsum, running, ciSeries, PACK };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      unit: 'г',
      b: {
        k: 'Рисунок 1', t: 'Колокол и вероятность отрезка', aria: 'Плотность нормального распределения массы пачки', x: 'x, г',
        mu: 'Центр $\\mu$', s: 'Разброс $\\sigma$', set: 'Отрезок', a: 'Левый конец', bb: 'Правый конец',
        p: '$P(a \\le X \\le b)$', za: '$z$ левого конца', zb: '$z$ правого конца', top: 'высота в центре',
        note: (a, b, p) => 'Закрашенная площадь — доля пачек от ' + a + ' до ' + b + ' г: ' + p + ' %.',
        rule: (k, p) => 'Отрезок μ ± ' + k + 'σ содержит ' + p + ' % вероятности. Подвигайте μ и σ: концы пойдут следом, а площадь не изменится.',
      },
      c: {
        k: 'Рисунок 2', t: 'Сумма независимых слагаемых превращается в колокол', aria: 'Распределение нормированной суммы и колокол',
        src: 'Слагаемое', die: 'Кубик', rare: 'Редкое событие', exp: 'Показательное', n: 'Слагаемых $n$', gap: 'наибольший зазор $|F_n - \\Phi|$', skew: 'асимметрия суммы',
        one: 'Одно слагаемое: на колокол не похоже. Добавляйте слагаемые ползунком.',
        far: (g) => 'Зазор ' + g + ': отличие от колокола ещё видно глазом.',
        near: (g) => 'Зазор ' + g + ': вероятности по колоколу ошибаются не больше чем на ' + g + '.',
        steps: (g) => 'Форма уже колокольная, но сумма принимает только целые значения, и ступеньки держат зазор ' + g + '.',
      },
      r: {
        k: 'Рисунок 3', t: 'Среднее по ходу наблюдений', aria: 'Среднее первых n наблюдений: нормальная величина и величина Коши',
        n: 'Наблюдений $n$', again: 'Новая серия', x: 'n', y: 'среднее', norm: 'среднее, нормальная', cau: 'среднее, Коши', big: 'самый большой выброс Коши', share: 'его вклад в среднее',
        ln: 'нормальная', lc: 'Коши',
        note: (big, s) => 'Одно наблюдение Коши, равное ' + big + ', само сдвигает среднее на ' + s + '. У нормальной величины таких наблюдений не бывает.',
        calm: 'Крупного выброса Коши пока мало, чтобы испортить среднее. Увеличьте n или нажмите «Новая серия».',
      },
      i: {
        k: 'Рисунок 4', t: 'Пятьдесят выборок — пятьдесят интервалов', aria: 'Доверительные интервалы для средней массы пачки', x: 'масса, г',
        n: 'Пачек в выборке $n$', lev: 'Уровень', again: 'Новая серия', half: 'полуширина, г', now: 'накрыли в серии', all: 'накрыли всего',
        note: (k, l) => (k ? 'Мимо в этой серии: ' + k + ' из 50 (оранжевые).' : 'В этой серии накрыли все 50.') + ' Обещание метода — в среднем ' + l + ' % накрытий за много серий.',
      },
    },
    en: {
      unit: 'g',
      b: {
        k: 'Figure 1', t: 'The bell and the probability of an interval', aria: 'Normal density of the pack weight', x: 'x, g',
        mu: 'Centre $\\mu$', s: 'Spread $\\sigma$', set: 'Interval', a: 'Left end', bb: 'Right end',
        p: '$P(a \\le X \\le b)$', za: '$z$ of the left end', zb: '$z$ of the right end', top: 'height at the centre',
        note: (a, b, p) => 'The shaded area is the share of packs from ' + a + ' to ' + b + ' g: ' + p + '%.',
        rule: (k, p) => 'The interval μ ± ' + k + 'σ holds ' + p + '% of the probability. Move μ and σ: the ends follow, the area stays the same.',
      },
      c: {
        k: 'Figure 2', t: 'A sum of independent terms turns into a bell', aria: 'Distribution of the standardized sum and the bell',
        src: 'Term', die: 'Die', rare: 'Rare event', exp: 'Exponential', n: 'Terms $n$', gap: 'largest gap $|F_n - \\Phi|$', skew: 'skewness of the sum',
        one: 'One term: nothing like a bell. Add terms with the slider.',
        far: (g) => 'Gap ' + g + ': the difference from the bell is still visible.',
        near: (g) => 'Gap ' + g + ': probabilities read off the bell are wrong by at most ' + g + '.',
        steps: (g) => 'The shape is already a bell, but the sum takes only whole values, and the steps keep the gap at ' + g + '.',
      },
      r: {
        k: 'Figure 3', t: 'The running mean', aria: 'Mean of the first n observations: a normal and a Cauchy variable',
        n: 'Observations $n$', again: 'New series', x: 'n', y: 'mean', norm: 'mean, normal', cau: 'mean, Cauchy', big: 'largest Cauchy outlier', share: 'its share of the mean',
        ln: 'normal', lc: 'Cauchy',
        note: (big, s) => 'A single Cauchy observation, ' + big + ', shifts the mean by ' + s + ' on its own. A normal variable has no such observations.',
        calm: 'So far no Cauchy outlier is large enough to spoil the mean. Increase n or press “New series”.',
      },
      i: {
        k: 'Figure 4', t: 'Fifty samples, fifty intervals', aria: 'Confidence intervals for the mean pack weight', x: 'weight, g',
        n: 'Packs in a sample $n$', lev: 'Level', again: 'New series', half: 'half-width, g', now: 'covered in the series', all: 'covered in total',
        note: (k, l) => (k ? 'Missed in this series: ' + k + ' of 50 (orange).' : 'All 50 cover the centre in this series.') + ' What the method promises is ' + l + '% coverage on average over many series.',
      },
    },
    uz: {
      unit: 'g',
      b: {
        k: '1-rasm', t: 'Qo‘ng‘iroq va kesma ehtimolligi', aria: 'Quti massasi normal taqsimotining zichligi', x: 'x, g',
        mu: 'Markaz $\\mu$', s: 'Tarqoqlik $\\sigma$', set: 'Kesma', a: 'Chap uch', bb: 'O‘ng uch',
        p: '$P(a \\le X \\le b)$', za: 'chap uchning $z$ qiymati', zb: 'o‘ng uchning $z$ qiymati', top: 'markazdagi balandlik',
        note: (a, b, p) => 'Bo‘yalgan yuza — massasi ' + a + ' dan ' + b + ' g gacha bo‘lgan qutilar ulushi: ' + p + ' %.',
        rule: (k, p) => 'μ ± ' + k + 'σ kesma ehtimollikning ' + p + ' % ini o‘z ichiga oladi. μ va σ ni suring: uchlar ergashadi, yuza esa o‘zgarmaydi.',
      },
      c: {
        k: '2-rasm', t: 'Mustaqil qo‘shiluvchilar yig‘indisi qo‘ng‘iroqqa aylanadi', aria: 'Normallangan yig‘indi taqsimoti va qo‘ng‘iroq',
        src: 'Qo‘shiluvchi', die: 'Kubik', rare: 'Kam uchraydigan hodisa', exp: 'Ko‘rsatkichli', n: 'Qo‘shiluvchilar $n$', gap: 'eng katta farq $|F_n - \\Phi|$', skew: 'yig‘indi asimmetriyasi',
        one: 'Bitta qo‘shiluvchi: qo‘ng‘iroqqa o‘xshamaydi. Slayder bilan qo‘shiluvchilar qo‘shing.',
        far: (g) => 'Farq ' + g + ': qo‘ng‘iroqdan chetlanish hali ko‘zga ko‘rinadi.',
        near: (g) => 'Farq ' + g + ': qo‘ng‘iroq bo‘yicha topilgan ehtimolliklar ko‘pi bilan ' + g + ' ga adashadi.',
        steps: (g) => 'Shakl allaqachon qo‘ng‘iroqsimon, lekin yig‘indi faqat butun qiymatlar oladi va zinapoyalar farqni ' + g + ' da ushlab turadi.',
      },
      r: {
        k: '3-rasm', t: 'Kuzatuvlar davomida o‘rtacha', aria: 'Birinchi n ta kuzatuv o‘rtachasi: normal va Koshi miqdori',
        n: 'Kuzatuvlar $n$', again: 'Yangi seriya', x: 'n', y: 'o‘rtacha', norm: 'o‘rtacha, normal', cau: 'o‘rtacha, Koshi', big: 'Koshining eng katta sakrashi', share: 'uning o‘rtachadagi hissasi',
        ln: 'normal', lc: 'Koshi',
        note: (big, s) => 'Koshining ' + big + ' ga teng bitta kuzatuvi o‘rtachani yolg‘iz o‘zi ' + s + ' ga suradi. Normal miqdorda bunday kuzatuvlar bo‘lmaydi.',
        calm: 'Hozircha Koshining sakrashi o‘rtachani buzadigan darajada katta emas. n ni oshiring yoki «Yangi seriya» ni bosing.',
      },
      i: {
        k: '4-rasm', t: 'Ellikta tanlanma — ellikta interval', aria: 'Qutining o‘rtacha massasi uchun ishonch intervallari', x: 'massa, g',
        n: 'Tanlanmadagi qutilar $n$', lev: 'Daraja', again: 'Yangi seriya', half: 'yarim kenglik, g', now: 'seriyada qopladi', all: 'jami qopladi',
        note: (k, l) => (k ? 'Bu seriyada qoplamaganlari: 50 tadan ' + k + ' tasi (to‘q sariq).' : 'Bu seriyada 50 tasi ham qopladi.') + ' Usulning va’dasi — ko‘p seriyalarda o‘rtacha ' + l + ' % qoplash.',
      },
    },
  });

  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Стрелки ← → двигают перетаскиваемую точку; для чтения с экрана — подпись и значение. */
  function keys(hd, label, move) {
    hd.el.setAttribute('aria-label', label);
    hd.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      move(d * (e.shiftKey ? 4 : 1));
    });
  }
  const bar = (p, x0, x1, h, cls) => p.polygon([[x0, 0], [x0, h], [x1, h], [x1, 0]], cls);

  /* ==================== рисунок 1: колокол ==================== */
  MC.widget('bell', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.b.k, title: T.b.t });
    const W = widthOf(fig.plot);
    const X = [226, 274];
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 300 : 360, x: X, y: [-0.014, 0.215], label: T.b.aria, margin: { l: 38, r: 10, t: 20, b: 28 } });
    p.axes({ yTicks: [0.05, 0.1, 0.15, 0.2], xTicks: W < 520 ? [230, 240, 250, 260, 270] : [230, 235, 240, 245, 250, 255, 260, 265, 270] });
    p.text(X[1], 0, T.b.x, 'lbl', { dx: -4, dy: -24, anchor: 'end', layer: 'back' });
    let mu = PACK.mu;
    let s = PACK.sigma;
    let k = 1;
    let a = mu - s;
    let b = mu + s;
    const snap = (v) => Math.round(v * 4) / 4;
    const put = (which, v) => {
      k = 0;
      pick.set(0);
      if (which === 'a') a = U.clamp(snap(v), X[0], b);
      else b = U.clamp(snap(v), a, X[1]);
      draw();
    };
    const ha = p.handle(a, 0, (pt) => put('a', pt.x), 'accent');
    const hb = p.handle(b, 0, (pt) => put('b', pt.x), 'accent');
    keys(ha, T.b.a, (d) => put('a', a + d / 4));
    keys(hb, T.b.bb, (d) => put('b', b + d / 4));
    const follow = () => {
      if (k) {
        a = mu - k * s;
        b = mu + k * s;
      }
      draw();
    };
    const pick = MC.fig.seg([1, 2, 3].map((v) => ({ value: v, label: '$\\mu \\pm ' + (v > 1 ? v : '') + '\\sigma$' })), 1, (v) => {
      k = v;
      follow();
    }, T.b.set);
    const sm = MC.fig.slider({ label: T.b.mu, min: 244, max: 256, step: 0.5, value: mu, oninput: (v) => ((mu = v), follow()) });
    const ss = MC.fig.slider({ label: T.b.s, min: 2, max: 6, step: 0.25, value: s, oninput: (v) => ((s = v), follow()) });
    fig.controls.append(sm.el, ss.el, pick.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'p', label: T.b.p }, { key: 'za', label: T.b.za }, { key: 'zb', label: T.b.zb }, { key: 't', label: T.b.top }]);
    function draw() {
      p.clear('main');
      const f = (x) => pdf(x, mu, s);
      const lo = Math.max(a, X[0]);
      const hi = Math.min(b, X[1]);
      const pts = [[lo, 0]];
      for (let i = 0; i <= 160; i++) pts.push([lo + ((hi - lo) * i) / 160, f(lo + ((hi - lo) * i) / 160)]);
      pts.push([hi, 0]);
      p.polygon(pts, 'area', 'main');
      if (mu !== PACK.mu || s !== PACK.sigma) p.fn((x) => pdf(x, PACK.mu, PACK.sigma), 'curve faint dash');
      p.seg(mu, 0, mu, f(mu), 'guide');
      p.seg(a, 0, a, f(a), 'curve accent thin');
      p.seg(b, 0, b, f(b), 'curve accent thin');
      p.fn(f, 'curve');
      p.text(mu, f(mu), 'μ', 'lbl ink', { dy: -7, anchor: 'middle', layer: 'main' });
      ha.place(U.clamp(a, X[0], X[1]), 0);
      hb.place(U.clamp(b, X[0], X[1]), 0);
      ha.el.setAttribute('aria-valuetext', U.fmt(a, 2) + ' ' + T.unit);
      hb.el.setAttribute('aria-valuetext', U.fmt(b, 2) + ' ' + T.unit);
      const P = between(a, b, mu, s);
      ro.set('p', U.fixed(P, 4), 'accent');
      ro.set('za', U.fmt((a - mu) / s, 2));
      ro.set('zb', U.fmt((b - mu) / s, 2));
      ro.set('t', U.fixed(f(mu), 4));
      if (k) setNote(fig, T.b.rule(k === 1 ? '' : k, U.fixed(100 * P, 2)));
      else setNote(fig, T.b.note(U.fmt(a, 2), U.fmt(b, 2), U.fixed(100 * P, 2)));
    }
    draw();
  });

  /* ==================== рисунок 2: центральная предельная теорема ==================== */
  MC.widget('clt', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.c.k, title: T.c.t });
    const W = widthOf(fig.plot);
    const N = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 40, 50, 64];
    const SKEW = { die: 0, rare: 0.8 / 0.3, exp: 2 };
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 300 : 360, x: [-4, 4], y: [0, 0.6], label: T.c.aria, margin: { l: 38, r: 10, t: 14, b: 28 } });
    let key = 'die';
    let n = 1;
    const src = MC.fig.seg(['die', 'rare', 'exp'].map((v) => ({ value: v, label: T.c[v] })), key, (v) => ((key = v), draw()), T.c.src);
    const sl = MC.fig.slider({ label: T.c.n, min: 0, max: N.length - 1, step: 1, value: 0, map: (i) => N[i], fmt: String, oninput: (v) => ((n = v), draw()) });
    fig.controls.append(src.el, sl.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'n', label: '$n$' }, { key: 'g', label: T.c.gap }, { key: 's', label: T.c.skew }]);
    function draw() {
      p.setDomain(null, [0, key === 'exp' ? 1.05 : 0.6]);
      p.axes({ xLabel: 'z' });
      p.clear();
      const d = zsum(key, n);
      if (d.bars) for (const q of d.bars) if (Math.abs(q.z) < 4 + q.w) bar(p, q.z - q.w / 2, q.z + q.w / 2, q.h, 'barr');
      if (d.curve) {
        const pts = d.curve.filter((q) => q[0] <= 4);
        p.polygon([[-4, 0], ...pts, [4, 0]], 'area');
        p.path(pts, 'curve accent');
      }
      p.fn(phi, 'curve');
      const g = U.fixed(d.gap, 4);
      ro.set('n', String(n));
      ro.set('g', g, 'accent');
      ro.set('s', U.fmt(SKEW[key] / Math.sqrt(n), 3));
      if (n === 1) setNote(fig, T.c.one);
      else if (d.gap < 0.03) setNote(fig, T.c.near(g), 'ok');
      else if (key === 'die' && n >= 6) setNote(fig, T.c.steps(g));
      else setNote(fig, T.c.far(g));
    }
    draw();
  });

  /* ==================== рисунок 3: среднее по ходу наблюдений ==================== */
  MC.widget('running-mean', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.r.k, title: T.r.t });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 300 : 360, x: [0, 4], y: [-4, 4], label: T.r.aria, margin: { l: 34, r: 14, t: 14, b: 28 } });
    p.axes({ labels: false, xTicks: [0, 1, 2, 3, 4], yTicks: [-4, -2, 0, 2, 4] });
    [1, 10, 100, 1000, 10000].forEach((v, i) => p.text(i, -4, String(v), 'tick-label', { dy: 20, anchor: i === 4 ? 'end' : 'middle', dx: i === 4 ? 12 : 0, layer: 'back' }));
    [-4, -2, 0, 2, 4].forEach((v) => p.text(0, v, U.fmt(v), 'tick-label', { dx: -8, dy: 4, anchor: 'end', layer: 'back' }));
    p.text(4, -4, T.r.x, 'lbl', { dx: -4, dy: -8, anchor: 'end', layer: 'back' });
    let seed = 1;
    let n = 1000;
    let d = running(seed, 10000);
    const sl = MC.fig.slider({ label: T.r.n, min: 1, max: 4, step: 0.05, value: 3, map: (e) => Math.round(10 ** e), fmt: String, oninput: (v) => ((n = v), draw()) });
    fig.controls.append(sl.el, MC.fig.button('reset', T.r.again, () => {
      seed++;
      d = running(seed, 10000);
      draw();
    }));
    const ro = MC.fig.readout(fig.readout, [{ key: 'a', label: T.r.norm }, { key: 'b', label: T.r.cau }, { key: 'm', label: T.r.big }, { key: 's', label: T.r.share }]);
    function draw() {
      p.clear();
      const idx = [];
      const L = Math.log10(n);
      for (let i = 0; i <= 1400; i++) {
        const v = Math.min(n, Math.round(10 ** ((L * i) / 1400)));
        if (v !== idx[idx.length - 1]) idx.push(v);
      }
      const line = (s) => idx.map((v) => [Math.log10(v), s[v - 1]]);
      for (const sg of [1, -1]) p.fn((x) => (sg * 1.96) / Math.sqrt(10 ** x), 'curve faint dash', { n: 200 });
      p.path(line(d.cauchy), 'curve warm');
      p.path(line(d.normal), 'curve accent');
      const a = d.normal[n - 1];
      const b = d.cauchy[n - 1];
      p.dot(L, a, 'accent', 4.5);
      if (Math.abs(b) <= 4) p.dot(L, b, 'warm', 4.5);
      p.seg(0.12, -3.0, 0.42, -3.0, 'curve accent', 'front');
      p.text(0.5, -3.0, T.r.ln, 'tick-label', { dy: 4 });
      p.seg(0.12, -3.6, 0.42, -3.6, 'curve warm', 'front');
      p.text(0.5, -3.6, T.r.lc, 'tick-label', { dy: 4 });
      const big = d.big[n - 1];
      ro.set('a', U.fixed(a, 3), 'accent');
      ro.set('b', U.fixed(b, 3), 'warm');
      ro.set('m', U.fmt(big, 1));
      ro.set('s', U.fixed(big / n, 3));
      if (Math.abs(big / n) > 0.3 && Math.abs(big) > 8) setNote(fig, T.r.note(U.fmt(big, 1), U.fixed(big / n, 3)));
      else setNote(fig, T.r.calm);
    }
    draw();
  });

  /* ==================== рисунок 4: доверительные интервалы ==================== */
  MC.widget('ci-series', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.i.k, title: T.i.t });
    const W = widthOf(fig.plot);
    const K = 50;
    const p = new MC.Plot(fig.plot, { width: W, height: 400, x: [244, 256], y: [0, K + 1], label: T.i.aria, margin: { l: 12, r: 12, t: 24, b: 28 } });
    p.axes({ grid: false, labels: false, yTicks: [], xTicks: [], xLabel: '' });
    p.back.replaceChildren();
    for (let v = 244; v <= 256; v += 2) {
      p.seg(v, 0, v, K + 1, 'grid', 'back');
      p.text(v, 0, String(v), 'tick-label', { dy: 20, anchor: v === 244 ? 'start' : v === 256 ? 'end' : 'middle', layer: 'back' });
    }
    const LEV = { 68: 1, 95: 1.96, 99: 2.576 };
    let lev = 95;
    let n = 16;
    let seed = 1;
    let hits = 0;
    let total = 0;
    const slN = MC.fig.slider({ label: T.i.n, min: 1, max: 8, step: 1, value: 4, map: (v) => v * v, fmt: String, oninput: (v) => ((n = v), fresh()) });
    const sg = MC.fig.seg([68, 95, 99].map((v) => ({ value: v, label: v + (MC.lang === 'en' ? '%' : ' %') })), 95, (v) => ((lev = v), fresh()), T.i.lev);
    fig.controls.append(slN.el, sg.el, MC.fig.button('reset', T.i.again, () => {
      seed++;
      draw();
    }));
    const ro = MC.fig.readout(fig.readout, [{ key: 'h', label: T.i.half }, { key: 'k', label: T.i.now }, { key: 'a', label: T.i.all }]);
    function fresh() {
      hits = 0;
      total = 0;
      draw();
    }
    function draw() {
      p.clear();
      const s = ciSeries(seed, K, n, LEV[lev]);
      const ok = s.filter((q) => q.hit).length;
      hits += ok;
      total += K;
      p.seg(PACK.mu, 0, PACK.mu, K + 1, 'curve thin', 'main');
      p.text(PACK.mu, K + 1, 'μ = 250', 'lbl ink', { dy: -7, anchor: 'middle' });
      s.forEach((q, i) => {
        const y = K - i;
        p.seg(q.lo, y, q.hi, y, 'curve ' + (q.hit ? 'accent' : 'warm'), 'main');
        p.dot(q.m, y, (q.hit ? 'accent' : 'warm') + ' small', 2.6, 'main');
      });
      ro.set('h', U.fmt((LEV[lev] * PACK.sigma) / Math.sqrt(n), 2));
      ro.set('k', ok + ' / ' + K, 'accent');
      ro.set('a', hits + ' / ' + total);
      setNote(fig, T.i.note(K - ok, lev === 68 ? U.fmt(68.27) : String(lev)));
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
