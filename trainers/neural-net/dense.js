/* =====================================================================================
 * Тренажёр «Нейронная сеть», архитектура Dense (полносвязная сеть): чистая логика без DOM — MC.nnArch.dense.
 *
 * Архитектура — плагин ядра тренажёров (MC.bpTrainer.make, trainers/backprop/bp.js): ядро даёт ленту величин,
 * проверку ответов, выражения через имена, подсказки, контрольную, печать и хранение, а плагин — саму сеть:
 *   run(spec, U)    — движок: прямой проход, потери, обратный проход и шаг спуска, U итераций;
 *   build(p, D, U)  — лента: шаги решения и их поля (каждое число задачи — величина с именем, TeX, формулой);
 *   sheet(p, lang, t) — полная расшифровка одного шага обучения на «листе»: блоки A–E (прямой проход, ошибка,
 *                     обратный проход, обновление весов, проверка повторным прямым проходом), пронумерованные пункты,
 *                     у каждого — запись матрицами и поэлементно, числа подставлены; пункт знает свои шаги ленты;
 *   graph(p, t, phase) — данные рисунка сети: узлы и рёбра с числами прямого прохода, обратного и обновления.
 * Новая архитектура (свёрточная, рекуррентная…) — такой же плагин рядом: MC.nnArch.<имя> и строка в nn.js.
 *
 * Сеть: sizes = [n₀, n₁, …, n_L] (1–3 слоя, до 4 нейронов), у слоя l матрица W^{[l]} (n_l × n_{l−1}), сдвиг b^{[l]}
 * и активация φ^{[l]} ∈ {id, relu, sig, tanh}, у выхода ещё softmax. Потери: mse — ½Σ(ŷ − y)², bce — перекрёстная
 * энтропия с сигмоидой, ce — перекрёстная энтропия с softmax. Обозначения — как в курсе Эндрю Ына: z^{[l]}, a^{[l]},
 * δ^{[l]} = ∂L/∂z^{[l]}; номер шага обучения — ^{(t)}. Проверка — tests/js/nntrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const KIND = 'dense';
  const ACTS = ['id', 'relu', 'sig', 'tanh'];
  const OUT_ACTS = ['id', 'relu', 'sig', 'tanh', 'softmax'];
  const LOSSES = ['mse', 'bce', 'ce'];
  const MAX_LAYERS = 3;
  const MAX_N = 4;
  const MAX_W = 24;
  const BIG = 1e9;

  /* =================================================================================
   * Движок
   * ================================================================================= */
  const sigm = (u) => 1 / (1 + Math.exp(-u));
  const ACTF = { id: (z) => z, relu: (z) => (z > 0 ? z : 0), sig: sigm, tanh: Math.tanh };
  /** φ'(z) через z и уже посчитанное a. */
  const ACTD = { id: () => 1, relu: (z) => (z > 0 ? 1 : 0), sig: (z, a) => a * (1 - a), tanh: (z, a) => 1 - a * a };
  const seq = (arr) => arr.reduce((s, v) => s + v, 0);
  const clone = (net) => ({ W: net.W.map((M) => M.map((r) => r.slice())), b: net.b.map((v) => v.slice()), acts: net.acts.slice() });
  const netOf = (spec) => clone({ W: spec.W, b: spec.b, acts: spec.acts });

  /** Прямой проход: a[0] = x, z[l] = W^{[l]} a[l−1] + b^{[l]}, a[l] = φ(z[l]). z[0] = null. */
  function forward(net, x) {
    const a = [x.slice()];
    const z = [null];
    net.W.forEach((M, k) => {
      const prev = a[k];
      const zl = M.map((row, i) => seq(row.map((w, j) => w * prev[j])) + net.b[k][i]);
      const act = net.acts[k];
      let al;
      if (act === 'softmax') {
        const ex = zl.map(Math.exp);
        const s = seq(ex);
        al = ex.map((v) => v / s);
      } else al = zl.map(ACTF[act]);
      z.push(zl);
      a.push(al);
    });
    return { z, a };
  }
  /** Потери по выходу ŷ и ответу y. */
  function lossOf(loss, yh, y) {
    if (loss === 'bce') return -seq(yh.map((a, i) => (y[i] ? y[i] * Math.log(a) : 0) + (1 - y[i] ? (1 - y[i]) * Math.log(1 - a) : 0)));
    if (loss === 'ce') return -seq(yh.map((p, i) => (y[i] ? y[i] * Math.log(p) : 0)));
    return 0.5 * seq(yh.map((a, i) => (a - y[i]) ** 2));
  }
  /**
   * Обратный проход: ga — ∂L/∂ŷ, phi[l] — φ'(z^{[l]}), back[l] — (W^{[l+1]})ᵀδ^{[l+1]}, delta[l] — δ^{[l]},
   * dW[l−1], db[l−1] — градиенты слоя l. δ выхода: ce с softmax и bce с сигмоидой — ŷ − y, иначе ∂L/∂ŷ ⊙ φ'(z).
   */
  function backward(net, fw, y, loss) {
    const Ln = net.W.length;
    const yh = fw.a[Ln];
    const ga = yh.map((a, i) => (loss === 'bce' ? (a - y[i]) / (a * (1 - a)) : loss === 'ce' ? (y[i] ? -y[i] / a : 0) : a - y[i]));
    const phi = [null];
    for (let l = 1; l <= Ln; l++) phi.push(net.acts[l - 1] === 'softmax' ? null : fw.z[l].map((zv, i) => ACTD[net.acts[l - 1]](zv, fw.a[l][i])));
    const delta = new Array(Ln + 1).fill(null);
    const back = new Array(Ln + 1).fill(null);
    const simple = loss === 'ce' || (loss === 'bce' && net.acts[Ln - 1] === 'sig');
    delta[Ln] = simple ? yh.map((a, i) => a - y[i]) : ga.map((g, i) => g * phi[Ln][i]);
    for (let l = Ln - 1; l >= 1; l--) {
      const M = net.W[l];
      back[l] = fw.a[l].map((_, j) => seq(M.map((row, i) => row[j] * delta[l + 1][i])));
      delta[l] = back[l].map((v, j) => v * phi[l][j]);
    }
    const dW = [];
    const db = [];
    for (let l = 1; l <= Ln; l++) {
      dW.push(delta[l].map((d) => fw.a[l - 1].map((av) => d * av)));
      db.push(delta[l].slice());
    }
    return { ga, phi, delta, back, dW, db, simple };
  }
  /** Итерации обучения: [{t, net, fw, L, bw}], t = 0…U; шаг: θ ← θ + (−η·∂L/∂θ). */
  function run(spec, U) {
    const net = netOf(spec);
    const it = [];
    for (let t = 0; t <= U; t++) {
      const fw = forward(net, spec.x);
      const L = lossOf(spec.loss, fw.a[fw.a.length - 1], spec.y);
      const bw = backward(net, fw, spec.y, spec.loss);
      it.push({ t, net: clone(net), fw, L, bw });
      net.W.forEach((M, k) => M.forEach((row, i) => row.forEach((_, j) => (row[j] = row[j] + -spec.eta * bw.dW[k][i][j]))));
      net.b.forEach((v, k) => v.forEach((_, i) => (v[i] = v[i] + -spec.eta * bw.db[k][i])));
    }
    return it;
  }
  const RUNS = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** Итерации задачи (с кэшем по объекту условия): нужно не меньше U + 1. */
  function runOf(spec, U) {
    const c = RUNS && RUNS.get(spec);
    if (c && c.length > U) return c;
    const it = run(spec, U);
    if (RUNS) RUNS.set(spec, it);
    return it;
  }

  /* =================================================================================
   * Обозначения: имена величин (для выражений) и TeX
   * ================================================================================= */
  const sx = (t) => (t ? '_' + t : '');
  const ts = (t) => (t ? '^{(' + t + ')}' : '');
  const ls = (l, t) => '^{[' + l + ']' + (t ? '(' + t + ')' : '') + '}';
  /** Обозначения задачи: имена и TeX всех величин (зависят от размеров и активаций). */
  function names(spec) {
    const Ln = spec.sizes.length - 1;
    const n0 = spec.sizes[0];
    const nL = spec.sizes[Ln];
    const act = (l) => spec.acts[l - 1];
    const lin = (l) => act(l) === 'id';
    const o = {
      Ln, n0, nL,
      x: (j) => 'x' + j, xT: (j) => (n0 > 1 ? 'x_{' + j + '}' : 'x'),
      y: (i) => 'y' + i, yT: (i) => (nL > 1 ? 'y_{' + i + '}' : 'y'),
      yh: (i, t) => '\\hat y' + ts(t) + (nL > 1 ? '_{' + i + '}' : ''),
      W: (l, i, j, t) => 'W' + l + '_' + i + j + sx(t), WT: (l, i, j, t) => 'W' + ls(l, t) + '_{' + i + j + '}',
      b: (l, i, t) => 'b' + l + '_' + i + sx(t), bT: (l, i, t) => 'b' + ls(l, t) + '_{' + i + '}',
      // у линейного слоя z и a совпадают: одна величина; у выхода она — ŷ
      z: (l, i, t) => (lin(l) && l === Ln ? 'a' : 'z') + l + '_' + i + sx(t),
      zT: (l, i, t) => (lin(l) && l === Ln ? o.yh(i, t) : 'z' + ls(l, t) + '_{' + i + '}'),
      a: (l, i, t) => (l === 0 ? o.x(i) : lin(l) ? o.z(l, i, t) : 'a' + l + '_' + i + sx(t)),
      aT: (l, i, t) => (l === 0 ? o.xT(i) : l === Ln ? o.yh(i, t) : lin(l) ? o.zT(l, i, t) : 'a' + ls(l, t) + '_{' + i + '}'),
      er: (i, t) => 'er' + i + sx(t), erT: (i, t) => o.yh(i, t) + ' - ' + o.yT(i),
      L: (t) => 'L' + sx(t), LT: (t) => 'L' + ts(t),
      ph: (l, i, t) => 'ph' + l + '_' + i + sx(t),
      d: (l, i, t) => 'd' + l + '_' + i + sx(t), dT: (l, i, t) => '\\delta' + ls(l, t) + '_{' + i + '}',
      bk: (l, i, t) => 'bk' + l + '_' + i + sx(t), bkT: (l, i, t) => '\\bigl((W' + ls(l + 1, t) + ')^{\\mathsf T}\\delta' + ls(l + 1, t) + '\\bigr)_{' + i + '}',
      gW: (l, i, j, t) => 'gW' + l + '_' + i + j + sx(t), gb: (l, i, t) => 'gb' + l + '_' + i + sx(t),
      dL: (x, t) => '\\frac{\\partial ' + o.LT(t) + '}{\\partial ' + x + '}',
      // вектор/матрица слоя целиком
      zV: (l, t) => (lin(l) && l === Ln ? '\\hat{\\mathbf y}' + ts(t) : '\\mathbf z' + ls(l, t)),
      aV: (l, t) => (l === 0 ? '\\mathbf x' : l === Ln ? '\\hat{\\mathbf y}' + ts(t) : '\\mathbf a' + ls(l, t)),
      WV: (l, t) => 'W' + ls(l, t), bV: (l, t) => '\\mathbf b' + ls(l, t), dV: (l, t) => '\\boldsymbol\\delta' + ls(l, t),
    };
    return o;
  }
  /** φ'(z) в TeX: по виду активации. */
  const PTEX = { id: () => '1', relu: (z) => "\\operatorname{ReLU}'(" + z + ')', sig: (z) => "\\sigma'(" + z + ')', tanh: (z) => "\\tanh'(" + z + ')' };
  const ATEX = { id: (z) => z, relu: (z) => '\\max(0,\\ ' + z + ')', sig: (z) => '\\sigma(' + z + ')', tanh: (z) => '\\tanh ' + z };
  const ASRC = { id: (z) => z, relu: (z, vz) => (vz > 0 ? z : '0'), sig: (z) => 'sigma(' + z + ')', tanh: (z) => 'tanh(' + z + ')' };
  const DSRC = { id: () => '1', relu: (z, a, vz) => (vz > 0 ? '1' : '0'), sig: (z, a) => a + '*(1 - ' + a + ')', tanh: (z, a) => '1 - ' + a + '^2' };
  const DTEX = { id: () => '1', relu: (z) => '[\\,' + z + ' > 0\\,]', sig: (z, a) => a + '(1 - ' + a + ')', tanh: (z, a) => '1 - ' + a + '^{2}' };

  /* =================================================================================
   * Лента: шаги решения и поля
   * ================================================================================= */
  /** Шаги условия: прямые проходы, обратные и обновления, которые входят в задачу (остальное — «сверх условия»). */
  function condKeys(spec) {
    const Ln = spec.sizes.length - 1;
    const S0 = spec.steps;
    const cond = new Set();
    for (let t = 0; t <= S0; t++) {
      for (let l = 1; l <= Ln; l++) cond.add('f' + l + '_' + t);
      cond.add('loss_' + t);
      if (t < S0 || (S0 === 0 && t === 0)) {
        cond.add('o_' + t);
        for (let l = Ln; l >= 1; l--) {
          cond.add('g' + l + '_' + t);
          if (l > 1) cond.add('d' + (l - 1) + '_' + t);
        }
      }
      if (t < S0) for (let l = Ln; l >= 1; l--) cond.add('u' + l + '_' + t);
    }
    return cond;
  }

  function build(p, D, U, K) {
    const s = p.dense;
    const N = names(s);
    const { Ln, nL } = N;
    const it = runOf(s, U);
    D.it = it;
    D.N = N;
    const { Q, giv } = K;
    const near0 = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
    const keep = (list, v) => list.filter((q) => K.finite(q.v) && !near0(q.v, v));
    const act = (l) => s.acts[l - 1];
    for (let j = 1; j <= N.n0; j++) D.given.push(giv(N.x(j), N.xT(j), s.x[j - 1]));
    for (let i = 1; i <= nL; i++) D.given.push(giv(N.y(i), N.yT(i), s.y[i - 1]));
    for (let l = 1; l <= Ln; l++) {
      s.W[l - 1].forEach((row, i) => row.forEach((w, j) => D.given.push(giv(N.W(l, i + 1, j + 1, 0), N.WT(l, i + 1, j + 1, 0), w))));
      s.b[l - 1].forEach((v, i) => D.given.push(giv(N.b(l, i + 1, 0), N.bT(l, i + 1, 0), v)));
    }
    D.given.push(giv('eta', '\\eta', s.eta));
    const cond = condKeys(s);
    const step = (key, type, t, title, fields, extra) => D.steps.push({ key, type, t, title, fields, extra: !cond.has(key), layer: extra });
    for (let t = 0; t <= U; t++) {
      const r = it[t];
      const net = r.net;
      // ----- A. прямой проход: слой за слоем
      for (let l = 1; l <= Ln; l++) {
        const fs = [];
        const A = act(l);
        const prev = r.fw.a[l - 1];
        const n = s.sizes[l];
        const m = s.sizes[l - 1];
        for (let i = 1; i <= n; i++) {
          const zv = r.fw.z[l][i - 1];
          const terms = [];
          const termsT = [];
          for (let j = 1; j <= m; j++) {
            terms.push(N.W(l, i, j, t) + '*' + N.a(l - 1, j, t));
            termsT.push(N.WT(l, i, j, t) + N.aT(l - 1, j, t));
          }
          const wr = [{ v: zv - net.b[l - 1][i - 1], why: 'noBias' }];
          if (l > 1 && act(l - 1) !== 'id') wr.push({ v: seq(net.W[l - 1][i - 1].map((w, j) => w * r.fw.z[l - 1][j])) + net.b[l - 1][i - 1], why: 'zNotA' });
          if (m === n && n > 1) wr.push({ v: seq(net.W[l - 1].map((row, j) => row[i - 1] * prev[j])) + net.b[l - 1][i - 1], why: 'noT' });
          fs.push(Q(N.z(l, i, t), N.zT(l, i, t), zv, {
            role: 'z', help: 'dz', src: terms.join(' + ') + ' + ' + N.b(l, i, t), tex: termsT.join(' + ') + ' + ' + N.bT(l, i, t), wrongs: keep(wr, zv),
          }));
        }
        if (A !== 'id') {
          for (let i = 1; i <= n; i++) {
            const av = r.fw.a[l][i - 1];
            const zv = r.fw.z[l][i - 1];
            let src;
            let tex;
            if (A === 'softmax') {
              const all = Array.from({ length: n }, (_, k) => 'exp(' + N.z(l, k + 1, t) + ')');
              src = 'exp(' + N.z(l, i, t) + ')/(' + all.join(' + ') + ')';
              tex = '\\frac{e^{' + N.zT(l, i, t) + '}}{' + Array.from({ length: n }, (_, k) => 'e^{' + N.zT(l, k + 1, t) + '}').join(' + ') + '}';
            } else {
              src = ASRC[A](N.z(l, i, t), zv);
              tex = ATEX[A](N.zT(l, i, t));
            }
            fs.push(Q(N.a(l, i, t), N.aT(l, i, t), av, { role: A === 'softmax' ? 'p' : 'a', help: A === 'softmax' ? 'p' : 'da', src, tex, wrongs: keep([{ v: zv, why: 'noAct' }], av) }));
          }
        }
        const type = l === Ln ? 'dense.fwOut' : 'dense.fw';
        step('f' + l + '_' + t, type, t, (L) => L.dn.fw(l, Ln, t), fs, l);
      }
      // ----- B. ошибка и потери
      const lf = [];
      const yh = r.fw.a[Ln];
      if (s.loss === 'mse') {
        for (let i = 1; i <= nL; i++) {
          const v = yh[i - 1] - s.y[i - 1];
          lf.push(Q(N.er(i, t), N.erT(i, t), v, { role: 'err', help: 'err', guided: true, src: N.a(Ln, i, t) + ' - ' + N.y(i), tex: N.erT(i, t), wrongs: keep([{ v: -v, why: 'order' }], v) }));
        }
        const src = '1/2*(' + Array.from({ length: nL }, (_, k) => N.er(k + 1, t) + '^2').join(' + ') + ')';
        const srcF = '1/2*(' + Array.from({ length: nL }, (_, k) => '(' + N.a(Ln, k + 1, t) + ' - ' + N.y(k + 1) + ')^2').join(' + ') + ')';
        const tex = nL > 1 ? '\\tfrac12\\bigl(' + Array.from({ length: nL }, (_, k) => '(' + N.erT(k + 1, t) + ')^{2}').join(' + ') + '\\bigr)' : '\\tfrac12(' + N.erT(1, t) + ')^{2}';
        lf.push(Q(N.L(t), N.LT(t), r.L, { role: 'loss', help: 'dloss', src, srcFree: srcF, tex, wrongs: keep([{ v: 2 * r.L, why: 'half' }], r.L) }));
      } else if (s.loss === 'bce') {
        const src = '-(' + Array.from({ length: nL }, (_, k) => N.y(k + 1) + '*ln(' + N.a(Ln, k + 1, t) + ') + (1 - ' + N.y(k + 1) + ')*ln(1 - ' + N.a(Ln, k + 1, t) + ')').join(' + ') + ')';
        const tex = '-\\bigl(' + Array.from({ length: nL }, (_, k) => N.yT(k + 1) + '\\ln ' + N.yh(k + 1, t) + ' + (1 - ' + N.yT(k + 1) + ')\\ln(1 - ' + N.yh(k + 1, t) + ')').join(' + ') + '\\bigr)';
        lf.push(Q(N.L(t), N.LT(t), r.L, { role: 'loss', help: 'dloss', src, tex, wrongs: [] }));
      } else {
        const src = '-(' + Array.from({ length: nL }, (_, k) => N.y(k + 1) + '*ln(' + N.a(Ln, k + 1, t) + ')').join(' + ') + ')';
        const tex = '-\\bigl(' + Array.from({ length: nL }, (_, k) => N.yT(k + 1) + '\\ln ' + N.yh(k + 1, t)).join(' + ') + '\\bigr)';
        lf.push(Q(N.L(t), N.LT(t), r.L, { role: 'loss', help: 'dloss', src, tex, wrongs: [] }));
      }
      step('loss_' + t, 'dense.loss', t, (L) => L.dn.loss(t), lf);
      if (t === U && !(s.steps === 0 && t === 0)) break;
      // ----- C. обратный проход: ошибка выхода
      const bw = r.bw;
      const of = [];
      const A = act(Ln);
      const generic = !bw.simple && A !== 'id';
      for (let i = 1; i <= nL; i++) {
        const zv = r.fw.z[Ln][i - 1];
        const av = yh[i - 1];
        if (generic) {
          of.push(Q(N.ph(Ln, i, t), PTEX[A](N.zT(Ln, i, t)), bw.phi[Ln][i - 1], {
            role: 'phi', help: 'phi', guided: true, src: DSRC[A](N.z(Ln, i, t), N.a(Ln, i, t), zv), tex: DTEX[A](N.zT(Ln, i, t), N.aT(Ln, i, t)),
            wrongs: keep([{ v: A === 'relu' ? NaN : av, why: A === 'sig' ? 'sigSelf' : 'tanhSelf' }], bw.phi[Ln][i - 1]),
          }));
        }
      }
      for (let i = 1; i <= nL; i++) {
        const v = bw.delta[Ln][i - 1];
        const av = yh[i - 1];
        const zv = r.fw.z[Ln][i - 1];
        const diff = N.a(Ln, i, t) + ' - ' + N.y(i);
        const diffT = N.yh(i, t) + ' - ' + N.yT(i);
        const o = { role: 'delta', help: 'dout', wrongs: [] };
        if (bw.simple || A === 'id') {
          o.src = s.loss === 'mse' ? N.er(i, t) : diff;
          o.srcFree = diff;
          o.tex = diffT;
          o.wrongs = keep([{ v: -v, why: 'order' }, { v: s.loss === 'ce' && s.y[i - 1] ? av : NaN, why: 'pMinus' }], v);
        } else {
          o.src = N.er(i, t) + '*' + N.ph(Ln, i, t);
          o.srcFree = '(' + diff + ')*(' + DSRC[A](N.z(Ln, i, t), N.a(Ln, i, t), zv) + ')';
          o.tex = '(' + diffT + ')\\,' + PTEX[A](N.zT(Ln, i, t));
          o.texFree = '(' + diffT + ')\\cdot ' + (A === 'relu' ? DTEX[A](N.zT(Ln, i, t)) : '(' + DTEX[A](N.zT(Ln, i, t), N.aT(Ln, i, t)) + ')');
          o.wrongs = keep([{ v: av - s.y[i - 1], why: 'noPhi' }], v);
        }
        of.push(Q(N.d(Ln, i, t), N.dT(Ln, i, t), v, o));
      }
      step('o_' + t, 'dense.out', t, (L) => L.dn.out(Ln, t), of);
      // ----- градиенты слоя l, затем ошибка слоя l − 1
      for (let l = Ln; l >= 1; l--) {
        const gf = [];
        const n = s.sizes[l];
        const m = s.sizes[l - 1];
        for (let i = 1; i <= n; i++) {
          for (let j = 1; j <= m; j++) {
            const v = bw.dW[l - 1][i - 1][j - 1];
            const wr = [];
            if (l > 1 && act(l - 1) !== 'id') wr.push({ v: bw.delta[l][i - 1] * r.fw.z[l - 1][j - 1], why: 'zNotA' });
            if (n === m && n > 1) wr.push({ v: bw.delta[l][j - 1] * r.fw.a[l - 1][i - 1], why: 'transpose' });
            wr.push({ v: bw.delta[l][i - 1], why: 'gwNoX' });
            gf.push(Q(N.gW(l, i, j, t), N.dL('W' + ls(l, 0) + '_{' + i + j + '}', t), v, {
              role: 'gw', help: 'dgw', src: N.d(l, i, t) + '*' + N.a(l - 1, j, t), tex: N.dT(l, i, t) + '\\,' + N.aT(l - 1, j, t), wrongs: keep(wr, v),
            }));
          }
        }
        for (let i = 1; i <= n; i++) gf.push(Q(N.gb(l, i, t), N.dL('b' + ls(l, 0) + '_{' + i + '}', t), bw.db[l - 1][i - 1], { role: 'gb', help: 'gb', src: N.d(l, i, t), tex: N.dT(l, i, t), wrongs: [] }));
        step('g' + l + '_' + t, 'dense.g', t, (L) => L.dn.g(l, t), gf, l);
        if (l === 1) break;
        // ошибка слоя l − 1: δ^{[l−1]} = (W^{[l]})ᵀ δ^{[l]} ⊙ φ'(z^{[l−1]})
        const k = l - 1;
        const Ak = act(k);
        const df = [];
        const nk = s.sizes[k];
        for (let j = 1; j <= nk; j++) {
          const parts = [];
          const partsT = [];
          for (let i = 1; i <= n; i++) {
            parts.push(N.W(l, i, j, t) + '*' + N.d(l, i, t));
            partsT.push(N.WT(l, i, j, t) + N.dT(l, i, t));
          }
          const bv = bw.back[k][j - 1];
          const noT = n === nk && n > 1 ? seq(net.W[l - 1][j - 1].map((w, i) => w * bw.delta[l][i])) : NaN;
          df.push(Q(N.bk(k, j, t), N.bkT(k, j, t), bv, { role: 'back', help: 'back', guided: true, src: parts.join(' + '), tex: partsT.join(' + '), wrongs: keep([{ v: noT, why: 'noT' }], bv) }));
          if (Ak !== 'id') {
            const zv = r.fw.z[k][j - 1];
            const av = r.fw.a[k][j - 1];
            df.push(Q(N.ph(k, j, t), PTEX[Ak](N.zT(k, j, t)), bw.phi[k][j - 1], {
              role: 'phi', help: 'phi', guided: true, src: DSRC[Ak](N.z(k, j, t), N.a(k, j, t), zv), tex: DTEX[Ak](N.zT(k, j, t), N.aT(k, j, t)),
              wrongs: keep([{ v: ACTD[Ak](av, ACTF[Ak](av)), why: 'phiOfA' }, { v: Ak === 'relu' ? NaN : av, why: Ak === 'sig' ? 'sigSelf' : 'tanhSelf' }], bw.phi[k][j - 1]),
            }));
          }
        }
        for (let j = 1; j <= nk; j++) {
          const v = bw.delta[k][j - 1];
          const zv = r.fw.z[k][j - 1];
          const bsrc = Array.from({ length: n }, (_, i) => N.W(l, i + 1, j, t) + '*' + N.d(l, i + 1, t)).join(' + ');
          const btex = Array.from({ length: n }, (_, i) => N.WT(l, i + 1, j, t) + N.dT(l, i + 1, t)).join(' + ');
          const o = { role: 'delta', help: 'delta', wrongs: [] };
          if (Ak === 'id') {
            o.src = N.bk(k, j, t);
            o.srcFree = bsrc;
            o.tex = N.bkT(k, j, t);
            o.texFree = btex;
          } else {
            o.src = N.bk(k, j, t) + '*' + N.ph(k, j, t);
            o.srcFree = '(' + bsrc + ')*(' + DSRC[Ak](N.z(k, j, t), N.a(k, j, t), zv) + ')';
            o.tex = N.bkT(k, j, t) + '\\,' + PTEX[Ak](N.zT(k, j, t));
            o.texFree = '(' + btex + ')\\cdot ' + (Ak === 'relu' ? DTEX[Ak](N.zT(k, j, t)) : '(' + DTEX[Ak](N.zT(k, j, t), N.aT(k, j, t)) + ')');
            o.wrongs = keep([{ v: bw.back[k][j - 1], why: 'noPhi' }, { v: bw.back[k][j - 1] * ACTD[Ak](r.fw.a[k][j - 1], ACTF[Ak](r.fw.a[k][j - 1])), why: 'phiOfA' }], v);
          }
          df.push(Q(N.d(k, j, t), N.dT(k, j, t), v, o));
        }
        step('d' + k + '_' + t, 'dense.d', t, (L) => L.dn.d(k, t), df, k);
      }
      if (t === U) break;
      // ----- D. обновление: слой L … 1, сдвиг со своим знаком
      const nx = it[t + 1].net;
      for (let l = Ln; l >= 1; l--) {
        const uf = [];
        const upQ = (name, lhs, old, oldT, gName, gTex, v, ov, gv) => Q(name, lhs, v, {
          role: 'new', help: 'newAll', src: old + ' + (-eta*' + gName + ')', tex: oldT + ' + \\bigl(-\\eta\\,' + gTex + '\\bigr)',
          wrongs: keep([{ v: ov + s.eta * gv, why: 'upHill' }, { v: ov - gv, why: 'noEta' }, { v: -s.eta * gv, why: 'shiftOnly' }], v),
        });
        net.W[l - 1].forEach((row, i) => row.forEach((w, j) => uf.push(upQ(N.W(l, i + 1, j + 1, t + 1), N.WT(l, i + 1, j + 1, t + 1), N.W(l, i + 1, j + 1, t), N.WT(l, i + 1, j + 1, t),
          N.gW(l, i + 1, j + 1, t), N.dL('W' + ls(l, 0) + '_{' + (i + 1) + (j + 1) + '}', t), nx.W[l - 1][i][j], w, r.bw.dW[l - 1][i][j]))));
        net.b[l - 1].forEach((bv, i) => uf.push(upQ(N.b(l, i + 1, t + 1), N.bT(l, i + 1, t + 1), N.b(l, i + 1, t), N.bT(l, i + 1, t), N.gb(l, i + 1, t), N.dL('b' + ls(l, 0) + '_{' + (i + 1) + '}', t), nx.b[l - 1][i], bv, r.bw.db[l - 1][i])));
        step('u' + l + '_' + t, 'dense.up', t, (L) => L.dn.up(l, t), uf, l);
      }
    }
  }

  /* =================================================================================
   * Тексты (ru / en / uz)
   * ================================================================================= */
  const ACT_NAME = {
    ru: { id: 'линейная', relu: 'ReLU', sig: 'сигмоида', tanh: 'tanh', softmax: 'softmax' },
    en: { id: 'linear', relu: 'ReLU', sig: 'sigmoid', tanh: 'tanh', softmax: 'softmax' },
    uz: { id: 'chiziqli', relu: 'ReLU', sig: 'sigmoida', tanh: 'tanh', softmax: 'softmax' },
  };
  const LOSS_NAME = {
    ru: { mse: 'квадратичные потери $L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: 'перекрёстная энтропия (бинарная) $L = -\\sum_i\\bigl(y_i\\ln\\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)$', ce: 'перекрёстная энтропия $L = -\\sum_k y_k\\ln\\hat y_k$' },
    en: { mse: 'squared loss $L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: 'binary cross-entropy $L = -\\sum_i\\bigl(y_i\\ln\\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)$', ce: 'cross-entropy $L = -\\sum_k y_k\\ln\\hat y_k$' },
    uz: { mse: 'kvadratik yo‘qotish $L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: 'binar kross-entropiya $L = -\\sum_i\\bigl(y_i\\ln\\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)$', ce: 'kross-entropiya $L = -\\sum_k y_k\\ln\\hat y_k$' },
  };
  const archText = (spec, lang = 'ru') => spec.sizes.map((n, k) => (k ? n + ' (' + ACT_NAME[lang][spec.acts[k - 1]] + ')' : String(n))).join(' → ');
  const archShort = (spec) => spec.sizes.join('–');
  const T = {
    ru: {
      title: 'Нейронная сеть',
      summary: 'Тренажёр: полносвязная сеть (Dense) по косточкам — прямой проход, потери, обратный проход, обновление весов и проверка; полная расшифровка формулами, матрично и поэлементно.',
      kind: 'Полносвязная сеть (Dense)',
      kindDesc: 'Слои $\\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]}$, $\\mathbf a^{[l]} = \\varphi(\\mathbf z^{[l]})$: прямой проход, $\\boldsymbol\\delta^{[l]}$, градиенты, шаг спуска, проверка.',
      levels: [
        { name: 'Простой', desc: 'Сеть 2–2–1 или 1–2–1 с линейными или ReLU-слоями, целые и десятичные числа, квадратичные потери.' },
        { name: 'Средний', desc: 'Сигмоида и tanh в скрытом слое, перекрёстная энтропия с сигмоидой, сети 2–3–1 и 3–2–1.' },
        { name: 'Сложный', desc: 'Softmax с перекрёстной энтропией, два скрытых слоя, несколько шагов обучения.' },
      ],
      task: (n) => (n === 0 ? 'Сделайте прямой проход, посчитайте потери и обратным проходом найдите градиенты всех весов и сдвигов.' : 'Сделайте ' + (n === 1 ? 'один шаг обучения' : n + ' шага обучения') + ': прямой проход, потери, обратный проход, обновление всех весов и сдвигов — и проверьте прямым проходом с новыми весами, уменьшились ли потери.'),
      arch: 'Архитектура', lossL: 'Потери', data: 'Данные', start: 'Начальные веса', step: 'шаг',
      fw: (l, Ln, t) => (t ? 'Проверка: прямой проход с новыми весами, слой ' + l : 'Прямой проход: слой ' + l + (l === Ln ? ' (выход)' : '')),
      loss: (t) => (t ? 'Проверка: потери после шага ' + t : 'Ошибка и потери'),
      out: (Ln, t) => 'Обратный проход: ошибка выхода $\\boldsymbol\\delta^{[' + Ln + ']}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      g: (l, t) => 'Градиенты слоя ' + l + ': $\\frac{\\partial L}{\\partial W^{[' + l + ']}}$, $\\frac{\\partial L}{\\partial \\mathbf b^{[' + l + ']}}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      d: (l, t) => 'Ошибка слоя ' + l + ': $\\boldsymbol\\delta^{[' + l + ']}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      up: (l, t) => 'Обновление слоя ' + l + ' (шаг ' + (t + 1) + ')',
      moreNote: (n) => (n === 0 ? 'По условию — один прямой и обратный проход. Хотите обучать дальше — создайте следующий шаг: обновление всех весов $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ и прямой проход после него.' : 'По условию — ' + (n === 1 ? '1 шаг обучения' : n + ' шага обучения') + '. Хотите дальше — создайте следующий шаг: обратный проход, обновление весов и прямой проход после него.'),
    },
    en: {
      title: 'Neural network',
      summary: 'Practice: a fully connected (Dense) network bone by bone — forward pass, loss, backward pass, weight update and check; a full derivation in formulas, in matrix form and elementwise.',
      kind: 'Fully connected network (Dense)',
      kindDesc: 'Layers $\\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]}$, $\\mathbf a^{[l]} = \\varphi(\\mathbf z^{[l]})$: forward pass, $\\boldsymbol\\delta^{[l]}$, gradients, a descent step, a check.',
      levels: [
        { name: 'Easy', desc: 'A 2–2–1 or 1–2–1 network with linear or ReLU layers, integers and decimals, squared loss.' },
        { name: 'Medium', desc: 'Sigmoid and tanh in the hidden layer, cross-entropy with a sigmoid, 2–3–1 and 3–2–1 networks.' },
        { name: 'Hard', desc: 'Softmax with cross-entropy, two hidden layers, several training steps.' },
      ],
      task: (n) => (n === 0 ? 'Do the forward pass, compute the loss and find the gradients of all weights and biases by the backward pass.' : 'Make ' + (n === 1 ? 'one training step' : n + ' training steps') + ': forward pass, loss, backward pass, update of all weights and biases — and check by a forward pass with the new weights whether the loss went down.'),
      arch: 'Architecture', lossL: 'Loss', data: 'Data', start: 'Initial weights', step: 'step',
      fw: (l, Ln, t) => (t ? 'Check: forward pass with the new weights, layer ' + l : 'Forward pass: layer ' + l + (l === Ln ? ' (output)' : '')),
      loss: (t) => (t ? 'Check: loss after step ' + t : 'Error and loss'),
      out: (Ln, t) => 'Backward pass: output error $\\boldsymbol\\delta^{[' + Ln + ']}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      g: (l, t) => 'Gradients of layer ' + l + ': $\\frac{\\partial L}{\\partial W^{[' + l + ']}}$, $\\frac{\\partial L}{\\partial \\mathbf b^{[' + l + ']}}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      d: (l, t) => 'Error of layer ' + l + ': $\\boldsymbol\\delta^{[' + l + ']}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      up: (l, t) => 'Update of layer ' + l + ' (step ' + (t + 1) + ')',
      moreNote: (n) => (n === 0 ? 'The problem asks for one forward and backward pass. Want to train further — create the next step: update of all weights $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ and the forward pass after it.' : 'The problem asks for ' + (n === 1 ? '1 training step' : n + ' training steps') + '. Want more — create the next step: backward pass, weight update and the forward pass after it.'),
    },
    uz: {
      title: 'Neyron tarmoq',
      summary: 'Mashq: to‘liq bog‘langan (Dense) tarmoq mayda detallarigacha — to‘g‘ri o‘tish, yo‘qotish, teskari o‘tish, vaznlarni yangilash va tekshirish; formulalar bilan to‘liq hisob, matritsa ko‘rinishida va elementlab.',
      kind: 'To‘liq bog‘langan tarmoq (Dense)',
      kindDesc: 'Qatlamlar $\\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]}$, $\\mathbf a^{[l]} = \\varphi(\\mathbf z^{[l]})$: to‘g‘ri o‘tish, $\\boldsymbol\\delta^{[l]}$, gradiyentlar, tushish qadami, tekshiruv.',
      levels: [
        { name: 'Oson', desc: 'Chiziqli yoki ReLU qatlamli 2–2–1 yoki 1–2–1 tarmoq, butun va o‘nli sonlar, kvadratik yo‘qotish.' },
        { name: 'O‘rta', desc: 'Yashirin qatlamda sigmoida va tanh, sigmoidali kross-entropiya, 2–3–1 va 3–2–1 tarmoqlar.' },
        { name: 'Qiyin', desc: 'Kross-entropiyali softmax, ikkita yashirin qatlam, bir necha o‘qitish qadami.' },
      ],
      task: (n) => (n === 0 ? 'To‘g‘ri o‘tishni bajaring, yo‘qotishni hisoblang va teskari o‘tish bilan barcha vazn va siljishlar gradiyentlarini toping.' : n + ' ta o‘qitish qadamini bajaring: to‘g‘ri o‘tish, yo‘qotish, teskari o‘tish, barcha vazn va siljishlarni yangilash — va yangi vaznlar bilan to‘g‘ri o‘tishda yo‘qotish kamayganini tekshiring.'),
      arch: 'Arxitektura', lossL: 'Yo‘qotish', data: 'Ma’lumotlar', start: 'Boshlang‘ich vaznlar', step: 'qadam',
      fw: (l, Ln, t) => (t ? 'Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish, ' + l + '-qatlam' : 'To‘g‘ri o‘tish: ' + l + '-qatlam' + (l === Ln ? ' (chiqish)' : '')),
      loss: (t) => (t ? 'Tekshiruv: ' + t + '-qadamdan keyingi yo‘qotish' : 'Xatolik va yo‘qotish'),
      out: (Ln, t) => 'Teskari o‘tish: chiqish xatosi $\\boldsymbol\\delta^{[' + Ln + ']}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      g: (l, t) => l + '-qatlam gradiyentlari: $\\frac{\\partial L}{\\partial W^{[' + l + ']}}$, $\\frac{\\partial L}{\\partial \\mathbf b^{[' + l + ']}}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      d: (l, t) => l + '-qatlam xatosi: $\\boldsymbol\\delta^{[' + l + ']}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      up: (l, t) => l + '-qatlamni yangilash (' + (t + 1) + '-qadam)',
      moreNote: (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish. Davom ettirmoqchi bo‘lsangiz, keyingi qadamni yarating: barcha vaznlarni yangilash $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ va undan keyingi to‘g‘ri o‘tish.' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami. Davom ettirish uchun keyingi qadamni yarating: teskari o‘tish, vaznlarni yangilash va undan keyingi to‘g‘ri o‘tish.'),
    },
  };
  const TL = (lang) => T[lang] || T.ru;

  /* ------------------------- таблицы ядра: тексты шагов, подсказки, справка ------------------------- */
  const tables = {
    STR: {
      ru: { kinds: { dense: T.ru.kind }, kindsDesc: { dense: T.ru.kindDesc }, dn: { fw: T.ru.fw, loss: T.ru.loss, out: T.ru.out, g: T.ru.g, d: T.ru.d, up: T.ru.up } },
      en: { kinds: { dense: T.en.kind }, kindsDesc: { dense: T.en.kindDesc }, dn: { fw: T.en.fw, loss: T.en.loss, out: T.en.out, g: T.en.g, d: T.en.d, up: T.en.up } },
      uz: { kinds: { dense: T.uz.kind }, kindsDesc: { dense: T.uz.kindDesc }, dn: { fw: T.uz.fw, loss: T.uz.loss, out: T.uz.out, g: T.uz.g, d: T.uz.d, up: T.uz.up } },
    },
    INTRO: {
      ru: {
        'dense.fw': 'Каждый нейрон слоя: строка $W^{[l]}$ на вектор входа $\\mathbf a^{[l-1]}$, плюс свой сдвиг, затем функция активации. Значения $z$ и $a$ понадобятся на обратном пути.',
        'dense.fwOut': 'Последний слой даёт ответ сети $\\hat{\\mathbf y}$: так же взвешенная сумма, затем активация выхода.',
        'dense.loss': 'Сравните ответ сети с правильным $\\mathbf y$: сначала разность $\\hat y - y$, затем потери по формуле условия.',
        'dense.out': 'Обратный проход начинается с выхода: $\\boldsymbol\\delta^{[L]} = \\frac{\\partial L}{\\partial \\mathbf z^{[L]}}$ — насколько и в какую сторону сдвинуть взвешенные суммы выхода.',
        'dense.g': 'Градиенты слоя: $\\frac{\\partial L}{\\partial W^{[l]}} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}$ — ошибка нейрона на вход, который вес умножает; $\\frac{\\partial L}{\\partial \\mathbf b^{[l]}} = \\boldsymbol\\delta^{[l]}$.',
        'dense.d': 'Ошибку несём на слой ниже: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$ — со старыми весами $W^{[l+1]}$, ещё до обновления.',
        'dense.up': 'Каждый параметр сдвигается против своего градиента: $\\theta \\leftarrow \\theta + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\bigr)$.',
      },
      en: {
        'dense.fw': 'Every neuron of the layer: a row of $W^{[l]}$ times the input vector $\\mathbf a^{[l-1]}$, plus its bias, then the activation. The values $z$ and $a$ are needed on the way back.',
        'dense.fwOut': 'The last layer gives the network’s answer $\\hat{\\mathbf y}$: again a weighted sum, then the output activation.',
        'dense.loss': 'Compare the network’s answer with the correct $\\mathbf y$: first the difference $\\hat y - y$, then the loss by the formula of the problem.',
        'dense.out': 'The backward pass starts at the output: $\\boldsymbol\\delta^{[L]} = \\frac{\\partial L}{\\partial \\mathbf z^{[L]}}$ — how much and in which direction to move the output weighted sums.',
        'dense.g': 'Gradients of the layer: $\\frac{\\partial L}{\\partial W^{[l]}} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}$ — the neuron’s error times the input the weight multiplies; $\\frac{\\partial L}{\\partial \\mathbf b^{[l]}} = \\boldsymbol\\delta^{[l]}$.',
        'dense.d': 'Carry the error to the layer below: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$ — with the old weights $W^{[l+1]}$, before the update.',
        'dense.up': 'Every parameter moves against its gradient: $\\theta \\leftarrow \\theta + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\bigr)$.',
      },
      uz: {
        'dense.fw': 'Qatlamning har bir neyroni: $W^{[l]}$ satri $\\mathbf a^{[l-1]}$ kirish vektoriga, plyus o‘z siljishi, keyin aktivatsiya. $z$ va $a$ qiymatlari orqaga yo‘lda kerak bo‘ladi.',
        'dense.fwOut': 'Oxirgi qatlam tarmoq javobini beradi $\\hat{\\mathbf y}$: yana vaznli yig‘indi, keyin chiqish aktivatsiyasi.',
        'dense.loss': 'Tarmoq javobini to‘g‘ri $\\mathbf y$ bilan solishtiring: avval $\\hat y - y$ ayirma, keyin shartdagi formula bo‘yicha yo‘qotish.',
        'dense.out': 'Teskari o‘tish chiqishdan boshlanadi: $\\boldsymbol\\delta^{[L]} = \\frac{\\partial L}{\\partial \\mathbf z^{[L]}}$ — chiqishdagi vaznli yig‘indilarni qancha va qaysi tomonga siljitish kerak.',
        'dense.g': 'Qatlam gradiyentlari: $\\frac{\\partial L}{\\partial W^{[l]}} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}$ — neyron xatosi vazn ko‘paytiradigan kirishga; $\\frac{\\partial L}{\\partial \\mathbf b^{[l]}} = \\boldsymbol\\delta^{[l]}$.',
        'dense.d': 'Xatoni pastki qatlamga olib boramiz: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$ — eski $W^{[l+1]}$ vaznlar bilan, yangilashdan oldin.',
        'dense.up': 'Har bir parametr o‘z gradiyentiga qarshi siljiydi: $\\theta \\leftarrow \\theta + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\bigr)$.',
      },
    },
    HINT: {
      ru: {
        'dense.fw': 'Нейрон $i$ слоя $l$: $z_i = \\sum_j W_{ij}\\,a_j + b_i$ — строка $i$ матрицы на вектор входа слоя, плюс сдвиг. Затем $a_i = \\varphi(z_i)$.',
        'dense.fwOut': 'Так же, как в скрытом слое: строка матрицы на вектор $\\mathbf a$ предыдущего слоя (не $\\mathbf z$!), плюс сдвиг, затем активация выхода.',
        'dense.loss': 'Разность $\\hat y_i - y_i$ (выход минус ответ), затем формула потерь из условия.',
        'dense.out': 'По цепному правилу $\\delta_i = \\frac{\\partial L}{\\partial \\hat y_i}\\,\\varphi\'(z_i)$. У линейного выхода с квадратичными потерями $\\delta = \\hat y - y$; у сигмоиды с бинарной и softmax с обычной перекрёстной энтропией тоже $\\delta = \\hat y - y$.',
        'dense.g': 'Вес $W_{ij}$ ведёт из нейрона $j$ нижнего слоя в нейрон $i$: его градиент — $\\delta_i\\,a_j$. Градиент сдвига $b_i$ — просто $\\delta_i$.',
        'dense.d': 'Нейрон $j$ влияет на все нейроны слоя выше: $\\sum_i W_{ij}\\delta_i$ — столбец $j$ матрицы, а не строка. Потом умножьте на $\\varphi\'(z_j)$ своего нейрона.',
        'dense.up': 'Новое значение = старое + $(-\\eta)\\cdot$ градиент. Если градиент положителен, параметр уменьшается.',
      },
      en: {
        'dense.fw': 'Neuron $i$ of layer $l$: $z_i = \\sum_j W_{ij}\\,a_j + b_i$ — row $i$ of the matrix times the input vector of the layer, plus the bias. Then $a_i = \\varphi(z_i)$.',
        'dense.fwOut': 'As in a hidden layer: a row of the matrix times the vector $\\mathbf a$ of the previous layer (not $\\mathbf z$!), plus the bias, then the output activation.',
        'dense.loss': 'The difference $\\hat y_i - y_i$ (output minus answer), then the loss formula of the problem.',
        'dense.out': 'By the chain rule $\\delta_i = \\frac{\\partial L}{\\partial \\hat y_i}\\,\\varphi\'(z_i)$. For a linear output with squared loss $\\delta = \\hat y - y$; for a sigmoid with binary and softmax with ordinary cross-entropy also $\\delta = \\hat y - y$.',
        'dense.g': 'The weight $W_{ij}$ leads from neuron $j$ of the lower layer into neuron $i$: its gradient is $\\delta_i\\,a_j$. The gradient of the bias $b_i$ is just $\\delta_i$.',
        'dense.d': 'Neuron $j$ affects all neurons of the layer above: $\\sum_i W_{ij}\\delta_i$ — column $j$ of the matrix, not a row. Then multiply by $\\varphi\'(z_j)$ of this neuron.',
        'dense.up': 'New value = old + $(-\\eta)\\cdot$ gradient. If the gradient is positive, the parameter decreases.',
      },
      uz: {
        'dense.fw': '$l$-qatlamning $i$-neyroni: $z_i = \\sum_j W_{ij}\\,a_j + b_i$ — matritsaning $i$-satri qatlam kirish vektoriga, plyus siljish. Keyin $a_i = \\varphi(z_i)$.',
        'dense.fwOut': 'Yashirin qatlamdagidek: matritsa satri oldingi qatlamning $\\mathbf a$ vektoriga ($\\mathbf z$ ga emas!), plyus siljish, keyin chiqish aktivatsiyasi.',
        'dense.loss': '$\\hat y_i - y_i$ ayirma (chiqish minus javob), keyin shartdagi yo‘qotish formulasi.',
        'dense.out': 'Zanjir qoidasi bo‘yicha $\\delta_i = \\frac{\\partial L}{\\partial \\hat y_i}\\,\\varphi\'(z_i)$. Kvadratik yo‘qotishli chiziqli chiqishda $\\delta = \\hat y - y$; binar kross-entropiyali sigmoida va oddiy kross-entropiyali softmax da ham $\\delta = \\hat y - y$.',
        'dense.g': '$W_{ij}$ vazn pastki qatlamning $j$-neyronidan $i$-neyronga olib boradi: uning gradiyenti — $\\delta_i\\,a_j$. $b_i$ siljish gradiyenti — shunchaki $\\delta_i$.',
        'dense.d': '$j$-neyron yuqori qatlamning barcha neyronlariga ta’sir qiladi: $\\sum_i W_{ij}\\delta_i$ — matritsaning satri emas, $j$-ustuni. Keyin o‘z neyronining $\\varphi\'(z_j)$ iga ko‘paytiring.',
        'dense.up': 'Yangi qiymat = eski + $(-\\eta)\\cdot$ gradiyent. Gradiyent musbat bo‘lsa, parametr kamayadi.',
      },
    },
    NUDGE: {
      ru: { dz: 'Проверьте взвешенную сумму: каждый вес строки на свой вход слоя (выход $a$ слоя ниже), плюс сдвиг.', da: 'Примените функцию активации слоя к $z$ этого нейрона.', err: 'Выход сети минус правильный ответ: $\\hat y - y$.', dloss: 'Подставьте выход и правильный ответ в формулу потерь из условия.', dout: 'Ошибка выхода — $\\frac{\\partial L}{\\partial \\hat y}\\cdot\\varphi\'(z)$; в простых случаях это $\\hat y - y$.', dgw: 'Ошибка нейрона, куда ведёт вес, умноженная на вход, который этот вес умножает.' },
      en: { dz: 'Check the weighted sum: every weight of the row times its layer input (the output $a$ of the layer below), plus the bias.', da: 'Apply the activation of the layer to $z$ of this neuron.', err: 'The network output minus the correct answer: $\\hat y - y$.', dloss: 'Put the output and the correct answer into the loss formula of the problem.', dout: 'The output error is $\\frac{\\partial L}{\\partial \\hat y}\\cdot\\varphi\'(z)$; in simple cases it is $\\hat y - y$.', dgw: 'The error of the neuron the weight leads into, times the input this weight multiplies.' },
      uz: { dz: 'Vaznli yig‘indini tekshiring: satrning har bir vazni qatlamning o‘z kirishiga (pastki qatlam chiqishi $a$), plyus siljish.', da: 'Qatlam aktivatsiyasini shu neyronning $z$ iga qo‘llang.', err: 'Tarmoq chiqishi minus to‘g‘ri javob: $\\hat y - y$.', dloss: 'Chiqish va to‘g‘ri javobni shartdagi yo‘qotish formulasiga qo‘ying.', dout: 'Chiqish xatosi — $\\frac{\\partial L}{\\partial \\hat y}\\cdot\\varphi\'(z)$; oddiy hollarda bu $\\hat y - y$.', dgw: 'Vazn olib boradigan neyron xatosi shu vazn ko‘paytiradigan kirishga ko‘paytirilgan.' },
    },
    WRONG: {
      ru: { zNotA: 'Взято $z$ нижнего слоя (до активации), а слой получает его выход $a = \\varphi(z)$.', gwNoX: 'Это только ошибка нейрона $\\delta_i$; градиент веса — $\\delta_i$, умноженная на вход $a_j$, который вес умножает.', noT: 'Взята строка $W$, а нужен столбец: $\\bigl(W^{\\mathsf T}\\boldsymbol\\delta\\bigr)_j = \\sum_i W_{ij}\\delta_i$.' },
      en: { zNotA: 'You took $z$ of the lower layer (before the activation), but the layer receives its output $a = \\varphi(z)$.', gwNoX: 'This is only the neuron’s error $\\delta_i$; the weight gradient is $\\delta_i$ times the input $a_j$ the weight multiplies.', noT: 'You took a row of $W$, but a column is needed: $\\bigl(W^{\\mathsf T}\\boldsymbol\\delta\\bigr)_j = \\sum_i W_{ij}\\delta_i$.' },
      uz: { zNotA: 'Pastki qatlamning $z$ i olindi (aktivatsiyadan oldin), qatlam esa uning chiqishini $a = \\varphi(z)$ oladi.', gwNoX: 'Bu faqat neyron xatosi $\\delta_i$; vazn gradiyenti — $\\delta_i$ ning vazn ko‘paytiradigan $a_j$ kirishga ko‘paytmasi.', noT: '$W$ ning satri olindi, ustuni kerak: $\\bigl(W^{\\mathsf T}\\boldsymbol\\delta\\bigr)_j = \\sum_i W_{ij}\\delta_i$.' },
    },
    FHELP: {
      ru: {
        dz: { t: 'Взвешенная сумма нейрона $z_i^{[l]}$', what: 'Вход нейрона до функции активации: строка $i$ матрицы $W^{[l]}$, умноженная на вектор $\\mathbf a^{[l-1]}$ — выходы слоя ниже, — плюс сдвиг.', rule: 'z^{[l]}_i = \\sum_j W^{[l]}_{ij}\\,a^{[l-1]}_j + b^{[l]}_i', how: ['Возьмите строку $i$ матрицы $W^{[l]}$.', 'Умножьте каждый её элемент на соответствующий вход $a^{[l-1]}_j$ (у первого слоя это $x_j$).', 'Сложите произведения и прибавьте $b^{[l]}_i$.'], exIn: '$W_{1\\cdot} = (0{,}5;\\ -0{,}3)$, $\\mathbf x = (2;\\ 1)$, $b_1 = 0{,}1$', ex: ['z_1 = 0{,}5\\cdot 2 + (-0{,}3)\\cdot 1 + 0{,}1 = 1 - 0{,}3 + 0{,}1 = 0{,}8'], err: 'Слой получает выходы $a$ слоя ниже, а не их $z$; строка матрицы — по нейрону, куда идут веса.' },
        da: { t: 'Выход нейрона $a = \\varphi(z)$', what: 'Функция активации слоя, применённая к взвешенной сумме.', rule: '\\sigma(z) = \\frac{1}{1 + e^{-z}},\\quad \\tanh z,\\quad \\operatorname{ReLU}(z) = \\max(0, z)', how: ['Возьмите $z$ этого нейрона.', 'Примените активацию слоя (в поле можно написать sigma(z1_1) или tanh(z1_1)).'], exIn: '$z = 0$, сигмоида', ex: ['a = \\sigma(0) = \\frac{1}{1 + 1} = 0{,}5'], err: 'ReLU отрицательного $z$ — ноль, а не $z$.' },
        err: { t: 'Ошибка на выходе $\\hat y - y$', what: 'Насколько ответ сети отличается от правильного; знак показывает, завышен ответ или занижен.', rule: 'e_i = \\hat y_i - y_i', how: ['Из выхода сети вычтите правильный ответ.'], exIn: '$\\hat y = 2{,}5$, $y = 3$', ex: ['\\hat y - y = 2{,}5 - 3 = -0{,}5'], err: 'Порядок важен: $\\hat y - y$, а не $y - \\hat y$ — иначе все градиенты получат обратный знак.' },
        dloss: { t: 'Потери $L$', what: 'Одно число — насколько сеть ошиблась на этом примере. Обучение уменьшает его.', rule: 'L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2\\quad\\text{или}\\quad L = -\\sum_k y_k\\ln\\hat y_k', how: ['Возьмите разности $\\hat y_i - y_i$ (или вероятности $\\hat y_k$).', 'Подставьте в формулу потерь из условия.'], exIn: '$\\hat y - y = -0{,}5$', ex: ['L = \\tfrac12\\cdot(-0{,}5)^2 = 0{,}125'], err: 'У квадратичных потерь множитель $\\tfrac12$ — он сокращается с двойкой производной.' },
        dout: { t: 'Ошибка выхода $\\delta^{[L]}_i$', what: 'Производная потерь по взвешенной сумме выходного нейрона — с неё начинается обратный проход.', rule: '\\delta^{[L]}_i = \\frac{\\partial L}{\\partial \\hat y_i}\\,\\varphi\'(z^{[L]}_i)', how: ['Найдите $\\frac{\\partial L}{\\partial \\hat y_i}$: для $\\tfrac12(\\hat y - y)^2$ это $\\hat y - y$.', 'Умножьте на производную активации выхода $\\varphi\'(z)$ (у линейного выхода она 1).', 'Сигмоида + бинарная перекрёстная энтропия и softmax + перекрёстная энтропия дают просто $\\hat y - y$.'], exIn: '$\\hat y = 0{,}8$, $y = 1$, сигмоида и перекрёстная энтропия', ex: ['\\delta = \\hat y - y = 0{,}8 - 1 = -0{,}2'], err: 'Не забудьте $\\varphi\'(z)$, если выход нелинейный, а потери квадратичные.' },
        dgw: { t: 'Градиент веса $\\frac{\\partial L}{\\partial W^{[l]}_{ij}}$', what: 'Вес $W_{ij}$ умножает вход $a_j$ и попадает в нейрон $i$; его градиент — ошибка этого нейрона, умноженная на этот вход.', rule: '\\frac{\\partial L}{\\partial W^{[l]}_{ij}} = \\delta^{[l]}_i\\,a^{[l-1]}_j,\\qquad \\frac{\\partial L}{\\partial W^{[l]}} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}', how: ['Возьмите $\\delta_i$ нейрона, куда ведёт вес (первый индекс).', 'Умножьте на вход $a_j$ слоя ниже (второй индекс; у первого слоя — $x_j$).'], exIn: '$\\delta_1 = -0{,}2$, $a_2 = 3$', ex: ['\\frac{\\partial L}{\\partial W_{12}} = -0{,}2\\cdot 3 = -0{,}6'], err: 'Матрица градиента имеет форму $W$: строка — нейрон слоя, столбец — вход.' },
      },
      en: {
        dz: { t: 'Weighted sum of a neuron $z_i^{[l]}$', what: 'The neuron’s input before the activation: row $i$ of the matrix $W^{[l]}$ times the vector $\\mathbf a^{[l-1]}$ — the outputs of the layer below — plus the bias.', rule: 'z^{[l]}_i = \\sum_j W^{[l]}_{ij}\\,a^{[l-1]}_j + b^{[l]}_i', how: ['Take row $i$ of the matrix $W^{[l]}$.', 'Multiply each element by the matching input $a^{[l-1]}_j$ (for the first layer it is $x_j$).', 'Add up the products and add $b^{[l]}_i$.'], exIn: '$W_{1\\cdot} = (0.5,\\ -0.3)$, $\\mathbf x = (2,\\ 1)$, $b_1 = 0.1$', ex: ['z_1 = 0.5\\cdot 2 + (-0.3)\\cdot 1 + 0.1 = 1 - 0.3 + 0.1 = 0.8'], err: 'A layer receives the outputs $a$ of the layer below, not their $z$; a row of the matrix belongs to the neuron the weights go into.' },
        da: { t: 'Neuron output $a = \\varphi(z)$', what: 'The activation of the layer applied to the weighted sum.', rule: '\\sigma(z) = \\frac{1}{1 + e^{-z}},\\quad \\tanh z,\\quad \\operatorname{ReLU}(z) = \\max(0, z)', how: ['Take $z$ of this neuron.', 'Apply the activation of the layer (in the box you may write sigma(z1_1) or tanh(z1_1)).'], exIn: '$z = 0$, sigmoid', ex: ['a = \\sigma(0) = \\frac{1}{1 + 1} = 0.5'], err: 'ReLU of a negative $z$ is zero, not $z$.' },
        err: { t: 'Output error $\\hat y - y$', what: 'How far the network’s answer is from the correct one; the sign shows whether it is too high or too low.', rule: 'e_i = \\hat y_i - y_i', how: ['Subtract the correct answer from the network output.'], exIn: '$\\hat y = 2.5$, $y = 3$', ex: ['\\hat y - y = 2.5 - 3 = -0.5'], err: 'The order matters: $\\hat y - y$, not $y - \\hat y$ — otherwise all gradients flip their sign.' },
        dloss: { t: 'Loss $L$', what: 'One number — how wrong the network is on this example. Training makes it smaller.', rule: 'L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2\\quad\\text{or}\\quad L = -\\sum_k y_k\\ln\\hat y_k', how: ['Take the differences $\\hat y_i - y_i$ (or the probabilities $\\hat y_k$).', 'Put them into the loss formula of the problem.'], exIn: '$\\hat y - y = -0.5$', ex: ['L = \\tfrac12\\cdot(-0.5)^2 = 0.125'], err: 'The squared loss has the factor $\\tfrac12$ — it cancels the two of the derivative.' },
        dout: { t: 'Output error $\\delta^{[L]}_i$', what: 'The derivative of the loss with respect to the weighted sum of an output neuron — the backward pass starts with it.', rule: '\\delta^{[L]}_i = \\frac{\\partial L}{\\partial \\hat y_i}\\,\\varphi\'(z^{[L]}_i)', how: ['Find $\\frac{\\partial L}{\\partial \\hat y_i}$: for $\\tfrac12(\\hat y - y)^2$ it is $\\hat y - y$.', 'Multiply by the derivative of the output activation $\\varphi\'(z)$ (1 for a linear output).', 'Sigmoid + binary cross-entropy and softmax + cross-entropy give just $\\hat y - y$.'], exIn: '$\\hat y = 0.8$, $y = 1$, sigmoid and cross-entropy', ex: ['\\delta = \\hat y - y = 0.8 - 1 = -0.2'], err: 'Do not forget $\\varphi\'(z)$ if the output is nonlinear and the loss is squared.' },
        dgw: { t: 'Weight gradient $\\frac{\\partial L}{\\partial W^{[l]}_{ij}}$', what: 'The weight $W_{ij}$ multiplies the input $a_j$ and goes into neuron $i$; its gradient is that neuron’s error times that input.', rule: '\\frac{\\partial L}{\\partial W^{[l]}_{ij}} = \\delta^{[l]}_i\\,a^{[l-1]}_j,\\qquad \\frac{\\partial L}{\\partial W^{[l]}} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}', how: ['Take $\\delta_i$ of the neuron the weight leads into (the first index).', 'Multiply by the input $a_j$ of the layer below (the second index; for the first layer — $x_j$).'], exIn: '$\\delta_1 = -0.2$, $a_2 = 3$', ex: ['\\frac{\\partial L}{\\partial W_{12}} = -0.2\\cdot 3 = -0.6'], err: 'The gradient matrix has the shape of $W$: a row is a neuron of the layer, a column is an input.' },
      },
      uz: {
        dz: { t: 'Neyronning vaznli yig‘indisi $z_i^{[l]}$', what: 'Aktivatsiyadan oldingi neyron kirishi: $W^{[l]}$ matritsaning $i$-satri $\\mathbf a^{[l-1]}$ vektorga — pastki qatlam chiqishlariga — ko‘paytirilgan, plyus siljish.', rule: 'z^{[l]}_i = \\sum_j W^{[l]}_{ij}\\,a^{[l-1]}_j + b^{[l]}_i', how: ['$W^{[l]}$ matritsaning $i$-satrini oling.', 'Har bir elementini mos $a^{[l-1]}_j$ kirishga ko‘paytiring (birinchi qatlamda bu $x_j$).', 'Ko‘paytmalarni qo‘shing va $b^{[l]}_i$ ni qo‘shing.'], exIn: '$W_{1\\cdot} = (0{,}5;\\ -0{,}3)$, $\\mathbf x = (2;\\ 1)$, $b_1 = 0{,}1$', ex: ['z_1 = 0{,}5\\cdot 2 + (-0{,}3)\\cdot 1 + 0{,}1 = 1 - 0{,}3 + 0{,}1 = 0{,}8'], err: 'Qatlam pastki qatlamning $z$ ini emas, $a$ chiqishlarini oladi; matritsa satri — vaznlar boradigan neyronniki.' },
        da: { t: 'Neyron chiqishi $a = \\varphi(z)$', what: 'Qatlam aktivatsiyasi vaznli yig‘indiga qo‘llangan.', rule: '\\sigma(z) = \\frac{1}{1 + e^{-z}},\\quad \\tanh z,\\quad \\operatorname{ReLU}(z) = \\max(0, z)', how: ['Shu neyronning $z$ ini oling.', 'Qatlam aktivatsiyasini qo‘llang (maydonga sigma(z1_1) yoki tanh(z1_1) yozish mumkin).'], exIn: '$z = 0$, sigmoida', ex: ['a = \\sigma(0) = \\frac{1}{1 + 1} = 0{,}5'], err: 'Manfiy $z$ ning ReLU si — $z$ emas, nol.' },
        err: { t: 'Chiqishdagi xatolik $\\hat y - y$', what: 'Tarmoq javobi to‘g‘risidan qanchalik farq qiladi; ishora javob oshib yoki kamayib ketganini ko‘rsatadi.', rule: 'e_i = \\hat y_i - y_i', how: ['Tarmoq chiqishidan to‘g‘ri javobni ayiring.'], exIn: '$\\hat y = 2{,}5$, $y = 3$', ex: ['\\hat y - y = 2{,}5 - 3 = -0{,}5'], err: 'Tartib muhim: $y - \\hat y$ emas, $\\hat y - y$ — aks holda barcha gradiyentlar ishorasi teskari bo‘ladi.' },
        dloss: { t: '$L$ yo‘qotish', what: 'Bitta son — tarmoq shu misolda qanchalik adashdi. O‘qitish uni kamaytiradi.', rule: 'L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2\\quad\\text{yoki}\\quad L = -\\sum_k y_k\\ln\\hat y_k', how: ['$\\hat y_i - y_i$ ayirmalarni (yoki $\\hat y_k$ ehtimolliklarni) oling.', 'Shartdagi yo‘qotish formulasiga qo‘ying.'], exIn: '$\\hat y - y = -0{,}5$', ex: ['L = \\tfrac12\\cdot(-0{,}5)^2 = 0{,}125'], err: 'Kvadratik yo‘qotishda $\\tfrac12$ ko‘paytuvchi bor — u hosiladagi ikki bilan qisqaradi.' },
        dout: { t: 'Chiqish xatosi $\\delta^{[L]}_i$', what: 'Yo‘qotishning chiqish neyroni vaznli yig‘indisi bo‘yicha hosilasi — teskari o‘tish shundan boshlanadi.', rule: '\\delta^{[L]}_i = \\frac{\\partial L}{\\partial \\hat y_i}\\,\\varphi\'(z^{[L]}_i)', how: ['$\\frac{\\partial L}{\\partial \\hat y_i}$ ni toping: $\\tfrac12(\\hat y - y)^2$ uchun bu $\\hat y - y$.', 'Chiqish aktivatsiyasi hosilasiga $\\varphi\'(z)$ ko‘paytiring (chiziqli chiqishda u 1).', 'Sigmoida + binar kross-entropiya va softmax + kross-entropiya shunchaki $\\hat y - y$ beradi.'], exIn: '$\\hat y = 0{,}8$, $y = 1$, sigmoida va kross-entropiya', ex: ['\\delta = \\hat y - y = 0{,}8 - 1 = -0{,}2'], err: 'Chiqish nochiziqli, yo‘qotish kvadratik bo‘lsa, $\\varphi\'(z)$ ni unutmang.' },
        dgw: { t: 'Vazn gradiyenti $\\frac{\\partial L}{\\partial W^{[l]}_{ij}}$', what: '$W_{ij}$ vazn $a_j$ kirishni ko‘paytiradi va $i$-neyronga tushadi; uning gradiyenti — shu neyron xatosining shu kirishga ko‘paytmasi.', rule: '\\frac{\\partial L}{\\partial W^{[l]}_{ij}} = \\delta^{[l]}_i\\,a^{[l-1]}_j,\\qquad \\frac{\\partial L}{\\partial W^{[l]}} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}', how: ['Vazn olib boradigan neyronning $\\delta_i$ sini oling (birinchi indeks).', 'Pastki qatlamning $a_j$ kirishiga ko‘paytiring (ikkinchi indeks; birinchi qatlamda — $x_j$).'], exIn: '$\\delta_1 = -0{,}2$, $a_2 = 3$', ex: ['\\frac{\\partial L}{\\partial W_{12}} = -0{,}2\\cdot 3 = -0{,}6'], err: 'Gradiyent matritsasi $W$ shaklida: satr — qatlam neyroni, ustun — kirish.' },
      },
    },
    VERR: {
      ru: { dense: 'сеть: sizes — 2–4 числа от 1 до 4 (вход, слои), acts — по активации на слой (id | relu | sig | tanh; у выхода ещё softmax), loss — mse | bce (сигмоида на выходе, 0 ≤ y ≤ 1) | ce (softmax, y из нулей и одной единицы), W — матрицы n_l × n_{l−1}, b — векторы n_l, x — n₀ чисел, y — n_L чисел, весов не больше 24, η > 0, шагов 0–2' },
      en: { dense: 'network: sizes — 2–4 numbers from 1 to 4 (input, layers), acts — one activation per layer (id | relu | sig | tanh; softmax at the output too), loss — mse | bce (sigmoid output, 0 ≤ y ≤ 1) | ce (softmax, y of zeros and a single one), W — matrices n_l × n_{l−1}, b — vectors n_l, x — n₀ numbers, y — n_L numbers, at most 24 weights, η > 0, 0–2 steps' },
      uz: { dense: 'tarmoq: sizes — 1 dan 4 gacha 2–4 ta son (kirish, qatlamlar), acts — har qatlamga bitta aktivatsiya (id | relu | sig | tanh; chiqishda softmax ham), loss — mse | bce (chiqishda sigmoida, 0 ≤ y ≤ 1) | ce (softmax, y nollar va bitta birdan), W — n_l × n_{l−1} matritsalar, b — n_l vektorlar, x — n₀ ta son, y — n_L ta son, 24 tadan ko‘p bo‘lmagan vazn, η > 0, 0–2 qadam' },
    },
    CAT_OF: { order: 'sign' },
  };

  /* =================================================================================
   * Условие, разбор шага, памятка, итог
   * ================================================================================= */
  const vtex = (v, lang, d = 4, ntex) => '\\begin{bmatrix}' + v.map((a) => ntex(a, lang, d)).join(' \\\\ ') + '\\end{bmatrix}';
  const mtex = (M, lang, d = 4, ntex) => '\\begin{bmatrix}' + M.map((r) => r.map((a) => ntex(a, lang, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
  function statement(p, lang, K) {
    const s = p.dense;
    const X = TL(lang);
    const N = names(s);
    const nt = K.ntex;
    const f = '\\mathbf a^{[0]} = \\mathbf x,\\quad \\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]},\\quad \\mathbf a^{[l]} = \\varphi^{[l]}(\\mathbf z^{[l]}),\\quad \\hat{\\mathbf y} = \\mathbf a^{[' + N.Ln + ']}';
    const extra = [];
    extra.push(X.arch + ': ' + archText(s, lang) + '. ' + X.lossL + ': ' + LOSS_NAME[lang === 'en' || lang === 'uz' ? lang : 'ru'][s.loss] + '.');
    const lab = (arr, i) => (s.labels && arr && arr[i] ? ' (' + arr[i] + ')' : '');
    const xs = s.x.map((v, j) => '$' + N.xT(j + 1) + ' = ' + nt(v, lang) + '$' + lab(s.labels && s.labels.x, j)).join(', ');
    const ys = s.y.map((v, i) => '$' + N.yT(i + 1) + ' = ' + nt(v, lang) + '$' + lab(s.labels && s.labels.y, i)).join(', ');
    extra.push(X.data + ': ' + xs + '; ' + ys + '; ' + X.step + ' $\\eta = ' + nt(s.eta, lang) + '$.');
    const ws = s.W.map((M, k) => 'W^{[' + (k + 1) + ']} = ' + mtex(M, lang, 5, nt) + ',\\ \\mathbf b^{[' + (k + 1) + ']} = ' + vtex(s.b[k], lang, 5, nt)).join(',\\quad ');
    extra.push(X.start + ': $' + ws + '$');
    return { formula: f, short: 'Dense ' + archShort(s), task: X.task(s.steps), extra };
  }
  const EXPL = {
    ru: {
      fw: (l, list) => 'Слой ' + l + ': ' + list + '. Эти числа — вход следующего слоя; обратный проход возьмёт их для градиентов.',
      loss: (L, d) => 'Потери $' + L + '$.' + (d === null ? '' : d < 0 ? ' Меньше, чем до шага, — обучение идёт в нужную сторону.' : ' Больше, чем до шага: шаг $\\eta$ слишком велик для этой точки.'),
      out: 'Ошибка выхода: знак говорит, уменьшать или увеличивать взвешенную сумму выхода, модуль — насколько сильно потери на неё реагируют.',
      g: (l) => 'Градиенты слоя ' + l + ' готовы: у каждого веса свой — ошибка нейрона, куда он ведёт, на вход, который он умножает.',
      d: (l) => 'Ошибка слоя ' + l + ' собрана со всех нейронов выше (столбцы старой матрицы) и пропущена через производную активации.',
      up: (l) => 'Веса и сдвиги слоя ' + l + ' сдвинуты против своих градиентов.',
    },
    en: {
      fw: (l, list) => 'Layer ' + l + ': ' + list + '. These numbers are the input of the next layer; the backward pass will use them for the gradients.',
      loss: (L, d) => 'Loss $' + L + '$.' + (d === null ? '' : d < 0 ? ' Smaller than before the step — training goes the right way.' : ' Larger than before the step: the step $\\eta$ is too big for this point.'),
      out: 'Output error: the sign says whether to decrease or increase the output weighted sum, the magnitude how strongly the loss reacts to it.',
      g: (l) => 'Gradients of layer ' + l + ' are ready: each weight gets its own — the error of the neuron it leads into times the input it multiplies.',
      d: (l) => 'The error of layer ' + l + ' is collected from all neurons above (columns of the old matrix) and passed through the derivative of the activation.',
      up: (l) => 'The weights and biases of layer ' + l + ' moved against their gradients.',
    },
    uz: {
      fw: (l, list) => l + '-qatlam: ' + list + '. Bu sonlar keyingi qatlam kirishi; teskari o‘tish ularni gradiyentlar uchun oladi.',
      loss: (L, d) => 'Yo‘qotish $' + L + '$.' + (d === null ? '' : d < 0 ? ' Qadamdan oldingidan kichik — o‘qitish to‘g‘ri tomonga ketyapti.' : ' Qadamdan oldingidan katta: $\\eta$ qadam bu nuqta uchun juda katta.'),
      out: 'Chiqish xatosi: ishora chiqish vaznli yig‘indisini kamaytirish yoki oshirishni, modul esa yo‘qotish unga qanchalik kuchli javob berishini aytadi.',
      g: (l) => l + '-qatlam gradiyentlari tayyor: har bir vaznniki o‘zi — u boradigan neyron xatosi u ko‘paytiradigan kirishga.',
      d: (l) => l + '-qatlam xatosi yuqoridagi barcha neyronlardan (eski matritsa ustunlari) yig‘ildi va aktivatsiya hosilasidan o‘tkazildi.',
      up: (l) => l + '-qatlam vazn va siljishlari o‘z gradiyentlariga qarshi siljidi.',
    },
  };
  function explain(p, s, lang, K) {
    const X = EXPL[lang] || EXPL.ru;
    const v = (f) => K.ntex(f.value, lang, 4);
    const D = { it: runOf(p.dense, s.t + 1) };
    switch (s.type) {
      case 'dense.fw':
      case 'dense.fwOut': return X.fw(s.layer, s.fields.map((f) => '$' + f.lhs + ' = ' + v(f) + '$').join(', '));
      case 'dense.loss': return X.loss(names(p.dense).LT(s.t) + ' = ' + K.ntex(D.it[s.t].L, lang, 5), s.t ? D.it[s.t].L - D.it[s.t - 1].L : null);
      case 'dense.out': return X.out;
      case 'dense.g': return X.g(s.layer);
      case 'dense.d': return X.d(s.layer);
      case 'dense.up': return X.up(s.layer);
      default: return '';
    }
  }
  const HOWTO = {
    ru: { title: 'Как решать', link: 'Подробно — в уроке', items: ['A. Прямой проход слой за слоем: $z_i = \\sum_j W_{ij}a_j + b_i$, $a_i = \\varphi(z_i)$.', 'B. Ошибка $\\hat y - y$ и потери $L$.', 'C. Обратный проход: $\\boldsymbol\\delta^{[L]}$, затем для каждого слоя $\\frac{\\partial L}{\\partial W} = \\boldsymbol\\delta\\,\\mathbf a^{\\mathsf T}$, $\\frac{\\partial L}{\\partial \\mathbf b} = \\boldsymbol\\delta$ и $\\boldsymbol\\delta$ слоя ниже: $(W)^{\\mathsf T}\\boldsymbol\\delta \\odot \\varphi\'(\\mathbf z)$.', 'D. Обновление: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.', 'E. Проверка: прямой проход с новыми весами — потери должны уменьшиться.'] },
    en: { title: 'How to solve', link: 'In detail — in the lesson', items: ['A. Forward pass layer by layer: $z_i = \\sum_j W_{ij}a_j + b_i$, $a_i = \\varphi(z_i)$.', 'B. The error $\\hat y - y$ and the loss $L$.', 'C. Backward pass: $\\boldsymbol\\delta^{[L]}$, then for each layer $\\frac{\\partial L}{\\partial W} = \\boldsymbol\\delta\\,\\mathbf a^{\\mathsf T}$, $\\frac{\\partial L}{\\partial \\mathbf b} = \\boldsymbol\\delta$ and $\\boldsymbol\\delta$ of the layer below: $(W)^{\\mathsf T}\\boldsymbol\\delta \\odot \\varphi\'(\\mathbf z)$.', 'D. Update: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.', 'E. Check: a forward pass with the new weights — the loss should go down.'] },
    uz: { title: 'Qanday yechish', link: 'Batafsil — darsda', items: ['A. Qatlamma-qatlam to‘g‘ri o‘tish: $z_i = \\sum_j W_{ij}a_j + b_i$, $a_i = \\varphi(z_i)$.', 'B. $\\hat y - y$ xatolik va $L$ yo‘qotish.', 'C. Teskari o‘tish: $\\boldsymbol\\delta^{[L]}$, keyin har bir qatlam uchun $\\frac{\\partial L}{\\partial W} = \\boldsymbol\\delta\\,\\mathbf a^{\\mathsf T}$, $\\frac{\\partial L}{\\partial \\mathbf b} = \\boldsymbol\\delta$ va pastki qatlam $\\boldsymbol\\delta$ si: $(W)^{\\mathsf T}\\boldsymbol\\delta \\odot \\varphi\'(\\mathbf z)$.', 'D. Yangilash: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.', 'E. Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish — yo‘qotish kamayishi kerak.'] },
  };
  function howto(p, lang) {
    const H = HOWTO[lang] || HOWTO.ru;
    return { title: H.title, items: H.items.slice(), lesson: '8.3', anchor: 'equations', link: H.link + ' 8.3' };
  }
  const SUMT = { ru: { t: '$t$', L: 'потери $L^{(t)}$', yh: '$\\hat{\\mathbf y}^{(t)}$' }, en: { t: '$t$', L: 'loss $L^{(t)}$', yh: '$\\hat{\\mathbf y}^{(t)}$' }, uz: { t: '$t$', L: 'yo‘qotish $L^{(t)}$', yh: '$\\hat{\\mathbf y}^{(t)}$' } };
  function summary(p, lang, K) {
    const ok = (p.st && p.st.ok) || {};
    const s = p.dense;
    const Ln = s.sizes.length - 1;
    const it = runOf(s, s.steps + 3);
    const T2 = SUMT[lang] || SUMT.ru;
    const rows = [];
    for (let t = 0; t < it.length; t++) {
      if (!(ok['loss_' + t] === 1 || ok['loss_' + t] === 2)) continue;
      rows.push(['$' + t + '$', '$(' + it[t].fw.a[Ln].map((v) => K.ntex(v, lang, 4)).join(lang === 'en' ? ',\\ ' : ';\\ ') + ')$', '$' + K.ntex(it[t].L, lang, 5) + '$']);
    }
    return { head: [T2.t, T2.yh, T2.L], rows };
  }

  /* =================================================================================
   * Проверка условия (от ИИ, из набора, из конструктора «Своя сеть»)
   * ================================================================================= */
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(isNum);
  /** Нормализованная сеть или null (без вычислений). */
  function readSpec(q) {
    if (!q || !Array.isArray(q.sizes)) return null;
    const sizes = q.sizes.map((v) => Math.round(Number(v)));
    const Ln = sizes.length - 1;
    if (Ln < 1 || Ln > MAX_LAYERS || sizes.some((n) => !(n >= 1 && n <= MAX_N))) return null;
    if (!Array.isArray(q.acts) || q.acts.length !== Ln) return null;
    const acts = q.acts.map(String);
    if (acts.some((a, k) => !(k === Ln - 1 ? OUT_ACTS : ACTS).includes(a))) return null;
    const loss = String(q.loss);
    if (!LOSSES.includes(loss)) return null;
    if (!Array.isArray(q.W) || q.W.length !== Ln || !Array.isArray(q.b) || q.b.length !== Ln) return null;
    for (let l = 1; l <= Ln; l++) {
      const M = q.W[l - 1];
      if (!Array.isArray(M) || M.length !== sizes[l] || !M.every((row) => nums(row, sizes[l - 1]))) return null;
      if (!nums(q.b[l - 1], sizes[l])) return null;
    }
    if (sizes.slice(1).reduce((s, n, k) => s + n * sizes[k], 0) > MAX_W) return null;
    if (!nums(q.x, sizes[0]) || !nums(q.y, sizes[Ln])) return null;
    const eta = Number(q.eta);
    const steps = Math.round(Number(q.steps));
    if (!(eta > 0 && eta <= 10) || !(steps >= 0 && steps <= 2)) return null;
    const out = acts[Ln - 1];
    if (out === 'softmax' && (loss !== 'ce' || sizes[Ln] < 2)) return null;
    if (loss === 'ce' && (out !== 'softmax' || !q.y.every((v) => v === 0 || v === 1) || q.y.reduce((s, v) => s + v, 0) !== 1)) return null;
    if (loss === 'bce' && (out !== 'sig' || !q.y.every((v) => v >= 0 && v <= 1))) return null;
    const spec = { sizes, acts, loss, x: q.x.slice(), y: q.y.slice(), W: q.W.map((M) => M.map((r) => r.slice())), b: q.b.map((v) => v.slice()), eta, steps };
    const lab = q.labels;
    if (lab && typeof lab === 'object') {
      const clean = (a, n) => (Array.isArray(a) ? a.slice(0, n).map((x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 24)) : []);
      const lx = clean(lab.x, sizes[0]);
      const ly = clean(lab.y, sizes[Ln]);
      if (lx.some(Boolean) || ly.some(Boolean)) spec.labels = { x: lx, y: ly };
    }
    return spec;
  }
  /** Ошибки численного устройства сети: излом ReLU, переполнение. */
  function numErrors(spec, U) {
    const it = run(spec, U);
    const errs = [];
    const Ln = spec.sizes.length - 1;
    const kink = it.slice(0, U + 1).some((r) => r.fw.z.some((zl, l) => l > 0 && spec.acts[l - 1] === 'relu' && zl.some((v) => Math.abs(v) < 1e-9)));
    if (kink) errs.push('kink');
    const all = [];
    it.forEach((r) => {
      all.push(r.L);
      for (let l = 1; l <= Ln; l++) all.push(...r.fw.z[l], ...r.fw.a[l], ...r.bw.delta[l]);
      r.net.W.forEach((M) => M.forEach((row) => all.push(...row)));
    });
    if (!all.every((v) => isNum(v) && Math.abs(v) < BIG)) errs.push('blow');
    if (spec.loss !== 'mse' && it.some((r) => r.fw.a[Ln].some((v) => v <= 1e-12 || v >= 1 - 1e-12))) errs.push('blow');
    return errs;
  }
  function validate(r, p, errors, lang, K) {
    const V = (K.S(lang) && null) || null;
    void V;
    const spec = readSpec(r.dense);
    const VE = (tables.VERR[lang] || tables.VERR.ru).dense;
    if (!spec) {
      errors.push(VE);
      return;
    }
    const E2 = numErrors(spec, spec.steps + 1);
    const VV = { ru: { kink: 'входы ReLU не должны попадать в излом: z = 0', blow: 'числа слишком велики или не определены' }, en: { kink: 'ReLU inputs must not hit the kink: z = 0', blow: 'the numbers are too large or undefined' }, uz: { kink: 'ReLU kirishlari sinish nuqtasiga tushmasligi kerak: z = 0', blow: 'sonlar juda katta yoki aniqlanmagan' } };
    E2.forEach((e) => errors.push((VV[lang] || VV.ru)[e]));
    if (!errors.length) p.dense = spec;
  }
  /** Ответы модели для сверки: потери до шага и градиент сдвигов первого слоя. */
  const answers = (D) => [['out', D.it[0].L], ['grad', D.it[0].bw.db[0]]];
  const more = {
    max: () => 3,
    steps: (p) => p.dense.steps,
    can: (p, U) => numErrors(p.dense, U).length === 0,
  };
  const moreNote = (p, lang) => TL(lang).moreNote(p.dense.steps);

  /* =================================================================================
   * Полная расшифровка: лист A–E
   * ================================================================================= */
  const SH = {
    ru: {
      A: 'Прямой проход (forward pass)', B: 'Ошибка: прямой проход закончен', C: 'Обратный проход (backpropagation)', D: (eta) => 'Обновление: все параметры сразу, $\\eta = ' + eta + '$', E: 'Проверка: новые веса на том же примере',
      input: 'Вход сети', inputLabels: (s) => 'Вход: ' + s,
      layerM: (l) => 'Слой ' + l + ' в матричном виде', neuron: (l, i, Ln) => 'Слой ' + l + ', ' + (l === Ln ? 'выходной ' : '') + 'нейрон ' + i + ': строка ' + i + ' матрицы $W^{[' + l + ']}$',
      actItem: (l, a, Ln) => (l === Ln ? 'Выход сети $\\hat{\\mathbf y}$: активация ' + a : 'Выход слоя ' + l + ': активация ' + a), actLin: 'линейная активация: $\\mathbf a = \\mathbf z$',
      err: (y) => 'Сравнение с правильным ответом' + (y ? ' (' + y + ')' : ''), loss: 'Потери',
      dOut: (Ln) => 'Ошибка выхода $\\boldsymbol\\delta^{[' + Ln + ']} = \\frac{\\partial L}{\\partial \\mathbf z^{[' + Ln + ']}}$', dOutWhy: { id: 'линейный выход и квадратичные потери: $\\varphi\' = 1$, остаётся $\\hat{\\mathbf y} - \\mathbf y$', bce: 'сигмоида и перекрёстная энтропия: $\\frac{\\partial L}{\\partial \\hat y}\\,\\sigma\'(z) = \\frac{\\hat y - y}{\\hat y(1 - \\hat y)}\\cdot\\hat y(1 - \\hat y) = \\hat y - y$', ce: 'softmax и перекрёстная энтропия: $\\frac{\\partial L}{\\partial z_k} = \\sum_i \\frac{\\partial L}{\\partial \\hat y_i}\\frac{\\partial \\hat y_i}{\\partial z_k} = \\hat y_k - y_k$', gen: 'цепное правило: производная потерь по выходу, умноженная поэлементно на производную активации' },
      grad: (l) => 'Градиенты слоя ' + l + ': ошибка $\\boldsymbol\\delta^{[' + l + ']}$ × вход слоя $\\mathbf a^{[' + (l - 1) + ']}$', delta: (l) => 'Ошибка слоя ' + l + ': $\\boldsymbol\\delta^{[' + (l + 1) + ']}$ идёт назад через старые $W^{[' + (l + 1) + ']}$', phi: (l) => 'Производная активации слоя ' + l,
      upd: (l) => 'Слой ' + l + ': $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$', updE: (l) => 'Слой ' + l + ' поэлементно',
      re: 'Повторный прямой проход с новыми весами (без округления)', cmp: 'Что изменилось', lossDown: (k) => 'потери уменьшились в ' + k + ' раза', lossUp: 'потери выросли: шаг $\\eta$ слишком велик',
    },
    en: {
      A: 'Forward pass', B: 'Error: the forward pass is over', C: 'Backward pass (backpropagation)', D: (eta) => 'Update: all parameters at once, $\\eta = ' + eta + '$', E: 'Check: the new weights on the same example',
      input: 'Network input', inputLabels: (s) => 'Input: ' + s,
      layerM: (l) => 'Layer ' + l + ' in matrix form', neuron: (l, i, Ln) => 'Layer ' + l + ', ' + (l === Ln ? 'output ' : '') + 'neuron ' + i + ': row ' + i + ' of $W^{[' + l + ']}$',
      actItem: (l, a, Ln) => (l === Ln ? 'Network output $\\hat{\\mathbf y}$: activation ' + a : 'Output of layer ' + l + ': activation ' + a), actLin: 'linear activation: $\\mathbf a = \\mathbf z$',
      err: (y) => 'Comparison with the correct answer' + (y ? ' (' + y + ')' : ''), loss: 'Loss',
      dOut: (Ln) => 'Output error $\\boldsymbol\\delta^{[' + Ln + ']} = \\frac{\\partial L}{\\partial \\mathbf z^{[' + Ln + ']}}$', dOutWhy: { id: 'linear output and squared loss: $\\varphi\' = 1$, what remains is $\\hat{\\mathbf y} - \\mathbf y$', bce: 'sigmoid and cross-entropy: $\\frac{\\partial L}{\\partial \\hat y}\\,\\sigma\'(z) = \\frac{\\hat y - y}{\\hat y(1 - \\hat y)}\\cdot\\hat y(1 - \\hat y) = \\hat y - y$', ce: 'softmax and cross-entropy: $\\frac{\\partial L}{\\partial z_k} = \\sum_i \\frac{\\partial L}{\\partial \\hat y_i}\\frac{\\partial \\hat y_i}{\\partial z_k} = \\hat y_k - y_k$', gen: 'the chain rule: the derivative of the loss with respect to the output, times the derivative of the activation elementwise' },
      grad: (l) => 'Gradients of layer ' + l + ': error $\\boldsymbol\\delta^{[' + l + ']}$ × layer input $\\mathbf a^{[' + (l - 1) + ']}$', delta: (l) => 'Error of layer ' + l + ': $\\boldsymbol\\delta^{[' + (l + 1) + ']}$ goes back through the old $W^{[' + (l + 1) + ']}$', phi: (l) => 'Derivative of the activation of layer ' + l,
      upd: (l) => 'Layer ' + l + ': $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$', updE: (l) => 'Layer ' + l + ' elementwise',
      re: 'Forward pass again with the new weights (unrounded)', cmp: 'What changed', lossDown: (k) => 'the loss became ' + k + ' times smaller', lossUp: 'the loss went up: the step $\\eta$ is too big',
    },
    uz: {
      A: 'To‘g‘ri o‘tish (forward pass)', B: 'Xatolik: to‘g‘ri o‘tish tugadi', C: 'Teskari o‘tish (backpropagation)', D: (eta) => 'Yangilash: barcha parametrlar birdaniga, $\\eta = ' + eta + '$', E: 'Tekshiruv: yangi vaznlar shu namunada',
      input: 'Tarmoq kirishi', inputLabels: (s) => 'Kirish: ' + s,
      layerM: (l) => l + '-qatlam, matritsa ko‘rinishi', neuron: (l, i, Ln) => l + '-qatlam, ' + (l === Ln ? 'chiqish ' : '') + i + '-neyron: $W^{[' + l + ']}$ ning ' + i + '-satri',
      actItem: (l, a, Ln) => (l === Ln ? 'Tarmoq chiqishi $\\hat{\\mathbf y}$: aktivatsiya ' + a : l + '-qatlam chiqishi: aktivatsiya ' + a), actLin: 'chiziqli aktivatsiya: $\\mathbf a = \\mathbf z$',
      err: (y) => 'To‘g‘ri javob bilan solishtirish' + (y ? ' (' + y + ')' : ''), loss: 'Yo‘qotish',
      dOut: (Ln) => 'Chiqish xatosi $\\boldsymbol\\delta^{[' + Ln + ']} = \\frac{\\partial L}{\\partial \\mathbf z^{[' + Ln + ']}}$', dOutWhy: { id: 'chiziqli chiqish va kvadratik yo‘qotish: $\\varphi\' = 1$, $\\hat{\\mathbf y} - \\mathbf y$ qoladi', bce: 'sigmoida va kross-entropiya: $\\frac{\\partial L}{\\partial \\hat y}\\,\\sigma\'(z) = \\frac{\\hat y - y}{\\hat y(1 - \\hat y)}\\cdot\\hat y(1 - \\hat y) = \\hat y - y$', ce: 'softmax va kross-entropiya: $\\frac{\\partial L}{\\partial z_k} = \\sum_i \\frac{\\partial L}{\\partial \\hat y_i}\\frac{\\partial \\hat y_i}{\\partial z_k} = \\hat y_k - y_k$', gen: 'zanjir qoidasi: yo‘qotishning chiqish bo‘yicha hosilasi aktivatsiya hosilasiga elementlab ko‘paytirilgan' },
      grad: (l) => l + '-qatlam gradiyentlari: $\\boldsymbol\\delta^{[' + l + ']}$ xato × qatlam kirishi $\\mathbf a^{[' + (l - 1) + ']}$', delta: (l) => l + '-qatlam xatosi: $\\boldsymbol\\delta^{[' + (l + 1) + ']}$ eski $W^{[' + (l + 1) + ']}$ orqali orqaga o‘tadi', phi: (l) => l + '-qatlam aktivatsiyasi hosilasi',
      upd: (l) => l + '-qatlam: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$', updE: (l) => l + '-qatlam elementlab',
      re: 'Yangi vaznlar bilan qayta to‘g‘ri o‘tish (yaxlitlanmagan)', cmp: 'Nima o‘zgardi', lossDown: (k) => 'yo‘qotish ' + k + ' marta kamaydi', lossUp: 'yo‘qotish oshdi: $\\eta$ qadam juda katta',
    },
  };
  /**
   * Лист расшифровки шага обучения t: {t, blocks: [{key: A…E, title, graph: fw|bw|up|re, items: [{id, title,
   * steps: [ключи шагов ленты], lines: [{tex, form: m|e}], hl}]}]}. form: m — матричная запись, e — поэлементная.
   * hl — что выделить на рисунке: {phase, layer, node?, edges?: 'in'|'out'}.
   */
  function sheet(p, lang, t, K) {
    const s = p.dense;
    const X = SH[lang] || SH.ru;
    const N = names(s);
    const { Ln, nL } = N;
    const it = runOf(s, t + 1);
    const r = it[t];
    const r2 = it[t + 1];
    const net = r.net;
    const bw = r.bw;
    // малые числа — не меньше трёх значащих цифр: 0,000596, а не 0,0006 (иначе выкладки «не сходятся»)
    const dg = (x, d) => (x && Math.abs(x) < 0.01 ? Math.max(d, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : d);
    const nt = (x, d = 4) => K.ntex(x, lang, dg(x, d));
    const pn = (x, d = 4) => K.pn(x, lang, dg(x, d));
    const V = (v, d = 4) => '\\begin{bmatrix}' + v.map((a) => nt(a, d)).join(' \\\\ ') + '\\end{bmatrix}';
    const M = (A, d = 4) => '\\begin{bmatrix}' + A.map((row) => row.map((a) => nt(a, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    const Mraw = (A) => '\\begin{bmatrix}' + A.map((row) => row.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    const Vraw = (v) => '\\begin{bmatrix}' + v.join(' \\\\ ') + '\\end{bmatrix}';
    const RT = (v, d = 4) => '\\begin{bmatrix}' + v.map((a) => nt(a, d)).join(' & ') + '\\end{bmatrix}';
    /** Сумма чисел со знаками: a − b + c. */
    const sum = (vals, d = 4) => vals.map((v, k) => (k === 0 ? nt(v, d) : v < 0 ? ' - ' + nt(-v, d) : ' + ' + nt(v, d))).join('');
    const blocks = [];
    const item = (title, steps, lines, hl) => ({ title, steps, lines, hl: hl || null });
    const m = (tex) => ({ tex, form: 'm' });
    const e = (tex) => ({ tex, form: 'e' });
    const fKey = (l, tt) => 'f' + l + '_' + tt;
    /** «Подробнее» у строк листа: поэлементные выкладки MC.nnBase.steps (без модуля — строки без раскрытия). */
    const XP = MC.nnBase && MC.nnBase.steps ? MC.nnBase.steps(nt, pn, lang) : null;
    const mo = (line, f) => (XP ? Object.assign(line, { more: f() }) : line);
    const act = (l) => s.acts[l - 1];
    /** Прямой проход итерации tt: пункты по слоям. */
    const fwItems = (R, tt, full) => {
      const out = [];
      for (let l = 1; l <= Ln; l++) {
        const nw = R.net;
        const prev = R.fw.a[l - 1];
        const z = R.fw.z[l];
        const a = R.fw.a[l];
        const A = act(l);
        const k = fKey(l, tt);
        const inV = l === 1 ? '\\mathbf x' : N.aV(l - 1, tt);
        out.push(item(X.layerM(l), [k], [
          mo(m(N.zV(l, tt) + ' = ' + N.WV(l, tt) + inV + ' + ' + N.bV(l, tt) + ' = ' + M(nw.W[l - 1]) + V(prev) + ' + ' + V(nw.b[l - 1]) + ' = ' + V(z)),
            () => z.map((zv, i) => ({ tex: N.zT(l, i + 1, tt) + ' = ' + nw.W[l - 1][i].map((w, j) => pn(w) + '\\cdot ' + pn(prev[j])).join(' + ') + ' + ' + pn(nw.b[l - 1][i]) + ' = ' + nt(zv), c: ['matvec', 'affine'],
              more: XP.dot(nw.W[l - 1][i], prev, nw.b[l - 1][i], (j) => N.WT(l, i + 1, j + 1, tt) + N.aT(l - 1, j + 1, tt)) }))),
        ], { phase: 'fw', layer: l }));
        if (full) {
          for (let i = 1; i <= s.sizes[l]; i++) {
            const row = nw.W[l - 1][i - 1];
            const sym = row.map((_, j) => N.WT(l, i, j + 1, tt) + N.aT(l - 1, j + 1, tt)).join(' + ') + ' + ' + N.bT(l, i, tt);
            const numl = row.map((w, j) => pn(w) + '\\cdot ' + pn(prev[j])).join(' + ') + ' + ' + pn(nw.b[l - 1][i - 1]);
            const prods = row.map((w, j) => w * prev[j]).concat([nw.b[l - 1][i - 1]]);
            out.push(item(X.neuron(l, i, Ln), [k], [
              e(N.zT(l, i, tt) + ' = ' + sym),
              e('= ' + numl),
              mo(e('= ' + sum(prods) + ' = ' + nt(z[i - 1])), () => XP.dot(row, prev, nw.b[l - 1][i - 1], (j) => N.WT(l, i, j + 1, tt) + N.aT(l - 1, j + 1, tt))),
            ], { phase: 'fw', layer: l, node: i, edges: 'in' }));
          }
        }
        if (A === 'id') {
          if (l < Ln) out.push(item(X.actItem(l, ACT_NAME[lang][A], Ln), [k], [m(N.aV(l, tt) + ' = \\mathbf z' + ls(l, tt) + ' = ' + V(a))], { phase: 'fw', layer: l }));
          continue;
        }
        const lines = [mo(m(N.aV(l, tt) + ' = ' + (A === 'softmax' ? '\\operatorname{softmax}' : A === 'sig' ? '\\sigma' : A === 'tanh' ? '\\tanh' : '\\operatorname{ReLU}') + '(\\mathbf z' + ls(l, tt) + ') = ' + V(a)),
          () => a.map((av, i) => ({ tex: N.aT(l, i + 1, tt) + ' = ' + nt(av), more: A === 'softmax' ? XP.softmax(z, i) : XP.act(A, z[i], av) })))];
        if (full) {
          const sumE = A === 'softmax' ? seq(z.map(Math.exp)) : 0;
          for (let i = 1; i <= s.sizes[l]; i++) {
            const zv = z[i - 1];
            const av = a[i - 1];
            const zi = N.zT(l, i, tt);
            const ai = N.aT(l, i, tt);
            const at = lines.length;
            if (A === 'sig') lines.push(e(ai + ' = \\sigma(' + zi + ') = \\frac{1}{1 + e^{-' + zi + '}} = \\frac{1}{1 + e^{' + nt(-zv) + '}} = \\frac{1}{1 + ' + nt(Math.exp(-zv)) + '} = ' + nt(av)));
            else if (A === 'tanh') lines.push(e(ai + ' = \\tanh ' + zi + ' = \\frac{e^{' + zi + '} - e^{-' + zi + '}}{e^{' + zi + '} + e^{-' + zi + '}} = \\tanh(' + nt(zv) + ') = ' + nt(av)));
            else if (A === 'relu') lines.push(e(ai + ' = \\max(0,\\ ' + zi + ') = \\max(0,\\ ' + nt(zv) + ') = ' + nt(av)));
            else {
              const den = z.map((zz) => 'e^{' + nt(zz) + '}').join(' + ');
              lines.push(e(ai + ' = \\frac{e^{' + zi + '}}{\\sum_k e^{z' + ls(l, tt) + '_k}} = \\frac{e^{' + nt(zv) + '}}{' + den + '} = \\frac{' + nt(Math.exp(zv)) + '}{' + nt(sumE) + '} = ' + nt(av)));
            }
            if (lines[at]) mo(lines[at], () => (A === 'softmax' ? XP.softmax(z, i - 1) : XP.act(A, zv, av)));
          }
        }
        out.push(item(X.actItem(l, ACT_NAME[lang][A], Ln), [k], lines, { phase: 'fw', layer: l }));
      }
      return out;
    };
    // ---------- A
    const labs = s.labels && s.labels.x && s.labels.x.some(Boolean) ? s.labels.x.map((x, j) => '$' + N.xT(j + 1) + '$ — ' + (x || '…')).join(', ') : '';
    blocks.push({ key: 'A', title: X.A, graph: 'fw', items: [item(labs ? X.inputLabels(labs) : X.input, [], [m('\\mathbf x = ' + V(s.x))], { phase: 'fw', layer: 0 })].concat(fwItems(r, t, true)) });
    // ---------- B
    const yh = r.fw.a[Ln];
    const lk = 'loss_' + t;
    const bItems = [];
    const ylab = s.labels && s.labels.y && s.labels.y.some(Boolean) ? s.labels.y.filter(Boolean).join(', ') : '';
    const yV = nL > 1 ? '\\mathbf y' : 'y';
    const yhV = nL > 1 ? '\\hat{\\mathbf y}' + ts(t) : '\\hat y' + ts(t);
    const vec = (v) => (nL > 1 ? V(v) : nt(v[0]));
    if (s.loss === 'mse') {
      const ev = yh.map((v, i) => v - s.y[i]);
      bItems.push(item(X.err(ylab), [lk], [m(yhV + ' - ' + yV + ' = ' + vec(yh) + ' - ' + vec(s.y) + ' = ' + vec(ev))], { phase: 'fw', layer: Ln }));
      const sq = ev.map((v) => K.sqTex(pn(v))).join(' + ');
      const head = nL > 1 ? '\\tfrac12\\sum_i(\\hat y_i - y_i)^{2} = \\tfrac12\\bigl(' + sq + '\\bigr)' : '\\tfrac12(\\hat y - y)^{2} = \\tfrac12\\cdot ' + sq;
      bItems.push(item(X.loss, [lk], [
        mo(m(N.LT(t) + ' = ' + head + ' = \\tfrac12\\cdot ' + nt(seq(ev.map((v) => v * v))) + ' = ' + nt(r.L, 5)), () => yh.map((v, i) => ({ tex: '\\tfrac12(' + nt(v) + ' - ' + pn(s.y[i]) + ')^{2} = ' + nt((v - s.y[i]) ** 2 / 2, 5), c: ['mse'], more: XP.mse(v, s.y[i], 5) })).concat(nL > 1 ? [{ tex: '\\tfrac12\\bigl(' + XP.plus(ev.map((v) => v * v)) + '\\bigr) = ' + nt(r.L, 5), c: ['sum', 'mse'] }] : [])),
      ], { phase: 'fw', layer: Ln }));
    } else if (s.loss === 'bce') {
      const terms = yh.map((a, i) => (s.y[i] ? nt(s.y[i]) + '\\ln ' + nt(a) : '') + (1 - s.y[i] ? (s.y[i] ? ' + ' : '') + nt(1 - s.y[i]) + '\\ln(1 - ' + nt(a) + ')' : '')).join(' + ');
      bItems.push(item(X.loss, [lk], [
        mo(m(N.LT(t) + ' = -\\sum_i\\bigl(y_i\\ln\\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr) = -\\bigl(' + terms + '\\bigr) = ' + nt(r.L, 5)),
          () => yh.flatMap((a, i) => [a, 1 - a].filter((_, q) => (q ? 1 - s.y[i] : s.y[i])).map((v) => ({ tex: '\\ln ' + nt(v) + ' = ' + nt(Math.log(v)), c: ['ln'] })))
            .concat([{ tex: '-\\bigl(' + XP.plus(yh.map((a, i) => (s.y[i] ? s.y[i] * Math.log(a) : 0) + (1 - s.y[i] ? (1 - s.y[i]) * Math.log(1 - a) : 0))) + '\\bigr) = ' + nt(r.L, 5), c: ['bce'] }])),
      ], { phase: 'fw', layer: Ln }));
    } else {
      const c = s.y.indexOf(1);
      bItems.push(item(X.loss, [lk], [
        mo(m(N.LT(t) + ' = -\\sum_k y_k\\ln\\hat y_k = -\\ln\\hat y_{' + (c + 1) + '} = -\\ln ' + nt(yh[c]) + ' = ' + nt(r.L, 5)), () => [{ tex: '\\ln ' + nt(yh[c]) + ' = ' + nt(Math.log(yh[c])), c: ['ln'] }, { tex: '-(' + nt(Math.log(yh[c])) + ') = ' + nt(r.L, 5), c: ['ce'] }]),
      ], { phase: 'fw', layer: Ln }));
    }
    blocks.push({ key: 'B', title: X.B, graph: null, items: bItems });
    // ---------- C
    const cItems = [];
    const A = act(Ln);
    const ok = 'o_' + t;
    const dL = bw.delta[Ln];
    const why = bw.simple ? (s.loss === 'ce' ? 'ce' : 'bce') : A === 'id' ? 'id' : 'gen';
    const dl = [m(N.dV(Ln, t) + ' = \\frac{\\partial L}{\\partial \\mathbf z^{[' + Ln + ']}} = \\frac{\\partial L}{\\partial \\hat{\\mathbf y}} \\odot \\varphi\'(\\mathbf z^{[' + Ln + ']})')];
    dl.push({ tex: X.dOutWhy[why], form: 'm', text: true });
    if (why === 'gen') {
      dl.push(m('\\frac{\\partial L}{\\partial \\hat{\\mathbf y}} = \\hat{\\mathbf y} - \\mathbf y = ' + V(yh.map((v, i) => v - s.y[i])) + ',\\quad \\varphi\'(\\mathbf z^{[' + Ln + ']}) = ' + V(bw.phi[Ln])));
      yh.forEach((av, i) => {
        const zi = N.zT(Ln, i + 1, t);
        const zv = r.fw.z[Ln][i];
        const ph = A === 'sig' ? "\\sigma'(" + zi + ') = \\hat y(1 - \\hat y) = ' + nt(av) + '\\cdot(1 - ' + nt(av) + ')' : A === 'tanh' ? "\\tanh'(" + zi + ') = 1 - \\hat y^{2} = 1 - ' + K.sqTex(pn(av)) : "\\operatorname{ReLU}'(" + zi + ') = [\\,' + nt(zv) + ' > 0\\,]';
        dl.push(mo(e(ph + ' = ' + nt(bw.phi[Ln][i])), () => XP.dact(A, zv, av, bw.phi[Ln][i])));
        dl.push(mo(e(N.dT(Ln, i + 1, t) + ' = (' + N.yh(i + 1, t) + ' - ' + N.yT(i + 1) + ")\\cdot\\varphi'(" + zi + ') = (' + nt(av) + ' - ' + pn(s.y[i]) + ')\\cdot ' + pn(bw.phi[Ln][i]) + ' = ' + nt(dL[i])), () => [XP.prod(av - s.y[i], bw.phi[Ln][i])]));
      });
    } else {
      yh.forEach((av, i) => dl.push(e(N.dT(Ln, i + 1, t) + ' = ' + N.yh(i + 1, t) + ' - ' + N.yT(i + 1) + ' = ' + nt(av) + ' - ' + pn(s.y[i]) + ' = ' + nt(dL[i]))));
    }
    dl.push(m(N.dV(Ln, t) + ' = ' + V(dL)));
    cItems.push(item(X.dOut(Ln), [ok], dl, { phase: 'bw', layer: Ln }));
    for (let l = Ln; l >= 1; l--) {
      const gk = 'g' + l + '_' + t;
      const inp = r.fw.a[l - 1];
      const d = bw.delta[l];
      const inV = l === 1 ? '\\mathbf x' : N.aV(l - 1, t);
      const prodM = d.map((dv) => inp.map((av) => pn(dv) + '\\cdot ' + pn(av)));
      cItems.push(item(X.grad(l), [gk], [
        m('\\frac{\\partial L}{\\partial W^{[' + l + ']}} = ' + N.dV(l, t) + '\\,{' + inV + '}^{\\mathsf T} = ' + V(d) + RT(inp)),
        mo(e('= ' + Mraw(prodM)), () => d.flatMap((dv, i) => inp.map((av, j) => Object.assign(XP.prod(dv, av, '\\frac{\\partial L}{\\partial w_{' + (i + 1) + (j + 1) + '}}'), { c: ['outer'] })))),
        m('= ' + M(bw.dW[l - 1])),
        m('\\frac{\\partial L}{\\partial \\mathbf b^{[' + l + ']}} = ' + N.dV(l, t) + ' = ' + V(bw.db[l - 1])),
      ], { phase: 'bw', layer: l, edges: 'in' }));
      if (l === 1) break;
      const k = l - 1;
      const dk = 'd' + k + '_' + t;
      const Wt = net.W[l - 1][0].map((_, j) => net.W[l - 1].map((row) => row[j]));
      const backSym = Wt.map((col) => col.map((w, i) => pn(w) + '\\cdot ' + pn(d[i])).join(' + '));
      const Ak = act(k);
      const lines = [
        m(N.dV(k, t) + ' = (W^{[' + l + ']})^{\\mathsf T}' + N.dV(l, t) + ' \\odot \\varphi\'(\\mathbf z^{[' + k + ']})'),
        m('(W^{[' + l + ']})^{\\mathsf T}' + N.dV(l, t) + ' = ' + M(Wt) + V(d) + ' = ' + Vraw(backSym) + ' = ' + V(bw.back[k])),
      ];
      if (Ak === 'id') lines.push({ tex: X.actLin.replace('\\mathbf a = \\mathbf z', '\\varphi\' = 1'), form: 'm', text: true });
      else {
        lines.push(m('\\varphi\'(\\mathbf z^{[' + k + ']}) = ' + V(bw.phi[k])));
        r.fw.z[k].forEach((zv, j) => {
          const av = r.fw.a[k][j];
          const zi = N.zT(k, j + 1, t);
          const tx = Ak === 'sig' ? "\\sigma'(" + zi + ') = a(1 - a) = ' + nt(av) + '\\cdot(1 - ' + nt(av) + ') = ' + nt(bw.phi[k][j]) : Ak === 'tanh' ? "\\tanh'(" + zi + ') = 1 - a^{2} = 1 - ' + K.sqTex(pn(av)) + ' = ' + nt(bw.phi[k][j]) : "\\operatorname{ReLU}'(" + zi + ') = [\\,' + nt(zv) + ' > 0\\,] = ' + nt(bw.phi[k][j]);
          lines.push(mo(e(tx), () => XP.dact(Ak, zv, av, bw.phi[k][j])));
        });
      }
      bw.delta[k].forEach((v, j) => lines.push(mo(e(N.dT(k, j + 1, t) + ' = ' + (Ak === 'id' ? backSym[j] : '\\bigl(' + backSym[j] + '\\bigr)\\cdot ' + pn(bw.phi[k][j])) + ' = ' + (Ak === 'id' ? '' : pn(bw.back[k][j]) + '\\cdot ' + pn(bw.phi[k][j]) + ' = ') + nt(v)),
        () => (Ak === 'id' ? XP.dot(Wt[j], d, null) : XP.hidden(Wt[j], d, bw.phi[k][j], bw.back[k][j], v)))));
      lines.push(m(N.dV(k, t) + ' = ' + V(bw.delta[k])));
      cItems.push(item(X.delta(k), [dk], lines, { phase: 'bw', layer: k, edges: 'out' }));
    }
    blocks.push({ key: 'C', title: X.C, graph: 'bw', items: cItems });
    // ---------- D
    const dItems = [];
    const eta = s.eta;
    for (let l = Ln; l >= 1; l--) {
      const uk = 'u' + l + '_' + t;
      const W0 = net.W[l - 1];
      const g = bw.dW[l - 1];
      const shift = g.map((row) => row.map((v) => -eta * v));
      const W1 = r2.net.W[l - 1];
      const b0 = net.b[l - 1];
      const gb = bw.db[l - 1];
      const b1 = r2.net.b[l - 1];
      dItems.push(item(X.upd(l), [uk], [
        m(N.WV(l, t + 1) + ' = ' + N.WV(l, t) + ' + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial W^{[' + l + ']}}\\Bigr) = ' + M(W0, 6) + ' + (' + nt(-eta) + ')\\cdot ' + M(g, 6)),
        m('= ' + M(W0, 6) + ' + ' + M(shift, 6) + ' = ' + M(W1, 6)),
        m(N.bV(l, t + 1) + ' = ' + V(b0, 6) + ' + (' + nt(-eta) + ')\\cdot ' + V(gb, 6) + ' = ' + V(b0, 6) + ' + ' + V(gb.map((v) => -eta * v), 6) + ' = ' + V(b1, 6)),
      ], { phase: 'up', layer: l, edges: 'in' }));
      const el = [];
      W0.forEach((row, i) => row.forEach((w, j) => el.push(mo(e(N.WT(l, i + 1, j + 1, t + 1) + ' = ' + nt(w, 6) + ' + (' + nt(-eta) + ')\\cdot ' + pn(g[i][j], 6) + ' = ' + nt(w, 6) + (shift[i][j] < 0 ? ' - ' + nt(-shift[i][j], 6) : ' + ' + nt(shift[i][j], 6)) + ' = ' + nt(W1[i][j], 6)), () => XP.step(w, eta, g[i][j], W1[i][j])))));
      b0.forEach((bv, i) => el.push(mo(e(N.bT(l, i + 1, t + 1) + ' = ' + nt(bv, 6) + ' + (' + nt(-eta) + ')\\cdot ' + pn(gb[i], 6) + ' = ' + nt(bv, 6) + (gb[i] > 0 ? ' - ' + nt(eta * gb[i], 6) : ' + ' + nt(-eta * gb[i], 6)) + ' = ' + nt(b1[i], 6)), () => XP.step(bv, eta, gb[i], b1[i]))));
      dItems.push(item(X.updE(l), [uk], el, { phase: 'up', layer: l, edges: 'in' }));
    }
    blocks.push({ key: 'D', title: X.D(nt(eta)), graph: 'up', items: dItems });
    // ---------- E
    const eItems = fwItems(r2, t + 1, false).map((x) => Object.assign(x, { hl: Object.assign({}, x.hl, { phase: 're' }) }));
    eItems.forEach((x) => (x.title = x.title));
    const yh2 = r2.fw.a[Ln];
    const cmp = [];
    if (s.loss === 'mse') cmp.push(m(yhV.replace(ts(t), '') + ' - ' + yV + ':\\ ' + vec(yh.map((v, i) => v - s.y[i])) + '\\ \\to\\ ' + vec(yh2.map((v, i) => v - s.y[i]))));
    else cmp.push(m('\\hat{\\mathbf y}:\\ ' + V(yh) + '\\ \\to\\ ' + V(yh2)));
    cmp.push(m('L:\\ ' + nt(r.L, 5) + '\\ \\to\\ ' + nt(r2.L, 5)));
    const ratio = r2.L > 0 ? r.L / r2.L : Infinity;
    cmp.push({ tex: r2.L < r.L ? X.lossDown(Number.isFinite(ratio) ? nt(ratio, 2) : '∞') : X.lossUp, form: 'm', text: true });
    eItems.push(item(X.cmp, ['loss_' + (t + 1)], cmp, { phase: 're', layer: Ln }));
    blocks.push({ key: 'E', title: X.E, graph: 're', items: eItems.map((x, k) => (k < eItems.length - 1 ? Object.assign(x, { title: k === 0 ? X.re + ' · ' + x.title : x.title }) : x)) });
    return { t, blocks };
  }

  /**
   * Рисунок сети итерации t: колонки узлов и рёбра. phase: fw — веса и значения, bw — δ и ∂L/∂W, up — новые веса,
   * re — прямой проход с новыми весами. Подписи — строки (Unicode), числа — по правилам языка.
   */
  function graph(p, t, phase, K, lang = 'ru') {
    const s = p.dense;
    const Ln = s.sizes.length - 1;
    const it = runOf(s, t + 1);
    const r = phase === 're' ? it[t + 1] : it[t];
    const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    // 1,637·10^7 → 1,637·10⁷: на рисунке степень — надстрочными цифрами
    const fmt = (x) => K.num(x, lang, Math.abs(x) >= 100 ? 2 : 4).replace(/\^([−-]?)(\d+)/, (_, m, d) => (m ? '⁻' : '') + d.split('').map((c) => SUPD[+c]).join(''));
    const SUBD = '₀₁₂₃₄₅₆₇₈₉';
    const sup = (n) => String(n).split('').map((c) => SUPD[+c]).join('');
    const sub = (n) => String(n).split('').map((c) => SUBD[+c]).join('');
    const cols = [];
    for (let l = 0; l <= Ln; l++) {
      const n = s.sizes[l];
      cols.push(Array.from({ length: n }, (_, i) => {
        const nd = { l, i: i + 1, kind: l === 0 ? 'in' : l === Ln ? 'out' : 'hid' };
        if (l === 0) {
          nd.name = 'x' + (s.sizes[0] > 1 ? sub(i + 1) : '');
          nd.note = s.labels && s.labels.x && s.labels.x[i] ? s.labels.x[i] : '';
          nd.value = fmt(s.x[i]);
          return nd;
        }
        const out = l === Ln;
        nd.note = out && s.labels && s.labels.y && s.labels.y[i] ? s.labels.y[i] : '';
        if (phase === 'bw') {
          nd.name = 'δ' + (Ln > 1 || !out ? sup(l) : '') + (n > 1 ? sub(i + 1) : '');
          nd.value = fmt(r.bw.delta[l][i]);
        } else {
          nd.name = out ? 'ŷ' + (n > 1 ? sub(i + 1) : '') : 'a' + sup(l) + sub(i + 1);
          nd.value = fmt(r.fw.a[l][i]);
          if (s.acts[l - 1] !== 'id') nd.sub = 'z = ' + fmt(r.fw.z[l][i]);
          nd.bias = 'b = ' + fmt((phase === 'up' ? it[t + 1] : r).net.b[l - 1][i]);
        }
        return nd;
      }));
    }
    const edges = [];
    for (let l = 1; l <= Ln; l++) {
      s.W[l - 1].forEach((row, i) => row.forEach((_, j) => {
        let text;
        let v;
        if (phase === 'bw') v = r.bw.dW[l - 1][i][j];
        else if (phase === 'up') v = it[t + 1].net.W[l - 1][i][j];
        else v = r.net.W[l - 1][i][j];
        text = fmt(v);
        edges.push({ l, i: i + 1, j: j + 1, text, v, zero: phase === 'bw' && v === 0, old: phase === 'up' ? fmt(r.net.W[l - 1][i][j]) : null });
      }));
    }
    const loss = { kind: s.loss, value: fmt(r.L), key: 'loss_' + (phase === 're' ? t + 1 : t) };
    return { cols, edges, phase, Ln, loss, acts: s.acts.slice() };
  }
  const graphPhaseKeys = (p, t, phase) => {
    const Ln = p.dense.sizes.length - 1;
    const ks = [];
    for (let l = 1; l <= Ln; l++) {
      if (phase === 'fw') ks.push('f' + l + '_' + t);
      else if (phase === 're') ks.push('f' + l + '_' + (t + 1));
      else if (phase === 'bw') ks.push(l === Ln ? 'o_' + t : 'd' + l + '_' + t, 'g' + l + '_' + t);
      else ks.push('u' + l + '_' + t);
    }
    return ks;
  };

  /* =================================================================================
   * Схема ответа ИИ (фрагмент для ядра) и экспорт
   * ================================================================================= */
  const schema = (K) => K.obj({
    sizes: K.arr({ type: 'integer' }), acts: K.arr({ type: 'string', enum: OUT_ACTS }), loss: { type: 'string', enum: LOSSES },
    x: K.arr(K.nm), y: K.arr(K.nm), W: K.arr(K.arr(K.arr(K.nm))), b: K.arr(K.arr(K.nm)), eta: K.nm, steps: { type: 'integer' },
    labels: K.obj({ x: K.arr(K.str), y: K.arr(K.str) }),
  });

  MC.nnArch = MC.nnArch || {};
  MC.nnArch.dense = {
    kind: KIND, ACTS, OUT_ACTS, LOSSES, MAX_LAYERS, MAX_N, MAX_W, ACT_NAME, T, SH,
    forward, lossOf, backward, run, runOf, names, condKeys, readSpec, numErrors, archText, archShort,
    build, statement, explain, howto, validate, answers, more, moreNote, summary, tables, sheet, graph, graphPhaseKeys, schema,
  };
})(typeof window !== 'undefined' ? window : globalThis);
