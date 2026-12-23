/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: ячейки с вентилями — LSTM и GRU. Чистая логика без DOM: MC.nnArch.lstm, MC.nnArch.gru.
 *
 * Плагины ядра тренажёров (MC.bpTrainer.make, trainers/backprop/bp.js) — рядом с простой ячейкой (rnn.js). Обе ячейки строит
 * один код: устройство описано в CELL, источник истины — граф величин graph(p, net, n), как у трансформера (tf.js). У каждой
 * величины — имя для выражений, TeX, формула, входы, локальные производные и шаг ленты, который её открывает; из графа
 * получаются шаги решения (build), обратный проход, карточки, «Что по чему», рисунок и 3D-модель.
 *
 * LSTM (с вентилем забывания, без «глазков»):
 *   f_t = σ(U^f x_t + W^f h_{t−1} + b^f),  i_t = σ(U^i x_t + W^i h_{t−1} + b^i),  o_t = σ(U^o x_t + W^o h_{t−1} + b^o),
 *   c̃_t = tanh(U^c x_t + W^c h_{t−1} + b^c),  c_t = f_t ⊙ c_{t−1} + i_t ⊙ c̃_t,  h_t = o_t ⊙ tanh(c_t);
 * GRU (запись Chung и др., 2014, с z — долей нового, как у движка лаборатории cells.js; в PyTorch z и 1 − z поменяны местами):
 *   z_t = σ(U^z x_t + W^z h_{t−1} + b^z),  r_t = σ(U^r x_t + W^r h_{t−1} + b^r),  m_t = r_t ⊙ h_{t−1},
 *   h̃_t = tanh(U^h x_t + W^h m_t + b^h),  h_t = (1 − z_t) ⊙ h_{t−1} + z_t ⊙ h̃_t;
 * выход  s_t = V h_t + b^y,  ŷ_t = выход(s_t). Суммы вентилей — a^f_t …, их градиенты — δ^f_t = ∂L/∂a^f_t; ошибка выхода — δ^y_t.
 * Потери подобраны к выходу, поэтому δ^y = ŷ − y. Градиент общей матрицы — сумма по времени (BPTT). Обрезка — κ = min(1, τ/‖∇L‖).
 *
 * Условие: {x: T × nI, h0, c0 (LSTM), gates: {f: {U, W, b}, …}, V, by, y, out, loss, mode: last | all, clip, eta, steps, labels}.
 * Проверка — tests/js/gatedtrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;
  const OUTS = ['id', 'sig', 'softmax'];
  const PAIR = { id: 'mse', sig: 'bce', softmax: 'ce' };
  const YMODES = ['last', 'all'];
  /** Пределы: шаги времени, входы, нейроны, выходы, параметры. */
  const LIM = { T: [2, 4], nI: 3, nH: 2, nO: 3, par: 60 };
  const BIG = 1e6;
  /**
   * Устройство ячейки: gates — порядок сумм (вентили и кандидат), cand — буква кандидата, sig — буквы вентилей,
   * mem — есть ли отдельная память c, fw — ключ шага ленты для сумм каждой буквы.
   */
  const CELL = {
    lstm: { gates: ['f', 'i', 'o', 'c'], sig: ['f', 'i', 'o'], cand: 'c', mem: true, fw: { f: 'g', i: 'g', o: 'g', c: 'g' } },
    gru: { gates: ['z', 'r', 'h'], sig: ['z', 'r'], cand: 'h', mem: false, fw: { z: 'g', r: 'g', h: 'k' } },
  };
  const KINDS = Object.keys(CELL);

  const seq = (a) => a.reduce((s, v) => s + v, 0);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const sigm = (u) => 1 / (1 + Math.exp(-u));
  const joinT = (a) => a.join(' + ');

  /* =================================================================================
   * Размеры, параметры, обозначения
   * ================================================================================= */
  function dims(s) {
    const gs = Object.keys(s.gates);
    const o = { T: s.x.length, nI: s.x[0].length, nH: s.h0.length, nO: s.by.length, all: s.mode === 'all', nG: gs.length };
    o.outs = o.all ? J(o.T) : [o.T];
    o.nCell = o.nG * o.nH * (o.nI + o.nH + 1);
    o.nPar = o.nCell + o.nO * (o.nH + 1);
    return o;
  }
  const yOf = (s, t) => (s.mode === 'all' ? s.y[t - 1] : s.y[0]);
  /** Параметры сети: ключ → матрица или вектор: Uf, Wf, bf, …, V, by. */
  function netOf(s) {
    const net = {};
    Object.entries(s.gates).forEach(([g, q]) => {
      net['U' + g] = clone(q.U);
      net['W' + g] = clone(q.W);
      net['b' + g] = q.b.slice();
    });
    net.V = clone(s.V);
    net.by = s.by.slice();
    return net;
  }
  function lossOf(loss, yh, y) {
    if (loss === 'bce') return -seq(yh.map((a, i) => (y[i] ? y[i] * Math.log(a) : 0) + (1 - y[i] ? (1 - y[i]) * Math.log(1 - a) : 0)));
    if (loss === 'ce') return -seq(yh.map((p, i) => (y[i] ? y[i] * Math.log(p) : 0)));
    return 0.5 * seq(yh.map((a, i) => (a - y[i]) ** 2));
  }

  /** Обозначения: буква вентиля — верхний индекс, шаг обучения — ^{(n)}, момент времени — первый нижний индекс, нейрон — второй. */
  function names(s) {
    const d = dims(s);
    const lstm = !!s.gates.f;
    const cand = lstm ? 'c' : 'h';
    const sx = (n) => (n ? '_' + n : '');
    const sup = (a, n) => (a || n ? '^{' + (a || '') + (a && n ? '\\,' : '') + (n ? '(' + n + ')' : '') + '}' : '');
    const sub = (...p) => {
      const q = p.filter((x) => x !== '' && x != null);
      return q.length ? '_{' + q.join(',') + '}' : '';
    };
    const ix = (len, i) => (len > 1 ? String(i) : '');
    const nx = (len, i) => (len > 1 ? '_' + i : '');
    const ot = (t) => (d.all ? String(t) : '');
    const st = (nm, tex, len) => (t, i, n) => [nm + t + nx(len, i) + sx(n), tex + sup('', n) + sub(t, ix(len, i))];
    const out = (nm, tex) => (t, i, n) => [nm + ot(t) + nx(d.nO, i) + sx(n), tex + sup('', n) + sub(ot(t), ix(d.nO, i))];
    const mat = (nm, tex, a, r, c) => (i, j, n) => [nm + (r * c > 1 ? '_' + i + j : '') + sx(n), tex + sup(a, n) + (r * c > 1 ? '_{' + i + j + '}' : '')];
    const vec = (nm, tex, a, len) => (i, n) => [nm + nx(len, i) + sx(n), tex + sup(a, n) + sub(ix(len, i))];
    const bf = (tex, len) => (len > 1 ? '\\mathbf ' + tex : tex);
    const o = {
      dm: d, lstm, cand, sup, sub, ix, sx,
      x: st('x', 'x', d.nI),
      h: (t, i, n) => st('h', 'h', d.nH)(t, i, t ? n : 0),
      c: (t, i, n) => st('c', 'c', d.nH)(t, i, t ? n : 0),
      m: st('m', 'm', d.nH), k: st(cand + 't', '\\tilde ' + cand, d.nH),
      a: (g) => (t, i, n) => ['a' + g + t + nx(d.nH, i) + sx(n), 'a' + sup(g, n) + sub(t, ix(d.nH, i))],
      g: (g) => st(g, g, d.nH),
      d: (g) => (t, i, n) => ['d' + g + t + nx(d.nH, i) + sx(n), '\\delta' + sup(g, n) + sub(t, ix(d.nH, i))],
      u: (g) => mat('u' + g, 'u', g, d.nH, d.nI), w: (g) => mat('w' + g, 'w', g, d.nH, d.nH), b: (g) => vec('b' + g, 'b', g, d.nH),
      v: mat('v', 'v', '', d.nO, d.nH), by: vec('by', 'b', 'y', d.nO),
      yh: out('yh', '\\hat y'), dy: (t, i, n) => ['dy' + ot(t) + nx(d.nO, i) + sx(n), '\\delta' + sup('y', n) + sub(ot(t), ix(d.nO, i))],
      y: (t, i) => ['y' + ot(t) + nx(d.nO, i), 'y' + sub(ot(t), ix(d.nO, i))],
      lt: (t, n) => ['L' + t + sx(n), 'L' + sup('', n) + sub(t)], L: (n) => ['L' + sx(n), 'L' + sup('', n)],
      gn: (n) => ['gn' + sx(n), '\\|\\nabla L' + sup('', n) + '\\|'], kc: (n) => ['kc' + sx(n), '\\kappa' + sup('', n)],
      dL: (tex, n) => '\\frac{\\partial ' + o.L(n)[1] + '}{\\partial ' + tex + '}',
    };
    o.s = s.out === 'id' ? o.yh : out('s', 's');
    // векторы и матрицы целиком; при размере 1 — та же буква, что у числа
    const big = (r) => ({ x: ['x', d.nI], h: ['h', d.nH], c: ['c', d.nH], m: ['m', d.nH], k: ['\\tilde{' + (d.nH > 1 ? '\\mathbf ' : '') + cand + '}', d.nH], s: ['s', d.nO], y: ['y', d.nO], yh: ['\\hat{' + (d.nO > 1 ? '\\mathbf ' : '') + 'y}', d.nO] }[r]);
    /** Вектор роли r в момент t: a и d (δ) — с буквой вентиля: 'a.f', 'd.f', 'g.f'. */
    o.vec = (r, t, n = 0) => {
      const [p, g] = r.split('.');
      if (r === 's' && s.out === 'id') return o.vec('yh', t, n);
      const T0 = ['s', 'yh', 'y', 'dy'].includes(p) ? ot(t) : t;
      const it = p === 'x' || p === 'y' || ((p === 'h' || p === 'c') && !t) ? 0 : n;
      if (p === 'a') return bf('a', d.nH) + sup(g, it) + sub(T0);
      if (p === 'g') return bf(g, d.nH) + sup('', it) + sub(T0);
      if (p === 'd') return (d.nH > 1 ? '\\boldsymbol\\delta' : '\\delta') + sup(g, it) + sub(T0);
      if (p === 'dy') return (d.nO > 1 ? '\\boldsymbol\\delta' : '\\delta') + sup('y', it) + sub(T0);
      const [tex, len] = big(p);
      return (/^\\/.test(tex) ? (len > 1 ? tex : tex.replace(/\{(.)\}/, ' $1')) : bf(tex, len)) + sup('', it) + sub(T0);
    };
    o.M = (key, n = 0) => {
      if (key === 'V') return (d.nO * d.nH > 1 ? 'V' : 'v') + sup('', n);
      if (key === 'by') return bf('b', d.nO) + sup('y', n);
      const g = key[1];
      if (key[0] === 'b') return bf('b', d.nH) + sup(g, n);
      return (d.nH * (key[0] === 'U' ? d.nI : d.nH) > 1 ? key[0] : key[0].toLowerCase()) + sup(g, n);
    };
    return o;
  }

  /* =================================================================================
   * Граф величин одного шага обучения
   * ================================================================================= */
  function graph(p, net, n) {
    const kind = p.kind;
    const s = p[kind];
    const C = CELL[kind];
    const N = names(s);
    const d = N.dm;
    const nodes = [];
    const BY = {};
    const pv = n ? n - 1 : null;
    const add = (o) => {
      nodes.push(o);
      BY[o.id] = o;
      return o.id;
    };
    const leaf = (id, kd, role, nt, v, o) => add(Object.assign({ id, kind: kd, role, name: nt[0], tex: nt[1], v, fw: null, bar: null }, o));
    /** Вычисляемая: ins — [[id, d(g), dtex, dsrc]]. */
    const mid = (id, role, nt, ins, f, src, tex, fw, o) => {
      const q = { id, kind: 'mid', role, name: nt[0], tex: nt[1], in: ins.map((x) => x[0]), d: {}, dtex: {}, dsrc: {}, f, src, ftex: tex, fw };
      ins.forEach(([k, dv, dt, ds]) => {
        q.d[k] = dv;
        q.dtex[k] = dt;
        q.dsrc[k] = ds;
      });
      return add(Object.assign(q, o));
    };
    const X = (id) => BY[id].tex;
    const E = (id) => BY[id].name;
    const one = (id) => [id, () => 1, '1', '1'];
    /** Σ w·a + сдвиг. */
    const linear = (id, role, nt, pairs, bias, fw, o) => mid(id, role, nt,
      [].concat(...pairs.map(([w, a]) => [[w, (g) => g[a], X(a), E(a)], [a, (g) => g[w], X(w), E(w)]]), [one(bias)]),
      (g) => pairs.reduce((q, [w, a]) => q + g[w] * g[a], 0) + g[bias],
      joinT(pairs.map(([w, a]) => E(w) + '*' + E(a)).concat(E(bias))), joinT(pairs.map(([w, a]) => X(w) + R`\,` + X(a)).concat(X(bias))), fw,
      Object.assign({ pairs, bias }, o));
    /** Сумма произведений двух величин: prs — [[a, b, метка a, знак]]: a·b или (1 − a)·b. */
    const mix = (id, role, nt, prs, fw, o) => mid(id, role, nt,
      (() => {
        const acc = {};
        prs.forEach(([a, b, inv]) => {
          (acc[a] = acc[a] || []).push([(g) => (inv ? -g[b] : g[b]), (inv ? '-' : '') + X(b), (inv ? '-' : '') + E(b)]);
          (acc[b] = acc[b] || []).push([(g) => (inv ? 1 - g[a] : g[a]), inv ? '1 - ' + X(a) : X(a), inv ? '1 - ' + E(a) : E(a)]);
        });
        return Object.entries(acc).map(([k, l]) => {
          const q = l.slice().sort((u, v) => (u[1][0] === '-') - (v[1][0] === '-'));
          const glue = (z, c) => q.map((r, i) => (i && r[c][0] !== '-' ? ' + ' : i ? ' - ' : '') + (i && r[c][0] === '-' ? r[c].slice(1) : r[c])).join('');
          return [k, (g) => q.reduce((a, r) => a + r[0](g), 0), glue(k, 1), glue(k, 2)];
        });
      })(),
      (g) => prs.reduce((q, [a, b, inv]) => q + (inv ? 1 - g[a] : g[a]) * g[b], 0),
      joinT(prs.map(([a, b, inv]) => (inv ? '(1 - ' + E(a) + ')' : E(a)) + '*' + E(b))), joinT(prs.map(([a, b, inv]) => (inv ? '(1 - ' + X(a) + ')' : X(a)) + R`\,` + X(b))), fw, Object.assign({ prs }, o));

    // ----- параметры
    const pmat = (key, role, nt, g, fw) => net[key].forEach((row, i) => row.forEach((v, j) => leaf(key + '.' + (i + 1) + '.' + (j + 1), 'param', role, nt(i + 1, j + 1, n), v, { i: i + 1, j: j + 1, g, key, fw: n ? fw + '_' + pv : null })));
    const pvec = (key, role, nt, g, fw) => net[key].forEach((v, i) => leaf(key + '.' + (i + 1), 'param', role, nt(i + 1, n), v, { i: i + 1, g, key, fw: n ? fw + '_' + pv : null }));
    C.gates.forEach((g) => {
      pmat('U' + g, 'u', N.u(g), g, 'u' + g);
      pmat('W' + g, 'w', N.w(g), g, 'u' + g);
      pvec('b' + g, 'b', N.b(g), g, 'u' + g);
    });
    pmat('V', 'v', N.v, null, 'uv');
    pvec('by', 'by', N.by, null, 'uv');
    // ----- данные
    J(d.T).forEach((t) => J(d.nI).forEach((j) => leaf('x.' + t + '.' + j, 'input', 'x', N.x(t, j, 0), s.x[t - 1][j - 1], { t, i: j })));
    J(d.nH).forEach((i) => leaf('h.0.' + i, 'input', 'h', N.h(0, i, 0), s.h0[i - 1], { t: 0, i }));
    if (C.mem) J(d.nH).forEach((i) => leaf('c.0.' + i, 'input', 'c', N.c(0, i, 0), s.c0[i - 1], { t: 0, i }));
    d.outs.forEach((t) => J(d.nO).forEach((i) => leaf('y.' + t + '.' + i, 'input', 'y', N.y(t, i), yOf(s, t)[i - 1], { t, i })));

    // ----- ячейка
    let rk = 0;
    const sumOf = (g, t, mem) => J(d.nH).forEach((i) => linear('a' + g + '.' + t + '.' + i, 'a', N.a(g)(t, i, n),
      J(d.nI).map((j) => ['U' + g + '.' + i + '.' + j, 'x.' + t + '.' + j]).concat(J(d.nH).map((j) => ['W' + g + '.' + i + '.' + j, mem + '.' + j])), 'b' + g + '.' + i, C.fw[g] + t + '_' + n,
      { t, i, g, rk, guided: true, help: g === C.cand ? 'gak' : 'gas' }));
    const actOf = (g, t) => J(d.nH).forEach((i) => {
      const cand = g === C.cand;
      const z = 'a' + g + '.' + t + '.' + i;
      const id = (cand ? 'k' : g) + '.' + t + '.' + i;
      const nt = (cand ? N.k : N.g(g))(t, i, n);
      if (cand) mid(id, 'k', nt, [[z, (q) => 1 - q[id] ** 2, '1 - ' + (n ? '(' + nt[1] + ')' : /_/.test(nt[1]) ? nt[1] : nt[1]) + '^{2}', '1 - ' + nt[0] + '^2']], (q) => Math.tanh(q[z]), 'tanh(' + E(z) + ')', R`\tanh(` + X(z) + ')', C.fw[g] + t + '_' + n, { t, i, g, rk, act: 'tanh', help: 'gk' });
      else mid(id, 'g', nt, [[z, (q) => q[id] * (1 - q[id]), nt[1] + '(1 - ' + nt[1] + ')', nt[0] + '*(1 - ' + nt[0] + ')']], (q) => sigm(q[z]), 'sigma(' + E(z) + ')', R`\sigma(` + X(z) + ')', C.fw[g] + t + '_' + n, { t, i, g, rk, act: 'sig', help: 'gg' });
    });
    J(d.T).forEach((t) => {
      const h1 = 'h.' + (t - 1);
      rk++;
      C.gates.filter((g) => C.fw[g] === 'g').forEach((g) => sumOf(g, t, h1));
      rk++;
      C.gates.filter((g) => C.fw[g] === 'g').forEach((g) => actOf(g, t));
      if (C.mem) {
        rk++;
        J(d.nH).forEach((i) => mix('c.' + t + '.' + i, 'c', N.c(t, i, n), [['f.' + t + '.' + i, 'c.' + (t - 1) + '.' + i], ['i.' + t + '.' + i, 'k.' + t + '.' + i]], 'm' + t + '_' + n, { t, i, rk, help: 'gc' }));
        rk++;
        J(d.nH).forEach((i) => {
          const [o, c] = ['o.' + t + '.' + i, 'c.' + t + '.' + i];
          mid('h.' + t + '.' + i, 'h', N.h(t, i, n), [[o, (g) => Math.tanh(g[c]), R`\tanh(` + X(c) + ')', 'tanh(' + E(c) + ')'], [c, (g) => g[o] * (1 - Math.tanh(g[c]) ** 2), X(o) + R`\bigl(1 - \tanh^{2}(` + X(c) + R`)\bigr)`, E(o) + '*(1 - tanh(' + E(c) + ')^2)']],
            (g) => g[o] * Math.tanh(g[c]), E(o) + '*tanh(' + E(c) + ')', X(o) + R`\,\tanh(` + X(c) + ')', 'm' + t + '_' + n, { t, i, rk, help: 'gh' });
        });
      } else {
        rk++;
        J(d.nH).forEach((i) => mix('m.' + t + '.' + i, 'm', N.m(t, i, n), [['r.' + t + '.' + i, h1 + '.' + i]], 'k' + t + '_' + n, { t, i, rk, guided: true, help: 'gm' }));
        rk++;
        sumOf('h', t, 'm.' + t);
        rk++;
        actOf('h', t);
        rk++;
        J(d.nH).forEach((i) => mix('h.' + t + '.' + i, 'h', N.h(t, i, n), [['z.' + t + '.' + i, h1 + '.' + i, true], ['z.' + t + '.' + i, 'k.' + t + '.' + i]], 'm' + t + '_' + n, { t, i, rk, help: 'ghg' }));
      }
    });

    // ----- ответ и потери
    const lin = s.out === 'id';
    const oid = (t, i) => (lin ? 'yh.' : 's.') + t + '.' + i;
    rk++;
    d.outs.forEach((t) => J(d.nO).forEach((i) => linear(oid(t, i), lin ? 'yh' : 's', N.s(t, i, n), J(d.nH).map((j) => ['V.' + i + '.' + j, 'h.' + t + '.' + j]), 'by.' + i, 'fo_' + n, { t, i, rk, help: 'gs' })));
    if (!lin) {
      rk++;
      d.outs.forEach((t) => {
        const os = J(d.nO).map((i) => oid(t, i));
        const ys = J(d.nO).map((i) => 'yh.' + t + '.' + i);
        J(d.nO).forEach((i) => {
          const me = ys[i - 1];
          const [aE, aT] = N.yh(t, i, n);
          if (s.out === 'softmax') {
            mid(me, 'yh', [aE, aT], os.map((o, k) => [o, (g) => g[me] * ((k === i - 1 ? 1 : 0) - g[ys[k]]), k === i - 1 ? aT + '(1 - ' + aT + ')' : '-' + aT + R`\,` + N.yh(t, k + 1, n)[1], '0']), (g) => {
              const m = Math.max(...os.map((o) => g[o]));
              return Math.exp(g[os[i - 1]] - m) / seq(os.map((o) => Math.exp(g[o] - m)));
            }, 'exp(' + E(os[i - 1]) + ')/(' + joinT(os.map((o) => 'exp(' + E(o) + ')')) + ')', R`\frac{e^{` + X(os[i - 1]) + '}}{' + joinT(os.map((o) => 'e^{' + X(o) + '}')) + '}', 'fo_' + n, { t, i, rk, act: 'softmax', help: 'gyh' });
          } else mid(me, 'yh', [aE, aT], [[os[i - 1], (g) => g[me] * (1 - g[me]), aT + '(1 - ' + aT + ')', '0']], (g) => sigm(g[os[i - 1]]), 'sigma(' + E(os[i - 1]) + ')', R`\sigma(` + X(os[i - 1]) + ')', 'fo_' + n, { t, i, rk, act: 'sig', help: 'gyh' });
        });
      });
    }
    rk++;
    const outs = [];
    const ysAll = [];
    const lts = [];
    d.outs.forEach((t) => {
      const yh = J(d.nO).map((i) => 'yh.' + t + '.' + i);
      const y = J(d.nO).map((i) => 'y.' + t + '.' + i);
      outs.push(...yh);
      ysAll.push(...y);
      const ins = [].concat(...yh.map((h, k) => {
        const q = y[k];
        const [hT, yT] = [X(h), X(q)];
        if (s.loss === 'bce') return [[h, (g) => (g[h] - g[q]) / (g[h] * (1 - g[h])), R`\frac{${hT} - ${yT}}{${hT}(1 - ${hT})}`, '0'], [q, (g) => Math.log((1 - g[h]) / g[h]), R`\ln\frac{1 - ${hT}}{${hT}}`, '0']];
        if (s.loss === 'ce') return [[h, (g) => -g[q] / g[h], R`-\frac{${yT}}{${hT}}`, '0'], [q, (g) => -Math.log(g[h]), R`-\ln ${hT}`, '0']];
        return [[h, (g) => g[h] - g[q], hT + ' - ' + yT, '0'], [q, (g) => g[q] - g[h], '-(' + hT + ' - ' + yT + ')', '0']];
      }));
      let src;
      let tex;
      if (s.loss === 'mse') {
        src = '1/2*(' + joinT(yh.map((h, k) => '(' + E(h) + ' - ' + E(y[k]) + ')^2')) + ')';
        tex = d.nO > 1 ? R`\tfrac12\bigl(` + joinT(yh.map((h, k) => '(' + X(h) + ' - ' + X(y[k]) + ')^{2}')) + R`\bigr)` : R`\tfrac12(` + X(yh[0]) + ' - ' + X(y[0]) + ')^{2}';
      } else if (s.loss === 'bce') {
        src = '-(' + joinT(yh.map((h, k) => E(y[k]) + '*ln(' + E(h) + ') + (1 - ' + E(y[k]) + ')*ln(1 - ' + E(h) + ')')) + ')';
        tex = R`-\bigl(` + joinT(yh.map((h, k) => X(y[k]) + R`\ln ` + X(h) + ' + (1 - ' + X(y[k]) + R`)\ln(1 - ` + X(h) + ')')) + R`\bigr)`;
      } else {
        src = '-(' + joinT(yh.map((h, k) => E(y[k]) + '*ln(' + E(h) + ')')) + ')';
        tex = R`-\bigl(` + joinT(yh.map((h, k) => X(y[k]) + R`\ln ` + X(h))) + R`\bigr)`;
      }
      const id = d.all ? 'Lt.' + t : 'L';
      mid(id, d.all ? 'Lt' : 'L', d.all ? N.lt(t, n) : N.L(n), ins, (g) => lossOf(s.loss, yh.map((h) => g[h]), y.map((q) => g[q])), src, tex, 'loss_' + n, { t, rk, help: d.all ? 'rlt' : 'rloss', kind: d.all ? 'mid' : 'out', yh, y });
      if (d.all) lts.push(id);
    });
    if (d.all) {
      rk++;
      mid('L', 'L', N.L(n), lts.map(one), (g) => seq(lts.map((q) => g[q])), joinT(lts.map(E)), joinT(lts.map(X)), 'loss_' + n, { rk, help: 'rloss', kind: 'out' });
    }
    return finish({ p, kind, C, t: n, N, dm: d, s, net, lin, nodes, BY, outs, ys: ysAll, lts, loss: s.loss, oid });
  }

  /** Погрешность double вместо нуля (10⁻¹⁷) — это ноль. */
  const tidy = (v) => (Math.abs(v) < 1e-14 ? 0 : v);
  function finish(M) {
    const { nodes, BY, s, N, t: n, C } = M;
    M.ids = nodes.map((x) => x.id);
    M.anc = {};
    M.g = {};
    nodes.forEach((x) => {
      M.g[x.id] = x.in ? tidy(x.f(M.g)) : x.v;
      x.v = M.g[x.id];
      x.al = x.id;
    });
    const uses = {};
    nodes.forEach((x) => (x.in || []).forEach((q) => (uses[q] = uses[q] || []).push(x.id)));
    M.uses = uses;
    const bar = { L: 1 };
    for (let k = nodes.length - 1; k >= 0; k--) {
      const x = nodes[k];
      if (x.id !== 'L') bar[x.id] = tidy(seq((uses[x.id] || []).map((c) => bar[c] * BY[c].d[x.id](M.g))));
    }
    M.bar = bar;
    M.norm = Math.sqrt(seq(nodes.filter((x) => x.kind === 'param').map((x) => bar[x.id] ** 2)));
    M.kap = s.clip > 0 && M.norm > s.clip ? s.clip / M.norm : 1;
    const plain = (t) => t.replace('\\,(' + n + ')', '').replace('^{(' + n + ')}', '');
    /** Имя и TeX накопленной производной ∂L/∂X; у сумм вентилей — δ^f, у выхода — δ^y. */
    M.gName = (id) => {
      const x = BY[id];
      if (x.role === 's' || (M.lin && x.role === 'yh')) return N.dy(x.t, x.i, n);
      if (x.role === 'a') return N.d(x.g)(x.t, x.i, n);
      return ['g' + x.name, N.dL(plain(x.tex), n)];
    };
    const last = 'g' + C.gates[C.gates.length - 1] + '_' + n;
    nodes.forEach((x) => {
      x.bar = x.role === 'L' ? null : x.role === 'Lt' ? 'loss_' + n : ['y', 's', 'yh'].includes(x.role) ? 'dy_' + n : x.kind === 'input' ? last : x.role === 'v' || x.role === 'by' ? 'gv_' + n
        : x.kind === 'param' ? 'g' + x.g + '_' + n : (x.role === 'h' || x.role === 'c' ? 'b' : 'e') + x.t + '_' + n;
    });
    M.stages = () => stages(M);
    return M;
  }
  /** Шаги обратного прохода «Что по чему»: слои графа от потерь к данным, параметры — когда собраны все их стрелки. */
  function stages(M) {
    const out = [];
    const mids = M.nodes.filter((x) => x.in);
    const top = Math.max(...mids.map((x) => x.rk));
    const done = new Set();
    for (let r = top; r >= 0; r--) {
      const st = mids.filter((x) => x.rk === r).map((x) => x.id);
      if (!st.length) continue;
      if (M.outs.every((q) => st.includes(q))) st.push(...M.ys);
      out.push(st);
      st.forEach((q) => done.add(q));
      const ps = M.nodes.filter((x) => x.kind === 'param' && !done.has(x.id) && M.uses[x.id].every((c) => done.has(c))).map((x) => x.id);
      if (ps.length) {
        out.push(ps);
        ps.forEach((q) => done.add(q));
      }
    }
    const rest = M.nodes.filter((x) => !done.has(x.id)).map((x) => x.id);
    if (rest.length) out.push(rest);
    return out;
  }

  /* =================================================================================
   * Обучение
   * ================================================================================= */
  /** Шаг спуска: θ + (−η κ ∂L/∂θ). */
  function stepNet(net, M, eta) {
    const nx = clone(net);
    M.nodes.forEach((x) => {
      if (x.kind !== 'param') return;
      const dv = -eta * M.kap * M.bar[x.id];
      if (x.j) nx[x.key][x.i - 1][x.j - 1] += dv;
      else nx[x.key][x.i - 1] += dv;
    });
    return nx;
  }
  const RUNS = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** Итерации обучения: [M_0 … M_U] — графы величин. */
  function runOf(p, U) {
    const s = p[p.kind];
    let it = RUNS && RUNS.get(s);
    if (!it) {
      it = [];
      if (RUNS) RUNS.set(s, it);
    }
    while (it.length <= U) {
      const n = it.length;
      it.push(graph(p, n ? stepNet(it[n - 1].net, it[n - 1], s.eta) : netOf(s), n));
    }
    return it;
  }
  const modelOf = (p, n = 0) => runOf(p, n)[n];

  /* =================================================================================
   * Лента: шаги решения и поля — из графа
   * ================================================================================= */
  /** Вместо имён промежуточных величин «Подробно» — их записи (для режима «Кратко»). */
  function expand(src, map) {
    let e = src;
    for (let k = 0; k < 6; k++) {
      const q = e.replace(/[A-Za-z][A-Za-z0-9_]*/g, (w) => (map[w] ? '(' + map[w] + ')' : w));
      if (q === e) break;
      e = q;
    }
    return e;
  }
  /** Есть ли в записи сложение или вычитание верхнего уровня. */
  const isSum = (t) => {
    let q = 0;
    for (let i = 0; i < t.length; i++) {
      if ('({['.includes(t[i])) q++;
      else if (')}]'.includes(t[i])) q--;
      else if (i && (t[i] === '+' || t[i] === '-') && !q) return true;
    }
    return false;
  };
  /** Вклады стрелок в ∂L/∂x: [{c, src, tex, v}]. */
  function gradTerms(M, id) {
    return M.uses[id].map((c) => {
      const Q = M.BY[c];
      const [gE, gT] = M.gName(c);
      const ds = Q.dsrc[id];
      const dt = Q.dtex[id];
      const v = M.bar[c] * Q.d[id](M.g);
      if (ds === '1') return { c, src: gE, tex: gT, v };
      return { c, src: gE + '*' + (ds[0] === '-' || isSum(ds) ? '(' + ds + ')' : ds), tex: gT + R`\,` + (dt[0] === '-' || isSum(dt) ? R`\bigl(` + dt + R`\bigr)` : dt), v };
    });
  }

  function build(p, D, U, K) {
    const kind = p.kind;
    const s = p[kind];
    const C = CELL[kind];
    const it = runOf(p, U);
    const { N, dm: d } = it[0];
    D.it = it;
    D.N = N;
    const { giv } = K;
    // справка своя (gt_…), кроме общих с ядром и простой ячейкой
    const COMMON = ['err', 'newAll', 'rgn', 'rkc', 'rlt', 'rloss'];
    const Q = (nm, tex, v, o) => K.Q(nm, tex, v, Object.assign({}, o, { help: COMMON.includes(o.help) ? o.help : 'gt_' + o.help }));
    const near0 = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
    const keep = (list, v) => list.filter((q) => K.finite(q.v) && !near0(q.v, v));
    it[0].nodes.forEach((x) => x.kind === 'input' && D.given.push(giv(x.name, x.tex, x.v)));
    it[0].nodes.forEach((x) => x.kind === 'param' && D.given.push(giv(x.name, x.tex, x.v)));
    D.given.push(giv('eta', '\\eta', s.eta));
    if (s.clip > 0) D.given.push(giv('tau', '\\tau', s.clip));
    const S0 = s.steps;
    const isCond = (key, n) => (/^u/.test(key) ? n < S0 : /^(dy|gv|cl|[be]\d|g[a-z])/.test(key) ? n < S0 || (S0 === 0 && n === 0) : n <= S0);
    for (let n = 0; n <= U; n++) {
      const M = it[n];
      const { BY, bar, nodes } = M;
      const gm = {}; // записи промежуточных величин — для режима «Кратко»
      nodes.forEach((x) => {
        if (x.in && x.guided) gm[x.name] = x.src;
      });
      const free = (src) => expand(src, gm);
      const step = (key, type, fields, extra) => {
        if (!fields.length) return;
        const e = extra || {};
        D.steps.push(Object.assign({ key: key + '_' + n, type: kind + '.' + type, t: n, title: (L) => L[kind][type](n, { t: e.time, g: e.gate, all: d.all, s }), fields, extra: !isCond(key, n) }, e));
      };
      const fwd = (key) => nodes.filter((x) => x.in && x.fw === key + '_' + n);
      const fld = (x, o) => Q(x.name, x.tex, x.v, Object.assign({ role: 'n', help: x.help, src: x.src, srcFree: free(x.src), tex: x.ftex, texFree: x.ftex, guided: x.guided || undefined, node: x.id, at: { t: x.t, i: x.i, g: x.g }, wrongs: keep(wrongFw(M, x), x.v) }, o || {}));
      // ----- A. прямой проход
      J(d.T).forEach((t) => {
        step('g' + t, 'gates', fwd('g' + t).map((x) => fld(x)), { stage: 'gate', time: t });
        step('k' + t, 'cand', fwd('k' + t).map((x) => fld(x)), { stage: 'cand', time: t });
        step('m' + t, 'mem', fwd('m' + t).map((x) => fld(x)), { stage: 'h', time: t });
      });
      step('fo', 'out', fwd('fo').map((x) => fld(x)), { stage: 'o' });
      // ----- B. потери
      const lf = [];
      if (s.loss === 'mse') {
        d.outs.forEach((t) => J(d.nO).forEach((i) => {
          const [h, y] = [BY['yh.' + t + '.' + i], BY['y.' + t + '.' + i]];
          const v = h.v - y.v;
          const nm = h.name.replace(/^yh/, 'er');
          gm[nm] = h.name + ' - ' + y.name;
          lf.push(Q(nm, h.tex + ' - ' + y.tex, v, { role: 'err', help: 'err', guided: true, src: gm[nm], tex: h.tex + ' - ' + y.tex, wrongs: keep([{ v: -v, why: 'order' }], v), at: { t, i } }));
        }));
      }
      fwd('loss').forEach((x) => lf.push(fld(x, s.loss === 'mse' && x.yh ? { src: '1/2*(' + joinT(x.yh.map((h) => BY[h].name.replace(/^yh/, 'er') + '^2')) + ')', srcFree: x.src } : {})));
      step('loss', 'loss', lf, { stage: 'L' });
      if (n === U && !(S0 === 0 && n === 0)) break;
      // ----- C. обратный проход
      const gfld = (id, o = {}) => {
        const x = BY[id];
        const tm = gradTerms(M, id);
        const [nm, tex] = M.gName(id);
        const src = joinT(tm.map((q) => q.src));
        const tx = joinT(tm.map((q) => q.tex));
        if (o.guided) gm[nm] = src;
        return Q(nm, tex, bar[id], { role: x.kind === 'param' ? 'gw' : x.role === 'a' ? 'delta' : 'back', help: o.help, guided: o.guided, src, srcFree: free(src), tex: tx, texFree: tx, node: id, grad: true, at: { t: x.t, i: x.i, g: x.g }, wrongs: keep(wrongBw(M, x, tm), bar[id]) });
      };
      const at = (r, t) => J(d.nH).map((i) => r + '.' + t + '.' + i);
      step('dy', 'dout', d.outs.flatMap((t) => J(d.nO).map((i) => {
        const [h, y] = [BY['yh.' + t + '.' + i], BY['y.' + t + '.' + i]];
        const id = M.oid(t, i);
        const v = bar[id];
        const [nm, tex] = N.dy(t, i, n);
        return Q(nm, tex, v, { role: 'delta', help: 'gdy', src: h.name + ' - ' + y.name, tex: h.tex + ' - ' + y.tex, node: id, grad: true, at: { t, i }, wrongs: keep([{ v: -v, why: 'order' }, { v: s.loss === 'ce' && y.v ? h.v : NaN, why: 'pMinus' }], v) });
      })), { stage: 'o' });
      step('gv', 'gradV', nodes.filter((x) => x.key === 'V' || x.key === 'by').map((x) => gfld(x.id, { help: x.key === 'V' ? 'ggv' : 'ggb' })), { stage: 'o' });
      for (let t = d.T; t >= 1; t--) {
        step('b' + t, 'backH', at('h', t).map((id) => gfld(id, { help: C.mem ? 'gbh' : 'gbhg' })).concat(C.mem ? at('c', t).map((id) => gfld(id, { help: 'gbc' })) : []), { stage: 'h', time: t });
        const order = C.mem ? ['f', 'i', 'o', 'k'] : ['k', 'm', 'r', 'z'];
        const fs = [];
        const dl = (g) => at('a' + g, t).map((id) => gfld(id, { help: g === C.cand ? 'gdk' : 'gdg' }));
        order.forEach((r) => {
          at(r, t).forEach((id) => fs.push(gfld(id, { guided: true, help: r === 'm' ? 'ggm' : 'ggg' })));
          if (r !== 'm') fs.push(...dl(r === 'k' ? C.cand : r));
        });
        step('e' + t, 'backG', fs, { stage: 'gate', time: t });
      }
      C.gates.forEach((g) => step('g' + g, 'gradG', nodes.filter((x) => x.kind === 'param' && x.g === g).map((x) => gfld(x.id, { help: { u: 'ggu', w: g === 'h' ? 'ggwm' : 'ggw', b: 'ggb' }[x.role] })), { stage: 'p', gate: g }));
      const ps = nodes.filter((x) => x.kind === 'param');
      const [gn, gnT] = N.gn(n);
      const [kc, kcT] = N.kc(n);
      if (s.clip > 0) {
        step('cl', 'clip', [
          Q(gn, gnT, M.norm, { role: 'norm', help: 'rgn', src: 'sqrt(' + joinT(ps.map((x) => M.gName(x.id)[0] + '^2')) + ')', tex: R`\sqrt{\textstyle\sum_\theta\bigl(\frac{\partial L}{\partial \theta}\bigr)^{2}}`, wrongs: keep([{ v: M.norm ** 2, why: 'rnNoSqrt' }, { v: seq(ps.map((x) => Math.abs(bar[x.id]))), why: 'rnAbsSum' }], M.norm) }),
          Q(kc, kcT, M.kap, { role: 'kap', help: 'rkc', src: M.norm > s.clip ? 'tau/' + gn : '1', tex: R`\min\Bigl(1,\ \frac{\tau}{` + gnT + R`}\Bigr)`, wrongs: keep([{ v: M.norm / s.clip, why: 'rnKapInv' }, { v: 1, why: 'rnKapOne' }, { v: s.clip / M.norm, why: 'rnKapUp' }, { v: s.clip, why: 'rnKapTau' }], M.kap) }),
        ], { stage: 'p' });
      }
      if (n === U) break;
      // ----- D. обновление: сдвиг со своим знаком
      const nx = it[n + 1].BY;
      const cl = s.clip > 0;
      const up = (f) => ps.filter(f).map((x) => {
        const y = nx[x.id];
        const [gE, gT] = M.gName(x.id);
        const g = bar[x.id];
        return Q(y.name, y.tex, y.v, {
          role: 'new', help: 'newAll', src: x.name + ' + (-eta*' + (cl ? kc + '*' : '') + gE + ')', tex: x.tex + R` + \bigl(-\eta\,` + (cl ? kcT + '\\,' : '') + gT + R`\bigr)`, node: x.id, at: { i: x.i, j: x.j, g: x.g },
          wrongs: keep([{ v: x.v + s.eta * M.kap * g, why: 'upHill' }, { v: x.v - M.kap * g, why: 'noEta' }, { v: -s.eta * M.kap * g, why: 'shiftOnly' }, { v: cl ? x.v - s.eta * g : NaN, why: 'rnNoClip' }], y.v),
        });
      });
      step('uv', 'updV', up((x) => x.key === 'V' || x.key === 'by'), { stage: 'o' });
      C.gates.forEach((g) => step('u' + g, 'updG', up((x) => x.g === g), { stage: 'p', gate: g }));
    }
  }

  /* ----------------------------- узнаваемые ошибки ----------------------------- */
  function wrongFw(M, x) {
    const { g, s, dm: d, net, C } = M;
    const v = x.v;
    const w = [];
    const at = (r, t = x.t, i = x.i) => g[r + '.' + t + '.' + i];
    switch (x.role) {
      case 'a': {
        const mem = x.g === 'h' ? 'm' : 'h';
        const mt = mem === 'm' ? x.t : x.t - 1;
        const row = net['W' + x.g][x.i - 1];
        const rec = seq(row.map((q, j) => q * at(mem, mt, j + 1)));
        const inp = seq(net['U' + x.g][x.i - 1].map((q, j) => q * at('x', x.t, j + 1)));
        const sw = (r, t) => v - rec + seq(row.map((q, j) => q * at(r, t, j + 1)));
        w.push({ v: v - rec, why: 'gtNoRec' }, { v: v - g[x.bias], why: 'noBias' });
        if (x.g === 'h') w.push({ v: sw('h', x.t - 1), why: 'gtNoReset' });
        else if (C.mem) w.push({ v: sw('c', x.t - 1), why: 'gtUseC' });
        if (d.nH > 1) w.push({ v: v - rec + seq(net['W' + x.g].map((r, j) => r[x.i - 1] * at(mem, mt, j + 1))), why: 'gtRow' });
        if (x.t > 1) w.push({ v: v - inp + seq(net['U' + x.g][x.i - 1].map((q, j) => q * at('x', x.t - 1, j + 1))), why: 'rnXprev' }, { v: v - rec + seq(row.map((q, j) => q * g['h.0.' + (j + 1)])), why: 'rnH0' });
        C.gates.filter((q) => q !== x.g && C.fw[q] === C.fw[x.g]).forEach((q) => w.push({ v: at('a' + q), why: 'gtOther' }));
        break;
      }
      case 'g': w.push({ v: g[x.in[0]], why: 'noAct' }, { v: Math.tanh(g[x.in[0]]), why: 'gtTanh' }, { v: 1 - v, why: 'gtInv' }); break;
      case 'k': w.push({ v: g[x.in[0]], why: 'noAct' }, { v: sigm(g[x.in[0]]), why: 'gtSig' }); break;
      case 'm': w.push({ v: at('r'), why: 'gtOnlyR' }, { v: (1 - at('r')) * at('h', x.t - 1), why: 'gtInvR' }, { v: at('h', x.t - 1), why: 'gtNoReset' }); break;
      case 'c': {
        const [f, i, o, k, c1] = [at('f'), at('i'), at('o'), at('k'), at('c', x.t - 1)];
        w.push({ v: i * k, why: 'gtNoOld' }, { v: f * c1, why: 'gtNoNew' }, { v: i * c1 + f * k, why: 'gtSwapFI' }, { v: c1 + k, why: 'gtNoGates' }, { v: f * c1 + k, why: 'gtNoI' }, { v: f * at('h', x.t - 1) + i * k, why: 'gtHforC' }, { v: f * c1 + (1 - f) * k, why: 'gtOneMinus' }, { v: f * c1 + o * k, why: 'gtOther' });
        break;
      }
      case 'h':
        if (C.mem) w.push({ v: at('o') * at('c'), why: 'gtNoTanh' }, { v: Math.tanh(at('c')), why: 'gtNoOut' }, { v: at('o') * at('k'), why: 'gtCandH' });
        else {
          const [z, k, h1] = [at('z'), at('k'), at('h', x.t - 1)];
          w.push({ v: z * h1 + (1 - z) * k, why: 'gtSwapZ' }, { v: z * k, why: 'gtNoOld' }, { v: (1 - z) * h1, why: 'gtNoNew' }, { v: k, why: 'gtCandG' }, { v: h1 + z * k, why: 'gtNoKeep' }, { v: (1 - z) * at('m') + z * k, why: 'gtMforH' });
        }
        break;
      case 's': case 'yh':
        if (x.pairs) {
          w.push({ v: v - g[x.bias], why: 'noBias' });
          if (C.mem) w.push({ v: seq(x.pairs.map(([q], j) => g[q] * at('c', x.t, j + 1))) + g[x.bias], why: 'gtOutC' });
          else w.push({ v: seq(x.pairs.map(([q], j) => g[q] * at('k', x.t, j + 1))) + g[x.bias], why: 'gtOutK' });
        } else w.push({ v: g['s.' + x.t + '.' + x.i], why: 'noAct' });
        break;
      case 'L': case 'Lt':
        if (x.yh && s.loss === 'mse') w.push({ v: 2 * v, why: 'half' });
        if (x.role === 'L' && d.all) w.push({ v: v / d.T, why: 'rnLmean' }, { v: g['Lt.' + d.T], why: 'rnLlast' });
        break;
      default:
    }
    return w;
  }
  function wrongBw(M, x, tm) {
    const { bar, g, s, dm: d, C, net } = M;
    const v = bar[x.id];
    const w = [];
    const vs = tm.map((q) => q.v);
    const sumV = (f) => seq(tm.filter(f).map((q) => q.v));
    const role = (q) => M.BY[q.c].role;
    if (x.kind === 'param') {
      const bias = bar[(x.key === 'V' ? 'by' : 'b' + x.g) + '.' + x.i];
      if (x.j) w.push({ v: bias, why: 'gwNoX' });
      if (vs.length > 1) w.push({ v: tm.find((q) => M.BY[q.c].t === d.T).v, why: 'rnLastOnly' }, { v: v / vs.length, why: 'rnMean' });
      if (x.role === 'w') {
        const ds = J(d.T).map((t) => bar['a' + x.g + '.' + t + '.' + x.i]);
        w.push({ v: seq(ds.map((q, t) => q * g['h.' + (t + 1) + '.' + x.j])), why: 'rnHt' });
        if (x.g === 'h') w.push({ v: seq(ds.map((q, t) => q * g['h.' + t + '.' + x.j])), why: 'gtNoResetG' });
        if (d.nH > 1 && x.i !== x.j) w.push({ v: bar[x.key + '.' + x.j + '.' + x.i], why: 'transpose' });
      }
      return w;
    }
    const T1 = x.t + 1;
    if (x.role === 'h') {
      const outs = (q) => role(q) === 's' || role(q) === 'yh';
      const has = tm.some(outs);
      if (x.t < d.T) {
        if (has) w.push({ v: sumV(outs), why: 'rnNoFuture' }, { v: sumV((q) => !outs(q)), why: 'rnNoOut' });
        w.push({ v: sumV((q) => outs(q) || M.BY[q.c].g === C.gates[0]), why: 'gtOneGate' });
        if (!C.mem) w.push({ v: sumV((q) => role(q) !== 'h'), why: 'gtNoDirect' }, { v: sumV((q) => outs(q) || role(q) === 'h'), why: 'gtOnlyDirect' }, { v: sumV((q) => role(q) !== 'm'), why: 'gtNoM' });
        if (d.nH > 1) {
          const sums = tm.filter((q) => role(q) === 'a');
          w.push({ v: v - seq(sums.map((q) => q.v)) + seq(sums.map((q) => bar[q.c] * net['W' + M.BY[q.c].g][x.i - 1][M.BY[q.c].i - 1])), why: 'gtNoT' });
        }
      }
    }
    if (x.role === 'c') {
      const viaH = sumV((q) => role(q) === 'h');
      const gh = bar['h.' + x.t + '.' + x.i];
      const o = g['o.' + x.t + '.' + x.i];
      if (x.t < d.T) {
        const next = bar['c.' + T1 + '.' + x.i];
        w.push({ v: viaH, why: 'gtCNoFuture' }, { v: v - viaH, why: 'gtCNoH' }, { v: viaH + next, why: 'gtCNoF' }, { v: viaH + next * g['f.' + x.t + '.' + x.i], why: 'gtFt' });
      }
      w.push({ v: gh * o + (v - viaH), why: 'gtNoDtanh' }, { v: gh * (1 - Math.tanh(g['c.' + x.t + '.' + x.i]) ** 2) + (v - viaH), why: 'gtNoO' });
    }
    if (x.role === 'g') {
      const i = x.t + '.' + x.i;
      if (x.g === 'f') w.push({ v: bar['c.' + i] * g['c.' + i], why: 'gtCt' }, { v: bar['c.' + i], why: 'gtNoMul' });
      if (x.g === 'i') w.push({ v: bar['c.' + i], why: 'gtNoMul' });
      if (x.g === 'o') w.push({ v: bar['h.' + i] * g['c.' + i], why: 'gtNoTanh' }, { v: bar['c.' + i] * Math.tanh(g['c.' + i]), why: 'gtGcGh' });
      if (x.g === 'z') w.push({ v: bar['h.' + i] * g['k.' + i], why: 'gtZnew' }, { v: -v, why: 'gtZsign' });
      if (x.g === 'r') w.push({ v: bar['m.' + i], why: 'gtNoMul' }, { v: bar['m.' + i] * g['h.' + i], why: 'rnHt' });
    }
    if (x.role === 'k') {
      const i = x.t + '.' + x.i;
      w.push({ v: bar[(C.mem ? 'c.' : 'h.') + i], why: 'gtNoMul' });
      if (!C.mem) w.push({ v: bar['h.' + i] * (1 - g['z.' + i]), why: 'gtSwapZ' });
    }
    if (x.role === 'm' && d.nH > 1) w.push({ v: seq(J(d.nH).map((k) => bar['ah.' + x.t + '.' + k] * net.Wh[x.i - 1][k - 1])), why: 'gtNoT' });
    if (x.role === 'a') {
      const y = M.BY[M.uses[x.id][0]];
      const gy = bar[y.id];
      w.push({ v: gy, why: 'noPhi' }, { v: gy * y.v, why: y.role === 'g' ? 'sigSelf' : 'tanhSelf' });
      if (y.role === 'k') w.push({ v: gy * y.v * (1 - y.v), why: 'gtTanhAsSig' }, { v: gy * (1 - y.v), why: 'gtNoSq' });
      else w.push({ v: gy * (1 - y.v ** 2), why: 'gtSigAsTanh' });
    }
    return w;
  }

  /** Короткая запись устройства: LSTM T = 3 · 1 → 2 → 1. */
  function archShort(s) {
    const d = dims(s);
    return 'T = ' + d.T + ' · ' + d.nI + ' → ' + d.nH + ' → ' + d.nO + (s.out === 'softmax' ? ' softmax' : s.out === 'sig' ? ' σ' : '') + (d.all ? ' ×' + d.T : '');
  }

  /* =================================================================================
   * Проверка условия (от ИИ, из набора, из «Своей сети»)
   * ================================================================================= */
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(isNum);
  const isM = (g, r, c) => Array.isArray(g) && g.length === r && g.every((row) => nums(row, c));
  const within = (v, a, b) => v >= a && v <= b;
  /** Нормализованная сеть или null (без вычислений). */
  function readSpec(kind, q) {
    const C = CELL[kind];
    const G0 = q && q.gates;
    if (!G0 || !Array.isArray(q.x) || !Array.isArray(q.x[0]) || !Array.isArray(q.V) || !G0[C.gates[0]] || !Array.isArray(G0[C.gates[0]].b)) return null;
    const T = q.x.length;
    const nI = q.x[0].length;
    const nH = G0[C.gates[0]].b.length;
    const nO = q.V.length;
    if (!within(T, ...LIM.T) || !within(nI, 1, LIM.nI) || !within(nH, 1, LIM.nH) || !within(nO, 1, LIM.nO)) return null;
    if (!isM(q.x, T, nI) || !isM(q.V, nO, nH) || !nums(q.by, nO)) return null;
    const gates = {};
    for (const g of C.gates) {
      const w = G0[g];
      if (!w || !isM(w.U, nH, nI) || !isM(w.W, nH, nH) || !nums(w.b, nH)) return null;
      gates[g] = { U: clone(w.U), W: clone(w.W), b: w.b.slice() };
    }
    const st = (v) => (Array.isArray(v) && v.length ? v : new Array(nH).fill(0));
    const h0 = st(q.h0);
    const c0 = st(q.c0);
    if (!nums(h0, nH) || (C.mem && !nums(c0, nH))) return null;
    const out = String(q.out);
    const loss = String(q.loss);
    const mode = String(q.mode || 'last');
    if (!OUTS.includes(out) || PAIR[out] !== loss || !YMODES.includes(mode) || !isM(q.y, mode === 'all' ? T : 1, nO)) return null;
    if (loss === 'ce' && (nO < 2 || !q.y.every((r) => r.every((v) => v === 0 || v === 1) && seq(r) === 1))) return null;
    if (loss === 'bce' && !q.y.every((r) => r.every((v) => v >= 0 && v <= 1))) return null;
    const eta = Number(q.eta);
    const steps = Math.round(Number(q.steps));
    const clip = Number(q.clip || 0);
    if (!(eta > 0 && eta <= 10) || !(steps >= 0 && steps <= 2) || !(clip >= 0 && clip <= 100)) return null;
    const spec = Object.assign({ x: clone(q.x), h0: h0.slice() }, C.mem ? { c0: c0.slice() } : {}, { gates, V: clone(q.V), by: q.by.slice(), out, loss, mode, y: clone(q.y), clip, eta, steps });
    if (dims(spec).nPar > LIM.par) return null;
    const lab = q.labels;
    const str = (a, k) => (Array.isArray(a) ? a.slice(0, k).map((x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 24)) : []);
    if (lab && typeof lab === 'object') {
      const L = { x: str(lab.x, T), y: str(lab.y, nO) };
      if (L.x.some(Boolean) || L.y.some(Boolean)) spec.labels = L;
    }
    return spec;
  }
  /** Ошибки численного устройства: переполнение, ответ, неотличимый от 0 или 1, закрытый намертво вентиль. */
  function numErrors(kind, spec, U) {
    const errs = new Set();
    runOf({ kind, [kind]: spec }, U).slice(0, U + 1).forEach((M) => M.nodes.forEach((x) => {
      const v = M.g[x.id];
      if (!isNum(v) || Math.abs(v) > BIG || !isNum(M.bar[x.id]) || Math.abs(M.bar[x.id]) > BIG) errs.add('blow');
      if (x.role === 'yh' && spec.loss !== 'mse' && (v <= 1e-12 || v >= 1 - 1e-12)) errs.add('blow');
      if (x.role === 'a' && Math.abs(v) > 12) errs.add('sat');
    }));
    if (errs.has('blow')) errs.delete('sat');
    return [...errs];
  }

  MC.nnArch = MC.nnArch || {};
  KINDS.forEach((kind) => {
    MC.nnArch[kind] = {
      kind, CELL: CELL[kind], OUTS, PAIR, YMODES, LIM, dims, names, netOf, yOf, lossOf, graph, runOf, modelOf, stepNet, gradTerms, stages, build, archShort, clone,
      readSpec: (q) => readSpec(kind, q), numErrors: (spec, U) => numErrors(kind, spec, U),
    };
  });
  MC.gated = { CELL, KINDS, LIM, OUTS, PAIR, YMODES, dims, names, runOf, modelOf, netOf, yOf, gradTerms, isSum, archShort, readSpec, numErrors, clone };
})(typeof window !== 'undefined' ? window : globalThis);
