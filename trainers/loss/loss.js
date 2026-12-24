/* =====================================================================================
 * Тренажёр «Функции потерь» (trainers/loss): чистая логика восьми форматов, без DOM — плагины MC.nnArch.<формат>.
 *
 *   grow    — «Куда растёт loss»: L(w) — квадрат, яма с двумя минимумами или два параметра; разностное отношение с шагом h
 *             любого знака, градиент, сторона роста, сдвиг −ηg и проверка: ΔL против −ηg²;
 *   reg     — регрессия ŷ = wx + b по нескольким точкам: MSE, MAE, Huber, log-cosh, квантильная;
 *   bin     — нейрон «да / нет»: MSE, BCE, BCE с весом, focal, сглаженные ответы, hinge;
 *   versus  — MSE и BCE на одном нейроне: цепочка L → a → z и сила сигнала;
 *   multi   — softmax и перекрёстная энтропия: сглаживание, веса классов;
 *   dist    — энтропия, перекрёстная энтропия, KL в обе стороны;
 *   dice    — мягкий Dice: редкий класс;   triplet — тройки: якорь, свой, чужой, зазор.
 *
 * Источник истины один — граф величин graph(p, net, n): у величины есть имя для выражений, TeX, формула, входы, локальные
 * производные и шаг ленты. Из графа получаются шаги решения (build), обратный проход, лист, карточки, «Что по чему»,
 * «Что если», рисунок и 3D. blocks(M) — те же величины таблицами: их рисует views.js.
 * LF — функции потерь одной ошибки (значение, производная, запись): ими пользуются и задачи, и графики, и лаборатория.
 * Проверка — tests/js/losstrainer.test.js (все производные — против разностных).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;
  const KINDS = ['grow', 'reg', 'bin', 'versus', 'multi', 'dist', 'dice', 'triplet'];
  const TRAIN = ['grow', 'reg', 'bin', 'multi', 'dice', 'triplet'];
  const FORMS = ['quad', 'well', 'quad2'];
  const REG = ['mse', 'mae', 'huber', 'logcosh', 'quantile'];
  const BIN = ['bce', 'mse', 'wbce', 'focal', 'smooth', 'hinge'];
  const LIM = { pts: [1, 4], feat: 2, C: [2, 4], dist: [2, 4], px: [2, 4], num: 20, more: 6, word: 18 };
  const sbn = (i) => String(i).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]);
  const BIG = 1e4;
  const seq = (a) => a.reduce((s, v) => s + v, 0);
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const sig = (u) => 1 / (1 + Math.exp(-u));
  const tidy = (v) => (Math.abs(v) < 1e-14 ? 0 : v);
  const trainable = (k) => TRAIN.includes(k);
  /** Слово в TeX. */
  const tt = (w) => R`\text{` + String(w).replace(/([#$%&_{}])/g, '\\$1').replace(/[\\^~](?![#$%&_{}])/g, '') + '}';
  const sx = (n) => (n ? 'n' + n : '');
  const frac = (a, b) => R`\frac{` + a + '}{' + b + '}';

  /* =================================================================================
   * Построитель графа
   * ================================================================================= */
  function Graph(p, net, n) {
    const M = { p, kind: p.kind, s: p[p.kind], net, n, nodes: [], BY: {}, steps: [], extraFields: {}, info: {} };
    const symT = (base, sub, sup) => {
      const u = [sup, n ? '(' + n + ')' : ''].filter(Boolean).join('\\,');
      const q = (Array.isArray(sub) ? sub : [sub]).filter((x) => x !== '' && x != null).join(',');
      return base + (u ? '^{' + u + '}' : '') + (q ? '_{' + q + '}' : '');
    };
    /** o: base, sub, sup — запись; pn — простая запись для схемы [буква, нижний, верхний]; fix — величина одна на все итерации. */
    const add = (id, kind, role, o) => {
      const k = o.fix ? 0 : n;
      const x = Object.assign({ id, kind, role, name: id + sx(k) }, o);
      x.tex = o.tex || (o.fix && n ? (() => { const q = (Array.isArray(o.sub) ? o.sub : [o.sub]).filter((z) => z !== '' && z != null).join(','); return o.base + (o.sup ? '^{' + o.sup + '}' : '') + (q ? '_{' + q + '}' : ''); })() : symT(o.base, o.sub, o.sup));
      const q = (Array.isArray(o.sub) ? o.sub : [o.sub]).filter((z) => z !== '' && z != null).join(',');
      x.nm = { b: o.pn || o.base, sub: q, sup: (o.psup || '') + (k ? '(' + k + ')' : '') };
      M.nodes.push(x);
      M.BY[id] = x;
      return id;
    };
    const X = (id) => M.BY[id].tex;
    const N = (id) => M.BY[id].name;
    M.X = X;
    M.N = N;
    M.leaf = (id, kind, role, v, o) => add(id, kind, role, Object.assign({ v, fw: null, bar: null }, o));
    /** Вычисляемая: ins — [[id, d(g), dtex, dsrc]] без повторов; step — базовый ключ шага ленты. */
    M.mid = (id, role, ins, f, src, ftex, step, o) => {
      if (o.fix && n) return add(id, 'input', role, Object.assign({}, o, { v: M.first.g[id], fw: null, bar: null, const0: true }));
      const q = Object.assign({ in: ins.map((x) => x[0]), d: {}, dtex: {}, dsrc: {}, f, src, ftex, fw: step ? step + '_' + n : null, help: role }, o);
      ins.forEach(([k, dv, dt, ds]) => { q.d[k] = dv; q.dtex[k] = dt; q.dsrc[k] = ds; });
      return add(id, 'mid', role, q);
    };
    const one = (id) => [id, () => 1, '1', '1'];
    M.one = one;
    /** Σ a·w + сдвиги. */
    M.dot = (id, role, pairs, bias, step, o) => M.mid(id, role,
      [].concat(...pairs.map(([a, w]) => [[a, (g) => g[w], X(w), N(w)], [w, (g) => g[a], X(a), N(a)]]), (bias || []).map(one)),
      (g) => seq(pairs.map(([a, w]) => g[a] * g[w])) + seq((bias || []).map((b) => g[b])),
      pairs.map(([a, w]) => N(a) + '*' + N(w)).concat((bias || []).map(N)).join(' + '),
      pairs.map(([a, w]) => X(a) + R`\,` + X(w)).concat((bias || []).map(X)).join(' + '), step, Object.assign({ pairs, bias }, o));
    M.mean = (id, role, xs, step, o) => M.mid(id, role, xs.map((x) => [x, () => 1 / xs.length, frac('1', xs.length), '1/' + xs.length]), (g) => seq(xs.map((x) => g[x])) / xs.length,
      xs.length > 1 ? '(' + xs.map(N).join(' + ') + ')/' + xs.length : N(xs[0]), xs.length > 1 ? frac(xs.map(X).join(' + '), xs.length) : X(xs[0]), step, o);
    /** softmax: вероятность места k среди ss. */
    M.soft = (id, role, ss, k, step, o) => M.mid(id, role,
      ss.map((q, j) => [q, (g) => g[id] * ((j === k ? 1 : 0) - sm(ss.map((z) => g[z]), j)), j === k ? 'p\\,(1 - p)'.replace(/p/g, o.me) : '-' + o.me + R`\,` + o.of(j), j === k ? o.ne + '*(1 - ' + o.ne + ')' : '-' + o.ne + '*' + o.no(j)]),
      (g) => sm(ss.map((z) => g[z]), k), 'exp(' + N(ss[k]) + ')/(' + ss.map((q) => 'exp(' + N(q) + ')').join(' + ') + ')', frac('e^{' + X(ss[k]) + '}', ss.map((q) => 'e^{' + X(q) + '}').join(' + ')), step,
      Object.assign({ ss, k, w: (g) => { const v = ss.map((z) => g[z]); return [{ v: v[k] / seq(v), why: 'lsLin' }, { v: v[k], why: 'lsRaw' }, { v: Math.exp(v[k]), why: 'lsNoSum' }]; } }, o));
    return M;
  }
  const sm = (v, k) => { const m = Math.max(...v); const e = v.map((z) => Math.exp(z - m)); return e[k] / seq(e); };

  /** Значения, обратный проход, имена градиентов. back: [[ключ, тип, [{id, src?, tex?, guided?, w?, help}]]] — в порядке решения. */
  function finish(M) {
    const { nodes, BY, n } = M;
    M.g = {};
    M.ids = nodes.map((x) => x.id);
    nodes.forEach((x) => {
      M.g[x.id] = x.in ? tidy(x.f(M.g)) : x.v;
      x.v = M.g[x.id];
    });
    const uses = {};
    nodes.forEach((x) => { uses[x.id] = []; });
    nodes.forEach((x) => (x.in || []).forEach((q) => uses[q].push(x.id)));
    M.uses = uses;
    M.anc = {};
    M.bar = null;
    // ранг: слой графа от данных к результату
    nodes.forEach((x) => { x.rk = x.in ? 1 + Math.max(0, ...x.in.map((q) => BY[q].rk)) : 0; });
    if (!BY.L) return M;
    const bar = { L: 1 };
    for (let k = nodes.length - 1; k >= 0; k--) {
      const x = nodes[k];
      if (x.id !== 'L') bar[x.id] = tidy(seq(uses[x.id].map((c) => bar[c] * BY[c].d[x.id](M.g))));
    }
    M.bar = bar;
    const Lt = BY.L.tex;
    M.gName = (id) => {
      const x = BY[id];
      if (x.delta) return ['d' + id.replace(/^[a-z]+/, '') + sx(n), R`\delta` + (n ? '^{(' + n + ')}' : '') + (x.nm.sub ? '_{' + x.nm.sub + '}' : '')];
      const T = x.fix || !n ? x.tex : x.tex.replace('\\,(' + n + ')', '').replace('^{(' + n + ')}', '');
      return ['g' + id + sx(n), R`\frac{\partial ` + Lt + R`}{\partial ` + T + '}'];
    };
    (M.back || []).forEach(([key, , list]) => list.forEach((q) => { BY[q.id].bar = key + '_' + n; BY[q.id].gf = q; }));
    nodes.forEach((x) => { if (x.kind === 'mid' && !x.bar && x.id !== 'L') x.bar = (M.barOf && M.barOf(x) ? M.barOf(x) : M.back[0][0]) + '_' + n; });
    M.stages = () => stages(M);
    M.outs = M.outs || [];
    M.softs = M.softs || [];
    return M;
  }
  /** Величины, от которых зависят потери. */
  function live(M) {
    if (M.live) return M.live;
    const S = new Set(['L']);
    for (let k = M.nodes.length - 1; k >= 0; k--) if (S.has(M.nodes[k].id)) (M.nodes[k].in || []).forEach((q) => S.add(q));
    // выход softmax, который в потери не входит, на схеме нужен: он рядом с верным ответом
    M.nodes.forEach((x) => x.ss && S.add(x.id));
    return (M.live = S);
  }
  /** Шаги обратного прохода «Что по чему»: слои от потерь к данным, параметры — сразу после своего слоя. */
  function stages(M) {
    const S = live(M);
    const mids = M.nodes.filter((x) => x.in && S.has(x.id));
    const out = [];
    const done = new Set();
    for (let r = Math.max(...mids.map((x) => x.rk)); r >= 1; r--) {
      const st = mids.filter((x) => x.rk === r && !done.has(x.id)).map((x) => x.id);
      if (!st.length) continue;
      out.push(st);
      st.forEach((q) => done.add(q));
      const ps = M.nodes.filter((x) => S.has(x.id) && !x.in && !done.has(x.id) && M.uses[x.id].filter((c) => S.has(c)).every((c) => done.has(c))).map((x) => x.id);
      if (ps.length) out.push(ps);
      ps.forEach((q) => done.add(q));
    }
    return out;
  }


  /* =================================================================================
   * Функции потерь одной ошибки: e = ŷ − y (регрессия) и z (классификация, ответ y ∈ {0, 1})
   * ================================================================================= */
  const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
  const softplus = (u) => (u > 30 ? u : Math.log1p(Math.exp(u)));
  const LF = {
    mse: { f: (e) => e * e, d: (e) => 2 * e },
    mae: { f: Math.abs, d: sgn },
    huber: { f: (e, s) => (Math.abs(e) <= s.kappa ? e * e / 2 : s.kappa * (Math.abs(e) - s.kappa / 2)), d: (e, s) => (Math.abs(e) <= s.kappa ? e : s.kappa * sgn(e)) },
    logcosh: { f: (e) => Math.abs(e) + softplus(-2 * Math.abs(e)) - Math.LN2, d: Math.tanh },
    quantile: { f: (e, s) => (e < 0 ? -s.tau * e : (1 - s.tau) * e), d: (e, s) => (e < 0 ? -s.tau : e > 0 ? 1 - s.tau : 0) },
  };
  /** Потери классификации как функции оценки z: значение и производная по z. */
  const CF = {
    bce: { f: (z, y) => softplus(y ? -z : z), d: (z, y) => sig(z) - y },
    mse: { f: (z, y) => (sig(z) - y) ** 2, d: (z, y) => 2 * (sig(z) - y) * sig(z) * sig(-z) },
    wbce: { f: (z, y, s) => (y ? s.omega * softplus(-z) : softplus(z)), d: (z, y, s) => (y ? s.omega : 1) * (sig(z) - y) },
    focal: { f: (z, y, s) => s.alpha * (1 - sig(y ? z : -z)) ** s.gamma * softplus(y ? -z : z),
      d: (z, y, s) => { const u = y ? z : -z; const p = sig(u); return (y ? 1 : -1) * s.alpha * (-s.gamma * (1 - p) ** s.gamma * p * softplus(-u) - (1 - p) ** (s.gamma + 1)); } },
    smooth: { f: (z, y, s) => { const t = y * (1 - s.eps) + s.eps / 2; return t * softplus(-z) + (1 - t) * softplus(z); }, d: (z, y, s) => sig(z) - (y * (1 - s.eps) + s.eps / 2) },
    hinge: { f: (z, y) => Math.max(0, 1 - (y ? z : -z)), d: (z, y) => (1 - (y ? z : -z) > 0 ? (y ? -1 : 1) : 0) },
  };

  /* =================================================================================
   * Форматы
   * ================================================================================= */
  const D = {};
  /** Минус перед суммой или дробью. */
  const neg = (t) => (t === '0' ? '0' : t[0] === '-' ? t.slice(1).trim() : '-' + t);
  /** Сторона роста потерь по параметру id: вправо (при увеличении), влево (при уменьшении) или ровно. */
  const sideOf = (g) => (Math.abs(g) < 1e-12 ? 'flat' : g > 0 ? 'right' : 'left');
  const SIDES = {
    right: { ru: 'растёт при увеличении, в сторону «+»', en: 'grows when it increases, towards “+”', uz: 'oshirilganda o‘sadi, «+» tomonga' },
    left: { ru: 'растёт при уменьшении, в сторону «−»', en: 'grows when it decreases, towards “−”', uz: 'kamaytirilganda o‘sadi, «−» tomonga' },
    flat: { ru: 'ровно: наклон равен нулю', en: 'flat: the slope is zero', uz: 'tekis: qiyalik nolga teng' },
  };
  const sideField = (M, id) => (K) => {
    const g = M.bar[id];
    const v = sideOf(g);
    const name = 'side' + id + sx(M.n);
    return K.Q(name, R`L\!\left(` + M.X(id) + R`\right)`, v, { type: 'choice', options: ['left', 'flat', 'right'], labels: SIDES, role: 'side', help: 'side', show: v, node: id, wrongs: ['left', 'right', 'flat'].filter((q) => q !== v).map((q) => ({ v: q, why: q === 'flat' ? 'lsNotFlat' : v === 'flat' ? 'lsIsFlat' : 'lsOtherSide' })) });
  };
  const line = (label, ids, o) => Object.assign({ label, ids }, o);
  const B = (key, title, tex, stage, gstage, rows, o) => Object.assign({ key, title, tex, stage, gstage, rows }, o);
  const T3 = {
    par: ['Параметры', 'Parameters', 'Parametrlar'], loss: ['Потери', 'Loss', 'Yo‘qotish'], data: ['Данные', 'Data', 'Ma’lumotlar'],
  };

  /* ---------------- grow: куда растёт loss ---------------- */
  D.grow = (M) => {
    const { s, net } = M;
    const two = s.f === 'quad2';
    const k = J(net.w.length).map((i) => (two ? String(i) : ''));
    k.forEach((i, j) => M.leaf('w' + i, 'param', 'w', net.w[j], { base: 'w', sub: i }));
    const hasS = k.map((i, j) => s.f === 'well' || s.c[j] !== 0);
    const u = k.map((i, j) => (hasS[j] ? 's' : 'w') + i);
    const cT = (i) => 'c' + (i ? '_{' + i + '}' : '');
    const aT = (i) => 'a' + (i ? '_{' + i + '}' : '');
    k.forEach((i, j) => {
      if (!hasS[j]) return;
      const w = 'w' + i;
      if (s.f === 'well') M.mid('s', 'shift', [[w, (g) => 2 * g[w], '2' + M.X(w), '2*' + M.N(w)]], (g) => g[w] ** 2 - s.c[j], M.N(w) + '^2 - c', M.X(w).replace(/^w$/, 'w^{2}').replace(/^w\^\{(\(\d+\))\}$/, R`\bigl(w^{$1}\bigr)^{2}`) + ' - c', 'ls', { base: 's', guided: true, w: (g) => [{ v: 2 * g[w] - s.c[j], why: 'lsTwice' }, { v: g[w] ** 2 + s.c[j], why: 'lsPlusC' }] });
      else M.mid('s' + i, 'shift', [M.one(w)], (g) => g[w] - s.c[j], M.N(w) + ' - c' + i, M.X(w) + ' - ' + cT(i), 'ls', { base: 's', sub: i, guided: true, w: (g) => [{ v: s.c[j] - g[w], why: 'order' }, { v: g[w] + s.c[j], why: 'lsPlusC' }] });
    });
    const val = (g) => seq(u.map((q, j) => s.a[j] * g[q] ** 2)) + s.d;
    const sq = (t) => (/[\^_]/.test(t) ? R`\bigl(` + t + R`\bigr)^{2}` : t + '^{2}');
    const A = (j, src) => (s.a[j] === 1 ? '' : src ? 'a' + k[j] + '*' : aT(k[j]) + R`\,`);
    const tail = (src) => (s.d ? ' + d' : '');
    const dT = (j, src) => (s.a[j] === 1 ? '2' + (src ? '*' : '') : src ? '2*a' + k[j] + '*' : '2' + aT(k[j]) + R`\,`);
    M.mid('L', 'loss', u.map((q, j) => [q, (g) => 2 * s.a[j] * g[q], dT(j) + M.X(q), dT(j, 1) + M.N(q)]), val, u.map((q, j) => A(j, 1) + M.N(q) + '^2').join(' + ') + tail(), u.map((q, j) => A(j) + sq(M.X(q))).join(' + ') + tail(), 'ls',
      { base: 'L', help: 'lgrow', w: (g) => [{ v: seq(u.map((q, j) => s.a[j] * g[q])) + s.d, why: 'lsNoSquare' }, { v: val(g) - s.d, why: 'lsNoD' }, { v: seq(u.map((q, j) => 2 * s.a[j] * g[q])) + s.d, why: 'lsTwice' }] });
    M.steps = [['ls', 'value']];
    if (M.n === 0 && !two) {
      // разностное отношение: h любого знака
      M.mid('wh', 'moved', [M.one('w')], (g) => g.w + s.h, 'w + h', 'w + h', 'df', { base: 'w_h', side: true, w: (g) => [{ v: g.w - s.h, why: 'lsMinusH' }] });
      const fh = (x) => s.a[0] * (s.f === 'well' ? x * x - s.c[0] : x - s.c[0]) ** 2 + s.d;
      const [iS, iT] = s.f === 'well' ? ['(wh^2 - c)', R`\bigl(w_h^{2} - c\bigr)`] : s.c[0] ? ['(wh - c)', '(w_h - c)'] : ['wh', 'w_h'];
      const dfh = (x) => (s.f === 'well' ? 4 * s.a[0] * x * (x * x - s.c[0]) : 2 * s.a[0] * (x - s.c[0]));
      M.mid('Lh', 'lossh', [['wh', (g) => dfh(g.wh), R`L'(w_h)`, dT(0, 1) + iS + (s.f === 'well' ? '*2*wh' : '')]], (g) => fh(g.wh), A(0, 1) + iS + '^2' + tail(), A(0) + iT + '^{2}' + tail(), 'df', { base: 'L_h', side: true, w: (g) => [{ v: g.L + s.h, why: 'lsAddH' }] });
      M.mid('k', 'quot', [['Lh', () => 1 / s.h, frac('1', 'h'), '1/h'], ['L', () => -1 / s.h, '-' + frac('1', 'h'), '-1/h']], (g) => (g.Lh - g.L) / s.h, '(Lh - L)/h', frac('L_h - L', 'h'), 'df', { base: 'k', side: true, w: (g) => [{ v: g.Lh - g.L, why: 'lsNoDivH' }, { v: (g.L - g.Lh) / s.h, why: 'order' }, { v: (g.Lh - g.L) / Math.abs(s.h), why: 'lsAbsH' }] });
      M.steps.push(['df', 'quotient']);
    }
    if (M.prev) {
      const P = M.prev;
      M.steps.push(['dl', 'change']);
      const ps = P.nodes.filter((x) => x.kind === 'param').map((x) => x.id);
      const dv = M.prev.g.L;
      const pv = -s.eta * seq(ps.map((q) => P.bar[q] ** 2));
      M.extraFields.dl = (K) => {
        const q2 = (q) => P.gName(q);
        return [
          K.Q('dL' + sx(M.n), R`\Delta L^{(` + M.n + ')}', M.g.L - dv, { role: 'dloss', help: 'dloss', src: M.N('L') + ' - ' + P.N('L'), tex: M.X('L') + ' - ' + P.X('L'), wrongs: keep(K, [{ v: dv - M.g.L, why: 'order' }], M.g.L - dv) }),
          K.Q('dP' + sx(M.n), R`\widehat{\Delta L}{}^{(` + M.n + ')}', pv, { role: 'dpred', help: 'dpred', src: '-eta*' + (two ? '(' : '') + ps.map((q) => q2(q)[0] + '^2').join(' + ') + (two ? ')' : ''), tex: R`-\eta` + (two ? R`\left[` : R`\,`) + ps.map((q) => R`\left(` + q2(q)[1] + R`\right)^{2}`).join(' + ') + (two ? R`\right]` : ''), wrongs: keep(K, [{ v: -pv, why: 'sign' }, { v: -s.eta * seq(ps.map((q) => P.bar[q])), why: 'lsNoGSquare' }], pv) }),
        ];
      };
    }
    M.back = [['gr', 'grad', k.flatMap((i, j) => (hasS[j] ? [{ id: 's' + i, guided: true, help: 'gshift', w: () => [{ v: s.a[j] * M.g['s' + i], why: 'lsNoTwo' }] }] : []).concat([{ id: 'w' + i, help: 'gwgrow', w: () => [{ v: M.bar['w' + i] / 2, why: 'lsNoTwo' }, { v: M.g.L, why: 'lsLNotG' }, { v: -M.bar['w' + i], why: 'sign' }].concat(s.f === 'well' ? [{ v: M.bar.s, why: 'lsNoInner' }] : []) }]))]];
    M.extraFields.gr = (K) => k.map((i) => sideField(M, 'w' + i)(K));
    M.upd = [['uw', 'upd', k.map((i) => 'w' + i)]];
    M.barOf = () => 'gr';
    M.out = 'L';
    M.outs = [];
    M.defBot = 'w' + k[0];
    M.blocks = [
      B('w', T3.par, 'w', 'ls', 'gr', k.map((i) => line('w' + sbn(i), ['w' + i])), { side: true }),
      ...(hasS.some(Boolean) ? [B('s', ['Отступ от центра', 'Distance from the centre', 'Markazdan masofa'], 's', 'ls', 'gr', k.filter((i, j) => hasS[j]).map((i) => line('s' + sbn(i), ['s' + i])))] : []),
      B('L', T3.loss, 'L', 'ls', null, [line('L', ['L'])]),
      ...(M.BY.k ? [B('k', ['Сдвиг на h', 'Shift by h', 'h ga siljish'], 'k', 'df', null, [line('w + h', ['wh']), line('L(w + h)', ['Lh']), line('k', ['k'])], { apart: true })] : []),
    ];
  };

  /* ---------------- reg: регрессия ---------------- */
  D.reg = (M) => {
    const { s, net } = M;
    const m = s.x.length;
    const I = J(m);
    I.forEach((i) => { M.leaf('x' + i, 'input', 'x', s.x[i - 1], { base: 'x', sub: i, fix: true }); });
    I.forEach((i) => { M.leaf('y' + i, 'input', 'y', s.y[i - 1], { base: 'y', sub: i, fix: true }); });
    M.leaf('w', 'param', 'w', net.w[0], { base: 'w' });
    M.leaf('b', 'param', 'b', net.b[0], { base: 'b' });
    I.forEach((i) => M.dot('yh' + i, 'pred', [['w', 'x' + i]], ['b'], 'pr', { base: R`\hat y`, pn: 'ŷ', sub: i, delta: true, w: (g) => [{ v: g.w * g['x' + i], why: 'noBias' }] }));
    I.forEach((i) => M.mid('e' + i, 'err', [M.one('yh' + i), ['y' + i, () => -1, '-1', '-1']], (g) => g['yh' + i] - g['y' + i], M.N('yh' + i) + ' - y' + i, M.X('yh' + i) + ' - y_{' + i + '}', 'er', { base: 'e', sub: i, w: (g) => [{ v: g['y' + i] - g['yh' + i], why: 'order' }] }));
    // ветвь потерь: запись значения и производной
    const F = LF[s.loss];
    const part = (i, e) => {
      const [n, x] = [M.N('e' + i), M.X('e' + i)];
      const S = [n + '/abs(' + n + ')', R`\operatorname{sign}\,` + x];
      const near = Math.abs(e) <= s.kappa;
      return {
        mse: [n + '^2', M.n ? R`\bigl(` + x + R`\bigr)^{2}` : 'e_{' + i + '}^{2}', '2*' + n, '2' + x],
        mae: ['abs(' + n + ')', '|' + x + '|', S[0], S[1]],
        huber: near ? [n + '^2/2', R`\tfrac12` + (M.n ? R`\bigl(` + x + R`\bigr)^{2}` : 'e_{' + i + '}^{2}'), n, x] : ['kap*(abs(' + n + ') - kap/2)', R`\kappa\left(|` + x + R`| - \tfrac{\kappa}{2}\right)`, 'kap*' + S[0], R`\kappa\,` + S[1]],
        logcosh: ['ln(cosh(' + n + '))', R`\ln\cosh ` + x, 'tanh(' + n + ')', R`\tanh ` + x],
        quantile: e < 0 ? ['-tau*' + n, R`-\tau\,` + x, '-tau', R`-\tau`] : ['(1 - tau)*' + n, R`(1 - \tau)\,` + x, '1 - tau', R`1 - \tau`],
      }[s.loss];
    };
    I.forEach((i) => {
      const e = net.w[0] * s.x[i - 1] + net.b[0] - s.y[i - 1];
      const t = part(i, e);
      const w = (g) => {
        const q = g['e' + i];
        return { mse: [{ v: q, why: 'lsNoSquare' }, { v: 2 * q, why: 'lsTwice' }, { v: -q * q, why: 'sign' }], mae: [{ v: q, why: 'lsNoAbs' }, { v: q * q, why: 'lsIsMse' }], huber: [{ v: Math.abs(q) <= s.kappa ? s.kappa * (Math.abs(q) - s.kappa / 2) : q * q / 2, why: 'lsOtherBranch' }, { v: q * q, why: 'lsIsMse' }], logcosh: [{ v: Math.cosh(q), why: 'lsNoLn' }, { v: Math.tanh(q), why: 'lsIsDer' }], quantile: [{ v: q < 0 ? -(1 - s.tau) * q : s.tau * q, why: 'lsOtherTau' }, { v: -g['L' + i], why: 'sign' }] }[s.loss];
      };
      M.mid('L' + i, 'ptl', [['e' + i, (g) => F.d(g['e' + i], s), t[3], t[2]]], (g) => F.f(g['e' + i], s), t[0], t[1], 'ls', { base: R`\ell`, pn: 'ℓ', sub: i, w, help: 'pt_' + s.loss });
      M.info['L' + i] = t;
    });
    M.mean('L', 'loss', I.map((i) => 'L' + i), 'ls', { base: 'L', help: 'lmean', w: (g) => [{ v: seq(I.map((i) => g['L' + i])), why: 'lsSumNotMean' }] });
    M.steps = [['pr', 'pred'], ['er', 'err'], ['ls', 'loss']];
    const dv = (i) => F.d(M.g['e' + i], s);
    M.back = [
      ['do', 'delta', I.map((i) => ({ id: 'yh' + i, help: 'dreg', src: () => { const t = M.info['L' + i][2]; return m === 1 ? t : (/[+-]/.test(t.slice(1)) ? '(' + t + ')' : t) + '/' + m; }, tex: () => { const t = M.info['L' + i][3]; return m === 1 ? t : frac(t, m); }, w: () => [{ v: dv(i), why: 'lsNoMean' }, { v: -M.bar['yh' + i], why: 'order' }, { v: M.g['e' + i] / m, why: 'lsNoTwo' }, { v: s.loss === 'mse' ? NaN : 2 * M.g['e' + i] / m, why: 'lsIsMse' }].concat(s.loss === 'quantile' ? [{ v: (dv(i) < 0 ? 1 - s.tau : -s.tau) / m, why: 'lsOtherTau' }] : []) }))],
      ['gw', 'gwb', [{ id: 'w', help: 'gwreg', w: () => [{ v: seq(I.map((i) => M.bar['yh' + i])), why: 'gwNoX' }] }, { id: 'b', help: 'gbsum', w: () => [{ v: M.bar.w, why: 'lsWithX' }] }]],
    ];
    M.extraFields.gw = (K) => [sideField(M, 'w')(K)];
    M.barOf = () => 'do';
    M.upd = [['uw', 'upd', ['w', 'b']]];
    M.out = 'L';
    M.outs = I.map((i) => 'yh' + i);
    M.defBot = 'w';
    M.blocks = [
      B('x', T3.data, 'x,\\,y', 'pr', null, I.map((i) => line(String(i), ['x' + i, 'y' + i])), { cols: ['x', 'y'] }),
      B('w', T3.par, 'w,\\,b', 'pr', 'gw', [line('w', ['w']), line('b', ['b'])], { side: true }),
      B('e', ['Предсказания и ошибки', 'Predictions and errors', 'Bashoratlar va xatolar'], R`\hat y,\,e,\,\ell`, 'er', 'do', I.map((i) => line(String(i), ['yh' + i, 'e' + i, 'L' + i])), { cols: [R`\hat y`, 'e', R`\ell`] }),
      B('L', T3.loss, 'L', 'ls', null, [line('L', ['L'])]),
    ];
  };

  /* ---------------- bin: нейрон «да / нет» ---------------- */
  const sigNode = (M, id, o, step, q) => {
    const t = q.base + (M.n ? '^{(' + M.n + ')}' : '') + (q.sub ? '_{' + q.sub + '}' : '');
    return M.mid(id, 'sig', [[o, (g) => g[id] * (1 - g[id]), t + R`\,(1 - ` + t + ')', id + sx(M.n) + '*(1 - ' + id + sx(M.n) + ')']], (g) => sig(g[o]), '1/(1 + exp(-(' + M.N(o) + ')))', R`\sigma(` + M.X(o) + ')', step, Object.assign({ w: (g) => [{ v: g[o], why: 'noAct' }, { v: 1 - g[id], why: 'lsOther' }, { v: Math.exp(g[o]), why: 'lsNoSum' }] }, q));
  };
  D.bin = (M) => {
    const { s, net } = M;
    const I = J(s.x.length);
    const one = I.length === 1;
    const y = s.y;
    const ix = (i) => (one ? '' : i);
    I.forEach((i) => M.leaf('x' + ix(i), 'input', 'x', s.x[i - 1], { base: 'x', sub: ix(i), fix: true }));
    I.forEach((i) => M.leaf('w' + ix(i), 'param', 'w', net.w[i - 1], { base: 'w', sub: ix(i) }));
    M.leaf('b', 'param', 'b', net.b[0], { base: 'b' });
    M.dot('z', 'score', I.map((i) => ['w' + ix(i), 'x' + ix(i)]), ['b'], 'sc', { base: 'z', delta: true, w: (g) => [{ v: g.z - g.b, why: 'noBias' }] });
    const hinge = s.loss === 'hinge';
    M.steps = [['sc', 'score']];
    if (!hinge) { sigNode(M, 'a', 'z', 'pr', { base: 'a' }); M.steps.push(['pr', 'prob']); }
    const [aN, aT] = hinge ? [] : [M.N('a'), M.X('a')];
    const pT = y ? aT : '1 - ' + aT;
    const pN = y ? aN : '1 - ' + aN;
    const lnT = y ? R`\ln ` + aT : R`\ln(1 - ` + aT + ')';
    const lnN = 'ln(' + pN + ')';
    const dl = (g) => (y ? -1 / g.a : 1 / (1 - g.a)); // производная −ln p_t по a
    const dlT = y ? '-' + frac('1', aT) : frac('1', '1 - ' + aT);
    const dlN = y ? '-1/' + aN : '1/(1 - ' + aN + ')';
    const wl = (g) => [{ v: -g.L, why: 'sign' }, { v: -Math.log(y ? 1 - g.a : g.a), why: 'lsOther' }];
    const loss = (ins, f, src, tex, w) => M.mid('L', 'loss', ins, f, src, tex, 'ls', { base: 'L', help: 'lb_' + s.loss, w });
    if (s.loss === 'mse') loss([['a', (g) => 2 * (g.a - y), '2(' + aT + ' - ' + y + ')', '2*(' + aN + ' - ' + y + ')']], (g) => (g.a - y) ** 2, '(' + aN + ' - ' + y + ')^2', '(' + aT + ' - ' + y + ')^{2}', (g) => [{ v: g.a - y, why: 'lsNoSquare' }, { v: 2 * (g.a - y), why: 'lsTwice' }, { v: (1 - y - g.a) ** 2, why: 'lsOther' }]);
    if (s.loss === 'bce') loss([['a', dl, dlT, dlN]], (g) => -Math.log(y ? g.a : 1 - g.a), '-' + lnN, '-' + lnT, wl);
    if (s.loss === 'wbce') {
      const o = y ? s.omega : 1;
      loss([['a', (g) => o * dl(g), y ? '-' + frac(R`\omega`, aT) : dlT, y ? '-om/' + aN : dlN]], (g) => -o * Math.log(y ? g.a : 1 - g.a), (y ? '-om*' : '-') + lnN, (y ? R`-\omega\,` : '-') + lnT, (g) => wl(g).concat(y ? [{ v: -Math.log(g.a), why: 'lsNoOmega' }] : [{ v: -s.omega * Math.log(1 - g.a), why: 'lsOmegaZero' }]));
    }
    if (s.loss === 'smooth') {
      M.mid('t', 'smo', [], () => y * (1 - s.eps) + s.eps / 2, y ? '1 - eps + eps/2' : 'eps/2', y ? R`1 - \varepsilon + \tfrac{\varepsilon}{2}` : R`\tfrac{\varepsilon}{2}`, 'tg', { base: 't', side: true, fix: true, w: () => [{ v: y ? 1 - s.eps : s.eps, why: 'lsNoShare' }] });
      if (!M.n) M.steps.push(['tg', 'target']);
      loss([['a', (g) => (g.a - g.t) / (g.a * (1 - g.a)), frac(aT + ' - t', aT + R`\,(1 - ` + aT + ')'), '(' + aN + ' - t)/(' + aN + '*(1 - ' + aN + '))']], (g) => -g.t * Math.log(g.a) - (1 - g.t) * Math.log(1 - g.a), '-t*ln(' + aN + ') - (1 - t)*ln(1 - ' + aN + ')', R`-t\ln ` + aT + R` - (1 - t)\ln(1 - ` + aT + ')', (g) => [{ v: -Math.log(y ? g.a : 1 - g.a), why: 'lsNoSmooth' }, { v: -g.L, why: 'sign' }, { v: -(1 - g.t) * Math.log(g.a) - g.t * Math.log(1 - g.a), why: 'lsOther' }]);
    }
    if (s.loss === 'focal') {
      M.mid('pt', 'pt', [['a', () => (y ? 1 : -1), y ? '1' : '-1', y ? '1' : '-1']], (g) => (y ? g.a : 1 - g.a), pN, pT, 'ls', { base: 'p_t', w: (g) => [{ v: 1 - g.pt, why: 'lsOther' }] });
      const [n, x] = [M.N('pt'), M.n ? 'p_t^{(' + M.n + ')}' : 'p_t'];
      M.BY.pt.tex = x;
      const [al, ga] = [s.alpha, s.gamma];
      loss([['pt', (g) => al * (ga * (1 - g.pt) ** (ga - 1) * Math.log(g.pt) - (1 - g.pt) ** ga / g.pt), R`\alpha\left(\gamma(1 - ` + x + R`)^{\gamma - 1}\ln ` + x + ' - ' + frac('(1 - ' + x + R`)^{\gamma}`, x) + R`\right)`, 'al*(gam*(1 - ' + n + ')^(gam - 1)*ln(' + n + ') - (1 - ' + n + ')^gam/' + n + ')']],
        (g) => -al * (1 - g.pt) ** ga * Math.log(g.pt), '-al*(1 - ' + n + ')^gam*ln(' + n + ')', R`-\alpha\,(1 - ` + x + R`)^{\gamma}\ln ` + x, (g) => [{ v: -Math.log(g.pt), why: 'lsNoFocus' }, { v: -al * g.pt ** ga * Math.log(g.pt), why: 'lsFocusP' }, { v: -((1 - g.pt) ** ga) * Math.log(g.pt), why: 'lsNoAlpha' }, { v: -g.L, why: 'sign' }]);
    }
    if (hinge) {
      M.mid('mg', 'marg', [['z', () => (y ? -1 : 1), y ? '-1' : '1', y ? '-1' : '1']], (g) => 1 - (y ? g.z : -g.z), y ? '1 - ' + M.N('z') : '1 + ' + M.N('z'), y ? '1 - ' + M.X('z') : '1 + ' + M.X('z'), 'ls', { base: 'm', w: (g) => [{ v: 1 + (y ? g.z : -g.z), why: 'sign' }] });
      const on = 1 - (y ? 1 : -1) * (seq(I.map((i) => net.w[i - 1] * s.x[i - 1])) + net.b[0]) > 0;
      M.on = on;
      loss([['mg', () => (on ? 1 : 0), on ? '1' : '0', on ? '1' : '0']], (g) => Math.max(0, g.mg), on ? M.N('mg') : '0', R`\max(0,\ ` + M.X('mg') + ')', (g) => [{ v: on ? 0 : g.mg, why: 'lsMaxSide' }]);
    }
    M.steps.push(['ls', 'loss']);
    const bk = [];
    if (s.loss === 'focal') bk.push({ id: 'pt', help: 'gpt', w: () => [{ v: -s.alpha * (1 - M.g.pt) ** s.gamma / M.g.pt, why: 'lsOneTerm' }, { v: -M.bar.pt, why: 'sign' }] });
    else if (!hinge) bk.push({ id: 'a', help: 'ga_' + s.loss, w: () => [{ v: -M.bar.a, why: 'sign' }, { v: M.bar.a / 2, why: 'lsNoTwo' }] });
    const F = { bce: null, smooth: null, mse: null,
      wbce: [y ? 'om*(' + aN + ' - 1)' : aN, y ? R`\omega\,(` + aT + ' - 1)' : aT],
      focal: [(y ? '' : '-') + M.gNameLate('pt')[0] + '*' + aN + '*(1 - ' + aN + ')', (y ? '' : '-') + M.gNameLate('pt')[1] + R`\,` + aT + R`\,(1 - ` + aT + ')'],
      hinge: M.on ? (y ? ['-1', '-1'] : ['1', '1']) : ['0', '0'] }[s.loss];
    if (s.loss === 'bce') M.y = { z: y };
    if (s.loss === 'smooth') M.y = { z: 't' };
    bk.push(Object.assign({ id: 'z', help: 'dz_' + s.loss, w: () => (s.loss === 'mse' ? [{ v: M.bar.a, why: 'lsNoSigma' }, { v: M.g.a - y, why: 'lsBceForm' }] : s.loss === 'focal' ? [{ v: M.bar.pt, why: 'lsNoSigma' }, { v: -M.bar.z, why: 'sign' }] : s.loss === 'wbce' ? [{ v: M.g.a - y, why: 'lsNoOmega' }, { v: -M.bar.z, why: 'order' }] : s.loss === 'hinge' ? [{ v: M.on ? 0 : y ? -1 : 1, why: 'lsMaxSide' }, { v: -M.bar.z, why: 'sign' }] : [{ v: M.bar.a, why: 'lsNoSigma' }]) }, F ? { src: () => F[0], tex: () => F[1] } : {}));
    M.back = [['do', 'delta', bk], ['gw', 'gwb', I.map((i) => ({ id: 'w' + ix(i), help: 'gwx', w: () => [{ v: M.bar.z, why: 'gwNoX' }] })).concat([{ id: 'b', help: 'gbz' }])]];
    M.extraFields.gw = (K) => I.map((i) => sideField(M, 'w' + ix(i))(K));
    M.barOf = () => 'do';
    M.upd = [['uw', 'upd', I.map((i) => 'w' + ix(i)).concat(['b'])]];
    M.out = 'L';
    M.outs = hinge ? ['z'] : ['a'];
    M.defBot = 'w' + ix(1);
    M.blocks = [
      B('x', T3.data, 'x', 'sc', null, I.map((i) => line('x' + sbn(ix(i)), ['x' + ix(i)]))),
      B('w', T3.par, 'w,\\,b', 'sc', 'gw', I.map((i) => line('w' + sbn(ix(i)), ['w' + ix(i)])).concat([line('b', ['b'])]), { side: true }),
      B('z', ['Оценка', 'Score', 'Baho'], 'z', 'sc', 'do', [line('z', ['z'])]),
      hinge ? B('mg', ['До отступа', 'To the margin', 'Zaxiragacha'], 'm', 'ls', 'do', [line('m', ['mg'])]) : B('a', ['Вероятность', 'Probability', 'Ehtimollik'], 'a', 'pr', 'do', [line('a', ['a'])].concat(M.BY.pt ? [line('pₜ', ['pt'])] : [])),
      B('L', T3.loss, 'L', 'ls', null, [line('L', ['L'])]),
    ];
  };

  /* ---------------- versus: MSE против BCE на одном нейроне ---------------- */
  D.versus = (M) => {
    const { s } = M;
    const y = s.y;
    M.leaf('z', 'input', 'z', s.z, { base: 'z' });
    sigNode(M, 'a', 'z', 'pr', { base: 'a' });
    M.mid('s', 'sder', [['a', (g) => 1 - 2 * g.a, '1 - 2a', '1 - 2*a']], (g) => g.a * (1 - g.a), 'a*(1 - a)', R`a\,(1 - a)`, 'pr', { base: R`\sigma'`, pn: 'σ′', w: (g) => [{ v: 1 - g.a, why: 'lsHalfSigma' }] });
    const e = 'a - ' + y;
    const p = y ? 'a' : '1 - a';
    M.mid('Lm', 'lmse', [['a', (g) => 2 * (g.a - y), '2(' + e + ')', '2*(' + e + ')']], (g) => (g.a - y) ** 2, '(' + e + ')^2', '(' + e + ')^{2}', 'lv', { base: R`L_{\mathrm{MSE}}`, pn: 'L', w: (g) => [{ v: g.a - y, why: 'lsNoSquare' }] });
    M.mid('Lb', 'lbce', [['a', (g) => (y ? -1 / g.a : 1 / (1 - g.a)), y ? R`-\frac1a` : R`\frac{1}{1 - a}`, y ? '-1/a' : '1/(1 - a)']], (g) => -Math.log(y ? g.a : 1 - g.a), '-ln(' + p + ')', y ? R`-\ln a` : R`-\ln(1 - a)`, 'lv', { base: R`L_{\mathrm{BCE}}`, pn: 'L', w: (g) => [{ v: -g.Lb, why: 'sign' }, { v: -Math.log(y ? 1 - g.a : g.a), why: 'lsOther' }] });
    const dT = (A, q) => R`\frac{\partial L_{\mathrm{` + A + R`}}}{\partial ` + q + '}';
    M.mid('gam', 'gam', [['a', () => 2, '2', '2']], (g) => 2 * (g.a - y), '2*(' + e + ')', '2(' + e + ')', 'ga', { base: dT('MSE', 'a'), pn: '∂L/∂a', w: (g) => [{ v: g.a - y, why: 'lsNoTwo' }, { v: 2 * (y - g.a), why: 'order' }] });
    M.mid('gab', 'gab', [['a', (g) => (y ? 1 / g.a ** 2 : 1 / (1 - g.a) ** 2), y ? R`\frac{1}{a^2}` : R`\frac{1}{(1-a)^2}`, y ? '1/a^2' : '1/(1 - a)^2']], (g) => (y ? -1 / g.a : 1 / (1 - g.a)), y ? '-1/a' : '1/(1 - a)', y ? R`-\frac{1}{a}` : R`\frac{1}{1 - a}`, 'ga', { base: dT('BCE', 'a'), pn: '∂L/∂a', w: (g) => [{ v: -g.gab, why: 'sign' }, { v: y ? 1 / (1 - g.a) : -1 / g.a, why: 'lsOther' }] });
    M.mid('gzm', 'gzm', [['gam', (g) => g.s, R`\sigma'`, 's'], ['s', (g) => g.gam, dT('MSE', 'a'), 'gam']], (g) => g.gam * g.s, 'gam*s', dT('MSE', 'a') + R`\cdot\sigma'`, 'gz', { base: dT('MSE', 'z'), pn: '∂L/∂z', w: (g) => [{ v: g.a - y, why: 'lsBceForm' }, { v: g.gam, why: 'lsNoSigma' }] });
    M.mid('gzb', 'gzb', [['a', () => 1, '1', '1']], (g) => g.a - y, 'a - ' + y, 'a - ' + y, 'gz', { base: dT('BCE', 'z'), pn: '∂L/∂z', w: (g) => [{ v: y - g.a, why: 'order' }, { v: g.gab, why: 'lsNoSigma' }] });
    M.mid('r', 'ratio', [['gzb', (g) => 1 / g.gzm, frac('1', dT('MSE', 'z')), '1/gzm'], ['gzm', (g) => -g.gzb / g.gzm ** 2, '-' + frac('r', dT('MSE', 'z')), '-r/gzm']], (g) => g.gzb / g.gzm, 'gzb/gzm', frac(dT('BCE', 'z'), dT('MSE', 'z')), 'cp', { base: 'r', w: (g) => [{ v: g.gzm / g.gzb, why: 'lsFlip' }, { v: g.Lb / g.Lm, why: 'lsRatioL' }] });
    ['m', 'b'].forEach((q) => M.mid('d' + q, 'stepz', [['gz' + q, () => -s.eta, R`-\eta`, '-eta']], (g) => -s.eta * g['gz' + q], '-eta*gz' + q, R`-\eta\,` + dT(q === 'm' ? 'MSE' : 'BCE', 'z'), 'cp', { base: R`\Delta z_{\mathrm{` + (q === 'm' ? 'MSE' : 'BCE') + '}}', pn: 'Δz', w: (g) => [{ v: s.eta * g['gz' + q], why: 'upHill' }, { v: -g['gz' + q], why: 'noEta' }] }));
    M.steps = [['pr', 'neuron'], ['lv', 'both'], ['ga', 'bya'], ['gz', 'byz'], ['cp', 'compare']];
    M.blocks = [
      B('z', ['Нейрон', 'Neuron', 'Neyron'], 'z,\\,a', 'pr', null, [line('z', ['z']), line('a', ['a']), line('σ′', ['s'])]),
      B('v', ['Две функции потерь', 'Two loss functions', 'Ikki yo‘qotish funksiyasi'], 'L', 'cp', null, [line('MSE', ['Lm', 'gam', 'gzm', 'dm']), line('BCE', ['Lb', 'gab', 'gzb', 'db'], { good: true })], { cols: ['L', R`\partial L/\partial a`, R`\partial L/\partial z`, R`\Delta z`] }),
      B('r', ['Во сколько раз', 'How many times', 'Necha marta'], 'r', 'cp', null, [line('r', ['r'])]),
    ];
    M.outs = ['a'];
  };

  /* ---------------- multi: softmax и перекрёстная энтропия ---------------- */
  D.multi = (M) => {
    const { s, net } = M;
    const I = J(s.x.length);
    const C = s.b.length;
    const Q = J(C);
    const y = s.y;
    I.forEach((i) => M.leaf('x' + i, 'input', 'x', s.x[i - 1], { base: 'x', sub: i, fix: true }));
    I.forEach((i) => Q.forEach((c) => M.leaf('w' + i + '_' + c, 'param', 'w', net.W[i - 1][c - 1], { base: 'w', sub: [i, c] })));
    Q.forEach((c) => M.leaf('b' + c, 'param', 'b', net.b[c - 1], { base: 'b', sub: c }));
    Q.forEach((c) => M.dot('z' + c, 'score', I.map((i) => ['x' + i, 'w' + i + '_' + c]), ['b' + c], 'sc', { base: 'z', sub: c, delta: true, w: (g) => [{ v: g['z' + c] - g['b' + c], why: 'noBias' }] }));
    const zs = Q.map((c) => 'z' + c);
    const me = (k) => 'p' + (k + 1);
    const T = (k) => (M.n ? 'p^{(' + M.n + ')}_{' : 'p_{') + (k + 1) + '}';
    Q.forEach((c) => M.soft('p' + c, 'soft', zs, c - 1, 'pr', { base: 'p', sub: c, me: T(c - 1), of: T, ne: me(c - 1) + sx(M.n), no: (k) => me(k) + sx(M.n) }));
    M.steps = [['sc', 'score'], ['pr', 'softmax']];
    const om = s.omega ? s.omega[y - 1] : 1;
    const oT = s.omega ? R`\omega_{` + y + '}' : '';
    const oN = 'om' + y;
    const py = 'p' + y;
    if (s.eps) {
      Q.forEach((c) => M.mid('t' + c, 'smoc', [], () => (c === y ? 1 - s.eps : 0) + s.eps / C, c === y ? '1 - eps + eps/' + C : 'eps/' + C, c === y ? R`1 - \varepsilon + \tfrac{\varepsilon}{` + C + '}' : R`\tfrac{\varepsilon}{` + C + '}', 'tg', { base: 't', sub: c, side: true, fix: true, w: () => [{ v: c === y ? 1 - s.eps : s.eps, why: 'lsNoShare' }, { v: c === y ? NaN : s.eps / (C - 1), why: 'lsShareRest' }] }));
      if (!M.n) M.steps.push(['tg', 'target']);
      M.mid('L', 'loss', Q.map((c) => ['p' + c, (g) => -g['t' + c] / g['p' + c], '-' + frac('t_{' + c + '}', M.X('p' + c)), '-t' + c + '/' + M.N('p' + c)]), (g) => -seq(Q.map((c) => g['t' + c] * Math.log(g['p' + c]))), Q.map((c) => '-t' + c + '*ln(' + M.N('p' + c) + ')').join(' ').replace(/ -t/g, ' - t'), Q.map((c) => '-t_{' + c + R`}\ln ` + M.X('p' + c)).join(' '), 'ls', { base: 'L', help: 'lsce', w: (g) => [{ v: -Math.log(g[py]), why: 'lsNoSmooth' }, { v: -g.L, why: 'sign' }] });
    } else {
      M.mid('L', 'loss', [[py, (g) => -om / g[py], '-' + frac(s.omega ? oT : '1', M.X(py)), '-' + (s.omega ? oN : '1') + '/' + M.N(py)]], (g) => -om * Math.log(g[py]), '-' + (s.omega ? oN + '*' : '') + 'ln(' + M.N(py) + ')', '-' + (s.omega ? oT + R`\,` : '') + R`\ln ` + M.X(py), 'ls', { base: 'L', help: 'lce', w: (g) => [{ v: -g.L, why: 'sign' }, { v: -om * Math.log(g['p' + ((y % C) + 1)]), why: 'lsOther' }, { v: -seq(Q.map((c) => Math.log(g['p' + c]))), why: 'lsAllLn' }].concat(s.omega ? [{ v: -Math.log(g[py]), why: 'lsNoOmega' }] : []) });
    }
    M.steps.push(['ls', 'loss']);
    const t = (c) => (s.eps ? 't' + c : c === y ? '1' : '0');
    const tT = (c) => (s.eps ? 't_{' + c + '}' : c === y ? '1' : '0');
    const df = (c) => { const [n, x] = [M.N('p' + c), M.X('p' + c)]; return [n + ' - ' + t(c), x + ' - ' + tT(c)]; };
    M.back = [
      ['do', 'delta', Q.map((c) => ({ id: 'z' + c, help: 'dsoft', src: () => (s.omega ? oN + '*(' + df(c)[0] + ')' : df(c)[0]), tex: () => (s.omega ? oT + R`\,(` + df(c)[1] + ')' : df(c)[1]), w: () => [{ v: -M.bar['z' + c], why: 'order' }, { v: s.omega ? M.bar['z' + c] / om : NaN, why: 'lsNoOmega' }, { v: c === y ? M.g['p' + c] : M.g['p' + c] - 1, why: 'lsOneHot' }] }))],
      ['gw', 'gwc', I.flatMap((i) => Q.map((c) => ({ id: 'w' + i + '_' + c, help: 'gwm', w: () => [{ v: M.bar['z' + c], why: 'gwNoX' }] }))).concat(Q.map((c) => ({ id: 'b' + c, help: 'gbz' })))],
    ];
    M.barOf = () => 'do';
    M.upd = [['uw', 'upd', I.flatMap((i) => Q.map((c) => 'w' + i + '_' + c)).concat(Q.map((c) => 'b' + c))]];
    M.softs = [zs.slice()];
    M.out = 'L';
    M.outs = Q.map((c) => 'p' + c);
    M.defBot = 'w1_1';
    const L = s.classes || Q.map(String);
    M.blocks = [
      B('x', T3.data, 'x', 'sc', null, [line('x', I.map((i) => 'x' + i))]),
      B('w', T3.par, 'W,\\,b', 'sc', 'gw', I.map((i) => line('x' + sbn(i), Q.map((c) => 'w' + i + '_' + c))).concat([line('b', Q.map((c) => 'b' + c))]), { side: true, cols: Q.map((c) => tt(L[c - 1])) }),
      B('p', ['Оценки и вероятности', 'Scores and probabilities', 'Baholar va ehtimolliklar'], 'z,\\,p', 'pr', 'do', Q.map((c) => line(L[c - 1], ['z' + c, 'p' + c].concat(s.eps ? ['t' + c] : []), { good: c === y })), { cols: ['z', 'p'].concat(s.eps ? ['t'] : []) }),
      B('L', T3.loss, 'L', 'ls', null, [line('L', ['L'])]),
    ];
  };

  /* ---------------- dist: энтропия, перекрёстная энтропия, KL ---------------- */
  D.dist = (M) => {
    const { s } = M;
    const Q = J(s.p.length);
    Q.forEach((c) => M.leaf('p' + c, 'input', 'prob', s.p[c - 1], { base: 'p', sub: c }));
    Q.forEach((c) => M.leaf('q' + c, 'input', 'prob', s.q[c - 1], { base: 'q', sub: c }));
    Q.forEach((c) => M.mid('h' + c, 'hterm', [['p' + c, (g) => -Math.log(g['p' + c]) - 1, R`-\ln p_{` + c + '} - 1', '-ln(p' + c + ') - 1']], (g) => -g['p' + c] * Math.log(g['p' + c]), '-p' + c + '*ln(p' + c + ')', '-p_{' + c + R`}\ln p_{` + c + '}', 'en', { base: 'h', sub: c, guided: true, w: (g) => [{ v: -g['h' + c], why: 'sign' }, { v: -Math.log(g['p' + c]), why: 'lsNoWeight' }] }));
    M.mid('H', 'ent', Q.map((c) => M.one('h' + c)), (g) => seq(Q.map((c) => g['h' + c])), Q.map((c) => 'h' + c).join(' + '), Q.map((c) => 'h_{' + c + '}').join(' + '), 'en', { base: 'H', w: (g) => [{ v: -seq(Q.map((c) => Math.log(g['p' + c]))), why: 'lsNoWeight' }] });
    Q.forEach((c) => M.mid('c' + c, 'cterm', [['p' + c, (g) => -Math.log(g['q' + c]), R`-\ln q_{` + c + '}', '-ln(q' + c + ')'], ['q' + c, (g) => -g['p' + c] / g['q' + c], '-' + frac('p_{' + c + '}', 'q_{' + c + '}'), '-p' + c + '/q' + c]], (g) => -g['p' + c] * Math.log(g['q' + c]), '-p' + c + '*ln(q' + c + ')', '-p_{' + c + R`}\ln q_{` + c + '}', 'ce', { base: 'c', sub: c, guided: true, w: (g) => [{ v: -g['q' + c] * Math.log(g['p' + c]), why: 'lsSwapPQ' }, { v: -g['c' + c], why: 'sign' }] }));
    M.mid('C', 'xent', Q.map((c) => M.one('c' + c)), (g) => seq(Q.map((c) => g['c' + c])), Q.map((c) => 'c' + c).join(' + '), Q.map((c) => 'c_{' + c + '}').join(' + '), 'ce', { base: R`\mathrm{CE}`, pn: 'CE', w: (g) => [{ v: -seq(Q.map((c) => g['q' + c] * Math.log(g['p' + c]))), why: 'lsSwapPQ' }] });
    M.mid('K', 'kl', [M.one('C'), ['H', () => -1, '-1', '-1']], (g) => g.C - g.H, 'C - H', R`\mathrm{CE} - H`, 'kl', { base: R`\mathrm{KL}`, pn: 'KL', w: (g) => [{ v: g.H - g.C, why: 'order' }, { v: g.C + g.H, why: 'sign' }] });
    Q.forEach((c) => M.mid('r' + c, 'rterm', [['q' + c, (g) => Math.log(g['q' + c] / g['p' + c]) + 1, R`\ln\frac{q_{` + c + '}}{p_{' + c + '}} + 1', 'ln(q' + c + '/p' + c + ') + 1'], ['p' + c, (g) => -g['q' + c] / g['p' + c], '-' + frac('q_{' + c + '}', 'p_{' + c + '}'), '-q' + c + '/p' + c]], (g) => g['q' + c] * Math.log(g['q' + c] / g['p' + c]), 'q' + c + '*ln(q' + c + '/p' + c + ')', 'q_{' + c + R`}\ln\frac{q_{` + c + '}}{p_{' + c + '}}', 'kr', { base: 'r', sub: c, guided: true, w: (g) => [{ v: -g['r' + c], why: 'sign' }, { v: g['p' + c] * Math.log(g['p' + c] / g['q' + c]), why: 'lsSwapPQ' }] }));
    M.mid('R', 'klr', Q.map((c) => M.one('r' + c)), (g) => seq(Q.map((c) => g['r' + c])), Q.map((c) => 'r' + c).join(' + '), Q.map((c) => 'r_{' + c + '}').join(' + '), 'kr', { base: R`\mathrm{KL}_{\leftarrow}`, pn: 'KL←', w: (g) => [{ v: g.K, why: 'lsSameKL' }, { v: -g.R, why: 'sign' }] });
    M.steps = [['en', 'entropy'], ['ce', 'cross'], ['kl', 'kl'], ['kr', 'reverse']];
    const L = s.labels || Q.map(String);
    M.blocks = [
      B('p', ['Распределения', 'Distributions', 'Taqsimotlar'], 'p,\\,q', 'en', null, Q.map((c) => line(L[c - 1], ['p' + c, 'q' + c])), { cols: ['p', 'q'] }),
      B('t', ['Слагаемые', 'Terms', 'Qo‘shiluvchilar'], 'h,\\,c,\\,r', 'kr', null, Q.map((c) => line(L[c - 1], ['h' + c, 'c' + c, 'r' + c])), { cols: [R`-p\ln p`, R`-p\ln q`, R`q\ln\tfrac qp`] }),
      B('o', ['Итоги', 'Totals', 'Yakunlar'], R`H,\,\mathrm{CE},\,\mathrm{KL}`, 'kr', null, [line('H', ['H']), line('CE', ['C']), line('KL →', ['K']), line('KL ←', ['R'])]),
    ];
  };

  /* ---------------- dice: доля пересечения ---------------- */
  D.dice = (M) => {
    const { s, net } = M;
    const I = J(s.x.length);
    I.forEach((i) => M.leaf('x' + i, 'input', 'x', s.x[i - 1], { base: 'x', sub: i, fix: true }));
    I.forEach((i) => M.leaf('y' + i, 'input', 'y', s.y[i - 1], { base: 'y', sub: i, fix: true, side: true }));
    M.leaf('w', 'param', 'w', net.w[0], { base: 'w' });
    M.leaf('b', 'param', 'b', net.b[0], { base: 'b' });
    I.forEach((i) => M.dot('z' + i, 'score', [['w', 'x' + i]], ['b'], 'sc', { base: 'z', sub: i, delta: true, guided: true, w: (g) => [{ v: g.w * g['x' + i], why: 'noBias' }] }));
    I.forEach((i) => sigNode(M, 'p' + i, 'z' + i, 'sc', { base: 'p', sub: i }));
    const on = I.filter((i) => s.y[i - 1]);
    const p = (i) => 'p' + i;
    const Y = on.length;
    M.mid('I', 'inter', on.map((i) => M.one(p(i))), (g) => seq(on.map((i) => g[p(i)])), on.map((i) => M.N(p(i))).join(' + '), on.map((i) => M.X(p(i))).join(' + '), 'ov', { base: 'I', w: (g) => [{ v: seq(I.map((i) => g[p(i)])), why: 'lsAllP' }] });
    M.mid('S', 'sums', I.map((i) => M.one(p(i))), (g) => seq(I.map((i) => g[p(i)])) + Y, I.map((i) => M.N(p(i))).join(' + ') + ' + ' + Y, I.map((i) => M.X(p(i))).join(' + ') + ' + ' + Y, 'ov', { base: 'S', w: (g) => [{ v: g.S - Y, why: 'lsNoY' }] });
    const [iN, iT, sN, sT] = [M.N('I'), M.X('I'), M.N('S'), M.X('S')];
    const e = s.eps;
    M.mid('L', 'loss', [['I', (g) => -2 / (g.S + e), '-' + frac('2', sT + R` + \varepsilon`), '-2/(' + sN + ' + eps)'], ['S', (g) => (2 * g.I + e) / (g.S + e) ** 2, frac('2' + iT + R` + \varepsilon`, '(' + sT + R` + \varepsilon)^{2}`), '(2*' + iN + ' + eps)/(' + sN + ' + eps)^2']],
      (g) => 1 - (2 * g.I + e) / (g.S + e), '1 - (2*' + iN + ' + eps)/(' + sN + ' + eps)', '1 - ' + frac('2' + iT + R` + \varepsilon`, sT + R` + \varepsilon`), 'ls', { base: 'L', help: 'ldice', w: (g) => [{ v: (2 * g.I + e) / (g.S + e), why: 'lsNoOne' }, { v: 1 - (g.I + e) / (g.S + e), why: 'lsNoTwoI' }] });
    M.steps = [['sc', 'probs'], ['ov', 'overlap'], ['ls', 'loss']];
    const G = (id) => M.gNameLate(id);
    M.back = [
      ['bi', 'gis', [{ id: 'I', help: 'gI', w: () => [{ v: M.bar.I / 2, why: 'lsNoTwoI' }, { v: -M.bar.I, why: 'sign' }] }, { id: 'S', help: 'gS', w: () => [{ v: -M.bar.S, why: 'sign' }, { v: (2 * M.g.I + e) / (M.g.S + e), why: 'lsNoSqS' }] }]],
      ['do', 'delta', I.map((i) => { const q = s.y[i - 1]; const [pn, pt] = [M.N(p(i)), M.X(p(i))]; return { id: 'z' + i, help: 'ddice', src: () => (q ? '(' + G('I')[0] + ' + ' + G('S')[0] + ')' : G('S')[0]) + '*' + pn + '*(1 - ' + pn + ')', tex: () => (q ? R`\left(` + G('I')[1] + ' + ' + G('S')[1] + R`\right)` : G('S')[1]) + R`\,` + pt + R`\,(1 - ` + pt + ')', w: () => [{ v: q ? M.bar.I + M.bar.S : M.bar.S, why: 'lsNoSigma' }, { v: (q ? M.bar.I : M.bar.I + M.bar.S) * M.g[p(i)] * (1 - M.g[p(i)]), why: q ? 'lsForgetS' : 'lsExtraI' }] }; })],
      ['gw', 'gwb', [{ id: 'w', help: 'gwreg', w: () => [{ v: seq(I.map((i) => M.bar['z' + i])), why: 'gwNoX' }] }, { id: 'b', help: 'gbsum', w: () => [{ v: M.bar.w, why: 'lsWithX' }] }]],
    ];
    M.extraFields.gw = (K) => [sideField(M, 'w')(K)];
    M.barOf = () => 'do';
    M.upd = [['uw', 'upd', ['w', 'b']]];
    M.out = 'L';
    M.outs = I.map(p);
    M.defBot = 'w';
    M.blocks = [
      B('x', T3.data, 'x,\\,y', 'sc', null, I.map((i) => line(String(i), ['x' + i, 'y' + i], { good: !!s.y[i - 1] })), { cols: ['x', 'y'] }),
      B('w', T3.par, 'w,\\,b', 'sc', 'gw', [line('w', ['w']), line('b', ['b'])], { side: true }),
      B('p', ['Пиксели', 'Pixels', 'Piksellar'], 'z,\\,p', 'sc', 'do', I.map((i) => line(String(i), ['z' + i, 'p' + i], { good: !!s.y[i - 1] })), { cols: ['z', 'p'] }),
      B('o', ['Пересечение и сумма', 'Overlap and sum', 'Kesishma va yig‘indi'], 'I,\\,S', 'ov', 'bi', [line('I', ['I']), line('S', ['S'])]),
      B('L', T3.loss, 'L', 'ls', null, [line('L', ['L'])]),
    ];
  };

  /* ---------------- triplet: якорь, свой, чужой ---------------- */
  D.triplet = (M) => {
    const { s, net } = M;
    const I = [1, 2];
    const P = [['a', 'a'], ['p', 'p'], ['q', 'n']];
    P.forEach(([id, tx]) => I.forEach((i) => M.leaf(id + i, 'param', id === 'a' ? 'anchor' : id === 'p' ? 'posv' : 'negv', net[id][i - 1], { base: tx, sub: i })));
    [['u', 'p', 'p'], ['v', 'q', 'n']].forEach(([id, q, tx]) => I.forEach((i) => M.mid(id + i, 'diff', [M.one('a' + i), [q + i, () => -1, '-1', '-1']], (g) => g['a' + i] - g[q + i], M.N('a' + i) + ' - ' + M.N(q + i), M.X('a' + i) + ' - ' + M.X(q + i), 'ds', { base: id, sub: i, guided: true, w: (g) => [{ v: g[q + i] - g['a' + i], why: 'order' }] })));
    const sqx = (id) => (M.n ? R`\bigl(` + M.X(id) + R`\bigr)^{2}` : id[0] + '_{' + id.slice(1) + '}^{2}');
    [['Dp', 'u', 'p'], ['Dn', 'v', 'n']].forEach(([id, u, tx]) => M.mid(id, 'dist2', I.map((i) => [u + i, (g) => 2 * g[u + i], '2' + M.X(u + i), '2*' + M.N(u + i)]), (g) => seq(I.map((i) => g[u + i] ** 2)), I.map((i) => M.N(u + i) + '^2').join(' + '), I.map((i) => sqx(u + i)).join(' + '), 'ds', { base: 'D', sub: tx, pn: 'D', w: (g) => [{ v: Math.sqrt(g[id]), why: 'lsRooted' }, { v: Math.abs(g[u + '1']) + Math.abs(g[u + '2']), why: 'lsNoSquare' }] }));
    M.mid('t', 'slack', [M.one('Dp'), ['Dn', () => -1, '-1', '-1']], (g) => g.Dp - g.Dn + s.m, M.N('Dp') + ' - ' + M.N('Dn') + ' + m', M.X('Dp') + ' - ' + M.X('Dn') + ' + m', 'ls', { base: 't', w: (g) => [{ v: g.Dn - g.Dp + s.m, why: 'order' }, { v: g.Dp - g.Dn, why: 'lsNoMargin' }] });
    const d2 = (q) => I.reduce((r, i) => r + (net.a[i - 1] - net[q][i - 1]) ** 2, 0);
    const on = d2('p') - d2('q') + s.m > 0;
    M.on = on;
    M.mid('L', 'loss', [['t', () => (on ? 1 : 0), on ? '1' : '0', on ? '1' : '0']], (g) => Math.max(0, g.t), on ? M.N('t') : '0', R`\max(0,\ ` + M.X('t') + ')', 'ls', { base: 'L', help: 'ltri', w: (g) => [{ v: on ? 0 : g.t, why: 'lsMaxSide' }] });
    M.steps = [['ds', 'dist'], ['ls', 'loss']];
    const G = (id) => M.gNameLate(id);
    const two = (u, sg) => [(sg < 0 ? '-' : '') + '2*' + M.N(u), (sg < 0 ? '-' : '') + '2' + M.X(u)];
    const z = (a) => (on ? a : ['0', '0']);
    const F = {};
    I.forEach((i) => {
      const [a, b] = [two('u' + i, 1), two('v' + i, 1)];
      F['a' + i] = [G('Dp')[0] + '*' + a[0] + ' + ' + G('Dn')[0] + '*' + b[0], G('Dp')[1] + R`\cdot ` + a[1] + ' + ' + G('Dn')[1] + R`\cdot ` + b[1]];
      F['p' + i] = ['-' + G('Dp')[0] + '*' + a[0], '-' + G('Dp')[1] + R`\cdot ` + a[1]];
      F['q' + i] = ['-' + G('Dn')[0] + '*' + b[0], '-' + G('Dn')[1] + R`\cdot ` + b[1]];
    });
    M.back = [
      ['bd', 'gdist', [{ id: 'Dp', help: 'gD', src: () => z(['1', '1'])[0], tex: () => z(['1', '1'])[1], w: () => [{ v: on ? -1 : 1, why: on ? 'sign' : 'lsMaxSide' }] }, { id: 'Dn', help: 'gD', src: () => z(['-1', '-1'])[0], tex: () => z(['-1', '-1'])[1], w: () => [{ v: on ? 1 : -1, why: on ? 'sign' : 'lsMaxSide' }] }]],
      ['gv', 'gvec', P.flatMap(([id]) => I.map((i) => ({ id: id + i, help: id === 'a' ? 'ganc' : 'gvec', src: () => F[id + i][0], tex: () => F[id + i][1], w: () => [{ v: -M.bar[id + i], why: 'sign' }, { v: M.bar[id + i] / 2, why: 'lsNoTwo' }] })))],
    ];
    M.barOf = (x) => (x.id === 't' ? 'bd' : 'gv');
    M.upd = [['uw', 'upd', P.flatMap(([id]) => I.map((i) => id + i))]];
    M.out = 'L';
    M.outs = ['Dp', 'Dn'];
    M.defBot = 'a1';
    const L = s.labels || ['a', 'p', 'n'];
    M.blocks = [
      B('v', ['Векторы', 'Vectors', 'Vektorlar'], 'a,\\,p,\\,n', 'ds', 'gv', P.map(([id], j) => line(L[j], I.map((i) => id + i), { good: j === 1 })), { side: true }),
      B('u', ['Разности', 'Differences', 'Ayirmalar'], 'u,\\,v', 'ds', 'gv', [line('a − p', ['u1', 'u2']), line('a − n', ['v1', 'v2'])]),
      B('D', ['Квадраты расстояний', 'Squared distances', 'Masofalar kvadratlari'], 'D', 'ds', 'bd', [line('Dₚ', ['Dp']), line('Dₙ', ['Dn'])]),
      B('L', T3.loss, 'L', 'ls', null, [line('t', ['t']), line('L', ['L'])]),
    ];
  };

  /* =================================================================================
   * Параметры, итерации
   * ================================================================================= */
  const NET = {
    versus: () => ({}), dist: () => ({}), grow: (s) => ({ w: s.w.slice() }), reg: (s) => ({ w: [s.w], b: [s.b] }), dice: (s) => ({ w: [s.w], b: [s.b] }),
    bin: (s) => ({ w: s.w.slice(), b: [s.b] }), multi: (s) => ({ W: clone(s.W), b: s.b.slice() }), triplet: (s) => ({ a: s.a.slice(), p: s.p.slice(), q: s.n.slice() }),
  };
  /** Куда в net записан параметр id. */
  function slot(kind, net, id) {
    const m = /^([A-Za-z]+)(\d+)?(?:_(\d+))?$/.exec(id);
    const [i, j] = [m[2] ? +m[2] - 1 : 0, m[3] ? +m[3] - 1 : null];
    const A = j === null ? net[m[1]] : net[m[1].toUpperCase()][i];
    const q = j === null ? i : j;
    return { get: () => A[q], set: (v) => { A[q] = v; } };
  }
  function graph(p, net, n, first, prev) {
    const M = Graph(p, net, n);
    M.first = first || M;
    M.prev = prev || null;
    // имя градиента промежуточной величины до обратного прохода: нужно формулам ошибок
    M.gNameLate = (id) => {
      const x = M.BY[id];
      if (!x) return ['', ''];
      const T = x.fix || !n ? x.tex : x.tex.replace('^{(' + n + ')}', '');
      return ['g' + id + sx(n), R`\frac{\partial ` + (M.BY.L ? M.BY.L.tex : 'L') + R`}{\partial ` + T + '}'];
    };
    D[p.kind](M);
    return finish(M);
  }
  const RUN = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** Итерации 0…U: граф каждой (в последней — только прямой проход имеет смысл). */
  function runOf(p, U) {
    const c = (RUN && RUN.get(p)) || [];
    if (!c.length || c.s !== p[p.kind]) { c.length = 0; c.s = p[p.kind]; c.push(graph(p, NET[p.kind](p[p.kind]), 0)); }
    while (c.length <= U) {
      const M = c[c.length - 1];
      const net = clone(M.net);
      M.nodes.forEach((x) => { if (x.kind === 'param') { const q = slot(p.kind, net, x.id); q.set(q.get() - p[p.kind].eta * M.bar[x.id]); } });
      c.push(graph(p, net, c.length, c[0], M));
    }
    if (RUN) RUN.set(p, c);
    return c;
  }
  const modelOf = (p, n = 0) => runOf(p, n)[n];

  /* =================================================================================
   * Обратный проход словами: вклады стрелок
   * ================================================================================= */
  const isSum = (t) => { let q = 0; for (let i = 0; i < t.length; i++) { if ('({['.includes(t[i])) q++; else if (')}]'.includes(t[i])) q--; else if ((t[i] === '+' || t[i] === '-') && !q && i) return true; } return false; };
  function gradTerms(M, id) {
    return M.uses[id].filter((c) => M.bar[c] != null && live(M).has(c)).map((c) => {
      const C = M.BY[c];
      const [gE, gT] = c === 'L' ? ['1', '1'] : M.gName(c);
      const ds = C.dsrc[id];
      const dt = C.dtex[id];
      const v = M.bar[c] * C.d[id](M.g);
      if (ds === '0') return { c, src: null, tex: null, v };
      if (c === 'L') return { c, src: ds, tex: dt, v };
      if (ds === '1') return { c, src: gE, tex: gT, v };
      return { c, src: gE + '*(' + ds + ')', tex: gT + (dt[0] === '-' || isSum(dt) ? R`\,\bigl(` + dt + R`\bigr)` : R`\,` + dt), v };
    });
  }
  /** Запись «Кратко»: вместо промежуточных имён — их формулы. */
  function expand(src, map) {
    let e = src;
    for (let k = 0; k < 6; k++) {
      const q = e.replace(/[A-Za-z][A-Za-z0-9_]*/g, (w) => (map[w] ? '(' + map[w] + ')' : w));
      if (q === e) break;
      e = q;
    }
    return e;
  }
  /** Запись градиента величины id: {src, tex}. */
  function gradForm(M, id) {
    const x = M.BY[id];
    const q = x.gf || {};
    if (q.src) return { src: q.src(), tex: q.tex() };
    if (x.delta && M.y && M.y[id] != null) {
      const p = M.uses[id].find((c) => M.BY[c].k == null || M.BY[c].ss[M.BY[c].k] === id);
      return { src: M.N(p) + ' - ' + M.y[id], tex: M.X(p) + ' - ' + M.y[id], p };
    }
    const tm = gradTerms(M, id).filter((z) => z.src);
    return { src: tm.map((z) => z.src).join(' + '), tex: tm.map((z) => z.tex).join(' + ') };
  }

  /* =================================================================================
   * Лента: шаги и поля
   * ================================================================================= */
  const same = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(b));
  const keep = (K, list, v) => { const seen = []; return (list || []).filter((q) => (typeof q.v === 'string' ? true : K.finite(q.v) && !same(q.v, v) && !seen.some((z) => same(z, q.v)) && seen.push(q.v))); };
  function consts(p) {
    const s = p[p.kind];
    const o = [];
    const put = (...q) => o.push(q);
    if (s.eta) put('eta', R`\eta`, s.eta);
    if (p.kind === 'grow') {
      const two = s.f === 'quad2';
      s.a.forEach((v, j) => { if (v !== 1) put('a' + (two ? j + 1 : ''), two ? 'a_{' + (j + 1) + '}' : 'a', v); });
      s.c.forEach((v, j) => { if (v || s.f === 'well') put('c' + (two ? j + 1 : ''), two ? 'c_{' + (j + 1) + '}' : 'c', v); });
      if (s.d) put('d', 'd', s.d);
      if (!two) put('h', 'h', s.h);
    }
    if (s.kappa) put('kap', R`\kappa`, s.kappa);
    if (s.tau) put('tau', R`\tau`, s.tau);
    if (p.kind === 'bin' && s.omega) put('om', R`\omega`, s.omega);
    if (p.kind === 'multi' && s.omega) s.omega.forEach((v, j) => put('om' + (j + 1), R`\omega_{` + (j + 1) + '}', v));
    if (s.alpha) put('al', R`\alpha`, s.alpha);
    if (s.gamma != null) put('gam', R`\gamma`, s.gamma);
    if (s.eps != null) put('eps', R`\varepsilon`, s.eps);
    if (s.m) put('m', 'm', s.m);
    return o;
  }
  function build(p, DD, U, K) {
    const s = p[p.kind];
    const it = runOf(p, U);
    DD.it = it;
    it[0].nodes.forEach((x) => !x.in && DD.given.push(K.giv(x.name, x.tex, x.v)));
    consts(p).forEach(([a, b, c]) => DD.given.push(K.giv(a, b, c)));
    const S0 = trainable(p.kind) ? s.steps : 0;
    for (let n = 0; n <= U; n++) {
      const M = it[n];
      const map = {};
      M.nodes.concat(it[0].nodes).forEach((x) => { if (x.in && x.guided) map[x.name] = x.src; });
      const free = (e) => (e ? expand(e, map) : e);
      const step = (key, type, fields, ph) => { if (fields.length) DD.steps.push({ key: key + '_' + n, base: key, type: 'ls.' + type, t: n, ph, title: (L) => L.ls.t(type, n, trainable(p.kind)), fields, extra: ph === 'fw' ? n > S0 : ph === 'bw' ? n >= S0 && !(S0 === 0 && n === 0) : n >= S0 }); };
      M.steps.forEach(([key, type]) => {
        const xs = M.nodes.filter((x) => x.in && x.fw === key + '_' + n);
        const fs = xs.map((x) => K.Q(x.name, x.tex, x.v, { role: x.role, help: x.help, src: x.src, srcFree: free(x.src), tex: x.ftex, texFree: x.ftex, guided: x.guided || undefined, node: x.id, wrongs: keep(K, x.w && x.w(M.g), x.v) }));
        if (M.extraFields[key]) fs.push(...M.extraFields[key](K));
        step(key, type, fs, 'fw');
      });
      if (!trainable(p.kind) || (n === U && !(S0 === 0 && n === 0))) break;
      const gf = (q) => {
        const x = M.BY[q.id];
        const [a, b] = M.gName(q.id);
        const F = gradForm(M, q.id);
        if (q.guided) map[a] = F.src;
        return K.Q(a, b, M.bar[q.id], { role: x.kind === 'param' ? 'gw' : x.delta ? 'delta' : 'back', help: q.help || 'delta', guided: q.guided, src: F.src, srcFree: free(F.src), tex: F.tex, texFree: F.tex, node: q.id, grad: true, wrongs: keep(K, (q.w ? q.w() : []).concat(x.delta && !q.src ? [{ v: -M.bar[q.id], why: 'order' }, { v: F.p && M.y[q.id] ? M.g[F.p] : NaN, why: 'pMinus' }] : []), M.bar[q.id]) });
      };
      M.back.forEach(([key, type, list]) => step(key, type, list.map(gf).concat(M.extraFields[key] ? M.extraFields[key](K) : []), 'bw'));
      if (n === U) break;
      const nx = it[n + 1].BY;
      M.upd.forEach(([key, type, ids]) => step(key, type, (M.extraFields[key] ? M.extraFields[key](K) : []).concat(ids.map((id) => {
        const x = M.BY[id];
        const [a, b] = M.gName(id);
        const y = nx[id];
        return K.Q(y.name, y.tex, y.v, { role: 'new', help: 'newAll', src: x.name + ' + (-eta*' + a + ')', tex: x.tex + R` + \bigl(-\eta\,` + b + R`\bigr)`, node: id, upd: true, wrongs: keep(K, [{ v: x.v + s.eta * M.bar[id], why: 'upHill' }, { v: x.v - M.bar[id], why: 'noEta' }, { v: -s.eta * M.bar[id], why: 'shiftOnly' }], y.v) });
      })), 'up'));
    }
  }
  /** Шаг, где впервые появляется новое значение параметра: 'uu_0'. Обновлённые параметры итерации n открывает шаг n−1. */
  function updStep(M, id) {
    const q = (M.first.upd || []).find(([, , ids]) => ids.includes(id));
    return M.n && q ? q[0] + '_' + (M.n - 1) : null;
  }


  /* =================================================================================
   * Проверка условия
   * ================================================================================= */
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= LIM.num;
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(isNum);
  const within = (v, [a, b]) => v >= a && v <= b;
  const txt = (x) => String(x == null ? '' : x).replace(/[\\$]/g, '').replace(/\s+/g, ' ').trim().replace(/^(.{17}).{2,}$/u, '$1…');
  const wordsOf = (a, n) => (Array.isArray(a) && a.length === n && a.every((x) => txt(x)) ? a.map(txt) : null);
  const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const hyper = (q) => (Number(q.eta) > 0 && Number(q.eta) <= 10 && isInt(Number(q.steps), 0, 2) ? { eta: Number(q.eta), steps: Number(q.steps) } : null);
  const inner = (v, a, b) => isNum(v) && v > a && v < b;
  const READ = {
    grow(q) {
      const n = q.f === 'quad2' ? 2 : 1;
      const h = hyper(q);
      const arr = (v) => (Array.isArray(v) ? v : [v]);
      const [a, c, w] = [arr(q.a), arr(q.c), arr(q.w)];
      if (!FORMS.includes(q.f) || !nums(a, n) || a.some((v) => !(v > 0)) || !nums(c, n) || !nums(w, n) || !isNum(q.d) || !h) return null;
      if (q.f === 'well' && !(c[0] > 0)) return null;
      const o = { f: q.f, a: a.slice(), c: c.slice(), d: q.d, w: w.slice() };
      if (n === 1) { if (!isNum(q.h) || !(Math.abs(q.h) >= 0.0001 && Math.abs(q.h) <= 1)) return null; o.h = q.h; }
      return Object.assign(o, h);
    },
    reg(q) {
      const n = Array.isArray(q.x) ? q.x.length : 0;
      const h = hyper(q);
      if (!REG.includes(q.loss) || !within(n, LIM.pts) || !nums(q.x, n) || !nums(q.y, n) || !isNum(q.w) || !isNum(q.b) || !h) return null;
      const o = Object.assign({ loss: q.loss, x: q.x.slice(), y: q.y.slice(), w: q.w, b: q.b }, h);
      if (q.loss === 'huber') { if (!inner(q.kappa, 0, 20)) return null; o.kappa = q.kappa; }
      if (q.loss === 'quantile') { if (!inner(q.tau, 0, 1)) return null; o.tau = q.tau; }
      return o;
    },
    bin(q) {
      const n = Array.isArray(q.x) ? q.x.length : 0;
      const h = hyper(q);
      if (!BIN.includes(q.loss) || !within(n, [1, LIM.feat]) || !nums(q.x, n) || !nums(q.w, n) || !isNum(q.b) || !isInt(q.y, 0, 1) || !h) return null;
      const o = Object.assign({ loss: q.loss, x: q.x.slice(), w: q.w.slice(), b: q.b, y: q.y }, h);
      if (q.loss === 'wbce') { if (!inner(q.omega, 0, 101)) return null; o.omega = q.omega; }
      if (q.loss === 'focal') { if (!inner(q.alpha, 0, 10) || !(isNum(q.gamma) && q.gamma >= 1 && q.gamma <= 5)) return null; o.alpha = q.alpha; o.gamma = q.gamma; }
      if (q.loss === 'smooth') { if (!inner(q.eps, 0, 0.5)) return null; o.eps = q.eps; }
      return o;
    },
    versus(q) {
      return isNum(q.z) && Math.abs(q.z) <= 8 && isInt(q.y, 0, 1) && Number(q.eta) > 0 && Number(q.eta) <= 10 ? { z: q.z, y: q.y, eta: Number(q.eta) } : null;
    },
    multi(q) {
      const n = Array.isArray(q.x) ? q.x.length : 0;
      const C = Array.isArray(q.b) ? q.b.length : 0;
      const h = hyper(q);
      if (!within(n, [1, LIM.feat]) || !nums(q.x, n) || !within(C, LIM.C) || !nums(q.b, C) || !Array.isArray(q.W) || q.W.length !== n || !q.W.every((r) => nums(r, C)) || !isInt(q.y, 1, C) || !h) return null;
      const o = Object.assign({ x: q.x.slice(), W: clone(q.W), b: q.b.slice(), y: q.y }, h);
      const om = Array.isArray(q.omega) && q.omega.length ? q.omega : null;
      if (q.eps) { if (!inner(q.eps, 0, 0.5) || om) return null; o.eps = q.eps; }
      if (om) { if (!nums(om, C) || om.some((v) => !(v > 0))) return null; o.omega = om.slice(); }
      const c = wordsOf(q.classes, C);
      return c ? Object.assign(o, { classes: c }) : o;
    },
    dist(q) {
      const n = Array.isArray(q.p) ? q.p.length : 0;
      const ok = (v) => nums(v, n) && v.every((x) => x > 0 && x < 1) && Math.abs(seq(v) - 1) < 1e-9;
      if (!within(n, LIM.dist) || !ok(q.p) || !ok(q.q)) return null;
      const o = { p: q.p.slice(), q: q.q.slice() };
      const w = wordsOf(q.labels, n);
      return w ? Object.assign(o, { labels: w }) : o;
    },
    dice(q) {
      const n = Array.isArray(q.x) ? q.x.length : 0;
      const h = hyper(q);
      if (!within(n, LIM.px) || !nums(q.x, n) || !Array.isArray(q.y) || q.y.length !== n || !q.y.every((v) => isInt(v, 0, 1)) || !q.y.includes(1) || !isNum(q.w) || !isNum(q.b) || !(isNum(q.eps) && q.eps > 0 && q.eps <= 2) || !h) return null;
      return Object.assign({ x: q.x.slice(), y: q.y.slice(), w: q.w, b: q.b, eps: q.eps }, h);
    },
    triplet(q) {
      const h = hyper(q);
      if (![q.a, q.p, q.n].every((v) => nums(v, 2)) || !inner(q.m, 0, 20) || !h) return null;
      const o = Object.assign({ a: q.a.slice(), p: q.p.slice(), n: q.n.slice(), m: q.m }, h);
      const w = wordsOf(q.labels, 3);
      return w ? Object.assign(o, { labels: w }) : o;
    },
  };
  /** Численно непригодные данные: [код V, ...]. */
  function numErrors(p, U) {
    const s = p[p.kind];
    let it;
    try { it = runOf(p, U); } catch (e) { return ['blow']; }
    const bad = new Set();
    it.slice(0, U + 1).forEach((M) => {
      const g = M.g;
      M.nodes.forEach((x) => {
        if (!Number.isFinite(x.v) || Math.abs(x.v) > BIG) bad.add('blow');
        if (M.bar && !(Math.abs(M.bar[x.id]) < BIG * 100)) bad.add('blow');
        if (['sig', 'soft'].includes(x.role) && (x.v < 1e-4 || x.v > 1 - 1e-4)) bad.add('sat');
        if (x.role === 'err' && ((['mae', 'quantile'].includes(s.loss) && Math.abs(x.v) < 1e-6) || (s.loss === 'huber' && Math.abs(Math.abs(x.v) - s.kappa) < 1e-6))) bad.add('kink');
      });
      if (g.mg != null && Math.abs(g.mg) < 1e-6) bad.add('kink');
      if (p.kind === 'triplet' && Math.abs(g.t) < 1e-6) bad.add('kink');
    });
    return [...bad];
  }
  /** Плоское поле loss ответа ИИ → данные формата: одинаковые буквы разных форматов там разведены по именам. */
  function fromAI(k, z) {
    if (!z || typeof z !== 'object') return null;
    const o = Object.assign({}, z);
    const first = (v) => (Array.isArray(v) ? v[0] : v);
    if (k === 'grow') Object.assign(o, { a: z.scale, c: z.center, d: z.shift, w: z.w });
    if (k === 'reg') Object.assign(o, { y: z.ys, w: first(z.w), b: first(z.bias) });
    if (k === 'dice') Object.assign(o, { y: z.ys, w: first(z.w), b: first(z.bias) });
    if (k === 'bin') Object.assign(o, { b: first(z.bias), omega: first(z.omega) });
    if (k === 'multi') o.b = z.bias;
    if (k === 'triplet') Object.assign(o, { a: z.anchor, p: z.positive, n: z.negative, m: z.margin });
    return o;
  }
  function validate(r, p, errors, lang) {
    const k = p.kind;
    const V = MC.lossTexts.V[lang] || MC.lossTexts.V.ru;
    let q = r[k] || fromAI(k, r.spec) || {};
    if (q && !Array.isArray(q) && (q.ru || q.en || q.uz)) q = q[lang] || q.ru; // данные набора — на языке страницы
    const s = READ[k](q);
    if (!s) return void errors.push(V[k](LIM));
    p[k] = s;
    const U = trainable(k) ? s.steps : 0;
    numErrors(p, U).forEach((e) => errors.push(V[e]));
    if (errors.length) delete p[k];
  }
  /** Числа для сверки с ответами ИИ. */
  function answers(DD) {
    const M = DD.it[0];
    const g = M.g;
    if (M.kind === 'versus') return [['out', g.r], ['grad', [g.gzm, g.gzb]]];
    if (M.kind === 'dist') return [['out', g.K], ['grad', [g.H, g.C]]];
    return [['out', g.L], ['grad', M.nodes.filter((x) => x.kind === 'param').map((x) => M.bar[x.id])]];
  }
  const more = {
    max: () => LIM.more, steps: (p) => p[p.kind].steps,
    can: (p, U) => { try { return !numErrors(p, U).length; } catch (e) { return false; } },
  };
  const LNAME = { mse: 'MSE', mae: 'MAE', huber: 'Huber', logcosh: 'log-cosh', quantile: 'quantile', bce: 'BCE', wbce: 'BCE · ω', focal: 'focal', smooth: 'BCE · ε', hinge: 'hinge' };
  /** Короткая запись устройства. */
  function archShort(p) {
    const s = p[p.kind];
    return {
      grow: () => ({ quad: 'L = a(w − c)² + d', well: 'L = a(w² − c)² + d', quad2: 'L(w₁, w₂)' }[s.f]), reg: () => LNAME[s.loss] + ' · m = ' + s.x.length, bin: () => LNAME[s.loss] + ' · y = ' + s.y, versus: () => 'MSE ↔ BCE · y = ' + s.y,
      multi: () => 'softmax · C = ' + s.b.length + (s.eps ? ' · ε' : '') + (s.omega ? ' · ω' : ''), dist: () => 'H · CE · KL · n = ' + s.p.length, dice: () => 'Dice · n = ' + s.x.length, triplet: () => 'triplet · m',
    }[p.kind]();
  }

  const X = () => MC.lossTexts;
  MC.nnArch = MC.nnArch || {};
  KINDS.forEach((k) => {
    MC.nnArch[k] = Object.assign({
      kind: k, single: !trainable(k), build, validate, answers, runOf, archShort,
      statement: (p, lang, K) => X().statement(p, lang, K), explain: (p, s, lang, K) => X().explain(p, s, lang, K), howto: (p, lang) => X().howto(p, lang),
      summary: (p, lang, K) => X().summary(p, lang, K), sheet: (p, lang, t) => MC.lossSheet.sheet(p, lang, t),
    }, trainable(k) ? { more, moreNote: (p, lang) => X().moreNote(p, lang) } : {});
  });
  /** «в 75 раз», «в 2 раза», «в 74,8 раза»: слово при записанном числе (r — запись, можно с $ и {,}). */
  function raz(r) {
    const s = String(r).replace(/[$\\s]/g, '').replace('{,}', '.').replace(',', '.');
    if (!/^\d+$/.test(s)) return 'раза';
    const n = Number(s);
    return n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'раза' : 'раз';
  }

  MC.loss = { raz, KINDS, TRAIN, FORMS, REG, BIN, LIM, LF, CF, LNAME, SIDES, sideOf, trainable, tt, sx, sbn, seq, J, sig, clone, graph, runOf, modelOf, NET, slot, gradTerms, gradForm, expand, updStep, live, stages, consts, numErrors, READ, archShort, dataOf: (p) => MC.lossTrainer._pure.data(p) };
})(typeof window !== 'undefined' ? window : globalThis);
