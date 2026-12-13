/* =====================================================================================
 * Рисунок задачи тренажёра «Обратное распространение ошибки» (MC.bpViews): что ученик посчитал, сразу видно.
 *
 *   Граф — вычислительный граф (граф, проверка градиента, нейрон) или схема слоя и сети: значения узлов появляются
 *          после прямого прохода, сопряжённые и местные производные на рёбрах — по мере обратного прохода;
 *   2D   — срез функции по одному входу или параметру с касательной, наклон которой — найденная частная производная
 *          (граф, сеть); линии уровня L(w, b) и путь обучения (нейрон); матрица W̄ = z̄xᵀ (слой); прямые с наклоном
 *          градиента коллеги и центральной разности (проверка градиента);
 *   3D   — поверхность по двум входам или параметрам (MC.Plot3D), точка и направление градиента; у нейрона — путь.
 * Проигрыватель (MC.anim.timeline) проходит решённые шаги с пояснениями explain. Нерешённое на рисунке не показано.
 * Чистые функции (opened, viewsOf, stagesOf, pick3d) — MC.bpViews._pure, тест bptrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const P = () => MC.bpTrainer._pure;
  const BP = () => MC.backprop;
  const H = (...a) => MC.h(...a);
  const SV = (...a) => MC.svg(...a);

  const STR = {
    ru: {
      kicker: 'Рисунок',
      titles: { graph: 'Граф вычислений', neuron: 'Обучение нейрона', layer: 'Линейный слой', mlp: 'Сеть из двух слоёв', gradcheck: 'Проверка градиента' },
      views: { graph: 'Граф', '2d': '2D', '3d': '3D', tape: 'Лента' }, tapeHead: ['Величина', 'Значение', 'Как считается'], tapeStep: (n, t) => 'Шаг ' + n + '. ' + t, tapeExtra: 'сверх условия', tapeAria: 'Лента вычислений: все величины задачи по шагам', viewAria: 'Вид рисунка', no3d: '3D — для функции хотя бы двух входов', no3dLayer: 'У слоя нет одной поверхности: смотрите граф и матрицу',
      input: 'вход', stage: (n) => 'Шаг ' + n, wait: 'Решите первый шаг — числа появятся на рисунке.',
      along: 'Срез по', param: 'Параметр', iter: (t) => 'шаг обучения ' + t,
      rotate: 'Поверните рисунок мышью или пальцем; двойной щелчок — исходный вид.',
      legend: {
        curve: 'срез функции, остальные входы закреплены', tan: 'касательная: наклон — найденная частная производная', grad: 'антиградиент $-\\eta\\nabla L$',
        path: 'путь обучения', colleague: 'наклон $g$ коллеги', diff: 'наклон $\\hat g$ центральной разности', fall: 'направление быстрейшего роста',
        pos: 'положительный вклад', neg: 'отрицательный вклад',
      },
      ro: { f: 'значение', d: 'производная', t: 'шаг $t$', w: '$w$', b: '$b$', L: 'потери $L$', g: '$g$ коллеги', gh: '$\\hat g$', r: '$r$' },
      matrix: (lab) => 'Матрица ' + lab + ': строка — нейрон, столбец — вход', xbar: 'градиент по входу',
      aria: { graph: 'Граф вычислений задачи: узлы, значения и сопряжённые', net: 'Схема слоя или сети: нейроны, веса и ошибки', plot: 'Срез функции и касательная', map: 'Линии уровня потерь и путь обучения', mat: 'Матрица градиента весов', space: 'Поверхность функции; рисунок можно вращать' },
    },
    en: {
      kicker: 'Figure',
      titles: { graph: 'Computational graph', neuron: 'Training a neuron', layer: 'Linear layer', mlp: 'Two-layer network', gradcheck: 'Gradient check' },
      views: { graph: 'Graph', '2d': '2D', '3d': '3D', tape: 'Tape' }, tapeHead: ['Quantity', 'Value', 'How it is computed'], tapeStep: (n, t) => 'Step ' + n + '. ' + t, tapeExtra: 'beyond the problem', tapeAria: 'Computation tape: all quantities of the problem by step', viewAria: 'Figure view', no3d: '3D needs a function of at least two inputs', no3dLayer: 'A layer has no single surface: see the graph and the matrix',
      input: 'input', stage: (n) => 'Step ' + n, wait: 'Solve the first step — the numbers will appear in the figure.',
      along: 'Slice along', param: 'Parameter', iter: (t) => 'training step ' + t,
      rotate: 'Rotate the figure with the mouse or a finger; double click restores the view.',
      legend: {
        curve: 'a slice of the function, other inputs fixed', tan: 'tangent: its slope is the partial derivative you found', grad: 'anti-gradient $-\\eta\\nabla L$',
        path: 'training path', colleague: 'the colleague’s slope $g$', diff: 'the slope $\\hat g$ of the central difference', fall: 'direction of steepest ascent',
        pos: 'positive contribution', neg: 'negative contribution',
      },
      ro: { f: 'value', d: 'derivative', t: 'step $t$', w: '$w$', b: '$b$', L: 'loss $L$', g: 'colleague’s $g$', gh: '$\\hat g$', r: '$r$' },
      matrix: (lab) => 'Matrix ' + lab + ': a row is a neuron, a column is an input', xbar: 'gradient with respect to the input',
      aria: { graph: 'The computational graph of the problem: nodes, values and adjoints', net: 'The diagram of the layer or network: neurons, weights and errors', plot: 'A slice of the function and the tangent', map: 'Loss level curves and the training path', mat: 'The weight gradient matrix', space: 'The surface of the function; the figure can be rotated' },
    },
    uz: {
      kicker: 'Rasm',
      titles: { graph: 'Hisoblash grafi', neuron: 'Neyronni o‘qitish', layer: 'Chiziqli qatlam', mlp: 'Ikki qatlamli tarmoq', gradcheck: 'Gradiyentni tekshirish' },
      views: { graph: 'Graf', '2d': '2D', '3d': '3D', tape: 'Lenta' }, tapeHead: ['Kattalik', 'Qiymat', 'Qanday hisoblanadi'], tapeStep: (n, t) => n + '-qadam. ' + t, tapeExtra: 'shartdan tashqari', tapeAria: 'Hisoblash lentasi: masalaning barcha kattaliklari qadamlar bo‘yicha', viewAria: 'Rasm ko‘rinishi', no3d: '3D — kamida ikki kirishli funksiya uchun', no3dLayer: 'Qatlamda bitta sirt yo‘q: graf va matritsaga qarang',
      input: 'kirish', stage: (n) => n + '-qadam', wait: 'Birinchi qadamni yeching — sonlar rasmda paydo bo‘ladi.',
      along: 'Kesim:', param: 'Parametr', iter: (t) => t + '-o‘qitish qadami',
      rotate: 'Rasmni sichqoncha yoki barmoq bilan aylantiring; ikki marta bosish — dastlabki ko‘rinish.',
      legend: {
        curve: 'funksiya kesimi, qolgan kirishlar mahkamlangan', tan: 'urinma: qiyaligi — topilgan xususiy hosila', grad: 'antigradiyent $-\\eta\\nabla L$',
        path: 'o‘qitish yo‘li', colleague: 'hamkasbning $g$ qiyaligi', diff: 'markaziy ayirmaning $\\hat g$ qiyaligi', fall: 'eng tez o‘sish yo‘nalishi',
        pos: 'musbat hissa', neg: 'manfiy hissa',
      },
      ro: { f: 'qiymat', d: 'hosila', t: '$t$ qadam', w: '$w$', b: '$b$', L: 'yo‘qotish $L$', g: 'hamkasbning $g$', gh: '$\\hat g$', r: '$r$' },
      matrix: (lab) => lab + ' matritsa: satr — neyron, ustun — kirish', xbar: 'kirish bo‘yicha gradiyent',
      aria: { graph: 'Masalaning hisoblash grafi: tugunlar, qiymatlar va qo‘shmalar', net: 'Qatlam yoki tarmoq sxemasi: neyronlar, og‘irliklar va xatolar', plot: 'Funksiya kesimi va urinma', map: 'Yo‘qotish sath chiziqlari va o‘qitish yo‘li', mat: 'Og‘irliklar gradiyenti matritsasi', space: 'Funksiya sirti; rasmni aylantirish mumkin' },
    },
  };
  const S = (lang) => STR[lang] || STR.ru;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  const widthOf = (el) => clamp(Math.round((el && el.clientWidth) || 640), 300, 720);
  const reduceMotion = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bar = (s) => s + '̄';
  const SUBD = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((c) => SUBD[+c] || c).join('');
  /** Имя параметра сети для подписи: W1_21 → W¹₂₁, b2_1 → b²₁. */
  const pname = (k) => k.replace(/^([Wb])(\d)_(\d+)$/, (m0, a, l, ij) => a + (l === '1' ? '¹' : '²') + sub(ij));

  /* =================================================================================
   * Чистые функции
   * ================================================================================= */
  /** Решённые (или показанные) шаги задачи в порядке плана. */
  function opened(p, mode = 'guided') {
    const ok = (p.st && p.st.ok) || {};
    const keys = P().plan(p, mode, 'ru').map((s) => s.key);
    const done = keys.filter((k) => ok[k] === 1 || ok[k] === 2);
    return { keys, done, has: (k) => done.includes(k) };
  }
  /** Какие виды есть у задачи: 3D — у функции хотя бы двух входов, у нейрона и сети. */
  function viewsOf(p) {
    const has3 = p.kind === 'neuron' || p.kind === 'mlp' || ((p.kind === 'graph' || p.kind === 'gradcheck') && p.graph.inputs.length >= 2);
    return { graph: true, '2d': true, '3d': has3, tape: true };
  }
  /** Два входа для поверхности: у проверки — параметр и ещё один, у графа — два с наибольшим |сопряжённым|. */
  function pick3d(p) {
    const D = P().data(p);
    const ins = D.G.inputs;
    if (p.kind === 'gradcheck') {
      const other = ins.filter((n) => n.id !== p.check.param).sort((a, b) => Math.abs(b.adj) - Math.abs(a.adj))[0];
      return [p.check.param, other.id];
    }
    return ins.slice().sort((a, b) => Math.abs(b.adj) - Math.abs(a.adj) || ins.indexOf(a) - ins.indexOf(b)).slice(0, 2).map((n) => n.id).sort((a, b) => ins.findIndex((n) => n.id === a) - ins.findIndex((n) => n.id === b));
  }
  /** Шаги проигрывателя: решённые шаги с пояснением. */
  function stagesOf(p, mode = 'guided', lang = 'ru') {
    const L = S(lang);
    const op = opened(p, mode);
    return op.done.map((k) => ({ key: k, label: L.stage(op.keys.indexOf(k) + 1), dur: 1.6, detail: P().explain(p, k, lang) || '' }));
  }
  /** Параметры сети по порядку: [{key, l, i, j}] (j = −1 — сдвиг). */
  function mlpParams(p) {
    const m = p.mlp;
    const out = [];
    [m.W1, m.W2].forEach((W, l) => {
      W.forEach((row, i) => row.forEach((_, j) => out.push({ key: 'W' + (l + 1) + '_' + (i + 1) + (j + 1), l, i, j })));
      W.forEach((_, i) => out.push({ key: 'b' + (l + 1) + '_' + (i + 1), l, i, j: -1 }));
    });
    return out;
  }

  /* =================================================================================
   * Рисунок
   * ================================================================================= */
  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const L = S(lang);
    const pure = P();
    const D = pure.data(p);
    if (!D || !MC.Plot) return null;
    const mode = o.mode || 'guided';
    const fmt = (x, d = 3) => pure.num(x, lang, d);
    let op = opened(p, mode);
    const avail = viewsOf(p);
    let view = MC.storage ? MC.storage.get('bp-view', 'graph') : 'graph';
    if (!avail[view] || (view === '3d' && !MC.Plot3D)) view = 'graph';
    const frame = { key: null, e: 1 };
    // срез 2D: вход графа или параметр сети
    let along = null;
    if (p.kind === 'graph') along = D.G.inputs.slice().sort((a, b) => Math.abs(b.adj) - Math.abs(a.adj))[0].id;
    if (p.kind === 'gradcheck') along = p.check.param;
    if (p.kind === 'mlp') {
      const g = D.it[0].bw;
      along = mlpParams(p).map((q) => ({ q, v: Math.abs(q.j < 0 ? g.db[q.l][q.i] : g.dW[q.l][q.i][q.j]) })).sort((a, b) => b.v - a.v)[0].q.key;
    }

    const el = H('div', { class: 'gd-fig bp-fig figure' });
    host.appendChild(el);
    const fig = MC.fig.shell(el, { kicker: L.kicker, title: L.titles[p.kind] });
    const vb = {};
    const views = H('div', { class: 'tr-tabs gd-views', role: 'group', 'aria-label': L.viewAria });
    for (const k of ['graph', '2d', '3d', 'tape']) {
      const off = !avail[k] || (k === '3d' && !MC.Plot3D);
      const b = H('button', { type: 'button', class: 'tr-tab', 'data-view': k, 'aria-pressed': String(k === view), disabled: off ? true : null, title: off ? (p.kind === 'layer' ? L.no3dLayer : L.no3d) : null }, L.views[k]);
      b.addEventListener('click', () => {
        if (view === k) return;
        view = k;
        if (MC.storage) MC.storage.set('bp-view', k);
        Object.entries(vb).forEach(([kk, bb]) => bb.setAttribute('aria-pressed', String(kk === view)));
        build();
        paint();
      });
      vb[k] = b;
      views.appendChild(b);
    }
    fig.head.insertBefore(views, fig.head.querySelector('.fs-btn, button') || null);
    const pickBox = H('div', { class: 'bp-pick' });
    const mainBox = H('div', { class: 'gd-main' });
    const legend = H('div', { class: 'gd-legend' });
    const wait = H('p', { class: 'gd-wait' });
    fig.plot.append(pickBox, mainBox, legend, wait);
    let W = widthOf(host);
    let main = null;

    const tl = MC.anim.timeline({
      host: el,
      stages: stagesOf(p, mode, lang),
      autoplay: false,
      paint: (s) => {
        frame.key = s.key;
        frame.e = s.done ? 1 : s.e;
        paint();
      },
    });
    fig.controls.append(tl.el);
    tl.el.hidden = !op.done.length;
    const roItems = p.kind === 'gradcheck' ? ['g', 'gh', 'r'] : p.kind === 'neuron' ? ['t', 'w', 'b', 'L'] : p.kind === 'mlp' ? ['t', 'L', 'd'] : p.kind === 'graph' ? ['f', 'd'] : [];
    const ro = roItems.length ? MC.fig.readout(fig.readout, roItems.map((k) => ({ key: k, label: L.ro[k] }))) : null;

    /** Видимые шаги: при проигрывании — до текущего включительно (текущий — на доле e). */
    function seen() {
      const done = op.done;
      const at = frame.key ? done.indexOf(frame.key) : -1;
      const list = at >= 0 ? done.slice(0, at + 1) : done;
      const e = at >= 0 ? frame.e : 1;
      return { has: (k) => list.includes(k), cur: at >= 0 ? frame.key : null, e, list };
    }
    /** Последняя итерация обучения, до которой дошло решение (нейрон, сеть). */
    function iterOf(sn) {
      let t = 0;
      for (const k of sn.list) {
        const m = /^(?:fw|bw|up|out|g2|d1|g1)(\d+)$/.exec(k);
        if (m) t = Math.max(t, +m[1] + (/^up/.test(k) ? 1 : 0));
      }
      const max = p.kind === 'neuron' ? D.it.length - 1 : p.kind === 'mlp' ? D.it.length - 1 : 0;
      return Math.min(t, max);
    }
    const setLegend = (items) => legend.replaceChildren(...items.map(([cls, text]) => H('span', { class: 'gd-lg ' + cls }, H('i', { 'aria-hidden': 'true' }), MC.fig.rich(text))));

    /* ------------------------------ построение ------------------------------ */
    function build() {
      W = widthOf(host);
      mainBox.replaceChildren();
      pickBox.replaceChildren();
      main = null;
      const narrow = W < 520;
      if (view === 'graph') {
        if (p.kind === 'layer' || p.kind === 'mlp') {
          main = { net: true, svg: SV('svg', { class: 'pl gr bp-net', role: 'img', 'aria-label': L.aria.net, preserveAspectRatio: 'xMidYMid meet' }) };
          mainBox.append(H('div', { class: 'p3-graph' }, main.svg));
        } else {
          main = MC.bpui.graphPicture(mainBox, L.aria.graph);
          main.graph = true;
        }
      } else if (view === 'tape') {
        main = { tape: true, box: H('div', { class: 'bp-tape', role: 'region', 'aria-label': L.tapeAria, tabindex: '0' }), sig: null };
        mainBox.append(main.box);
      } else if (view === '3d') {
        main = build3d(narrow);
        mainBox.append(H('p', { class: 'p3-hint' }, L.rotate));
      } else if (p.kind === 'layer') {
        main = { mat: true, svg: SV('svg', { class: 'pl bp-mat', role: 'img', 'aria-label': L.aria.mat, preserveAspectRatio: 'xMidYMid meet' }) };
        mainBox.append(main.svg);
      } else if (p.kind === 'neuron') {
        main = buildMap(narrow);
      } else {
        main = buildSlice(narrow);
      }
      buildPick();
    }
    /** Переключатель среза: вход графа или параметр сети. */
    function buildPick() {
      pickBox.hidden = true;
      if (view !== '2d' || !(p.kind === 'graph' || p.kind === 'mlp')) return;
      const opts = p.kind === 'graph' ? D.G.inputs.map((n) => ({ value: n.id, label: n.id })) : mlpParams(p).map((q) => ({ value: q.key, label: pname(q.key) }));
      const seg = MC.fig.seg(opts, along, (v) => {
        along = v;
        build();
        paint();
      }, p.kind === 'graph' ? L.along : L.param);
      pickBox.append(H('span', { class: 'tr-label' }, p.kind === 'graph' ? L.along : L.param), seg.el);
      pickBox.hidden = false;
    }

    /* ---------- функция среза: f(v) при остальных входах (или параметрах) закреплённых ---------- */
    function graphVals() {
      return Object.fromEntries(p.graph.inputs.map(([id, v]) => [id, v]));
    }
    function sliceFn(t) {
      if (p.kind === 'graph' || p.kind === 'gradcheck') {
        const base = graphVals();
        return (x) => {
          try {
            return BP().evalOut(p.graph, Object.assign({}, base, { [along]: x }));
          } catch (e) {
            return NaN;
          }
        };
      }
      // сеть: L(θ) при остальных параметрах итерации t
      const q = mlpParams(p).find((z) => z.key === along);
      const net = D.it[t].net;
      const M = BP().mlp;
      return (x) => {
        const n2 = M.clone(net);
        if (q.j < 0) n2.b[q.l][q.i] = x;
        else n2.W[q.l][q.i][q.j] = x;
        const fw = M.forward(n2, p.mlp.x);
        return M.loss(n2, fw, p.mlp.y);
      };
    }
    function sliceAt(t) {
      if (p.kind === 'mlp') {
        const q = mlpParams(p).find((z) => z.key === along);
        const net = D.it[t].net;
        return q.j < 0 ? net.b[q.l][q.i] : net.W[q.l][q.i][q.j];
      }
      return graphVals()[along];
    }
    function rangeOf(f, x0, R) {
      const ys = [];
      for (let i = 0; i <= 80; i++) {
        const y = f(x0 - R + (2 * R * i) / 80);
        if (finite(y)) ys.push(y);
      }
      ys.sort((a, b) => a - b);
      let lo = ys.length ? ys[Math.floor(0.03 * (ys.length - 1))] : -1;
      let hi = ys.length ? ys[Math.ceil(0.97 * (ys.length - 1))] : 1;
      const y0 = f(x0);
      if (finite(y0)) {
        lo = Math.min(lo, y0);
        hi = Math.max(hi, y0);
      }
      if (!(hi - lo > 1e-9)) {
        lo -= 1;
        hi += 1;
      }
      const pad = 0.12 * (hi - lo);
      return [lo - pad, hi + pad];
    }
    function buildSlice(narrow) {
      const t = p.kind === 'mlp' ? iterOf(seen()) : 0;
      const f = sliceFn(t);
      const x0 = sliceAt(t);
      const R = Math.max(1.5, Math.abs(x0) * 0.8);
      const y = rangeOf(f, x0, R);
      const pl = new MC.Plot(mainBox, { width: W, height: Math.round(W * (narrow ? 0.7 : 0.5)), x: [x0 - R, x0 + R], y, label: L.aria.plot, margin: { l: 52, b: 30 } });
      pl.axes({ xLabel: p.kind === 'mlp' ? pname(along) : along, yLabel: p.kind === 'mlp' ? 'L' : D.G.out.id });
      pl.t = t;
      pl.R = R;
      return pl;
    }
    /* ---------- нейрон: линии уровня L(w, b) и путь ---------- */
    function lossWB(w, b) {
      const n = p.neuron;
      const A = pure.ACTDEF[n.act];
      const a = A.f(w * n.x + b);
      return n.loss === 'bce' ? -(n.y * Math.log(a) + (1 - n.y) * Math.log(1 - a)) : 0.5 * (a - n.y) ** 2;
    }
    function boxWB() {
      const ws = D.it.map((r) => r.w);
      const bs = D.it.map((r) => r.b);
      const pad = (a) => {
        let lo = Math.min(...a);
        let hi = Math.max(...a);
        const r = Math.max(1, 0.45 * (hi - lo));
        return [lo - r, hi + r];
      };
      return { x: pad(ws), y: pad(bs) };
    }
    function levelsWB(box) {
      const vs = [];
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
        const v = lossWB(box.x[0] + ((box.x[1] - box.x[0]) * i) / 24, box.y[0] + ((box.y[1] - box.y[0]) * j) / 24);
        if (finite(v)) vs.push(v);
      }
      vs.sort((a, b) => a - b);
      const lo = vs[0];
      const hi = vs[Math.floor(0.9 * (vs.length - 1))];
      const out = [];
      for (let k = 1; k <= 14; k++) out.push(lo + ((hi - lo) * (k / 15) ** 1.6));
      return { levels: out, lo, hi: vs[vs.length - 1] };
    }
    function buildMap(narrow) {
      const box = boxWB();
      const pl = new MC.Plot(mainBox, { width: W, height: Math.round(W * (narrow ? 0.78 : 0.56)), x: box.x, y: box.y, label: L.aria.map, margin: { l: 44, b: 30 } });
      pl.axes({ grid: false, xLabel: 'w', yLabel: 'b' });
      pl.contours((w, b) => lossWB(w, b), levelsWB(box).levels, { major: (c, i) => i % 3 === 2, nx: narrow ? 90 : 140 });
      return pl;
    }
    /* ---------- 3D ---------- */
    function build3d(narrow) {
      let f;
      let bx;
      let by;
      let labels;
      if (p.kind === 'neuron') {
        const box = boxWB();
        bx = box.x;
        by = box.y;
        f = lossWB;
        labels = { x: 'w', y: 'b', z: 'L' };
      } else if (p.kind === 'mlp') {
        const t = iterOf(seen());
        const g = D.it[t].bw;
        const ps = mlpParams(p).map((q) => ({ q, v: Math.abs(q.j < 0 ? g.db[q.l][q.i] : g.dW[q.l][q.i][q.j]) })).sort((a, b) => b.v - a.v).slice(0, 2).map((z) => z.q);
        const net = D.it[t].net;
        const M = BP().mlp;
        const get = (q) => (q.j < 0 ? net.b[q.l][q.i] : net.W[q.l][q.i][q.j]);
        const c = ps.map(get);
        bx = [c[0] - 2, c[0] + 2];
        by = [c[1] - 2, c[1] + 2];
        f = (u, v) => {
          const n2 = M.clone(net);
          [u, v].forEach((val, k) => {
            const q = ps[k];
            if (q.j < 0) n2.b[q.l][q.i] = val;
            else n2.W[q.l][q.i][q.j] = val;
          });
          return M.loss(n2, M.forward(n2, p.mlp.x), p.mlp.y);
        };
        labels = { x: pname(ps[0].key), y: pname(ps[1].key), z: 'L' };
        f.ps = ps;
        f.t = t;
      } else {
        const [u, v] = pick3d(p);
        const base = graphVals();
        bx = [base[u] - Math.max(1.5, Math.abs(base[u]) * 0.8), base[u] + Math.max(1.5, Math.abs(base[u]) * 0.8)];
        by = [base[v] - Math.max(1.5, Math.abs(base[v]) * 0.8), base[v] + Math.max(1.5, Math.abs(base[v]) * 0.8)];
        f = (x, y) => {
          try {
            return BP().evalOut(p.graph, Object.assign({}, base, { [u]: x, [v]: y }));
          } catch (e) {
            return NaN;
          }
        };
        labels = { x: u, y: v, z: D.G.out.id };
        f.uv = [u, v];
      }
      const zs = [];
      for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
        const z = f(bx[0] + ((bx[1] - bx[0]) * i) / 20, by[0] + ((by[1] - by[0]) * j) / 20);
        if (finite(z)) zs.push(z);
      }
      zs.sort((a, b) => a - b);
      let zlo = zs.length ? zs[Math.floor(0.02 * (zs.length - 1))] : -1;
      let zhi = zs.length ? zs[Math.ceil(0.95 * (zs.length - 1))] : 1;
      if (!(zhi - zlo > 1e-9)) zhi = zlo + 1;
      const fc = (x, y) => {
        const z = f(x, y);
        return finite(z) ? clamp(z, zlo, zhi) : zhi;
      };
      const p3 = new MC.Plot3D(mainBox, { width: W, height: Math.round(W * (narrow ? 0.9 : 0.66)), x: bx, y: by, z: [zlo, zhi], label: L.aria.space, labels, onview: () => paint() });
      p3.setSurface(fc, { n: narrow ? 22 : 30 });
      p3.f = f;
      p3.fc = fc;
      return p3;
    }

    /* ------------------------------ кадр ------------------------------ */
    function paint() {
      if (!main) return;
      const sn = seen();
      wait.hidden = op.done.length > 0 || p.kind === 'gradcheck';
      wait.replaceChildren(MC.fig.rich(L.wait));
      if (main.tape) {
        paintTape(sn);
        wait.hidden = true;
        legend.replaceChildren();
        return;
      }
      if (main.graph) paintGraph(sn);
      else if (main.net) paintNet(sn);
      else if (main.mat) paintMat(sn);
      else if (view === '3d') paint3d(sn);
      else if (p.kind === 'neuron') paintMap(sn);
      else paintSlice(sn);
      paintReadout(sn);
    }

    /**
     * Лента вычислений: все величины задачи по шагам — обозначение, запись через другие величины и число.
     * Число открыто, когда шаг решён (при проигрывании — когда до него дошёл показ); текущий шаг выделен.
     */
    function paintTape(sn) {
      const sig = sn.list.join(',') + '|' + (sn.cur || '');
      if (main.sig === sig) return;
      main.sig = sig;
      const steps = pure.solutionSteps(p, lang, mode);
      const th = H('tr', null, L.tapeHead.map((t) => H('th', { scope: 'col' }, t)));
      const rows = [];
      for (const s of steps) {
        const open = sn.has(s.key);
        rows.push(H('tr', { class: 'bp-tape-step' + (sn.cur === s.key ? ' cur' : '') + (open ? ' on' : '') },
          H('th', { colspan: '3', scope: 'colgroup' }, MC.fig.rich(L.tapeStep(s.n, s.title) + (s.extra ? ' · ' + L.tapeExtra : '')))));
        for (const l of s.lines) {
          const cell = (tex) => {
            const c = H('td', null);
            if (tex) MC.math.set(c, tex);
            return c;
          };
          const lhs = cell(l.lhs);
          const how = l.choice ? H('td', { class: 'muted' }, '—') : cell(l.tex || '');
          const val = l.choice ? H('td', { class: open ? 'v' : 'v ask' }, open ? l.text : '?') : open ? cell(l.value) : H('td', { class: 'v ask' }, '?');
          if (!l.choice && open) val.classList.add('v');
          rows.push(H('tr', { class: sn.cur === s.key ? 'cur' : null }, lhs, val, how));
        }
      }
      main.box.replaceChildren(H('table', { class: 'data bp-tape-t' }, H('thead', null, th), H('tbody', null, rows)));
      const curRow = main.box.querySelector('tr.bp-tape-step.cur');
      if (curRow && main.box.scrollHeight > main.box.clientHeight) main.box.scrollTop = Math.max(0, curRow.offsetTop - 8);
    }

    /** Граф: граф задачи, у нейрона — граф одной итерации. */
    function graphState(sn) {
      if (p.kind === 'graph') {
        const G = D.G;
        const fw = sn.has('fw');
        const adjShown = (n) => n === G.out ? fw : n.input ? sn.has('grad') : sn.has('bw-' + n.id);
        return {
          G,
          st: {
            val: (n) => n.input || fw,
            active: sn.cur === 'fw' ? null : sn.cur && sn.cur.startsWith('bw-') ? sn.cur.slice(3) : null,
            adj: (n) => (adjShown(n) ? { text: bar(n.id) + ' = ' + fmt(n.adj) } : null),
            edge: (n, k) => {
              const a = G.by[n.in[k]];
              if (!adjShown(a) || a === G.out) return '';
              return n.local[k] === 0 && (n.op === 'max' || n.op === 'relu') ? 'zero' : 'back';
            },
          },
        };
      }
      if (p.kind === 'gradcheck') {
        const G = D.G;
        const diag = sn.has('diag');
        const C = D.chk;
        return {
          G,
          st: {
            val: () => true,
            active: null,
            adj: (n) => {
              if (n.id === C.th) return { text: 'g = ' + fmt(C.gc) + (diag ? ' → ' + fmt(n.adj) : ''), cls: diag ? 'gadj' : 'gval' };
              return diag ? { text: bar(n.id) + ' = ' + fmt(n.adj) } : null;
            },
            edge: (n, k) => (diag ? (n.local[k] === 0 && (n.op === 'max' || n.op === 'relu') ? 'zero' : 'back') : ''),
          },
        };
      }
      // нейрон: граф итерации t
      const n = p.neuron;
      const t = iterOf(sn);
      const r = D.it[t];
      const nodes = [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']]];
      let out = 'z';
      if (n.act !== 'id') {
        nodes.push(['a', n.act, ['z']]);
        out = 'a';
      }
      nodes.push(['L', n.loss === 'bce' ? 'bce' : 'hsd', [out, 'y']]);
      const spec = { inputs: [['w', r.w], ['x', n.x], ['b', r.b], ['y', n.y]], nodes };
      const G = BP().run(spec);
      const fw = sn.has('fw' + t);
      const bw = sn.has('bw' + t);
      return {
        G,
        st: {
          val: (nd) => nd.input || fw,
          active: null,
          adj: (nd) => (bw && (nd.id === 'w' || nd.id === 'b' || !nd.input) ? { text: bar(nd.id) + ' = ' + fmt(nd.adj) } : null),
          edge: (nd, k) => (bw && nd.in[k] !== 'y' && nd.in[k] !== 'x' ? 'back' : ''),
        },
      };
    }
    function paintGraph(sn) {
      const g = graphState(sn);
      main.draw(g.G, widthOf(fig.plot), g.st);
      const lg = [['accent', L.legend.path]];
      lg.length = 0;
      setLegend(lg);
    }

    /* ---------- схема слоя и сети ---------- */
    function paintNet(sn) {
      const svg = main.svg;
      svg.replaceChildren();
      const cols = [];
      const edges = [];
      if (p.kind === 'layer') {
        const l = p.layer;
        const R = D.lay;
        const fw = sn.has('fw');
        const zbOk = l.act === 'id' || sn.has('act');
        const gw = sn.has('gw');
        const gx = sn.has('gx');
        cols.push(l.x.map((x, j) => ({ name: 'x' + sub(j + 1), lines: [['gval', '= ' + fmt(x)], gx ? ['gadj', bar('x') + sub(j + 1) + ' = ' + fmt(R.xb[j])] : null] })));
        cols.push(l.W.map((row, i) => ({
          name: (l.act === 'id' ? 'z' : 'a') + sub(i + 1), f: true,
          lines: [
            ['gval', fw ? 'z = ' + fmt(R.z[i]) : 'z = …'],
            l.act !== 'id' ? ['gval', fw ? 'a = ' + fmt(R.a[i]) : 'a = …'] : null,
            l.act !== 'id' ? ['gadj', bar('a') + ' = ' + fmt(l.up[i])] : null,
            zbOk ? ['gadj', bar('z') + ' = ' + fmt(R.zb[i])] : null,
          ],
        })));
        l.W.forEach((row, i) => row.forEach((w, j) => edges.push({ a: [0, j], b: [1, i], text: gw ? bar('W') + sub(i + 1) + sub(j + 1) + ' = ' + fmt(R.Wb[i][j]) : 'W' + sub(i + 1) + sub(j + 1) + ' = ' + fmt(w), back: gw, zero: gw && R.Wb[i][j] === 0 })));
      } else {
        const m = p.mlp;
        const t = iterOf(sn);
        const r = D.it[t];
        const fw = sn.has('fw' + t);
        const d2 = sn.has('out' + t);
        const d1 = sn.has('d1' + t);
        const g1 = sn.has('g1' + t);
        const g2 = sn.has('g2' + t);
        const net = r.net;
        cols.push(m.x.map((x, j) => ({ name: 'x' + sub(j + 1), lines: [['gval', '= ' + fmt(x)]] })));
        cols.push([0, 1].map((i) => ({
          name: 'a¹' + sub(i + 1),
          lines: [['gval', fw ? 'z = ' + fmt(r.fw.z[1][i]) : 'z = …'], ['gval', fw ? 'a = ' + fmt(r.fw.a[1][i]) : 'a = …'], d1 ? ['gadj', 'δ¹ = ' + fmt(r.bw.delta[1][i])] : null],
        })));
        cols.push(m.W2.map((_, k) => ({
          name: (m.out === 'softmax' ? 'p' : 'z²') + sub(k + 1), f: true,
          lines: [['gval', fw ? 'z = ' + fmt(r.fw.z[2][k]) : 'z = …'], m.out === 'softmax' ? ['gval', fw ? 'p = ' + fmt(r.fw.p[k]) : 'p = …'] : ['gval', 'y = ' + fmt(m.y[k])], d2 ? ['gadj', 'δ² = ' + fmt(r.bw.delta[2][k])] : null],
        })));
        [0, 1].forEach((l) => net.W[l].forEach((row, i) => row.forEach((w, j) => {
          const gOk = l === 0 ? g1 : g2;
          const gv = r.bw.dW[l][i][j];
          edges.push({ a: [l, j], b: [l + 1, i], text: gOk ? '∂W = ' + fmt(gv) : 'W = ' + fmt(w), back: gOk, zero: gOk && gv === 0 });
        })));
      }
      // разметка: колонки слева направо, на узком экране — сверху вниз
      const vert = W < 520;
      const nw = vert ? Math.min(120, (W - 40) / 3) : 108;
      const nh = 76;
      const m0 = 12;
      const rows = Math.max(...cols.map((c) => c.length));
      let Wg;
      let Hg;
      const pos = [];
      if (vert) {
        const pitch = nh + 70;
        Wg = W;
        Hg = 2 * m0 + nh + pitch * (cols.length - 1);
        cols.forEach((c, ci) => {
          const slot = (W - 2 * m0) / c.length;
          pos.push(c.map((_, i) => ({ X: m0 + (i + 0.5) * slot - nw / 2, Y: m0 + ci * pitch })));
        });
      } else {
        Hg = 30 + rows * 112;
        const gap = Math.max(170, (W - 2 * m0 - nw) / Math.max(1, cols.length - 1));
        Wg = Math.round(2 * m0 + nw + gap * (cols.length - 1));
        cols.forEach((c, ci) => pos.push(c.map((_, i) => ({ X: m0 + ci * gap, Y: ((i + 1) * Hg) / (c.length + 1) - nh / 2 }))));
      }
      svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
      svg.style.minWidth = vert ? '' : Math.min(Wg, 560) + 'px';
      const r2 = (x) => Math.round(x * 10) / 10;
      const labels = [];
      const placed = [];
      edges.forEach((e, k) => {
        const A0 = pos[e.a[0]][e.a[1]];
        const B0 = pos[e.b[0]][e.b[1]];
        const A = vert ? [A0.X + nw / 2, A0.Y + nh] : [A0.X + nw, A0.Y + nh / 2];
        const B = vert ? [B0.X + nw / 2, B0.Y] : [B0.X, B0.Y + nh / 2];
        svg.appendChild(SV('path', { class: 'gedge on' + (e.zero ? ' zero' : e.back ? ' back' : ''), d: 'M' + r2(A[0]) + ' ' + r2(A[1]) + 'L' + r2(B[0]) + ' ' + r2(B[1]) }));
        // подпись — ближе к концу ребра: у разных входов одного нейрона подписи расходятся
        const tt = vert ? 0.3 : 0.7;
        const x = A[0] + (B[0] - A[0]) * tt;
        let y = A[1] + (B[1] - A[1]) * tt - 4;
        // подписи соседних рёбер не ложатся друг на друга: сдвигаем вдоль высоты, пока не разойдутся
        const wd = 6.2 * e.text.length;
        const hit = (b) => x - wd / 2 < b.x1 && x + wd / 2 > b.x0 && y - 11 < b.y1 && y + 3 > b.y0;
        for (let k2 = 0; k2 < 8 && placed.some(hit); k2++) y += 14;
        placed.push({ x0: x - wd / 2, x1: x + wd / 2, y0: y - 11, y1: y + 3 });
        labels.push(SV('text', { class: 'glabel' + (e.back ? '' : ' plain'), x: r2(x), y: r2(y), 'text-anchor': 'middle' }, e.text));
        void k;
      });
      cols.forEach((c, ci) => c.forEach((nd, i) => {
        const { X, Y } = pos[ci][i];
        const g = SV('g', { class: 'gnode on' + (nd.f ? ' f' : '') });
        g.appendChild(SV('rect', { x: r2(X), y: r2(Y), width: r2(nw), height: nh, rx: 4 }));
        const cx = X + nw / 2;
        g.appendChild(SV('text', { class: 'gname', x: r2(cx), y: r2(Y + 15) }, nd.name));
        nd.lines.filter(Boolean).forEach(([cls, s], k) => g.appendChild(SV('text', { class: cls, x: r2(cx), y: r2(Y + 32 + 14 * k) }, s)));
        svg.appendChild(g);
      }));
      labels.forEach((x) => svg.appendChild(x));
      setLegend([]);
    }

    /* ---------- матрица W̄ = z̄ xᵀ ---------- */
    function paintMat(sn) {
      const svg = main.svg;
      svg.replaceChildren();
      const l = p.layer;
      const R = D.lay;
      const zbOk = l.act === 'id' || sn.has('act');
      const gw = sn.has('gw');
      const gx = sn.has('gx');
      const m = R.m;
      const n = R.n;
      const cw = Math.min(110, (W - 120) / (n + 1));
      const ch = 46;
      const x0 = cw + 16;
      const y0 = 54;
      const Wg = x0 + n * cw + 16;
      const Hg = y0 + m * ch + 70;
      svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
      const mx = Math.max(1e-9, ...[].concat(...R.Wb).map(Math.abs));
      const T = (x, y, s, cls, anchor = 'middle') => svg.appendChild(SV('text', { class: cls, x: Math.round(x), y: Math.round(y), 'text-anchor': anchor }, s));
      T(Wg / 2, 18, L.matrix(gw ? bar('W') + ' = ' + bar('z') + 'xᵀ' : 'W'), 'bp-mt');
      for (let j = 0; j < n; j++) T(x0 + (j + 0.5) * cw, y0 - 10, 'x' + sub(j + 1) + ' = ' + fmt(l.x[j]), 'tick-label');
      for (let i = 0; i < m; i++) {
        T(x0 - 8, y0 + (i + 0.5) * ch + 4, bar('z') + sub(i + 1) + ' = ' + (zbOk ? fmt(R.zb[i]) : '?'), 'tick-label', 'end');
        for (let j = 0; j < n; j++) {
          const v = R.Wb[i][j];
          const rect = SV('rect', { class: 'bp-cell' + (gw ? (v > 0 ? ' pos' : v < 0 ? ' neg' : ' nil') : ' nil'), x: x0 + j * cw + 2, y: y0 + i * ch + 2, width: cw - 4, height: ch - 4, rx: 3 });
          if (gw) rect.style.fillOpacity = String(0.12 + 0.5 * Math.abs(v) / mx);
          svg.appendChild(rect);
          T(x0 + (j + 0.5) * cw, y0 + (i + 0.5) * ch + 4, gw ? fmt(v) : 'W = ' + fmt(l.W[i][j]), gw ? 'bp-cv' : 'bp-cv faint');
        }
      }
      if (gx) {
        T(x0 - 8, y0 + m * ch + 30, bar('x') + ' =', 'tick-label', 'end');
        for (let j = 0; j < n; j++) T(x0 + (j + 0.5) * cw, y0 + m * ch + 30, fmt(R.xb[j]), 'bp-cv');
        T(Wg / 2, y0 + m * ch + 54, bar('x') + ' = Wᵀ' + bar('z') + ' — ' + L.xbar, 'tick-label');
      }
      setLegend(gw ? [['accent', L.legend.pos], ['warm', L.legend.neg]] : []);
    }

    /* ---------- срез функции и касательная ---------- */
    function paintSlice(sn) {
      const pl = main;
      if (p.kind === 'mlp' && pl.t !== iterOf(sn)) {
        build();
        return paint();
      }
      pl.clear();
      const t = pl.t || 0;
      const f = sliceFn(t);
      const x0 = sliceAt(t);
      const y0 = f(x0);
      pl.fn(f, 'curve');
      const lg = [['', L.legend.curve]];
      if (p.kind === 'gradcheck') {
        const C = D.chk;
        pl.lineSlope(x0, y0, C.gc, 'curve warm dash');
        lg.push(['warm dash', L.legend.colleague]);
        if (sn.has('num')) {
          pl.lineSlope(x0, y0, C.gh, 'curve accent');
          lg.push(['accent', L.legend.diff]);
        }
        pl.dot(x0, y0, 'accent', 5);
        pl.text(x0, y0, along, 'lbl ink', { dx: 7, dy: -8 });
      } else if (p.kind === 'graph') {
        const fw = sn.has('fw');
        if (fw) {
          pl.dot(x0, y0, 'accent', 5);
          if (sn.has('grad')) {
            pl.lineSlope(x0, y0, D.G.by[along].adj, 'curve accent');
            lg.push(['accent', L.legend.tan]);
          }
        } else pl.dot(x0, y0, 'hollow', 4);
      } else {
        const q = mlpParams(p).find((z) => z.key === along);
        const r = D.it[t];
        const fw = sn.has('fw' + t);
        if (fw) {
          pl.dot(x0, y0, 'accent', 5);
          if (sn.has((q.l === 0 ? 'g1' : 'g2') + t)) {
            const g = q.j < 0 ? r.bw.db[q.l][q.i] : r.bw.dW[q.l][q.i][q.j];
            pl.lineSlope(x0, y0, g, 'curve accent');
            lg.push(['accent', L.legend.tan]);
          }
        } else pl.dot(x0, y0, 'hollow', 4);
      }
      setLegend(lg);
    }

    /* ---------- нейрон: путь на линиях уровня ---------- */
    function paintMap(sn) {
      const pl = main;
      pl.clear();
      const it = D.it;
      const eta = p.neuron.eta;
      pl.dot(it[0].w, it[0].b, '', 5);
      pl.text(it[0].w, it[0].b, '(w' + sub(0) + ', b' + sub(0) + ')', 'lbl ink', { dx: 7, dy: -8 });
      const lg = [];
      for (let t = 0; t < it.length - 1; t++) {
        const r = it[t];
        const nx = it[t + 1];
        const cur = sn.cur;
        if (sn.has('bw' + t)) {
          const e = cur === 'bw' + t ? sn.e : 1;
          pl.arrow(r.w, r.b, r.w - eta * r.gw * e, r.b - eta * r.gb * e, 'warm');
          if (!lg.length) lg.push(['warm', L.legend.grad]);
        }
        if (sn.has('up' + t)) {
          const e = cur === 'up' + t ? sn.e : 1;
          pl.seg(r.w, r.b, r.w + (nx.w - r.w) * e, r.b + (nx.b - r.b) * e, 'curve accent');
          pl.dot(r.w + (nx.w - r.w) * e, r.b + (nx.b - r.b) * e, 'accent', 4.5);
          // подпись — только у последней пройденной точки (соседние точки близко, подписи слиплись бы)
          if (e >= 1 && !sn.has('up' + (t + 1))) pl.text(nx.w, nx.b, '(w' + sub(t + 1) + ', b' + sub(t + 1) + ')', 'lbl accent', { dx: 7, dy: -8 });
          if (lg.length < 2) lg.push(['accent', L.legend.path]);
        }
      }
      setLegend(lg);
    }

    /* ---------- 3D ---------- */
    function paint3d(sn) {
      const p3 = main;
      if (p.kind === 'mlp' && p3.f.t !== iterOf(sn)) {
        build();
        return paint();
      }
      p3.begin();
      const lg = [];
      if (p.kind === 'neuron') {
        const it = D.it;
        const z = (w, b) => p3.fc(w, b);
        p3.dot3(it[0].w, it[0].b, z(it[0].w, it[0].b), '', 5);
        p3.floorDot(it[0].w, it[0].b, '');
        for (let t = 0; t < it.length - 1; t++) {
          if (!sn.has('up' + t)) continue;
          const a = it[t];
          const b = it[t + 1];
          const pts = [];
          for (let k = 0; k <= 16; k++) {
            const u = k / 16;
            const w = a.w + (b.w - a.w) * u;
            const bb = a.b + (b.b - a.b) * u;
            pts.push([w, bb, z(w, bb)]);
          }
          p3.line3(pts, 'curve accent');
          p3.dot3(b.w, b.b, z(b.w, b.b), 'accent', 4.5);
          p3.floorPath([[[a.w, a.b], [b.w, b.b]]], 'curve accent thin');
          if (!lg.length) lg.push(['accent', L.legend.path]);
        }
      } else if (p.kind === 'mlp') {
        const t = p3.f.t;
        const r = D.it[t];
        const ps = p3.f.ps;
        const get = (q) => (q.j < 0 ? r.net.b[q.l][q.i] : r.net.W[q.l][q.i][q.j]);
        const u = get(ps[0]);
        const v = get(ps[1]);
        if (sn.has('fw' + t)) {
          p3.dot3(u, v, p3.fc(u, v), 'accent', 5);
          const gOk = (q) => sn.has((q.l === 0 ? 'g1' : 'g2') + t);
          if (gOk(ps[0]) && gOk(ps[1])) {
            const g = ps.map((q) => (q.j < 0 ? r.bw.db[q.l][q.i] : r.bw.dW[q.l][q.i][q.j]));
            const n = Math.hypot(g[0], g[1]) || 1;
            p3.floorArrow(u, v, u + (0.8 * g[0]) / n, v + (0.8 * g[1]) / n, 'accent');
            p3.floorArrow(u, v, u - (0.8 * g[0]) / n, v - (0.8 * g[1]) / n, 'warm');
            lg.push(['accent', L.legend.fall], ['warm', L.legend.grad]);
          }
        }
      } else {
        const [a, b] = p3.f.uv;
        const base = graphVals();
        const u = base[a];
        const v = base[b];
        const fw = p.kind === 'gradcheck' || sn.has('fw');
        if (fw) {
          p3.dot3(u, v, p3.fc(u, v), 'accent', 5);
          p3.floorDot(u, v, 'accent');
          const gr = p.kind === 'gradcheck' ? sn.has('diag') : sn.has('grad');
          if (gr) {
            const g = [D.G.by[a].adj, D.G.by[b].adj];
            const n = Math.hypot(g[0], g[1]) || 1;
            const s = 0.25 * Math.min(p3.xd[1] - p3.xd[0], p3.yd[1] - p3.yd[0]);
            p3.floorArrow(u, v, u + (s * g[0]) / n, v + (s * g[1]) / n, 'accent');
            lg.push(['accent', L.legend.fall]);
          }
        }
      }
      p3.render();
      setLegend(lg);
    }

    /* ---------- табло ---------- */
    function paintReadout(sn) {
      if (!ro) return;
      const dash = '—';
      if (p.kind === 'gradcheck') {
        const C = D.chk;
        ro.set('g', fmt(C.gc, 4));
        ro.set('gh', sn.has('num') ? fmt(C.gh, 4) : dash);
        ro.set('r', sn.has('rel') ? fmt(C.r, 4) : dash);
      } else if (p.kind === 'graph') {
        ro.set('f', sn.has('fw') ? fmt(D.G.out.val, 4) : dash);
        ro.set('d', sn.has('grad') ? '∂' + D.G.out.id + '/∂' + along + ' = ' + fmt(D.G.by[along].adj, 4) : dash);
      } else if (p.kind === 'neuron') {
        const t = iterOf(sn);
        const r = D.it[t];
        ro.set('t', String(t));
        ro.set('w', fmt(r.w, 4));
        ro.set('b', fmt(r.b, 4));
        ro.set('L', sn.has('fw' + t) ? fmt(r.L, 4) : dash);
      } else if (p.kind === 'mlp') {
        const t = iterOf(sn);
        const r = D.it[t];
        ro.set('t', String(t));
        ro.set('L', sn.has('fw' + t) ? fmt(r.L, 4) : dash);
        const q = mlpParams(p).find((z) => z.key === along);
        const gOk = sn.has((q.l === 0 ? 'g1' : 'g2') + t);
        ro.set('d', gOk ? '∂L/∂' + pname(along) + ' = ' + fmt(q.j < 0 ? r.bw.db[q.l][q.i] : r.bw.dW[q.l][q.i][q.j], 4) : dash);
      }
    }

    build();
    paint();
    let lastW = W;
    const RO = root.ResizeObserver ? new root.ResizeObserver(() => {
      const w = widthOf(host);
      if (Math.abs(w - lastW) > 20) {
        lastW = w;
        build();
        paint();
      }
    }) : null;
    if (RO) RO.observe(host);

    return {
      el,
      /** Шаг key решён или показан: открыть его на рисунке и проиграть. */
      update(key) {
        op = opened(p, mode);
        const st = stagesOf(p, mode, lang);
        tl.setStages(st);
        tl.el.hidden = !st.length;
        frame.key = null;
        if (key && st.some((s) => s.key === key) && !reduceMotion()) tl.playFrom(key);
        else tl.toEnd();
        paint();
      },
      destroy() {
        tl.pause();
        if (RO) RO.disconnect();
        el.remove();
      },
    };
  }

  MC.bpViews = { mount, STR, _pure: { opened, viewsOf, stagesOf, pick3d, mlpParams } };
})(typeof window !== 'undefined' ? window : globalThis);
