/* Урок 6.1: рисунки о частных производных на поверхности z = f(x, y) (движок — assets/js/plot3d.js).
 *   partial-slice — срез плоскостью, секущая → касательная, наклон вдоль среза (по x или по y);
 *   tangent-plane — две касательные, касательная плоскость, градиент из двух частных производных;
 *   directional  — производная по направлению: оборот направления и график |∇f|·cos(φ − θ).
 * Каталог функций SURF (значение и обе частные производные) проверяет tests/js/partial.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- функции ------------------------------------- */
  const E = (x, y) => Math.exp(-x * x - y * y);
  const SURF = {
    bowl: { f: (x, y) => x * x + y * y, fx: (x) => 2 * x, fy: (x, y) => 2 * y, x: [-2, 2], y: [-2, 2], z: [0, 8], p: [1, 0.6], c: [0, 0],
      tex: 'x^2 + y^2', fxTex: '2x', fyTex: '2y' },
    ravine: { f: (x, y) => x * x + 5 * y * y, fx: (x) => 2 * x, fy: (x, y) => 10 * y, x: [-2, 2], y: [-2, 2], z: [0, 24], p: [1, 0.5], c: [0, 0],
      tex: 'x^2 + 5y^2', fxTex: '2x', fyTex: '10y' },
    saddle: { f: (x, y) => x * x - y * y, fx: (x) => 2 * x, fy: (x, y) => -2 * y, x: [-2, 2], y: [-2, 2], z: [-4, 4], p: [-0.8, -1.1], c: [0, 0],
      tex: 'x^2 - y^2', fxTex: '2x', fyTex: '-2y' },
    wave: { f: (x, y) => Math.sin(x) * Math.cos(y), fx: (x, y) => Math.cos(x) * Math.cos(y), fy: (x, y) => -Math.sin(x) * Math.sin(y), x: [-3, 3], y: [-3, 3], z: [-1, 1], p: [1.3, -0.6], c: [0, 0],
      tex: '\\sin x\\,\\cos y', fxTex: '\\cos x\\,\\cos y', fyTex: '-\\sin x\\,\\sin y' },
    hill: { f: (x, y) => x * E(x, y), fx: (x, y) => (1 - 2 * x * x) * E(x, y), fy: (x, y) => -2 * x * y * E(x, y), x: [-2, 2], y: [-2, 2], z: [-0.45, 0.45], p: [0.5, -0.45], c: [0, 0],
      tex: 'x\\,e^{-x^2-y^2}', fxTex: '(1 - 2x^2)\\,e^{-x^2-y^2}', fyTex: '-2xy\\,e^{-x^2-y^2}' },
  };
  const ORDER = ['bowl', 'ravine', 'saddle', 'wave', 'hill'];

  /** Уровни для линий уровня: n равных шагов внутри диапазона z. */
  function levelsOf(fn, n = 11) {
    const [a, b] = fn.z;
    return Array.from({ length: n }, (_, k) => a + ((b - a) * (k + 1)) / (n + 1));
  }
  /** Наибольший модуль градиента в центральной части области — масштаб стрелок. */
  function gradScale(fn) {
    let m = 0;
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        const x = fn.x[0] + ((fn.x[1] - fn.x[0]) * (0.2 + (0.6 * i) / 20));
        const y = fn.y[0] + ((fn.y[1] - fn.y[0]) * (0.2 + (0.6 * j) / 20));
        m = Math.max(m, Math.hypot(fn.fx(x, y), fn.fy(x, y)));
      }
    }
    return m || 1;
  }
  /** Срез по переменной wrt через точку p: функция одной переменной и её производная. */
  function sliceOf(fn, wrt, p) {
    return wrt === 'x'
      ? { g: (s) => fn.f(s, p[1]), dg: (s) => fn.fx(s, p[1]), at: (s) => [s, p[1], fn.f(s, p[1])], dom: fn.x, s0: p[0], c: p[1], other: 'y' }
      : { g: (s) => fn.f(p[0], s), dg: (s) => fn.fy(p[0], s), at: (s) => [p[0], s, fn.f(p[0], s)], dom: fn.y, s0: p[1], c: p[0], other: 'x' };
  }
  function rangeOf(g, dom, n = 160) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= n; i++) {
      const v = g(dom[0] + ((dom[1] - dom[0]) * i) / n);
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.12;
    return [lo - pad, hi + pad];
  }
  /** Отрезок прямой p + t·d (t ∈ [t0, t1]), обрезанный по коробке области и диапазона z. */
  function clipLine(fn, p, d, t0, t1) {
    const box = [fn.x, fn.y, fn.z];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-12) continue;
      let a = (box[k][0] - p[k]) / d[k];
      let b = (box[k][1] - p[k]) / d[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
    }
    return t1 > t0 ? [t0, t1] : null;
  }
  function linePts(p, d, tt, n = 14) {
    if (!tt) return [];
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = tt[0] + ((tt[1] - tt[0]) * i) / n;
      return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
    });
  }
  function curvePts(at, a, b, n = 90) {
    return Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n));
  }
  /** Направление u под углом φ: отрезок прямой через p внутри области. */
  function dirRange(fn, p, u) {
    let t0 = -Infinity;
    let t1 = Infinity;
    [fn.x, fn.y].forEach((dom, k) => {
      if (Math.abs(u[k]) < 1e-12) return;
      let a = (dom[0] - p[k]) / u[k];
      let b = (dom[1] - p[k]) / u[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
    });
    return [t0, t1];
  }

  /* ---------- граф вычислений: f из простых действий; прямой проход — значения, обратный — производные ---------- */
  const OPS = {
    sq: { f: (u) => u * u, d: (u) => [2 * u], dt: (n) => ['2' + n] },
    add: { f: (a, b) => a + b, d: () => [1, 1], dt: () => ['1', '1'] },
    sub: { f: (a, b) => a - b, d: () => [1, -1], dt: () => ['1', '−1'] },
    mul: { f: (a, b) => a * b, d: (a, b) => [b, a], dt: (a, b) => [b, a] },
    k5: { f: (u) => 5 * u, d: () => [5], dt: () => ['5'] },
    neg: { f: (u) => -u, d: () => [-1], dt: () => ['−1'] },
    sin: { f: Math.sin, d: (u) => [Math.cos(u)], dt: (n) => ['cos ' + n] },
    cos: { f: Math.cos, d: (u) => [-Math.sin(u)], dt: (n) => ['−sin ' + n] },
    exp: { f: Math.exp, d: (u) => [Math.exp(u)], dt: () => ['eⁿ'] },
    expn: { f: (u) => Math.exp(-u), d: (u) => [-Math.exp(-u)], dt: () => ['−e⁻ˢ'] },
  };
  /** Узлы: [имя, действие, входы, запись]. Порядок — топологический, последний узел — f. */
  const GRAPHS = {
    bowl: [['a', 'sq', ['x'], 'x²'], ['b', 'sq', ['y'], 'y²'], ['f', 'add', ['a', 'b'], 'a + b']],
    ravine: [['a', 'sq', ['x'], 'x²'], ['b', 'sq', ['y'], 'y²'], ['c', 'k5', ['b'], '5b'], ['f', 'add', ['a', 'c'], 'a + c']],
    saddle: [['a', 'sq', ['x'], 'x²'], ['b', 'sq', ['y'], 'y²'], ['f', 'sub', ['a', 'b'], 'a − b']],
    wave: [['a', 'sin', ['x'], 'sin x'], ['b', 'cos', ['y'], 'cos y'], ['f', 'mul', ['a', 'b'], 'a · b']],
    hill: [['a', 'sq', ['x'], 'x²'], ['b', 'sq', ['y'], 'y²'], ['s', 'add', ['a', 'b'], 'a + b'], ['e', 'expn', ['s'], 'e⁻ˢ'], ['f', 'mul', ['x', 'e'], 'x · e']],
  };
  /** Прямой проход (val), местные производные (local) и обратный проход (adj = ∂f/∂узел) в точке (x, y). */
  function graphRun(key, x, y) {
    const nodes = [
      { id: 'x', input: true, show: 'x', in: [], val: x, col: 0, deps: { x: true } },
      { id: 'y', input: true, show: 'y', in: [], val: y, col: 0, deps: { y: true } },
    ];
    const by = { x: nodes[0], y: nodes[1] };
    for (const [id, op, ins, show] of GRAPHS[key]) {
      const src = ins.map((i) => by[i]);
      const vals = src.map((n) => n.val);
      const n = { id, op, in: ins, show, val: OPS[op].f(...vals), local: OPS[op].d(...vals), localText: OPS[op].dt(...ins),
        col: 1 + Math.max(...src.map((q) => q.col)), deps: Object.assign({}, ...src.map((q) => q.deps)) };
      nodes.push(n);
      by[id] = n;
    }
    nodes.forEach((n) => (n.adj = 0));
    by.f.adj = 1;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (!n.input) n.in.forEach((id, k) => (by[id].adj += n.adj * n.local[k]));
    }
    nodes.forEach((n) => (n.out = nodes.filter((m) => m.in.includes(n.id)).length));
    return { nodes, by, cols: by.f.col + 1 };
  }

  MC.partial61 = { SURF, ORDER, GRAPHS, graphRun, sliceOf, clipLine, dirRange, levelsOf, gradScale, rangeOf };
  if (!MC.widget || !MC.Plot3D) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      play: 'Пуск', pause: 'Пауза', restart: 'Сначала', progress: 'Ход анимации', fn: 'Функция', wrt: 'Переменная',
      names: { bowl: 'Чаша', ravine: 'Овраг', saddle: 'Седло', wave: 'Волна', hill: 'Холм и яма' },
      rotate: 'Поверхность вращается: тяните мышью или пальцем, стрелки клавиатуры; двойной щелчок — исходный вид.',
      aria3: 'Поверхность z = f(x, y) в пространстве',
      point: '$(x_0; y_0)$', value: '$f(x_0, y_0)$', zero: 'градиент равен нулю',
      views: ['3D', '2D', 'Граф'], viewAria: 'Вид рисунка', aria2: 'Карта высот функции сверху: цвет — высота, линии уровня',
      graph: {
        aria: 'Граф вычислений функции', stages: ['Прямой проход', 'Обратный проход', 'Частные производные'], input: 'вход', fixed: 'закреплён',
        det: {
          fwd: 'Каждый узел — одно простое действие. Прямой проход идёт от входов $x$ и $y$ к $f$ и считает значение каждого узла — так вычисляется $f(x, y)$.',
          bwd: 'Обратный проход начинает с $\\partial f/\\partial f = 1$ и идёт назад. Число узла умножается на местную производную ребра — это цепное правило; если от узла к $f$ ведут два пути, вклады складываются.',
          res: 'На входах остаются $\\partial f/\\partial x$ и $\\partial f/\\partial y$. Один обратный проход даёт сразу все частные производные — так обучаются нейросети (обратное распространение ошибки).',
        },
        chain: 'Граф собирает f из простых действий: ',
        fwd: 'Прямой проход: каждый узел считает своё значение из входящих — слева направо, от x и y к f.',
        bwd: 'Обратный проход: от f к входам. На ребре — местная производная узла по его входу; по цепному правилу произведения вдоль пути дают ∂f/∂(узел).',
        res: (fx, fy) => 'На входах получились ∂f/∂x = ' + fx + ' и ∂f/∂y = ' + fy + ' — те же числа, что дают наклоны срезов.',
        resOne: (v, d, o) => '∂f/∂' + v + ' = ' + d + '. Переменная ' + o + ' закреплена: ветка графа, зависящая только от ' + o + ', — константа и в ∂f/∂' + v + ' ничего не даёт.',
        two: (v) => ' Переменная ' + v + ' входит в f по двум путям — вклады путей складываются.',
        dir: (fx, c, fy, sn, d) => 'D_u f = ∂f/∂x · cos φ + ∂f/∂y · sin φ = ' + fx + ' · ' + c + ' + ' + fy + ' · ' + sn + ' = ' + d,
      },
      a: {
        kicker: 'Рисунок 2', title: 'Частная производная — наклон среза',
        byX: 'по $x$', byY: 'по $y$',
        stages: ['Поверхность', 'Разрез плоскостью', 'Кривая среза', 'Секущая, $h \\to 0$', 'Касательная', 'Наклон вдоль среза'],
        det: {
          surface: 'Функция двух переменных — это поверхность: над точкой $(x; y)$ дна стоит высота $z = f(x, y)$. Наклон поверхности зависит от того, куда идти, поэтому одного числа «производная» здесь мало.',
          fix: (v, o) => 'Главная идея частной производной: закрепить все переменные, кроме одной. Плоскость $' + o + ' = ' + o + '_0$ оставляет свободной только $' + v + '$ — остальное как с обычной функцией.',
          slice: (v, o) => 'Пересечение поверхности с плоскостью — кривая $g(' + v + ') = f$ при $' + o + ' = ' + o + '_0$, график функции одной переменной. Для неё уже есть обычная производная.',
          secant: (v, o) => 'Наклон секущей — разностное отношение $\\Delta f / h$, где $' + v + '$ сдвигается на $h$, а $' + o + '$ стоит на месте. Это определение производной, только для среза.',
          tangent: (v) => 'Предел разностного отношения при $h \\to 0$ — частная производная $\\partial f / \\partial ' + v + '$: наклон касательной к срезу в точке.',
          sweep: (v) => 'Точка идёт по срезу — наклон меняется. Нижний график и есть функция $\\partial f / \\partial ' + v + '$ вдоль среза: где срез растёт, она положительна, где убывает — отрицательна, на вершине и во впадине — ноль.',
        },
        capSlice: (v, o, c) => 'Срез при ' + o + ' = ' + c + ': z = f(' + (v === 'x' ? 'x' + U.sep() + c : c + U.sep() + 'y') + ')',
        capD: (v, o, c) => 'Наклон касательной: ∂f/∂' + v + ' при ' + o + ' = ' + c,
        q: '$\\Delta f / h$',
        surface: 'Поверхность z = f(x, y): над каждой точкой (x; y) плоскости — высота f(x, y).',
        fix: (v, o, c) => 'Фиксируем ' + o + ' = ' + c + ': вертикальная плоскость ' + o + ' = ' + c + ' разрезает поверхность. Меняется только ' + v + '.',
        fix2: (v, o, c) => 'Фиксируем ' + o + ' = ' + c + ': на карте это прямая ' + o + ' = ' + c + '. Вдоль неё меняется только ' + v + '.',
        slice: (v, o, c) => 'Линия разреза — график обычной функции одной переменной ' + v + ' ↦ f при ' + o + ' = ' + c + '. У неё есть обычная производная.',
        secant: (h, q) => 'Секущая через две точки среза: h = ' + h + ', наклон Δf/h = ' + q + '. Уменьшаем h…',
        tangent: (v, pt, d) => 'При h → 0 секущая становится касательной. Её наклон — частная производная ∂f/∂' + v + pt + ' = ' + d + '.',
        sweep: (v, o, c) => 'Точка скользит по срезу, касательная поворачивается, а внизу рисуется её наклон — функция ∂f/∂' + v + ' при ' + o + ' = ' + c + '.',
        final: (v, pt, d) => '∂f/∂' + v + pt + ' = ' + d + ': сдвиг по ' + v + ' на малое Δ' + v + ' меняет высоту примерно на ' + d + '·Δ' + v + '. Тяните точку по срезу, меняйте ползунки, вращайте поверхность.',
      },
      b: {
        kicker: 'Рисунок 3', title: 'Касательная плоскость и градиент',
        stages: ['Касательная по $x$', 'Касательная по $y$', 'Касательная плоскость', 'Градиент', 'Прогулка по поверхности'],
        det: {
          xline: 'Срез плоскостью $y = y_0$ даёт касательную с наклоном $f_x$: шаг $1$ по $x$ поднимает её на $f_x$, направление — $(1; 0; f_x)$.',
          yline: 'Срез плоскостью $x = x_0$ даёт вторую касательную с направлением $(0; 1; f_y)$.',
          plane: 'Две непараллельные прямые задают плоскость: $z = f(x_0, y_0) + f_x\\,(x - x_0) + f_y\\,(y - y_0)$. Это линейное приближение: вблизи точки поверхность от неё почти не отличается.',
          grad: 'Вектор из частных производных $\\nabla f = (f_x; f_y)$ лежит на карте. Он указывает направление самого быстрого роста, его длина — наибольший наклон, и он перпендикулярен линии уровня.',
          tour: 'В каждой точке — своя касательная плоскость и свой градиент. Где поверхность крутая, градиент длинный; на вершине, на дне и в седле $\\nabla f = 0$ и плоскость горизонтальна.',
        },
        show: ['срезы и касательные', 'касательная плоскость', 'градиент', 'линии уровня'],
        capMap: 'Карта линий уровня: ∇f = (∂f/∂x; ∂f/∂y)',
        xline: (fx) => 'Срез плоскостью y = y₀ и касательная к нему: наклон по x равен ∂f/∂x = ' + fx + '.',
        yline: (fy) => 'Срез плоскостью x = x₀ и касательная: наклон по y равен ∂f/∂y = ' + fy + '.',
        plane2: 'Касательная плоскость на карте — прямые линии уровня (бирюзовые): вблизи точки они почти совпадают с настоящими линиями уровня (пунктир).',
        plane: 'Две касательные прямые задают плоскость — касательную плоскость. Вблизи точки поверхность почти совпадает с ней.',
        grad: (fx, fy) => 'На карте: шаг ∂f/∂x = ' + fx + ' вдоль x, затем ∂f/∂y = ' + fy + ' вдоль y — вместе это вектор ∇f. Он перпендикулярен линии уровня.',
        tour: 'Точка обходит круг: плоскость наклоняется, градиент поворачивается и всё время перпендикулярен линиям уровня.',
        final: (eq) => 'Касательная плоскость: ' + eq + '. Перетащите точку на карте; где ∇f = 0, плоскость горизонтальна.',
        flat: 'Здесь ∇f = 0: обе касательные горизонтальны, и касательная плоскость тоже.',
      },
      c: {
        kicker: 'Рисунок 4', title: 'Производная по направлению',
        stages: ['Оборот направления', 'Самый крутой подъём'],
        det: {
          turn: 'Идём из точки по единичному вектору $\\mathbf{u} = (\\cos\\varphi; \\sin\\varphi)$. Скорость изменения высоты — $D_{\\mathbf{u}} f = f_x\\cos\\varphi + f_y\\sin\\varphi = \\nabla f \\cdot \\mathbf{u}$. При $\\varphi = 0°$ это $f_x$, при $\\varphi = 90°$ — $f_y$.',
          max: 'Скалярное произведение $\\nabla f \\cdot \\mathbf{u} = |\\nabla f|\\cos(\\varphi - \\theta)$ наибольшее при $\\varphi = \\theta$ — вдоль градиента, наименьшее — против него, а поперёк градиента равно нулю: это направление линии уровня.',
        },
        phi: 'Угол $\\varphi$',
        capMap: 'Направление u, градиент и проекция ∇f на u',
        capPlot: 'Наклон D_u f при разных φ: |∇f|·cos(φ − θ)',
        u: '$\\mathbf{u}$', d: '$D_{\\mathbf{u}} f$', g: '$|\\nabla f|$', ang: '$\\varphi$',
        turn: (phi, d) => 'Направление u = (cos φ; sin φ) поворачивается: φ = ' + phi + '°, наклон D_u f = ∇f·u = ' + d + '. Справа рисуется его график.',
        max: (g) => 'Наибольший наклон — по направлению градиента: D_u f = |∇f| = ' + g + '. Против градиента −|∇f|, поперёк — ноль: это направление линии уровня.',
        final: (phi, d) => 'φ = ' + phi + '°: D_u f = ' + d + '. Тяните конец стрелки u или точку на карте.',
        isX: ' При φ = 0° это частная производная ∂f/∂x.',
        isY: ' При φ = 90° это частная производная ∂f/∂y.',
        isMax: ' Это направление градиента — наклон наибольший.',
        isLevel: ' Направление вдоль линии уровня — наклон ноль.',
      },
    },
    en: {
      play: 'Run', pause: 'Pause', restart: 'Restart', progress: 'Animation progress', fn: 'Function', wrt: 'Variable',
      names: { bowl: 'Bowl', ravine: 'Ravine', saddle: 'Saddle', wave: 'Wave', hill: 'Hill and pit' },
      rotate: 'The surface rotates: drag with the mouse or a finger, or use the arrow keys; double-click restores the view.',
      aria3: 'The surface z = f(x, y) in space',
      point: '$(x_0, y_0)$', value: '$f(x_0, y_0)$', zero: 'the gradient is zero',
      views: ['3D', '2D', 'Graph'], viewAria: 'Figure view', aria2: 'Top-down height map of the function: colour is height, with level curves',
      graph: {
        aria: 'Computational graph of the function', stages: ['Forward pass', 'Backward pass', 'Partial derivatives'], input: 'input', fixed: 'fixed',
        det: {
          fwd: 'Each node is one simple operation. The forward pass goes from the inputs $x$ and $y$ to $f$ and computes the value of every node — this is how $f(x, y)$ is evaluated.',
          bwd: 'The backward pass starts with $\\partial f/\\partial f = 1$ and goes back. A node’s number is multiplied by the local derivative on the edge — the chain rule; if two paths lead from a node to $f$, their contributions add up.',
          res: 'The inputs end up with $\\partial f/\\partial x$ and $\\partial f/\\partial y$. One backward pass gives all partial derivatives at once — this is how neural networks are trained (backpropagation).',
        },
        chain: 'The graph builds f from simple operations: ',
        fwd: 'Forward pass: each node computes its value from its inputs — left to right, from x and y to f.',
        bwd: 'Backward pass: from f to the inputs. Each edge carries the local derivative of a node with respect to its input; by the chain rule, products along a path give ∂f/∂(node).',
        res: (fx, fy) => 'At the inputs we get ∂f/∂x = ' + fx + ' and ∂f/∂y = ' + fy + ' — the same numbers as the slopes of the slices.',
        resOne: (v, d, o) => '∂f/∂' + v + ' = ' + d + '. The variable ' + o + ' is fixed: the branch of the graph that depends only on ' + o + ' is a constant and adds nothing to ∂f/∂' + v + '.',
        two: (v) => ' The variable ' + v + ' enters f along two paths — the contributions of the paths add up.',
        dir: (fx, c, fy, sn, d) => 'D_u f = ∂f/∂x · cos φ + ∂f/∂y · sin φ = ' + fx + ' · ' + c + ' + ' + fy + ' · ' + sn + ' = ' + d,
      },
      a: {
        kicker: 'Figure 2', title: 'A partial derivative is the slope of a slice',
        byX: 'in $x$', byY: 'in $y$',
        stages: ['Surface', 'Cut by a plane', 'Slice curve', 'Secant, $h \\to 0$', 'Tangent', 'Slope along the slice'],
        det: {
          surface: 'A function of two variables is a surface: above the point $(x, y)$ on the floor stands the height $z = f(x, y)$. Its slope depends on the direction you go, so a single “derivative” is not enough.',
          fix: (v, o) => 'The key idea of a partial derivative: hold every variable fixed except one. The plane $' + o + ' = ' + o + '_0$ leaves only $' + v + '$ free — the rest works as for an ordinary function.',
          slice: (v, o) => 'The plane cuts the surface along a curve $g(' + v + ') = f$ with $' + o + ' = ' + o + '_0$, the graph of a function of one variable. It has an ordinary derivative.',
          secant: (v, o) => 'The slope of the secant is the difference quotient $\\Delta f / h$: $' + v + '$ moves by $h$ while $' + o + '$ stays put. It is the definition of the derivative, applied to the slice.',
          tangent: (v) => 'The limit of the difference quotient as $h \\to 0$ is the partial derivative $\\partial f / \\partial ' + v + '$: the slope of the tangent to the slice at the point.',
          sweep: (v) => 'As the point moves along the slice, the slope changes. The lower plot is the function $\\partial f / \\partial ' + v + '$ along the slice: positive where the slice rises, negative where it falls, zero at a peak or a pit.',
        },
        capSlice: (v, o, c) => 'Slice at ' + o + ' = ' + c + ': z = f(' + (v === 'x' ? 'x' + U.sep() + c : c + U.sep() + 'y') + ')',
        capD: (v, o, c) => 'Slope of the tangent: ∂f/∂' + v + ' at ' + o + ' = ' + c,
        q: '$\\Delta f / h$',
        surface: 'The surface z = f(x, y): above each point (x, y) of the plane is the height f(x, y).',
        fix: (v, o, c) => 'Fix ' + o + ' = ' + c + ': the vertical plane ' + o + ' = ' + c + ' cuts the surface. Only ' + v + ' changes.',
        fix2: (v, o, c) => 'Fix ' + o + ' = ' + c + ': on the map this is the line ' + o + ' = ' + c + '. Only ' + v + ' changes along it.',
        slice: (v, o, c) => 'The cut is the graph of an ordinary function of one variable ' + v + ' ↦ f with ' + o + ' = ' + c + '. It has an ordinary derivative.',
        secant: (h, q) => 'A secant through two points of the slice: h = ' + h + ', slope Δf/h = ' + q + '. Shrinking h…',
        tangent: (v, pt, d) => 'As h → 0, the secant becomes the tangent. Its slope is the partial derivative ∂f/∂' + v + pt + ' = ' + d + '.',
        sweep: (v, o, c) => 'The point slides along the slice, the tangent turns, and below we draw its slope — the function ∂f/∂' + v + ' at ' + o + ' = ' + c + '.',
        final: (v, pt, d) => '∂f/∂' + v + pt + ' = ' + d + ': a small shift Δ' + v + ' in ' + v + ' changes the height by about ' + d + '·Δ' + v + '. Drag the point along the slice, move the sliders, rotate the surface.',
      },
      b: {
        kicker: 'Figure 3', title: 'The tangent plane and the gradient',
        stages: ['Tangent in $x$', 'Tangent in $y$', 'Tangent plane', 'Gradient', 'A walk on the surface'],
        det: {
          xline: 'The slice by the plane $y = y_0$ gives a tangent with slope $f_x$: a step of $1$ in $x$ raises it by $f_x$, its direction is $(1, 0, f_x)$.',
          yline: 'The slice by the plane $x = x_0$ gives the second tangent, with direction $(0, 1, f_y)$.',
          plane: 'Two non-parallel lines span a plane: $z = f(x_0, y_0) + f_x\\,(x - x_0) + f_y\\,(y - y_0)$. This is the linear approximation: near the point the surface barely differs from it.',
          grad: 'The vector of partial derivatives $\\nabla f = (f_x, f_y)$ lies on the map. It points to the fastest increase, its length is the largest slope, and it is perpendicular to the level curve.',
          tour: 'Every point has its own tangent plane and gradient. Where the surface is steep the gradient is long; at a peak, a pit or a saddle $\\nabla f = 0$ and the plane is horizontal.',
        },
        show: ['slices and tangents', 'tangent plane', 'gradient', 'level curves'],
        capMap: 'Contour map: ∇f = (∂f/∂x, ∂f/∂y)',
        xline: (fx) => 'The slice by the plane y = y₀ and its tangent: the slope in x is ∂f/∂x = ' + fx + '.',
        yline: (fy) => 'The slice by the plane x = x₀ and its tangent: the slope in y is ∂f/∂y = ' + fy + '.',
        plane2: 'On the map, the tangent plane is a family of straight level lines (teal): near the point they almost coincide with the true level curves (dashed).',
        plane: 'Two tangent lines span a plane — the tangent plane. Near the point, the surface almost coincides with it.',
        grad: (fx, fy) => 'On the map: a step ∂f/∂x = ' + fx + ' along x, then ∂f/∂y = ' + fy + ' along y — together they make the vector ∇f. It is perpendicular to the level curve.',
        tour: 'The point goes around a circle: the plane tilts, the gradient turns and stays perpendicular to the level curves all the time.',
        final: (eq) => 'Tangent plane: ' + eq + '. Drag the point on the map; where ∇f = 0, the plane is horizontal.',
        flat: 'Here ∇f = 0: both tangents are horizontal, and so is the tangent plane.',
      },
      c: {
        kicker: 'Figure 4', title: 'The directional derivative',
        stages: ['Turning the direction', 'Steepest ascent'],
        det: {
          turn: 'We leave the point along the unit vector $\\mathbf{u} = (\\cos\\varphi, \\sin\\varphi)$. The height changes at the rate $D_{\\mathbf{u}} f = f_x\\cos\\varphi + f_y\\sin\\varphi = \\nabla f \\cdot \\mathbf{u}$. At $\\varphi = 0°$ this is $f_x$, at $\\varphi = 90°$ it is $f_y$.',
          max: 'The dot product $\\nabla f \\cdot \\mathbf{u} = |\\nabla f|\\cos(\\varphi - \\theta)$ is largest at $\\varphi = \\theta$, along the gradient, smallest against it, and zero across it: that is the direction of the level curve.',
        },
        phi: 'Angle $\\varphi$',
        capMap: 'Direction u, the gradient and the projection of ∇f onto u',
        capPlot: 'Slope D_u f for different φ: |∇f|·cos(φ − θ)',
        u: '$\\mathbf{u}$', d: '$D_{\\mathbf{u}} f$', g: '$|\\nabla f|$', ang: '$\\varphi$',
        turn: (phi, d) => 'The direction u = (cos φ, sin φ) turns: φ = ' + phi + '°, slope D_u f = ∇f·u = ' + d + '. Its graph is drawn on the right.',
        max: (g) => 'The largest slope is in the direction of the gradient: D_u f = |∇f| = ' + g + '. Against the gradient it is −|∇f|, across it is zero: that is the direction of the level curve.',
        final: (phi, d) => 'φ = ' + phi + '°: D_u f = ' + d + '. Drag the tip of the arrow u or the point on the map.',
        isX: ' At φ = 0° this is the partial derivative ∂f/∂x.',
        isY: ' At φ = 90° this is the partial derivative ∂f/∂y.',
        isMax: ' This is the direction of the gradient — the slope is the largest.',
        isLevel: ' The direction is along the level curve — the slope is zero.',
      },
    },
    uz: {
      play: 'Boshlash', pause: 'Pauza', restart: 'Boshidan', progress: 'Animatsiya borishi', fn: 'Funksiya', wrt: 'O‘zgaruvchi',
      names: { bowl: 'Kosa', ravine: 'Jarlik', saddle: 'Egar', wave: 'To‘lqin', hill: 'Tepalik va chuqur' },
      rotate: 'Sirtni aylantirish mumkin: sichqoncha yoki barmoq bilan torting, klaviatura strelkalari; ikki marta bosish — dastlabki ko‘rinish.',
      aria3: 'Fazodagi z = f(x, y) sirt',
      point: '$(x_0; y_0)$', value: '$f(x_0, y_0)$', zero: 'gradiyent nolga teng',
      views: ['3D', '2D', 'Graf'], viewAria: 'Rasm ko‘rinishi', aria2: 'Funksiyaning yuqoridan balandlik xaritasi: rang — balandlik, sath chiziqlari bilan',
      graph: {
        aria: 'Funksiyaning hisoblash grafi', stages: ['To‘g‘ri o‘tish', 'Teskari o‘tish', 'Xususiy hosilalar'], input: 'kirish', fixed: 'qayd etilgan',
        det: {
          fwd: 'Har bir tugun — bitta oddiy amal. To‘g‘ri o‘tish $x$ va $y$ kirishlardan $f$ ga boradi va har bir tugun qiymatini hisoblaydi — $f(x, y)$ shunday hisoblanadi.',
          bwd: 'Teskari o‘tish $\\partial f/\\partial f = 1$ dan boshlanib orqaga boradi. Tugun soni qirradagi mahalliy hosilaga ko‘paytiriladi — bu zanjir qoidasi; tugundan $f$ ga ikki yo‘l olib borsa, hissalar qo‘shiladi.',
          res: 'Kirishlarda $\\partial f/\\partial x$ va $\\partial f/\\partial y$ qoladi. Bitta teskari o‘tish barcha xususiy hosilalarni birdaniga beradi — neyron tarmoqlar shunday o‘qitiladi (xatoni teskari tarqatish).',
        },
        chain: 'Graf f ni oddiy amallardan yig‘adi: ',
        fwd: 'To‘g‘ri o‘tish: har bir tugun o‘z qiymatini kiruvchilaridan hisoblaydi — chapdan o‘ngga, x va y dan f ga.',
        bwd: 'Teskari o‘tish: f dan kirishlarga. Qirrada — tugunning o‘z kirishi bo‘yicha mahalliy hosilasi; zanjir qoidasiga ko‘ra yo‘l bo‘ylab ko‘paytmalar ∂f/∂(tugun) ni beradi.',
        res: (fx, fy) => 'Kirishlarda ∂f/∂x = ' + fx + ' va ∂f/∂y = ' + fy + ' hosil bo‘ldi — kesimlar qiyaliklari bergan sonlarning xuddi o‘zi.',
        resOne: (v, d, o) => '∂f/∂' + v + ' = ' + d + '. ' + o + ' o‘zgaruvchi qayd etilgan: grafning faqat ' + o + ' ga bog‘liq tarmog‘i — o‘zgarmas va ∂f/∂' + v + ' ga hech narsa qo‘shmaydi.',
        two: (v) => ' ' + v + ' o‘zgaruvchi f ga ikki yo‘l bilan kiradi — yo‘llarning hissalari qo‘shiladi.',
        dir: (fx, c, fy, sn, d) => 'D_u f = ∂f/∂x · cos φ + ∂f/∂y · sin φ = ' + fx + ' · ' + c + ' + ' + fy + ' · ' + sn + ' = ' + d,
      },
      a: {
        kicker: '2-rasm', title: 'Xususiy hosila — kesim qiyaligi',
        byX: '$x$ bo‘yicha', byY: '$y$ bo‘yicha',
        stages: ['Sirt', 'Tekislik bilan kesish', 'Kesim egri chizig‘i', 'Kesuvchi, $h \\to 0$', 'Urinma', 'Kesim bo‘ylab qiyalik'],
        det: {
          surface: 'Ikki o‘zgaruvchili funksiya — bu sirt: tubdagi $(x; y)$ nuqta ustida $z = f(x, y)$ balandlik turadi. Sirtning qiyaligi qayerga yurishga bog‘liq, shuning uchun bitta «hosila» yetmaydi.',
          fix: (v, o) => 'Xususiy hosilaning asosiy g‘oyasi: bittasidan boshqa barcha o‘zgaruvchilarni qayd etish. $' + o + ' = ' + o + '_0$ tekislik faqat $' + v + '$ ni erkin qoldiradi — qolgani oddiy funksiyadagidek.',
          slice: (v, o) => 'Tekislik sirtni $' + o + ' = ' + o + '_0$ dagi $g(' + v + ') = f$ egri chiziq bo‘ylab kesadi — bu bir o‘zgaruvchili funksiya grafigi. Uning oddiy hosilasi bor.',
          secant: (v, o) => 'Kesuvchining qiyaligi — $\\Delta f / h$ ayirmalar nisbati: $' + v + '$ $h$ ga siljiydi, $' + o + '$ esa joyida turadi. Bu hosila ta’rifi, faqat kesim uchun.',
          tangent: (v) => '$h \\to 0$ da ayirmalar nisbatining limiti — $\\partial f / \\partial ' + v + '$ xususiy hosila: nuqtada kesimga urinmaning qiyaligi.',
          sweep: (v) => 'Nuqta kesim bo‘ylab yurganda qiyalik o‘zgaradi. Pastki grafik — kesim bo‘ylab $\\partial f / \\partial ' + v + '$ funksiyaning o‘zi: kesim o‘sgan joyda musbat, kamaygan joyda manfiy, cho‘qqi va chuqurda nol.',
        },
        capSlice: (v, o, c) => o + ' = ' + c + ' dagi kesim: z = f(' + (v === 'x' ? 'x' + U.sep() + c : c + U.sep() + 'y') + ')',
        capD: (v, o, c) => 'Urinma qiyaligi: ' + o + ' = ' + c + ' da ∂f/∂' + v,
        q: '$\\Delta f / h$',
        surface: 'z = f(x, y) sirt: tekislikning har bir (x; y) nuqtasi ustida — f(x, y) balandlik.',
        fix: (v, o, c) => o + ' = ' + c + ' ni qayd etamiz: ' + o + ' = ' + c + ' vertikal tekislik sirtni kesadi. Faqat ' + v + ' o‘zgaradi.',
        fix2: (v, o, c) => o + ' = ' + c + ' ni qayd etamiz: xaritada bu ' + o + ' = ' + c + ' to‘g‘ri chiziq. Uning bo‘ylab faqat ' + v + ' o‘zgaradi.',
        slice: (v, o, c) => 'Kesim chizig‘i — ' + o + ' = ' + c + ' dagi oddiy bir o‘zgaruvchili ' + v + ' ↦ f funksiyaning grafigi. Uning oddiy hosilasi bor.',
        secant: (h, q) => 'Kesimning ikki nuqtasi orqali kesuvchi: h = ' + h + ', qiyalik Δf/h = ' + q + '. h ni kamaytiramiz…',
        tangent: (v, pt, d) => 'h → 0 da kesuvchi urinmaga aylanadi. Uning qiyaligi — ∂f/∂' + v + pt + ' = ' + d + ' xususiy hosila.',
        sweep: (v, o, c) => 'Nuqta kesim bo‘ylab sirpanadi, urinma buriladi, pastda esa uning qiyaligi — ' + o + ' = ' + c + ' dagi ∂f/∂' + v + ' funksiya chiziladi.',
        final: (v, pt, d) => '∂f/∂' + v + pt + ' = ' + d + ': ' + v + ' bo‘yicha kichik Δ' + v + ' siljish balandlikni taxminan ' + d + '·Δ' + v + ' ga o‘zgartiradi. Nuqtani kesim bo‘ylab torting, slayderlarni suring, sirtni aylantiring.',
      },
      b: {
        kicker: '3-rasm', title: 'Urinma tekislik va gradiyent',
        stages: ['$x$ bo‘yicha urinma', '$y$ bo‘yicha urinma', 'Urinma tekislik', 'Gradiyent', 'Sirt bo‘ylab sayr'],
        det: {
          xline: '$y = y_0$ tekislik bilan kesim qiyaligi $f_x$ bo‘lgan urinmani beradi: $x$ bo‘yicha $1$ qadam uni $f_x$ ga ko‘taradi, yo‘nalishi — $(1; 0; f_x)$.',
          yline: '$x = x_0$ tekislik bilan kesim $(0; 1; f_y)$ yo‘nalishli ikkinchi urinmani beradi.',
          plane: 'Ikki parallel bo‘lmagan to‘g‘ri chiziq tekislikni beradi: $z = f(x_0, y_0) + f_x\\,(x - x_0) + f_y\\,(y - y_0)$. Bu chiziqli yaqinlashtirish: nuqta yaqinida sirt undan deyarli farq qilmaydi.',
          grad: 'Xususiy hosilalardan tuzilgan $\\nabla f = (f_x; f_y)$ vektor xaritada yotadi. U eng tez o‘sish yo‘nalishini ko‘rsatadi, uzunligi — eng katta qiyalik, va u sath chizig‘iga perpendikulyar.',
          tour: 'Har bir nuqtada o‘z urinma tekisligi va o‘z gradiyenti bor. Sirt tik joyda gradiyent uzun; cho‘qqida, tubda va egarda $\\nabla f = 0$, tekislik gorizontal.',
        },
        show: ['kesimlar va urinmalar', 'urinma tekislik', 'gradiyent', 'sath chiziqlari'],
        capMap: 'Sath chiziqlari xaritasi: ∇f = (∂f/∂x; ∂f/∂y)',
        xline: (fx) => 'y = y₀ tekislik bo‘yicha kesim va unga urinma: x bo‘yicha qiyalik ∂f/∂x = ' + fx + '.',
        yline: (fy) => 'x = x₀ tekislik bo‘yicha kesim va urinma: y bo‘yicha qiyalik ∂f/∂y = ' + fy + '.',
        plane2: 'Xaritada urinma tekislik — to‘g‘ri sath chiziqlari (feruza rang): nuqta yaqinida ular haqiqiy sath chiziqlari (punktir) bilan deyarli ustma-ust tushadi.',
        plane: 'Ikki urinma to‘g‘ri chiziq tekislikni aniqlaydi — urinma tekislikni. Nuqta yaqinida sirt u bilan deyarli ustma-ust tushadi.',
        grad: (fx, fy) => 'Xaritada: x bo‘ylab ∂f/∂x = ' + fx + ' qadam, so‘ng y bo‘ylab ∂f/∂y = ' + fy + ' — birgalikda bu ∇f vektor. U sath chizig‘iga perpendikular.',
        tour: 'Nuqta aylana bo‘ylab yuradi: tekislik egiladi, gradiyent buriladi va doim sath chiziqlariga perpendikular qoladi.',
        final: (eq) => 'Urinma tekislik: ' + eq + '. Xaritadagi nuqtani torting; ∇f = 0 bo‘lgan joyda tekislik gorizontal.',
        flat: 'Bu yerda ∇f = 0: ikkala urinma ham gorizontal, urinma tekislik ham.',
      },
      c: {
        kicker: '4-rasm', title: 'Yo‘nalish bo‘yicha hosila',
        stages: ['Yo‘nalishni aylantirish', 'Eng tik ko‘tarilish'],
        det: {
          turn: 'Nuqtadan $\\mathbf{u} = (\\cos\\varphi; \\sin\\varphi)$ birlik vektor bo‘ylab yuramiz. Balandlik o‘zgarish tezligi — $D_{\\mathbf{u}} f = f_x\\cos\\varphi + f_y\\sin\\varphi = \\nabla f \\cdot \\mathbf{u}$. $\\varphi = 0°$ da bu $f_x$, $\\varphi = 90°$ da — $f_y$.',
          max: '$\\nabla f \\cdot \\mathbf{u} = |\\nabla f|\\cos(\\varphi - \\theta)$ skalyar ko‘paytma $\\varphi = \\theta$ da — gradiyent bo‘ylab eng katta, unga qarshi eng kichik, gradiyentga ko‘ndalang esa nol: bu sath chizig‘i yo‘nalishi.',
        },
        phi: '$\\varphi$ burchak',
        capMap: 'u yo‘nalish, gradiyent va ∇f ning u ga proyeksiyasi',
        capPlot: 'Turli φ da D_u f qiyalik: |∇f|·cos(φ − θ)',
        u: '$\\mathbf{u}$', d: '$D_{\\mathbf{u}} f$', g: '$|\\nabla f|$', ang: '$\\varphi$',
        turn: (phi, d) => 'u = (cos φ; sin φ) yo‘nalish buriladi: φ = ' + phi + '°, qiyalik D_u f = ∇f·u = ' + d + '. O‘ngda uning grafigi chiziladi.',
        max: (g) => 'Eng katta qiyalik — gradiyent yo‘nalishida: D_u f = |∇f| = ' + g + '. Gradiyentga qarshi −|∇f|, ko‘ndalangiga — nol: bu sath chizig‘i yo‘nalishi.',
        final: (phi, d) => 'φ = ' + phi + '°: D_u f = ' + d + '. u strelkasining uchini yoki xaritadagi nuqtani torting.',
        isX: ' φ = 0° da bu ∂f/∂x xususiy hosila.',
        isY: ' φ = 90° da bu ∂f/∂y xususiy hosila.',
        isMax: ' Bu gradiyent yo‘nalishi — qiyalik eng katta.',
        isLevel: ' Yo‘nalish sath chizig‘i bo‘ylab — qiyalik nol.',
      },
    },
  });

  const P3 = MC.Plot3D;
  /** Номер рисунка из data-config (n) — когда рисунок стоит в другом уроке: «Рисунок 2» → «Рисунок 3». */
  const kick = (k, cfg) => (cfg && cfg.n ? k.replace(/\d+/, String(cfg.n)) : k);
  const lerp = (a, b, u) => a + (b - a) * u;
  const tlText = { play: T.play, pause: T.pause, restart: T.restart, progress: T.progress };
  const fmt = (v, d = 3) => U.fmt(v, d);

  /** 3D во всю ширину, под ним графики: в две колонки (cols = 2) или один по центру. */
  function layout(fig, cols = 2) {
    const W = Math.max(320, Math.round(fig.plot.clientWidth || 720));
    const two = cols === 2 && W >= 560;
    const grid = H('div', { class: 'p3-grid' });
    const left = H('div', { class: 'p3-main' });
    const right = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    grid.append(left, right);
    fig.plot.appendChild(grid);
    const W3 = W;
    const H3 = Math.round(W3 * (W < 560 ? 0.86 : 0.66));
    const W2 = two ? Math.floor((W - 20) / 2) : cols === 1 ? Math.min(W, 460) : W;
    return { left, right, W3, H3, W2, two };
  }
  /** Колонка «подпись + график». */
  function cell(parent) {
    const box = H('div', { class: 'p3-cell' });
    parent.appendChild(box);
    return box;
  }
  function caption(parent) {
    const el = H('div', { class: 'p3-cap' });
    parent.appendChild(el);
    return el;
  }
  function formulaLine(parent) {
    const el = H('div', { class: 'p3-formula' });
    parent.appendChild(el);
    return {
      set(tex) {
        el.replaceChildren(MC.fig.rich(tex));
      },
    };
  }
  function hint(parent) {
    parent.appendChild(H('p', { class: 'p3-hint' }, T.rotate));
  }
  function fnSeg(value, onchange) {
    return MC.fig.seg(ORDER.map((k) => ({ value: k, label: T.names[k] })), value, onchange, T.fn);
  }
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const ptStr = (p) => U.pt(p[0], p[1], 2);
  const r2 = (v) => (Math.round(v * 100) / 100).toString();

  /** Тепловая карта высот: клетки того же цвета, что грани 3D-поверхности, под линиями уровня. */
  function heat(plot, fn, n = 46) {
    const g = MC.svg('g', { class: 'heat' });
    const xs = plot.xd || fn.x;
    const ys = plot.yd || fn.y;
    const nx = Math.max(n, Math.round((n * (xs[1] - xs[0])) / (fn.x[1] - fn.x[0])));
    const ny = Math.max(n, Math.round((n * (ys[1] - ys[0])) / (fn.y[1] - fn.y[0])));
    const dx = (xs[1] - xs[0]) / nx;
    const dy = (ys[1] - ys[0]) / ny;
    const span = fn.z[1] - fn.z[0];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x0 = xs[0] + i * dx;
        const y0 = ys[0] + j * dy;
        const t = U.clamp((fn.f(x0 + dx / 2, y0 + dy / 2) - fn.z[0]) / span, 0, 1);
        const X = plot.sx(x0);
        const Y = plot.sy(y0 + dy);
        const rc = MC.svg('rect', { x: r2(X), y: r2(Y), width: r2(plot.sx(x0 + dx) - X + 0.6), height: r2(plot.sy(y0) - Y + 0.6) });
        rc.style.fill = 'color-mix(in oklab, var(--accent) ' + Math.round(10 + 62 * t) + '%, var(--bg3))';
        g.appendChild(rc);
      }
    }
    plot.back.insertBefore(g, plot.back.firstChild);
  }
  /** Карта сверху: оси, тепловая карта и линии уровня. */
  function mapBack2(plot, fn, contours = true) {
    plot.setDomain(fn.x, fn.y);
    plot.back.replaceChildren();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
    heat(plot, fn);
    if (contours) plot.contours(fn.f, levelsOf(fn, 13), { nx: 110, major: (c, i) => i % 3 === 1 });
  }

  /** Переключатель «3D / 2D / Граф» и три места под вид в левой (главной) колонке. */
  function viewSwitch(L, W3, H3, onchange) {
    const box3 = H('div', { class: 'p3-view' });
    const box2 = H('div', { class: 'p3-view' });
    const boxG = H('div', { class: 'p3-view' });
    box2.hidden = true;
    boxG.hidden = true;
    L.left.append(box3, box2, boxG);
    let view = '3d';
    const seg = MC.fig.seg([{ value: '3d', label: T.views[0] }, { value: '2d', label: T.views[1] }, { value: 'graph', label: T.views[2] }], '3d', (vw) => {
      view = vw;
      box3.hidden = vw !== '3d';
      box2.hidden = vw !== '2d';
      boxG.hidden = vw !== 'graph';
      onchange(vw);
    }, T.viewAria);
    seg.el.classList.add('p3-views');
    // область функции квадратная: карта — квадрат по высоте, по центру колонки
    const Hp = Math.min(H3, Math.round(W3 * 0.9));
    const Wp = Math.min(W3, Hp + 6);
    const p2 = new MC.Plot(box2, { width: Wp, height: Hp, x: [-1, 1], y: [-1, 1], equal: true, label: T.aria2, margin: { l: 34, r: 12, t: 12, b: 28 } });
    p2.svg.style.maxWidth = Wp + 'px';
    p2.svg.style.margin = '0 auto';
    return { box3, box2, boxG, seg, p2, get: () => view };
  }

  /**
   * Граф вычислений с собственной анимацией: прямой проход (значения узлов), обратный проход
   * (местные производные на рёбрах, ∂f/∂узел), итог — ∂f/∂x и ∂f/∂y на входах.
   * mode: 'x' | 'y' — одна переменная (другая закреплена), 'both', 'dir' (ещё D_u f).
   */
  function graphView(parent, W, onnote) {
    let Wg = Math.max(W, 560);
    let Hg = 260;
    const vert = W < 520;
    const svg = MC.svg('svg', { viewBox: '0 0 ' + Wg + ' ' + Hg, class: 'pl gr', role: 'img', 'aria-label': T.graph.aria, preserveAspectRatio: 'xMidYMid meet' });
    const wrap = H('div', { class: 'p3-graph' }, svg);
    const chain = H('p', { class: 'p3-chain' });
    const extra = H('p', { class: 'p3-chain' });
    let G = null;
    let mode = 'both';
    let dir = null;
    let stage = null;
    const tl = P3.timeline({
      text: tlText,
      stages: [
        { key: 'fwd', label: T.graph.stages[0], dur: 3.2, detail: T.graph.det.fwd },
        { key: 'bwd', label: T.graph.stages[1], dur: 4.4, detail: T.graph.det.bwd },
        { key: 'res', label: T.graph.stages[2], dur: 1.4, detail: T.graph.det.res },
      ],
      paint: (s) => {
        stage = s.done ? null : s;
        paint();
      },
    });
    parent.append(wrap, chain, extra);
    tl.el.hidden = true;
    const isConst = (n) => (mode === 'x' && !n.deps.x) || (mode === 'y' && !n.deps.y);

    function place() {
      const cols = G.cols;
      let rows = 1;
      for (let c = 0; c < cols; c++) rows = Math.max(rows, G.nodes.filter((n) => n.col === c).length);
      const m = 12;
      const nh = 70;
      if (vert) {
        // узкий экран: граф идёт сверху вниз, колонки становятся рядами
        const nw = Math.min(100, (W - 2 * m) / rows - 12);
        const pitch = nh + 64;
        Wg = W;
        Hg = 2 * m + nh + pitch * (cols - 1);
        svg.style.minWidth = '';
        for (let c = 0; c < cols; c++) {
          const list = G.nodes.filter((n) => n.col === c);
          list.forEach((n, i) => {
            n.X = ((i + 1) * W) / (list.length + 1) - nw / 2;
            n.Y = m + c * pitch;
            n.W = nw;
            n.H = nh;
          });
        }
        svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
        return;
      }
      Hg = 56 + rows * 116;
      const nw = 100;
      // шаг колонок — чтобы между узлами поместилась подпись ребра в две строки
      const gap = cols > 1 ? Math.max(160, (Math.max(W, 560) - 2 * m - nw) / (cols - 1)) : 0;
      Wg = Math.round(2 * m + nw + gap * (cols - 1));
      svg.style.minWidth = Math.max(560, Math.round(Wg * 0.8)) + 'px';
      for (let c = 0; c < cols; c++) {
        const list = G.nodes.filter((n) => n.col === c);
        list.forEach((n, i) => {
          n.X = m + c * gap;
          n.Y = ((i + 1) * Hg) / (list.length + 1) - nh / 2 + (list.length === 1 && c > 0 ? 10 : 0);
          n.W = nw;
          n.H = nh;
        });
      }
      svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
    }
    function paint() {
      if (!G) return;
      const s = stage;
      const k = s ? s.key : 'end';
      const cols = G.cols;
      const showVal = (n) => n.input || k !== 'fwd' || n.col <= s.u * cols;
      const showAdj = (n) => k === 'res' || k === 'end' || (k === 'bwd' && n.col >= cols - 1 - s.u * cols);
      const done = k === 'res' || k === 'end';
      svg.replaceChildren();
      const S = MC.svg;
      // рёбра
      for (const n of G.nodes) {
        n.in.forEach((id, i) => {
          const a = G.by[id];
          const far = n.col - a.col > 1;
          let A, B, c1, c2;
          if (vert) {
            A = [a.X + a.W / 2, a.Y + a.H];
            B = [n.X + n.W / 2, n.Y];
            const side = A[0] < W / 2 ? 4 : W - 4;
            c1 = far ? [side, A[1] + 60] : [A[0], A[1] + (B[1] - A[1]) * 0.5];
            c2 = far ? [side, B[1] - 60] : [B[0], A[1] + (B[1] - A[1]) * 0.5];
          } else {
            A = [a.X + a.W, a.Y + a.H / 2];
            B = [n.X, n.Y + n.H / 2];
            c1 = far ? [A[0] + 40, 6] : [A[0] + (B[0] - A[0]) * 0.5, A[1]];
            c2 = far ? [B[0] - 40, 6] : [A[0] + (B[0] - A[0]) * 0.5, B[1]];
          }
          const head = vert
            ? 'M' + r2(B[0] - 4.5) + ' ' + r2(B[1] - 8) + 'L' + r2(B[0]) + ' ' + r2(B[1]) + 'L' + r2(B[0] + 4.5) + ' ' + r2(B[1] - 8)
            : 'M' + r2(B[0] - 8) + ' ' + r2(B[1] - 4.5) + 'L' + r2(B[0]) + ' ' + r2(B[1]) + 'L' + r2(B[0] - 8) + ' ' + r2(B[1] + 4.5);
          const back = showAdj(n) && !isConst(a) && !isConst(n);
          const cls = 'gedge' + (showVal(n) ? ' on' : '') + (back && k !== 'fwd' ? ' back' : '') + (isConst(a) ? ' const' : '');
          const d = 'M' + r2(A[0]) + ' ' + r2(A[1]) + 'C' + r2(c1[0]) + ' ' + r2(c1[1]) + ' ' + r2(c2[0]) + ' ' + r2(c2[1]) + ' ' + r2(B[0]) + ' ' + r2(B[1]) + head;
          svg.appendChild(S('path', { class: cls, d }));
          if (back && k !== 'fwd') {
            const mx = (A[0] + 3 * c1[0] + 3 * c2[0] + B[0]) / 8;
            const my = (A[1] + 3 * c1[1] + 3 * c2[1] + B[1]) / 8;
            const lt = n.localText[i];
            const num = fmt(n.local[i], 3);
            // подпись в две строки: «∂n/∂a» и «= местная производная = число»
            const l1 = '∂' + n.id + '/∂' + a.id;
            const l2 = '= ' + (lt === num ? num : lt + ' = ' + num);
            // над ребром, идущим вбок или вниз, — над верхом узлов; под ребром, идущим вверх, — под низом
            const up = B[1] < A[1] - 2 || n.in.some((id) => n.col - G.by[id].col > 1);
            let ly = far ? my + 16 : up ? A[1] + a.H / 2 + 26 : A[1] - a.H / 2 - 5;
            let lx = far ? mx : (A[0] + B[0]) / 2;
            if (vert) {
              lx = far ? mx + (mx < W / 2 ? 40 : -40) : mx;
              ly = my + 7;
            }
            const t = S('text', { class: 'glabel', x: r2(lx), y: r2(ly - 13) });
            t.append(S('tspan', { x: r2(lx), dy: 0 }, l1), S('tspan', { x: r2(lx), dy: 13 }, l2));
            svg.appendChild(t);
          }
        });
      }
      // узлы
      for (const n of G.nodes) {
        const cst = isConst(n);
        const hl = done && n.input && !cst ? (n.id === 'x' ? ' hx' : ' hy') : '';
        const g = S('g', { class: 'gnode' + (showVal(n) ? ' on' : '') + (cst ? ' const' : '') + (n.id === 'f' ? ' f' : '') + hl });
        g.appendChild(S('rect', { x: r2(n.X), y: r2(n.Y), width: r2(n.W), height: n.H, rx: 4 }));
        const cx = n.X + n.W / 2;
        const line = (dy, cls, str) => g.appendChild(S('text', { class: cls, x: r2(cx), y: r2(n.Y + dy) }, str));
        line(14, 'gname', n.input ? (cst ? T.graph.fixed : T.graph.input) : n.id + ' =');
        line(33, 'gshow', n.input ? n.id : n.show);
        line(49, 'gval', showVal(n) ? '= ' + fmt(n.val, 3) : '…');
        if (showAdj(n) && !cst) line(64, 'gadj', '∂f/∂' + n.id + ' = ' + fmt(n.adj, 3));
        svg.appendChild(g);
      }
      // подсказка
      const fx = fmt(G.by.x.adj, 3);
      const fy = fmt(G.by.y.adj, 3);
      let note = k === 'fwd' ? T.graph.fwd : k === 'bwd' ? T.graph.bwd : '';
      if (done) {
        if (mode === 'x' || mode === 'y') note = T.graph.resOne(mode, mode === 'x' ? fx : fy, mode === 'x' ? 'y' : 'x');
        else note = T.graph.res(fx, fy);
        for (const v of ['x', 'y']) if (G.by[v].out > 1 && !(isConst(G.by[v]))) note += T.graph.two(v);
      }
      extra.textContent = mode === 'dir' && dir ? T.graph.dir(fx, fmt(dir.c, 3), fy, fmt(dir.s, 3), fmt(G.by.x.adj * dir.c + G.by.y.adj * dir.s, 3)) : '';
      extra.hidden = !(mode === 'dir' && done);
      onnote(note);
    }
    return {
      set(key, p, md, dd) {
        G = graphRun(key, p[0], p[1]);
        mode = md;
        dir = dd || null;
        place();
        chain.textContent = T.graph.chain + G.nodes.filter((n) => !n.input).map((n) => n.id + ' = ' + n.show).join(', ');
        paint();
      },
      play: () => tl.playFrom('fwd'),
      stop: () => tl.toEnd(),
      tlEl: tl.el,
    };
  }

  /* ==================== рисунок 2: частная производная — наклон среза ==================== */
  MC.widget('partial-slice', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: kick(T.a.kicker, cfg), title: T.a.title });
    const L = layout(fig, 2);
    let key = (cfg && cfg.fn) || 'bowl';
    let fn = SURF[key];
    let wrt = 'x';
    let p = fn.p.slice();
    let scene = null; // null — итоговый кадр
    let view = '3d';
    const V = viewSwitch(L, L.W3, L.H3, (vw) => {
      view = vw;
      L.right.hidden = vw === 'graph';
      tl.el.hidden = vw === 'graph';
      graph.tlEl.hidden = vw !== 'graph';
      if (vw === 'graph') {
        tl.toEnd();
        graph.play();
      } else graph.stop();
      draw();
    });
    const p2 = V.p2;
    const v = new P3(V.box3, { width: L.W3, height: L.H3, x: fn.x, y: fn.y, z: fn.z, label: T.aria3, onview: () => draw() });
    hint(V.box3);
    const graph = graphView(V.boxG, L.W3, (t) => setNote(fig, t));
    const H2 = Math.round(L.W2 * (L.two ? 0.72 : 0.56));
    const c1 = cell(L.right);
    const c2 = cell(L.right);
    const cap1 = caption(c1);
    const ps = new MC.Plot(c1, { width: L.W2, height: H2, x: fn.x, y: fn.z, margin: { l: 40, r: 12, t: 10, b: 28 } });
    const cap2 = caption(c2);
    const pd = new MC.Plot(c2, { width: L.W2, height: H2, x: fn.x, y: [-1, 1], margin: { l: 40, r: 12, t: 10, b: 28 } });
    const formula = formulaLine(fig.controls);

    const choose = fnSeg(key, (k) => {
      key = k;
      fn = SURF[k];
      p = fn.p.slice();
      setup();
      tl.playFrom('fix');
    });
    const varSeg = MC.fig.seg([{ value: 'x', label: T.a.byX }, { value: 'y', label: T.a.byY }], 'x', (w) => {
      wrt = w;
      setup();
      tl.refresh();
      tl.playFrom('fix');
    }, T.wrt);
    const sx = MC.fig.slider({ label: '$x_0$', min: fn.x[0], max: fn.x[1], step: 0.01, value: p[0], fmt: (x) => fmt(x, 2), oninput: (x) => {
      p[0] = x;
      tl.toEnd();
      setup(true);
    } });
    const sy = MC.fig.slider({ label: '$y_0$', min: fn.y[0], max: fn.y[1], step: 0.01, value: p[1], fmt: (x) => fmt(x, 2), oninput: (y) => {
      p[1] = y;
      tl.toEnd();
      setup(true);
    } });
    const tl = P3.timeline({
      host: el, text: tlText,
      stages: [
        { key: 'surface', label: T.a.stages[0], dur: 1.8, detail: T.a.det.surface },
        { key: 'fix', label: T.a.stages[1], dur: 2.4, detail: () => T.a.det.fix(wrt, wrt === 'x' ? 'y' : 'x') },
        { key: 'slice', label: T.a.stages[2], dur: 2.2, detail: () => T.a.det.slice(wrt, wrt === 'x' ? 'y' : 'x') },
        { key: 'secant', label: T.a.stages[3], dur: 3.4, detail: () => T.a.det.secant(wrt, wrt === 'x' ? 'y' : 'x') },
        { key: 'tangent', label: T.a.stages[4], dur: 1.4, detail: () => T.a.det.tangent(wrt) },
        { key: 'sweep', label: T.a.stages[5], dur: 6, detail: () => T.a.det.sweep(wrt) },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        draw();
      },
    });
    fig.controls.append(V.seg.el, choose.el, varSeg.el, sx.el, sy.el, tl.el, graph.tlEl);
    let ro = null;
    let sl = null;
    let dRange = [-1, 1];

    function setup(keepAxes) {
      sx.input.min = fn.x[0];
      sx.input.max = fn.x[1];
      sy.input.min = fn.y[0];
      sy.input.max = fn.y[1];
      sx.set(p[0]);
      sy.set(p[1]);
      sl = sliceOf(fn, wrt, p);
      if (!keepAxes) {
        v.setDomain(fn.x, fn.y, fn.z);
        v.setSurface(fn.f);
        mapBack2(p2, fn);
      }
      ps.setDomain(sl.dom, rangeOf(sl.g, sl.dom));
      ps.axes({ xLabel: wrt, yLabel: 'z' });
      dRange = rangeOf(sl.dg, sl.dom);
      if (dRange[0] > 0) dRange[0] = -0.08 * dRange[1];
      if (dRange[1] < 0) dRange[1] = -0.08 * dRange[0];
      pd.setDomain(sl.dom, dRange);
      pd.axes({ xLabel: wrt, yLabel: '∂f/∂' + wrt });
      const c = fmt(sl.c, 2);
      cap1.textContent = T.a.capSlice(wrt, sl.other, c);
      cap2.textContent = T.a.capD(wrt, sl.other, c);
      formula.set('$f(x, y) = ' + fn.tex + '$,   $\\dfrac{\\partial f}{\\partial ' + wrt + '} = ' + (wrt === 'x' ? fn.fxTex : fn.fyTex) + '$');
      fig.readout.replaceChildren();
      ro = MC.fig.readout(fig.readout, [
        { key: 'p', label: T.point },
        { key: 'f', label: T.value },
        { key: 'd', label: '$\\partial f / \\partial ' + wrt + '$' },
        { key: 'q', label: T.a.q },
      ]);
      draw();
    }

    function draw() {
      if (!sl) return;
      const s = scene;
      const cls = wrt === 'x' ? 'accent' : 'warm';
      const [a, b] = sl.dom;
      const st = s ? s.key : 'end';
      const order = ['surface', 'fix', 'slice', 'secant', 'tangent', 'sweep', 'end'];
      const at = (k) => order.indexOf(st) >= order.indexOf(k);
      const span = b - a;
      // что показать в этом кадре
      let cut = sl.c; // положение секущей плоскости
      let traced = 1; // доля нарисованного среза
      let cur = sl.s0; // текущая точка на срезе
      let h = null;
      let tanLen = 1;
      let dTo = at('sweep') ? 1 : 0;
      if (st === 'surface') v.setView(v.az0 - 0.9 * (1 - s.e), v.el0 + 0.15 * (1 - s.e));
      else if (s && s.key === 'fix' && s.u === 0) v.resetView();
      if (st === 'fix') {
        const otherDom = wrt === 'x' ? fn.y : fn.x;
        cut = lerp(otherDom[1], sl.c, s.e);
        traced = 0;
      }
      if (st === 'slice') traced = s.e;
      if (st === 'secant') {
        const h0 = span * 0.25 * (sl.s0 + span * 0.25 <= b + 1e-9 ? 1 : -1);
        h = h0 * (1 - s.e) + h0 * 0.004;
        tanLen = 0;
      }
      if (st === 'tangent') tanLen = s.e;
      if (st === 'surface' || st === 'fix' || st === 'slice') tanLen = 0;
      if (st === 'sweep') {
        if (s.u < 0.12) {
          cur = lerp(sl.s0, a, P3.ease(s.u / 0.12));
          dTo = 0;
        } else if (s.u < 0.86) {
          const w = (s.u - 0.12) / 0.74;
          cur = lerp(a, b, w);
          dTo = w;
        } else cur = lerp(b, sl.s0, P3.ease((s.u - 0.86) / 0.14));
      }
      v.main.style.opacity = st === 'surface' ? String(0.15 + 0.85 * s.e) : '';
      const P0 = sl.at(cur);
      const k = sl.dg(cur);

      /* ---- пространство ---- */
      if (view === '3d') {
      v.begin();
      if (at('fix')) {
        const o3 = (t, w) => (wrt === 'x' ? [lerp(fn.x[0], fn.x[1], t), cut, lerp(fn.z[0], fn.z[1], w)] : [cut, lerp(fn.y[0], fn.y[1], t), lerp(fn.z[0], fn.z[1], w)]);
        v.patch3(o3, 24, 5, 'p3-plane ' + cls, { outline: 'p3-edge ' + cls });
        const cutAt = wrt === 'x' ? (t) => [t, cut, fn.f(t, cut)] : (t) => [cut, t, fn.f(cut, t)];
        if (st === 'fix') v.line3(curvePts(cutAt, a, b), 'curve thin ' + cls, { bias: 0.04 });
        v.floorPath([[wrt === 'x' ? [fn.x[0], cut] : [cut, fn.y[0]], wrt === 'x' ? [fn.x[1], cut] : [cut, fn.y[1]]]], 'curve thin dash ' + cls);
      }
      if (at('slice') && traced > 0) v.line3(curvePts(sl.at, a, a + span * traced), 'curve thick ' + cls, { bias: 0.05 });
      if (at('slice')) {
        v.dot3(P0[0], P0[1], P0[2], 'ink', 5.5);
        v.line3([P0, [P0[0], P0[1], fn.z[0]]], 'drop', { bias: 0 });
        v.floorDot(P0[0], P0[1], 'ink', 3);
      }
      const dir = wrt === 'x' ? [1, 0, k] : [0, 1, k];
      if (h !== null) {
        const Q = sl.at(sl.s0 + h);
        const ds = (Q[2] - P0[2]) / h;
        const sd = wrt === 'x' ? [1, 0, ds] : [0, 1, ds];
        v.line3(linePts(P0, sd, clipLine(fn, P0, sd, -span, span)), 'curve teal', { bias: 0.06 });
        v.dot3(Q[0], Q[1], Q[2], 'teal', 4.5);
      }
      if (tanLen > 0) {
        const half = span * 0.3 * tanLen;
        v.line3(linePts(P0, dir, clipLine(fn, P0, dir, -half, half)), 'curve ink', { bias: 0.07 });
      }
      v.render();
      }

      /* ---- карта сверху ---- */
      if (view === '2d') {
        p2.clear();
        const xy = (t, c0 = sl.c) => (wrt === 'x' ? [t, c0] : [c0, t]);
        if (at('slice')) {
          const lv = p2.contours(fn.f, [P0[2]], { nx: 110, layer: 'main' });
          lv.setAttribute('class', 'lvl');
        }
        if (at('fix')) p2.path([xy(a, cut), xy(b, cut)], 'curve thin dash ' + cls);
        if (at('slice') && traced > 0) p2.path([xy(a), xy(a + span * traced)], 'curve thick ' + cls);
        if (h !== null) {
          const Q = xy(sl.s0 + h);
          p2.path([xy(sl.s0), Q], 'curve thick teal');
          p2.dot(Q[0], Q[1], 'teal', 4.5);
        }
        if (tanLen > 0 && Math.abs(k) > 1e-9) {
          // стрелка вдоль переменной в сторону роста f; длина — по величине наклона
          const len = span * 0.24 * Math.min(1, Math.abs(k) / gradScale(fn) + 0.15) * tanLen;
          const tip = xy(cur + Math.sign(k) * len);
          const P2 = xy(cur);
          p2.arrow(P2[0], P2[1], tip[0], tip[1], 'ink');
          if (tanLen > 0.9) p2.text(tip[0], tip[1], '∂f/∂' + wrt + ' = ' + fmt(k, 2), 'lbl ink', { dx: 0, dy: wrt === 'x' ? -10 : 0, anchor: 'middle' });
        }
        {
          const P2 = xy(cur);
          if (!s) {
            p2.handle(P2[0], P2[1], (pt) => {
              const nv = U.clamp(wrt === 'x' ? pt.x : pt.y, a, b);
              if (wrt === 'x') p[0] = nv;
              else p[1] = nv;
              setup(true);
            }, 'ink');
          } else p2.dot(P2[0], P2[1], 'ink', 5.5);
        }
      }

      /* ---- срез на плоскости ---- */
      ps.clear();
      if (at('slice')) {
        if (traced < 1) ps.fn(sl.g, 'curve faint', { from: a, to: b });
        ps.fn(sl.g, 'curve ' + cls, { from: a, to: a + span * Math.max(traced, 1e-3) });
        if (h !== null) {
          const q = (sl.g(sl.s0 + h) - sl.g(sl.s0)) / h;
          ps.lineSlope(sl.s0, sl.g(sl.s0), q, 'curve teal');
          ps.dot(sl.s0 + h, sl.g(sl.s0 + h), 'teal', 4.5);
          ps.seg(sl.s0 + h, ps.yd[0], sl.s0 + h, sl.g(sl.s0 + h), 'guide');
        }
        if (tanLen > 0) {
          const half = span * 0.5 * tanLen;
          ps.seg(cur - half, P0[2] - k * half, cur + half, P0[2] + k * half, 'curve thin');
          if (!s) {
            // треугольник наклона: шаг 1 по переменной, подъём ∂f/∂·1
            const run = Math.min(1, span / 5) * (cur + Math.min(1, span / 5) <= b ? 1 : -1);
            ps.seg(cur, P0[2], cur + run, P0[2], 'leg');
            ps.seg(cur + run, P0[2], cur + run, P0[2] + k * run, 'leg');
            ps.text(cur + run / 2, P0[2], fmt(Math.abs(run), 2), 'tick-label', { dy: k * run > 0 ? 14 : -6, anchor: 'middle' });
            ps.text(cur + run, P0[2] + (k * run) / 2, fmt(k * run, 2), 'tick-label', { dx: run > 0 ? 6 : -6, anchor: run > 0 ? 'start' : 'end' });
          }
        }
        if (!s) {
          ps.handle(cur, P0[2], (pt) => {
            const nv = U.clamp(pt.x, a, b);
            if (wrt === 'x') p[0] = nv;
            else p[1] = nv;
            setup(true);
          }, 'ink');
        } else ps.dot(cur, P0[2], 'ink', 5.5);
      }

      /* ---- наклон вдоль среза ---- */
      pd.clear();
      if (dTo > 0) pd.fn(sl.dg, 'curve ' + cls, { from: a, to: a + span * Math.max(dTo, 1e-3) });
      if (dTo > 0 && dTo < 1) pd.fn(sl.dg, 'curve faint', { from: a + span * dTo, to: b });
      if (at('tangent') && tanLen > 0) {
        pd.seg(cur, 0, cur, k, 'guide');
        pd.dot(cur, k, 'ink', 5);
      }

      /* ---- табло и подсказка ---- */
      ro.set('p', ptStr(wrt === 'x' ? [cur, sl.c] : [sl.c, cur]), 'accent');
      ro.set('f', fmt(P0[2], 3));
      ro.set('d', at('tangent') ? fmt(k, 3) : '—', cls);
      if (h !== null) ro.set('q', fmt((sl.g(sl.s0 + h) - sl.g(sl.s0)) / h, 3), 'teal');
      else ro.set('q', '—');
      const c = fmt(sl.c, 2);
      const ptx = ptStr(wrt === 'x' ? [cur, sl.c] : [sl.c, cur]);
      if (view === 'graph') return graph.set(key, p, wrt);
      if (st === 'surface') setNote(fig, T.a.surface);
      else if (st === 'fix') setNote(fig, (view === '2d' ? T.a.fix2 : T.a.fix)(wrt, sl.other, c));
      else if (st === 'slice') setNote(fig, T.a.slice(wrt, sl.other, c));
      else if (st === 'secant') setNote(fig, T.a.secant(fmt(h, 3), fmt((sl.g(sl.s0 + h) - sl.g(sl.s0)) / h, 3)));
      else if (st === 'tangent') setNote(fig, T.a.tangent(wrt, ptx, fmt(k, 3)));
      else if (st === 'sweep') setNote(fig, T.a.sweep(wrt, sl.other, c));
      else setNote(fig, T.a.final(wrt, ptx, fmt(k, 3)));
    }
    setup();
  });

  /* ==================== рисунок 3: касательная плоскость и градиент ==================== */
  MC.widget('tangent-plane', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: kick(T.b.kicker, cfg), title: T.b.title });
    const L = layout(fig, 1);
    let key = (cfg && cfg.fn) || 'hill';
    let fn = SURF[key];
    let p = fn.p.slice();
    let gmax = gradScale(fn);
    let scene = null;
    const show = [true, true, true, true];
    let view = '3d';
    const V = viewSwitch(L, L.W3, L.H3, (vw) => {
      view = vw;
      L.right.hidden = vw !== '3d';
      tl.el.hidden = vw === 'graph';
      graph.tlEl.hidden = vw !== 'graph';
      if (vw === 'graph') {
        tl.toEnd();
        graph.play();
      } else graph.stop();
      draw();
    });
    const p2 = V.p2;
    const v = new P3(V.box3, { width: L.W3, height: L.H3, x: fn.x, y: fn.y, z: fn.z, label: T.aria3, onview: () => draw() });
    hint(V.box3);
    const graph = graphView(V.boxG, L.W3, (t) => setNote(fig, t));
    const cm = cell(L.right);
    const capMap = caption(cm);
    capMap.textContent = T.b.capMap;
    const map = new MC.Plot(cm, { width: L.W2, height: Math.round(L.W2 * 0.86), x: fn.x, y: fn.y, equal: true, margin: { l: 30, r: 10, t: 10, b: 26 } });
    const mapSide = map;
    const formula = formulaLine(fig.controls);
    const choose = fnSeg(key, (k) => {
      key = k;
      fn = SURF[k];
      p = fn.p.slice();
      setup();
      tl.playFrom('xline');
    });
    const checks = T.b.show.map((label, i) => MC.fig.check(label, true, (on) => {
      show[i] = on;
      if (i === 3) mapBack();
      draw();
    }));
    const tl = P3.timeline({
      host: el, text: tlText,
      stages: [
        { key: 'xline', label: T.b.stages[0], dur: 2.2, detail: T.b.det.xline },
        { key: 'yline', label: T.b.stages[1], dur: 2.2, detail: T.b.det.yline },
        { key: 'plane', label: T.b.stages[2], dur: 2.2, detail: T.b.det.plane },
        { key: 'grad', label: T.b.stages[3], dur: 3, detail: T.b.det.grad },
        { key: 'tour', label: T.b.stages[4], dur: 7, detail: T.b.det.tour },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        draw();
      },
    });
    const checkRow = H('div', { class: 'row p3-checks' }, ...checks.map((c) => c.el));
    fig.controls.append(V.seg.el, choose.el, checkRow, tl.el, graph.tlEl);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'p', label: T.point },
      { key: 'f', label: T.value },
      { key: 'fx', label: '$\\partial f / \\partial x$' },
      { key: 'fy', label: '$\\partial f / \\partial y$' },
      { key: 'g', label: '$|\\nabla f|$' },
    ]);
    let iso = [];

    function mapBack() {
      map.back.replaceChildren();
      map.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
      if (show[3]) map.contours(fn.f, levelsOf(fn, 13), { nx: 110, major: (c, i) => i % 3 === 1 });
      mapBack2(p2, fn, show[3]);
    }
    function setup() {
      gmax = gradScale(fn);
      v.setDomain(fn.x, fn.y, fn.z);
      v.setSurface(fn.f);
      map.setDomain(fn.x, fn.y);
      mapBack();
      iso = P3.isolines(fn.f, fn.x, fn.y, levelsOf(fn, 9), 48);
      formula.set('$f(x, y) = ' + fn.tex + '$,   $\\dfrac{\\partial f}{\\partial x} = ' + fn.fxTex + '$,   $\\dfrac{\\partial f}{\\partial y} = ' + fn.fyTex + '$');
      draw();
    }
    /** Обход по окружности вокруг центра функции, начиная и заканчивая в выбранной точке. */
    function tourPoint(u) {
      const c = fn.c;
      let r = Math.hypot(p[0] - c[0], p[1] - c[1]);
      let a0 = Math.atan2(p[1] - c[1], p[0] - c[0]);
      if (r < 0.15 * (fn.x[1] - fn.x[0])) {
        r = 0.15 * (fn.x[1] - fn.x[0]);
        a0 = 0;
      }
      const a = a0 + 2 * Math.PI * u;
      return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
    }

    function draw() {
      const s = scene;
      const st = s ? s.key : 'end';
      const order = ['xline', 'yline', 'plane', 'grad', 'tour', 'end'];
      const at = (k) => order.indexOf(st) >= order.indexOf(k);
      const q = st === 'tour' ? tourPoint(s.e) : p;
      const z0 = fn.f(q[0], q[1]);
      const fx = fn.fx(q[0], q[1]);
      const fy = fn.fy(q[0], q[1]);
      const g = Math.hypot(fx, fy);
      const P0 = [q[0], q[1], z0];
      const sx = fn.x[1] - fn.x[0];
      const xGrow = st === 'xline' ? s.e : 1;
      const yGrow = st === 'yline' ? s.e : at('yline') ? 1 : 0;
      const pGrow = st === 'plane' ? s.e : at('plane') ? 1 : 0;
      const gGrow = st === 'grad' ? s.e : at('grad') ? 1 : 0;
      const L0 = (1.15 * g) / gmax; // длина стрелки градиента на карте и на дне, в единицах x

      if (view === '3d') {
      v.begin();
      if (show[3]) iso.forEach((lv) => v.floorPath(lv.segs, 'p3-contour'));
      if (show[0]) {
        const xs = (t) => [t, q[1], fn.f(t, q[1])];
        const ys = (t) => [q[0], t, fn.f(q[0], t)];
        v.line3(curvePts(xs, fn.x[0], lerp(fn.x[0], fn.x[1], xGrow)), 'curve thick accent', { bias: 0.05 });
        if (yGrow > 0) v.line3(curvePts(ys, fn.y[0], lerp(fn.y[0], fn.y[1], yGrow)), 'curve thick warm', { bias: 0.05 });
        const hx = sx * 0.3 * xGrow;
        if (xGrow > 0) v.line3(linePts(P0, [1, 0, fx], clipLine(fn, P0, [1, 0, fx], -hx, hx)), 'curve accent', { bias: 0.08 });
        const hy = sx * 0.3 * yGrow;
        if (yGrow > 0) v.line3(linePts(P0, [0, 1, fy], clipLine(fn, P0, [0, 1, fy], -hy, hy)), 'curve warm', { bias: 0.08 });
      }
      if (show[1] && pGrow > 0) {
        const zs = fn.z[1] - fn.z[0];
        // плоскость не обрезаем по коробке, но и не даём ей выйти за неё больше чем на четверть высоты
        const room = Math.min(fn.z[1] - z0, z0 - fn.z[0]) + 0.25 * zs;
        const r = Math.min(sx * 0.24, room / (Math.abs(fx) + Math.abs(fy) + 1e-9)) * pGrow;
        v.patch3((a, b) => {
          const dx = (2 * a - 1) * r;
          const dy = (2 * b - 1) * r;
          return [q[0] + dx, q[1] + dy, z0 + fx * dx + fy * dy];
        }, 16, 16, 'p3-tplane', { bias: 0.035, outline: 'p3-edge teal', ghost: 'p3-edge teal ghost' });
      }
      v.dot3(P0[0], P0[1], P0[2], 'ink', 5.5, { bias: 0.1 });
      v.line3([P0, [q[0], q[1], fn.z[0]]], 'drop', { bias: 0 });
      v.floorDot(q[0], q[1], 'ink', 3);
      if (show[2] && gGrow > 0 && g > 1e-6) {
        const k = (L0 / g) * gGrow;
        v.floorArrow(q[0], q[1], q[0] + fx * k, q[1] + fy * k, 'ink');
        // на касательной плоскости: подъём по направлению ∇f
        const len = Math.min(0.22 * sx, L0) * gGrow;
        const ux = fx / g;
        const uy = fy / g;
        v.arrow3(P0, [q[0] + ux * len, q[1] + uy * len, U.clamp(z0 + g * len, fn.z[0], fn.z[1])], 'ink', { sorted: true, bias: 0.12 });
      }
      v.render();
      }

      /* ---- карта (сбоку в 3D, во всю ширину в 2D) ---- */
      const map = view === '2d' ? p2 : mapSide;
      map.clear();
      if (view === '2d' && show[1] && pGrow > 0 && g > 1e-6) {
        // касательная плоскость сверху: прямые fx·dx + fy·dy = c (её линии уровня) и настоящие линии уровня рядом
        // шаг уровней — чтобы в круге радиуса r поместились по три линии с каждой стороны
        const r = sx * 0.2 * pGrow;
        const dz = (sx * 0.2 * g) / 3.6;
        const lv2 = map.contours(fn.f, [-3, -2, -1, 1, 2, 3].map((m) => z0 + m * dz), { nx: 160, layer: 'main' });
        lv2.setAttribute('class', 'lvl2');
        const cid = MC.util.uid('tpc');
        lv2.appendChild(MC.svg('clipPath', { id: cid }, MC.svg('circle', { cx: r2(map.sx(q[0])), cy: r2(map.sy(q[1])), r: r2(Math.abs(map.sx(q[0] + r) - map.sx(q[0]))) })));
        lv2.setAttribute('clip-path', 'url(#' + cid + ')');
        for (let m = -3; m <= 3; m++) {
          const off = (m * dz) / g; // расстояние от точки вдоль ∇f
          if (Math.abs(off) >= r) continue;
          const half = Math.sqrt(r * r - off * off);
          const bx = q[0] + (fx / g) * off;
          const by = q[1] + (fy / g) * off;
          map.seg(bx - (fy / g) * half, by + (fx / g) * half, bx + (fy / g) * half, by - (fx / g) * half, 'curve teal' + (m ? ' thin' : ''));
        }
      }
      if (show[3]) {
        const lv = map.contours(fn.f, [z0], { nx: 110, layer: 'main' });
        lv.setAttribute('class', 'lvl');
      }
      if (show[0]) {
        map.seg(fn.x[0], q[1], lerp(fn.x[0], fn.x[1], xGrow), q[1], 'curve thin dash accent');
        if (yGrow > 0) map.seg(q[0], fn.y[0], q[0], lerp(fn.y[0], fn.y[1], yGrow), 'curve thin dash warm');
      }
      if (show[2] && gGrow > 0 && g > 1e-6) {
        const k = L0 / g;
        const ex = q[0] + fx * k * Math.min(1, gGrow * 3);
        map.arrow(q[0], q[1], ex, q[1], 'accent');
        if (gGrow > 0.33) map.arrow(ex, q[1], ex, q[1] + fy * k * Math.min(1, (gGrow - 0.33) * 3), 'warm');
        if (gGrow > 0.66) {
          const w = Math.min(1, (gGrow - 0.66) * 3);
          map.arrow(q[0], q[1], q[0] + fx * k * w, q[1] + fy * k * w, 'ink');
          if (w > 0.9) map.text(q[0] + fx * k, q[1] + fy * k, '∇f', 'lbl ink', { dx: 6, dy: -6 });
        }
      }
      if (!s) {
        map.handle(q[0], q[1], (pt) => {
          p = [U.clamp(pt.x, fn.x[0] + 0.05, fn.x[1] - 0.05), U.clamp(pt.y, fn.y[0] + 0.05, fn.y[1] - 0.05)];
          draw();
        }, 'ink');
      } else map.dot(q[0], q[1], 'ink', 5.5);

      ro.set('p', ptStr(q), 'accent');
      ro.set('f', fmt(z0, 3));
      ro.set('fx', fmt(fx, 3), 'accent');
      ro.set('fy', fmt(fy, 3), 'warm');
      ro.set('g', fmt(g, 3));
      const eq = 'z = ' + fmt(z0, 3) + ' ' + sgn(fx) + ' ' + fmt(Math.abs(fx), 3) + '·(x ' + sgn(-q[0]) + ' ' + fmt(Math.abs(q[0]), 2) + ') ' + sgn(fy) + ' ' + fmt(Math.abs(fy), 3) + '·(y ' + sgn(-q[1]) + ' ' + fmt(Math.abs(q[1]), 2) + ')';
      if (view === 'graph') return graph.set(key, q, 'both');
      if (st === 'xline') setNote(fig, T.b.xline(fmt(fx, 3)));
      else if (st === 'yline') setNote(fig, T.b.yline(fmt(fy, 3)));
      else if (st === 'plane') setNote(fig, view === '2d' ? T.b.plane2 : T.b.plane);
      else if (st === 'grad') setNote(fig, T.b.grad(fmt(fx, 3), fmt(fy, 3)));
      else if (st === 'tour') setNote(fig, T.b.tour);
      else if (g < 1e-3) setNote(fig, T.b.flat, 'ok');
      else setNote(fig, T.b.final(eq));
    }
    const sgn = (x) => (x < 0 ? '−' : '+');
    setup();
  });

  /* ==================== рисунок 4: производная по направлению ==================== */
  MC.widget('directional', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: kick(T.c.kicker, cfg), title: T.c.title });
    const L = layout(fig, 2);
    let key = (cfg && cfg.fn) || 'bowl';
    let fn = SURF[key];
    let p = fn.p.slice();
    let phi = 0;
    let scene = null;
    let view = '3d';
    const V = viewSwitch(L, L.W3, L.H3, (vw) => {
      view = vw;
      L.right.hidden = vw === 'graph';
      cm.hidden = vw === '2d';
      tl.el.hidden = vw === 'graph';
      graph.tlEl.hidden = vw !== 'graph';
      if (vw === 'graph') {
        tl.toEnd();
        graph.play();
      } else graph.stop();
      draw();
    });
    const p2 = V.p2;
    const v = new P3(V.box3, { width: L.W3, height: L.H3, x: fn.x, y: fn.y, z: fn.z, label: T.aria3, onview: () => draw() });
    hint(V.box3);
    const graph = graphView(V.boxG, L.W3, (t) => setNote(fig, t));
    const H2 = Math.round(L.W2 * (L.two ? 0.86 : 0.7));
    const cm = cell(L.right);
    const cc = cell(L.right);
    const capMap = caption(cm);
    capMap.textContent = T.c.capMap;
    const mapSide = new MC.Plot(cm, { width: L.W2, height: H2, x: fn.x, y: fn.y, equal: true, margin: { l: 30, r: 10, t: 8, b: 24 } });
    const capPlot = caption(cc);
    capPlot.textContent = T.c.capPlot;
    const cp = new MC.Plot(cc, { width: L.W2, height: H2, x: [0, 360], y: [-1, 1], margin: { l: 40, r: 12, t: 16, b: 26 } });
    const formula = formulaLine(fig.controls);
    const choose = fnSeg(key, (k) => {
      key = k;
      fn = SURF[k];
      p = fn.p.slice();
      setup();
      tl.playFrom('turn');
    });
    const ang = MC.fig.slider({ label: T.c.phi, min: 0, max: 360, step: 1, value: 0, fmt: (x) => Math.round(x) + '°', oninput: (x) => {
      phi = (x * Math.PI) / 180;
      tl.toEnd();
      draw();
    } });
    const tl = P3.timeline({
      host: el, text: tlText,
      stages: [
        { key: 'turn', label: T.c.stages[0], dur: 7, detail: T.c.det.turn },
        { key: 'max', label: T.c.stages[1], dur: 2.2, detail: T.c.det.max },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        if (s.done) phi = theta();
        draw();
      },
    });
    fig.controls.append(V.seg.el, choose.el, ang.el, tl.el, graph.tlEl);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'phi', label: T.c.ang },
      { key: 'u', label: T.c.u },
      { key: 'd', label: T.c.d },
      { key: 'g', label: T.c.g },
    ]);
    const theta = () => {
      const t = Math.atan2(fn.fy(p[0], p[1]), fn.fx(p[0], p[1]));
      return t < 0 ? t + 2 * Math.PI : t;
    };
    const deg = (r) => {
      const d = Math.round((r * 180) / Math.PI) % 360;
      return d < 0 ? d + 360 : d;
    };

    function setup() {
      v.setDomain(fn.x, fn.y, fn.z);
      v.setSurface(fn.f);
      mapSide.setDomain(fn.x, fn.y);
      mapSide.back.replaceChildren();
      mapSide.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
      mapSide.contours(fn.f, levelsOf(fn, 13), { nx: 110, major: (c, i) => i % 3 === 1 });
      mapBack2(p2, fn);
      formula.set('$f(x, y) = ' + fn.tex + '$,   $D_{\\mathbf{u}} f = \\dfrac{\\partial f}{\\partial x}\\cos\\varphi + \\dfrac{\\partial f}{\\partial y}\\sin\\varphi$');
      phi = theta();
      cpAxes();
      draw();
    }
    function cpAxes() {
      const g = Math.hypot(fn.fx(p[0], p[1]), fn.fy(p[0], p[1])) || 1;
      cp.setDomain([0, 360], [-1.25 * g, 1.25 * g]);
      cp.axes({ xTicks: [0, 90, 180, 270, 360], xLabel: 'φ°' });
    }

    function draw() {
      const s = scene;
      const st = s ? s.key : 'end';
      let ph = phi;
      let traced = 1;
      if (st === 'turn') {
        ph = 2 * Math.PI * s.e;
        traced = s.e;
      } else if (st === 'max') {
        const th = theta();
        ph = lerp(0, th, s.e);
      }
      if (s) ang.set(deg(ph));
      const fx = fn.fx(p[0], p[1]);
      const fy = fn.fy(p[0], p[1]);
      const g = Math.hypot(fx, fy);
      const u = [Math.cos(ph), Math.sin(ph)];
      const D = fx * u[0] + fy * u[1];
      const z0 = fn.f(p[0], p[1]);
      const P0 = [p[0], p[1], z0];
      const tt = dirRange(fn, p, u);

      if (view === '3d') {
      v.begin();
      v.patch3((a, w) => {
        const t = lerp(tt[0], tt[1], a);
        return [p[0] + u[0] * t, p[1] + u[1] * t, lerp(fn.z[0], fn.z[1], w)];
      }, 22, 5, 'p3-plane teal', { outline: 'p3-edge teal' });
      v.line3(curvePts((t) => [p[0] + u[0] * t, p[1] + u[1] * t, fn.f(p[0] + u[0] * t, p[1] + u[1] * t)], tt[0], tt[1]), 'curve thick teal', { bias: 0.05 });
      const dir = [u[0], u[1], D];
      const half = (fn.x[1] - fn.x[0]) * 0.3;
      v.line3(linePts(P0, dir, clipLine(fn, P0, dir, -half, half)), 'curve ink', { bias: 0.08 });
      v.dot3(P0[0], P0[1], P0[2], 'ink', 5.5, { bias: 0.1 });
      v.line3([P0, [p[0], p[1], fn.z[0]]], 'drop', { bias: 0 });
      const ul = (fn.x[1] - fn.x[0]) * 0.22;
      v.floorArrow(p[0], p[1], p[0] + u[0] * ul, p[1] + u[1] * ul, 'teal');
      if (g > 1e-6) v.floorArrow(p[0], p[1], p[0] + (fx / g) * ul, p[1] + (fy / g) * ul, 'ink');
      v.render();
      }

      /* ---- карта: u, градиент и проекция (сбоку в 3D, во всю ширину в 2D) ---- */
      const map = view === '2d' ? p2 : mapSide;
      map.clear();
      map.path([[p[0] + u[0] * tt[0], p[1] + u[1] * tt[0]], [p[0] + u[0] * tt[1], p[1] + u[1] * tt[1]]], 'curve thin dash teal');
      const ulen = (fn.x[1] - fn.x[0]) * 0.25;
      const tip = [p[0] + u[0] * ulen, p[1] + u[1] * ulen];
      if (g > 1e-6) {
        const gx = p[0] + (fx / g) * ulen;
        const gy = p[1] + (fy / g) * ulen;
        map.arrow(p[0], p[1], gx, gy, 'ink');
        map.text(gx, gy, '∇f', 'lbl ink', { dx: -12 * (fy / g) - 4, dy: -12 * (fx / g) + 5, anchor: 'middle' });
        const pr = (D / g) * ulen; // проекция ∇f/|∇f|·ulen на u
        map.seg(gx, gy, p[0] + u[0] * pr, p[1] + u[1] * pr, 'guide');
        map.path([[p[0], p[1]], [p[0] + u[0] * pr, p[1] + u[1] * pr]], 'curve thick teal ghost');
      }
      map.arrow(p[0], p[1], tip[0], tip[1], 'teal');
      map.text(tip[0], tip[1], 'u', 'lbl', { dx: 12 * u[1] + 4, dy: 12 * u[0] + 5, anchor: 'middle' });
      if (!s) {
        map.handle(tip[0], tip[1], (pt) => {
          const a = Math.atan2(pt.y - p[1], pt.x - p[0]);
          phi = a < 0 ? a + 2 * Math.PI : a;
          ang.set(deg(phi));
          draw();
        }, 'teal');
        map.handle(p[0], p[1], (pt) => {
          p = [U.clamp(pt.x, fn.x[0] + 0.05, fn.x[1] - 0.05), U.clamp(pt.y, fn.y[0] + 0.05, fn.y[1] - 0.05)];
          cpAxes();
          draw();
        }, 'ink');
      } else map.dot(p[0], p[1], 'ink', 5.5);

      /* ---- график D_u f(φ) ---- */
      cp.clear();
      const curve = (d) => fx * Math.cos((d * Math.PI) / 180) + fy * Math.sin((d * Math.PI) / 180);
      if (traced < 1) cp.fn(curve, 'curve faint');
      cp.fn(curve, 'curve teal', { from: 0, to: Math.max(1, 360 * traced) });
      if (st !== 'turn' && g > 1e-6) {
        const th = (theta() * 180) / Math.PI;
        cp.seg(th, 0, th, g, 'guide');
        cp.dot(th, g, 'ink', 4.5);
        cp.text(th, g, '|∇f|', 'lbl ink', { dx: 8, dy: -6 });
      }
      cp.dot(0, fx, 'accent', 4.5);
      cp.text(0, fx, '∂f/∂x', 'lbl accent', { dx: 8, dy: fy > 0 ? 18 : -8 });
      cp.dot(90, fy, 'warm', 4.5);
      cp.text(90, fy, '∂f/∂y', 'lbl warm', { dx: 8, dy: -fx > 0 ? 18 : -8 });
      const dph = (((ph * 180) / Math.PI) % 360 + 360) % 360;
      cp.seg(dph, cp.yd[0], dph, cp.yd[1], 'guide');
      cp.dot(dph, D, 'teal', 6);

      ro.set('phi', deg(ph) + '°');
      ro.set('u', U.pt(u[0], u[1], 2), 'accent');
      ro.set('d', fmt(D, 3));
      ro.set('g', fmt(g, 3));
      if (view === 'graph') return graph.set(key, p, 'dir', { c: u[0], s: u[1] });
      if (st === 'turn') setNote(fig, T.c.turn(deg(ph), fmt(D, 3)));
      else if (st === 'max') setNote(fig, T.c.max(fmt(g, 3)));
      else if (g < 1e-3) setNote(fig, T.zero);
      else {
        const dd = deg(ph);
        const th = deg(theta());
        const near = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) <= 1;
        let extra = '';
        if (dd === 0) extra = T.c.isX;
        else if (dd === 90) extra = T.c.isY;
        if (near(dd, th)) extra += T.c.isMax;
        else if (near(dd, (th + 90) % 360) || near(dd, (th + 270) % 360)) extra += T.c.isLevel;
        setNote(fig, T.c.final(dd, fmt(D, 3)) + extra, near(dd, th) ? 'ok' : '');
      }
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
