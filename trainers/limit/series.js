/* =====================================================================================
 * Тренажёр «Предел»: движок пределов (MC.limSeries) — разложение функции у точки, а не подстановка близких чисел.
 *
 * Аргумент заменяется малым t → 0+: x = a + t, x = a − t, x = 1/t или x = −1/t. Каждая функция превращается в «росток»
 *   e^{E} · ( Σ c·t^p·ℓ^q + погрешность порядка t^{p₀}ℓ^{q₀} ),   ℓ = ln(1/t) → +∞,
 * где E — растущие слагаемые показателя (x, x², 1/t…). Главный член ростка даёт предел точно: 0/0, ∞/∞, ∞ − ∞, 1^∞, ln x против
 * степени и экспоненты. Синус и косинус от бесконечности — ограниченное колебание: погрешность порядка t⁰.
 *
 *   at(src)                 — точка: {v, side: 0 | 1 | −1, inf, tex}; '2', 'pi/2', 'inf', '-inf', '0+', '0-';
 *   germ(ast, pt, side, v)  — росток функции (или null, если функция не разложена);
 *   limit(ast, pt, o)       — {kind: 'num' | 'inf' | '-inf' | 'none' | 'unknown', v, left, right, why, how}: why — 'sides' | 'osc' | 'domain';
 *                             how = 'series' | 'numeric' (запасной путь: числа вблизи точки);
 *   lead(ast, pt, side)     — главный член {c, p, q, E}: f ~ c·t^p·ℓ^q;
 *   form(ast, pt)           — что даёт подстановка: 'num' | '0/0' | 'inf/inf' | 'c/0' | 'inf-inf' | '0*inf' | '1^inf' | '0^0' | 'inf^0' | 'inf' | 'osc';
 *   exact(v)                — {tex, src}: 3/4, √2/4, e², ln 2, π/3 — или null.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.expr;
  const K = 14; // сколько слагаемых ряда берём
  const CAP = 60; // сколько членов ростка храним
  const INF = Infinity;
  const TOP = [INF, 0]; // «погрешности нет»
  class Fail extends Error {}
  const fail = (m) => { throw new Fail(m); };

  /* ------------------------------------ порядок членов ------------------------------------ */
  const eq0 = (x) => Math.abs(x) < 1e-9;
  /** < 0, если t^p ℓ^q крупнее, чем t^r ℓ^s, при t → 0+. */
  const cmp = (a, b) => (eq0(a[0] - b[0]) || a[0] === b[0] ? (eq0(a[1] - b[1]) ? 0 : b[1] - a[1]) : a[0] - b[0]);
  const pq = (m) => [m.p, m.q];
  const minO = (a, b) => (cmp(a, b) <= 0 ? a : b);
  /** Собрать члены: сложить равные, убрать взаимно уничтоженные и то, что меньше погрешности. */
  function norm(list, o) {
    const s = list.filter((m) => m.c !== 0 && cmp(pq(m), o) < 0).sort((a, b) => cmp(pq(a), pq(b)));
    const out = [];
    for (let i = 0; i < s.length;) {
      let c = 0;
      let big = 0;
      let j = i;
      while (j < s.length && cmp(pq(s[i]), pq(s[j])) === 0) { c += s[j].c; big = Math.max(big, Math.abs(s[j].c), s[j].b || 0); j++; }
      if (Math.abs(c) > 2e-12 * big) out.push({ c, p: s[i].p, q: s[i].q, b: big });
      i = j;
    }
    if (out.length > CAP) { const cut = out[CAP]; return { S: out.slice(0, CAP), o: minO(o, pq(cut)) }; }
    return { S: out, o };
  }
  const mk = (list, o = TOP, E = []) => { const n = norm(list, o); return { S: n.S, o: n.o, E }; };
  const konst = (c) => { if (!Number.isFinite(c)) fail('big'); return mk(Math.abs(c) < 1e-15 ? [] : [{ c, p: 0, q: 0 }]); };
  const lead = (g) => g.S[0] || null;
  const isZero = (g) => !g.S.length && g.o[0] === INF;
  /** Порядок величины ростка (главный член или погрешность). */
  const sizeOf = (g) => (g.S.length ? pq(g.S[0]) : g.o);

  /* ------------------------------------ показатель E ------------------------------------ */
  const addE = (a, b, k = 1) => norm(a.concat(b.map((m) => ({ c: k * m.c, p: m.p, q: m.q }))), TOP).S;
  /** Знак растущего показателя: +1 — e^{E} → ∞, −1 — → 0, 0 — показателя нет. */
  const signE = (E) => (E.length ? Math.sign(E[0].c) : 0);

  /* ------------------------------------ арифметика ростков ------------------------------------ */
  let dropped = false; // в этом расчёте уже отброшено экспоненциально малое слагаемое
  function add(a, b) {
    if (isZero(a)) return b;
    if (isZero(b)) return a;
    const d = signE(addE(a.E, b.E, -1));
    if (d) { dropped = true; return d > 0 ? a : b; } // другое слагаемое экспоненциально мало
    const r = mk(a.S.concat(b.S), minO(a.o, b.o), a.E);
    // главное сократилось, а отброшенное осталось: при растущей экспоненте ответ неизвестен, иначе это «ноль с потерей»
    if (dropped && isZero(r)) { if (signE(a.E) > 0) fail('lost'); r.lossy = true; }
    return r;
  }
  const scale = (g, k) => (k === 0 ? konst(0) : { S: g.S.map((m) => ({ c: m.c * k, p: m.p, q: m.q, b: (m.b || Math.abs(m.c)) * Math.abs(k) })), o: g.o, E: g.E });
  const neg = (g) => scale(g, -1);
  const plus = (x, y) => (x[0] === INF || y[0] === INF ? TOP : [x[0] + y[0], x[1] + y[1]]);
  function mul(a, b) {
    if (isZero(a) || isZero(b)) {
      if ((a.lossy && signE(b.E) > 0) || (b.lossy && signE(a.E) > 0)) fail('lost');
      return Object.assign(konst(0), { lossy: a.lossy || b.lossy });
    }
    const o = minO(plus(a.o, sizeOf(b)), plus(b.o, sizeOf(a)));
    const out = [];
    a.S.forEach((m) => b.S.forEach((n) => out.push({ c: m.c * n.c, p: m.p + n.p, q: m.q + n.q })));
    return mk(out, o, addE(a.E, b.E));
  }
  /** Росток без главного члена, делённый на него: f = c·t^p·ℓ^q·e^E·(1 + δ), δ → 0. */
  function split(g) {
    const m = lead(g);
    if (!m) fail(g.o[0] === INF ? 'zero' : 'lost');
    const sh = (n) => ({ c: n.c / m.c, p: n.p - m.p, q: n.q - m.q });
    return { m, d: mk(g.S.slice(1).map(sh), g.o[0] === INF ? TOP : [g.o[0] - m.p, g.o[1] - m.q]) };
  }
  /** Σ aₖ δ^k при δ → 0; погрешность — порядок отброшенного слагаемого. */
  function compose(coef, d) {
    let out = konst(coef(0));
    if (isZero(d)) return out;
    let pw = konst(1);
    let k = 1;
    for (; k <= K; k++) {
      pw = mul(pw, d);
      if (!pw.S.length) { out = mk(out.S, minO(out.o, pw.o)); return out; }
      const c = coef(k);
      if (c !== 0) out = add(out, scale(pw, c));
    }
    const s = sizeOf(d);
    return mk(out.S, minO(out.o, [s[0] * k, s[1] * k]));
  }
  function binom(r) { return (k) => { let c = 1; for (let i = 0; i < k; i++) c *= (r - i) / (i + 1); return c; }; }
  /** g^r; odd — корень нечётной степени (cbrt) от отрицательного. */
  function power(g, r, odd) {
    if (r === 0) return konst(1);
    if (isZero(g)) { if (r > 0) return konst(0); fail('zero'); }
    const { m, d } = split(g);
    const whole = Number.isInteger(r);
    if (m.c < 0 && !whole && !odd) fail('domain');
    const c = m.c < 0 && !whole ? -((-m.c) ** r) : m.c ** r;
    const s = compose(binom(r), d);
    return { S: s.S.map((n) => ({ c: n.c * c, p: n.p + m.p * r, q: n.q + m.q * r, b: (n.b || Math.abs(n.c)) * Math.abs(c) })), o: s.o[0] === INF ? TOP : [s.o[0] + m.p * r, s.o[1] + m.q * r], E: g.E.map((e) => ({ c: e.c * r, p: e.p, q: e.q })) };
  }
  const inv = (g) => power(g, -1);
  const big = (m) => cmp(pq(m), [0, 0]) < 0; // член стремится к бесконечности
  const flat = (m) => cmp(pq(m), [0, 0]) === 0;
  /** Росток → {inf: растущие члены, c: постоянная, d: малая часть}. */
  function parts(g) {
    if (g.E.length) { if (signE(g.E) > 0) fail('exp'); dropped = true; return { inf: [], c: 0, d: konst(0) }; }
    if (cmp(g.o, [0, 0]) <= 0) fail('lost');
    const k = g.S.find(flat);
    return { inf: g.S.filter(big), c: k ? k.c : 0, d: mk(g.S.filter((m) => !big(m) && !flat(m)), g.o) };
  }
  const fact = (k) => { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; };
  function exp(g) {
    const { inf, c, d } = parts(g);
    const ec = Math.exp(c);
    if (!Number.isFinite(ec) || ec === 0) fail('big'); // e^{3000} в числа не помещается
    let out = scale(compose((k) => 1 / fact(k), d), ec);
    const E = [];
    inf.forEach((m) => {
      if (eq0(m.p) && eq0(m.q - 1)) out = { S: out.S.map((n) => ({ c: n.c, p: n.p - m.c, q: n.q, b: n.b })), o: out.o[0] === INF ? TOP : [out.o[0] - m.c, out.o[1]], E: out.E }; // e^{kℓ} = t^{−k}
      else E.push({ c: m.c, p: m.p, q: m.q });
    });
    return { S: out.S, o: out.o, E: addE(E, []) };
  }
  function ln(g) {
    if (isZero(g)) fail('zero');
    const { m, d } = split(g);
    if (m.c < 0) fail('domain');
    if (!eq0(m.q)) fail('lnln');
    let out = compose((k) => (k ? (k % 2 ? 1 : -1) / k : 0), d);
    out = add(out, konst(Math.log(m.c)));
    out = add(out, mk([{ c: -m.p, p: 0, q: 1 }])); // ln t^p = −p·ℓ
    return add(out, mk(g.E.map((e) => ({ c: e.c, p: e.p, q: e.q }))));
  }
  /** Ограниченное колебание: известно только, что величина порядка единицы. */
  const wave = () => ({ S: [], o: [0, 0], E: [], osc: true });
  function sincos(g, which) {
    const { inf, c, d } = parts(g);
    if (inf.length) return wave();
    const s = compose((k) => (k % 2 ? ((k - 1) / 2 % 2 ? -1 : 1) / fact(k) : 0), d);
    const q = compose((k) => (k % 2 ? 0 : (k / 2 % 2 ? -1 : 1) / fact(k)), d);
    const snap = (x) => (Math.abs(x) < 1e-14 ? 0 : x);
    const [S, C] = [snap(Math.sin(c)), snap(Math.cos(c))];
    return which === 'sin' ? add(scale(q, S), scale(s, C)) : add(scale(q, C), scale(s, -S));
  }
  /** Функция с известной производной: F(c + δ) = F(c) + ∫ F′(c + u) du; dF(росток) → росток производной по u. */
  function byDeriv(c, F0, dF, d) {
    // коэффициенты F′(c + u) по степеням u: тот же движок, u — малый аргумент
    const g = dF(add(konst(c), mk([{ c: 1, p: 1, q: 0 }])));
    const co = new Array(K + 2).fill(0);
    g.S.forEach((m) => { if (!eq0(m.p - Math.round(m.p)) || m.p < 0 || !eq0(m.q)) fail('edge'); if (m.p <= K) co[Math.round(m.p) + 1] = m.c / (m.p + 1); });
    co[0] = F0;
    return compose((k) => co[k] || 0, d);
  }
  const ONE = () => konst(1);
  const FNS = {
    sin: (g) => sincos(g, 'sin'), cos: (g) => sincos(g, 'cos'),
    tan: (g) => mul(sincos(g, 'sin'), inv(sincos(g, 'cos'))), cot: (g) => mul(sincos(g, 'cos'), inv(sincos(g, 'sin'))),
    sec: (g) => inv(sincos(g, 'cos')), csc: (g) => inv(sincos(g, 'sin')),
    exp, ln, lg: (g) => scale(ln(g), 1 / Math.LN10), log2: (g) => scale(ln(g), 1 / Math.LN2),
    sqrt: (g) => power(g, 0.5), cbrt: (g) => power(g, 1 / 3, true),
    abs: (g) => { if (isZero(g)) return g; const m = lead(g); if (!m) return g.osc ? g : fail('lost'); return m.c < 0 ? neg(g) : g; },
    sinh: (g) => scale(add(exp(g), neg(exp(neg(g)))), 0.5), cosh: (g) => scale(add(exp(g), exp(neg(g))), 0.5),
    tanh: (g) => { const a = exp(g); const b = exp(neg(g)); return mul(add(a, neg(b)), inv(add(a, b))); },
    sigma: (g) => inv(add(ONE(), exp(neg(g)))), softplus: (g) => ln(add(ONE(), exp(g))),
    arctan: (g) => {
      if (signE(g.E) > 0) return konst(Math.sign(lead(g).c) * Math.PI / 2);
      const { inf, c, d } = parts(g);
      if (inf.length) return add(konst(Math.sign(inf[0].c) * Math.PI / 2), neg(FNS.arctan(inv(g))));
      return byDeriv(c, Math.atan(c), (u) => inv(add(ONE(), mul(u, u))), d);
    },
    arccot: (g) => add(konst(Math.PI / 2), neg(FNS.arctan(g))),
    arcsin: (g) => {
      const { inf, c, d } = parts(g);
      if (inf.length || Math.abs(c) > 1 + 1e-12) fail('domain');
      // у края ±1 касательная вертикальна, ряда по целым степеням нет: arcsin(1 − w) = π/2 − 2·arcsin √(w/2)
      if (Math.abs(c) > 1 - 1e-12) {
        const s = Math.sign(c);
        if (!d.S.length) return mk([{ c: (s * Math.PI) / 2, p: 0, q: 0 }], [d.o[0] / 2, d.o[1] / 2]);
        return scale(add(konst(Math.PI / 2), scale(FNS.arcsin(power(scale(d, -s / 2), 0.5)), -2)), s);
      }
      return byDeriv(c, Math.asin(c), (u) => power(add(ONE(), neg(mul(u, u))), -0.5), d);
    },
    arccos: (g) => add(konst(Math.PI / 2), neg(FNS.arcsin(g))),
  };
  /** Постоянная без переменных или null. */
  const constOf = (n) => { if (X.varsOf(n).size) return null; const v = X.evaluate(n, {}); return Number.isFinite(v) ? v : null; };
  function of(n, x, env) {
    const c = constOf(n);
    if (c !== null) return konst(c);
    switch (n.t) {
      case 'var': if (n.n === x.name) return x.g; if (env && env[n.n] != null) return konst(env[n.n]); return fail('var');
      case 'paren': return of(n.a, x, env);
      case 'neg': return neg(of(n.a, x, env));
      case 'add': return add(of(n.a, x, env), of(n.b, x, env));
      case 'sub': return add(of(n.a, x, env), neg(of(n.b, x, env)));
      case 'mul': return mul(of(n.a, x, env), of(n.b, x, env));
      case 'div': return mul(of(n.a, x, env), inv(of(n.b, x, env)));
      case 'pow': {
        const r = constOf(n.b);
        const a = of(n.a, x, env);
        if (r !== null) return power(a, r);
        const e = of(n.b, x, env);
        if (n.a.t === 'const' && n.a.n === 'e') return exp(e);
        return exp(mul(e, ln(a)));
      }
      case 'fn': return FNS[n.f] ? FNS[n.f](of(n.a, x, env)) : fail('fn');
      default: return fail('node');
    }
  }

  /* ------------------------------------ точка ------------------------------------ */
  /** Ввод ученика: русская раскладка (х, у, е…), X вместо x, ε, «корень» — читаем как задумано. */
  const HOMO = { х: 'x', Х: 'x', у: 'y', е: 'e', к: 'k', т: 't', М: 'M', X: 'x' };
  const typed = (s) => String(s == null ? '' : s).trim().replace(/корень|ildiz/gi, 'sqrt').replace(/ε|ϵ/g, 'eps').replace(/[хХуектМX]/g, (c) => HOMO[c]);
  function at(src) {
    let s = String(src == null ? '' : src).trim().replace(/−/g, '-').replace(/∞|infinity|infty|бесконечность|cheksizlik/gi, 'inf').replace(/\s+/g, '');
    if (/^\+?inf$/i.test(s)) return { v: INF, inf: true, side: 0, tex: '+\\infty', src: 'inf' };
    if (/^-inf$/i.test(s)) return { v: -INF, inf: true, side: 0, tex: '-\\infty', src: '-inf' };
    let side = 0;
    const m = /^(.+[^-+*/^(])([+-])$/.exec(s);
    if (m || /^.[+-]$/.test(s)) { side = s.endsWith('+') ? 1 : -1; s = s.slice(0, -1); }
    const c = X.compile(s, []);
    if (!c.ok) return null;
    const v = c.eval({});
    if (!Number.isFinite(v)) return null;
    return { v, inf: false, side, tex: X.toTeX(c.ast, '.') + (side ? (side > 0 ? '^{+}' : '^{-}') : ''), src: s + (side > 0 ? '+' : side < 0 ? '-' : '') };
  }
  const argOf = (pt, side) => (pt.inf ? mk([{ c: pt.v > 0 ? 1 : -1, p: -1, q: 0 }]) : add(konst(pt.v), mk([{ c: side, p: 1, q: 0 }])));
  function germ(ast, pt, side, v = 'x', env) {
    dropped = false;
    try { return of(ast, { name: v, g: argOf(pt, side || 1) }, env); } catch (e) { if (e instanceof Fail) return { fail: e.message }; throw e; }
  }

  /* ------------------------------------ предел ростка ------------------------------------ */
  const VAL = (v) => ({ kind: 'num', v });
  function read(g) {
    if (g.fail) return g.fail === 'domain' ? { kind: 'none', why: 'domain' } : null;
    if (isZero(g)) return VAL(0);
    const s = signE(g.E);
    const m = lead(g);
    if (s < 0) return VAL(0);
    if (!m) return s === 0 && cmp(g.o, [0, 0]) > 0 ? VAL(0) : g.osc || s === 0 ? { kind: 'none', why: 'osc' } : null;
    if (s > 0 || big(m)) return { kind: m.c > 0 ? 'inf' : '-inf', v: m.c > 0 ? INF : -INF };
    if (cmp(g.o, [0, 0]) <= 0) return { kind: 'none', why: 'osc' };
    if (flat(m) && !Number.isFinite(m.c)) return null;
    return VAL(flat(m) ? m.c : 0);
  }
  /**
   * Запасной путь: размах значений на трёх окнах, каждое ближе к точке. Редкие точки обманывают: у tg x / x на бесконечности почти
   * все значения малы, а у полюсов — огромны; поэтому в каждом окне PTS точек. Размах сжимается — число; вся полоса уходит
   * вверх или вниз — бесконечность; не сжимается — колебание; иначе — «не знаю».
   */
  const PTS = 1500;
  function numeric(ast, pt, side, v, env) {
    const q = Object.assign({}, env);
    const win = (h) => {
      let [lo, hi, sum] = [INF, -INF, 0];
      for (let i = 0; i < PTS; i++) {
        const t = h * 2 ** ((i + ((i * 0.6180339887) % 1)) / PTS);
        q[v] = pt.inf ? Math.sign(pt.v) / t : pt.v + side * t;
        const y = X.evaluate(ast, q);
        if (!Number.isFinite(y)) return null;
        lo = Math.min(lo, y); hi = Math.max(hi, y); sum += y;
      }
      return { lo, hi, m: sum / PTS };
    };
    const ws = [2e-2, 2e-3, 2e-4, 2e-5].map(win).filter(Boolean);
    if (ws.length < 3) return { kind: 'unknown', v: NaN };
    const [a, b, c] = ws.slice(-3);
    const [wa, wb, wc] = [a, b, c].map((w) => w.hi - w.lo);
    const size = Math.max(1, Math.abs(c.m));
    if (c.lo > 100 && c.lo > 2 * b.lo && b.lo > 2 * a.lo) return { kind: 'inf', v: INF };
    if (c.hi < -100 && c.hi < 2 * b.hi && b.hi < 2 * a.hi) return { kind: '-inf', v: -INF };
    if (wc < 1e-3 * size && wc <= wb + 1e-9 * size && Math.abs(c.m - b.m) < 1e-2 * size) return VAL(Math.abs(c.m) < 1e-4 ? 0 : +c.m.toPrecision(4));
    if (wc > 0.05 * size && wc > 0.5 * wb && wb > 0.5 * wa && c.lo < b.hi && c.hi > b.lo) return { kind: 'none', why: 'osc', v: NaN };
    return { kind: 'unknown', v: NaN };
  }
  const same = (a, b) => a.kind === b.kind && (a.kind !== 'num' || Math.abs(a.v - b.v) <= 1e-7 * Math.max(1, Math.abs(a.v)));
  const peel = (n) => { while (n.t === 'paren') n = n.a; return n; };
  function side(ast, pt, s, v = 'x', env) {
    const r = read(germ(ast, pt, s, v, env));
    if (r && r.why === 'osc') { // росток знает только «порядка единицы»: x(2 + sin x) всё же растёт, а sin x − sin x — ноль
      const z = numeric(ast, pt, s, v, env);
      if (z.kind !== 'none' && z.kind !== 'unknown') return Object.assign({ how: 'numeric' }, z);
    }
    if (!r) { // ln(u) при u → +∞: порядок ln ln x в шкалу ростка не входит, но предел ясен
      const n = peel(ast);
      if (n.t === 'fn' && /^(ln|lg|log2)$/.test(n.f)) { const u = side(n.a, pt, s, v, env); if (u.kind === 'inf') return { how: u.how, kind: 'inf', v: INF }; }
    }
    return r ? Object.assign({ how: 'series' }, r) : Object.assign({ how: 'numeric' }, numeric(ast, pt, s, v, env));
  }
  function limit(ast, pt, o = {}) {
    const v = o.v || 'x';
    if (pt.inf || pt.side) { const r = side(ast, pt, pt.side || 1, v, o.env); return Object.assign({}, r, { left: null, right: null }); }
    const L = side(ast, pt, -1, v, o.env);
    const Rr = side(ast, pt, 1, v, o.env);
    const how = L.how === 'series' && Rr.how === 'series' ? 'series' : 'numeric';
    if (L.kind === 'unknown' || Rr.kind === 'unknown') return { kind: 'unknown', v: NaN, left: L, right: Rr, how };
    if (same(L, Rr)) return Object.assign({}, L, { left: L, right: Rr, how });
    return { kind: 'none', v: NaN, why: L.kind === 'none' && Rr.kind === 'none' ? L.why : L.why === 'domain' || Rr.why === 'domain' ? 'half' : 'sides', left: L, right: Rr, how };
  }
  /** Главный член: f ~ c·t^p·ℓ^q·e^E; null — нет (колебание, ноль, неразложимая функция). */
  function leadOf(ast, pt, s, v, env) {
    const g = germ(ast, pt, s || pt.side || 1, v, env);
    if (g.fail || !g.S.length) return null;
    const m = g.S[0];
    return { c: m.c, p: m.p, q: m.q, E: g.E, rest: g.S.slice(1), o: g.o };
  }

  /* ------------------------------------ что даёт подстановка ------------------------------------ */
  function form(ast, pt, v = 'x', env) {
    const n = peel(ast);
    const L = (q) => limit(q, pt, { v, env });
    const big1 = (r) => r.kind === 'inf' || r.kind === '-inf' || (r.kind === 'none' && r.left && r.right && /inf/.test(r.left.kind) && /inf/.test(r.right.kind));
    const zero = (r) => r.kind === 'num' && Math.abs(r.v) < 1e-12;
    if (n.t === 'neg') return form(n.a, pt, v, env);
    if (n.t === 'div') {
      const [a, b] = [L(n.a), L(n.b)];
      if (a.why === 'osc' || b.why === 'osc') return 'osc';
      if (zero(a) && zero(b)) return '0/0';
      if (big1(a) && big1(b)) return 'inf/inf';
      if (zero(b)) return 'c/0';
      if (big1(a)) return 'inf';
      return 'num';
    }
    if (n.t === 'mul') {
      const [a, b] = [L(n.a), L(n.b)];
      if ((zero(a) && big1(b)) || (zero(b) && big1(a))) return '0*inf';
      if (a.why === 'osc' || b.why === 'osc') return 'osc';
      return big1(a) || big1(b) ? 'inf' : 'num';
    }
    if (n.t === 'add' || n.t === 'sub') {
      const [a, b] = [L(n.a), L(n.b)];
      if (a.why === 'osc' || b.why === 'osc') return 'osc';
      const ind = [form(n.a, pt, v, env), form(n.b, pt, v, env)].find((z) => z === '0/0' || z === 'inf/inf'); // x/|x| + x
      if (ind && !(big1(a) && big1(b))) return ind;
      if (big1(a) && big1(b)) { const s = (r, k) => (r.kind === 'inf' ? 1 : -1) * k; return s(a, 1) === s(b, n.t === 'sub' ? -1 : 1) ? 'inf' : 'inf-inf'; }
      return big1(a) || big1(b) ? 'inf' : 'num';
    }
    if (n.t === 'pow' && constOf(n.b) === null) {
      const [a, b] = [L(n.a), L(n.b)];
      if (a.kind === 'num' && Math.abs(a.v - 1) < 1e-12 && big1(b)) return '1^inf';
      if (zero(a) && zero(b)) return '0^0';
      if (big1(a) && zero(b)) return 'inf^0';
    }
    const r = L(n);
    return r.why === 'osc' ? 'osc' : big1(r) ? 'inf' : 'num';
  }

  /* ------------------------------------ точная запись числа ------------------------------------ */
  function frac(v, D = 120) {
    for (let q = 1; q <= D; q++) { const p = Math.round(v * q); if (Math.abs(v * q - p) < 1e-10 * Math.max(1, Math.abs(v * q)) && Math.abs(p) < 1e6) return [p, q]; }
    return null;
  }
  const fr = ([p, q], mark, src) => { // p/q · mark
    const a = Math.abs(p);
    const s = p < 0 ? '-' : '';
    const top = mark ? (a === 1 ? mark : a + mark) : String(a);
    const st = mark ? (a === 1 ? src : a + '*' + src) : String(a);
    return { tex: s + (q === 1 ? top : '\\frac{' + top + '}{' + q + '}'), src: s + st + (q === 1 ? '' : '/' + q) };
  };
  function exact(v) {
    if (!Number.isFinite(v)) return null;
    if (Math.abs(v) < 1e-13) return { tex: '0', src: '0' };
    const f = frac(v);
    if (f) return fr(f);
    for (const n of [2, 3, 5, 6, 7, 10]) { const g = frac(v / Math.sqrt(n), 36); if (g && Math.abs(g[0]) < 200) return fr(g, '\\sqrt{' + n + '}', 'sqrt(' + n + ')'); }
    const p = frac(v / Math.PI, 36);
    if (p && Math.abs(p[0]) < 100) return fr(p, '\\pi', 'pi');
    if (v !== 0) {
      const l = frac(Math.log(Math.abs(v)), 12);
      if (l && Math.abs(l[0]) < 60) { const e = l[0] === l[1] ? null : fr(l); const sg = v < 0 ? '-' : ''; return { tex: sg + 'e' + (e ? '^{' + e.tex.replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2') + '}' : ''), src: sg + 'e' + (e ? '^(' + e.src + ')' : '') }; }
    }
    for (const n of [2, 3, 5, 7, 10]) { const g = frac(v / Math.log(n), 12); if (g && Math.abs(g[0]) < 60) return fr(g, '\\ln ' + n, 'ln(' + n + ')'); }
    return null;
  }

  MC.limSeries = { at, typed, germ, limit, side, lead: leadOf, form, exact, frac, numeric, same, peel, constOf };
})(typeof window !== 'undefined' ? window : globalThis);
