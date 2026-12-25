/* Урок 4.1 «Площадь под кривой»: суммы Римана (riemann), зажатие площади между нижней и верхней суммами (squeeze),
 * площадь со знаком и среднее значение (signed), скорость убывания ошибки (error-order).
 * Чистая математика рисунков — MC.areaLesson; её проверяет tests/js/lessons_integral.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- математика ------------------------------------- */
  // f — функция, F — её интеграл с переменным верхним пределом (для точных значений), exact — ∫ по [a; b]
  const FN = {
    sq: { f: (x) => x * x, F: (x) => (x * x * x) / 3, a: 0, b: 1, y: [0, 1.08], tex: 'f(x) = x^2' },
    sin: { f: Math.sin, F: (x) => -Math.cos(x), a: 0, b: Math.PI, y: [0, 1.08], tex: 'f(x) = \\sin x' },
    decay: { f: (x) => Math.exp(-x), F: (x) => -Math.exp(-x), a: 0, b: 2, y: [0, 1.08], tex: 'f(x) = e^{-x}' },
    root: { f: Math.sqrt, F: (x) => (2 / 3) * Math.pow(x, 1.5), a: 0, b: 1, y: [0, 1.08], tex: 'f(x) = \\sqrt{x}' },
    // неубывающая функция со скачком 1/2 в точке 3/5: для теоремы 1 непрерывность не нужна
    jump: { f: (x) => x / 2 + (x >= 0.6 ? 0.5 : 0), F: (x) => (x * x) / 4 + (x > 0.6 ? 0.5 * (x - 0.6) : 0), a: 0, b: 1, y: [0, 1.08], at: 0.6, tex: 'f' },
    wave: { f: Math.sin, F: (x) => -Math.cos(x), a: 0, b: 2 * Math.PI, y: [-1.3, 1.3], from: 0, to: 2 * Math.PI, tex: 'f(x) = \\sin x' },
    speed: { f: (x) => x * x - 4 * x + 3, F: (x) => (x * x * x) / 3 - 2 * x * x + 3 * x, a: 0, b: 4, y: [-1.6, 3.4], from: 0, to: 3, tex: 'f(x) = x^2 - 4x + 3' },
    cube: { f: (x) => x * x * x, F: (x) => (x * x * x * x) / 4, a: -1.5, b: 1.5, y: [-3.6, 3.6], from: -1, to: 1, tex: 'f(x) = x^3' },
  };
  const exact = (fn) => fn.F(fn.b) - fn.F(fn.a);
  /** Генератор Mulberry32: одинаковые «случайные» точки при каждом запуске. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Равномерное разбиение: левый край, правый край, отмеченная точка каждой полоски. */
  function strips(fn, n, how, seed = 7) {
    const h = (fn.b - fn.a) / n;
    const r = rng(seed);
    return Array.from({ length: n }, (_, i) => {
      const x0 = fn.a + i * h;
      const x1 = fn.a + (i + 1) * h;
      const t = how === 'left' ? x0 : how === 'right' ? x1 : how === 'mid' ? x0 + h / 2 : x0 + h * r();
      return { x0, x1, t };
    });
  }
  function sum(fn, n, how, seed) {
    if (how === 'trap') return (sum(fn, n, 'left') + sum(fn, n, 'right')) / 2;
    const h = (fn.b - fn.a) / n;
    return strips(fn, n, how, seed).reduce((s, p) => s + fn.f(p.t), 0) * h;
  }
  /** Нижняя и верхняя суммы неубывающей функции. */
  const lower = (fn, n) => sum(fn, n, 'left');
  const upper = (fn, n) => sum(fn, n, 'right');
  /** Площадь выше оси и ниже оси на [p; q] (p < q): меняем знак подынтегральной функции в её нулях. */
  function parts(fn, p, q) {
    const N = 2000;
    let up = 0;
    let down = 0;
    let x0 = p;
    const add = (u, v) => {
      const s = fn.F(v) - fn.F(u);
      if (s >= 0) up += s;
      else down -= s;
    };
    for (let i = 0; i < N; i++) {
      const u = p + ((q - p) * i) / N;
      const v = p + ((q - p) * (i + 1)) / N;
      if (fn.f(u) * fn.f(v) < 0) {
        let l = u;
        let r = v;
        for (let k = 0; k < 60; k++) {
          const m = (l + r) / 2;
          if (fn.f(l) * fn.f(m) <= 0) r = m;
          else l = m;
        }
        add(x0, l);
        x0 = l;
      } else if (fn.f(v) === 0) {
        add(x0, v);
        x0 = v;
      }
    }
    add(x0, q);
    return { up, down, total: fn.F(q) - fn.F(p) };
  }
  /** СКО функции в случайной точке отрезка, умноженное на длину: ошибка Монте-Карло ≈ spread/√n. */
  function spread(fn) {
    const N = 20000;
    const h = (fn.b - fn.a) / N;
    let m = 0;
    let s = 0;
    for (let i = 0; i < N; i++) {
      const v = fn.f(fn.a + (i + 0.5) * h);
      m += v / N;
      s += (v * v) / N;
    }
    return Math.sqrt(s - m * m) * (fn.b - fn.a);
  }
  MC.areaLesson = { FN, exact, rng, strips, sum, lower, upper, parts, spread };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  // «в 2 раза», «в 10 раз», «в 2,1 раза»
  const raz = (k) => k + (/,/.test(k) || (/[234]$/.test(k) && !/1[234]$/.test(k)) ? ' раза' : ' раз');
  const T = MC.i18n.pick({
    ru: {
      fn: 'Функция',
      r: {
        kicker: 'Рисунок 1', title: 'Площадь из полосок', aria: 'График функции и полоски под ним',
        how: 'Высота полоски', left: 'левый край', right: 'правый край', mid: 'середина', rand: 'случайная точка', trap: 'трапеции',
        n: 'Полосок $n$', sum: 'сумма $S_n$', exact: 'площадь', err: 'ошибка $S_n - S$',
        over: 'завышает площадь', under: 'занижает площадь', same: 'совпадает с площадью с точностью до пяти знаков',
        note: (n, w, e, k) => 'При n = ' + n + ' сумма ' + w + '. Если взять ' + 2 * n + ' полосок, ошибка по модулю станет ' + e + ' — меньше в ' + raz(k) + '.',
        randNote: (n, w, m) => 'При n = ' + n + ' сумма ' + w + '. Точки выбраны наугад, но ошибка всё равно не больше ' + m + ': дальше от площади сумма уйти не может.',
        plain: (n, w) => 'При n = ' + n + ' сумма ' + w + '.',
      },
      s: {
        kicker: 'Рисунок 2', title: 'Зазор между верхней и нижней суммами', aria: 'Нижняя и верхняя суммы и столбик из их разностей',
        names: { sq: '$x^2$', jump: 'со скачком' }, n: 'Полосок $n$', slide: 'Сдвинуть зазоры',
        low: 'нижняя сумма', up: 'верхняя сумма', gap: 'зазор', col: 'столбик',
        note: (h, g) => 'Все зазоры сложились в один столбик шириной h = ' + h + ' и высотой f(1) − f(0) = 1. Его площадь ' + g + ' — это и есть верхняя сумма минус нижняя.',
        go: 'Двигайте ползунок «Сдвинуть зазоры» вправо: оранжевые прямоугольники съедут в один столбик, не меняя высоты.',
      },
      g: {
        kicker: 'Рисунок 3', title: 'Площадь со знаком и среднее значение', aria: 'График функции, площади выше и ниже оси',
        names: { wave: '$\\sin x$', speed: '$x^2 - 4x + 3$', cube: '$x^3$' }, from: 'Нижний предел $a$', to: 'Верхний предел $b$', mean: 'среднее значение',
        int: 'интеграл', up: 'над осью', down: 'под осью', avg: 'среднее $\\bar f$', ml: 'среднее',
        note: (u, d, t) => 'Над осью ' + u + ', под осью ' + d + '. Интеграл — их разность: ' + t + '.',
        zero: (u) => 'Площади над осью и под осью одинаковы (' + u + '), и интеграл равен нулю, хотя фигура не пустая.',
        rev: (t) => 'Нижний предел больше верхнего: отрезок пройден справа налево, и знак интеграла сменился. Сейчас он равен ' + t + '.',
        empty: 'Пределы совпали: отрезок стянулся в точку, интеграл равен нулю.',
      },
      e: {
        kicker: 'Рисунок 4', title: 'Как быстро убывает ошибка', aria: 'Ошибка четырёх способов в зависимости от числа точек, обе шкалы логарифмические',
        names: { sq: '$x^2$', decay: '$e^{-x}$', root: '$\\sqrt{x}$' }, n: 'Точек $n$', x: 'число точек n', y: 'ошибка',
        left: 'левый край', mid: 'середина', trap: 'трапеции', mc: 'Монте-Карло', typ: 'Монте-Карло, типичная',
        note: (a, b, c, d) => 'Точек в 10 раз больше — ошибка меньше: левый край — в ' + raz(a) + ', середина — в ' + b + ', трапеции — в ' + c + ', Монте-Карло — примерно в ' + d + '.',
        root: ' У √x касательная в нуле вертикальна, поэтому выигрыш в 100 раз здесь не достигается.',
      },
    },
    en: {
      fn: 'Function',
      r: {
        kicker: 'Figure 1', title: 'Area made of strips', aria: 'The graph of a function and the strips under it',
        how: 'Strip height', left: 'left end', right: 'right end', mid: 'midpoint', rand: 'random point', trap: 'trapezoids',
        n: 'Strips $n$', sum: 'sum $S_n$', exact: 'area', err: 'error $S_n - S$',
        over: 'overestimates the area', under: 'underestimates the area', same: 'agrees with the area to five decimal places',
        note: (n, w, e, k) => 'With n = ' + n + ' the sum ' + w + '. With ' + 2 * n + ' strips the error would be ' + e + ' in absolute value — ' + k + ' times smaller.',
        randNote: (n, w, m) => 'With n = ' + n + ' the sum ' + w + '. The points are random, yet the error cannot exceed ' + m + ': the sum has nowhere further to go.',
        plain: (n, w) => 'With n = ' + n + ' the sum ' + w + '.',
      },
      s: {
        kicker: 'Figure 2', title: 'The gap between the upper and lower sums', aria: 'The lower and upper sums and the column made of their differences',
        names: { sq: '$x^2$', jump: 'with a jump' }, n: 'Strips $n$', slide: 'Slide the gaps',
        low: 'lower sum', up: 'upper sum', gap: 'gap', col: 'column',
        note: (h, g) => 'All the gaps have stacked into one column of width h = ' + h + ' and height f(1) − f(0) = 1. Its area ' + g + ' is exactly the upper sum minus the lower one.',
        go: 'Move the “Slide the gaps” slider to the right: the orange rectangles slide into one column without changing their height.',
      },
      g: {
        kicker: 'Figure 3', title: 'Signed area and the mean value', aria: 'The graph of a function with the areas above and below the axis',
        names: { wave: '$\\sin x$', speed: '$x^2 - 4x + 3$', cube: '$x^3$' }, from: 'Lower limit $a$', to: 'Upper limit $b$', mean: 'mean value',
        int: 'integral', up: 'above the axis', down: 'below the axis', avg: 'mean $\\bar f$', ml: 'mean',
        note: (u, d, t) => 'Above the axis ' + u + ', below the axis ' + d + '. The integral is their difference: ' + t + '.',
        zero: (u) => 'The areas above and below the axis are equal (' + u + '), and the integral is zero although the figure is not empty.',
        rev: (t) => 'The lower limit is greater than the upper one: the interval is traversed from right to left and the sign of the integral has flipped. It is now ' + t + '.',
        empty: 'The limits coincide: the interval has shrunk to a point and the integral is zero.',
      },
      e: {
        kicker: 'Figure 4', title: 'How fast the error shrinks', aria: 'The error of four methods against the number of points, both scales logarithmic',
        names: { sq: '$x^2$', decay: '$e^{-x}$', root: '$\\sqrt{x}$' }, n: 'Points $n$', x: 'number of points n', y: 'error',
        left: 'left end', mid: 'midpoint', trap: 'trapezoids', mc: 'Monte Carlo', typ: 'Monte Carlo, typical',
        note: (a, b, c, d) => 'With 10 times more points the error shrinks: left end — ' + a + ' times, midpoint — ' + b + ', trapezoids — ' + c + ', Monte Carlo — about ' + d + '.',
        root: ' The tangent to √x at zero is vertical, so the gain of 100 times is not reached here.',
      },
    },
    uz: {
      fn: 'Funksiya',
      r: {
        kicker: '1-rasm', title: 'Yo‘laklardan yig‘ilgan yuza', aria: 'Funksiya grafigi va uning ostidagi yo‘laklar',
        how: 'Yo‘lak balandligi', left: 'chap chekka', right: 'o‘ng chekka', mid: 'o‘rta nuqta', rand: 'tasodifiy nuqta', trap: 'trapetsiyalar',
        n: 'Yo‘laklar $n$', sum: 'yig‘indi $S_n$', exact: 'yuza', err: 'xato $S_n - S$',
        over: 'yuzani oshirib ko‘rsatadi', under: 'yuzani kamaytirib ko‘rsatadi', same: 'yuzaga besh xonagacha aniqlikda teng',
        note: (n, w, e, k) => 'n = ' + n + ' da yig‘indi ' + w + '. ' + 2 * n + ' ta yo‘lak olsak, xato moduli ' + e + ' bo‘ladi — ' + k + ' marta kichik.',
        randNote: (n, w, m) => 'n = ' + n + ' da yig‘indi ' + w + '. Nuqtalar tavakkal tanlangan, lekin xato baribir ' + m + ' dan oshmaydi: yig‘indi yuzadan bundan uzoqqa keta olmaydi.',
        plain: (n, w) => 'n = ' + n + ' da yig‘indi ' + w + '.',
      },
      s: {
        kicker: '2-rasm', title: 'Yuqori va quyi yig‘indilar orasidagi tirqish', aria: 'Quyi va yuqori yig‘indilar hamda ularning ayirmalaridan tuzilgan ustun',
        names: { sq: '$x^2$', jump: 'sakrashli' }, n: 'Yo‘laklar $n$', slide: 'Tirqishlarni surish',
        low: 'quyi yig‘indi', up: 'yuqori yig‘indi', gap: 'tirqish', col: 'ustun',
        note: (h, g) => 'Barcha tirqishlar eni h = ' + h + ', balandligi f(1) − f(0) = 1 bo‘lgan bitta ustunga yig‘ildi. Uning yuzasi ' + g + ' — aynan yuqori yig‘indi minus quyi yig‘indi.',
        go: '«Tirqishlarni surish» slayderini o‘ngga suring: to‘q sariq to‘rtburchaklar balandligini o‘zgartirmay bitta ustunga yig‘iladi.',
      },
      g: {
        kicker: '3-rasm', title: 'Ishorali yuza va o‘rtacha qiymat', aria: 'Funksiya grafigi, o‘qdan yuqoridagi va pastdagi yuzalar',
        names: { wave: '$\\sin x$', speed: '$x^2 - 4x + 3$', cube: '$x^3$' }, from: 'Quyi chegara $a$', to: 'Yuqori chegara $b$', mean: 'o‘rtacha qiymat',
        int: 'integral', up: 'o‘qdan yuqorida', down: 'o‘qdan pastda', avg: 'o‘rtacha $\\bar f$', ml: 'o‘rtacha',
        note: (u, d, t) => 'O‘qdan yuqorida ' + u + ', o‘qdan pastda ' + d + '. Integral — ularning ayirmasi: ' + t + '.',
        zero: (u) => 'O‘qdan yuqoridagi va pastdagi yuzalar teng (' + u + '), shakl bo‘sh bo‘lmasa ham, integral nolga teng.',
        rev: (t) => 'Quyi chegara yuqorisidan katta: kesma o‘ngdan chapga o‘tilgan, integral ishorasi almashgan. Hozir u ' + t + ' ga teng.',
        empty: 'Chegaralar ustma-ust tushdi: kesma nuqtaga qisqardi, integral nolga teng.',
      },
      e: {
        kicker: '4-rasm', title: 'Xato qanchalik tez kamayadi', aria: 'To‘rt usul xatosining nuqtalar soniga bog‘liqligi, ikkala shkala logarifmik',
        names: { sq: '$x^2$', decay: '$e^{-x}$', root: '$\\sqrt{x}$' }, n: 'Nuqtalar $n$', x: 'nuqtalar soni n', y: 'xato',
        left: 'chap chekka', mid: 'o‘rta nuqta', trap: 'trapetsiyalar', mc: 'Monte-Karlo', typ: 'Monte-Karlo, odatiy',
        note: (a, b, c, d) => 'Nuqtalar 10 marta ko‘p bo‘lsa, xato kamayadi: chap chekka — ' + a + ' marta, o‘rta nuqta — ' + b + ', trapetsiyalar — ' + c + ', Monte-Karlo — taxminan ' + d + '.',
        root: ' √x ning noldagi urinmasi vertikal, shuning uchun bu yerda 100 martalik yutuqqa erishilmaydi.',
      },
    },
  });

  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const box = (p, x0, y0, x1, y1, cls) => p.polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], cls, 'main');
  /** Кривая функции; у функции со скачком — две ветви и кружки в точке скачка. */
  function curve(p, fn, from = fn.a, to = fn.b) {
    if (fn.at === undefined) return p.fn(fn.f, 'curve', { from, to });
    const e = 1e-9;
    p.path([[from, fn.f(from)], [fn.at - e, fn.f(fn.at - e)], null, [fn.at, fn.f(fn.at)], [to, fn.f(to)]], 'curve');
    p.dot(fn.at, fn.f(fn.at - e), 'hollow small', 4, 'main');
    return p.dot(fn.at, fn.f(fn.at), 'small', 4, 'main');
  }
  /** Стрелки ← → у перетаскиваемой точки. */
  function arrows(hd, step) {
    hd.el.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      step(d);
    });
  }

  /* ==================== рисунок 1: суммы Римана ==================== */
  MC.widget('riemann', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.r.kicker, title: T.r.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.78 : 0.52)), x: [0, 1], y: [0, 1], label: T.r.aria });
    let fn = FN.sq;
    let how = 'left';
    let n = 4;
    const keys = ['sq', 'sin', 'decay'];
    const cf = MC.fig.seg(keys.map((k) => ({ value: k, label: '$' + FN[k].tex.replace('f(x) = ', '') + '$' })), 'sq', (k) => {
      fn = FN[k];
      setup();
    }, T.fn);
    const ch = MC.fig.seg(['left', 'right', 'mid', 'rand', 'trap'].map((k) => ({ value: k, label: T.r[k] })), how, (k) => {
      how = k;
      draw();
    }, T.r.how);
    const sn = MC.fig.slider({ label: T.r.n, min: 1, max: 60, step: 1, value: n, fmt: (v) => String(v), oninput: (v) => {
      n = v;
      draw();
    } });
    fig.controls.append(cf.el, ch.el, sn.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 's', label: T.r.sum }, { key: 'x', label: T.r.exact }, { key: 'e', label: T.r.err }]);
    function setup() {
      const w = fn.b - fn.a;
      p.setDomain([fn.a - 0.03 * w, fn.b + 0.09 * w], fn.y);
      p.axes({ xLabel: 'x', yLabel: 'y' });
      draw();
    }
    function draw() {
      p.clear();
      const list = strips(fn, n, how);
      for (const q of list) {
        if (how === 'trap') p.polygon([[q.x0, 0], [q.x1, 0], [q.x1, fn.f(q.x1)], [q.x0, fn.f(q.x0)]], 'poly', 'main');
        else box(p, q.x0, 0, q.x1, fn.f(q.t), 'poly');
      }
      curve(p, fn);
      if (n <= 24 && how !== 'trap') for (const q of list) p.dot(q.t, fn.f(q.t), 'accent small', 3.5, 'front');
      const S = sum(fn, n, how);
      const I = exact(fn);
      const e = S - I;
      ro.set('s', U.fixed(S, 5), 'accent');
      ro.set('x', U.fixed(I, 5));
      ro.set('e', (e > 0 ? '+' : '') + U.fixed(e, 5), 'warm');
      const w = Math.abs(e) < 5e-6 ? T.r.same : e > 0 ? T.r.over : T.r.under;
      if (how === 'rand') {
        // отклонение не больше, чем у наихудшего выбора: сумма (max − min)·h по полоскам
        const h = (fn.b - fn.a) / n;
        const osc = list.reduce((s, q) => {
          const v = [fn.f(q.x0), fn.f(q.x1)];
          if (fn === FN.sin && q.x0 < Math.PI / 2 && q.x1 > Math.PI / 2) v.push(1);
          return s + (Math.max(...v) - Math.min(...v)) * h;
        }, 0);
        setNote(fig, T.r.randNote(n, w, U.fmt(Math.ceil(osc * 1e4) / 1e4, 4)));
      } else {
        const e2 = sum(fn, 2 * n, how) - I;
        setNote(fig, Math.abs(e) < 5e-6 || Math.abs(e2) < 1e-9 ? T.r.plain(n, w) : T.r.note(n, w, U.fmt(Math.abs(e2), 5), U.fmt(Math.abs(e / e2), 1)));
      }
    }
    setup();
  });

  /* ==================== рисунок 2: зазор верхней и нижней сумм ==================== */
  MC.widget('squeeze', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.72 : 0.5)), x: [-0.03, 1.62], y: [0, 1.12], label: T.s.aria });
    p.axes({ xTicks: [0.25, 0.5, 0.75, 1], xLabel: 'x', yLabel: 'y' });
    let fn = FN.sq;
    let n = 6;
    let t = 1;
    const cf = MC.fig.seg(['sq', 'jump'].map((k) => ({ value: k, label: T.s.names[k] })), 'sq', (k) => {
      fn = FN[k];
      draw();
    }, T.fn);
    const sn = MC.fig.slider({ label: T.s.n, min: 2, max: 40, step: 1, value: n, fmt: (v) => String(v), oninput: (v) => {
      n = v;
      draw();
    } });
    const st = MC.fig.slider({ label: T.s.slide, min: 0, max: 1, step: 0.01, value: t, fmt: (v) => Math.round(v * 100) + ' %', oninput: (v) => {
      t = v;
      draw();
    } });
    fig.controls.append(cf.el, sn.el, st.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'l', label: T.s.low }, { key: 'u', label: T.s.up }, { key: 'g', label: T.s.gap }]);
    function draw() {
      p.clear();
      const h = 1 / n;
      const X = 1.09;
      for (let i = 0; i < n; i++) {
        const y0 = fn.f(i * h);
        const y1 = fn.f((i + 1) * h);
        box(p, i * h, 0, (i + 1) * h, y0, 'poly');
        if (t > 0.02) box(p, i * h, y0, (i + 1) * h, y1, 'poly faint');
      }
      curve(p, fn);
      for (let i = 0; i < n; i++) {
        const y0 = fn.f(i * h);
        const y1 = fn.f((i + 1) * h);
        const x = i * h + (X - i * h) * t;
        box(p, x, y0, x + h, y1, 'area warm');
        p.path([[x, y0], [x + h, y0], [x + h, y1], [x, y1], [x, y0]], 'curve warm thin');
      }
      const lo = lower(fn, n);
      const up = upper(fn, n);
      ro.set('l', U.fixed(lo, 4), 'accent');
      ro.set('u', U.fixed(up, 4));
      ro.set('g', U.fixed(up - lo, 4), 'warm');
      setNote(fig, t > 0.99 ? T.s.note(U.fmt(h, 4), U.fmt(up - lo, 4)) : T.s.go, t > 0.99 ? 'ok' : '');
    }
    draw();
  });

  /* ==================== рисунок 3: площадь со знаком и среднее ==================== */
  MC.widget('signed', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.g.kicker, title: T.g.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.78 : 0.5)), x: [0, 1], y: [0, 1], label: T.g.aria });
    let fn = FN.wave;
    let a = fn.from;
    let b = fn.to;
    let mean = false;
    let ha = null;
    let hb = null;
    const cf = MC.fig.seg(['wave', 'speed', 'cube'].map((k) => ({ value: k, label: T.g.names[k] })), 'wave', (k) => {
      fn = FN[k];
      setup();
    }, T.fn);
    const mk = (label, set) => MC.fig.slider({ label, min: 0, max: 1, step: 0.005, value: 0, map: (v) => fn.a + (fn.b - fn.a) * v, fmt: (v) => U.fixed(v, 2), oninput: set });
    const sa = mk(T.g.from, (v) => {
      a = v;
      draw();
    });
    const sb = mk(T.g.to, (v) => {
      b = v;
      draw();
    });
    const cm = MC.fig.check(T.g.mean, false, (on) => {
      mean = on;
      draw();
    });
    fig.controls.append(cf.el, cm.el, sa.el, sb.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'i', label: T.g.int }, { key: 'u', label: T.g.up }, { key: 'd', label: T.g.down }, { key: 'm', label: T.g.avg }]);
    const unit = (v) => (v - fn.a) / (fn.b - fn.a);
    function setup() {
      a = fn.from;
      b = fn.to;
      const w = fn.b - fn.a;
      p.setDomain([fn.a - 0.05 * w, fn.b + 0.11 * w], fn.y);
      p.axes({ xLabel: 'x', yLabel: 'y' });
      p.clear();
      ha = p.handle(a, 0, (q) => moveA(q.x), 'accent');
      hb = p.handle(b, 0, (q) => moveB(q.x), 'accent');
      arrows(ha, (d) => moveA(a + d * 0.01 * w));
      arrows(hb, (d) => moveB(b + d * 0.01 * w));
      sa.set(unit(a));
      sb.set(unit(b));
      draw();
    }
    function moveA(v) {
      a = U.clamp(v, fn.a, fn.b);
      sa.set(unit(a));
      draw();
    }
    function moveB(v) {
      b = U.clamp(v, fn.a, fn.b);
      sb.set(unit(b));
      draw();
    }
    function fill(lo, hi, sign, cls) {
      const N = 240;
      const pts = [[lo, 0]];
      for (let i = 0; i <= N; i++) {
        const x = lo + ((hi - lo) * i) / N;
        const v = fn.f(x);
        pts.push([x, sign > 0 ? Math.max(v, 0) : Math.min(v, 0)]);
      }
      pts.push([hi, 0]);
      p.polygon(pts, cls, 'main');
    }
    function draw() {
      p.clear('main');
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const s = parts(fn, lo, hi);
      const len = hi - lo;
      const I = a <= b ? s.total : -s.total;
      if (len > 1e-6) {
        fill(lo, hi, 1, 'area');
        fill(lo, hi, -1, 'area warm');
      }
      p.fn(fn.f, 'curve');
      p.seg(lo, 0, hi, 0, 'curve accent', 'main');
      const m = len > 1e-6 ? s.total / len : fn.f(a);
      if (mean) {
        box(p, lo, 0, hi, m, 'area teal');
        p.seg(lo, m, hi, m, 'curve teal', 'main');
        p.text(lo + 0.3 * len, m, T.g.ml, 'lbl teal', { dy: m >= 0 ? -7 : 17, anchor: 'middle', layer: 'main' });
      }
      p.text(a, 0, 'a', 'lbl accent', { dy: fn.f(a) > 0 ? 28 : -18, anchor: 'middle', layer: 'main' });
      p.text(b, 0, 'b', 'lbl accent', { dy: fn.f(b) > 0 ? 28 : -18, anchor: 'middle', layer: 'main' });
      ha.place(a, 0);
      hb.place(b, 0);
      const f4 = (v) => U.fmt(v, 3);
      ro.set('i', f4(I), 'accent');
      ro.set('u', f4(s.up), 'accent');
      ro.set('d', f4(s.down), 'warm');
      ro.set('m', f4(m), 'teal');
      if (len < 1e-6) setNote(fig, T.g.empty);
      else if (a > b) setNote(fig, T.g.rev(f4(I)));
      else if (Math.abs(I) < 1e-3 && s.up > 1e-3) setNote(fig, T.g.zero(f4(s.up)), 'ok');
      else setNote(fig, T.g.note(f4(s.up), f4(s.down), f4(I)));
    }
    setup();
  });

  /* ==================== рисунок 4: порядок ошибки ==================== */
  MC.widget('error-order', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.e.kicker, title: T.e.title });
    const W = widthOf(fig.plot);
    const small = W < 520;
    const Y = [-9.4, 0.6];
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (small ? 0.95 : 0.58)), x: [0, 4], y: Y, label: T.e.aria, margin: { l: 46, r: 14, t: 22, b: 48 } });
    // деления — степени десяти
    const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 4: '⁴', 6: '⁶', 8: '⁸' };
    p.axes({ xTicks: [0, 1, 2, 3, 4], yTicks: [-8, -6, -4, -2, 0], labels: false });
    [0, 1, 2, 3, 4].forEach((v) => p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(v), y: p.py[0] + 18, 'text-anchor': v === 4 ? 'end' : 'middle' }, String(10 ** v))));
    [-8, -6, -4, -2, 0].forEach((v) => p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.px[0] - 8, y: p.sy(v) + 4, 'text-anchor': 'end' }, v ? '10' + String(v).split('').map((c) => SUP[c]).join('') : '1')));
    p.back.appendChild(MC.svg('text', { class: 'tick-label', x: (p.px[0] + p.px[1]) / 2, y: p.py[0] + 38, 'text-anchor': 'middle' }, T.e.x));
    p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.px[0] - 30, y: 11 }, T.e.y));
    let key = 'sq';
    let lg = 2;
    const NS = Array.from({ length: 33 }, (_, i) => Math.round(10 ** (i / 8)));
    const cache = {};
    function data(k) {
      if (cache[k]) return cache[k];
      const fn = FN[k];
      const I = exact(fn);
      const d = { sd: spread(fn), mc: [] };
      for (const w of ['left', 'mid', 'trap']) d[w] = NS.map((n) => [Math.log10(n), Math.log10(Math.abs(sum(fn, n, w) - I))]);
      const r = rng(11);
      let s = 0;
      let i = 0;
      for (const n of NS) {
        for (; i < n; i++) s += fn.f(fn.a + (fn.b - fn.a) * r());
        d.mc.push([Math.log10(n), Math.log10(Math.max(1e-12, Math.abs((s / n) * (fn.b - fn.a) - I)))]);
      }
      return (cache[k] = d);
    }
    const cf = MC.fig.seg(['sq', 'decay', 'root'].map((k) => ({ value: k, label: T.e.names[k] })), key, (k) => {
      key = k;
      draw();
    }, T.fn);
    const sn = MC.fig.slider({ label: T.e.n, min: 0, max: 3, step: 0.125, value: lg, map: (v) => Math.round(10 ** v), fmt: (v) => String(v), oninput: (v) => {
      lg = Math.log10(v);
      draw();
    } });
    fig.controls.append(cf.el, sn.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'l', label: T.e.left }, { key: 'm', label: T.e.mid }, { key: 't', label: T.e.trap }, { key: 'c', label: T.e.typ }]);
    const sci = (v) => {
      const e = Math.floor(Math.log10(v));
      if (e >= -3) return U.fmt(v, 4);
      return U.fixed(v / 10 ** e, 1) + '·10' + String(e).split('').map((c) => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' })[c]).join('');
    };
    function draw() {
      p.clear();
      const fn = FN[key];
      const d = data(key);
      const I = exact(fn);
      const n = Math.round(10 ** lg);
      p.seg(lg, Y[0], lg, Y[1], 'guide', 'main');
      p.path([[0, Math.log10(d.sd)], [4, Math.log10(d.sd) - 2]], 'curve warm dash thin');
      d.mc.forEach((q) => p.dot(q[0], q[1], 'warm small', 3, 'main'));
      p.path(d.left, 'curve');
      p.path(d.trap, 'curve teal');
      p.path(d.mid, 'curve accent');
      const err = (w, m) => Math.abs(sum(fn, m, w) - I);
      const E = { l: err('left', n), m: err('mid', n), t: err('trap', n), c: d.sd / Math.sqrt(n) };
      p.dot(lg, Math.log10(E.l), '', 5);
      p.dot(lg, Math.log10(E.t), 'teal', 5);
      p.dot(lg, Math.log10(E.m), 'accent', 5);
      p.dot(lg, Math.log10(E.c), 'warm', 5);
      const at = (arr, x) => arr[Math.round(x * 8)][1];
      const L = small ? 3.95 : 3.9;
      p.text(L, at(d.trap, 3), T.e.trap, 'lbl teal', { anchor: 'end', dy: -6 });
      p.text(1.9, at(d.mid, 2.375), T.e.mid, 'lbl accent', { anchor: 'end', dy: 10 });
      p.text(0.4, at(d.left, 0.375), T.e.left, 'lbl ink', { dy: -8 });
      p.text(L, Math.log10(d.sd) - 1.2, T.e.mc, 'lbl warm', { anchor: 'end', dy: -16 });
      ro.set('l', sci(E.l));
      ro.set('m', sci(E.m), 'accent');
      ro.set('t', sci(E.t), 'teal');
      ro.set('c', sci(E.c), 'warm');
      const k = (w) => U.fmt(err(w, n) / err(w, 10 * n), 1);
      setNote(fig, T.e.note(k('left'), k('mid'), k('trap'), U.fmt(Math.sqrt(10), 1)) + (key === 'root' ? T.e.root : ''));
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
