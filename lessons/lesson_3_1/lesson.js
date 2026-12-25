/* Урок 3.1 «Векторы»: сумма, разность и умножение на число (vec-ops), проекция и угол (vec-dot),
 * линейная комбинация и базис (vec-comb), прямая w·x + b = 0 и расстояние до неё (vec-line).
 * Чистые вычисления рисунков — MC.vecLesson; их проверяет tests/js/lessons_vectors.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const EPS = 1e-9;

  /* ------------------------------------- вычисления ------------------------------------- */
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const len = (a) => Math.sqrt(dot(a, a));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const scale = (c, a) => a.map((v) => c * v);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  /** Косинус угла; null, если один из векторов нулевой. */
  const cos = (a, b) => {
    const n = len(a) * len(b);
    return n < EPS ? null : Math.max(-1, Math.min(1, dot(a, b) / n));
  };
  const angle = (a, b) => {
    const c = cos(a, b);
    return c === null ? null : (Math.acos(c) * 180) / Math.PI;
  };
  /** Проекция a на прямую вектора b ≠ 0: коэффициент t, сама проекция p и остаток r = a − p. */
  const project = (a, b) => {
    const t = dot(a, b) / dot(b, b);
    const p = scale(t, b);
    return { t, p, r: sub(a, p) };
  };
  /** Коэффициенты s, t разложения v = s·a + t·b; null, если a и b на одной прямой. */
  const solve = (a, b, v) => {
    const d = cross(a, b);
    return Math.abs(d) < EPS ? null : [cross(v, b) / d, cross(a, v) / d];
  };
  /** Прямая w·x + b = 0 (w ≠ 0): значение модели, расстояние со знаком, ближайшая точка прямой. */
  const lineInfo = (w, b, x) => {
    const n = len(w);
    const score = dot(w, x) + b;
    return { score, dist: score / n, foot: sub(x, scale(score / (n * n), w)), base: scale(-b / (n * n), w) };
  };
  /** Часть прямоугольника [x0, x1] × [y0, y1], где w·x + b ≥ 0 (отсечение многоугольника). */
  const halfPlane = (w, b, x, y) => {
    const P = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]];
    const g = (p) => dot(w, p) + b;
    const out = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % 4];
      const gp = g(p);
      const gq = g(q);
      if (gp >= 0) out.push(p);
      if (gp >= 0 !== gq >= 0) {
        const k = gp / (gp - gq);
        out.push([p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])]);
      }
    });
    return out;
  };
  MC.vecLesson = {
    dot, len, add, sub, scale, cross, cos, angle, project, solve, lineInfo, halfPlane,
    START: { week1: [3, 1], week2: [1, 2], a: [4, 3], b: [3, 4], w: [3, 4], bias: -10, comb: { a: [2, 1], b: [-1, 1], v: [4, -1] } },
  };
  if (!MC.widget || !MC.Plot) return;

  const { START } = MC.vecLesson;
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;
  const fmt = (v, d = 3) => U.fmt(v, d);
  const pt = (p, d = 2) => U.pt(p[0], p[1], d);

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      end: (n) => 'Конец вектора ' + n + ': тяните или двигайте стрелками',
      point: (n) => 'Точка ' + n + ': тяните или двигайте стрелками',
      o: {
        kicker: 'Рисунок 1', title: 'Сложить, вычесть, растянуть', aria: 'Векторы a и b и результат действия',
        modes: { sum: 'Сумма', diff: 'Разность', mul: 'Умножение на число' }, modeAria: 'Действие', c: 'Число $c$',
        res: { sum: '$\\mathbf{a} + \\mathbf{b}$', diff: '$\\mathbf{a} - \\mathbf{b}$', mul: '$c\\,\\mathbf{a}$' },
        la: '$|\\mathbf{a}|$', lb: '$|\\mathbf{b}|$', lr: 'длина результата',
        sum: (r, s) => 'Пунктир — те же стрелки, приложенные друг к другу: в угол параллелограмма ведут оба пути, a и затем b или b и затем a. Длина суммы ' + r + ' не больше суммы длин ' + s + '.',
        diff: (r) => 'Разность a − b ведёт из конца b в конец a. Её длина ' + r + ' — расстояние между этими точками. Бледная стрелка — тот же вектор из начала координат.',
        same: 'Концы совпали: a = b, разность — нулевой вектор.',
        mul: (c) => (Math.abs(c) < 1e-9 ? 'При c = 0 получается нулевой вектор: длина 0, направления нет.' : c > 0 ? 'c > 0: направление прежнее, длина умножается на ' + fmt(c, 2) + '.' : 'c < 0: направление противоположное, длина умножается на |c| = ' + fmt(-c, 2) + '.'),
      },
      d: {
        kicker: 'Рисунок 2', title: 'Скалярное произведение как тень', aria: 'Проекция вектора a на прямую вектора b',
        presets: { ab: 'Анна и Борис', right: 'Прямой угол', obtuse: 'Тупой угол', same: 'Одно направление' }, presetAria: 'Готовые положения',
        dot: '$\\mathbf{a} \\cdot \\mathbf{b}$', prod: '$|\\mathbf{a}|\\,|\\mathbf{b}|$', cos: '$\\cos\\theta$', th: 'угол $\\theta$', sh: 'тень $|\\mathbf{a}|\\cos\\theta$',
        acute: (s, l, d) => 'Угол острый: тень направлена вдоль b, её длина ' + s + '. Тень, умноженная на |b| = ' + l + ', даёт a · b = ' + d + '.',
        obtuse: (s, l, d) => 'Угол тупой: тень направлена против b, поэтому берётся со знаком минус, ' + s + '. Умножаем на |b| = ' + l + ': a · b = ' + d + '.',
        right: 'Угол прямой: тень стянулась в точку, a · b = 0.',
        par: (d) => 'Векторы на одной прямой: |a · b| = |a||b| = ' + d + ' — наибольшее, что допускает неравенство Коши — Буняковского.',
        zero: 'Один из векторов нулевой: скалярное произведение равно 0, угол не определён.',
      },
      c: {
        kicker: 'Рисунок 3', title: 'Собрать вектор v из a и b', aria: 'Линейная комбинация векторов a и b',
        presets: { std: 'Стандартный базис', skew: 'Косой базис', dep: 'Зависимые' }, presetAria: 'Пара векторов',
        solve: 'Найти коэффициенты', comb: '$s\\,\\mathbf{a} + t\\,\\mathbf{b}$', v: 'цель $\\mathbf{v}$', gap: 'осталось до $\\mathbf{v}$', det: '$a_1 b_2 - a_2 b_1$',
        hit: (s, t) => 'Собрано: s = ' + s + ', t = ' + t + '. Векторы не лежат на одной прямой, поэтому других коэффициентов для этого v нет.',
        hitDep: 'v лежит на прямой векторов a и b. Собрать его можно бесконечным числом способов: прибавьте к s и к t по единице — результат не изменится, ведь a + b = 0.',
        go: 'Сетка проходит через все точки с целыми s и t. Подберите ползунки так, чтобы путь s·a, затем t·b закончился в v, или нажмите «Найти коэффициенты».',
        dep: 'a и b лежат на одной прямой, и вся комбинация не выходит из неё. До этого v не добраться ни при каких s и t.',
      },
      l: {
        kicker: 'Рисунок 4', title: 'Модель делит плоскость прямой', aria: 'Прямая w·x + b = 0, вектор w и точка x',
        w1: '$w_1$', w2: '$w_2$', b: '$b$', score: '$\\mathbf{w} \\cdot \\mathbf{x} + b$', n: '$|\\mathbf{w}|$', dist: 'расстояние до прямой', foot: 'ближайшая точка',
        pos: (d) => 'Точка на закрашенной стороне, куда смотрит w: значение положительно. До прямой ' + d + '.',
        neg: (d) => 'Точка на стороне, от которой w отвёрнут: значение отрицательно. До прямой ' + d + '.',
        on: 'Точка на прямой: w · x + b = 0, модель не выбирает ни одну сторону.',
        zero: 'w = 0: прямой нет, значение w · x + b равно b во всех точках.',
      },
    },
    en: {
      end: (n) => 'Tip of vector ' + n + ': drag it or use the arrow keys',
      point: (n) => 'Point ' + n + ': drag it or use the arrow keys',
      o: {
        kicker: 'Figure 1', title: 'Add, subtract, stretch', aria: 'Vectors a and b and the result of the operation',
        modes: { sum: 'Sum', diff: 'Difference', mul: 'Multiply by a number' }, modeAria: 'Operation', c: 'Number $c$',
        res: { sum: '$\\mathbf{a} + \\mathbf{b}$', diff: '$\\mathbf{a} - \\mathbf{b}$', mul: '$c\\,\\mathbf{a}$' },
        la: '$|\\mathbf{a}|$', lb: '$|\\mathbf{b}|$', lr: 'length of the result',
        sum: (r, s) => 'The dashed arrows are the same vectors placed end to end: both routes, a then b and b then a, lead to the corner of the parallelogram. The length of the sum, ' + r + ', is at most the sum of the lengths, ' + s + '.',
        diff: (r) => 'The difference a − b leads from the tip of b to the tip of a. Its length ' + r + ' is the distance between these points. The pale arrow is the same vector drawn from the origin.',
        same: 'The tips coincide: a = b, and the difference is the zero vector.',
        mul: (c) => (Math.abs(c) < 1e-9 ? 'With c = 0 we get the zero vector: length 0 and no direction.' : c > 0 ? 'c > 0: the direction stays, the length is multiplied by ' + fmt(c, 2) + '.' : 'c < 0: the direction is reversed, the length is multiplied by |c| = ' + fmt(-c, 2) + '.'),
      },
      d: {
        kicker: 'Figure 2', title: 'The dot product as a shadow', aria: 'The projection of vector a onto the line of vector b',
        presets: { ab: 'Anna and Boris', right: 'Right angle', obtuse: 'Obtuse angle', same: 'Same direction' }, presetAria: 'Preset positions',
        dot: '$\\mathbf{a} \\cdot \\mathbf{b}$', prod: '$|\\mathbf{a}|\\,|\\mathbf{b}|$', cos: '$\\cos\\theta$', th: 'angle $\\theta$', sh: 'shadow $|\\mathbf{a}|\\cos\\theta$',
        acute: (s, l, d) => 'The angle is acute: the shadow points along b, its length is ' + s + '. The shadow times |b| = ' + l + ' gives a · b = ' + d + '.',
        obtuse: (s, l, d) => 'The angle is obtuse: the shadow points against b, so it is taken with a minus sign, ' + s + '. Multiply by |b| = ' + l + ': a · b = ' + d + '.',
        right: 'The angle is right: the shadow has shrunk to a point, a · b = 0.',
        par: (d) => 'The vectors lie on one line: |a · b| = |a||b| = ' + d + ', the largest value the Cauchy–Schwarz inequality allows.',
        zero: 'One of the vectors is zero: the dot product is 0 and the angle is undefined.',
      },
      c: {
        kicker: 'Figure 3', title: 'Build the vector v from a and b', aria: 'A linear combination of the vectors a and b',
        presets: { std: 'Standard basis', skew: 'Skewed basis', dep: 'Dependent' }, presetAria: 'Pair of vectors',
        solve: 'Find the coefficients', comb: '$s\\,\\mathbf{a} + t\\,\\mathbf{b}$', v: 'target $\\mathbf{v}$', gap: 'left to $\\mathbf{v}$', det: '$a_1 b_2 - a_2 b_1$',
        hit: (s, t) => 'Built: s = ' + s + ', t = ' + t + '. The vectors are not on one line, so no other coefficients give this v.',
        hitDep: 'v lies on the line of a and b. There are infinitely many ways to build it: add one to both s and t and the result does not change, because a + b = 0.',
        go: 'The grid passes through all points with integer s and t. Set the sliders so that the path s·a, then t·b ends at v, or press “Find the coefficients”.',
        dep: 'a and b lie on one line, and no combination leaves it. This v cannot be reached with any s and t.',
      },
      l: {
        kicker: 'Figure 4', title: 'A model splits the plane with a line', aria: 'The line w·x + b = 0, the vector w and the point x',
        w1: '$w_1$', w2: '$w_2$', b: '$b$', score: '$\\mathbf{w} \\cdot \\mathbf{x} + b$', n: '$|\\mathbf{w}|$', dist: 'distance to the line', foot: 'nearest point',
        pos: (d) => 'The point is on the shaded side, where w points: the value is positive. The distance to the line is ' + d + '.',
        neg: (d) => 'The point is on the side w points away from: the value is negative. The distance to the line is ' + d + '.',
        on: 'The point is on the line: w · x + b = 0, and the model prefers neither side.',
        zero: 'w = 0: there is no line, the value w · x + b equals b at every point.',
      },
    },
    uz: {
      end: (n) => n + ' vektorning uchi: torting yoki strelka tugmalari bilan suring',
      point: (n) => n + ' nuqta: torting yoki strelka tugmalari bilan suring',
      o: {
        kicker: '1-rasm', title: 'Qo‘shish, ayirish, cho‘zish', aria: 'a va b vektorlar hamda amal natijasi',
        modes: { sum: 'Yig‘indi', diff: 'Ayirma', mul: 'Songa ko‘paytirish' }, modeAria: 'Amal', c: '$c$ son',
        res: { sum: '$\\mathbf{a} + \\mathbf{b}$', diff: '$\\mathbf{a} - \\mathbf{b}$', mul: '$c\\,\\mathbf{a}$' },
        la: '$|\\mathbf{a}|$', lb: '$|\\mathbf{b}|$', lr: 'natija uzunligi',
        sum: (r, s) => 'Punktir — bir-birining uchiga qo‘yilgan o‘sha strelkalar: parallelogramm burchagiga ikkala yo‘l ham olib boradi, a va keyin b yoki b va keyin a. Yig‘indi uzunligi ' + r + ' uzunliklar yig‘indisi ' + s + ' dan katta emas.',
        diff: (r) => 'a − b ayirma b uchidan a uchiga olib boradi. Uning uzunligi ' + r + ' — shu nuqtalar orasidagi masofa. Xira strelka — koordinata boshidan chizilgan o‘sha vektor.',
        same: 'Uchlar ustma-ust tushdi: a = b, ayirma — nol vektor.',
        mul: (c) => (Math.abs(c) < 1e-9 ? 'c = 0 da nol vektor hosil bo‘ladi: uzunligi 0, yo‘nalishi yo‘q.' : c > 0 ? 'c > 0: yo‘nalish avvalgidek, uzunlik ' + fmt(c, 2) + ' ga ko‘payadi.' : 'c < 0: yo‘nalish qarama-qarshi, uzunlik |c| = ' + fmt(-c, 2) + ' ga ko‘payadi.'),
      },
      d: {
        kicker: '2-rasm', title: 'Skalyar ko‘paytma — soya', aria: 'a vektorning b vektor to‘g‘ri chizig‘iga proyeksiyasi',
        presets: { ab: 'Anna va Boris', right: 'To‘g‘ri burchak', obtuse: 'O‘tmas burchak', same: 'Bir xil yo‘nalish' }, presetAria: 'Tayyor holatlar',
        dot: '$\\mathbf{a} \\cdot \\mathbf{b}$', prod: '$|\\mathbf{a}|\\,|\\mathbf{b}|$', cos: '$\\cos\\theta$', th: '$\\theta$ burchak', sh: 'soya $|\\mathbf{a}|\\cos\\theta$',
        acute: (s, l, d) => 'Burchak o‘tkir: soya b bo‘ylab yo‘nalgan, uzunligi ' + s + '. Soyani |b| = ' + l + ' ga ko‘paytirsak, a · b = ' + d + ' chiqadi.',
        obtuse: (s, l, d) => 'Burchak o‘tmas: soya b ga qarshi yo‘nalgan, shuning uchun minus ishora bilan olinadi, ' + s + '. |b| = ' + l + ' ga ko‘paytiramiz: a · b = ' + d + '.',
        right: 'Burchak to‘g‘ri: soya nuqtaga aylandi, a · b = 0.',
        par: (d) => 'Vektorlar bitta to‘g‘ri chiziqda: |a · b| = |a||b| = ' + d + ' — Koshi — Bunyakovskiy tengsizligi yo‘l qo‘yadigan eng katta qiymat.',
        zero: 'Vektorlardan biri nol: skalyar ko‘paytma 0 ga teng, burchak aniqlanmagan.',
      },
      c: {
        kicker: '3-rasm', title: 'v vektorni a va b dan yig‘ish', aria: 'a va b vektorlarning chiziqli kombinatsiyasi',
        presets: { std: 'Standart bazis', skew: 'Qiyshiq bazis', dep: 'Bog‘liq' }, presetAria: 'Vektorlar jufti',
        solve: 'Koeffitsiyentlarni topish', comb: '$s\\,\\mathbf{a} + t\\,\\mathbf{b}$', v: 'maqsad $\\mathbf{v}$', gap: '$\\mathbf{v}$ gacha qoldi', det: '$a_1 b_2 - a_2 b_1$',
        hit: (s, t) => 'Yig‘ildi: s = ' + s + ', t = ' + t + '. Vektorlar bitta to‘g‘ri chiziqda yotmaydi, shuning uchun bu v uchun boshqa koeffitsiyentlar yo‘q.',
        hitDep: 'v a va b vektorlar to‘g‘ri chizig‘ida yotadi. Uni cheksiz ko‘p usulda yig‘ish mumkin: s ga ham, t ga ham birni qo‘shing — natija o‘zgarmaydi, chunki a + b = 0.',
        go: 'To‘r s va t butun bo‘lgan barcha nuqtalardan o‘tadi. Slayderlarni shunday tanlangki, s·a, keyin t·b yo‘li v da tugasin yoki «Koeffitsiyentlarni topish» ni bosing.',
        dep: 'a va b bitta to‘g‘ri chiziqda yotadi, hech bir kombinatsiya undan chiqmaydi. Bu v ga hech qanday s va t bilan yetib bo‘lmaydi.',
      },
      l: {
        kicker: '4-rasm', title: 'Model tekislikni to‘g‘ri chiziq bilan bo‘ladi', aria: 'w·x + b = 0 to‘g‘ri chiziq, w vektor va x nuqta',
        w1: '$w_1$', w2: '$w_2$', b: '$b$', score: '$\\mathbf{w} \\cdot \\mathbf{x} + b$', n: '$|\\mathbf{w}|$', dist: 'to‘g‘ri chiziqqacha masofa', foot: 'eng yaqin nuqta',
        pos: (d) => 'Nuqta w qaragan, bo‘yalgan tomonda: qiymat musbat. To‘g‘ri chiziqqacha ' + d + '.',
        neg: (d) => 'Nuqta w teskari qaragan tomonda: qiymat manfiy. To‘g‘ri chiziqqacha ' + d + '.',
        on: 'Nuqta to‘g‘ri chiziqda: w · x + b = 0, model hech bir tomonni tanlamaydi.',
        zero: 'w = 0: to‘g‘ri chiziq yo‘q, w · x + b qiymati hamma nuqtada b ga teng.',
      },
    },
  });

  /* ------------------------------------- общие части ------------------------------------- */
  const widthOf = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const snap = (v, lim, st = 0.5) => U.clamp(Math.round(v / st) * st, lim[0], lim[1]);
  /** Перетаскиваемая точка на сетке с шагом st: мышь, палец, стрелки клавиатуры. */
  function grip(plot, label, get, lim, onchange, cls, st = 0.5) {
    const move = (x, y) => {
      const q = [snap(x, lim.x, st), snap(y, lim.y, st)];
      const p = get();
      if (q[0] === p[0] && q[1] === p[1]) return;
      onchange(q);
    };
    const h = plot.handle(get()[0], get()[1], (e) => move(e.x, e.y), cls);
    h.el.setAttribute('aria-label', label);
    h.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
      if (!d) return;
      e.preventDefault();
      move(get()[0] + d[0], get()[1] + d[1]);
    });
    return {
      place() {
        const p = get();
        h.place(p[0], p[1]);
        h.el.setAttribute('aria-valuetext', pt(p));
      },
    };
  }
  /** Стрелка до перетаскиваемой точки: наконечник виден перед кружком, а не под ним. */
  function armTo(plot, p, cls) {
    const px = Math.hypot(plot.sx(p[0]) - plot.sx(0), plot.sy(p[1]) - plot.sy(0));
    if (px < 14) return;
    const k = 1 - 7 / px;
    plot.arrow(0, 0, k * p[0], k * p[1], cls, 'main');
  }
  /** Имя у конца стрелки — с внешней стороны относительно вектора other. */
  function tipLabel(plot, p, other, text, cls, gap = 17) {
    const n = Math.hypot(p[0], p[1]);
    if (n < 0.05) return;
    const side = cross(p, other) > 0 ? -1 : 1;
    const f = Math.atan2(p[1], p[0]) + side * 0.95;
    plot.text(p[0], p[1], text, 'lbl ' + cls, { dx: Math.cos(f) * gap, dy: -Math.sin(f) * gap + 5, anchor: 'middle', layer: 'main' });
  }
  /** Знак прямого угла в точке p между направлениями u и v. */
  function rightAngle(plot, p, u, v, size) {
    const a = scale(size / len(u), u);
    const b = scale(size / len(v), v);
    plot.path([add(p, a), add(add(p, a), b), add(p, b)], 'curve thin teal');
  }
  const M = { l: 26, r: 10, t: 10, b: 26 };

  /* ==================== рисунок 1: сумма, разность, умножение на число ==================== */
  MC.widget('vec-ops', (el) => {
    const t = T.o;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.8 : 0.62)), x: [-6.4, 6.4], y: [-4.4, 4.4], equal: true, label: t.aria, margin: M });
    plot.axes({ xLabel: 'x', yLabel: 'y' });
    let a = START.week1.slice();
    let b = START.week2.slice();
    let mode = 'sum';
    let c = -1.5;
    const seg = F.seg(['sum', 'diff', 'mul'].map((k) => ({ value: k, label: t.modes[k] })), mode, (k) => {
      mode = k;
      draw();
    }, t.modeAria);
    const sc = F.slider({ label: t.c, min: -2, max: 2, step: 0.25, value: c, oninput: (v) => {
      c = v;
      draw();
    } });
    fig.controls.append(seg.el, sc.el);
    const resLabel = H('span');
    const ro = F.readout(fig.readout, [
      { key: 'a', label: '$\\mathbf{a}$' }, { key: 'b', label: '$\\mathbf{b}$' }, { key: 'r', label: '' },
      { key: 'la', label: t.la }, { key: 'lb', label: t.lb }, { key: 'lr', label: t.lr },
    ]);
    const cells = fig.readout.children;
    cells[2].firstChild.replaceWith(resLabel);
    const lim = { x: [-3, 3], y: [-2, 2] };
    const ha = grip(plot, T.end('a'), () => a, lim, (p) => {
      a = p;
      draw();
    }, 'accent');
    const hb = grip(plot, T.end('b'), () => b, lim, (p) => {
      b = p;
      draw();
    }, 'warm');
    let shown = null;
    function draw() {
      plot.clear('main');
      const two = mode !== 'mul';
      const r = mode === 'sum' ? add(a, b) : mode === 'diff' ? sub(a, b) : scale(c, a);
      if (mode === 'sum') {
        plot.polygon([[0, 0], a, r, b], 'poly faint');
        plot.arrow(a[0], a[1], r[0], r[1], 'warm', 'main').classList.add('ghost-arrow');
        plot.arrow(b[0], b[1], r[0], r[1], 'accent', 'main').classList.add('ghost-arrow');
        plot.arrow(0, 0, r[0], r[1], 'ink', 'main');
        if (len(r) > 0.3) plot.text(r[0], r[1], 'a + b', 'lbl ink', { dx: r[0] >= 0 ? 8 : -8, dy: r[1] >= 0 ? -8 : 18, anchor: r[0] >= 0 ? 'start' : 'end', layer: 'main' });
      } else if (mode === 'diff') {
        plot.arrow(0, 0, r[0], r[1], 'ink', 'main').classList.add('ghost-arrow');
        const far = Math.hypot(plot.sx(a[0]) - plot.sx(b[0]), plot.sy(a[1]) - plot.sy(b[1]));
        const q = far > 16 ? add(b, scale(1 - 7 / far, r)) : a;
        plot.arrow(b[0], b[1], q[0], q[1], 'ink', 'main');
        const m = scale(0.5, add(a, b));
        if (len(r) > 0.3) plot.text(m[0], m[1], 'a − b', 'lbl ink', { dx: m[0] >= 0 ? 10 : -10, dy: m[1] >= 0 ? -8 : 18, anchor: m[0] >= 0 ? 'start' : 'end', layer: 'main' });
      } else {
        plot.arrow(0, 0, r[0], r[1], 'ink', 'main');
        if (len(r) > 0.3) tipLabel(plot, r, c > 0 ? scale(1, [a[1], -a[0]]) : [r[1], -r[0]], 'ca', 'ink', 20);
      }
      armTo(plot, a, 'accent');
      tipLabel(plot, a, two ? b : [-a[1], a[0]], 'a', 'accent');
      if (two) {
        armTo(plot, b, 'warm');
        tipLabel(plot, b, cross(a, b) === 0 ? [b[1], -b[0]] : a, 'b', 'warm');
      }
      ha.place();
      hb.place();
      plot.front.lastChild.style.display = two ? '' : 'none';
      sc.el.style.display = two ? 'none' : '';
      cells[1].style.display = cells[4].style.display = two ? '' : 'none';
      if (W >= 520) fig.readout.style.gridTemplateColumns = two ? 'repeat(3, 1fr)' : 'repeat(4, 1fr)';
      if (shown !== mode) resLabel.replaceChildren(F.rich(t.res[mode]));
      shown = mode;
      ro.set('a', pt(a), 'accent');
      ro.set('b', pt(b), 'warm');
      ro.set('r', pt(r, 3));
      ro.set('la', fmt(len(a)), 'accent');
      ro.set('lb', fmt(len(b)), 'warm');
      ro.set('lr', fmt(len(r)));
      if (mode === 'sum') setNote(fig, t.sum(fmt(len(r)), fmt(len(a) + len(b))));
      else if (mode === 'diff') setNote(fig, len(r) < EPS ? t.same : t.diff(fmt(len(r))));
      else setNote(fig, t.mul(c));
    }
    draw();
  });

  /* ==================== рисунок 2: скалярное произведение и проекция ==================== */
  MC.widget('vec-dot', (el) => {
    const t = T.d;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.86 : 0.66)), x: [-6, 6], y: [-5, 5], equal: true, label: t.aria, margin: M });
    plot.axes({ xLabel: 'x', yLabel: 'y' });
    const PRE = { ab: [[4, 3], [3, 4]], right: [[4, 3], [-3, 4]], obtuse: [[-2, 3], [4, 1]], same: [[4, 3], [2, 1.5]] };
    let [a, b] = PRE.ab.map((v) => v.slice());
    const seg = F.seg(Object.keys(PRE).map((k) => ({ value: k, label: t.presets[k] })), 'ab', (k) => {
      [a, b] = PRE[k].map((v) => v.slice());
      draw();
    }, t.presetAria);
    fig.controls.append(seg.el);
    const ro = F.readout(fig.readout, [
      { key: 's', label: t.sh }, { key: 'lb', label: '$|\\mathbf{b}|$' }, { key: 'd', label: t.dot },
      { key: 'c', label: t.cos }, { key: 't', label: t.th }, { key: 'p', label: t.prod },
    ]);
    if (W >= 520) fig.readout.style.gridTemplateColumns = 'repeat(3, 1fr)';
    const lim = { x: [-5, 5], y: [-4, 4] };
    const set = (k) => (p) => {
      if (k === 'a') a = p;
      else b = p;
      seg.set(null);
      draw();
    };
    const hb = grip(plot, T.end('b'), () => b, lim, set('b'), 'warm');
    const ha = grip(plot, T.end('a'), () => a, lim, set('a'), 'accent');
    function draw() {
      plot.clear('main');
      const d = dot(a, b);
      const la = len(a);
      const lb = len(b);
      const c = cos(a, b);
      const zero = c === null;
      if (lb > EPS) {
        const u = scale(20 / lb, b);
        plot.seg(-u[0], -u[1], u[0], u[1], 'guide', 'main');
      }
      if (!zero) {
        const { p, r } = project(a, b);
        const shade = plot.path([[0, 0], p], 'curve teal');
        shade.style.strokeWidth = '9px';
        shade.style.strokeOpacity = '.45';
        shade.style.strokeLinecap = 'butt';
        plot.seg(a[0], a[1], p[0], p[1], 'curve teal thin dash', 'main');
        if (len(r) > 0.45 && len(p) > 0.45) rightAngle(plot, p, r, scale(-1, p), 0.32);
        if (Math.abs(c) < 0.9999) {
          const f0 = Math.atan2(b[1], b[0]);
          let f1 = Math.atan2(a[1], a[0]) - f0;
          if (f1 > Math.PI) f1 -= 2 * Math.PI;
          if (f1 < -Math.PI) f1 += 2 * Math.PI;
          const rr = Math.min(Math.abs(f1) < 0.5 ? 2.2 : 0.9, 0.5 * Math.min(la, lb));
          plot.path(Array.from({ length: 25 }, (_, i) => [rr * Math.cos(f0 + (f1 * i) / 24), rr * Math.sin(f0 + (f1 * i) / 24)]), 'curve thin faint');
          if (Math.abs(f1) > 0.2) plot.text((rr + 0.35) * Math.cos(f0 + f1 / 2), (rr + 0.35) * Math.sin(f0 + f1 / 2), 'θ', 'lbl', { anchor: 'middle', dy: 5, layer: 'main' });
        }
      }
      armTo(plot, b, 'warm');
      armTo(plot, a, 'accent');
      tipLabel(plot, a, b, 'a', 'accent');
      tipLabel(plot, b, cross(a, b) === 0 ? [b[1], -b[0]] : a, 'b', 'warm');
      ha.place();
      hb.place();
      const sh = zero ? null : la * c;
      ro.set('d', fmt(d));
      ro.set('lb', fmt(lb), 'warm');
      ro.set('p', fmt(la * lb));
      ro.set('c', fmt(c));
      ro.set('t', zero ? '—' : U.fmt(angle(a, b), 1) + '°');
      ro.set('s', fmt(sh), 'teal');
      if (zero) setNote(fig, t.zero);
      else if (Math.abs(d) < EPS) setNote(fig, t.right, 'ok');
      else if (Math.abs(cross(a, b)) < EPS) setNote(fig, t.par(fmt(Math.abs(d))), 'ok');
      else setNote(fig, (d > 0 ? t.acute : t.obtuse)(fmt(sh), fmt(lb), fmt(d)));
    }
    draw();
  });

  /* ==================== рисунок 3: линейная комбинация и базис ==================== */
  MC.widget('vec-comb', (el) => {
    const t = T.c;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.84 : 0.62)), x: [-5.4, 5.4], y: [-3.8, 3.8], equal: true, label: t.aria, margin: M });
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
    const PRE = { std: [[1, 0], [0, 1]], skew: [START.comb.a, START.comb.b], dep: [[2, 1], [-2, -1]] };
    let [a, b] = PRE.skew;
    let v = START.comb.v.slice();
    let s = 1;
    let q = 1;
    const seg = F.seg(Object.keys(PRE).map((k) => ({ value: k, label: t.presets[k] })), 'skew', (k) => {
      [a, b] = PRE[k];
      draw();
    }, t.presetAria);
    const mk = (name, get, set) => F.slider({ label: '$' + name + '$', min: -5, max: 5, step: 1 / 6, value: get, oninput: (x) => {
      set(x);
      draw();
    } });
    const ss = mk('s', s, (x) => (s = x));
    const sq = mk('t', q, (x) => (q = x));
    const btn = F.button(null, t.solve, () => {
      let k = solve(a, b, v);
      if (!k && Math.abs(cross(a, v)) < EPS) k = [dot(v, a) / dot(a, a), 0]; // v на прямой зависимых векторов
      if (!k) return draw();
      [s, q] = k;
      ss.set(s);
      sq.set(q);
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'row', style: { flex: '1 1 100%' } }, ss.el, sq.el, btn));
    const ro = F.readout(fig.readout, [
      { key: 'r', label: t.comb }, { key: 'v', label: t.v }, { key: 'g', label: t.gap }, { key: 'd', label: t.det },
    ]);
    const hv = grip(plot, T.point('v'), () => v, { x: [-5, 5], y: [-3, 3] }, (p) => {
      v = p;
      draw();
    }, 'ink');
    function draw() {
      plot.clear('main');
      const dep = Math.abs(cross(a, b)) < EPS;
      const R = 14;
      if (dep) plot.seg(-9 * a[0], -9 * a[1], 9 * a[0], 9 * a[1], 'tgrid', 'main');
      else {
        for (let k = -R; k <= R; k++) {
          const p = scale(k, a);
          const r = scale(k, b);
          const A = scale(R, a);
          const B = scale(R, b);
          plot.seg(p[0] - B[0], p[1] - B[1], p[0] + B[0], p[1] + B[1], 'tgrid', 'main');
          plot.seg(r[0] - A[0], r[1] - A[1], r[0] + A[0], r[1] + A[1], 'tgrid', 'main');
        }
      }
      const sa = scale(s, a);
      const e = add(sa, scale(q, b));
      plot.arrow(0, 0, sa[0], sa[1], 'accent', 'main').classList.add('ghost-arrow');
      plot.arrow(sa[0], sa[1], e[0], e[1], 'warm', 'main').classList.add('ghost-arrow');
      plot.arrow(0, 0, a[0], a[1], 'accent', 'main');
      plot.arrow(0, 0, b[0], b[1], 'warm', 'main');
      tipLabel(plot, a, dep ? [-a[1], a[0]] : b, 'a', 'accent');
      tipLabel(plot, b, dep ? [-b[1], b[0]] : a, 'b', 'warm');
      const gap = len(sub(v, e));
      const inView = Math.abs(e[0]) < plot.xd[1] && Math.abs(e[1]) < plot.yd[1];
      if (gap > EPS && inView) plot.dot(e[0], e[1], 'teal', 5, 'main');
      plot.text(v[0], v[1], 'v', 'lbl ink', { dx: v[0] > 4.4 ? -14 : 14, dy: v[1] < -2.4 ? -10 : 18, anchor: 'middle', layer: 'main' });
      hv.place();
      ro.set('r', pt(e), 'teal');
      ro.set('v', pt(v));
      ro.set('g', fmt(gap));
      ro.set('d', fmt(cross(a, b)));
      const reach = !dep || Math.abs(cross(a, v)) < EPS;
      if (!reach) setNote(fig, t.dep, 'warn');
      else if (gap < 1e-6) setNote(fig, dep ? t.hitDep : t.hit(fmt(s), fmt(q)), 'ok');
      else setNote(fig, t.go);
    }
    draw();
  });

  /* ==================== рисунок 4: прямая w·x + b = 0 ==================== */
  MC.widget('vec-line', (el) => {
    const t = T.l;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.86 : 0.66)), x: [-4, 8], y: [-2.6, 6.4], equal: true, label: t.aria, margin: M });
    plot.axes({ xLabel: 'x₁', yLabel: 'x₂' });
    let w = START.w.slice();
    let b = START.bias;
    let x = START.a.slice();
    const mk = (label, lim, st, value, set) => F.slider({ label, min: -lim, max: lim, step: st, value, oninput: (v) => {
      set(v);
      draw();
    } });
    fig.controls.append(
      mk(t.w1, 5, 0.5, w[0], (v) => (w = [v, w[1]])).el,
      mk(t.w2, 5, 0.5, w[1], (v) => (w = [w[0], v])).el,
      mk(t.b, 20, 0.5, b, (v) => (b = v)).el
    );
    const ro = F.readout(fig.readout, [
      { key: 'v', label: t.score }, { key: 'n', label: t.n }, { key: 'd', label: t.dist }, { key: 'f', label: t.foot },
    ]);
    const hx = grip(plot, T.point('x'), () => x, { x: [-3, 7], y: [-2, 6] }, (p) => {
      x = p;
      draw();
    }, 'ink');
    function draw() {
      plot.clear('main');
      const n = len(w);
      const hasLine = n > EPS;
      const g = hasLine ? lineInfo(w, b, x) : { score: b, dist: null };
      if (hasLine) {
        const P = halfPlane(w, b, plot.xd, plot.yd);
        if (P.length > 2) plot.polygon(P, 'poly').style.stroke = 'none';
        const u = [-w[1] / n, w[0] / n];
        plot.seg(g.base[0] - 40 * u[0], g.base[1] - 40 * u[1], g.base[0] + 40 * u[0], g.base[1] + 40 * u[1], 'curve accent', 'main');
        // w рисуем от прямой: из точки прямой, ближайшей к середине рисунка
        const mid = lineInfo(w, b, [1.2, 1.6]).foot;
        const tip = add(mid, w);
        plot.arrow(mid[0], mid[1], tip[0], tip[1], 'warm', 'main');
        const k = add(mid, scale(0.55, w));
        plot.text(k[0], k[1], 'w', 'lbl warm', { dx: -u[0] * -16, dy: -u[1] * 16 + 4, anchor: 'middle', layer: 'main' });
        if (Math.abs(g.dist) > 0.02) {
          plot.path([x, g.foot], 'curve teal');
          if (Math.abs(g.dist) > 0.6) rightAngle(plot, g.foot, sub(x, g.foot), u, 0.28);
          plot.dot(g.foot[0], g.foot[1], 'teal', 4, 'main');
        }
      }
      plot.text(x[0], x[1], 'x', 'lbl ink', { dx: 14, dy: x[1] > 5.4 ? 18 : -10, anchor: 'middle', layer: 'main' });
      hx.place();
      ro.set('v', fmt(g.score));
      ro.set('n', fmt(n), 'warm');
      ro.set('d', hasLine ? fmt(Math.abs(g.dist)) : '—', 'teal');
      ro.set('f', hasLine ? pt(g.foot) : '—', 'teal');
      if (!hasLine) setNote(fig, t.zero, 'warn');
      else if (Math.abs(g.score) < 1e-9) setNote(fig, t.on, 'ok');
      else setNote(fig, (g.score > 0 ? t.pos : t.neg)(fmt(Math.abs(g.dist))));
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
