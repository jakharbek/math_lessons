/* =====================================================================================
 * Урок «Рост функции» (articles/growth, critical-points, loss-landscape): вычисления (MC.growth).
 *
 * Чистая часть, работает в Node: функции рисунков с производными, вид точки по знакам слева и справа, наименьшее и
 * наибольшее значение на отрезке, квадратичная форма и её собственные значения, производная по направлению,
 * спуск по потерям двухслойной сети L(u, v) = ½(uv − 1)². Рисунки — widgets.js; числа текста сверяет growth.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const soft = (z) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));

  /** Гладкие функции: значение и производные d[0] = f, d[1] = f′, …, d[4]; отрезок показа и запись. */
  const FN = {
    cub: { tex: 'x^3-3x', d: [(x) => x ** 3 - 3 * x, (x) => 3 * x * x - 3, (x) => 6 * x, () => 6, () => 0], x: [-2.4, 2.4], y: [-4.4, 4.4], dy: [-4, 12] },
    par: { tex: '(x-1)^2-4', d: [(x) => (x - 1) ** 2 - 4, (x) => 2 * (x - 1), () => 2, () => 0, () => 0], x: [-2.6, 4.6], y: [-5, 7], dy: [-8, 8] },
    wells: { tex: R`\tfrac{x^4}{4}-x^2+\tfrac x4`, d: [(x) => x ** 4 / 4 - x * x + x / 4, (x) => x ** 3 - 2 * x + 0.25, (x) => 3 * x * x - 2, (x) => 6 * x, () => 6], x: [-2.4, 2.4], y: [-2, 2.2], dy: [-4, 4] },
    cube: { tex: 'x^3', d: [(x) => x ** 3, (x) => 3 * x * x, (x) => 6 * x, () => 6, () => 0], x: [-1.8, 1.8], y: [-4, 4], dy: [-1.5, 8] },
    quart: { tex: 'x^4', d: [(x) => x ** 4, (x) => 4 * x ** 3, (x) => 12 * x * x, (x) => 24 * x, () => 24], x: [-1.6, 1.6], y: [-1, 5], dy: [-10, 10] },
    cos: { tex: R`\cos x`, d: [Math.cos, (x) => -Math.sin(x), (x) => -Math.cos(x), Math.sin, Math.cos], x: [-4.4, 4.4], y: [-1.8, 1.8], dy: [-1.4, 1.4] },
    sig: { tex: R`\sigma(x)`, d: [sig, (x) => sig(x) * sig(-x), (x) => sig(x) * sig(-x) * (1 - 2 * sig(x))], x: [-6, 6], y: [-0.2, 1.2], dy: [-0.1, 0.35] },
    bce: { tex: R`-\ln\sigma(x)`, d: [(x) => soft(-x), (x) => -sig(-x), (x) => sig(x) * sig(-x)], x: [-5, 5], y: [-0.6, 5.4], dy: [-1.3, 0.5] },
  };
  const EPS = 1e-9;
  const sgn = (v, e = EPS) => (Math.abs(v) < e ? 0 : Math.sign(v));

  /** Соседи точки x на расстоянии δ: выше (+1), на той же высоте (0) или ниже (−1) — и что из этого видно. */
  function near(f, x, dl) {
    const [L, C, Rr] = [f(x - dl), f(x), f(x + dl)];
    const [l, r] = [sgn(L - C), sgn(Rr - C)];
    const kind = l < 0 && r > 0 ? 'right' : l > 0 && r < 0 ? 'left' : l > 0 && r > 0 ? 'min' : l < 0 && r < 0 ? 'max' : 'flat';
    return { L, C, R: Rr, l, r, kind };
  }
  /** Первая ненулевая производная порядка k ≥ 1 в точке x и вывод о точке: {k, v, kind}. */
  function byOrder(fn, x, e = 1e-6) {
    for (let k = 1; k < fn.d.length; k++) {
      const v = fn.d[k](x);
      if (Math.abs(v) < e) continue;
      if (k % 2 === 0) return { k, v, kind: v > 0 ? 'min' : 'max' };
      return { k, v, kind: k === 1 ? (v > 0 ? 'right' : 'left') : v > 0 ? 'flatup' : 'flatdown' };
    }
    return { k: 0, v: 0, kind: 'unknown' };
  }

  /* ---------------------------------------------------------------- атлас точек
   * f — функция около x₀ = 0 (dom — где определена), k — вид, l и r — односторонние производные
   * (Infinity — касательная вертикальна, null — не существует), s — вторая производная (null — нет). */
  const ATLAS = {
    grow: { tex: R`x+\tfrac{x^2}{2}`, f: (x) => x + x * x / 2, kind: 'right', l: 1, r: 1, s: 1 },
    min: { tex: 'x^2', f: (x) => x * x, kind: 'min', l: 0, r: 0, s: 2 },
    max: { tex: '-x^2', f: (x) => -x * x, kind: 'max', l: 0, r: 0, s: -2 },
    terrace: { tex: 'x^3', f: (x) => x ** 3, kind: 'right', l: 0, r: 0, s: 0 },
    infl: { tex: 'x^3-x', f: (x) => x ** 3 - x, kind: 'left', l: -1, r: -1, s: 0 },
    plateau: { tex: R`\max(0,\,|x|-0{,}6)^2`, f: (x) => Math.max(0, Math.abs(x) - 0.6) ** 2, kind: 'flat', l: 0, r: 0, s: 0 },
    kink: { tex: '|x|', f: Math.abs, kind: 'min', l: -1, r: 1, s: null },
    bend: { tex: R`\max(0{,}2x,\,x)`, f: (x) => Math.max(0.2 * x, x), kind: 'right', l: 0.2, r: 1, s: null },
    cusp: { tex: R`\sqrt{|x|}`, f: (x) => Math.sqrt(Math.abs(x)), kind: 'min', l: -Infinity, r: Infinity, s: null },
    vert: { tex: R`\sqrt[3]{x}`, f: Math.cbrt, kind: 'right', l: Infinity, r: Infinity, s: null },
    jump: { tex: R`\tfrac x2+[x\ge0]`, f: (x) => x / 2 + (x >= 0 ? 1 : 0), kind: 'right', l: null, r: 0.5, s: null, cut: true },
    edge: { tex: R`x,\ x\ge0`, f: (x) => (x >= 0 ? x : NaN), kind: 'min', l: null, r: 1, s: null, dom: [0, Infinity] },
    wild: { tex: R`x^2\sin\tfrac1x`, f: (x) => (x === 0 ? 0 : x * x * Math.sin(1 / x)), kind: 'none', l: 0, r: 0, s: null },
  };

  /** Наибольшее и наименьшее значения f на отрезке: кандидаты — концы и нули производной внутри. */
  function extremes(fn, a, b, zeros, open) {
    const c = zeros.filter((z) => z > a + EPS && z < b - EPS).map((x) => ({ x, y: fn.d[0](x), end: false }));
    c.push({ x: a, y: fn.d[0](a), end: true }, { x: b, y: fn.d[0](b), end: true });
    c.sort((p, q) => p.x - q.x);
    const hi = Math.max(...c.map((p) => p.y));
    const lo = Math.min(...c.map((p) => p.y));
    const at = (v) => c.filter((p) => Math.abs(p.y - v) < 1e-9);
    const got = (v) => at(v).some((p) => !open || !p.end);
    return { list: c, hi, lo, argHi: at(hi), argLo: at(lo), hasHi: got(hi), hasLo: got(lo) };
  }

  /* ---------------------------------------------------------------- две переменные */
  /** Собственные значения и векторы матрицы [[a, b], [b, c]]; λ₁ ≤ λ₂. */
  function eig(a, b, c) {
    const m = (a + c) / 2;
    const h = Math.hypot((a - c) / 2, b);
    const [l1, l2] = [m - h, m + h];
    const t = h < 1e-12 ? 0 : 0.5 * Math.atan2(2 * b, a - c); // направление λ₂
    return { l1, l2, v2: [Math.cos(t), Math.sin(t)], v1: [-Math.sin(t), Math.cos(t)], det: a * c - b * b };
  }
  /** Вид стационарной точки по собственным значениям. */
  function hessKind(l1, l2, e = 1e-9) {
    const [p, q] = [sgn(l1, e), sgn(l2, e)];
    if (p * q < 0) return 'saddle';
    if (p > 0 && q > 0) return 'min';
    if (p < 0 && q < 0) return 'max';
    return 'degenerate';
  }
  const FXY = {
    bowl: { tex: 'x^2+y^2', f: (x, y) => x * x + y * y, g: (x, y) => [2 * x, 2 * y], lv: [0.25, 1, 2.25, 4, 6.25, 9] },
    ravine: { tex: R`\tfrac{x^2}{2}+2y^2`, f: (x, y) => x * x / 2 + 2 * y * y, g: (x, y) => [x, 4 * y], lv: [0.25, 1, 2.25, 4, 6.25, 9] },
    saddle: { tex: 'x^2-y^2', f: (x, y) => x * x - y * y, g: (x, y) => [2 * x, -2 * y], lv: [-4, -2.25, -1, -0.25, 0, 0.25, 1, 2.25, 4] },
    study: { tex: 'x^3-3x+y^2', f: (x, y) => x ** 3 - 3 * x + y * y, g: (x, y) => [3 * x * x - 3, 2 * y], lv: [-3, -1.8, -1, 0, 1, 2, 3, 4.5, 6] },
  };
  const dirDer = (g, phi) => g[0] * Math.cos(phi) + g[1] * Math.sin(phi);

  /** Сеть ŷ = u·v·x на одном примере x = 1, y = 1: L = ½(uv − 1)². */
  const NET = {
    f: (u, v) => 0.5 * (u * v - 1) ** 2,
    g: (u, v) => [(u * v - 1) * v, (u * v - 1) * u],
    h: (u, v) => [v * v, 2 * u * v - 1, u * u],
  };
  function descend(u, v, eta, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const g = NET.g(u, v);
      out.push({ u, v, L: NET.f(u, v), g: Math.hypot(...g) });
      u -= eta * g[0];
      v -= eta * g[1];
      if (!Number.isFinite(u) || Math.abs(u) > 1e3) break;
    }
    return out;
  }
  const stepsTo = (path, L) => path.findIndex((p) => p.L < L);

  /* ---------------------------------------------------------------- тренировка «Назовите точку» */
  const Q = [
    ['cub', -1.7], ['cub', -1], ['cub', 0], ['cub', 1], ['cub', 1.8], ['cub', -0.5],
    ['par', 1], ['par', -1], ['par', 3], ['par', 0.2],
    ['cube', 0], ['cube', 0.9], ['quart', 0], ['quart', -0.9],
    ['cos', 0], ['cos', Math.PI], ['cos', 1.4], ['cos', -Math.PI],
    ['bce', 0], ['bce', -2], ['sig', 0], ['sig', 1.5],
    ['kink', 0], ['bend', 0], ['cusp', 0], ['terrace', 0],
  ];
  const KIND_FLIP = { right: 'left', left: 'right', min: 'max', max: 'min', flat: 'flat' };
  const KIND_MIR = { right: 'left', left: 'right', min: 'min', max: 'max', flat: 'flat' };
  /** Вопрос: кривая (может быть отражена по x или перевёрнута), точка и верный вид. */
  function question(r) {
    const [id, x0] = Q[Math.floor(r() * Q.length)];
    const at = ATLAS[id];
    const base = at ? at.f : FN[id].d[0];
    let kind = at ? (id === 'terrace' ? 'flat' : at.kind) : byOrder(FN[id], x0).kind;
    if (kind === 'flatup' || kind === 'flatdown') kind = 'flat';
    const mir = r() < 0.5 ? -1 : 1;
    const neg = r() < 0.5 ? -1 : 1;
    if (mir < 0) kind = KIND_MIR[kind];
    if (neg < 0) kind = KIND_FLIP[kind];
    const xr = at ? [-1.6, 1.6] : FN[id].x;
    const f = (x) => neg * base(mir * x);
    const smooth = !(id === 'kink' || id === 'bend' || id === 'cusp');
    const slope = smooth ? (at ? 0 : neg * mir * FN[id].d[1](x0)) : null;
    return { id, x: mir * x0 || 0, f, kind, smooth, slope, xr: mir < 0 ? [-xr[1], -xr[0]] : xr.slice() };
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  MC.growth = { FN, ATLAS, FXY, NET, sig, soft, sgn, near, byOrder, extremes, eig, hessKind, dirDer, descend, stepsTo, question, rng, Q };
})(typeof window !== 'undefined' ? window : globalThis);
