/* =====================================================================================
 * Тренажёр «Экстремумы»: движок (MC.extEngine) — находит все экстремумы функции и доказывает их знаком производной.
 *
 *   crit(ast, o)       — критические точки функции одной переменной: {pts, poles, d}. o.lo, o.hi — где искать (по умолчанию вся
 *                        прямая: у многочленов и дробей — точно, у прочих — на [−30; 30]). Точка — {x, y, d0: f′(x) = 0 | производной
 *                        нет, sl, sr: знаки f′ слева и справа, kind: 'max' | 'min' | 'none', order}.
 *   order(ast, x)      — {n, v, list}: первая ненулевая производная в точке и все посчитанные до неё;
 *   onSet(ast, set)    — глобально на множестве set = {a, b, ca, cb} (концы — числа или ±∞, ca/cb — входят ли): кандидаты,
 *                        поведение у концов, sup и inf, достигаются ли они и где;
 *   two(ast)           — критические точки f(x, y): {pts: [{x, y, z, A, B, C, D, kind: 'max' | 'min' | 'saddle' | 'flat'}]};
 *   lagr(f, g, c)      — экстремумы f на линии g = c: {pts: [{x, y, l, z}], M, m, closed}.
 *
 * Корни производной-дроби ищутся через многочлен-числитель (кратности — через общий делитель с производной), остальные —
 * сменой знака на сетке и минимумом |f′|. Точки, где производной может не быть, берутся из записи: нули аргументов |u|, ∛u,
 * √u и дробных степеней. Числа у красивых ответов восстанавливаются точно (snap).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.expr;
  const S = MC.limSeries;
  const L = MC.limit;
  const INF = Infinity;
  const WIDE = 30;
  const ev = (n, x) => X.evaluate(n, { x });
  /* Сумма одночленов: {ключ: {c, m: {множитель: степень}}}. Множители — буквы, π, e и функции целиком (e^x, sin x), поэтому
     приводятся и подобные вида 2x·e^x + x²·e^x. null — запись сюда не сводится. */
  function terms(n, atoms) {
    const one = (c, m) => ({ [JSON.stringify(Object.entries(m).sort())]: { c, m } });
    const atom = (q) => { const k = X.toText(q); atoms[k] = q; return one(1, { [k]: 1 }); };
    const plus = (a, b, s) => { const r = Object.assign({}, a); Object.entries(b).forEach(([k, q]) => { const c = (r[k] ? r[k].c : 0) + s * q.c; if (Math.abs(c) < 1e-12) delete r[k]; else r[k] = { c, m: q.m }; }); return r; };
    const prod = (a, b) => {
      let r = {};
      Object.values(a).forEach((u) => Object.values(b).forEach((w) => {
        const m = Object.assign({}, u.m);
        Object.entries(w.m).forEach(([k, e]) => { m[k] = (m[k] || 0) + e; if (!m[k]) delete m[k]; });
        r = plus(r, one(u.c * w.c, m), 1);
      }));
      return r;
    };
    const T = (q) => terms(q, atoms);
    switch (n.t) {
      case 'num': return n.v ? one(n.v, {}) : {};
      case 'var': case 'const': case 'fn': return atom(n);
      case 'paren': return T(n.a);
      case 'neg': return plus({}, T(n.a), -1);
      case 'add': case 'sub': return plus(T(n.a), T(n.b), n.t === 'add' ? 1 : -1);
      case 'mul': return prod(T(n.a), T(n.b));
      case 'div': {
        const b = Object.values(T(n.b));
        if (b.length !== 1) return atom(n);
        return prod(T(n.a), one(1 / b[0].c, Object.fromEntries(Object.entries(b[0].m).map(([k, e]) => [k, -e]))));
      }
      case 'pow': {
        const k = S.constOf(n.b);
        const a = T(n.a);
        if (!Number.isInteger(k) || Math.abs(k) > 8 || (k < 0 && Object.keys(a).length !== 1)) return atom(n);
        if (k < 0) { const q = Object.values(a)[0]; return one(q.c ** k, Object.fromEntries(Object.entries(q.m).map(([z, e]) => [z, e * k]))); }
        let r = one(1, {});
        for (let i = 0; i < k; i++) r = prod(r, a);
        return r;
      }
      default: return atom(n);
    }
  }
  function collect(n) {
    const atoms = {};
    const num = (v) => ({ t: 'num', v });
    const rank = (k) => (atoms[k].t === 'const' ? 0 : atoms[k].t === 'var' ? 1 : 2);
    const deg = (q, v) => q.m[v] || 0;
    const all = (q) => Object.entries(q.m).reduce((s, [k, e]) => s + (rank(k) === 1 ? e : 0), 0);
    const list = Object.values(terms(n, atoms)).sort((a, b) => deg(b, 'x') - deg(a, 'x') || all(b) - all(a) || Object.keys(a.m).length - Object.keys(b.m).length);
    // «20 − 2x», а не «−2x + 20»
    const pos = list.findIndex((q) => q.c > 0);
    if (pos > 0) list.unshift(...list.splice(pos, 1));
    const join = (ks, e) => ks.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1)).map((k) => (e(k) === 1 ? atoms[k] : { t: 'pow', a: atoms[k], b: num(e(k)) })).reduce((a, b) => (a ? { t: 'mul', a, b } : b), null);
    let r = null;
    list.forEach((q) => {
      const c = Math.abs(q.c);
      const ks = Object.keys(q.m);
      const up = join(ks.filter((k) => q.m[k] > 0), (k) => q.m[k]);
      const dn = join(ks.filter((k) => q.m[k] < 0), (k) => -q.m[k]);
      const a = up ? (c === 1 ? up : { t: 'mul', a: num(c), b: up }) : num(c);
      const t = dn ? { t: 'div', a, b: dn } : a;
      r = r ? { t: q.c < 0 ? 'sub' : 'add', a: r, b: t } : q.c < 0 ? { t: 'neg', a: t } : t;
    });
    return r || num(0);
  }
  /** Привести подобные там, где запись от этого короче: 20 − x − x → 20 − 2x, x/x → 1, а 4(x − 1)³ остаётся. */
  function tidy(n) {
    const q = Object.assign({}, n);
    ['a', 'b'].forEach((k) => { if (q[k] && q[k].t) q[k] = tidy(q[k]); });
    const c = collect(q);
    const len = (z) => X.toText(z).length;
    return len(c) <= len(q) ? c : q;
  }
  const der = (n, v = 'x') => tidy(X.simplify(X.diff(n, v)));
  /** 0,33333333 → 1/3: дробь со знаменателем до 60, если число отличается от неё на шум вычислений. */
  function snap(v) {
    if (!Number.isFinite(v)) return v;
    const f = S.frac(v, 60);
    if (f && Math.abs(v - f[0] / f[1]) <= 1e-7 * Math.max(1, Math.abs(v))) return f[0] / f[1] || 0;
    return Math.abs(v) < 1e-9 ? 0 : v;
  }
  /** snap, но только если уточнённая точка — корень не хуже прежней. */
  const snapRoot = (g, v) => { const s = snap(v); const [a, b] = [Math.abs(g(s)), Math.abs(g(v))]; return !(a > Math.max(1e-9, 10 * b)) ? s : v; };

  /* ------------------------------------ корни ------------------------------------ */
  const pVal = (p, x) => p.reduceRight((s, c) => s * x + c, 0);
  const pDer = (p) => (p.length > 1 ? p.slice(1).map((c, i) => c * (i + 1)) : [0]);
  /** Все действительные корни многочлена: между соседними корнями производной функция монотонна. */
  function polyRoots(p0) {
    let p = p0.slice();
    while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-12) p.pop();
    // x вынесен за скобки: рядом с нулём относительная проверка корня не работает
    const low = p.findIndex((c) => Math.abs(c) > 1e-12);
    if (low > 0) { const r = polyRoots(p.slice(low)).filter((x) => Math.abs(x) > 1e-9); return r.concat(0).sort((a, b) => a - b); }
    const n = p.length - 1;
    if (n < 1) return [];
    if (n === 1) return [-p[0] / p[1]];
    const lead = p[n];
    p = p.map((c) => c / lead);
    const B = 1 + Math.max(...p.slice(0, n).map(Math.abs));
    const cut = [-B, ...polyRoots(pDer(p)), B].sort((a, b) => a - b);
    const scale = (x) => p.reduce((s, c, i) => s + Math.abs(c) * Math.abs(x) ** i, 0);
    const zero = (x) => Math.abs(pVal(p, x)) <= 1e-11 * scale(x);
    const out = [];
    const put = (x) => { if (!out.some((r) => Math.abs(r - x) < 1e-6 * Math.max(1, Math.abs(x)))) out.push(x); };
    cut.forEach((x) => { if (zero(x)) put(x); });
    for (let i = 0; i + 1 < cut.length; i++) {
      let [a, b] = [cut[i], cut[i + 1]];
      if (zero(a) || zero(b) || pVal(p, a) * pVal(p, b) > 0) continue;
      const s = Math.sign(pVal(p, a));
      for (let k = 0; k < 200 && b - a > 1e-15 * Math.max(1, Math.abs(a)); k++) { const m = (a + b) / 2; if (Math.sign(pVal(p, m)) === s) a = m; else b = m; }
      put((a + b) / 2);
    }
    return out.sort((a, b) => a - b);
  }
  /** Нули функции g на [lo, hi]: смена знака и касание; места, где g рвётся, не считаются. */
  function scan(g, lo, hi, n = 6000) {
    const out = [];
    const put = (x) => { if (!out.some((r) => Math.abs(r - x) < 1e-5)) out.push(x); };
    const h = (hi - lo) / n;
    const at = (i) => lo + h * (i + 0.37); // сдвиг: узлы сетки не попадают на «круглые» точки
    let [p2, p1] = [null, null];
    for (let i = -1; i <= n; i++) {
      const x = Math.max(lo, Math.min(hi, at(i)));
      const y = g(x);
      if (!Number.isFinite(y)) { p2 = p1 = null; continue; }
      if (p1) {
        if (y === 0) put(x);
        else if (p1.y * y < 0) {
          let [a, b, s] = [p1.x, x, Math.sign(p1.y)];
          for (let k = 0; k < 90; k++) { const m = (a + b) / 2; const v = g(m); if (v === 0) { a = b = m; break; } if (Math.sign(v) === s) a = m; else b = m; }
          const r = (a + b) / 2;
          const e = Math.min(1e-7, h / 10);
          if (Math.max(Math.abs(g(r - e)), Math.abs(g(r + e))) < 1e-3 * Math.max(1, Math.abs(p1.y), Math.abs(y))) put(r);
        } else if (p2 && Math.abs(p1.y) <= Math.abs(p2.y) && Math.abs(p1.y) <= Math.abs(y) && (p1.y !== p2.y || p1.y !== y)) {
          // минимум |g| — золотое сечение: касание нуля без смены знака
          let [a, b] = [p2.x, x];
          for (let k = 0; k < 120; k++) { const [u, w] = [a + (b - a) * 0.382, a + (b - a) * 0.618]; if (Math.abs(g(u)) < Math.abs(g(w))) b = w; else a = u; }
          const r = (a + b) / 2;
          const s = snap(r);
          if (Math.abs(g(s)) < 1e-10) put(s); else if (Math.abs(g(r)) < 1e-10 * Math.max(1, Math.abs(p2.y))) put(r);
        }
      }
      [p2, p1] = [p1, { x, y }];
    }
    return out.sort((a, b) => a - b);
  }
  function zeros(ast, lo, hi) {
    const g = (x) => ev(ast, x);
    const r = L.ratOf(ast, 'x');
    const all = r ? polyRoots(r[0]) : scan(g, Math.max(lo, -WIDE), Math.min(hi, WIDE));
    return all.map((x) => (r ? snapRoot((t) => pVal(r[0], t), x) : snapRoot(g, x))).filter((x) => x >= lo - 1e-12 && x <= hi + 1e-12);
  }
  /** Аргументы, в нулях которых производной может не быть, и знаменатели. */
  function special(ast) {
    const sing = [];
    const dens = [];
    const go = (n) => {
      if (!n || typeof n !== 'object') return;
      if (n.t === 'fn' && ['abs', 'cbrt', 'sqrt'].includes(n.f)) sing.push(n.a);
      if (n.t === 'fn' && n.f === 'ln') dens.push(n.a);
      if (n.t === 'pow') { const k = S.constOf(n.b); if (k !== null && !Number.isInteger(k)) sing.push(n.a); if (k !== null && k < 0) dens.push(n.a); }
      if (n.t === 'div') dens.push(n.b);
      go(n.a);
      go(n.b);
    };
    go(ast);
    const has = (n) => X.varsOf(n).size > 0;
    return { sing: sing.filter(has), dens: dens.filter(has) };
  }

  /** Есть ли в записи функции, которые насыщаются: e^u, th u, σ(u), a^u. */
  function soft(n) {
    if (!n || typeof n !== 'object') return false;
    if (n.t === 'fn' && /^(exp|tanh|sinh|cosh|sigma|sigmoid|softplus)$/.test(n.f)) return true;
    if (n.t === 'pow' && X.varsOf(n.b).size) return true;
    return soft(n.a) || soft(n.b);
  }
  /* ------------------------------------ одна переменная ------------------------------------ */
  function crit(ast, o = {}) {
    const [lo, hi] = [o.lo == null ? -INF : o.lo, o.hi == null ? INF : o.hi];
    const d = der(ast);
    const D = (x) => ev(d, x);
    const F = (x) => ev(ast, x);
    const sp = special(ast);
    const uniq = (a) => a.sort((p, q) => p - q).filter((x, i) => !i || Math.abs(x - a[i - 1]) > 1e-7);
    const poles = uniq(sp.dens.flatMap((n) => zeros(n, lo, hi)).filter((x) => !Number.isFinite(F(x))));
    // e^{−x²}, th x: далеко от нуля производная — машинный ноль, а не настоящий
    const dead = (x) => x !== 0 && [0.4, 0.8, 1.2].every((h) => D(x + Math.sign(x) * h) === 0);
    const flat = X.varsOf(d).size ? zeros(d, lo, hi).filter((x) => !soft(ast) || !dead(x)) : [];
    const kinks = sp.sing.flatMap((n) => zeros(n, lo, hi));
    const all = uniq(flat.concat(kinks)).filter((x) => Number.isFinite(F(x)));
    const marks = uniq(all.concat(poles));
    const pts = [];
    all.forEach((x) => {
      const i = marks.indexOf(x);
      const gap = Math.min(i > 0 ? x - marks[i - 1] : INF, i < marks.length - 1 ? marks[i + 1] - x : INF, 0.2);
      const [a, b] = [D(x - gap / 3), D(x + gap / 3)];
      const [sl, sr] = [Number.isFinite(a) ? Math.sign(a) : null, Number.isFinite(b) ? Math.sign(b) : null];
      // односторонние наклоны: у излома они разные или бесконечны
      const slope = (s) => { const q = [1e-3, 1e-5, 1e-7].map((h) => (F(x + s * h * Math.max(1, gap * 5)) - F(x)) / (s * h * Math.max(1, gap * 5))); return !Number.isFinite(q[1]) ? null : Math.abs(q[2]) > 3 * Math.abs(q[1]) && Math.abs(q[2]) > 30 ? Math.sign(q[2]) * INF : q[1]; };
      const kl = sl === null ? null : slope(-1);
      const kr = sr === null ? null : slope(1);
      const dx = D(x);
      const zero = Number.isFinite(dx) ? Math.abs(dx) < 1e-6 : kl !== null && kr !== null && Math.abs(kl) < 1e-3 && Math.abs(kr) < 1e-3;
      const isK = !zero && (kl === null || kr === null || !Number.isFinite(kl) || !Number.isFinite(kr) || Math.abs(kl - kr) > 1e-3);
      if (!zero && !isK) return;
      const kind = sl === null || sr === null ? 'edge' : sl > 0 && sr < 0 ? 'max' : sl < 0 && sr > 0 ? 'min' : sl === 0 && sr === 0 ? 'flat' : 'none';
      pts.push({ x, y: snap(F(x)), d0: zero, sl, sr, kl: kl === null || !Number.isFinite(kl) ? kl : zero ? 0 : snap(+kl.toFixed(4)), kr: kr === null || !Number.isFinite(kr) ? kr : zero ? 0 : snap(+kr.toFixed(4)), kind });
    });
    return { pts, poles, d };
  }
  /** Первая ненулевая производная в точке: чётный номер — экстремум, нечётный — нет. */
  function order(ast, x, max = 6) {
    let d = ast;
    const list = [];
    for (let n = 1; n <= max; n++) {
      d = der(d);
      const v = snap(ev(d, x));
      list.push({ n, ast: d, v });
      if (!Number.isFinite(v)) return null;
      if (Math.abs(v) > 1e-7) return { n, v, list };
    }
    return null;
  }
  function onSet(ast, set) {
    const { a, b, ca, cb } = set;
    const F = (x) => ev(ast, x);
    const C = crit(ast, { lo: a, hi: b });
    const inside = C.pts.filter((p) => p.x > a + 1e-9 && p.x < b - 1e-9);
    if (C.poles.some((x) => x > a + 1e-9 && x < b - 1e-9)) return null;
    // внутри множества функция обязана быть определена
    const [u, w] = [Math.max(a, -WIDE), Math.min(b, WIDE)];
    for (let i = 1; i < 400; i++) if (!Number.isFinite(F(u + ((w - u) * i) / 400))) return null;
    const end = (x, side, closed) => {
      if (closed) { const v = snap(F(x)); return Number.isFinite(v) ? { x, v, closed, r: { kind: 'num', v } } : null; }
      const pt = S.at(Number.isFinite(x) ? String(x) + (side > 0 ? '+' : '-') : x > 0 ? 'inf' : '-inf');
      const r = S.limit(ast, pt);
      if (!['num', 'inf', '-inf'].includes(r.kind)) return null;
      return { x, closed, r: { kind: r.kind, v: r.kind === 'num' ? snap(r.v) : undefined }, v: r.kind === 'num' ? snap(r.v) : r.kind === 'inf' ? INF : -INF };
    };
    const [l, r] = [end(a, 1, ca), end(b, -1, cb)];
    if (!l || !r) return null;
    const cand = [l.closed ? { x: a, y: l.v, end: 'a' } : null, ...inside.map((p) => ({ x: p.x, y: p.y, p })), r.closed ? { x: b, y: r.v, end: 'b' } : null].filter(Boolean);
    const pick = (s) => {
      const best = Math.max(...cand.map((q) => s * q.y), s * l.v, s * r.v);
      const at = cand.filter((q) => Number.isFinite(best) && Math.abs(s * q.y - best) <= 1e-9 * Math.max(1, Math.abs(best)));
      const v = s * best;
      return { v, r: Number.isFinite(v) ? { kind: 'num', v } : { kind: v > 0 ? 'inf' : '-inf' }, has: at.length > 0, at: at.map((q) => q.x) };
    };
    return { C, inside, l, r, cand, sup: pick(1), inf: pick(-1) };
  }

  /* ------------------------------------ две переменные ------------------------------------ */
  const E2 = (n) => (x, y) => X.evaluate(n, { x, y });
  const RR = 12;
  /** Метод Ньютона из сетки начальных точек; F(v) → [невязка, матрица]. */
  function newton(F, v0) {
    let v = v0.slice();
    for (let k = 0; k < 60; k++) {
      const [r, J] = F(v);
      if (!r.every(Number.isFinite) || !J.every((q) => q.every(Number.isFinite))) return null;
      const s = solve(J, r);
      if (!s) return null;
      const m = Math.max(...s.map(Math.abs));
      const t = m > 2 ? 2 / m : 1;
      v = v.map((q, i) => q - t * s[i]);
      if (m < 1e-13 * Math.max(1, ...v.map(Math.abs))) break;
    }
    const [r] = F(v);
    return r.every((q) => Math.abs(q) < 1e-9) ? v : null;
  }
  function solve(J, r) {
    const n = r.length;
    const M = J.map((q, i) => q.concat(r[i]));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let i = 0; i < n; i++) if (i !== c) { const k = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= k * M[c][j]; }
    }
    return M.map((q, i) => q[n] / q[i]);
  }
  const byXY = (p, q) => (Math.abs(p.x - q.x) > 1e-7 ? p.x - q.x : p.y - q.y);
  function two(ast) {
    const d = (n, v) => der(n, v);
    const fx = d(ast, 'x');
    const fy = d(ast, 'y');
    const H = { xx: d(fx, 'x'), xy: d(fx, 'y'), yy: d(fy, 'y') };
    const [f, gx, gy, a, b, c] = [ast, fx, fy, H.xx, H.xy, H.yy].map(E2);
    const pts = [];
    let deg = false;
    const Fn = ([x, y]) => [[gx(x, y), gy(x, y)], [[a(x, y), b(x, y)], [b(x, y), c(x, y)]]];
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
      const v = newton(Fn, [i * 0.55 + 0.013, j * 0.55 + 0.017]);
      if (!v || Math.max(...v.map(Math.abs)) > RR * 4) continue;
      const [x, y] = v.map(snap);
      const ok = Math.abs(gx(x, y)) < 1e-7 && Math.abs(gy(x, y)) < 1e-7;
      const [p, q] = ok ? [x, y] : v;
      if (pts.some((z) => Math.hypot(z.x - p, z.y - q) < 1e-5)) continue;
      const [A, B, C] = [a(p, q), b(p, q), c(p, q)].map(snap);
      const D = snap(A * C - B * B);
      if (Math.abs(D) < 1e-6) deg = true;
      pts.push({ x: p, y: q, z: snap(f(p, q)), A, B, C, D, kind: Math.abs(D) < 1e-6 ? 'flat' : D < 0 ? 'saddle' : A > 0 ? 'min' : 'max' });
      if (pts.length > 12) return { fx, fy, H, pts, deg: true };
    }
    pts.sort(byXY);
    return { fx, fy, H, pts, deg };
  }
  function lagr(fA, gA, c) {
    const [fx, fy, gx, gy] = [der(fA, 'x'), der(fA, 'y'), der(gA, 'x'), der(gA, 'y')];
    const [f, g, p, q, r, s] = [fA, gA, fx, fy, gx, gy].map(E2);
    const h2 = (n) => [der(n, 'x'), der(n, 'y')].map(E2);
    const [pd, qd, rd, sd] = [fx, fy, gx, gy].map(h2);
    const pts = [];
    let sing = false;
    const Fn = ([x, y, l]) => [
      [p(x, y) - l * r(x, y), q(x, y) - l * s(x, y), g(x, y) - c],
      [[pd[0](x, y) - l * rd[0](x, y), pd[1](x, y) - l * rd[1](x, y), -r(x, y)], [qd[0](x, y) - l * sd[0](x, y), qd[1](x, y) - l * sd[1](x, y), -s(x, y)], [r(x, y), s(x, y), 0]],
    ];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const [x0, y0] = [i * 0.73 + 0.013, j * 0.73 + 0.017];
      const n2 = r(x0, y0) ** 2 + s(x0, y0) ** 2;
      if (!(n2 > 0)) continue;
      const v = newton(Fn, [x0, y0, (p(x0, y0) * r(x0, y0) + q(x0, y0) * s(x0, y0)) / n2]);
      if (!v || Math.max(Math.abs(v[0]), Math.abs(v[1])) > RR * 10) continue;
      const w = v.map(snap);
      const [x, y, l] = Fn(w)[0].every((e) => Math.abs(e) < 1e-7) ? w : v;
      if (Math.hypot(r(x, y), s(x, y)) < 1e-6) { sing = true; continue; }
      if (pts.some((z) => Math.hypot(z.x - x, z.y - y) < 1e-5)) continue;
      pts.push({ x, y, l, z: snap(f(x, y)) });
      if (pts.length > 8) return null;
    }
    if (!pts.length) return null;
    pts.sort(byXY);
    // линия: точки по лучам из нескольких центров; уходит ли она на бесконечность и как там ведёт себя f
    let far = 0;
    let [hi, lo] = [-INF, INF];
    const line = [];
    for (let k = 0; k < 720; k++) {
      const t = ((k + 0.5) * Math.PI) / 360;
      let prev = null;
      for (let e = -3; e <= 4.001; e += 0.02) {
        const R0 = 10 ** e;
        const v = g(R0 * Math.cos(t), R0 * Math.sin(t)) - c;
        if (prev !== null && Number.isFinite(v) && prev.v * v <= 0) {
          let [a, b] = [prev.r, R0];
          for (let m = 0; m < 50; m++) { const z = (a + b) / 2; if ((g(z * Math.cos(t), z * Math.sin(t)) - c) * prev.v > 0) a = z; else b = z; }
          const [x, y] = [a * Math.cos(t), a * Math.sin(t)];
          const z = f(x, y);
          if (Number.isFinite(z)) { far = Math.max(far, a); hi = Math.max(hi, z); lo = Math.min(lo, z); if (a < 60) line.push([x, y, z, t]); }
        }
        prev = Number.isFinite(v) ? { r: R0, v } : null;
      }
    }
    const zs = pts.map((z) => z.z);
    const [M, m] = [Math.max(...zs), Math.min(...zs)];
    const eps = 1e-6 * Math.max(1, Math.abs(M), Math.abs(m));
    return { fx, fy, gx, gy, pts, sing, closed: far < 60, line, M: hi <= M + eps ? M : null, m: lo >= m - eps ? m : null };
  }

  /** Поиск по сетке начальных точек долгий, а одну задачу спрашивают многие (набор, рисунок, «Что если»): ответ помним. */
  const memo = (fn) => {
    const m = new Map();
    return (...a) => {
      const k = JSON.stringify(a);
      if (!m.has(k)) { if (m.size > 80) m.clear(); m.set(k, fn(...a)); }
      const r = m.get(k);
      return r && { ...r, pts: r.pts.map((q) => ({ ...q })) };
    };
  };
  MC.extEngine = { tidy, snap, der, polyRoots, zeros, special, crit, order, onSet, two: memo(two), lagr: memo(lagr), ev };
})(typeof window !== 'undefined' ? window : globalThis);
