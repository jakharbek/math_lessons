/* Урок 1.3 «Преобразования графиков»: конструктор y = A·f(k(x − a)) + c (construct), порядок внутренних
 * преобразований (order), отражения и модуль (mirror), нейрон σ(wx + b) (neuron).
 * MC.transformLesson проверяет tests/js/lessons_functions.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- вычисления ------------------------------------- */
  /** Исходные функции конструктора; probe — точка, образ которой отмечен на рисунке. */
  const BASE = {
    sq: { f: (x) => x * x, probe: 1 },
    root: { f: (x) => (x < 0 ? NaN : Math.sqrt(x)), probe: 4 },
    cub: { f: (x) => (x * x * x) / 8 - 1.5 * x, probe: -2 },
  };
  /** y = A·f(k(x − a)) + c. */
  const apply = (f, t) => (x) => t.A * f(t.k * (x - t.a)) + t.c;
  /** Куда переходит точка (x; y) графика f. */
  const image = (p, t) => [p[0] / t.k + t.a, t.A * p[1] + t.c];
  /** Ломаная второго рисунка: область [0; 4], вершины (0; 0), (1; 3), (4; 1). */
  const FLAG = [[0, 0], [1, 3], [4, 1]];
  function flag(x) {
    if (x < 0 || x > 4) return NaN;
    return x <= 1 ? 3 * x : 3 - ((x - 1) * 2) / 3;
  }
  /** Дороги второго рисунка: после каждого шага функция f(kx − m). */
  const ROUTES = {
    shift: [{ k: 1, m: 0 }, { k: 1, m: 6 }, { k: 2, m: 6 }],
    factor: [{ k: 1, m: 0 }, { k: 2, m: 0 }, { k: 2, m: 6 }],
    wrong: [{ k: 1, m: 0 }, { k: 2, m: 0 }, { k: 2, m: 12 }],
  };
  /** Вершины ломаной y = f(kx − m). */
  const flagAt = (s) => FLAG.map(([x, y]) => [(x + s.m) / s.k, y]);
  const base = (x) => x * x - 2 * x - 1;
  const MIRROR = {
    neg: (x) => -base(x),
    flip: (x) => base(-x),
    both: (x) => -base(-x),
    abs: (x) => Math.abs(base(x)),
    inabs: (x) => base(Math.abs(x)),
  };
  const sigma = (z) => 1 / (1 + Math.exp(-z));
  /** Середина и ширина перехода нейрона σ(wx + b): от 0,1 до 0,9. */
  const neuron = (w, b) => (w === 0 ? null : { mid: -b / w, width: (2 * Math.log(9)) / Math.abs(w) });
  MC.transformLesson = { BASE, apply, image, FLAG, flag, ROUTES, flagAt, base, MIRROR, sigma, neuron };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      t: {
        kicker: 'Рисунок 1', title: 'Конструктор: y = A·f(k(x − a)) + c', aria: 'Исходный график и преобразованный', fn: 'Функция $f$', a: 'Сдвиг $a$', c: 'Сдвиг $c$', k: 'Внутри: $k$', A: 'Снаружи: $A$', grip: 'Образ начала координат',
        from: 'точка $f$', to: 'её образ', form: 'формула', reset: 'Вернуть f(x)',
        same: 'Пока ничего не меняли: k = 1, A = 1, a = c = 0. Двигайте ползунки по одному.',
        zero: 'A = 0: все ответы стали равны c, от формы ничего не осталось. Поэтому A = 0 растяжением не считают.',
        inn: (k) => (Math.abs(k) > 1 ? 'сжали к вертикальной оси в ' + U.fmt(Math.abs(k)) + ' раза' : 'растянули от вертикальной оси в ' + U.fmt(1 / Math.abs(k)) + ' раза'),
        kneg: 'отразили слева направо',
        out: (A) => (Math.abs(A) > 1 ? 'растянули от горизонтальной оси в ' + U.fmt(Math.abs(A)) + ' раза' : 'сжали к горизонтальной оси в ' + U.fmt(1 / Math.abs(A)) + ' раза'),
        Aneg: 'отразили сверху вниз',
        right: (v) => 'сдвинули вправо на ' + v, left: (v) => 'сдвинули влево на ' + v, up: (v) => 'подняли на ' + v, down: (v) => 'опустили на ' + v, then: ', потом ', end: '.',
      },
      o: {
        kicker: 'Рисунок 2', title: 'Как получить f(2x − 6)', aria: 'Ломаная и её преобразования по шагам', route: 'Дорога', opt: { shift: 'сдвиг, сжатие', factor: 'сжатие, сдвиг на 3', wrong: 'сжатие, сдвиг на 6' }, step: 'Шаг', s: ['начало', 'шаг 1', 'шаг 2'],
        now: 'сейчас построено', seg: 'область', top: 'вершина', goal: 'цель', yes: 'достигнута', no: 'нет',
        start: 'График f с областью [0; 4]. Бирюзовый пунктир — цель, f(2x − 6). Нажмите «шаг 1».',
        say: {
          shift: ['Заменили x на x − 6: всё уехало вправо на 6.', 'Заменили x на 2x: каждая абсцисса поделилась на 2, вместе со сдвигом. Получилась цель.'],
          factor: ['Заменили x на 2x: абсциссы поделились на 2, область стала [0; 2].', 'Заменили x на x − 3: вышло f(2(x − 3)) = f(2x − 6), то есть цель.'],
          wrong: ['Заменили x на 2x: абсциссы поделились на 2, область стала [0; 2].', 'Заменили x на x − 6 и получили f(2(x − 6)) = f(2x − 12). Мимо цели: сдвиг после сжатия должен быть 3.'],
        },
      },
      m: {
        kicker: 'Рисунок 3', title: 'Отражения и модуль', aria: 'График f и график после отражения или взятия модуля', kind: 'Преобразование', probe: 'Точка $x$', orig: '$f(x)$', res: 'новое значение',
        say: {
          neg: 'Ответ сменил знак: всё, что было выше горизонтальной оси, стало ниже. Точки на оси остались на месте.',
          flip: 'Вход сменил знак: в точке x стоит прежний ответ для −x, график отражён слева направо.',
          both: 'Сменили знак и входа, и ответа — это поворот на 180° вокруг начала координат.',
          abs: 'Модуль снаружи: части под осью отражены вверх, остальное не тронуто. Ответов меньше нуля больше нет.',
          inabs: 'Модуль внутри: правая половина осталась, левая заменена её отражением. Старая левая половина ни на что не влияет.',
        },
      },
      n: {
        kicker: 'Рисунок 4', title: 'Нейрон: что делают вес и сдвиг', aria: 'График σ(wx + b) и зона перехода', w: 'Вес $w$', b: 'Сдвиг $b$', grip: 'Середина перехода',
        mid: 'середина $-b/w$', width: 'ширина перехода', at0: 'ответ при $x = 0$', band: 'от 0,1 до 0,9',
        flat: 'w = 0: вход ни на что не влияет, ответ всюду σ(b).',
        out: 'Середина перехода ушла за край рисунка: на этих x нейрон почти всегда отвечает одинаково.',
        up: (m, d) => 'Ответ растёт. Левее x = ' + m + ' он меньше 0,5, правее — больше; переход занимает ' + d + ' по оси x.',
        down: (m, d) => 'Вес отрицательный — график отражён: ответ убывает. Середина по-прежнему в x = ' + m + ', ширина ' + d + '.',
        sharp: 'Чем больше |w|, тем уже переход и тем ближе нейрон к ступеньке «да / нет».',
      },
    },
    en: {
      t: {
        kicker: 'Figure 1', title: 'Constructor: y = A·f(k(x − a)) + c', aria: 'The original graph and the transformed one', fn: 'Function $f$', a: 'Shift $a$', c: 'Shift $c$', k: 'Inside: $k$', A: 'Outside: $A$', grip: 'Image of the origin',
        from: 'point of $f$', to: 'its image', form: 'formula', reset: 'Back to f(x)',
        same: 'Nothing has changed yet: k = 1, A = 1, a = c = 0. Move the sliders one at a time.',
        zero: 'A = 0: all answers became equal to c, and nothing is left of the shape. That is why A = 0 is not counted as a stretch.',
        inn: (k) => (Math.abs(k) > 1 ? 'compressed toward the vertical axis by a factor of ' + U.fmt(Math.abs(k)) : 'stretched away from the vertical axis by a factor of ' + U.fmt(1 / Math.abs(k))),
        kneg: 'reflected left to right',
        out: (A) => (Math.abs(A) > 1 ? 'stretched away from the horizontal axis by a factor of ' + U.fmt(Math.abs(A)) : 'compressed toward the horizontal axis by a factor of ' + U.fmt(1 / Math.abs(A))),
        Aneg: 'reflected top to bottom',
        right: (v) => 'shifted right by ' + v, left: (v) => 'shifted left by ' + v, up: (v) => 'raised by ' + v, down: (v) => 'lowered by ' + v, then: ', then ', end: '.',
      },
      o: {
        kicker: 'Figure 2', title: 'How to get f(2x − 6)', aria: 'A polyline and its transformations step by step', route: 'Route', opt: { shift: 'shift, compress', factor: 'compress, shift by 3', wrong: 'compress, shift by 6' }, step: 'Step', s: ['start', 'step 1', 'step 2'],
        now: 'built so far', seg: 'domain', top: 'peak', goal: 'target', yes: 'reached', no: 'no',
        start: 'The graph of f with the domain [0, 4]. The teal dashed line is the target, f(2x − 6). Press “step 1”.',
        say: {
          shift: ['We replaced x with x − 6: everything moved right by 6.', 'We replaced x with 2x: every abscissa was halved, the shift included. This is the target.'],
          factor: ['We replaced x with 2x: the abscissas were halved, the domain became [0, 2].', 'We replaced x with x − 3 and got f(2(x − 3)) = f(2x − 6), the target.'],
          wrong: ['We replaced x with 2x: the abscissas were halved, the domain became [0, 2].', 'We replaced x with x − 6 and got f(2(x − 6)) = f(2x − 12). This misses the target: after the compression the shift must be 3.'],
        },
      },
      m: {
        kicker: 'Figure 3', title: 'Reflections and absolute value', aria: 'The graph of f and the graph after a reflection or an absolute value', kind: 'Transformation', probe: 'Point $x$', orig: '$f(x)$', res: 'new value',
        say: {
          neg: 'The answer changed its sign: everything that was above the horizontal axis is now below. Points on the axis stayed in place.',
          flip: 'The input changed its sign: at the point x stands the old answer for −x, so the graph is reflected left to right.',
          both: 'Both the input and the answer changed sign: this is a rotation by 180° about the origin.',
          abs: 'The absolute value is outside: the parts below the axis are reflected upwards, the rest is untouched. There are no answers below zero any more.',
          inabs: 'The absolute value is inside: the right half stayed, the left half was replaced by its reflection. The old left half affects nothing.',
        },
      },
      n: {
        kicker: 'Figure 4', title: 'A neuron: what the weight and the bias do', aria: 'The graph of σ(wx + b) and the transition zone', w: 'Weight $w$', b: 'Bias $b$', grip: 'Middle of the transition',
        mid: 'middle $-b/w$', width: 'transition width', at0: 'answer at $x = 0$', band: 'from 0.1 to 0.9',
        flat: 'w = 0: the input affects nothing, the answer is σ(b) everywhere.',
        out: 'The middle of the transition has left the picture: for these x the neuron gives almost the same answer.',
        up: (m, d) => 'The answer grows. To the left of x = ' + m + ' it is less than 0.5, to the right it is greater; the transition takes ' + d + ' along the x axis.',
        down: (m, d) => 'The weight is negative, so the graph is reflected: the answer decreases. The middle is still at x = ' + m + ', the width is ' + d + '.',
        sharp: 'The larger |w|, the narrower the transition and the closer the neuron is to a “yes / no” step.',
      },
    },
    uz: {
      t: {
        kicker: '1-rasm', title: 'Konstruktor: y = A·f(k(x − a)) + c', aria: 'Dastlabki va almashtirilgan grafik', fn: '$f$ funksiya', a: '$a$ siljish', c: '$c$ siljish', k: 'Ichkarida: $k$', A: 'Tashqarida: $A$', grip: 'Koordinatalar boshining obrazi',
        from: '$f$ nuqtasi', to: 'uning obrazi', form: 'formula', reset: 'f(x) ga qaytarish',
        same: 'Hozircha hech narsa o‘zgarmadi: k = 1, A = 1, a = c = 0. Slayderlarni bittadan suring.',
        zero: 'A = 0: barcha javoblar c ga teng bo‘ldi, shakldan hech narsa qolmadi. Shuning uchun A = 0 cho‘zish hisoblanmaydi.',
        inn: (k) => (Math.abs(k) > 1 ? 'vertikal o‘qqa ' + U.fmt(Math.abs(k)) + ' marta siqildi' : 'vertikal o‘qdan ' + U.fmt(1 / Math.abs(k)) + ' marta cho‘zildi'),
        kneg: 'chapdan o‘ngga aks ettirildi',
        out: (A) => (Math.abs(A) > 1 ? 'gorizontal o‘qdan ' + U.fmt(Math.abs(A)) + ' marta cho‘zildi' : 'gorizontal o‘qqa ' + U.fmt(1 / Math.abs(A)) + ' marta siqildi'),
        Aneg: 'yuqoridan pastga aks ettirildi',
        right: (v) => 'o‘ngga ' + v + ' ga siljitildi', left: (v) => 'chapga ' + v + ' ga siljitildi', up: (v) => v + ' ga ko‘tarildi', down: (v) => v + ' ga tushirildi', then: ', keyin ', end: '.',
      },
      o: {
        kicker: '2-rasm', title: 'f(2x − 6) ni qanday olish mumkin', aria: 'Siniq chiziq va uning qadam-baqadam almashtirishlari', route: 'Yo‘l', opt: { shift: 'siljitish, siqish', factor: 'siqish, 3 ga siljitish', wrong: 'siqish, 6 ga siljitish' }, step: 'Qadam', s: ['boshi', '1-qadam', '2-qadam'],
        now: 'hozir qurilgan', seg: 'soha', top: 'cho‘qqi', goal: 'maqsad', yes: 'erishildi', no: 'yo‘q',
        start: 'Sohasi [0; 4] bo‘lgan f grafigi. Firuza punktir — maqsad, f(2x − 6). «1-qadam»ni bosing.',
        say: {
          shift: ['x ni x − 6 ga almashtirdik: hammasi o‘ngga 6 ga surildi.', 'x ni 2x ga almashtirdik: har bir abssissa siljish bilan birga 2 ga bo‘lindi. Maqsad hosil bo‘ldi.'],
          factor: ['x ni 2x ga almashtirdik: abssissalar 2 ga bo‘lindi, soha [0; 2] bo‘ldi.', 'x ni x − 3 ga almashtirdik: f(2(x − 3)) = f(2x − 6), ya’ni maqsad chiqdi.'],
          wrong: ['x ni 2x ga almashtirdik: abssissalar 2 ga bo‘lindi, soha [0; 2] bo‘ldi.', 'x ni x − 6 ga almashtirib, f(2(x − 6)) = f(2x − 12) ni oldik. Maqsad emas: siqishdan keyingi siljish 3 bo‘lishi kerak.'],
        },
      },
      m: {
        kicker: '3-rasm', title: 'Aks ettirish va modul', aria: 'f grafigi va aks ettirish yoki modul olingandan keyingi grafik', kind: 'Almashtirish', probe: '$x$ nuqta', orig: '$f(x)$', res: 'yangi qiymat',
        say: {
          neg: 'Javob ishorasini o‘zgartirdi: gorizontal o‘qdan yuqoridagi hamma narsa pastga o‘tdi. O‘qdagi nuqtalar joyida qoldi.',
          flip: 'Kirish ishorasini o‘zgartirdi: x nuqtada −x uchun avvalgi javob turibdi, grafik chapdan o‘ngga aks etgan.',
          both: 'Kirish ham, javob ham ishorasini o‘zgartirdi — bu koordinatalar boshi atrofida 180° ga burish.',
          abs: 'Modul tashqarida: o‘q ostidagi qismlar yuqoriga aks ettirilgan, qolgani o‘zgarmagan. Noldan kichik javoblar endi yo‘q.',
          inabs: 'Modul ichkarida: o‘ng yarmi qoldi, chap yarmi uning aksi bilan almashtirildi. Eski chap yarmi hech narsaga ta’sir qilmaydi.',
        },
      },
      n: {
        kicker: '4-rasm', title: 'Neyron: vazn va siljish nima qiladi', aria: 'σ(wx + b) grafigi va o‘tish zonasi', w: '$w$ vazn', b: '$b$ siljish', grip: 'O‘tish o‘rtasi',
        mid: 'o‘rtasi $-b/w$', width: 'o‘tish kengligi', at0: '$x = 0$ dagi javob', band: '0,1 dan 0,9 gacha',
        flat: 'w = 0: kirish hech narsaga ta’sir qilmaydi, javob hamma joyda σ(b).',
        out: 'O‘tish o‘rtasi rasm chetidan chiqib ketdi: bu x larda neyron deyarli bir xil javob beradi.',
        up: (m, d) => 'Javob o‘sadi. x = ' + m + ' dan chapda u 0,5 dan kichik, o‘ngda — katta; o‘tish x o‘qi bo‘yicha ' + d + ' ni egallaydi.',
        down: (m, d) => 'Vazn manfiy — grafik aks etgan: javob kamayadi. O‘rtasi avvalgidek x = ' + m + ' da, kengligi ' + d + '.',
        sharp: '|w| qancha katta bo‘lsa, o‘tish shuncha tor va neyron «ha / yo‘q» zinasiga shuncha yaqin.',
      },
    },
  });

  const F = MC.fig;
  const K = MC.lineKit;
  const fmt = (v, d = 2) => U.fmt(v, d);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Отрезок на языке страницы: [3; 5] / [3, 5]. */
  const segm = (a, b) => '[' + U.pt(a, b, 2).slice(1, -1) + ']';

  /* ==================== рисунок 1: конструктор ==================== */
  const KS = [-3, -2, -1, -0.5, 0.5, 1, 2, 3];
  MC.widget('construct', (el) => {
    const fig = F.shell(el, { kicker: T.t.kicker, title: T.t.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.max(300, W * 0.58)), x: W < 480 ? [-5, 5] : [-7, 7], y: W < 480 ? [-5, 5] : [-5, 6], equal: true, label: T.t.aria });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { key: 'root', a: 0, c: 0, k: 1, A: 1 };
    const seg = F.seg([{ value: 'root', label: '$\\sqrt{x}$' }, { value: 'sq', label: '$x^2$' }, { value: 'cub', label: '$\\frac{x^3}{8} - \\frac{3x}{2}$' }], st.key, (k) => { st.key = k; draw(); }, T.t.fn);
    const sl = (label, key, min, max, step) => F.slider({ label, min, max, step, value: st[key], oninput: (v) => { st[key] = v; draw(); } });
    const s = {
      k: F.slider({ label: T.t.k, min: 0, max: KS.length - 1, step: 1, value: KS.indexOf(1), map: (i) => KS[i], oninput: (v) => { st.k = v; draw(); } }),
      a: sl(T.t.a, 'a', -4, 4, 0.5),
      A: sl(T.t.A, 'A', -3, 3, 0.5),
      c: sl(T.t.c, 'c', -4, 4, 0.5),
    };
    const back = F.button(null, T.t.reset, () => {
      Object.assign(st, { a: 0, c: 0, k: 1, A: 1 });
      s.k.set(KS.indexOf(1));
      s.a.set(0);
      s.A.set(1);
      s.c.set(0);
      draw();
    });
    fig.controls.append(seg.el, s.k.el, s.a.el, s.A.el, s.c.el, back);
    const ro = F.readout(fig.readout, [...(W < 480 ? [] : [{ key: 'f', label: T.t.form }]), { key: 'p', label: T.t.from }, { key: 'q', label: T.t.to }]);
    const g = K.grip(p, { x: 0, y: 0, step: 0.5, label: T.t.grip, text: () => U.pt(st.a, st.c, 1), onmove(pt) {
      st.a = Math.round(U.clamp(pt.x, -4, 4) * 2) / 2;
      st.c = Math.round(U.clamp(pt.y, -4, 4) * 2) / 2;
      s.a.set(st.a);
      s.c.set(st.c);
      draw();
    } });
    const signed = (v) => (v > 0 ? ' + ' : ' − ') + fmt(Math.abs(v));
    function formula() {
      let inner = st.a === 0 ? 'x' : 'x' + signed(-st.a);
      if (st.k !== 1) inner = (st.k === -1 ? '−' : fmt(st.k)) + (st.a === 0 ? 'x' : '(' + inner + ')');
      return (st.A === 1 ? '' : st.A === -1 ? '−' : fmt(st.A) + '·') + 'f(' + inner + ')' + (st.c === 0 ? '' : signed(st.c));
    }
    function words() {
      if (st.A === 0) return T.t.zero;
      const w = [];
      if (Math.abs(st.k) !== 1) w.push(T.t.inn(st.k));
      if (st.k < 0) w.push(T.t.kneg);
      if (st.a) w.push(T.t[st.a > 0 ? 'right' : 'left'](fmt(Math.abs(st.a))));
      if (Math.abs(st.A) !== 1) w.push(T.t.out(st.A));
      if (st.A < 0) w.push(T.t.Aneg);
      if (st.c) w.push(T.t[st.c > 0 ? 'up' : 'down'](fmt(Math.abs(st.c))));
      return w.length ? cap(w.join(T.t.then)) + T.t.end : T.t.same;
    }
    function draw() {
      const b = BASE[st.key];
      p.clear();
      p.fn(b.f, 'curve faint', { n: 700 });
      const P = [b.probe, b.f(b.probe)];
      const Q = image(P, st);
      const inside = (z) => z[0] >= p.xd[0] && z[0] <= p.xd[1] && z[1] >= p.yd[0] && z[1] <= p.yd[1];
      p.fn(apply(b.f, st), 'curve accent', { n: 1400 });
      if (Math.hypot(Q[0] - P[0], Q[1] - P[1]) > 0.3) p.arrow(P[0], P[1], Q[0], Q[1], 'warm');
      p.dot(P[0], P[1], 'hollow');
      if (inside(Q)) p.dot(Q[0], Q[1], 'warm');
      g.place(st.a, st.c);
      if (W >= 480) ro.set('f', formula(), 'accent');
      ro.set('p', U.pt(P[0], P[1], 2));
      ro.set('q', U.pt(Q[0], Q[1], 2), 'warm');
      K.note(fig, (W < 480 ? 'y = ' + formula() + '. ' : '') + words(), st.A === 0 ? 'warn' : '');
    }
    draw();
  });

  /* ==================== рисунок 2: порядок ==================== */
  MC.widget('order', (el) => {
    const fig = F.shell(el, { kicker: T.o.kicker, title: T.o.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: W < 480 ? 210 : 260, x: [-0.7, 10.7], y: [0, 4], label: T.o.aria, margin: { l: 14, r: 14 } });
    p.axes({ xLabel: 'x', yTicks: [] });
    const st = { route: 'shift', step: 0 };
    const goal = flagAt({ k: 2, m: 6 });
    const r = F.seg(['shift', 'factor', 'wrong'].map((k) => ({ value: k, label: T.o.opt[k] })), st.route, (k) => { st.route = k; draw(); }, T.o.route);
    const s = F.seg([0, 1, 2].map((k) => ({ value: k, label: T.o.s[k] })), st.step, (k) => { st.step = k; draw(); }, T.o.step);
    fig.controls.append(r.el, s.el);
    const ro = F.readout(fig.readout, [{ key: 'f', label: T.o.now }, { key: 's', label: T.o.seg }, { key: 't', label: T.o.top }, { key: 'g', label: T.o.goal }]);
    const name = (q) => 'f(' + (q.k === 1 ? '' : q.k) + 'x' + (q.m ? ' − ' + q.m : '') + ')';
    function draw() {
      const way = ROUTES[st.route];
      const cur = way[st.step];
      p.clear();
      const pts = flagAt(cur);
      const hit = cur.k === 2 && cur.m === 6;
      for (let i = 0; i < st.step; i++) p.path(flagAt(way[i]), 'curve faint');
      p.path(pts, 'curve thick accent');
      p.path(goal, 'curve dash teal');
      p.text(goal[1][0], goal[1][1], 'f(2x − 6)', 'lbl teal', { anchor: 'middle', dy: -26 });
      if (st.step) {
        const prev = flagAt(way[st.step - 1])[1];
        p.arrow(prev[0], 3, pts[1][0] + (prev[0] < pts[1][0] ? -0.12 : 0.12), 3, 'warm');
        p.dot(prev[0], prev[1], 'hollow');
      }
      p.dot(pts[0][0], pts[0][1], 'accent', 4);
      p.dot(pts[2][0], pts[2][1], 'accent', 4);
      p.dot(pts[1][0], pts[1][1], 'warm');
      ro.set('f', name(cur), 'accent');
      ro.set('s', segm(pts[0][0], pts[2][0]));
      ro.set('t', U.pt(pts[1][0], pts[1][1], 2), 'warm');
      ro.set('g', hit ? T.o.yes : T.o.no);
      K.note(fig, st.step ? T.o.say[st.route][st.step - 1] : T.o.start, hit ? 'ok' : st.step === 2 ? 'warn' : '');
    }
    draw();
  });

  /* ==================== рисунок 3: отражения и модуль ==================== */
  MC.widget('mirror', (el) => {
    const fig = F.shell(el, { kicker: T.m.kicker, title: T.m.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.max(300, W * 0.55)), x: [-4, 4], y: [-4, 4], equal: true, label: T.m.aria });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { key: 'abs', x: 0.5 };
    const seg = F.seg([['neg', '$-f(x)$'], ['flip', '$f(-x)$'], ['both', '$-f(-x)$'], ['abs', '$|f(x)|$'], ['inabs', '$f(|x|)$']].map(([value, label]) => ({ value, label })), st.key, (k) => { st.key = k; draw(); }, T.m.kind);
    const s = F.slider({ label: T.m.probe, min: -3, max: 3, step: 0.25, value: st.x, oninput: (v) => { st.x = v; draw(); } });
    fig.controls.append(seg.el, s.el);
    const ro = F.readout(fig.readout, [{ key: 'x', label: '$x$' }, { key: 'f', label: T.m.orig }, { key: 'h', label: '$f(-x)$' }, { key: 'g', label: T.m.res }]);
    function draw() {
      const g = MIRROR[st.key];
      p.clear();
      p.fn(base, 'curve faint', { n: 700 });
      p.fn(g, 'curve accent', { n: 900 });
      const a = base(st.x);
      const b = g(st.x);
      const ok = (y) => y >= p.yd[0] && y <= p.yd[1];
      if (ok(a) && ok(b) && Math.abs(a - b) > 0.35) p.arrow(st.x, a, st.x, b, 'warm');
      if (ok(a)) p.dot(st.x, a, 'hollow');
      if (ok(b)) p.dot(st.x, b, 'warm');
      ro.set('x', fmt(st.x));
      ro.set('f', fmt(a));
      ro.set('g', fmt(b), 'warm');
      ro.set('h', fmt(base(-st.x)));
      K.note(fig, T.m.say[st.key]);
    }
    draw();
  });

  /* ==================== рисунок 4: нейрон ==================== */
  MC.widget('neuron', (el) => {
    const fig = F.shell(el, { kicker: T.n.kicker, title: T.n.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.max(260, W * 0.42)), x: [-6, 6], y: [-0.12, 1.12], label: T.n.aria });
    p.axes({ xLabel: 'x', yTicks: [0, 0.5, 1] });
    const st = { w: 2, b: -4 };
    const sw = F.slider({ label: T.n.w, min: -5, max: 5, step: 0.25, value: st.w, oninput: (v) => { st.w = v; draw(); } });
    const sb = F.slider({ label: T.n.b, min: -10, max: 10, step: 0.5, value: st.b, oninput: (v) => { st.b = v; draw(); } });
    fig.controls.append(sw.el, sb.el);
    const ro = F.readout(fig.readout, [{ key: 'm', label: T.n.mid }, { key: 'd', label: T.n.width }, { key: 'z', label: T.n.at0 }]);
    const g = K.grip(p, { x: 2, y: 0.5, line: true, cls: 'warm', step: 0.25, label: T.n.grip, text: () => (st.w ? fmt(-st.b / st.w) : '—'), onmove(pt) {
      if (!st.w) return;
      st.b = U.clamp(Math.round(-st.w * pt.x * 2) / 2, -10, 10);
      sb.set(st.b);
      draw();
    } });
    function draw() {
      const N = neuron(st.w, st.b);
      p.clear();
      p.seg(-6, 0, 6, 0, 'guide');
      p.seg(-6, 1, 6, 1, 'guide');
      if (N) {
        const l = Math.max(-6, N.mid - N.width / 2);
        const r = Math.min(6, N.mid + N.width / 2);
        if (r > l) p.polygon([[l, 0], [r, 0], [r, 1], [l, 1]], 'area warm', 'main');
      }
      p.fn(sigma, 'curve faint', { n: 400 });
      p.fn((x) => sigma(st.w * x + st.b), 'curve accent', { n: 900 });
      const seen = N && Math.abs(N.mid) <= 6;
      g.el.style.display = seen ? '' : 'none';
      if (seen) {
        p.seg(N.mid, 0, N.mid, 0.5, 'guide');
        g.place(N.mid, 0.5);
      }
      ro.set('m', N ? fmt(N.mid) : '—', 'warm');
      ro.set('d', N ? fmt(N.width) : '—');
      ro.set('z', fmt(sigma(st.b), 3), 'accent');
      if (!N) K.note(fig, T.n.flat, 'warn');
      else if (!seen) K.note(fig, T.n.out, 'warn');
      else if (Math.abs(st.w) >= 4) K.note(fig, T.n.sharp, 'ok');
      else K.note(fig, (st.w > 0 ? T.n.up : T.n.down)(fmt(N.mid), fmt(N.width)));
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
