/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» (trainers/rnn), архитектура RNN: чистая логика без DOM — MC.nnArch.rnn.
 *
 * Плагин ядра тренажёров (MC.bpTrainer.make, trainers/backprop/bp.js) — как Dense и CNN:
 *   run(spec, U)      — движок: развёрнутая по времени ячейка, выходы, потери, обратное распространение во времени
 *                       (BPTT), обрезка градиента по норме и шаг спуска, U итераций;
 *   build(p, D, U, K) — лента: шаги решения и поля (каждое число — величина с именем, TeX и формулой через имена);
 *   sheet(p, lang, n) — «Полная расшифровка» одного шага обучения: блоки A–E.
 *
 * Сеть (Элман): вход — последовательность x_1 … x_T (T = 2–4, по 1–3 числа), начальное состояние h_0,
 *   z_t = U x_t + W h_{t−1} + b,  h_t = φ(z_t),  o_t = V h_t + c,  ŷ_t = выход(o_t),
 * φ = tanh | sig | relu; одни и те же U, W, b, V, c на каждом шаге времени (общие веса).
 *   mode: last — ответ один, после последнего шага, L = ℓ(ŷ, y); all — ответ на каждом шаге, L = Σ_t ℓ(ŷ_t, y_t).
 *   Потери ℓ: mse ½Σ(ŷ − y)² | bce | ce; выход id | sig | softmax.
 * Обратный проход: δ°_t = ∂L/∂o_t; ∂L/∂h_t = Vᵀδ°_t + Wᵀδ_{t+1} (путь через ответ и путь через будущее);
 *   δ_t = ∂L/∂z_t = ∂L/∂h_t ⊙ φ′(z_t); ∂L/∂U = Σ δ_t x_tᵀ, ∂L/∂W = Σ δ_t h_{t−1}ᵀ, ∂L/∂b = Σ δ_t,
 *   ∂L/∂V = Σ δ°_t h_tᵀ, ∂L/∂c = Σ δ°_t. Обрезка (clip = τ > 0): κ = min(1, τ/‖∇L‖), шаг θ + (−η κ g).
 * Обозначения: время — нижний индекс (h_{t,i}), номер шага обучения — ^{(n)}; если размер равен 1, индекс не пишется.
 * Проверка — tests/js/rnntrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;
  const KIND = 'rnn';
  const ACTS = ['tanh', 'sig', 'relu'];
  const OUTS = ['id', 'sig', 'softmax'];
  const LOSSES = ['mse', 'bce', 'ce'];
  const YMODES = ['last', 'all'];
  /** Пределы: длина последовательности, размеры входа, состояния и выхода, число параметров. */
  const LIM = { T: [2, 4], nI: 3, nH: 3, nO: 3, par: 24 };
  const BIG = 1e6;

  /* =================================================================================
   * Движок
   * ================================================================================= */
  const sigm = (u) => 1 / (1 + Math.exp(-u));
  const ACTF = { tanh: Math.tanh, sig: sigm, relu: (z) => (z > 0 ? z : 0), id: (z) => z };
  const ACTD = { tanh: (z, a) => 1 - a * a, sig: (z, a) => a * (1 - a), relu: (z) => (z > 0 ? 1 : 0), id: () => 1 };
  const seq = (arr) => arr.reduce((s, v) => s + v, 0);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const I = (n) => Array.from({ length: n }, (_, k) => k);
  const zeros = (r, c) => I(r).map(() => new Array(c).fill(0));

  /** Размеры сети: T, nI, nH, nO; all — ответ на каждом шаге; outs — номера шагов (с 1), на которых есть ответ. */
  function dims(s) {
    const T = s.x.length;
    const all = s.mode === 'all';
    const d = { T, nI: s.x[0].length, nH: s.W.length, nO: s.V.length, all, outs: all ? I(T).map((t) => t + 1) : [T] };
    d.nPar = d.nH * d.nI + d.nH * d.nH + d.nH + d.nO * d.nH + d.nO;
    return d;
  }
  const netOf = (s) => ({ U: clone(s.U), W: clone(s.W), b: s.b.slice(), V: clone(s.V), c: s.c.slice() });
  /** Правильный ответ шага времени t (с 1): в режиме last — единственная строка. */
  const yOf = (s, t) => (s.mode === 'all' ? s.y[t - 1] : s.y[0]);

  /** Прямой проход: z[t], h[t] (h[0] — начальное состояние), o[t], yh[t]; у шагов без ответа o и yh — null. */
  function forward(net, s) {
    const d = dims(s);
    const z = [null];
    const h = [s.h0.slice()];
    const o = [null];
    const yh = [null];
    for (let t = 1; t <= d.T; t++) {
      const zt = net.W.map((row, i) => seq(net.U[i].map((u, j) => u * s.x[t - 1][j])) + seq(row.map((w, j) => w * h[t - 1][j])) + net.b[i]);
      z.push(zt);
      h.push(zt.map(ACTF[s.act]));
      if (!d.outs.includes(t)) {
        o.push(null);
        yh.push(null);
        continue;
      }
      const ot = net.V.map((row, i) => seq(row.map((v, j) => v * h[t][j])) + net.c[i]);
      o.push(ot);
      if (s.out === 'softmax') {
        const m = Math.max(...ot);
        const ex = ot.map((v) => Math.exp(v - m));
        const S = seq(ex);
        yh.push(ex.map((v) => v / S));
      } else yh.push(ot.map(ACTF[s.out]));
    }
    return { z, h, o, yh };
  }
  function lossOf(loss, yh, y) {
    if (loss === 'bce') return -seq(yh.map((a, i) => (y[i] ? y[i] * Math.log(a) : 0) + (1 - y[i] ? (1 - y[i]) * Math.log(1 - a) : 0)));
    if (loss === 'ce') return -seq(yh.map((p, i) => (y[i] ? y[i] * Math.log(p) : 0)));
    return 0.5 * seq(yh.map((a, i) => (a - y[i]) ** 2));
  }
  /** Потери по шагам времени: Lt[t] (0 у шагов без ответа) и сумма. */
  function lossAll(s, fw) {
    const Lt = fw.yh.map((yh, t) => (yh ? lossOf(s.loss, yh, yOf(s, t)) : 0));
    return { Lt, L: seq(Lt) };
  }
  /**
   * Обратный проход во времени. По шагам времени (индекс t): dO = ∂L/∂o_t, fromOut = Vᵀδ°_t, fromNext = Wᵀδ_{t+1},
   * gh = ∂L/∂h_t, phi = φ′(z_t), dz = δ_t; gh0 = ∂L/∂h_0 = Wᵀδ_1; gx = ∂L/∂x_t = Uᵀδ_t; вклады шагов в градиенты общих
   * параметров — cU, cW, cb, cV, cc; суммы — gU, gW, gb, gV, gc; norm — норма всех градиентов, kap — множитель обрезки.
   */
  function backward(net, s, fw) {
    const d = dims(s);
    const simple = s.out !== 'sig' || s.loss === 'bce';
    const N = (v) => new Array(d.T + 2).fill(v);
    const b = { simple, phiO: N(null), dO: N(null), fromOut: N(null), fromNext: N(null), gh: N(null), phi: N(null), dz: N(null), gx: N(null), cU: N(null), cW: N(null), cb: N(null), cV: N(null), cc: N(null) };
    for (let t = d.T; t >= 1; t--) {
      if (fw.yh[t]) {
        const y = yOf(s, t);
        b.phiO[t] = s.out === 'sig' ? fw.yh[t].map((a) => a * (1 - a)) : null;
        b.dO[t] = fw.yh[t].map((a, i) => (a - y[i]) * (simple ? 1 : b.phiO[t][i]));
        b.fromOut[t] = I(d.nH).map((j) => seq(net.V.map((row, i) => row[j] * b.dO[t][i])));
        b.cV[t] = b.dO[t].map((dv) => fw.h[t].map((hv) => dv * hv));
        b.cc[t] = b.dO[t].slice();
      }
      if (t < d.T) b.fromNext[t] = I(d.nH).map((j) => seq(net.W.map((row, i) => row[j] * b.dz[t + 1][i])));
      b.gh[t] = I(d.nH).map((j) => (b.fromOut[t] ? b.fromOut[t][j] : 0) + (b.fromNext[t] ? b.fromNext[t][j] : 0));
      b.phi[t] = fw.z[t].map((zv, i) => ACTD[s.act](zv, fw.h[t][i]));
      b.dz[t] = b.gh[t].map((g, i) => g * b.phi[t][i]);
      b.gx[t] = I(d.nI).map((j) => seq(net.U.map((row, i) => row[j] * b.dz[t][i])));
      b.cU[t] = b.dz[t].map((dv) => s.x[t - 1].map((xv) => dv * xv));
      b.cW[t] = b.dz[t].map((dv) => fw.h[t - 1].map((hv) => dv * hv));
      b.cb[t] = b.dz[t].slice();
    }
    b.gh0 = I(d.nH).map((j) => seq(net.W.map((row, i) => row[j] * b.dz[1][i])));
    const addM = (list, r, c) => list.filter(Boolean).reduce((S, M) => S.map((row, i) => row.map((v, j) => v + M[i][j])), zeros(r, c));
    const addV = (list, n) => list.filter(Boolean).reduce((S, v) => S.map((a, i) => a + v[i]), new Array(n).fill(0));
    b.gU = addM(b.cU, d.nH, d.nI);
    b.gW = addM(b.cW, d.nH, d.nH);
    b.gb = addV(b.cb, d.nH);
    b.gV = addM(b.cV, d.nO, d.nH);
    b.gc = addV(b.cc, d.nO);
    b.norm = Math.sqrt(seq([].concat(...b.gU, ...b.gW, b.gb, ...b.gV, b.gc).map((g) => g * g)));
    b.kap = s.clip > 0 && b.norm > s.clip ? s.clip / b.norm : 1;
    return b;
  }
  /** Итерации обучения: [{n, net, fw, Lt, L, bw}], n = 0…U; шаг: θ ← θ + (−η κ ∂L/∂θ). */
  function run(spec, U) {
    const net = netOf(spec);
    const it = [];
    for (let n = 0; n <= U; n++) {
      const fw = forward(net, spec);
      const { Lt, L } = lossAll(spec, fw);
      const bw = backward(net, spec, fw);
      it.push({ n, net: clone(net), fw, Lt, L, bw });
      const e = spec.eta * bw.kap;
      const upM = (M, G) => M.forEach((row, i) => row.forEach((_, j) => (row[j] = row[j] + -e * G[i][j])));
      const upV = (v, g) => v.forEach((_, i) => (v[i] = v[i] + -e * g[i]));
      upM(net.U, bw.gU);
      upM(net.W, bw.gW);
      upV(net.b, bw.gb);
      upM(net.V, bw.gV);
      upV(net.c, bw.gc);
    }
    return it;
  }
  const RUNS = typeof WeakMap === 'function' ? new WeakMap() : null;
  function runOf(spec, U) {
    const c = RUNS && RUNS.get(spec);
    if (c && c.length > U) return c;
    const it = run(spec, U);
    if (RUNS) RUNS.set(spec, it);
    return it;
  }

  /* =================================================================================
   * Обозначения: имена величин (для выражений) и TeX. t — время (с 1), n — номер шага обучения.
   * ================================================================================= */
  function names(s) {
    const d = dims(s);
    const sx = (n) => (n ? '_' + n : '');
    const up = (n) => (n ? '^{(' + n + ')}' : '');
    const nm1 = (len, i) => (len > 1 ? '_' + i : '');
    const sub = (...ps) => {
      const q = ps.filter((x) => x !== '' && x != null);
      return q.length ? '_{' + q.join(',') + '}' : '';
    };
    const ix = (len, i) => (len > 1 ? String(i) : '');
    const ot = (t) => (d.all ? String(t) : ''); // номер шага времени у выхода: только если ответов несколько
    const mat = (L, r, c) => (i, j, n) => L + (r * c > 1 ? '_' + i + j : '') + sx(n);
    const matT = (L, r, c) => (i, j, n) => L + up(n) + (r * c > 1 ? '_{' + i + j + '}' : '');
    const bf = (L, len) => (len > 1 ? '\\mathbf ' + L : L);
    const o = {
      dm: d,
      x: (t, j) => 'x' + t + nm1(d.nI, j), xT: (t, j) => 'x' + sub(t, ix(d.nI, j)),
      u: mat('u', d.nH, d.nI), uT: matT('u', d.nH, d.nI),
      w: mat('w', d.nH, d.nH), wT: matT('w', d.nH, d.nH),
      b: (i, n) => 'b' + nm1(d.nH, i) + sx(n), bT: (i, n) => 'b' + up(n) + sub(ix(d.nH, i)),
      v: mat('v', d.nO, d.nH), vT: matT('v', d.nO, d.nH),
      c: (i, n) => 'c' + nm1(d.nO, i) + sx(n), cT: (i, n) => 'c' + up(n) + sub(ix(d.nO, i)),
      z: (t, i, n) => 'z' + t + nm1(d.nH, i) + sx(n), zT: (t, i, n) => 'z' + up(n) + sub(t, ix(d.nH, i)),
      h: (t, i, n) => 'h' + t + nm1(d.nH, i) + (t ? sx(n) : ''), hT: (t, i, n) => 'h' + (t ? up(n) : '') + sub(t, ix(d.nH, i)),
      yh: (t, i, n) => 'yh' + ot(t) + nm1(d.nO, i) + sx(n), yhT: (t, i, n) => '\\hat y' + up(n) + sub(ot(t), ix(d.nO, i)),
      y: (t, i) => 'y' + ot(t) + nm1(d.nO, i), yT: (t, i) => 'y' + sub(ot(t), ix(d.nO, i)),
      er: (t, i, n) => 'er' + ot(t) + nm1(d.nO, i) + sx(n), erT: (t, i, n) => o.yhT(t, i, n) + ' - ' + o.yT(t, i),
      L: (n) => 'L' + sx(n), LT: (n) => 'L' + up(n),
      Lt: (t, n) => 'L' + t + sx(n), LtT: (t, n) => 'L' + up(n) + sub(t),
      pho: (t, i, n) => 'pho' + ot(t) + nm1(d.nO, i) + sx(n),
      dO: (t, i, n) => 'dO' + ot(t) + nm1(d.nO, i) + sx(n), dOT: (t, i, n) => '\\delta^{\\circ' + (n ? '(' + n + ')' : '') + '}' + sub(ot(t), ix(d.nO, i)),
      ph: (t, i, n) => 'ph' + t + nm1(d.nH, i) + sx(n),
      d: (t, i, n) => 'd' + t + nm1(d.nH, i) + sx(n), dT: (t, i, n) => '\\delta' + up(n) + sub(t, ix(d.nH, i)),
      gn: (n) => 'gn' + sx(n), gnT: (n) => '\\|\\nabla L' + up(n) + '\\|',
      kc: (n) => 'kc' + sx(n), kcT: (n) => '\\kappa' + up(n),
      g: (name, n) => 'g' + name + sx(n),
      dL: (q, n) => '\\frac{\\partial ' + o.LT(n) + '}{\\partial ' + q + '}',
      // векторы и матрицы целиком; при размере 1 — та же буква, что у числа
      xV: (t) => bf('x', d.nI) + sub(t), zV: (t, n) => bf('z', d.nH) + up(n) + sub(t), hV: (t, n) => bf('h', d.nH) + (t ? up(n) : '') + sub(t),
      oV: (t, n) => (s.out === 'id' ? o.yhV(t, n) : bf('o', d.nO) + up(n) + sub(ot(t))),
      yhV: (t, n) => (d.nO > 1 ? '\\hat{\\mathbf y}' : '\\hat y') + up(n) + sub(ot(t)), yV: (t) => bf('y', d.nO) + sub(ot(t)),
      dV: (t, n) => (d.nH > 1 ? '\\boldsymbol\\delta' : '\\delta') + up(n) + sub(t),
      dOV: (t, n) => (d.nO > 1 ? '\\boldsymbol\\delta' : '\\delta') + '^{\\circ' + (n ? '(' + n + ')' : '') + '}' + sub(ot(t)),
      UM: (n) => (d.nH * d.nI > 1 ? 'U' : 'u') + up(n), WM: (n) => (d.nH > 1 ? 'W' : 'w') + up(n), VM: (n) => (d.nO * d.nH > 1 ? 'V' : 'v') + up(n),
      bV: (n) => bf('b', d.nH) + up(n), cV: (n) => bf('c', d.nO) + up(n),
    };
    const lin = s.out === 'id';
    o.o = (t, i, n) => (lin ? o.yh(t, i, n) : 'o' + ot(t) + nm1(d.nO, i) + sx(n));
    o.oT = (t, i, n) => (lin ? o.yhT(t, i, n) : 'o' + up(n) + sub(ot(t), ix(d.nO, i)));
    return o;
  }
  const PTEX = { relu: (z) => "\\operatorname{ReLU}'(" + z + ')', sig: (z) => "\\sigma'(" + z + ')', tanh: (z) => "\\tanh'(" + z + ')' };
  const ATEX = { relu: (z) => '\\max(0,\\ ' + z + ')', sig: (z) => '\\sigma(' + z + ')', tanh: (z) => '\\tanh(' + z + ')' };
  const ASRC = { relu: (z, vz) => (vz > 0 ? z : '0'), sig: (z) => 'sigma(' + z + ')', tanh: (z) => 'tanh(' + z + ')' };
  const DSRC = { relu: (h, vz) => (vz > 0 ? '1' : '0'), sig: (h) => h + '*(1 - ' + h + ')', tanh: (h) => '1 - ' + h + '^2' };
  const DTEX = { relu: (z) => '[\\,' + z + ' > 0\\,]', sig: (z, h) => h + '(1 - ' + h + ')', tanh: (z, h) => '1 - \\bigl(' + h + '\\bigr)^{2}' };

  /* =================================================================================
   * Лента: шаги решения и поля
   * ================================================================================= */
  function condKeys(s) {
    const d = dims(s);
    const S0 = s.steps;
    const cond = new Set();
    for (let n = 0; n <= S0; n++) {
      for (let t = 1; t <= d.T; t++) cond.add('s' + t + '_' + n);
      ['fo', 'loss'].forEach((k) => cond.add(k + '_' + n));
      if (n < S0 || (S0 === 0 && n === 0)) {
        ['o', 'gv', 'gu'].concat(s.clip > 0 ? ['cl'] : []).forEach((k) => cond.add(k + '_' + n));
        for (let t = 1; t <= d.T; t++) cond.add('b' + t + '_' + n);
      }
      if (n < S0) ['uv', 'uh'].forEach((k) => cond.add(k + '_' + n));
    }
    return cond;
  }

  function build(p, D, U, K) {
    const s = p.rnn;
    const N = names(s);
    const d = N.dm;
    const it = runOf(s, U);
    D.it = it;
    D.N = N;
    const { Q, giv } = K;
    const near0 = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
    const keep = (list, v) => list.filter((q) => K.finite(q.v) && !near0(q.v, v));
    const J = (n) => I(n).map((k) => k + 1);
    for (let t = 1; t <= d.T; t++) J(d.nI).forEach((j) => D.given.push(giv(N.x(t, j), N.xT(t, j), s.x[t - 1][j - 1])));
    J(d.nH).forEach((i) => D.given.push(giv(N.h(0, i, 0), N.hT(0, i, 0), s.h0[i - 1])));
    d.outs.forEach((t) => J(d.nO).forEach((i) => D.given.push(giv(N.y(t, i), N.yT(t, i), yOf(s, t)[i - 1]))));
    s.U.forEach((row, i) => row.forEach((v, j) => D.given.push(giv(N.u(i + 1, j + 1, 0), N.uT(i + 1, j + 1, 0), v))));
    s.W.forEach((row, i) => row.forEach((v, j) => D.given.push(giv(N.w(i + 1, j + 1, 0), N.wT(i + 1, j + 1, 0), v))));
    s.b.forEach((v, i) => D.given.push(giv(N.b(i + 1, 0), N.bT(i + 1, 0), v)));
    s.V.forEach((row, i) => row.forEach((v, j) => D.given.push(giv(N.v(i + 1, j + 1, 0), N.vT(i + 1, j + 1, 0), v))));
    s.c.forEach((v, i) => D.given.push(giv(N.c(i + 1, 0), N.cT(i + 1, 0), v)));
    D.given.push(giv('eta', '\\eta', s.eta));
    if (s.clip > 0) D.given.push(giv('tau', '\\tau', s.clip));
    const cond = condKeys(s);
    const step = (key, type, n, title, fields, extra) => D.steps.push(Object.assign({ key, type, t: n, title: (L) => MC.nnArch.rnn.vecText(title(L), s), fields, extra: !cond.has(key) }, extra || {}));
    const join = (a) => a.join(' + ');

    for (let n = 0; n <= U; n++) {
      const r = it[n];
      const { net, fw } = r;
      // ----- A1. ячейка на каждом шаге времени: z_t, h_t
      for (let t = 1; t <= d.T; t++) {
        const fs = [];
        const zS = {};
        const zX = {};
        J(d.nH).forEach((i) => {
          const zv = fw.z[t][i - 1];
          const hp = fw.h[t - 1];
          const xt = s.x[t - 1];
          const rec = seq(net.W[i - 1].map((w, j) => w * hp[j]));
          const src = join(J(d.nI).map((j) => N.u(i, j, n) + '*' + N.x(t, j)).concat(J(d.nH).map((j) => N.w(i, j, n) + '*' + N.h(t - 1, j, n)), [N.b(i, n)]));
          const tex = join(J(d.nI).map((j) => N.uT(i, j, n) + N.xT(t, j)).concat(J(d.nH).map((j) => N.wT(i, j, n) + N.hT(t - 1, j, n)), [N.bT(i, n)]));
          zS[i] = src;
          zX[i] = tex;
          const recT = seq(net.W.map((row, j) => row[i - 1] * hp[j]));
          const recZ = t > 1 ? seq(net.W[i - 1].map((w, j) => w * fw.z[t - 1][j])) : NaN;
          const rec0 = t > 1 ? seq(net.W[i - 1].map((w, j) => w * s.h0[j])) : NaN;
          const xPrev = t > 1 ? seq(net.U[i - 1].map((u, j) => u * (s.x[t - 2][j] - xt[j]))) : NaN;
          fs.push(Q(N.z(t, i, n), N.zT(t, i, n), zv, {
            role: 'cz', help: 'rz', guided: true, src, tex, at: { t, i: i - 1 },
            wrongs: keep([{ v: zv - rec, why: 'rnNoRec' }, { v: zv - net.b[i - 1], why: 'noBias' }, { v: zv - rec + recZ, why: 'rnZprev' },
              { v: d.nH > 1 ? zv - rec + recT : NaN, why: 'rnWrow' }, { v: zv - rec + rec0, why: 'rnH0' }, { v: zv + xPrev, why: 'rnXprev' }], zv),
          }));
        });
        J(d.nH).forEach((i) => {
          const zv = fw.z[t][i - 1];
          const hv = fw.h[t][i - 1];
          const rec = seq(net.W[i - 1].map((w, j) => w * fw.h[t - 1][j]));
          fs.push(Q(N.h(t, i, n), N.hT(t, i, n), hv, {
            role: 'ca', help: 'rh', src: ASRC[s.act](N.z(t, i, n), zv), srcFree: ASRC[s.act](zS[i], zv), tex: ATEX[s.act](N.zT(t, i, n)), texFree: ATEX[s.act](zX[i]), at: { t, i: i - 1 },
            wrongs: keep([{ v: zv, why: 'noAct' }, { v: ACTF[s.act](zv - rec), why: 'rnNoRec' }, { v: ACTF[s.act](zv - net.b[i - 1]), why: 'noBias' }], hv),
          }));
        });
        step('s' + t + '_' + n, 'rnn.cell', n, (L) => L.rn.cell(t, n), fs, { stage: 'h', time: t });
      }
      // ----- A2. ответы сети
      const of = [];
      for (const t of d.outs) {
        J(d.nO).forEach((i) => {
          const ov = fw.o[t][i - 1];
          const hz = seq(net.V[i - 1].map((v, j) => v * fw.z[t][j])) + net.c[i - 1];
          of.push(Q(N.o(t, i, n), N.oT(t, i, n), ov, {
            role: 'fo', help: 'ro', src: join(J(d.nH).map((j) => N.v(i, j, n) + '*' + N.h(t, j, n)).concat([N.c(i, n)])), tex: join(J(d.nH).map((j) => N.vT(i, j, n) + N.hT(t, j, n)).concat([N.cT(i, n)])),
            wrongs: keep([{ v: ov - net.c[i - 1], why: 'noBias' }, { v: hz, why: 'rnZout' }], ov), at: { t, i: i - 1 },
          }));
        });
        if (s.out !== 'id') {
          J(d.nO).forEach((i) => {
            const soft = s.out === 'softmax';
            const src = soft ? 'exp(' + N.o(t, i, n) + ')/(' + join(J(d.nO).map((k) => 'exp(' + N.o(t, k, n) + ')')) + ')' : 'sigma(' + N.o(t, i, n) + ')';
            const tex = soft ? '\\frac{e^{' + N.oT(t, i, n) + '}}{' + join(J(d.nO).map((k) => 'e^{' + N.oT(t, k, n) + '}')) + '}' : '\\sigma(' + N.oT(t, i, n) + ')';
            of.push(Q(N.yh(t, i, n), N.yhT(t, i, n), fw.yh[t][i - 1], { role: soft ? 'p' : 'a', help: 'ryh', src, tex, wrongs: keep([{ v: fw.o[t][i - 1], why: 'noAct' }], fw.yh[t][i - 1]), at: { t, i: i - 1 } }));
          });
        }
      }
      step('fo_' + n, 'rnn.out', n, (L) => L.rn.out(n, d.all), of, { stage: 'o' });
      // ----- B. ошибки и потери
      const lf = [];
      const parts = [];
      for (const t of d.outs) {
        const y = yOf(s, t);
        const yh = fw.yh[t];
        let src;
        let srcF;
        let tex;
        if (s.loss === 'mse') {
          J(d.nO).forEach((i) => {
            const v = yh[i - 1] - y[i - 1];
            lf.push(Q(N.er(t, i, n), N.erT(t, i, n), v, { role: 'err', help: 'err', guided: true, src: N.yh(t, i, n) + ' - ' + N.y(t, i), tex: N.erT(t, i, n), wrongs: keep([{ v: -v, why: 'order' }], v), at: { t, i: i - 1 } }));
          });
          src = '1/2*(' + join(J(d.nO).map((k) => N.er(t, k, n) + '^2')) + ')';
          srcF = '1/2*(' + join(J(d.nO).map((k) => '(' + N.yh(t, k, n) + ' - ' + N.y(t, k) + ')^2')) + ')';
          tex = d.nO > 1 ? '\\tfrac12\\bigl(' + join(J(d.nO).map((k) => '(' + N.erT(t, k, n) + ')^{2}')) + '\\bigr)' : '\\tfrac12(' + N.erT(t, 1, n) + ')^{2}';
        } else if (s.loss === 'bce') {
          src = srcF = '-(' + join(J(d.nO).map((k) => N.y(t, k) + '*ln(' + N.yh(t, k, n) + ') + (1 - ' + N.y(t, k) + ')*ln(1 - ' + N.yh(t, k, n) + ')')) + ')';
          tex = '-\\bigl(' + join(J(d.nO).map((k) => N.yT(t, k) + '\\ln ' + N.yhT(t, k, n) + ' + (1 - ' + N.yT(t, k) + ')\\ln(1 - ' + N.yhT(t, k, n) + ')')) + '\\bigr)';
        } else {
          src = srcF = '-(' + join(J(d.nO).map((k) => N.y(t, k) + '*ln(' + N.yh(t, k, n) + ')')) + ')';
          tex = '-\\bigl(' + join(J(d.nO).map((k) => N.yT(t, k) + '\\ln ' + N.yhT(t, k, n))) + '\\bigr)';
        }
        parts.push({ t, src, srcF, tex });
        if (d.all) lf.push(Q(N.Lt(t, n), N.LtT(t, n), r.Lt[t], { role: 'loss', help: 'rlt', src, srcFree: srcF, tex, wrongs: keep(s.loss === 'mse' ? [{ v: 2 * r.Lt[t], why: 'half' }] : [], r.Lt[t]), at: { t } }));
      }
      if (d.all) {
        lf.push(Q(N.L(n), N.LT(n), r.L, { role: 'loss', help: 'rloss', src: join(d.outs.map((t) => N.Lt(t, n))), tex: join(d.outs.map((t) => N.LtT(t, n))), wrongs: keep([{ v: r.L / d.T, why: 'rnLmean' }, { v: r.Lt[d.T], why: 'rnLlast' }], r.L) }));
      } else {
        lf.push(Q(N.L(n), N.LT(n), r.L, { role: 'loss', help: 'rloss', src: parts[0].src, srcFree: parts[0].srcF, tex: parts[0].tex, wrongs: keep(s.loss === 'mse' ? [{ v: 2 * r.L, why: 'half' }] : [], r.L) }));
      }
      step('loss_' + n, 'rnn.loss', n, (L) => L.rn.loss(n), lf, { stage: 'L' });
      if (n === U && !(s.steps === 0 && n === 0)) break;
      const bw = r.bw;
      // ----- C1. ошибки выходов δ°_t
      const ofs = [];
      for (const t of d.outs) {
        const y = yOf(s, t);
        const yh = fw.yh[t];
        J(d.nO).forEach((i) => {
          if (!bw.simple) {
            ofs.push(Q(N.pho(t, i, n), "\\sigma'(" + N.oT(t, i, n) + ')', bw.phiO[t][i - 1], {
              role: 'phi', help: 'rphi', guided: true, src: N.yh(t, i, n) + '*(1 - ' + N.yh(t, i, n) + ')', tex: N.yhT(t, i, n) + '(1 - ' + N.yhT(t, i, n) + ')', wrongs: keep([{ v: yh[i - 1], why: 'sigSelf' }], bw.phiO[t][i - 1]),
            }));
          }
          const v = bw.dO[t][i - 1];
          const diff = N.yh(t, i, n) + ' - ' + N.y(t, i);
          const diffT = N.erT(t, i, n);
          const q = { role: 'delta', help: 'rdo', at: { t, i: i - 1 } };
          if (bw.simple) Object.assign(q, { src: s.loss === 'mse' ? N.er(t, i, n) : diff, srcFree: diff, tex: diffT, wrongs: keep([{ v: -v, why: 'order' }, { v: s.loss === 'ce' && y[i - 1] ? yh[i - 1] : NaN, why: 'pMinus' }], v) });
          else {
            Object.assign(q, {
              src: N.er(t, i, n) + '*' + N.pho(t, i, n), srcFree: '(' + diff + ')*' + N.yh(t, i, n) + '*(1 - ' + N.yh(t, i, n) + ')',
              tex: '(' + diffT + ")\\,\\sigma'(" + N.oT(t, i, n) + ')', texFree: '(' + diffT + ')\\cdot ' + N.yhT(t, i, n) + '(1 - ' + N.yhT(t, i, n) + ')',
              wrongs: keep([{ v: yh[i - 1] - y[i - 1], why: 'noPhi' }], v),
            });
          }
          ofs.push(Q(N.dO(t, i, n), N.dOT(t, i, n), v, q));
        });
      }
      step('o_' + n, 'rnn.dout', n, (L) => L.rn.dout(n), ofs, { stage: 'o' });
      // ----- C2. градиенты V и c: сумма по шагам с ответом
      const gv = [];
      J(d.nO).forEach((i) => J(d.nH).forEach((j) => {
        const v = bw.gV[i - 1][j - 1];
        const last = bw.cV[d.T][i - 1][j - 1];
        gv.push(Q(N.g(N.v(i, j), n), N.dL(N.vT(i, j, 0), n), v, {
          role: 'gw', help: 'rgv', src: join(d.outs.map((t) => N.dO(t, i, n) + '*' + N.h(t, j, n))), tex: join(d.outs.map((t) => N.dOT(t, i, n) + N.hT(t, j, n))),
          wrongs: keep([{ v: last, why: 'rnLastOnly' }, { v: v / d.outs.length, why: 'rnMean' }, { v: bw.gc[i - 1], why: 'gwNoX' }], v), at: { i: i - 1, j: j - 1 },
        }));
      }));
      J(d.nO).forEach((i) => {
        const v = bw.gc[i - 1];
        gv.push(Q(N.g(N.c(i), n), N.dL(N.cT(i, 0), n), v, {
          role: 'gb', help: 'rgc', src: join(d.outs.map((t) => N.dO(t, i, n))), tex: join(d.outs.map((t) => N.dOT(t, i, n))), wrongs: keep([{ v: bw.cc[d.T][i - 1], why: 'rnLastOnly' }, { v: v / d.outs.length, why: 'rnMean' }], v), at: { i: i - 1 },
        }));
      });
      step('gv_' + n, 'rnn.gv', n, (L) => L.rn.gv(n), gv, { stage: 'o' });
      // ----- C3. назад во времени: ∂L/∂h_t и δ_t, t = T … 1
      for (let t = d.T; t >= 1; t--) {
        const bf = [];
        const hasO = !!bw.fromOut[t];
        const hasN = !!bw.fromNext[t];
        const ghS = {};
        const ghX = {};
        J(d.nH).forEach((j) => {
          const g = bw.gh[t][j - 1];
          const ps = [].concat(hasO ? J(d.nO).map((i) => N.v(i, j, n) + '*' + N.dO(t, i, n)) : [], hasN ? J(d.nH).map((i) => N.w(i, j, n) + '*' + N.d(t + 1, i, n)) : []);
          const px = [].concat(hasO ? J(d.nO).map((i) => N.vT(i, j, n) + N.dOT(t, i, n)) : [], hasN ? J(d.nH).map((i) => N.wT(i, j, n) + N.dT(t + 1, i, n)) : []);
          ghS[j] = join(ps);
          ghX[j] = join(px);
          const wr = [];
          if (hasO && hasN) wr.push({ v: bw.fromOut[t][j - 1], why: 'rnNoFuture' }, { v: bw.fromNext[t][j - 1], why: 'rnNoOut' });
          if (hasN && d.nH > 1) wr.push({ v: (hasO ? bw.fromOut[t][j - 1] : 0) + seq(net.W[j - 1].map((w, k) => w * bw.dz[t + 1][k])), why: 'rnNoT' });
          if (hasN) wr.push({ v: (hasO ? bw.fromOut[t][j - 1] : 0) + seq(net.W.map((row, k) => row[j - 1] * bw.gh[t + 1][k])), why: 'rnGhNext' });
          bf.push(Q('gh' + t + (d.nH > 1 ? '_' + j : '') + (n ? '_' + n : ''), N.dL(N.hT(t, j, 0), n), g, { role: 'back', help: 'rgh', guided: true, src: ghS[j], tex: ghX[j], wrongs: keep(wr, g), at: { t, i: j - 1 } }));
        });
        J(d.nH).forEach((i) => {
          const zv = fw.z[t][i - 1];
          const hv = fw.h[t][i - 1];
          const ph = bw.phi[t][i - 1];
          const wr = s.act === 'relu' ? [] : [{ v: ACTD[s.act](hv, ACTF[s.act](hv)), why: 'phiOfA' }, { v: hv, why: s.act === 'sig' ? 'sigSelf' : 'tanhSelf' }, { v: t < d.T ? bw.phi[t + 1][i - 1] : NaN, why: 'rnPhiT' }];
          bf.push(Q(N.ph(t, i, n), PTEX[s.act](N.zT(t, i, n)), ph, { role: 'phi', help: 'rphi', guided: true, src: DSRC[s.act](N.h(t, i, n), zv), tex: DTEX[s.act](N.zT(t, i, n), N.hT(t, i, n)), wrongs: keep(wr, ph), at: { t, i: i - 1 } }));
        });
        J(d.nH).forEach((i) => {
          const v = bw.dz[t][i - 1];
          const ph = bw.phi[t][i - 1];
          const ghn = 'gh' + t + (d.nH > 1 ? '_' + i : '') + (n ? '_' + n : '');
          const wr = [{ v: bw.gh[t][i - 1], why: 'noPhi' }];
          if (hasO && hasN) wr.push({ v: bw.fromOut[t][i - 1] * ph, why: 'rnNoFuture' }, { v: bw.fromNext[t][i - 1] * ph, why: 'rnNoOut' });
          bf.push(Q(N.d(t, i, n), N.dT(t, i, n), v, {
            role: 'delta', help: 'rdz', src: ghn + '*' + N.ph(t, i, n), srcFree: '(' + ghS[i] + ')*(' + DSRC[s.act](N.h(t, i, n), fw.z[t][i - 1]) + ')',
            tex: N.dL(N.hT(t, i, 0), n) + '\\,' + PTEX[s.act](N.zT(t, i, n)), texFree: '\\bigl(' + ghX[i] + '\\bigr)\\cdot ' + (s.act === 'relu' ? PTEX.relu(N.zT(t, i, n)) : '\\bigl(' + DTEX[s.act](N.zT(t, i, n), N.hT(t, i, n)) + '\\bigr)'),
            wrongs: keep(wr, v), at: { t, i: i - 1 },
          }));
        });
        step('b' + t + '_' + n, 'rnn.bptt', n, (L) => L.rn.bptt(t, d.T, n), bf, { stage: 'h', time: t });
      }
      // ----- C4. градиенты общих параметров ячейки: сумма по всем шагам времени
      const gu = [];
      const times = J(d.T);
      const shared = (name, lhs, v, cs, srcs, texs, help, role, more, at) => gu.push(Q(name, lhs, v, { role, help, src: join(srcs), tex: join(texs), wrongs: keep([{ v: cs[cs.length - 1], why: 'rnLastOnly' }, { v: v / d.T, why: 'rnMean' }].concat(more), v), at }));
      J(d.nH).forEach((i) => J(d.nI).forEach((j) => shared(N.g(N.u(i, j), n), N.dL(N.uT(i, j, 0), n), bw.gU[i - 1][j - 1], times.map((t) => bw.cU[t][i - 1][j - 1]),
        times.map((t) => N.d(t, i, n) + '*' + N.x(t, j)), times.map((t) => N.dT(t, i, n) + N.xT(t, j)), 'rgu', 'gw', [{ v: bw.gb[i - 1], why: 'gwNoX' }], { m: 'u', i: i - 1, j: j - 1 })));
      J(d.nH).forEach((i) => J(d.nH).forEach((j) => shared(N.g(N.w(i, j), n), N.dL(N.wT(i, j, 0), n), bw.gW[i - 1][j - 1], times.map((t) => bw.cW[t][i - 1][j - 1]),
        times.map((t) => N.d(t, i, n) + '*' + N.h(t - 1, j, n)), times.map((t) => N.dT(t, i, n) + N.hT(t - 1, j, n)), 'rgw', 'gw',
        [{ v: seq(times.map((t) => bw.dz[t][i - 1] * fw.h[t][j - 1])), why: 'rnHt' }, { v: bw.gb[i - 1], why: 'gwNoX' }, { v: d.nH > 1 ? bw.gW[j - 1][i - 1] : NaN, why: 'transpose' }], { m: 'w', i: i - 1, j: j - 1 })));
      J(d.nH).forEach((i) => shared(N.g(N.b(i), n), N.dL(N.bT(i, 0), n), bw.gb[i - 1], times.map((t) => bw.cb[t][i - 1]), times.map((t) => N.d(t, i, n)), times.map((t) => N.dT(t, i, n)), 'rgb', 'gb', [], { m: 'b', i: i - 1 }));
      step('gu_' + n, 'rnn.gu', n, (L) => L.rn.gu(n), gu, { stage: 'p' });
      // ----- C5. обрезка градиента по норме
      const allG = [].concat(J(d.nH).flatMap((i) => J(d.nI).map((j) => [N.g(N.u(i, j), n), N.uT(i, j, 0), bw.gU[i - 1][j - 1]])), J(d.nH).flatMap((i) => J(d.nH).map((j) => [N.g(N.w(i, j), n), N.wT(i, j, 0), bw.gW[i - 1][j - 1]])),
        J(d.nH).map((i) => [N.g(N.b(i), n), N.bT(i, 0), bw.gb[i - 1]]), J(d.nO).flatMap((i) => J(d.nH).map((j) => [N.g(N.v(i, j), n), N.vT(i, j, 0), bw.gV[i - 1][j - 1]])), J(d.nO).map((i) => [N.g(N.c(i), n), N.cT(i, 0), bw.gc[i - 1]]));
      if (s.clip > 0) {
        const cut = bw.norm > s.clip;
        step('cl_' + n, 'rnn.clip', n, (L) => L.rn.clip(n), [
          Q(N.gn(n), N.gnT(n), bw.norm, { role: 'norm', help: 'rgn', src: 'sqrt(' + join(allG.map((q) => q[0] + '^2')) + ')', tex: '\\sqrt{\\textstyle\\sum_\\theta\\bigl(\\frac{\\partial L}{\\partial \\theta}\\bigr)^{2}}', wrongs: keep([{ v: bw.norm ** 2, why: 'rnNoSqrt' }, { v: seq(allG.map((q) => Math.abs(q[2]))), why: 'rnAbsSum' }], bw.norm) }),
          Q(N.kc(n), N.kcT(n), bw.kap, { role: 'kap', help: 'rkc', src: cut ? 'tau/' + N.gn(n) : '1', tex: '\\min\\Bigl(1,\\ \\frac{\\tau}{' + N.gnT(n) + '}\\Bigr)', wrongs: keep([{ v: bw.norm / s.clip, why: 'rnKapInv' }, { v: 1, why: 'rnKapOne' }, { v: s.clip / bw.norm, why: 'rnKapUp' }, { v: s.clip, why: 'rnKapTau' }], bw.kap) }),
        ], { stage: 'p' });
      }
      if (n === U) break;
      // ----- D. обновление: выходной слой, затем ячейка; сдвиг со своим знаком
      const nx = it[n + 1].net;
      const cl = s.clip > 0;
      const upQ = (name, lhs, old, oldT, gName, gTex, v, ov, gvv, at) => Q(name, lhs, v, {
        role: 'new', help: 'newAll', src: old + ' + (-eta*' + (cl ? N.kc(n) + '*' : '') + gName + ')', tex: oldT + ' + \\bigl(-\\eta\\,' + (cl ? N.kcT(n) + '\\,' : '') + gTex + '\\bigr)',
        wrongs: keep([{ v: ov + s.eta * bw.kap * gvv, why: 'upHill' }, { v: ov - bw.kap * gvv, why: 'noEta' }, { v: -s.eta * bw.kap * gvv, why: 'shiftOnly' }, { v: cl ? ov - s.eta * gvv : NaN, why: 'rnNoClip' }], v), at,
      });
      const upM = (out, nm, nmT, M, G, M1, m) => M.forEach((row, i) => row.forEach((q, j) => out.push(upQ(nm(i + 1, j + 1, n + 1), nmT(i + 1, j + 1, n + 1), nm(i + 1, j + 1, n), nmT(i + 1, j + 1, n), N.g(nm(i + 1, j + 1), n), N.dL(nmT(i + 1, j + 1, 0), n), M1[i][j], q, G[i][j], { m, i, j }))));
      const upV = (out, nm, nmT, v, g, v1, m) => v.forEach((q, i) => out.push(upQ(nm(i + 1, n + 1), nmT(i + 1, n + 1), nm(i + 1, n), nmT(i + 1, n), N.g(nm(i + 1), n), N.dL(nmT(i + 1, 0), n), v1[i], q, g[i], { m, i })));
      const uv = [];
      upM(uv, N.v, N.vT, net.V, bw.gV, nx.V, 'v');
      upV(uv, N.c, N.cT, net.c, bw.gc, nx.c, 'c');
      step('uv_' + n, 'rnn.upv', n, (L) => L.rn.upv(n), uv, { stage: 'p' });
      const uh = [];
      upM(uh, N.u, N.uT, net.U, bw.gU, nx.U, 'u');
      upM(uh, N.w, N.wT, net.W, bw.gW, nx.W, 'w');
      upV(uh, N.b, N.bT, net.b, bw.gb, nx.b, 'b');
      step('uh_' + n, 'rnn.uph', n, (L) => L.rn.uph(n), uh, { stage: 'p' });
    }
  }

  /** Короткая запись устройства: T = 3 · 2 → 2 (tanh) → 1. */
  function archShort(s) {
    const d = dims(s);
    return 'T = ' + d.T + ' · ' + d.nI + ' → ' + d.nH + ' (' + (s.act === 'sig' ? 'σ' : s.act === 'relu' ? 'ReLU' : 'tanh') + ') → ' + d.nO + (s.out === 'softmax' ? ' softmax' : s.out === 'sig' ? ' σ' : '') + (d.all ? ' ×' + d.T : '');
  }

  /* =================================================================================
   * Проверка условия (от ИИ, из набора, из конструктора «Своя сеть»)
   * ================================================================================= */
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(isNum);
  const isM = (g, r, c) => Array.isArray(g) && g.length === r && g.every((row) => nums(row, c));
  /** Нормализованная сеть или null (без вычислений). */
  function readSpec(q) {
    if (!q || !Array.isArray(q.x) || !Array.isArray(q.x[0]) || !Array.isArray(q.W) || !Array.isArray(q.V)) return null;
    const T = q.x.length;
    const nI = q.x[0].length;
    const nH = q.W.length;
    const nO = q.V.length;
    if (T < LIM.T[0] || T > LIM.T[1] || nI < 1 || nI > LIM.nI || nH < 1 || nH > LIM.nH || nO < 1 || nO > LIM.nO) return null;
    if (!isM(q.x, T, nI) || !isM(q.U, nH, nI) || !isM(q.W, nH, nH) || !nums(q.b, nH) || !isM(q.V, nO, nH) || !nums(q.c, nO)) return null;
    const h0 = Array.isArray(q.h0) && q.h0.length ? q.h0 : new Array(nH).fill(0);
    if (!nums(h0, nH)) return null;
    if (nH * nI + nH * nH + nH + nO * nH + nO > LIM.par) return null;
    const act = String(q.act);
    const out = String(q.out);
    const loss = String(q.loss);
    const mode = String(q.mode || 'last');
    if (!ACTS.includes(act) || !OUTS.includes(out) || !LOSSES.includes(loss) || !YMODES.includes(mode)) return null;
    if (!isM(q.y, mode === 'all' ? T : 1, nO)) return null;
    const rows = q.y;
    if (out === 'softmax' && (loss !== 'ce' || nO < 2)) return null;
    if (loss === 'ce' && (out !== 'softmax' || !rows.every((r) => r.every((v) => v === 0 || v === 1) && seq(r) === 1))) return null;
    if (loss === 'bce' && (out !== 'sig' || !rows.every((r) => r.every((v) => v >= 0 && v <= 1)))) return null;
    const eta = Number(q.eta);
    const steps = Math.round(Number(q.steps));
    const clip = Number(q.clip || 0);
    if (!(eta > 0 && eta <= 10) || !(steps >= 0 && steps <= 2) || !(clip >= 0 && clip <= 100)) return null;
    const spec = { x: clone(q.x), h0: h0.slice(), U: clone(q.U), W: clone(q.W), b: q.b.slice(), V: clone(q.V), c: q.c.slice(), act, out, loss, mode, y: clone(rows), clip, eta, steps };
    const lab = q.labels;
    const str = (a, k) => (Array.isArray(a) ? a.slice(0, k).map((x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 24)) : []);
    if (lab && typeof lab === 'object') {
      const lx = str(lab.x, T);
      const ly = str(lab.y, nO);
      if (lx.some(Boolean) || ly.some(Boolean)) spec.labels = { x: lx, y: ly };
    }
    return spec;
  }
  /** Ошибки численного устройства: излом ReLU, переполнение, ответ, неотличимый от 0 или 1. */
  function numErrors(spec, U) {
    const it = run(spec, U);
    const errs = [];
    const flat = (g) => [].concat(...g.filter(Boolean));
    if (spec.act === 'relu' && it.some((r) => flat(r.fw.z).some((v) => Math.abs(v) < 1e-9))) errs.push('kink');
    const all = [];
    it.forEach((r) => all.push(r.L, r.bw.norm, ...flat(r.fw.z), ...flat(r.fw.o), ...flat(r.bw.dz), ...flat(r.net.U), ...flat(r.net.W), ...flat(r.net.V)));
    if (!all.every((v) => isNum(v) && Math.abs(v) < BIG)) errs.push('blow');
    if (spec.loss !== 'mse' && it.some((r) => flat(r.fw.yh).some((v) => v <= 1e-12 || v >= 1 - 1e-12))) errs.push('blow');
    return [...new Set(errs)];
  }

  MC.nnArch = MC.nnArch || {};
  MC.nnArch.rnn = {
    kind: KIND, ACTS, OUTS, LOSSES, YMODES, LIM, ACTF, ACTD, PTEX, ATEX, DTEX,
    dims, netOf, yOf, forward, lossOf, lossAll, backward, run, runOf, names, condKeys, readSpec, numErrors, archShort, build,
  };
})(typeof window !== 'undefined' ? window : globalThis);
