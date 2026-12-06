/* =====================================================================================
 * Виды анимации примера тренажёра «Цепное правило»: «3D» и «Граф» (вид «2D» — графики anim.js).
 *
 * Граф вычислений (graphData): звенья цепочки — узлы, от входа (переменная дифференцирования) к функции. Прямой
 * проход считает значение каждого звена, обратный — производную f по каждому узлу: на ребре стоит производная
 * звена по его переменной, вдоль пути они перемножаются, на развилке (произведение, частное, сумма двух частей)
 * вклады путей складываются. На входе получается f′ — то же число, что даёт ответ.
 *
 * 3D (spaceData):
 *   surface — функция двух и более переменных: поверхность z = f(x, y), срез при закреплённой второй переменной;
 *   curve   — цепочка одной переменной: кривая (x; u; f) при u = g(x), f = F(u); её тени — внутреннее звено u(x),
 *             внешнее f(u) и вся функция f(x); наклон тени f(x) равен произведению наклонов двух других;
 *   path    — произведение, частное, сумма двух частей: точка (g; h; f) бежит по поверхности f = g·h (g/h, g ± h).
 *
 * Данные — чистые функции (tests/js/anim.test.js проверяет каждый пример набора на трёх языках), рисунки —
 * graphPicture и spacePicture: draw(state) по состоянию анимации из anim.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const E = () => MC.expr;
  const TR = () => MC.trainer.chainRule._pure;
  const H = (...a) => MC.h(...a);
  const SV = (...a) => MC.svg(...a);

  const STR = {
    ru: {
      views: { '2d': '2D', '3d': '3D', graph: 'Граф' }, viewAria: 'Вид анимации',
      no3d: '3D — для функций двух переменных, цепочек звеньев и правил произведения, частного и суммы',
      input: 'вход', graphAria: 'Граф вычислений функции', space: 'Рисунок в пространстве, его можно вращать',
      rotate: 'Поверните рисунок мышью или пальцем; двойной щелчок — исходный вид.',
      fixed: (list) => 'Закреплены: ' + list + '.',
      legend: {
        curve: (x, u, f) => ['кривая $(' + x + '; ' + u + '; ' + f + ')$', 'на дне: $' + u + '(' + x + ')$', 'на стенке: $' + f + '(' + x + ')$', 'на стенке: $' + f + '(' + u + ')$'],
        path: (g, h, f) => ['путь по поверхности $' + f + '(' + g + ', ' + h + ')$', 'его тень на дне'],
        surface: (x, y) => ['срез при закреплённой $' + y + '$', 'касательная к срезу'],
      },
      cap: {
        graph: {
          graph: 'Граф вычислений: x бежит по отрезку, и значение проходит звенья от входа к функции — это прямой проход.',
          table: 'Строки таблицы — те же прямые проходы при разных значениях переменной.',
          links: 'Шаг 1. Прямой проход: от входа к функции считаем значение каждого звена.',
          tangent: 'Шаг 2. Обратный проход: от функции к входу умножаем производные звеньев — на входе получается производная.',
          tangentFork: 'Шаг 2. Обратный проход: вдоль каждого пути производные перемножаются, на развилке вклады складываются.',
          table3: 'Шаг 3. В каждой строке таблицы обратный проход даёт то же число, что разностная производная.',
        },
        curve: {
          graph: 'Кривая в пространстве — точки (x; u; f). Её тени: на дне — внутреннее звено u(x), на стенках — внешнее звено f(u) и вся функция f(x).',
          table: 'Точки таблицы на кривой и на всех трёх тенях.',
          links: 'Шаг 1. Звенья — две тени одной кривой: u(x) на дне и f(u) на стенке.',
          tangent: 'Шаг 2. Касательная к кривой отбрасывает три тени. Наклон тени f(x) равен произведению наклонов du/dx и df/du — это и есть цепное правило.',
          table3: 'Шаг 3. В каждой точке таблицы произведение наклонов совпадает с разностной производной.',
        },
        surface: {
          graph: 'Поверхность — все значения функции двух переменных. Вторая переменная закреплена: точка бежит по срезу поверхности.',
          table: 'Точки таблицы на срезе поверхности.',
          links: 'Шаг 1. Срез: закрепляем остальные переменные — остаётся функция одной переменной.',
          tangent: 'Шаг 2. Касательная к срезу: её наклон — частная производная.',
          table3: 'Шаг 3. В каждой точке таблицы наклон касательной совпадает с разностной производной.',
        },
        path: {
          graph: 'Точка (g; h; f): когда x меняется, она бежит по поверхности f(g, h). Тень на дне — путь (g(x); h(x)).',
          table: 'Точки таблицы на пути по поверхности.',
          links: 'Шаг 1. Две части g(x) и h(x) задают путь по дну, функция f(g, h) — поверхность над ним.',
          tangent: 'Шаг 2. Касательная к пути: вклад части g и вклад части h складываются — правило как цепное правило с двумя путями.',
          table3: 'Шаг 3. В каждой точке таблицы сумма вкладов совпадает с разностной производной.',
        },
      },
      read: {
        chain: (lhs, terms, vals, res) => lhs + ' = ' + terms + ' = ' + vals + ' = ' + res,
        sum: (lhs, res) => lhs + ' = ' + res,
      },
    },
    en: {
      views: { '2d': '2D', '3d': '3D', graph: 'Graph' }, viewAria: 'Animation view',
      no3d: '3D is for functions of two variables, chains of links and the product, quotient and sum rules',
      input: 'input', graphAria: 'Computational graph of the function', space: 'Picture in space; it can be rotated',
      rotate: 'Rotate the picture with the mouse or a finger; double-click resets the view.',
      fixed: (list) => 'Fixed: ' + list + '.',
      legend: {
        curve: (x, u, f) => ['curve $(' + x + ', ' + u + ', ' + f + ')$', 'on the floor: $' + u + '(' + x + ')$', 'on a wall: $' + f + '(' + x + ')$', 'on a wall: $' + f + '(' + u + ')$'],
        path: (g, h, f) => ['path over the surface $' + f + '(' + g + ', ' + h + ')$', 'its shadow on the floor'],
        surface: (x, y) => ['slice with $' + y + '$ fixed', 'tangent to the slice'],
      },
      cap: {
        graph: {
          graph: 'Computational graph: x runs along the interval, and the value goes through the links from the input to the function — the forward pass.',
          table: 'The rows of the table are the same forward passes for different values of the variable.',
          links: 'Step 1. Forward pass: from the input to the function we compute the value of every link.',
          tangent: 'Step 2. Backward pass: from the function to the input we multiply the link derivatives — the derivative appears at the input.',
          tangentFork: 'Step 2. Backward pass: along each path the derivatives multiply, and at a fork the contributions add up.',
          table3: 'Step 3. In every row of the table the backward pass gives the same number as the difference quotient.',
        },
        curve: {
          graph: 'A curve in space — the points (x, u, f). Its shadows: on the floor the inner link u(x), on the walls the outer link f(u) and the whole function f(x).',
          table: 'The points of the table on the curve and on all three shadows.',
          links: 'Step 1. The links are two shadows of one curve: u(x) on the floor and f(u) on a wall.',
          tangent: 'Step 2. The tangent to the curve casts three shadows. The slope of the shadow f(x) is the product of the slopes du/dx and df/du — this is the chain rule.',
          table3: 'Step 3. At every point of the table the product of the slopes equals the difference quotient.',
        },
        surface: {
          graph: 'The surface is all values of a function of two variables. The second variable is fixed: the point runs along a slice of the surface.',
          table: 'The points of the table on the slice of the surface.',
          links: 'Step 1. The slice: we fix the other variables, and a function of one variable remains.',
          tangent: 'Step 2. The tangent to the slice: its slope is the partial derivative.',
          table3: 'Step 3. At every point of the table the slope of the tangent equals the difference quotient.',
        },
        path: {
          graph: 'The point (g, h, f): as x changes, it runs over the surface f(g, h). Its shadow on the floor is the path (g(x), h(x)).',
          table: 'The points of the table on the path over the surface.',
          links: 'Step 1. The two parts g(x) and h(x) give a path on the floor, and the function f(g, h) is the surface above it.',
          tangent: 'Step 2. The tangent to the path: the contribution of g and the contribution of h add up — the rule as a chain rule with two paths.',
          table3: 'Step 3. At every point of the table the sum of the contributions equals the difference quotient.',
        },
      },
      read: {
        chain: (lhs, terms, vals, res) => lhs + ' = ' + terms + ' = ' + vals + ' = ' + res,
        sum: (lhs, res) => lhs + ' = ' + res,
      },
    },
    uz: {
      views: { '2d': '2D', '3d': '3D', graph: 'Graf' }, viewAria: 'Animatsiya ko‘rinishi',
      no3d: '3D — ikki o‘zgaruvchili funksiyalar, bo‘g‘inlar zanjiri hamda ko‘paytma, bo‘linma va yig‘indi qoidalari uchun',
      input: 'kirish', graphAria: 'Funksiyaning hisoblash grafi', space: 'Fazodagi rasm, uni aylantirish mumkin',
      rotate: 'Rasmni sichqoncha yoki barmoq bilan aylantiring; ikki marta bosish — boshlang‘ich ko‘rinish.',
      fixed: (list) => 'Qotirilgan: ' + list + '.',
      legend: {
        curve: (x, u, f) => ['$(' + x + '; ' + u + '; ' + f + ')$ egri chiziq', 'tagida: $' + u + '(' + x + ')$', 'devorda: $' + f + '(' + x + ')$', 'devorda: $' + f + '(' + u + ')$'],
        path: (g, h, f) => ['$' + f + '(' + g + ', ' + h + ')$ sirti bo‘ylab yo‘l', 'uning tagidagi soyasi'],
        surface: (x, y) => ['$' + y + '$ qotirilgandagi kesim', 'kesimga urinma'],
      },
      cap: {
        graph: {
          graph: 'Hisoblash grafi: x kesma bo‘ylab yuguradi, qiymat esa kirishdan funksiyagacha bo‘g‘inlardan o‘tadi — bu to‘g‘ri o‘tish.',
          table: 'Jadval qatorlari — o‘zgaruvchining turli qiymatlarida o‘sha to‘g‘ri o‘tishlar.',
          links: '1-qadam. To‘g‘ri o‘tish: kirishdan funksiyagacha har bir bo‘g‘inning qiymatini hisoblaymiz.',
          tangent: '2-qadam. Teskari o‘tish: funksiyadan kirishgacha bo‘g‘inlar hosilalarini ko‘paytiramiz — kirishda hosila hosil bo‘ladi.',
          tangentFork: '2-qadam. Teskari o‘tish: har bir yo‘l bo‘ylab hosilalar ko‘paytiriladi, tarmoqlanishda hissalar qo‘shiladi.',
          table3: '3-qadam. Jadvalning har bir qatorida teskari o‘tish ayirmali hosila bilan bir xil sonni beradi.',
        },
        curve: {
          graph: 'Fazodagi egri chiziq — (x; u; f) nuqtalar. Uning soyalari: tagida — ichki bo‘g‘in u(x), devorlarda — tashqi bo‘g‘in f(u) va butun funksiya f(x).',
          table: 'Jadval nuqtalari egri chiziqda va uchala soyada.',
          links: '1-qadam. Bo‘g‘inlar — bitta egri chiziqning ikki soyasi: tagida u(x), devorda f(u).',
          tangent: '2-qadam. Egri chiziqqa urinma uchta soya tashlaydi. f(x) soyasining qiyaligi du/dx va df/du qiyaliklari ko‘paytmasiga teng — bu zanjir qoidasi.',
          table3: '3-qadam. Jadvalning har bir nuqtasida qiyaliklar ko‘paytmasi ayirmali hosilaga teng.',
        },
        surface: {
          graph: 'Sirt — ikki o‘zgaruvchili funksiyaning barcha qiymatlari. Ikkinchi o‘zgaruvchi qotirilgan: nuqta sirt kesimi bo‘ylab yuguradi.',
          table: 'Jadval nuqtalari sirt kesimida.',
          links: '1-qadam. Kesim: qolgan o‘zgaruvchilarni qotiramiz — bir o‘zgaruvchili funksiya qoladi.',
          tangent: '2-qadam. Kesimga urinma: uning qiyaligi — xususiy hosila.',
          table3: '3-qadam. Jadvalning har bir nuqtasida urinma qiyaligi ayirmali hosilaga teng.',
        },
        path: {
          graph: '(g; h; f) nuqta: x o‘zgarganda u f(g, h) sirti bo‘ylab yuguradi. Tagidagi soyasi — (g(x); h(x)) yo‘l.',
          table: 'Jadval nuqtalari sirt bo‘ylab yo‘lda.',
          links: '1-qadam. g(x) va h(x) qismlar tagida yo‘lni beradi, f(g, h) funksiya — uning ustidagi sirt.',
          tangent: '2-qadam. Yo‘lga urinma: g qismining hissasi va h qismining hissasi qo‘shiladi — qoida ikki yo‘lli zanjir qoidasi sifatida.',
          table3: '3-qadam. Jadvalning har bir nuqtasida hissalar yig‘indisi ayirmali hosilaga teng.',
        },
      },
      read: {
        chain: (lhs, terms, vals, res) => lhs + ' = ' + terms + ' = ' + vals + ' = ' + res,
        sum: (lhs, res) => lhs + ' = ' + res,
      },
    },
  };
  const S = (lang) => STR[lang] || STR.ru;

  /* ------------------------------------ общее ------------------------------------ */
  const SUPL = { u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', z: 'ᶻ', t: 'ᵗ', s: 'ˢ' };
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
  /** Формула тренажёра → короткий текст для подписи в SVG: u^2 → u², * → ·, sqrt → √, sigma → σ. */
  function pretty(s) {
    return String(s)
      .replace(/\s*\*\s*/g, ' · ')
      .replace(/\^\((-?\d+)\)|\^(\d+)/g, (_, a, b) => (a || b).split('').map((c) => SUP[c]).join(''))
      .replace(/\^([uvwxzts])(?![\w(])/g, (_, c) => SUPL[c])
      .replace(/sqrt/g, '√')
      .replace(/sigma/g, 'σ')
      .replace(/\bpi\b/g, 'π')
      .replace(/(^|[^\w.])-/g, '$1−')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function fmt(x, lang, d = 3) {
    const prev = MC.lang;
    MC.lang = lang;
    try {
      return MC.util && MC.util.fmt ? MC.util.fmt(x, d) : String(Number(x.toFixed(d)));
    } finally {
      MC.lang = prev;
    }
  }
  /** Устойчивая область значений: 3–97 % с полями (как у графиков 2D). */
  function rangeOf(vals, pad = 0.1) {
    const v = vals.filter((x) => E().finite(x)).sort((a, b) => a - b);
    if (!v.length) return null;
    let lo = v[Math.floor(v.length * 0.03)];
    let hi = v[Math.min(v.length - 1, Math.ceil(v.length * 0.97))];
    if (!(hi - lo > 1e-9)) {
      lo -= 1;
      hi += 1;
    }
    const m = (hi - lo) * pad;
    return [lo - m, hi + m];
  }
  const sweep = (p) => MC.trainerAnim.sweepOf(p);
  const at = (sw, x) => Object.assign({}, sw.fixed, { [sw.v]: x });
  /** Точка, в которой показываем обратный проход: точка задачи, иначе — ближайшее к середине место, где всё конечно. */
  function pickX(sw, ok, good) {
    if (sw.x0 !== null && ok(sw.x0)) return sw.x0;
    const [a, b] = sw.x;
    const q = b - a >= 2 ? 0.5 : 0.1;
    const cand = [0.62, 0.38, 0.75, 0.25, 0.5, 0.88, 0.12].map((t) => +(Math.round((a + (b - a) * t) / q) * q).toPrecision(6));
    // лучше точка, где производные звеньев не нули — тогда обратный проход нагляден
    return cand.find((x) => ok(x) && good(x)) ?? cand.find(ok) ?? (a + b) / 2;
  }
  /** Разбор примера на звенья или на две части (то же, что разбор решения в anim.js). */
  function structure(p, lang) {
    const T = TR();
    const fc = E().compile(p.fn.expr, p.fn.args);
    const ac = E().compile(p.answer.expr, p.fn.args);
    if (!fc.ok || !ac.ok) return null;
    const lesson = T.lessonOf(p, lang);
    const sw = sweep(p);
    if (lesson.chain) {
      const plan = T.chainPlan(p);
      const ans = T.chainAnswer(p, plan.length, lang);
      const rows = T.chainRows(p, ans.k);
      const ce = ans.chain.map((l, i) => E().compile(l.e, rows[i].vars));
      const cd = ans.chain.map((l, i) => E().compile(l.d, rows[i].vars));
      if (ce.every((q) => q.ok) && cd.every((q) => q.ok)) return { kind: 'chain', fc, ac, sw, ans, rows, ce, cd };
    }
    if (lesson.mixed) {
      let top = fc.ast;
      while (top.t === 'paren') top = top.a;
      const bare = (x) => (x.t === 'paren' ? bare(x.a) : x);
      const parts = [bare(top.a), bare(top.b)].map((a) => {
        const g = E().compile(E().toText(a), p.fn.args);
        const dd = E().diff(a, sw.v);
        const dtext = dd ? E().toText(E().simplify(dd)) : null;
        const dg = dtext ? E().compile(dtext, p.fn.args) : null;
        return g.ok && dg && dg.ok ? { g, dg, text: E().toText(a), dtext } : null;
      });
      if (parts.every(Boolean)) {
        const m = lesson.mixed;
        const op = m.op === 'mul' ? 'mul' : m.op === 'div' ? 'div' : top.t === 'sub' ? 'sub' : 'add';
        return { kind: 'mixed', fc, ac, sw, parts, op, names: m.parts.map((q) => q.name) };
      }
    }
    return { kind: 'plain', fc, ac, sw };
  }

  /* ------------------------------------ граф: данные ------------------------------------ */
  /**
   * {mode, nodes: [{id, name, show, input, col}], edges: [{from, to, label, ltext}], run(x) → {val, local, adj, ok},
   * x: точка обратного прохода, sweep, d: 'd' | '∂', fname, wrt}. run(x) — прямой и обратный проход при wrt = x.
   */
  function graphData(p, lang = 'ru') {
    const st = structure(p, lang);
    if (!st) return null;
    const { sw } = st;
    const v = sw.v;
    const d = p.fn.args.length > 1 ? '∂' : 'd';
    const f = p.fn.name;
    const nodes = [{ id: v, name: v, show: v, input: true }];
    const edges = [];
    let run;
    if (st.kind === 'chain') {
      const { rows, ans, ce, cd } = st;
      const k = ans.k;
      for (let i = k - 1; i >= 0; i--) {
        nodes.push({ id: rows[i].out, name: rows[i].out, show: pretty(ans.chain[i].e) });
        edges.push({ from: rows[i].in, to: rows[i].out, ltext: pretty(ans.chain[i].d) });
      }
      run = (x) => {
        const val = { [v]: x };
        const local = [];
        for (let i = k - 1; i >= 0; i--) {
          const sc = Object.assign({}, sw.fixed, { [rows[i].in]: val[rows[i].in] });
          if (i === k - 1) Object.assign(sc, at(sw, x));
          val[rows[i].out] = ce[i].eval(sc);
          local.push(cd[i].eval(sc));
        }
        const adj = { [f]: 1 };
        for (let j = edges.length - 1; j >= 0; j--) adj[edges[j].from] = adj[edges[j].to] * local[j];
        return { val, local, adj };
      };
    } else if (st.kind === 'mixed') {
      const [gn, hn] = st.names;
      const [P, Q] = st.parts;
      nodes.push({ id: gn, name: gn, show: pretty(P.text) }, { id: hn, name: hn, show: pretty(Q.text) });
      const sym = { mul: ' · ', div: ' / ', add: ' + ', sub: ' − ' }[st.op];
      nodes.push({ id: f, name: f, show: gn + sym + hn });
      edges.push({ from: v, to: gn, ltext: pretty(P.dtext) }, { from: v, to: hn, ltext: pretty(Q.dtext) });
      const lt = { mul: [hn, gn], div: ['1/' + hn, '−' + gn + '/' + hn + '²'], add: ['1', '1'], sub: ['1', '−1'] }[st.op];
      edges.push({ from: gn, to: f, ltext: lt[0] }, { from: hn, to: f, ltext: lt[1] });
      run = (x) => {
        const s = at(sw, x);
        const G = P.g.eval(s);
        const Hh = Q.g.eval(s);
        const F = st.op === 'mul' ? G * Hh : st.op === 'div' ? G / Hh : st.op === 'add' ? G + Hh : G - Hh;
        const lg = st.op === 'mul' ? Hh : st.op === 'div' ? 1 / Hh : 1;
        const lh = st.op === 'mul' ? G : st.op === 'div' ? -G / (Hh * Hh) : st.op === 'add' ? 1 : -1;
        const local = [P.dg.eval(s), Q.dg.eval(s), lg, lh];
        const adj = { [f]: 1, [gn]: lg, [hn]: lh };
        adj[v] = lg * local[0] + lh * local[1];
        return { val: { [v]: x, [gn]: G, [hn]: Hh, [f]: F }, local, adj };
      };
    } else {
      nodes.push({ id: f, name: f, show: pretty(p.fn.expr) });
      edges.push({ from: v, to: f, ltext: pretty(p.answer.expr) });
      run = (x) => {
        const s = at(sw, x);
        const k = st.ac.eval(s);
        return { val: { [v]: x, [f]: st.fc.eval(s) }, local: [k], adj: { [f]: 1, [v]: k } };
      };
    }
    // колонки: вход — 0, узел — на одну правее самого правого входа
    const col = { [v]: 0 };
    for (const n of nodes.slice(1)) col[n.id] = 1 + Math.max(...edges.filter((e) => e.to === n.id).map((e) => col[e.from]));
    nodes.forEach((n) => (n.col = col[n.id]));
    edges.forEach((e) => (e.label = d + e.to + '/' + d + e.from));
    const wrapped = (x) => {
      const r = run(x);
      r.ok = Object.values(r.val).every((q) => E().finite(q)) && Object.values(r.adj).every((q) => E().finite(q)) && r.local.every((q) => E().finite(q));
      return r;
    };
    const x = pickX(sw, (t) => wrapped(t).ok, (t) => wrapped(t).local.every((q) => Math.abs(q) > 1e-6));
    const fork = st.kind === 'mixed';
    return { mode: st.kind, fork, nodes, edges, run: wrapped, x, sweep: sw, d, fname: f, wrt: v, cols: 1 + Math.max(...nodes.map((n) => n.col)), answer: (t) => st.ac.eval(at(sw, t)), fn: (t) => st.fc.eval(at(sw, t)) };
  }

  /* ------------------------------------ 3D: данные ------------------------------------ */
  /**
   * surface: {kind, xv, yv, x, y, z, f2(x, y), y0, k(x) — наклон среза, fn(x)}; curve: {kind, labels, x, y, z, pts,
   * at(x) → {u, f, du, dfu, d}}; path: {kind, labels, x, y, z, surf(g, h), pts, at(x) → {g, h, f, dg, dh, fg, fh, d}}.
   * null — 3D для примера нет (одно правило без звеньев).
   */
  function spaceData(p, lang = 'ru') {
    const st = structure(p, lang);
    if (!st) return null;
    const { sw, fc, ac } = st;
    const N = 160;
    const xs = [];
    for (let i = 0; i <= N; i++) xs.push(sw.x[0] + ((sw.x[1] - sw.x[0]) * i) / N);
    if (p.fn.args.length >= 2) {
      const yv = p.fn.args.find((a) => a !== sw.v);
      const yr = p.vars.find((q) => q.name === yv) || { min: -2, max: 2 };
      const y = [yr.min, yr.max];
      const y0 = sw.fixed[yv];
      const f2 = (a, b) => fc.eval(Object.assign({}, sw.fixed, { [sw.v]: a, [yv]: b }));
      const vals = [];
      for (let j = 0; j <= 24; j++) for (let i = 0; i <= 24; i++) vals.push(f2(sw.x[0] + ((sw.x[1] - sw.x[0]) * i) / 24, y[0] + ((y[1] - y[0]) * j) / 24));
      const z = rangeOf(vals, 0.06);
      if (!z) return null;
      const others = Object.entries(sw.fixed).filter(([k]) => k !== yv);
      return {
        kind: 'surface', xv: sw.v, yv, x: sw.x.slice(), y, z, f2, y0, others,
        labels: { x: sw.v, y: yv, z: p.fn.name },
        fn: (t) => f2(t, y0), k: (t) => ac.eval(at(sw, t)),
      };
    }
    if (st.kind === 'chain' && st.ans.k >= 2) {
      const { rows, ce, cd, ans } = st;
      const k = ans.k;
      const uName = rows[0].in;
      // u = всё, что внутри внешнего звена; du/dx — произведение производных остальных звеньев
      const atX = (x) => {
        const val = { [sw.v]: x };
        const loc = [];
        for (let i = k - 1; i >= 0; i--) {
          const sc = Object.assign({}, sw.fixed, { [rows[i].in]: val[rows[i].in] });
          val[rows[i].out] = ce[i].eval(sc);
          loc[i] = cd[i].eval(sc);
        }
        const du = loc.slice(1).reduce((m, q) => m * q, 1);
        return { u: val[uName], f: val[rows[0].out], du, dfu: loc[0], d: du * loc[0] };
      };
      const pts = xs.map((x) => {
        const r = atX(x);
        return E().finite(r.u) && E().finite(r.f) ? [x, r.u, r.f] : null;
      });
      const y = rangeOf(pts.filter(Boolean).map((q) => q[1]));
      const z = rangeOf(pts.filter(Boolean).map((q) => q[2]));
      if (!y || !z) return null;
      const inside = (q) => q && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1];
      return {
        kind: 'curve', x: sw.x.slice(), y, z, labels: { x: sw.v, y: uName, z: p.fn.name },
        pts: pts.map((q) => (inside(q) ? q : null)), at: atX, uName, fname: p.fn.name, wrt: sw.v,
        fn: (t) => fc.eval(at(sw, t)), k: (t) => ac.eval(at(sw, t)),
      };
    }
    if (st.kind === 'mixed') {
      const [P, Q] = st.parts;
      const op = st.op;
      const surf = (g, h) => (op === 'mul' ? g * h : op === 'div' ? g / h : op === 'add' ? g + h : g - h);
      const atX = (x) => {
        const s = at(sw, x);
        const g = P.g.eval(s);
        const h = Q.g.eval(s);
        const dg = P.dg.eval(s);
        const dh = Q.dg.eval(s);
        const fg = op === 'mul' ? h : op === 'div' ? 1 / h : 1;
        const fh = op === 'mul' ? g : op === 'div' ? -g / (h * h) : op === 'add' ? 1 : -1;
        return { g, h, f: surf(g, h), dg, dh, fg, fh, d: fg * dg + fh * dh };
      };
      const pts = xs.map((x) => {
        const r = atX(x);
        return E().finite(r.g) && E().finite(r.h) && E().finite(r.f) ? [r.g, r.h, r.f] : null;
      });
      const ok = pts.filter(Boolean);
      const x = rangeOf(ok.map((q) => q[0]), 0.18);
      const y = rangeOf(ok.map((q) => q[1]), 0.18);
      if (!x || !y) return null;
      const vals = [];
      for (let j = 0; j <= 20; j++) for (let i = 0; i <= 20; i++) vals.push(surf(x[0] + ((x[1] - x[0]) * i) / 20, y[0] + ((y[1] - y[0]) * j) / 20));
      const z = rangeOf(vals.concat(ok.map((q) => q[2])), 0.06);
      if (!z) return null;
      const [gn, hn] = st.names;
      return {
        kind: 'path', x, y, z, surf, op, pts, at: atX, gn, hn, labels: { x: gn, y: hn, z: p.fn.name }, wrt: sw.v, fname: p.fn.name,
        fn: (t) => fc.eval(at(sw, t)), k: (t) => ac.eval(at(sw, t)),
      };
    }
    return null;
  }

  /* ------------------------------------ граф: рисунок ------------------------------------ */
  /**
   * Рисунок графа в host. draw(state): state = {x, fwd: 0…1 — доля прямого прохода, bwd: 0…1 — доля обратного}.
   * Возвращает {draw, read(state) → строка с $…$ для подписи под рисунком}.
   */
  function graphPicture(host, G, o) {
    const L = S(o.lang);
    const W = Math.max(280, o.width);
    const svg = SV('svg', { class: 'pl gr tr-gr', role: 'img', 'aria-label': L.graphAria, preserveAspectRatio: 'xMidYMid meet' });
    host.appendChild(H('div', { class: 'p3-graph tr-gr-wrap' }, svg));
    const nh = 70;
    const m = 12;
    const cols = G.cols;
    const inCol = (c) => G.nodes.filter((n) => n.col === c);
    const rows = Math.max(...Array.from({ length: cols }, (_, c) => inCol(c).length));
    G.nodes.forEach((n) => {
      const len = Math.max(n.show.length, (n.input ? L.input : n.name + ' =').length, 12);
      n.W = Math.round(Math.min(220, Math.max(88, 7.2 * len + 20)));
      n.H = nh;
    });
    const colW = Array.from({ length: cols }, (_, c) => Math.max(...inCol(c).map((n) => n.W)));
    const lab = Math.max(104, ...G.edges.map((e) => 6.4 * Math.max(e.label.length, e.ltext.length + 2, 8) + 8));
    const need = 2 * m + colW.reduce((s, w) => s + w, 0) + lab * (cols - 1);
    const vert = need > W * 1.15; // чуть шире — уменьшим рисунок, а не повернём граф
    let Wg;
    let Hg;
    if (!vert) {
      Wg = Math.max(W, Math.ceil(need));
      const gap = Math.max(lab, (Wg - 2 * m - colW.reduce((s, w) => s + w, 0)) / Math.max(1, cols - 1));
      Hg = 40 + rows * 112;
      let X = m;
      for (let c = 0; c < cols; c++) {
        const list = inCol(c);
        list.forEach((n, i) => {
          n.X = X + (colW[c] - n.W) / 2;
          n.Y = ((i + 1) * Hg) / (list.length + 1) - nh / 2;
        });
        X += colW[c] + gap;
      }
    } else {
      Wg = W;
      const pitch = nh + 46;
      Hg = 2 * m + nh + pitch * (cols - 1);
      for (let c = 0; c < cols; c++) {
        const list = inCol(c);
        list.forEach((n, i) => {
          const cell = (W - 2 * m) / list.length;
          n.W = Math.min(n.W, cell - 8);
          n.X = m + i * cell + (cell - n.W) / 2;
          n.Y = m + c * pitch;
        });
      }
    }
    svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
    const by = {};
    G.nodes.forEach((n) => (by[n.id] = n));
    const r2 = (x) => Math.round(x * 10) / 10;
    const f = (x) => (E().finite(x) ? fmt(x, o.lang, 3) : '—');

    function draw(s) {
      const R = G.run(s.x);
      svg.replaceChildren();
      const fwdCols = s.fwd * cols; // узлы с col ≤ fwdCols уже посчитаны
      const showVal = (n) => n.input || n.col <= fwdCols + 1e-9;
      const bwdCols = s.bwd * cols; // производные видны у узлов с col ≥ cols − 1 − bwdCols
      const showAdj = (n) => s.bwd > 0 && n.col >= cols - 1 - bwdCols - 1e-9;
      for (const e of G.edges) {
        const a = by[e.from];
        const n = by[e.to];
        let A;
        let B;
        let c1;
        let c2;
        if (vert) {
          A = [a.X + a.W / 2, a.Y + a.H];
          B = [n.X + n.W / 2, n.Y];
          c1 = [A[0], (A[1] + B[1]) / 2];
          c2 = [B[0], (A[1] + B[1]) / 2];
        } else {
          A = [a.X + a.W, a.Y + a.H / 2];
          B = [n.X, n.Y + n.H / 2];
          c1 = [(A[0] + B[0]) / 2, A[1]];
          c2 = [(A[0] + B[0]) / 2, B[1]];
        }
        const back = showAdj(n);
        const head = vert
          ? 'M' + r2(B[0] - 4.5) + ' ' + r2(B[1] - 8) + 'L' + r2(B[0]) + ' ' + r2(B[1]) + 'L' + r2(B[0] + 4.5) + ' ' + r2(B[1] - 8)
          : 'M' + r2(B[0] - 8) + ' ' + r2(B[1] - 4.5) + 'L' + r2(B[0]) + ' ' + r2(B[1]) + 'L' + r2(B[0] - 8) + ' ' + r2(B[1] + 4.5);
        const d = 'M' + r2(A[0]) + ' ' + r2(A[1]) + 'C' + r2(c1[0]) + ' ' + r2(c1[1]) + ' ' + r2(c2[0]) + ' ' + r2(c2[1]) + ' ' + r2(B[0]) + ' ' + r2(B[1]) + head;
        svg.appendChild(SV('path', { class: 'gedge' + (showVal(n) ? ' on' : '') + (back ? ' back' : ''), d }));
        if (back) {
          const i = G.edges.indexOf(e);
          const mx = (A[0] + 3 * c1[0] + 3 * c2[0] + B[0]) / 8;
          const my = (A[1] + 3 * c1[1] + 3 * c2[1] + B[1]) / 8;
          const num = f(R.local[i]);
          let l2 = '= ' + (e.ltext === num ? num : e.ltext + ' = ' + num);
          let lx = mx;
          let ly;
          let anchor = null;
          if (vert) {
            // подпись — снаружи: ребро в левой половине — слева, иначе справа; длинная — только число
            const left = mx < W / 2 - 4;
            lx = left ? mx - 10 : mx + 10;
            anchor = left ? 'end' : 'start';
            const room = left ? lx - 4 : W - lx - 4;
            if (l2.length * 6.4 > room) l2 = '= ' + num;
            ly = my + 6;
          } else if (Math.abs(B[1] - A[1]) < 2) ly = A[1] - a.H / 2 - 5;
          else {
            // подпись — снаружи развилки: со стороны узла, который не общий для двух рёбер
            const fork = G.edges.filter((q) => q.from === e.from).length > 1;
            const up = fork ? B[1] < A[1] : A[1] < B[1];
            ly = up ? my - 12 : my + 24;
          }
          const t = SV('text', { class: 'glabel', x: r2(lx), y: r2(ly - 13) });
          if (anchor) t.style.textAnchor = anchor;
          t.append(SV('tspan', { x: r2(lx), dy: 0 }, e.label), SV('tspan', { x: r2(lx), dy: 13 }, l2));
          svg.appendChild(t);
        }
      }
      for (const n of G.nodes) {
        const done = s.bwd >= 1 && n.input;
        const g = SV('g', { class: 'gnode' + (showVal(n) ? ' on' : '') + (n.id === G.fname ? ' f' : '') + (done ? ' hx' : '') });
        g.appendChild(SV('rect', { x: r2(n.X), y: r2(n.Y), width: r2(n.W), height: n.H, rx: 4 }));
        const cx = n.X + n.W / 2;
        const line = (dy, cls, str) => g.appendChild(SV('text', { class: cls, x: r2(cx), y: r2(n.Y + dy) }, str));
        line(14, 'gname', n.input ? L.input : n.name + ' =');
        line(33, 'gshow', n.show);
        line(49, 'gval', showVal(n) ? '= ' + f(R.val[n.id]) : '…');
        if (showAdj(n)) line(64, 'gadj', G.d + G.fname + '/' + G.d + n.id + ' = ' + f(R.adj[n.id]));
        svg.appendChild(g);
      }
    }
    /** Подпись: f′ на входе — произведение (или сумма произведений) производных по рёбрам. */
    function read(s) {
      if (s.bwd < 1) return '';
      const R = G.run(s.x);
      const v = G.wrt;
      const lhs = G.d + G.fname + '/' + G.d + v;
      const tx = (str) => '\\text{' + str.replace(/[{}\\]/g, '') + '}';
      const paths = [];
      // пути от входа до функции (в графе тренажёра их один или два)
      const walk = (id, acc) => {
        const outs = G.edges.map((e, i) => [e, i]).filter(([e]) => e.from === id);
        if (!outs.length) return paths.push(acc);
        outs.forEach(([e, i]) => walk(e.to, acc.concat([i])));
      };
      walk(v, []);
      const termTex = paths.map((pth) => pth.slice().reverse().map((i) => tx(G.edges[i].label)).join(' \\cdot ')).join(' + ');
      const fac = (x) => (x < 0 ? '(' + tx(f(x)) + ')' : tx(f(x)));
      const numTex = paths.map((pth) => pth.slice().reverse().map((i) => fac(R.local[i])).join(' \\cdot ')).join(' + ');
      return '$' + tx(lhs) + ' = ' + termTex + ' = ' + numTex + ' = ' + tx(f(R.adj[v])) + '$';
    }
    return { draw, read };
  }

  /* ------------------------------------ 3D: рисунок ------------------------------------ */
  /**
   * Рисунок в пространстве (MC.Plot3D) в host. draw(state): state = {x — текущая точка или null, traced — до какого x
   * нарисована кривая (null — вся), dots: [x], tangent: bool}. onview — перерисовать текущий кадр после поворота.
   */
  function spacePicture(host, D, o) {
    const L = S(o.lang);
    const P3 = MC.Plot3D;
    const w = Math.max(280, o.width);
    const h = Math.round(Math.min(420, Math.max(300, w * 0.66)));
    const v = new P3(host, { width: w, height: h, x: D.x, y: D.y, z: D.z, labels: D.labels, label: L.space, zScale: 0.6, onview: () => o.repaint() });
    host.appendChild(H('p', { class: 'p3-hint' }, L.rotate));
    if (D.kind === 'surface') v.setSurface(D.f2, { n: w < 480 ? 20 : 26 });
    if (D.kind === 'path') v.setSurface(D.surf, { n: w < 480 ? 18 : 22 });
    const inZ = (z) => z >= D.z[0] && z <= D.z[1];
    const inB = (q) => q && q[0] >= D.x[0] && q[0] <= D.x[1] && q[1] >= D.y[0] && q[1] <= D.y[1] && inZ(q[2]);
    const segs = (pts) => {
      const out = [];
      let cur = [];
      for (const q of pts) {
        if (inB(q)) cur.push(q);
        else if (cur.length) {
          out.push(cur);
          cur = [];
        }
      }
      if (cur.length) out.push(cur);
      return out.filter((s) => s.length > 1);
    };
    // дальние стенки коробки: на них — тени кривой
    const far = () => {
      const zm = (D.z[0] + D.z[1]) / 2;
      const xm = (D.x[0] + D.x[1]) / 2;
      const ym = (D.y[0] + D.y[1]) / 2;
      const yw = v.proj(xm, D.y[0], zm)[2] > v.proj(xm, D.y[1], zm)[2] ? D.y[0] : D.y[1];
      const xw = v.proj(D.x[0], ym, zm)[2] > v.proj(D.x[1], ym, zm)[2] ? D.x[0] : D.x[1];
      return { xw, yw };
    };
    const xsOf = (to) => {
      const n = 140;
      const out = [];
      const a = o.sweep.x[0];
      const b = to === null ? o.sweep.x[1] : to;
      for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n);
      return out;
    };

    function draw(s) {
      v.begin();
      const W2 = far();
      if (D.kind === 'surface') {
        const y0 = D.y0;
        const slice = xsOf(s.traced).map((x) => [x, y0, D.f2(x, y0)]);
        for (const sg of segs(slice)) v.line3(sg, 'curve thick accent', { bias: 0.06 });
        v.floorPath([[[D.x[0], y0], [D.x[1], y0]]], 'curve thin dash accent');
        (s.dots || []).forEach((x) => {
          const z = D.f2(x, y0);
          if (inZ(z)) v.dot3(x, y0, z, 'faint', 3.5);
        });
        if (s.x !== null) {
          const z = D.f2(s.x, y0);
          if (inZ(z)) {
            v.line3([[s.x, y0, D.z[0]], [s.x, y0, z]], 'guide', { bias: 0 });
            v.floorDot(s.x, y0, 'accent');
            if (s.tangent) {
              const k = D.k(s.x);
              const hx = (D.x[1] - D.x[0]) * 0.2;
              v.line3([[s.x - hx, y0, z - k * hx], [s.x + hx, y0, z + k * hx]].map((q) => [q[0], q[1], Math.max(D.z[0], Math.min(D.z[1], q[2]))]), 'curve warm', { bias: 0.12 });
            }
            v.dot3(s.x, y0, z, s.tangent ? 'warm' : 'accent', 5.5, { bias: 0.15 });
          }
        }
      } else {
        // кривая (curve) или путь по поверхности (path): точки [X, Y, Z] по x
        const pt = (x) => {
          const r = D.at(x);
          return D.kind === 'curve' ? [x, r.u, r.f] : [r.g, r.h, r.f];
        };
        const pts = s.traced === null && D.pts ? D.pts : xsOf(s.traced).map(pt);
        const shadows = D.kind === 'curve';
        for (const sg of segs(pts)) {
          if (shadows) {
            v.floorPath([sg.map((q) => [q[0], q[1]])], 'curve accent');
            v.line3(sg.map((q) => [q[0], W2.yw, q[2]]), 'curve', { bias: 0 });
            v.line3(sg.map((q) => [W2.xw, q[1], q[2]]), 'curve teal', { bias: 0 });
          } else v.floorPath([sg.map((q) => [q[0], q[1]])], 'curve thin dash accent');
          v.line3(sg, 'curve thick warm', { bias: D.kind === 'path' ? 0.08 : 0.02 });
        }
        (s.dots || []).forEach((x) => {
          const q = pt(x);
          if (inB(q)) v.dot3(q[0], q[1], q[2], 'faint', 3.5);
        });
        if (s.x !== null) {
          const q = pt(s.x);
          if (inB(q)) {
            const r = D.at(s.x);
            if (shadows) {
              v.line3([[q[0], q[1], D.z[0]], q], 'guide', { bias: 0 });
              v.line3([q, [q[0], W2.yw, q[2]]], 'guide', { bias: 0 });
              v.line3([q, [W2.xw, q[1], q[2]]], 'guide', { bias: 0 });
              v.floorDot(q[0], q[1], 'accent');
              v.dot3(q[0], W2.yw, q[2], '', 4, { bias: 0 });
              v.dot3(W2.xw, q[1], q[2], 'teal', 4, { bias: 0 });
            } else {
              v.line3([[q[0], q[1], D.z[0]], q], 'guide', { bias: 0 });
              v.floorDot(q[0], q[1], 'accent');
            }
            if (s.tangent) {
              // касательный вектор: (1, du/dx, f′) у кривой, (g′, h′, f′) у пути
              const t = shadows ? [1, r.du, r.d] : [r.dg, r.dh, r.d];
              const sc = [(D.x[1] - D.x[0]), (D.y[1] - D.y[0]), (D.z[1] - D.z[0])];
              const len = Math.hypot(t[0] / sc[0], t[1] / sc[1], t[2] / sc[2]) || 1;
              const k = 0.2 / len;
              const tip = [q[0] + t[0] * k, q[1] + t[1] * k, q[2] + t[2] * k];
              const cl = (p) => [Math.max(D.x[0], Math.min(D.x[1], p[0])), Math.max(D.y[0], Math.min(D.y[1], p[1])), Math.max(D.z[0], Math.min(D.z[1], p[2]))];
              v.arrow3(q, cl(tip), 'warm', { sorted: true, bias: 0.2 });
              if (shadows) {
                v.floorArrow(q[0], q[1], cl(tip)[0], cl(tip)[1], 'accent');
                v.arrow3([q[0], W2.yw, q[2]], cl([tip[0], W2.yw, tip[2]]), 'ink', { sorted: true, bias: 0 });
                v.arrow3([W2.xw, q[1], q[2]], cl([W2.xw, tip[1], tip[2]]), 'teal', { sorted: true, bias: 0 });
              } else v.floorArrow(q[0], q[1], cl(tip)[0], cl(tip)[1], 'accent');
            }
            v.dot3(q[0], q[1], q[2], s.tangent ? 'warm' : 'ink', 5.5, { bias: 0.2 });
          }
        }
      }
      v.render();
    }
    const tx = (str) => '\\text{' + String(str).replace(/[{}\\]/g, '') + '}';
    function read(s) {
      if (s.x === null) return '';
      const f = (x) => fmt(x, o.lang, 3);
      const xv = o.sweep.v;
      if (D.kind === 'surface') {
        const z = D.f2(s.x, D.y0);
        const k = D.k(s.x);
        if (!E().finite(z)) return '';
        return '$' + xv + ' = ' + tx(f(s.x)) + ',\\; ' + D.labels.z + ' = ' + tx(f(z)) + (s.tangent && E().finite(k) ? ',\\; \\partial ' + D.labels.z + '/\\partial ' + xv + ' = ' + tx(f(k)) : '') + '$';
      }
      const r = D.at(s.x);
      if (!E().finite(r.f)) return '';
      if (D.kind === 'curve') {
        const u = D.uName;
        const F = D.fname;
        const head = '$' + xv + ' = ' + tx(f(s.x)) + ',\\; ' + u + ' = ' + tx(f(r.u)) + ',\\; ' + F + ' = ' + tx(f(r.f)) + '$';
        if (!s.tangent) return head;
        const fac = (x) => (x < 0 ? '(' + tx(f(x)) + ')' : tx(f(x)));
        return head + '; $\\dfrac{d' + F + '}{d' + xv + '} = \\dfrac{d' + F + '}{d' + u + '}\\cdot\\dfrac{d' + u + '}{d' + xv + '} = ' + fac(r.dfu) + '\\cdot' + fac(r.du) + ' = ' + tx(f(r.d)) + '$';
      }
      const fac = (x) => (x < 0 ? '(' + tx(f(x)) + ')' : tx(f(x)));
      const head = '$' + xv + ' = ' + tx(f(s.x)) + ',\\; ' + D.gn + ' = ' + tx(f(r.g)) + ',\\; ' + D.hn + ' = ' + tx(f(r.h)) + '$';
      if (!s.tangent) return head;
      const F = D.fname;
      return head + '; $' + F + "' = \\dfrac{\\partial " + F + '}{\\partial ' + D.gn + '}\\,' + D.gn + "' + \\dfrac{\\partial " + F + '}{\\partial ' + D.hn + '}\\,' + D.hn + "' = " +
        fac(r.fg) + '\\cdot' + fac(r.dg) + ' + ' + fac(r.fh) + '\\cdot' + fac(r.dh) + ' = ' + tx(f(r.d)) + '$';
    }
    return { draw, read };
  }

  MC.trainerAnimViews = { STR, pretty, rangeOf, graphData, spaceData, graphPicture, spacePicture };
})(typeof window !== 'undefined' ? window : globalThis);
