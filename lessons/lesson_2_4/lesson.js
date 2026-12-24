/* =====================================================================================
 * Урок 2.4 «Цепное правило» — рисунки.
 *   relay    — шаг h проходит сквозь звенья x → u = g(x) → y = f(u): растяжения перемножаются
 *   paths    — потери вдоль пути (w(t); b(t)): два вклада полной производной
 *   backward — обратный проход на графе: потери со штрафом (развилка у w) и сигмоидный нейрон
 * Чистая часть — MC.chainLesson (работает в Node). Граф вычислений и его рисунок — MC.backprop и MC.bpui
 * из lessons/lesson_8_1/backprop.js: страница подключает его перед этим файлом.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------- чистая часть ------------------------------- */
  /** Цепочки рисунка 1: x — отрезок оси, шаг h ≤ 0,5 помещается справа от точки. */
  const LINKS = {
    sq: { label: '$(3x - 1)^2$', un: 'u = 3x − 1', yn: 'y = u²', x: [-1, 2], x0: 1, g: (x) => 3 * x - 1, dg: () => 3, f: (u) => u * u, df: (u) => 2 * u },
    bell: { label: '$e^{-x^2/2}$', un: 'u = −x²/2', yn: 'y = eᵘ', x: [-2.5, 3], x0: 1, g: (x) => (-x * x) / 2, dg: (x) => -x, f: Math.exp, df: Math.exp },
    sin: { label: '$\\sin(x^2)$', un: 'u = x²', yn: 'y = sin u', x: [-1.5, 2], x0: 1.5, g: (x) => x * x, dg: (x) => 2 * x, f: Math.sin, df: Math.cos },
    soft: { label: '$\\ln(1 + e^x)$', un: 'u = 1 + eˣ', yn: 'y = ln u', x: [-3, 2], x0: 0, g: (x) => 1 + Math.exp(x), dg: Math.exp, f: Math.log, df: (u) => 1 / u },
  };
  /** Шаг h сквозь два звена. */
  function relay(P, x, h) {
    const u = P.g(x);
    const du = P.g(x + h) - u;
    const y = P.f(u);
    const dy = P.f(u + du) - y;
    return { x, u, y, du, dy, ru: du / h, ry: Math.abs(du) > 1e-12 ? dy / du : null, r: dy / h, gp: P.dg(x), fp: P.df(u), lim: P.df(u) * P.dg(x) };
  }
  /** Потери F = (3w + b − 2)² вдоль пути w = t², b = 1 − t. */
  const PATH = { t: [-0.9, 1.25], w: (t) => t * t, b: (t) => 1 - t, dw: (t) => 2 * t, db: () => -1, F: (w, b) => (3 * w + b - 2) ** 2, Fw: (w, b) => 6 * (3 * w + b - 2), Fb: (w, b) => 2 * (3 * w + b - 2) };
  function along(t) {
    const w = PATH.w(t);
    const b = PATH.b(t);
    const cw = PATH.Fw(w, b) * PATH.dw(t);
    const cb = PATH.Fb(w, b) * PATH.db(t);
    return { w, b, F: PATH.F(w, b), cw, cb, d: cw + cb };
  }
  /** Графы рисунка 3 в записи MC.backprop.run; data — входы-данные, производные по ним не показываем. */
  const NETS = {
    pen: {
      inputs: [['w', 1], ['x', 2], ['y', 3], ['λ', 0.5]],
      nodes: [['p', 'mul', ['w', 'x']], ['A', 'hsd', ['p', 'y']], ['s', 'sq', ['w']], ['R', 'mul', ['λ', 's']], ['L', 'add', ['A', 'R']]],
      data: ['x', 'y', 'λ'], order: ['x', 'w', 'y', 'p', 'λ', 's', 'A', 'R', 'L'], sliders: [['w', -1, 3, 0.1], ['λ', 0, 2, 0.1]],
    },
    neuron: {
      inputs: [['w', 0.6], ['x', 2], ['b', -0.2], ['y', 1]],
      nodes: [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']], ['a', 'sig', ['z']], ['L', 'hsd', ['a', 'y']]],
      data: ['x', 'y'], order: ['w', 'x', 'm', 'b', 'z', 'a', 'y', 'L'], sliders: [['w', -3, 3, 0.1], ['b', -3, 3, 0.1]],
    },
  };
  MC.chainLesson = { LINKS, relay, PATH, along, NETS };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      func: 'Функция', step: 'шаг $h$',
      r: {
        kicker: 'Рисунок 1', title: 'Шаг проходит сквозь два звена', aria: 'Три числовые прямые: x, u и y; шаг растягивается каждым звеном', xn: 'x',
        s1: "$\\Delta u/h \\to g'(x)$", s2: "$\\Delta y/\\Delta u \\to f'(u)$", s3: "$\\Delta y/h \\to f'\\!\\cdot g'$",
        note: (a, b, c, l) => 'Первое звено умножило шаг на ' + a + ', второе — на ' + b + '. Произведение ' + c + ', предел ' + l + '.',
        flat: (l) => 'Первое звено почти погасило шаг: g′ близка к нулю, и второму звену нечего растягивать. Предел произведения ' + l + '.',
        zero: 'Δu = 0: дробь Δy/Δu не существует, хотя Δy/h = 0 посчитать можно. Именно поэтому доказательство не делит на Δu.',
      },
      p: {
        kicker: 'Рисунок 2', title: 'Потери вдоль пути: два вклада', aria: 'Плоскость весов, линии равных потерь и путь', ariaF: 'Потери вдоль пути и касательная', t: 'время $t$',
        s1: "$F_w \\cdot w'$", s2: "$F_b \\cdot b'$", s3: '$dF/dt$', s4: '$F$',
        down: (a, b, d) => 'Вклады ' + a + ' и ' + b + ' в сумме дают ' + d + ': потери падают.',
        up: (a, b, d) => 'Вклады ' + a + ' и ' + b + ' в сумме дают ' + d + ': потери растут.',
        cancel: (a, b) => 'Вклады ' + a + ' и ' + b + ' уничтожились: путь касается линии равных потерь, dF/dt = 0, хотя обе частные производные не нулевые.',
        bottom: 'Путь пересекает дно: F = 0, обе частные производные нулевые, и dF/dt = 0 при любой скорости.',
      },
      b: {
        kicker: 'Рисунок 3', title: 'Обратный проход: от $L$ к весу', aria: 'Граф вычисления потерь: значения и производные', ex: 'Пример', pen: 'со штрафом', neuron: 'нейрон',
        fw: 'Прямой проход', fwd: 'Значения считаются от входов к $L$. Производных ещё нет.', st: (n) => 'Через ' + n,
        det: (s) => 'Производная по выходу умножается на местную: ' + s, add: 'Второй вклад прибавляется к первому: ',
        s1: '$L$', s2: '$\\partial L/\\partial w$', s3: 'разностью', s4: '$\\partial L/\\partial b$',
        pn: (a, b, s) => 'К весу пришли два вклада: ' + a + ' через ошибку и ' + b + ' через штраф. Сумма ' + s + '.',
        nn: (s) => 'Один путь: ∂L/∂w = ' + s + '.',
        run: 'Проход ещё не окончен: производная по w неизвестна.',
      },
    },
    en: {
      func: 'Function', step: 'step $h$',
      r: {
        kicker: 'Figure 1', title: 'A step passes through two links', aria: 'Three number lines: x, u and y; each link stretches the step', xn: 'x',
        s1: "$\\Delta u/h \\to g'(x)$", s2: "$\\Delta y/\\Delta u \\to f'(u)$", s3: "$\\Delta y/h \\to f'\\!\\cdot g'$",
        note: (a, b, c, l) => 'The first link multiplied the step by ' + a + ', the second by ' + b + '. The product is ' + c + ', the limit is ' + l + '.',
        flat: (l) => 'The first link has almost extinguished the step: g′ is close to zero, and the second link has nothing to stretch. The limit of the product is ' + l + '.',
        zero: 'Δu = 0: the fraction Δy/Δu does not exist, although Δy/h = 0 can be computed. This is why the proof never divides by Δu.',
      },
      p: {
        kicker: 'Figure 2', title: 'The loss along a path: two contributions', aria: 'The plane of weights, lines of equal loss and the path', ariaF: 'The loss along the path and its tangent', t: 'time $t$',
        s1: "$F_w \\cdot w'$", s2: "$F_b \\cdot b'$", s3: '$dF/dt$', s4: '$F$',
        down: (a, b, d) => 'The contributions ' + a + ' and ' + b + ' add up to ' + d + ': the loss is falling.',
        up: (a, b, d) => 'The contributions ' + a + ' and ' + b + ' add up to ' + d + ': the loss is growing.',
        cancel: (a, b) => 'The contributions ' + a + ' and ' + b + ' cancel: the path touches a line of equal loss, dF/dt = 0, although neither partial derivative is zero.',
        bottom: 'The path crosses the bottom: F = 0, both partial derivatives are zero, and dF/dt = 0 at any speed.',
      },
      b: {
        kicker: 'Figure 3', title: 'The backward pass: from $L$ to the weight', aria: 'The graph of the loss computation: values and derivatives', ex: 'Example', pen: 'with a penalty', neuron: 'neuron',
        fw: 'Forward pass', fwd: 'Values are computed from the inputs to $L$. There are no derivatives yet.', st: (n) => 'Through ' + n,
        det: (s) => 'The derivative with respect to the output is multiplied by the local one: ' + s, add: 'The second contribution is added to the first: ',
        s1: '$L$', s2: '$\\partial L/\\partial w$', s3: 'by difference', s4: '$\\partial L/\\partial b$',
        pn: (a, b, s) => 'Two contributions reached the weight: ' + a + ' through the error and ' + b + ' through the penalty. The sum is ' + s + '.',
        nn: (s) => 'A single path: ∂L/∂w = ' + s + '.',
        run: 'The pass is not finished: the derivative with respect to w is unknown.',
      },
    },
    uz: {
      func: 'Funksiya', step: '$h$ qadam',
      r: {
        kicker: '1-rasm', title: 'Qadam ikki bo‘g‘indan o‘tadi', aria: 'Uchta sonlar o‘qi: x, u va y; har bir bo‘g‘in qadamni cho‘zadi', xn: 'x',
        s1: "$\\Delta u/h \\to g'(x)$", s2: "$\\Delta y/\\Delta u \\to f'(u)$", s3: "$\\Delta y/h \\to f'\\!\\cdot g'$",
        note: (a, b, c, l) => 'Birinchi bo‘g‘in qadamni ' + a + ' ga, ikkinchisi ' + b + ' ga ko‘paytirdi. Ko‘paytma ' + c + ', limit ' + l + '.',
        flat: (l) => 'Birinchi bo‘g‘in qadamni deyarli so‘ndirdi: g′ nolga yaqin, ikkinchi bo‘g‘inga cho‘zadigan narsa qolmadi. Ko‘paytma limiti ' + l + '.',
        zero: 'Δu = 0: Δy/Δu kasr mavjud emas, garchi Δy/h = 0 ni hisoblash mumkin bo‘lsa ham. Isbot aynan shuning uchun Δu ga bo‘lmaydi.',
      },
      p: {
        kicker: '2-rasm', title: 'Yo‘l bo‘ylab yo‘qotish: ikki hissa', aria: 'Vaznlar tekisligi, teng yo‘qotish chiziqlari va yo‘l', ariaF: 'Yo‘l bo‘ylab yo‘qotish va urinma', t: '$t$ vaqt',
        s1: "$F_w \\cdot w'$", s2: "$F_b \\cdot b'$", s3: '$dF/dt$', s4: '$F$',
        down: (a, b, d) => a + ' va ' + b + ' hissalar yig‘indisi ' + d + ': yo‘qotish kamayadi.',
        up: (a, b, d) => a + ' va ' + b + ' hissalar yig‘indisi ' + d + ': yo‘qotish o‘sadi.',
        cancel: (a, b) => a + ' va ' + b + ' hissalar bir-birini yo‘q qildi: yo‘l teng yo‘qotish chizig‘iga urinadi, dF/dt = 0, garchi ikkala xususiy hosila ham nol bo‘lmasa-da.',
        bottom: 'Yo‘l tubni kesib o‘tadi: F = 0, ikkala xususiy hosila nol va istalgan tezlikda dF/dt = 0.',
      },
      b: {
        kicker: '3-rasm', title: 'Teskari o‘tish: $L$ dan vaznga', aria: 'Yo‘qotishni hisoblash grafi: qiymatlar va hosilalar', ex: 'Misol', pen: 'jarimali', neuron: 'neyron',
        fw: 'To‘g‘ri o‘tish', fwd: 'Qiymatlar kirishlardan $L$ ga qarab hisoblanadi. Hosilalar hali yo‘q.', st: (n) => n + ' orqali',
        det: (s) => 'Chiqish bo‘yicha hosila mahalliy hosilaga ko‘paytiriladi: ' + s, add: 'Ikkinchi hissa birinchisiga qo‘shiladi: ',
        s1: '$L$', s2: '$\\partial L/\\partial w$', s3: 'ayirma bilan', s4: '$\\partial L/\\partial b$',
        pn: (a, b, s) => 'Vaznga ikki hissa keldi: xato orqali ' + a + ' va jarima orqali ' + b + '. Yig‘indi ' + s + '.',
        nn: (s) => 'Bitta yo‘l: ∂L/∂w = ' + s + '.',
        run: 'O‘tish hali tugamadi: w bo‘yicha hosila noma’lum.',
      },
    },
  });

  const F = MC.fig;
  const fmt = (v, d = 3) => U.fmt(Math.abs(v) < 5e-10 ? 0 : v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Клавиши ← → ↑ ↓ на перетаскиваемой точке. */
  function keys(h, move) {
    h.el.addEventListener('keydown', (e) => {
      const s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (!s) return;
      e.preventDefault();
      move(s * (e.shiftKey ? 5 : 1));
    });
  }
  /** Круглые деления отрезка [a; b]: не больше n промежутков. */
  function nice(a, b, n) {
    const raw = (b - a) / n;
    const p = 10 ** Math.floor(Math.log10(raw));
    const st = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw * 0.999);
    const out = [];
    for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9 * st; v += st) out.push(Math.abs(v) < st / 1e6 ? 0 : v);
    return out;
  }

  /* ==================== рисунок 1: шаг сквозь звенья ==================== */
  MC.widget('relay', (el) => {
    const fig = F.shell(el, { kicker: T.r.kicker, title: T.r.title });
    const W = widthOf(fig.plot);
    const narrow = W < 520;
    let key = 'sq';
    let P = LINKS[key];
    let x = P.x0;
    let h = 0.3;
    const p = new MC.Plot(fig.plot, { width: W, height: narrow ? 330 : 340, x: [0, 1], y: [0, 3], label: T.r.aria, margin: { l: 14, r: 14, t: 26, b: 26 } });
    const Y = [2.86, 1.5, 0.14];
    const seg = F.seg(Object.keys(LINKS).map((k) => ({ value: k, label: LINKS[k].label })), key, (k) => { key = k; P = LINKS[k]; x = P.x0; setup(); }, T.func);
    const hs = F.slider({ label: T.step, min: -3, max: -0.301, step: 0.001, value: Math.log10(h), map: (v) => 10 ** v, fmt: (v) => fmt(v, v < 0.0995 ? 4 : 3), oninput: (v) => { h = v; draw(); } });
    fig.controls.append(seg.el, hs.el);
    const ro = F.readout(fig.readout, ['s1', 's2', 's3'].map((k) => ({ key: k, label: T.r[k] })));
    let R;
    let hd;
    const setX = (v) => { x = U.clamp(v, P.x[0], P.x[1] - 0.5); if (Math.abs(x) < 0.012) x = 0; draw(); };
    const at = (i, v) => (v - R[i][0]) / (R[i][1] - R[i][0]);
    function setup() {
      // пределы осей u и y — по значениям на всём отрезке x
      const us = [];
      for (let i = 0; i <= 200; i++) us.push(P.g(P.x[0] + ((P.x[1] - P.x[0]) * i) / 200));
      const ys = us.map(P.f);
      const pad = (a) => { const lo = Math.min(...a); const hi = Math.max(...a); const m = (hi - lo) * 0.04; return [lo - m, hi + m]; };
      R = [P.x, pad(us), pad(ys)];
      p.clear();
      p.clear('back');
      [T.r.xn, P.un, P.yn].forEach((name, i) => {
        p.seg(0, Y[i], 1, Y[i], 'axis', 'back');
        for (const v of nice(R[i][0], R[i][1], narrow ? 6 : 10)) {
          const X = p.sx(at(i, v));
          const L = p.sy(Y[i]);
          p.back.appendChild(MC.svg('line', { class: 'axis', x1: X, x2: X, y1: L - 3, y2: L + 3 }));
          p.text(at(i, v), Y[i], fmt(v, 2), 'tick', { anchor: 'middle', dy: 17, layer: 'back' });
        }
        p.text(0, Y[i], name, 'lbl ink', { dy: -10, layer: 'back' });
      });
      hd = p.handle(at(0, x), Y[0], (q) => setX(R[0][0] + q.x * (R[0][1] - R[0][0])), 'accent');
      keys(hd, (s) => setX(x + s * 0.02));
      draw();
    }
    let marks = [];
    function draw() {
      p.clear('main');
      marks.forEach((m) => m.remove());
      const q = relay(P, x, h);
      const v = [[x, x + h], [q.u, q.u + q.du], [q.y, q.y + q.dy]];
      const col = ['accent', 'warm', 'teal'];
      for (let i = 0; i < 2; i++) {
        p.polygon([[at(i, v[i][0]), Y[i]], [at(i, v[i][1]), Y[i]], [at(i + 1, v[i + 1][1]), Y[i + 1]], [at(i + 1, v[i + 1][0]), Y[i + 1]]], 'area' + (i ? ' warm' : ''), 'main');
        p.seg(at(i, v[i][0]), Y[i], at(i + 1, v[i + 1][0]), Y[i + 1], 'guide', 'main');
        p.seg(at(i, v[i][1]), Y[i], at(i + 1, v[i + 1][1]), Y[i + 1], 'guide', 'main');
      }
      marks = [];
      ['h', 'Δu', 'Δy'].forEach((name, i) => {
        marks.push(p.seg(at(i, v[i][0]), Y[i], at(i, v[i][1]), Y[i], 'curve thick ' + col[i], 'main'));
        if (i) marks.push(p.dot(at(i, v[i][0]), Y[i], col[i], 4.5));
        const c = (at(i, v[i][0]) + at(i, v[i][1])) / 2;
        const free = i && p.sx(c) < p.px[0] + 110; // не ложиться на имя оси
        marks.push(p.text(free ? Math.max(c, 0) : c, Y[i], name, 'lbl ' + col[i], { anchor: 'middle', dy: free ? -26 : -10 }));
      });
      hd.place(at(0, x), Y[0]);
      const two = (a, b) => (a === null ? '—' : U.fixed(a, 2)) + ' → ' + U.fixed(b, 2);
      ro.set('s1', two(q.ru, q.gp), 'warm');
      ro.set('s2', two(q.ry, q.fp), 'teal');
      ro.set('s3', two(q.r, q.lim));
      if (q.ry === null) setNote(fig, T.r.zero, 'warn');
      else if (Math.abs(q.gp) < 0.15) setNote(fig, T.r.flat(U.fixed(q.lim, 3)), 'warn');
      else setNote(fig, T.r.note(U.fixed(q.ru, 3), U.fixed(q.ry, 3), U.fixed(q.r, 3), U.fixed(q.lim, 3)), Math.abs(q.r - q.lim) < 0.02 ? 'ok' : '');
    }
    setup();
  });

  /* ==================== рисунок 2: два вклада вдоль пути ==================== */
  MC.widget('paths', (el) => {
    const fig = F.shell(el, { kicker: T.p.kicker, title: T.p.title });
    const W = widthOf(fig.plot);
    const narrow = W < 520;
    let t = 1;
    const m = { l: 40, r: 16, t: 24, b: 28 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (narrow ? 0.86 : 0.52)), x: [-0.35, 2.35], y: [-0.75, 2.35], label: T.p.aria, margin: m });
    const p2 = new MC.Plot(fig.plot, { width: W, height: narrow ? 180 : 200, x: PATH.t, y: [0, 6.5], label: T.p.ariaF, margin: m });
    const SNAP = [1 / 6, (1 - Math.sqrt(13)) / 6, (1 + Math.sqrt(13)) / 6];
    const setT = (v) => { t = U.clamp(v, ...PATH.t); for (const s of SNAP) if (Math.abs(t - s) < 0.006) t = s; draw(); };
    const ts = F.slider({ label: T.p.t, min: PATH.t[0], max: PATH.t[1], step: 0.01, value: t, fmt: (v) => fmt(v, 2), oninput: setT });
    fig.controls.append(ts.el);
    const ro = F.readout(fig.readout, ['s1', 's2', 's3', 's4'].map((k) => ({ key: k, label: T.p[k] })));
    p.axes({ yCount: narrow ? 4 : 6 });
    p.text(p.xd[1], 0, 'w', 'lbl', { anchor: 'end', dy: -7, layer: 'back' });
    p.text(0, p.yd[1], 'b', 'lbl', { dx: 7, dy: 12, layer: 'back' });
    for (const s of [0, 1, 2, 3, 4]) for (const g of s ? [-1, 1] : [1]) p.fn((w) => 2 + g * s - 3 * w, s ? 'curve faint thin' : 'curve faint dash', { layer: 'back' }).setAttribute('clip-path', 'url(#' + p.clipId + ')');
    for (const [s, name] of [[0, 'F = 0'], [2, '4'], [4, '16']]) p.text((2 + s + 0.6) / 3, -0.6, name, 'tick', { dx: 6, layer: 'back' });
    p2.axes({ xLabel: 't', yCount: 4 });
    p2.text(p2.xd[0], p2.yd[1], 'F', 'lbl ink', { dy: -8, layer: 'back' });
    p2.fn((s) => along(s).F, 'curve', { layer: 'back' });
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const s = PATH.t[0] + ((PATH.t[1] - PATH.t[0]) * i) / 160;
      pts.push([PATH.w(s), PATH.b(s)]);
    }
    p.path(pts, 'curve', 'back');
    const hd = p.handle(1, 0, (q) => {
      // ближайшая к указателю точка пути
      let best = t;
      let bd = Infinity;
      for (let i = 0; i <= 430; i++) {
        const s = PATH.t[0] + ((PATH.t[1] - PATH.t[0]) * i) / 430;
        const d = (p.sx(PATH.w(s)) - p.sx(q.x)) ** 2 + (p.sy(PATH.b(s)) - p.sy(q.y)) ** 2;
        if (d < bd) { bd = d; best = s; }
      }
      setT(best);
      ts.set(t);
    }, 'ink');
    keys(hd, (s) => { setT(t + s * 0.01); ts.set(t); });
    let marks = [];
    function draw() {
      const q = along(t);
      const K = 0.32; // длина отрезков скорости
      p.clear('main');
      p2.clear();
      marks.forEach((x) => x.remove());
      const w1 = q.w + K * PATH.dw(t);
      const b1 = q.b + K * PATH.db(t);
      marks = [
        p.seg(q.w, q.b, w1, q.b, 'curve thick accent', 'main'),
        p.seg(w1, q.b, w1, b1, 'curve thick warm', 'main'),
        p.arrow(q.w, q.b, w1, b1, 'ink', 'main'),
        p.text(w1, (q.b + b1) / 2, 'b′', 'lbl warm', { anchor: t < 0 ? 'end' : 'start', dx: t < 0 ? -6 : 6, dy: 5 }),
      ];
      if (Math.abs(p.sx(w1) - p.sx(q.w)) > 26) marks.push(p.text((q.w + w1) / 2, q.b, 'w′', 'lbl accent', { anchor: 'middle', dy: -8 }));
      hd.place(q.w, q.b);
      p2.lineSlope(t, q.F, q.d, 'curve accent thin');
      p2.seg(t, 0, t, q.F, 'guide');
      p2.dot(t, q.F, '', 6);
      ro.set('s1', fmt(q.cw, 3), 'accent');
      ro.set('s2', fmt(q.cb, 3), 'warm');
      ro.set('s3', fmt(q.d, 3));
      ro.set('s4', fmt(q.F, 3));
      const a = [fmt(q.cw, 3), fmt(q.cb, 3)];
      if (q.F < 1e-9) setNote(fig, T.p.bottom, 'ok');
      else if (Math.abs(q.d) < 1e-6) setNote(fig, T.p.cancel(...a), 'ok');
      else setNote(fig, (q.d < 0 ? T.p.down : T.p.up)(...a, fmt(q.d, 3)));
    }
    draw();
  });

  /* ==================== рисунок 3: обратный проход ==================== */
  MC.widget('backward', (el) => {
    const BP = MC.backprop;
    const bar = (id) => id + '\u0304';
    const fig = F.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const pic = MC.bpui.graphPicture(fig.plot, T.b.aria);
    let key = 'pen';
    let N = NETS[key];
    let vals;
    let G;
    let stage = null;
    const box = MC.h('div', { class: 'bp-sliders' });
    const tl = MC.anim.timeline({ host: el, stages: [], paint: (s) => { stage = s; paint(); } });
    const seg = F.seg(['pen', 'neuron'].map((k) => ({ value: k, label: T.b[k] })), key, (k) => { key = k; build(); tl.seek(0); tl.play(); }, T.b.ex);
    fig.controls.append(seg.el, box, tl.el);
    let ro;
    const back = () => G.ops.slice().reverse();
    function calc() {
      G = BP.run(N, vals);
      const by = G.by;
      G.nodes.sort((a, b) => N.order.indexOf(a.id) - N.order.indexOf(b.id)); // порядок внутри колонок
      G.by = by;
    }
    const tn = (v) => fmt(v, 4).replace(',', '{,}').replace('−', '-');
    const tp = (v) => (v < 0 ? '(' + tn(v) + ')' : tn(v));
    const texId = (id) => (id === 'λ' ? '\\lambda' : id);
    /** Пояснение шага: что узел n передал своим входам. */
    function detail(n) {
      return n.in.map((id, k) => {
        if (N.data.includes(id)) return null;
        const c = n.adj * n.local[k];
        const s = '$\\bar{' + n.id + '} \\cdot \\frac{\\partial ' + n.id + '}{\\partial ' + texId(id) + '} = ' + tp(n.adj) + ' \\cdot ' + tp(n.local[k]) + ' = ' + tn(c) + '$';
        const terms = G.by[id].terms;
        const i = terms.findIndex((q) => q.from === n.id);
        if (i < 1) return T.b.det(s);
        const prev = terms.slice(0, i).reduce((a, q) => a + q.adj * q.local, 0);
        return T.b.add + s + '; $\\bar{' + texId(id) + '} = ' + tn(prev) + ' + ' + tp(c) + ' = ' + tn(prev + c) + '$';
      }).filter(Boolean).join('. ') + '.';
    }
    function stages() {
      return [{ key: 'fw', label: T.b.fw, dur: 0.6 * G.ops.length + 0.6, detail: T.b.fwd }].concat(back().map((n) => ({ key: n.id, label: T.b.st(n.id), dur: 1.8, detail: () => detail(G.by[n.id]) })));
    }
    function build() {
      N = NETS[key];
      vals = Object.fromEntries(N.inputs);
      calc();
      box.replaceChildren(...N.sliders.map(([id, lo, hi, step]) => F.slider({
        label: '$' + texId(id) + '$', min: lo, max: hi, step, value: vals[id], fmt: (v) => fmt(v, 1),
        oninput: (v) => { vals[id] = v; calc(); tl.setStages(stages()); tl.toEnd(); paint(); },
      }).el));
      fig.readout.replaceChildren();
      ro = F.readout(fig.readout, (key === 'pen' ? ['s1', 's2', 's3'] : ['s1', 's2', 's3', 's4']).map((k) => ({ key: k, label: T.b[k] })));
      tl.setStages(stages());
    }
    function paint() {
      if (!G || !stage) return;
      const ops = back();
      const fw = stage.key === 'fw' && !stage.done;
      const nf = fw ? Math.floor(stage.u * (G.ops.length + 0.7)) : G.ops.length;
      // сколько узлов уже раздали производные входам
      const nb = fw ? -1 : stage.done ? ops.length : stage.index - 1 + (stage.u > 0.45 ? 1 : 0);
      const gave = (id) => ops.findIndex((n) => n.id === id) < nb && ops.some((n) => n.id === id);
      const val = (n) => n.input || n.order < nf;
      const act = fw ? (G.ops.find((n) => n.order === nf) || {}).id : stage.done ? null : ops[stage.index - 1] && ops[stage.index - 1].id;
      pic.draw(G, MC.bpui.widthOf(fig.plot), {
        val, active: act,
        adj: (n) => {
          if (fw || N.data.includes(n.id)) return null;
          if (n === G.out) return { text: bar(n.id) + ' = 1' };
          const got = n.terms.filter((q) => gave(q.from));
          if (!got.length) return null;
          return { text: bar(n.id) + ' = ' + fmt(got.reduce((a, q) => a + q.adj * q.local, 0), 3) + (got.length < n.terms.length ? ' + …' : '') };
        },
        edge: (n, k) => (!fw && gave(n.id) && !N.data.includes(n.in[k]) ? 'back' : ''),
      });
      const w = G.by.w;
      const doneW = w.terms.every((q) => gave(q.from));
      ro.set('s1', nf >= G.ops.length ? fmt(G.out.val, 4) : '…');
      ro.set('s2', doneW ? fmt(w.adj, 4) : '…', 'accent');
      ro.set('s3', doneW ? fmt(BP.numPartial(N, vals, 'w'), 4) : '…');
      if (key === 'neuron') ro.set('s4', gave('z') ? fmt(G.by.b.adj, 4) : '…', 'accent');
      if (!doneW) setNote(fig, T.b.run);
      else if (key === 'pen') {
        const c = (id) => { const q = w.terms.find((r) => r.from === id); return q.adj * q.local; };
        setNote(fig, T.b.pn(fmt(c('p'), 3), fmt(c('s'), 3), fmt(w.adj, 3)), 'ok');
      } else setNote(fig, T.b.nn(fmt(G.out.local[0], 4) + ' · ' + fmt(G.by.a.local[0], 4) + ' · ' + fmt(G.by.m.local[0], 4) + ' = ' + fmt(w.adj, 4)), 'ok');
    }
    build();
    tl.seek(0);
  });
})(typeof window !== 'undefined' ? window : globalThis);
