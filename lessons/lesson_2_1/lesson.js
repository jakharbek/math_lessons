/* Урок 2.1 «Предел»: игра «ε — δ» (eps-delta), предел последовательности и номер N (seq-limit), первый
 * замечательный предел на окружности (sin-arc), деление отрезка пополам (bisect).
 * Чистая математика — MC.limLesson, её проверяет tests/js/lessons_limits.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- математика ------------------------------------- */
  /**
   * Функции рисунка 1 у точки a = 1. dev(δ) — точная верхняя грань |f(x) − L| при 0 < |x − 1| < δ,
   * hit — достигается ли она внутри окрестности; best(ε) — наибольшее годное δ (0 — годного нет).
   */
  const FN = {
    main: {
      f: (x) => x * x + x + 1, L: 3,
      dev: (d) => d * d + 3 * d, hit: false,
      best: (e) => (Math.sqrt(9 + 4 * e) - 3) / 2,
    },
    jump: {
      f: (x) => (x < 1 ? x * x : x * x + 1), L: 1.5,
      dev: (d) => (1 + d) ** 2 - 0.5, hit: false,
      best: (e) => (e > 0.5 ? Math.sqrt(e + 0.5) - 1 : 0),
    },
    osc: {
      f: (x) => Math.sin(1 / (x - 1)), L: 0,
      dev: () => 1, hit: true,
      best: (e) => (e > 1 ? 1 : 0),
    },
  };
  const works = (k, e, d) => (FN[k].hit ? FN[k].dev(d) < e : FN[k].dev(d) <= e + 1e-12);
  /** δ из доказательства в уроке. */
  const proofDelta = (e) => Math.min(1, e / 4);

  const SEQ = {
    alt: { x: (n) => 1 + (n % 2 ? -1 : 1) / n, L: 1 },
    euler: { x: (n) => (1 + 1 / n) ** n, L: Math.E },
    flip: { x: (n) => (n % 2 ? -1 : 1), L: null },
    root: { x: (n) => Math.sqrt(n), L: null },
  };
  /** Наименьший номер N, начиная с которого все члены лежат в полосе |xₙ − L| < ε (проверка до max). */
  function firstN(key, eps, max = 5000) {
    const s = SEQ[key];
    if (s.L === null) return null;
    let N = max + 1;
    for (let n = max; n >= 1 && Math.abs(s.x(n) - s.L) < eps; n--) N = n;
    return N > max ? null : N;
  }

  const ROOTS = {
    cube: { f: (x) => x ** 3 - 2, a: 1, b: 2 },
    step: { f: (x) => (x < 4 / 3 ? -1 : 1), a: 1, b: 2 },
  };
  /** Отрезки деления пополам: [[a₀, b₀], [a₁, b₁], …], f(aₖ) < 0 ≤ f(bₖ). */
  function bisect(key, steps) {
    const { f, a, b } = ROOTS[key];
    const out = [[a, b]];
    for (let k = 0; k < steps; k++) {
      const [l, r] = out[k];
      const m = (l + r) / 2;
      out.push(f(m) < 0 ? [m, r] : [l, m]);
    }
    return out;
  }
  MC.limLesson = { FN, works, proofDelta, SEQ, firstN, ROOTS, bisect };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      e: {
        kicker: 'Рисунок 1', title: 'Игра «$\\varepsilon$ — $\\delta$»', aria: 'График функции, полоса ε и окрестность δ',
        fn: 'Функция', main: '$\\frac{x^3 - 1}{x - 1}$', jump: 'скачок', osc: '$\\sin\\frac{1}{x - 1}$', eps: 'Точность $\\varepsilon$', del: 'Окрестность $\\delta$', zoom: 'Масштаб', find: 'Взять δ = ε/4',
        dev: 'отклонение внутри $\\delta$', best: 'наибольшее $\\delta$', none: 'нет',
        ok: (d, e) => 'δ = ' + d + ' подходит: при 0 < |x − 1| < δ отклонение не доходит до ε = ' + e + '. Уменьшите ε и ответьте снова.',
        no: (v, e) => 'Это δ велико: в окрестности есть значения почти на ' + v + ' в стороне от L, а разрешено меньше ' + e + '. Оранжевые куски графика вышли из полосы.',
        jumpNo: 'Подходящего δ нет. Слева от 1 значения подходят к 1, справа — к 2; при ε ≤ 0,5 полоса вокруг L = 1,5 не вмещает оба куска. С другим L будет то же: расстояние между кусками равно 1.',
        oscNo: 'Подходящего δ нет: сколь угодно близко к точке 1 функция принимает и значение 1, и значение −1.',
      },
      s: {
        kicker: 'Рисунок 2', title: 'С какого номера все члены в полосе', aria: 'Члены последовательности и полоса ε',
        seq: 'Последовательность', eps: 'Точность $\\varepsilon$', N: 'номер $N$', L: 'предел $L$', last: '$x_{60}$', none: 'нет',
        ok: (N, e) => 'Начиная с N = ' + N + ' все члены ближе к L, чем на ' + e + '. За пределами полосы — конечное число членов: ' + (N - 1) + '.',
        flip: 'Предела нет: члены чередуются между −1 и 1. В полосу шириной меньше 2 не попадают либо все чётные, либо все нечётные номера.',
        root: 'Предела нет: √n превосходит любое число, хотя соседние члены сближаются: x₆₀ − x₅₉ ≈ 0,065.',
      },
      a: {
        kicker: 'Рисунок 3', title: 'Почему $\\frac{\\sin x}{x}$ зажато между $\\cos x$ и $1$', aria: 'Единичная окружность: синус, дуга и тангенс',
        x: 'Угол $x$, радианы', sin: 'синус', arc: 'дуга', tan: 'тангенс',
        note: (s, x, t) => 'sin x = ' + s + ' < x = ' + x + ' < tg x = ' + t + '. Малый треугольник лежит внутри сектора, сектор — внутри большого треугольника.',
        near: 'Угол мал: синус, дуга и тангенс почти сливаются, поэтому их отношения близки к 1.',
      },
      b: {
        kicker: 'Рисунок 4', title: 'Корень делением пополам', aria: 'График функции и вложенные отрезки',
        fn: 'Функция', cube: '$x^3 - 2$', step: 'ступенька', next: 'Следующий шаг', reset: 'Сначала', n: 'шаг', ab: 'отрезок', len: 'длина', mid: 'значение в середине',
        start: 'На концах отрезка разные знаки: f(1) < 0 < f(2). Нажмите «Следующий шаг».',
        cubeN: (m, neg, a, b) => 'Середина ' + m + ', там f ' + (neg ? '< 0 — берём правую половину' : '> 0 — берём левую половину') + '. Корень между ' + a + ' и ' + b + '.',
        end: (a, b) => 'Десять шагов: корень зажат между ' + a + ' и ' + b + ', длина отрезка меньше 0,001.',
        stepN: (a, b) => 'Знаки на концах разные, отрезки сжимаются между ' + a + ' и ' + b + ', но корня там нет: в точке 4/3 функция перескакивает ноль. Без непрерывности теорема неверна.',
      },
    },
    en: {
      e: {
        kicker: 'Figure 1', title: 'The “$\\varepsilon$ — $\\delta$” game', aria: 'Graph of a function, the ε band and the δ neighbourhood',
        fn: 'Function', main: '$\\frac{x^3 - 1}{x - 1}$', jump: 'jump', osc: '$\\sin\\frac{1}{x - 1}$', eps: 'Tolerance $\\varepsilon$', del: 'Neighbourhood $\\delta$', zoom: 'Zoom', find: 'Take δ = ε/4',
        dev: 'deviation within $\\delta$', best: 'largest $\\delta$', none: 'none',
        ok: (d, e) => 'δ = ' + d + ' works: for 0 < |x − 1| < δ the deviation stays below ε = ' + e + '. Decrease ε and answer again.',
        no: (v, e) => 'This δ is too large: the neighbourhood contains values almost ' + v + ' away from L, while less than ' + e + ' is allowed. The orange pieces of the graph have left the band.',
        jumpNo: 'There is no suitable δ. To the left of 1 the values approach 1, to the right they approach 2; for ε ≤ 0.5 the band around L = 1.5 cannot hold both pieces. Another L will not help: the pieces are 1 apart.',
        oscNo: 'There is no suitable δ: arbitrarily close to the point 1 the function takes both the value 1 and the value −1.',
      },
      s: {
        kicker: 'Figure 2', title: 'From which index all terms are in the band', aria: 'Terms of a sequence and the ε band',
        seq: 'Sequence', eps: 'Tolerance $\\varepsilon$', N: 'index $N$', L: 'limit $L$', last: '$x_{60}$', none: 'none',
        ok: (N, e) => 'From N = ' + N + ' on, all terms are closer to L than ' + e + '. The number of terms outside this tail is finite: ' + (N - 1) + '.',
        flip: 'There is no limit: the terms alternate between −1 and 1. A band narrower than 2 misses either all even or all odd indices.',
        root: 'There is no limit: √n exceeds any number, although neighbouring terms get closer: x₆₀ − x₅₉ ≈ 0.065.',
      },
      a: {
        kicker: 'Figure 3', title: 'Why $\\frac{\\sin x}{x}$ is squeezed between $\\cos x$ and $1$', aria: 'Unit circle: sine, arc and tangent',
        x: 'Angle $x$, radians', sin: 'sine', arc: 'arc', tan: 'tangent',
        note: (s, x, t) => 'sin x = ' + s + ' < x = ' + x + ' < tan x = ' + t + '. The small triangle lies inside the sector, the sector inside the large triangle.',
        near: 'The angle is small: the sine, the arc and the tangent almost merge, so their ratios are close to 1.',
      },
      b: {
        kicker: 'Figure 4', title: 'Finding a root by halving', aria: 'Graph of a function and nested intervals',
        fn: 'Function', cube: '$x^3 - 2$', step: 'step', next: 'Next step', reset: 'Start over', n: 'step', ab: 'interval', len: 'length', mid: 'value at the midpoint',
        start: 'The signs at the ends differ: f(1) < 0 < f(2). Press “Next step”.',
        cubeN: (m, neg, a, b) => 'Midpoint ' + m + ', where f ' + (neg ? '< 0 — take the right half' : '> 0 — take the left half') + '. The root is between ' + a + ' and ' + b + '.',
        end: (a, b) => 'Ten steps: the root is squeezed between ' + a + ' and ' + b + ', the interval is shorter than 0.001.',
        stepN: (a, b) => 'The signs at the ends differ and the intervals shrink between ' + a + ' and ' + b + ', but there is no root there: at 4/3 the function jumps over zero. Without continuity the theorem fails.',
      },
    },
    uz: {
      e: {
        kicker: '1-rasm', title: '«$\\varepsilon$ — $\\delta$» o‘yini', aria: 'Funksiya grafigi, ε yo‘lagi va δ atrofi',
        fn: 'Funksiya', main: '$\\frac{x^3 - 1}{x - 1}$', jump: 'sakrash', osc: '$\\sin\\frac{1}{x - 1}$', eps: 'Aniqlik $\\varepsilon$', del: 'Atrof $\\delta$', zoom: 'Masshtab', find: 'δ = ε/4 ni olish',
        dev: '$\\delta$ ichidagi chetlanish', best: 'eng katta $\\delta$', none: 'yo‘q',
        ok: (d, e) => 'δ = ' + d + ' mos keladi: 0 < |x − 1| < δ da chetlanish ε = ' + e + ' ga yetmaydi. ε ni kichraytirib, yana javob bering.',
        no: (v, e) => 'Bu δ katta: atrofda L dan deyarli ' + v + ' ga chetlashgan qiymatlar bor, ruxsat esa ' + e + ' dan kichik. Grafikning to‘q sariq bo‘laklari yo‘lakdan chiqib ketgan.',
        jumpNo: 'Mos δ yo‘q. 1 dan chapda qiymatlar 1 ga, o‘ngda 2 ga yaqinlashadi; ε ≤ 0,5 da L = 1,5 atrofidagi yo‘lakka ikkala bo‘lak sig‘maydi. Boshqa L ham yordam bermaydi: bo‘laklar orasidagi masofa 1 ga teng.',
        oscNo: 'Mos δ yo‘q: funksiya 1 nuqtaga istalgancha yaqin joyda 1 qiymatni ham, −1 qiymatni ham qabul qiladi.',
      },
      s: {
        kicker: '2-rasm', title: 'Qaysi nomerdan boshlab barcha hadlar yo‘lakda', aria: 'Ketma-ketlik hadlari va ε yo‘lagi',
        seq: 'Ketma-ketlik', eps: 'Aniqlik $\\varepsilon$', N: '$N$ nomer', L: 'limit $L$', last: '$x_{60}$', none: 'yo‘q',
        ok: (N, e) => 'N = ' + N + ' dan boshlab barcha hadlar L ga ' + e + ' dan yaqinroq. Undan oldingi hadlar soni chekli: ' + (N - 1) + '.',
        flip: 'Limit yo‘q: hadlar −1 va 1 orasida almashinadi. Kengligi 2 dan kichik yo‘lakka yo barcha juft, yo barcha toq nomerlar tushmaydi.',
        root: 'Limit yo‘q: √n istalgan sondan oshib ketadi, garchi qo‘shni hadlar yaqinlashsa ham: x₆₀ − x₅₉ ≈ 0,065.',
      },
      a: {
        kicker: '3-rasm', title: 'Nega $\\frac{\\sin x}{x}$ nisbat $\\cos x$ va $1$ orasida siqilgan', aria: 'Birlik aylana: sinus, yoy va tangens',
        x: '$x$ burchak, radian', sin: 'sinus', arc: 'yoy', tan: 'tangens',
        note: (s, x, t) => 'sin x = ' + s + ' < x = ' + x + ' < tg x = ' + t + '. Kichik uchburchak sektor ichida, sektor esa katta uchburchak ichida yotadi.',
        near: 'Burchak kichik: sinus, yoy va tangens deyarli qo‘shilib ketadi, shuning uchun ularning nisbatlari 1 ga yaqin.',
      },
      b: {
        kicker: '4-rasm', title: 'Ildizni teng ikkiga bo‘lib topish', aria: 'Funksiya grafigi va ichma-ich kesmalar',
        fn: 'Funksiya', cube: '$x^3 - 2$', step: 'zinapoya', next: 'Keyingi qadam', reset: 'Boshidan', n: 'qadam', ab: 'kesma', len: 'uzunlik', mid: 'o‘rtadagi qiymat',
        start: 'Kesma uchlarida ishoralar har xil: f(1) < 0 < f(2). «Keyingi qadam» ni bosing.',
        cubeN: (m, neg, a, b) => 'O‘rtasi ' + m + ', u yerda f ' + (neg ? '< 0 — o‘ng yarmini olamiz' : '> 0 — chap yarmini olamiz') + '. Ildiz ' + a + ' va ' + b + ' orasida.',
        end: (a, b) => 'O‘n qadam: ildiz ' + a + ' va ' + b + ' orasida siqilgan, kesma uzunligi 0,001 dan kichik.',
        stepN: (a, b) => 'Uchlarda ishoralar har xil, kesmalar ' + a + ' va ' + b + ' orasida qisqaradi, lekin u yerda ildiz yo‘q: 4/3 nuqtada funksiya noldan sakrab o‘tadi. Uzluksizliksiz teorema noto‘g‘ri.',
      },
    },
  });

  const fmt = (v, d = 3) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const span = (t) => MC.h('span', null, t);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }

  /* ==================== рисунок 1: игра ε — δ ==================== */
  MC.widget('eps-delta', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.e.kicker, title: T.e.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.95 : 0.6)), x: [0, 2], y: [0, 7], label: T.e.aria, margin: { l: 44, r: 14, t: 14, b: 28 } });
    let key = 'main';
    let eps = 1;
    let del = 0.5;
    let zoom = 1;
    const RY = { main: 4, jump: 2.6, osc: 1.7 }; // половина высоты окна при масштабе 1
    const sf = MC.fig.seg([{ value: 'main', label: T.e.main }, { value: 'jump', label: T.e.jump }, { value: 'osc', label: T.e.osc }], key, (k) => { key = k; setup(); }, T.e.fn);
    const sz = MC.fig.seg([{ value: 1, label: '1×' }, { value: 5, label: '5×' }, { value: 25, label: '25×' }], zoom, (z) => { zoom = z; setup(); }, T.e.zoom);
    const f3 = (v) => U.fixed(v, 3);
    const log = { step: 0.001, map: (v) => 10 ** v, fmt: f3 };
    const se = MC.fig.slider({ label: T.e.eps, min: -2, max: 0.3, value: 0, ...log, oninput: (v) => { eps = v; draw(); } });
    const sd = MC.fig.slider({ label: T.e.del, min: -3, max: 0, value: Math.log10(0.5), ...log, oninput: (v) => { del = v; draw(); } });
    const bt = MC.fig.button(null, T.e.find, () => { del = proofDelta(eps); sd.set(Math.log10(del)); draw(); });
    fig.controls.append(sf.el, MC.h('div', { class: 'row' }, span(T.e.zoom), sz.el), se.el, sd.el, bt);
    const ro = MC.fig.readout(fig.readout, [{ key: 'e', label: '$\\varepsilon$' }, { key: 'd', label: '$\\delta$' }, { key: 'v', label: T.e.dev }, { key: 'b', label: T.e.best }]);
    function setup() {
      const F = FN[key];
      const rx = 1 / zoom;
      const ry = RY[key] / zoom;
      p.setDomain([1 - rx, 1 + rx], [F.L - ry, F.L + ry]);
      const d = zoom === 1 ? 2 : 3;
      const xt = [-1, -0.5, 0, 0.5, 1].map((t) => 1 + t * rx);
      const yt = MC.fig.ticks(p.yd[0], p.yd[1], 6);
      p.axes({ xTicks: xt, yTicks: yt, labels: false });
      for (const v of xt) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(v), y: p.py[0] + 20, 'text-anchor': 'middle' }, fmt(v, d)));
      for (const v of yt) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.px[0] - 8, y: p.sy(v) + 4, 'text-anchor': 'end' }, fmt(v, 3)));
      bt.disabled = key !== 'main';
      draw();
    }
    function draw() {
      const F = FN[key];
      const ok = works(key, eps, del);
      const [x0, x1] = p.xd;
      p.clear();
      const rect = (a, b, c, d, cls) => p.polygon([[a, c], [b, c], [b, d], [a, d]], cls);
      rect(x0, x1, Math.max(F.L - eps, p.yd[0]), Math.min(F.L + eps, p.yd[1]), 'area');
      const l = Math.max(1 - del, x0);
      const r = Math.min(1 + del, x1);
      rect(l, r, p.yd[0], p.yd[1], 'area warm');
      for (const s of [-1, 1]) {
        if (Math.abs(s * eps) <= p.yd[1] - F.L) p.seg(x0, F.L + s * eps, x1, F.L + s * eps, 'curve accent dash thin');
        if (del <= x1 - 1) p.seg(1 + s * del, p.yd[0], 1 + s * del, p.yd[1], 'curve warm dash thin');
      }
      // график: вне окрестности — чернила, внутри — бирюзовый (в полосе) или оранжевый (вышел)
      const n = key === 'osc' ? 6001 : 801; // нечётное: сама точка 1 в сетку не попадает
      let cur = null;
      let cls = '';
      const flush = () => { if (cur && cur.length > 1) p.path(cur, cls); };
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / (n + 1);
        const y = F.f(x);
        const c = Math.abs(x - 1) >= del ? 'curve' : Math.abs(y - F.L) < eps ? 'curve teal thick' : 'curve warm thick';
        const brk = key === 'jump' && cur && cur.length && (cur[cur.length - 1][0] - 1) * (x - 1) < 0;
        if (brk) { flush(); cur = [[x, y]]; cls = c; continue; }
        if (!cur) { cur = [[x, y]]; cls = c; continue; }
        cur.push([x, y]);
        if (c !== cls) { flush(); cur = [[x, y]]; cls = c; }
      }
      flush();
      if (key === 'main') p.dot(1, 3, 'hollow', 5);
      if (key === 'jump') { p.dot(1, 1, 'hollow', 5); p.dot(1, 2, 'hollow', 5); }
      p.text(x0, F.L + Math.min(eps, p.yd[1] - F.L), 'L + ε', 'lbl accent', { dx: 6, dy: F.L + eps > p.yd[1] - 0.06 * (p.yd[1] - p.yd[0]) ? 16 : -6 });
      ro.set('e', f3(eps), 'accent');
      ro.set('d', f3(del), 'warm');
      const dev = F.dev(del);
      ro.set('v', f3(dev), ok ? 'teal' : 'warm');
      const b = F.best(eps);
      ro.set('b', b ? f3(Math.min(b, 1)) : T.e.none);
      if (ok) setNote(fig, T.e.ok(f3(del), f3(eps)), 'ok');
      else if (!b) setNote(fig, key === 'jump' ? T.e.jumpNo : T.e.oscNo, 'warn');
      else setNote(fig, T.e.no(f3(dev), f3(eps)), 'warn');
    }
    setup();
  });

  /* ==================== рисунок 2: последовательность и номер N ==================== */
  MC.widget('seq-limit', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = widthOf(fig.plot);
    const NMAX = 60;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.8 : 0.5)), x: [0, NMAX + 1], y: [-0.2, 2.2], label: T.s.aria, margin: { l: 40, r: 22, t: 14, b: 28 } });
    const DOM = { alt: [-0.2, 2.2], euler: [1.8, 3.6], flip: [-1.6, 1.6], root: [0, 8.4] };
    let key = 'alt';
    let eps = 0.2;
    const sg = MC.fig.seg([{ value: 'alt', label: '$1 + \\frac{(-1)^n}{n}$' }, { value: 'euler', label: '$(1 + \\frac1n)^n$' }, { value: 'flip', label: '$(-1)^n$' }, { value: 'root', label: '$\\sqrt{n}$' }], key, (k) => { key = k; setup(); }, T.s.seq);
    const se = MC.fig.slider({ label: T.s.eps, min: 0.025, max: 0.8, step: 0.005, value: eps, fmt: (v) => U.fixed(v, 3), oninput: (v) => { eps = v; draw(); } });
    fig.controls.append(sg.el, se.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'L', label: T.s.L }, { key: 'N', label: T.s.N }, { key: 'x', label: T.s.last }]);
    function setup() {
      p.setDomain(null, DOM[key]);
      p.axes({ xLabel: 'n', xTicks: [1, 10, 20, 30, 40, 50, 60], yCount: 5 });
      draw();
    }
    function draw() {
      const s = SEQ[key];
      const N = firstN(key, eps);
      p.clear();
      if (s.L !== null) {
        p.polygon([[0, s.L - eps], [NMAX + 1, s.L - eps], [NMAX + 1, s.L + eps], [0, s.L + eps]], 'area');
        p.seg(0, s.L, NMAX + 1, s.L, 'curve accent dash thin');
        p.text(NMAX + 1, s.L, 'L', 'lbl accent', { dx: 6, dy: 5 });
        p.seg(N - 0.5, p.yd[0], N - 0.5, p.yd[1], 'guide');
        const near = N > NMAX * 0.75;
        p.text(N - 0.5, p.yd[0], 'N = ' + N, 'lbl ink', { dx: near ? -6 : 6, dy: -8, anchor: near ? 'end' : 'start' });
      }
      for (let n = 1; n <= NMAX; n++) p.dot(n, s.x(n), s.L === null ? 'small' : n >= N ? 'teal small' : 'warm small', W < 520 ? 3 : 4);
      ro.set('L', s.L === null ? T.s.none : fmt(s.L, 4), 'accent');
      ro.set('N', N === null ? T.s.none : String(N));
      ro.set('x', fmt(s.x(NMAX), 4));
      if (N === null) setNote(fig, T.s[key]);
      else setNote(fig, T.s.ok(N, fmt(eps)), 'ok');
    }
    setup();
  });

  /* ==================== рисунок 3: синус, дуга, тангенс ==================== */
  MC.widget('sin-arc', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.a.kicker, title: T.a.title });
    const W = Math.min(widthOf(fig.plot), 620);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 1 : 0.82)), x: [-0.12, 1.5], y: [-0.12, 1.62], equal: true, label: T.a.aria, margin: { l: 10, r: 10, t: 10, b: 10 } });
    fig.plot.style.maxWidth = W + 'px';
    p.axes({ grid: false, labels: false });
    const LO = 0.05;
    const HI = 1;
    let x = 0.8;
    const sx = MC.fig.slider({ label: T.a.x, min: LO, max: HI, step: 0.01, value: x, oninput: (v) => { x = v; draw(); } });
    fig.controls.append(sx.el);
    const hd = p.handle(1, 0, (pt) => { x = U.clamp(Math.atan2(pt.y, pt.x), LO, HI); sx.set(x); draw(); }, 'ink');
    p.front.removeChild(hd.el);
    p.svg.appendChild(MC.svg('g')).appendChild(hd.el);
    hd.el.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 0.02, ArrowUp: 0.02, ArrowLeft: -0.02, ArrowDown: -0.02 }[e.key];
      if (!d) return;
      e.preventDefault();
      x = U.clamp(x + d, LO, HI);
      sx.set(x);
      draw();
    });
    const ro = MC.fig.readout(fig.readout, [{ key: 'c', label: '$\\cos x$' }, { key: 'q', label: '$\\frac{\\sin x}{x}$' }, { key: 'o', label: '$1 - \\frac{\\sin x}{x}$' }]);
    const arc = (a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [Math.cos(t), Math.sin(t)]; });
    function draw() {
      const s = Math.sin(x);
      const c = Math.cos(x);
      const t = Math.tan(x);
      p.clear();
      p.polygon([[0, 0], [1, 0], [1, t]], 'area teal');
      p.polygon([[0, 0], ...arc(0, x)], 'area');
      p.polygon([[0, 0], [1, 0], [c, s]], 'area warm');
      p.path(arc(-0.12, Math.PI / 2 + 0.12), 'curve faint');
      p.seg(0, 0, 1, t, 'leg');
      p.seg(1, 0, c, s, 'leg');
      p.seg(c, 0, c, s, 'curve warm thick');
      p.path(arc(0, x), 'curve accent thick');
      p.seg(1, 0, 1, t, 'curve teal thick');
      if (x > 0.3) {
        p.text(c, s / 2, T.a.sin, 'lbl warm', { dx: -7, dy: 5, anchor: 'end' });
        p.text(1, t * 0.78, T.a.tan, 'lbl teal', { dx: 8, dy: 5 });
        const m = arc(x * 0.35, x * 0.35, 1)[0];
        p.seg(m[0], m[1], 1.05, m[1], 'guide');
        p.text(1.05, m[1], T.a.arc, 'lbl accent', { dx: 4, dy: 5 });
      }
      p.text(0, 0, 'O', 'lbl', { dx: -4, dy: -6, anchor: 'end' });
      hd.place(c, s);
      ro.set('c', U.fixed(c, 4), 'warm');
      ro.set('q', U.fixed(s / x, 4), 'accent');
      ro.set('o', U.fixed(1 - s / x, 4));
      setNote(fig, x <= 0.2 ? T.a.near : T.a.note(U.fixed(s, 3), U.fixed(x, 3), U.fixed(t, 3)));
    }
    draw();
  });

  /* ==================== рисунок 4: деление пополам ==================== */
  MC.widget('bisect', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 1 : 0.62)), x: [0.96, 2.04], y: [-5.4, 6.4], label: T.b.aria, margin: { l: 34, r: 12, t: 12, b: 28 } });
    p.axes({ xLabel: 'x', xTicks: [1, 1.25, 1.5, 1.75, 2], yTicks: [-1, 1, 2, 4, 6] });
    const MAX = 10;
    let key = 'cube';
    let k = 0;
    const sg = MC.fig.seg([{ value: 'cube', label: T.b.cube }, { value: 'step', label: T.b.step }], key, (v) => { key = v; k = 0; draw(); }, T.b.fn);
    const next = MC.fig.button(null, T.b.next, () => { k = Math.min(MAX, k + 1); draw(); });
    const reset = MC.fig.button(null, T.b.reset, () => { k = 0; draw(); });
    fig.controls.append(sg.el, MC.h('div', { class: 'row' }, next, reset));
    const ro = MC.fig.readout(fig.readout, [{ key: 'n', label: T.b.n }, { key: 'ab', label: T.b.ab }, { key: 'len', label: T.b.len }, { key: 'm', label: T.b.mid }]);
    function draw() {
      const list = bisect(key, k);
      const [a, b] = list[k];
      const F = ROOTS[key];
      p.clear();
      p.polygon([[a, 0], [b, 0], [b, p.yd[1]], [a, p.yd[1]]], 'area');
      p.polygon([[a, -1.3], [b, -1.3], [b, 0], [a, 0]], 'area');
      if (key === 'cube') p.fn(F.f, 'curve', { from: 1, to: 2 });
      else {
        p.seg(1, -1, 4 / 3, -1, 'curve');
        p.seg(4 / 3, 1, 2, 1, 'curve');
        p.dot(4 / 3, -1, 'hollow', 4.5);
        p.dot(4 / 3, 1, '', 4.5);
      }
      // вложенные отрезки: каждый следующий — ниже
      list.forEach(([l, r], i) => {
        const y = -1.75 - i * 0.35;
        p.seg(l, y, r, y, i === k ? 'curve accent thick' : 'curve faint');
      });
      p.dot(a, F.f(a), 'accent', 5);
      p.dot(b, F.f(b), 'warm', 5);
      const m = (a + b) / 2;
      ro.set('n', k + ' / ' + MAX);
      ro.set('ab', '[' + fmt(a, 4) + U.sep() + fmt(b, 4) + ']', 'accent');
      ro.set('len', fmt(b - a, 5));
      ro.set('m', fmt(F.f(m), 4));
      next.disabled = k >= MAX;
      const S = (v) => fmt(v, 4);
      if (!k) setNote(fig, T.b.start);
      else if (key === 'step') setNote(fig, T.b.stepN(S(a), S(b)), 'warn');
      else if (k === MAX) setNote(fig, T.b.end(S(a), S(b)), 'ok');
      else {
        const [l, r] = list[k - 1];
        const mid = (l + r) / 2;
        setNote(fig, T.b.cubeN(fmt(mid, 5), F.f(mid) < 0, S(a), S(b)));
      }
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
