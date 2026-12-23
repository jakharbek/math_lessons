/* =====================================================================================
 * Тренажёр «Свёрточная сеть» (trainers/cnn), архитектура CNN: чистая логика без DOM — MC.nnArch.cnn.
 *
 * Плагин ядра тренажёров (MC.bpTrainer.make, trainers/backprop/bp.js) — как Dense (trainers/neural-net/dense.js):
 *   run(spec, U)      — движок: свёртка, активация, пулинг, выпрямление, выходной слой, потери, обратный проход
 *                       (до ∂L/∂K, ∂L/∂b и, по желанию, ∂L/∂X) и шаг спуска, U итераций;
 *   build(p, D, U, K) — лента: шаги решения и поля (каждое число — величина с именем, TeX и формулой через имена);
 *   sheet(p, lang, t) — «Полная расшифровка» одного шага обучения: блоки A–E, карты матрицами и каждая клетка
 *                       поэлементно (окно, произведения, сумма), пункт знает свои шаги ленты и что выделить на рисунке.
 *
 * Сеть: вход X — C каналов H×W (C ≤ 2, 3 ≤ H, W ≤ 6); свёрточный слой — F фильтров (F ≤ 2) с ядрами k×k (k = 2 или 3)
 * по всем каналам, сдвиг b_f, шаг s (1 или 2), нулевой отступ p (0 или 1); активация relu | sig | tanh; пулинг
 * none | max | avg (окно 2×2, шаг 1 или 2); выпрямление по строкам (карта 1, затем карта 2); выходной слой
 * o = W h + c с выходом id | sig | softmax; потери mse ½Σ(ŷ − y)² | bce | ce. «Свёртка» — как во всех библиотеках
 * (взаимная корреляция): z_{f,ij} = Σ_c Σ_{u,v} k_{f,c,uv} · x_{c, s(i−1)+u−p, s(j−1)+v−p} + b_f, ядро не переворачивают.
 * Обозначения: x_{c,rq}, k_{f,c,uv}, b_f, z_{f,ij}, a_{f,ij}, p_{f,ij}, h_k, w_{ik}, c_i, o_i, ŷ_i, δ°_i = ∂L/∂o_i,
 * δ_{f,ij} = ∂L/∂z_{f,ij}; индекс канала пишется, только если каналов два, фильтра — если фильтров два, выхода — если
 * выходов несколько. Номер шага обучения — ^{(t)}. Проверка — tests/js/cnntrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const KIND = 'cnn';
  const ACTS = ['relu', 'sig', 'tanh'];
  const OUTS = ['id', 'sig', 'softmax'];
  const LOSSES = ['mse', 'bce', 'ce'];
  const POOLS = ['none', 'max', 'avg'];
  /** Пределы: размеры входа, каналы, фильтры, ядро, клеток карт, весов ядер, длина h, выходов, весов выхода, клеток ∂L/∂X. */
  const LIM = { hw: [3, 6], C: 2, F: 2, k: [2, 3], map: 16, ker: 18, flat: 8, out: 3, w: 24, gx: 16 };
  const BIG = 1e6;

  /* =================================================================================
   * Движок
   * ================================================================================= */
  const sigm = (u) => 1 / (1 + Math.exp(-u));
  const ACTF = { relu: (z) => (z > 0 ? z : 0), sig: sigm, tanh: Math.tanh, id: (z) => z };
  const ACTD = { relu: (z) => (z > 0 ? 1 : 0), sig: (z, a) => a * (1 - a), tanh: (z, a) => 1 - a * a, id: () => 1 };
  const seq = (arr) => arr.reduce((s, v) => s + v, 0);
  const grid = (H, W, v = 0) => Array.from({ length: H }, () => new Array(W).fill(v));
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /** Размеры сети по условию. */
  function dims(s) {
    const C = s.x.length;
    const H = s.x[0].length;
    const Wd = s.x[0][0].length;
    const F = s.K.length;
    const k = s.K[0][0].length;
    const st = s.stride;
    const pad = s.pad;
    const Ho = Math.floor((H + 2 * pad - k) / st) + 1;
    const Wo = Math.floor((Wd + 2 * pad - k) / st) + 1;
    const pool = s.pool !== 'none';
    const ps = 2;
    const pst = s.pstride || 2;
    const Hp = pool ? Math.floor((Ho - ps) / pst) + 1 : Ho;
    const Wp = pool ? Math.floor((Wo - ps) / pst) + 1 : Wo;
    return { C, H, Wd, F, k, st, pad, Ho, Wo, pool, ps, pst, Hp, Wp, flat: F * Hp * Wp, nO: s.W.length };
  }
  /** Пиксель входа под элементом (u, v) ядра в окне (i, j) — всё с нуля: [r, q] или null (нулевой отступ). */
  function cell(d, i, j, u, v) {
    const r = d.st * i + u - d.pad;
    const q = d.st * j + v - d.pad;
    return r >= 0 && r < d.H && q >= 0 && q < d.Wd ? [r, q] : null;
  }
  /** Клетки карты активаций в окне пулинга (i, j): [[r, q], …]. */
  function poolCells(d, i, j) {
    const out = [];
    for (let u = 0; u < d.ps; u++) for (let v = 0; v < d.ps; v++) out.push([d.pst * i + u, d.pst * j + v]);
    return out;
  }
  /** Номер (с нуля) в выпрямленном векторе h и обратно: по фильтрам, внутри карты — по строкам. */
  const flatIdx = (d, f, i, j) => f * d.Hp * d.Wp + i * d.Wp + j;
  const unflat = (d, kk) => {
    const per = d.Hp * d.Wp;
    const rem = kk % per;
    return [Math.floor(kk / per), Math.floor(rem / d.Wp), rem % d.Wp];
  };
  const netOf = (s) => ({ K: clone(s.K), b: s.b.slice(), W: s.W.map((r) => r.slice()), c: s.c.slice() });

  /** Прямой проход: z, a, карта пулинга P (и номера максимумов arg), выпрямленный h, выход o и ŷ. */
  function forward(net, s) {
    const d = dims(s);
    const z = [];
    const a = [];
    for (let f = 0; f < d.F; f++) {
      const zf = grid(d.Ho, d.Wo);
      for (let i = 0; i < d.Ho; i++) {
        for (let j = 0; j < d.Wo; j++) {
          const terms = [];
          for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
            const x = cell(d, i, j, u, v);
            if (x) terms.push(net.K[f][c][u][v] * s.x[c][x[0]][x[1]]);
          }
          zf[i][j] = seq(terms) + net.b[f];
        }
      }
      z.push(zf);
      a.push(zf.map((row) => row.map((v) => ACTF[s.act](v))));
    }
    let P = a;
    let arg = null;
    if (d.pool) {
      P = [];
      arg = [];
      for (let f = 0; f < d.F; f++) {
        const pf = grid(d.Hp, d.Wp);
        const af = [];
        for (let i = 0; i < d.Hp; i++) {
          af.push([]);
          for (let j = 0; j < d.Wp; j++) {
            const cs = poolCells(d, i, j);
            const vals = cs.map(([r, q]) => a[f][r][q]);
            if (s.pool === 'max') {
              let m = 0;
              vals.forEach((v, n) => { if (v > vals[m]) m = n; });
              pf[i][j] = vals[m];
              af[i].push(cs[m]);
            } else {
              pf[i][j] = seq(vals) / vals.length;
              af[i].push(null);
            }
          }
        }
        P.push(pf);
        arg.push(af);
      }
    }
    const h = [];
    for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) h.push(P[f][i][j]);
    const o = net.W.map((row, i) => seq(row.map((w, kk) => w * h[kk])) + net.c[i]);
    let yh;
    if (s.out === 'softmax') {
      const ex = o.map(Math.exp);
      const S = seq(ex);
      yh = ex.map((v) => v / S);
    } else yh = o.map(ACTF[s.out]);
    return { z, a, P, arg, h, o, yh };
  }
  function lossOf(loss, yh, y) {
    if (loss === 'bce') return -seq(yh.map((a, i) => (y[i] ? y[i] * Math.log(a) : 0) + (1 - y[i] ? (1 - y[i]) * Math.log(1 - a) : 0)));
    if (loss === 'ce') return -seq(yh.map((p, i) => (y[i] ? y[i] * Math.log(p) : 0)));
    return 0.5 * seq(yh.map((a, i) => (a - y[i]) ** 2));
  }
  /**
   * Обратный проход: δ° = ∂L/∂o, ∂L/∂W, ∂L/∂c, gh = ∂L/∂h (= ∂L/∂p по картам gP), ga = ∂L/∂a (через пулинг),
   * phi = φ′(z), dz = δ = ∂L/∂z, gK = ∂L/∂K (сумма по всем окнам — общие веса), gb = Σδ, gX = ∂L/∂X (полная свёртка
   * δ с перевёрнутым ядром).
   */
  function backward(net, s, fw) {
    const d = dims(s);
    const { yh } = fw;
    const simple = s.out !== 'sig' || s.loss === 'bce';
    const phiO = s.out === 'sig' ? yh.map((a) => a * (1 - a)) : null;
    const dO = simple ? yh.map((a, i) => a - s.y[i]) : yh.map((a, i) => (a - s.y[i]) * phiO[i]);
    const gW = dO.map((dv) => fw.h.map((hv) => dv * hv));
    const gc = dO.slice();
    const gh = fw.h.map((_, kk) => seq(net.W.map((row, i) => row[kk] * dO[i])));
    const gP = [];
    for (let f = 0; f < d.F; f++) gP.push(grid(d.Hp, d.Wp).map((row, i) => row.map((_, j) => gh[flatIdx(d, f, i, j)])));
    let ga = gP;
    if (d.pool) {
      ga = [];
      for (let f = 0; f < d.F; f++) {
        const gf = grid(d.Ho, d.Wo);
        for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) {
          if (s.pool === 'max') {
            const [r, q] = fw.arg[f][i][j];
            gf[r][q] += gP[f][i][j];
          } else poolCells(d, i, j).forEach(([r, q]) => (gf[r][q] += gP[f][i][j] / (d.ps * d.ps)));
        }
        ga.push(gf);
      }
    }
    const phi = fw.z.map((zf, f) => zf.map((row, i) => row.map((zv, j) => ACTD[s.act](zv, fw.a[f][i][j]))));
    const dz = ga.map((gf, f) => gf.map((row, i) => row.map((g, j) => g * phi[f][i][j])));
    const gK = [];
    for (let f = 0; f < d.F; f++) {
      const kf = [];
      for (let c = 0; c < d.C; c++) {
        const kc = grid(d.k, d.k);
        for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
          const terms = [];
          for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
            const x = cell(d, i, j, u, v);
            if (x) terms.push(dz[f][i][j] * s.x[c][x[0]][x[1]]);
          }
          kc[u][v] = seq(terms);
        }
        kf.push(kc);
      }
      gK.push(kf);
    }
    const gb = dz.map((gf) => seq(gf.map((row) => seq(row))));
    const gX = s.x.map((ch) => grid(ch.length, ch[0].length));
    for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = cell(d, i, j, u, v);
        if (x) gX[c][x[0]][x[1]] += dz[f][i][j] * net.K[f][c][u][v];
      }
    }
    return { simple, phiO, dO, gW, gc, gh, gP, ga, phi, dz, gK, gb, gX };
  }
  /** Итерации обучения: [{t, net, fw, L, bw}], t = 0…U; шаг: θ ← θ + (−η·∂L/∂θ). */
  function run(spec, U) {
    const net = netOf(spec);
    const it = [];
    for (let t = 0; t <= U; t++) {
      const fw = forward(net, spec);
      const L = lossOf(spec.loss, fw.yh, spec.y);
      const bw = backward(net, spec, fw);
      it.push({ t, net: clone(net), fw, L, bw });
      net.K.forEach((kf, f) => kf.forEach((kc, c) => kc.forEach((row, u) => row.forEach((_, v) => (row[v] = row[v] + -spec.eta * bw.gK[f][c][u][v])))));
      net.b.forEach((_, f) => (net.b[f] = net.b[f] + -spec.eta * bw.gb[f]));
      net.W.forEach((row, i) => row.forEach((_, kk) => (row[kk] = row[kk] + -spec.eta * bw.gW[i][kk])));
      net.c.forEach((_, i) => (net.c[i] = net.c[i] + -spec.eta * bw.gc[i]));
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
   * Обозначения: имена величин (для выражений) и TeX
   * ================================================================================= */
  function names(s) {
    const d = dims(s);
    const { C, F, nO } = d;
    const sx = (t) => (t ? '_' + t : '');
    const up = (t) => (t ? '^{(' + t + ')}' : '');
    const ff = (f) => (F > 1 ? String(f) : '');
    const oo = (i) => (nO > 1 ? String(i) : '');
    const sub = (...parts) => {
      const ps = parts.filter((x) => x !== '' && x != null);
      return ps.length ? '_{' + ps.join(',') + '}' : '';
    };
    const ij = (i, j) => '' + i + j;
    const linOut = s.out === 'id';
    const o = {
      dm: d,
      x: (c, r, q) => 'x' + (C > 1 ? c : '') + '_' + r + q, xT: (c, r, q) => 'x' + sub(C > 1 ? c : '', ij(r, q)),
      k: (f, c, u, v, t) => 'k' + ff(f) + (C > 1 ? 'c' + c : '') + '_' + u + v + sx(t), kT: (f, c, u, v, t) => 'k' + up(t) + sub(F > 1 ? f : '', C > 1 ? c : '', ij(u, v)),
      b: (f, t) => 'b' + ff(f) + sx(t), bT: (f, t) => 'b' + up(t) + sub(F > 1 ? f : ''),
      z: (f, i, j, t) => 'z' + ff(f) + '_' + i + j + sx(t), zT: (f, i, j, t) => 'z' + up(t) + sub(F > 1 ? f : '', ij(i, j)),
      a: (f, i, j, t) => 'a' + ff(f) + '_' + i + j + sx(t), aT: (f, i, j, t) => 'a' + up(t) + sub(F > 1 ? f : '', ij(i, j)),
      p: (f, i, j, t) => 'p' + ff(f) + '_' + i + j + sx(t), pT: (f, i, j, t) => 'p' + up(t) + sub(F > 1 ? f : '', ij(i, j)),
      h: (kk, t) => 'h' + kk + sx(t), hT: (kk, t) => 'h' + up(t) + '_{' + kk + '}',
      w: (i, kk, t) => 'w' + oo(i) + '_' + kk + sx(t), wT: (i, kk, t) => 'w' + up(t) + '_{' + oo(i) + kk + '}',
      c: (i, t) => 'c' + oo(i) + sx(t), cT: (i, t) => 'c' + up(t) + sub(oo(i)),
      yh: (i, t) => 'yh' + oo(i) + sx(t), yhT: (i, t) => '\\hat y' + up(t) + sub(oo(i)),
      o: (i, t) => (linOut ? o.yh(i, t) : 'o' + oo(i) + sx(t)), oT: (i, t) => (linOut ? o.yhT(i, t) : 'o' + up(t) + sub(oo(i))),
      y: (i) => 'y' + oo(i), yT: (i) => 'y' + sub(oo(i)),
      er: (i, t) => 'er' + oo(i) + sx(t), erT: (i, t) => o.yhT(i, t) + ' - ' + o.yT(i),
      L: (t) => 'L' + sx(t), LT: (t) => 'L' + up(t),
      pho: (i, t) => 'pho' + oo(i) + sx(t),
      dO: (i, t) => 'dO' + oo(i) + sx(t), dOT: (i, t) => '\\delta^{\\circ' + (t ? '(' + t + ')' : '') + '}' + sub(oo(i)),
      ph: (f, i, j, t) => 'ph' + ff(f) + '_' + i + j + sx(t),
      d: (f, i, j, t) => 'd' + ff(f) + '_' + i + j + sx(t), dT: (f, i, j, t) => '\\delta' + up(t) + sub(F > 1 ? f : '', ij(i, j)),
      // градиенты: имя — g + имя величины (+ номер шага), TeX — дробь ∂L/∂(величина без номера шага)
      g: (name, t) => 'g' + name + sx(t),
      dL: (q, t) => '\\frac{\\partial ' + o.LT(t) + '}{\\partial ' + q + '}',
      // карты и векторы целиком
      XV: (c) => 'X' + sub(C > 1 ? c : ''), KV: (f, c, t) => 'K' + up(t) + sub(F > 1 ? f : '', C > 1 ? c : ''),
      ZV: (f, t) => 'Z' + up(t) + sub(F > 1 ? f : ''), AV: (f, t) => 'A' + up(t) + sub(F > 1 ? f : ''), PV: (f, t) => 'P' + up(t) + sub(F > 1 ? f : ''),
      DV: (f, t) => '\\Delta' + up(t) + sub(F > 1 ? f : ''),
    };
    return o;
  }
  const PTEX = { relu: (z) => "\\operatorname{ReLU}'(" + z + ')', sig: (z) => "\\sigma'(" + z + ')', tanh: (z) => "\\tanh'(" + z + ')' };
  const ATEX = { relu: (z) => '\\max(0,\\ ' + z + ')', sig: (z) => '\\sigma(' + z + ')', tanh: (z) => '\\tanh ' + z };
  const ASRC = { relu: (z, vz) => (vz > 0 ? z : '0'), sig: (z) => 'sigma(' + z + ')', tanh: (z) => 'tanh(' + z + ')' };
  const DSRC = { relu: (z, a, vz) => (vz > 0 ? '1' : '0'), sig: (z, a) => a + '*(1 - ' + a + ')', tanh: (z, a) => '1 - ' + a + '^2' };
  const DTEX = { relu: (z) => '[\\,' + z + ' > 0\\,]', sig: (z, a) => a + '(1 - ' + a + ')', tanh: (z, a) => '1 - \\bigl(' + a + '\\bigr)^{2}' };

  /* =================================================================================
   * Лента: шаги решения и поля
   * ================================================================================= */
  function condKeys(s) {
    const d = dims(s);
    const S0 = s.steps;
    const cond = new Set();
    for (let t = 0; t <= S0; t++) {
      ['cv', 'ac'].concat(d.pool ? ['pl'] : [], ['fl', 'fc', 'loss']).forEach((k) => cond.add(k + '_' + t));
      if (t < S0 || (S0 === 0 && t === 0)) ['o', 'gf', 'bh'].concat(d.pool ? ['bp'] : [], ['bz', 'gk'], s.gx ? ['gx'] : []).forEach((k) => cond.add(k + '_' + t));
      if (t < S0) ['uf', 'uk'].forEach((k) => cond.add(k + '_' + t));
    }
    return cond;
  }

  function build(p, D, U, K) {
    const s = p.cnn;
    const N = names(s);
    const d = N.dm;
    const it = runOf(s, U);
    D.it = it;
    D.N = N;
    const { Q, giv } = K;
    const near0 = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
    const keep = (list, v) => list.filter((q) => K.finite(q.v) && !near0(q.v, v));
    const I = (n) => Array.from({ length: n }, (_, k) => k);
    for (let c = 0; c < d.C; c++) for (let r = 0; r < d.H; r++) for (let q = 0; q < d.Wd; q++) D.given.push(giv(N.x(c + 1, r + 1, q + 1), N.xT(c + 1, r + 1, q + 1), s.x[c][r][q]));
    for (let i = 1; i <= d.nO; i++) D.given.push(giv(N.y(i), N.yT(i), s.y[i - 1]));
    for (let f = 0; f < d.F; f++) {
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) D.given.push(giv(N.k(f + 1, c + 1, u + 1, v + 1, 0), N.kT(f + 1, c + 1, u + 1, v + 1, 0), s.K[f][c][u][v]));
      D.given.push(giv(N.b(f + 1, 0), N.bT(f + 1, 0), s.b[f]));
    }
    s.W.forEach((row, i) => row.forEach((w, kk) => D.given.push(giv(N.w(i + 1, kk + 1, 0), N.wT(i + 1, kk + 1, 0), w))));
    s.c.forEach((v, i) => D.given.push(giv(N.c(i + 1, 0), N.cT(i + 1, 0), v)));
    D.given.push(giv('eta', '\\eta', s.eta));
    const cond = condKeys(s);
    const step = (key, type, t, title, fields, extra) => D.steps.push(Object.assign({ key, type, t, title, fields, extra: !cond.has(key) }, extra || {}));
    /** Имя и TeX источника выпрямления (карта пулинга или активаций) для позиции kk (с нуля). */
    const srcName = (kk, t) => {
      const [f, i, j] = unflat(d, kk);
      return d.pool ? N.p(f + 1, i + 1, j + 1, t) : N.a(f + 1, i + 1, j + 1, t);
    };
    const srcTex = (kk, t) => {
      const [f, i, j] = unflat(d, kk);
      return d.pool ? N.pT(f + 1, i + 1, j + 1, t) : N.aT(f + 1, i + 1, j + 1, t);
    };
    /** Градиент по источнику выпрямления: имя и TeX (∂L/∂p при пулинге, иначе ∂L/∂a). */
    const gqName = (f, i, j, t) => N.g(d.pool ? N.p(f, i, j) : N.a(f, i, j), t);
    const gqTex = (f, i, j, t) => N.dL(d.pool ? N.pT(f, i, j) : N.aT(f, i, j), t);
    const gaName = (f, i, j, t) => N.g(N.a(f, i, j), t);
    const gaTex = (f, i, j, t) => N.dL(N.aT(f, i, j), t);

    for (let t = 0; t <= U; t++) {
      const r = it[t];
      const net = r.net;
      const fw = r.fw;
      // ----- A1. свёртка: карта z каждого фильтра
      const cf = [];
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
        const terms = [];
        const termsT = [];
        let flip = 0;
        let ch1 = 0;
        let str1 = 0;
        for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
          const x = cell(d, i, j, u, v);
          const kv = net.K[f][c][u][v];
          if (x) {
            terms.push(N.k(f + 1, c + 1, u + 1, v + 1, t) + '*' + N.x(c + 1, x[0] + 1, x[1] + 1));
            termsT.push(N.kT(f + 1, c + 1, u + 1, v + 1, t) + N.xT(c + 1, x[0] + 1, x[1] + 1));
            flip += net.K[f][c][d.k - 1 - u][d.k - 1 - v] * s.x[c][x[0]][x[1]];
            if (c === 0) ch1 += kv * s.x[c][x[0]][x[1]];
          }
          // шаг 1 вместо s: окно начинается в (i, j), а не в (s·i, s·j)
          const r1 = i + u - d.pad;
          const q1 = j + v - d.pad;
          if (r1 >= 0 && r1 < d.H && q1 >= 0 && q1 < d.Wd) str1 += kv * s.x[c][r1][q1];
        }
        const zv = fw.z[f][i][j];
        const bf = net.b[f];
        const wr = [{ v: zv - bf, why: 'noBias' }, { v: flip + bf, why: 'cnFlip' }];
        if (d.C > 1) wr.push({ v: ch1 + bf, why: 'cnOneCh' });
        if (d.st > 1 && (i || j)) wr.push({ v: str1 + bf, why: 'cnStride' });
        cf.push(Q(N.z(f + 1, i + 1, j + 1, t), N.zT(f + 1, i + 1, j + 1, t), zv, {
          role: 'cz', help: 'cz', src: (terms.length ? terms.join(' + ') + ' + ' : '') + N.b(f + 1, t), tex: (termsT.length ? termsT.join(' + ') + ' + ' : '') + N.bT(f + 1, t), wrongs: keep(wr, zv),
          at: { f, i, j },
        }));
      }
      step('cv_' + t, 'cnn.conv', t, (L) => L.cn.conv(t), cf, { stage: 'z' });
      // ----- A2. активация
      const af = [];
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
        const zv = fw.z[f][i][j];
        const av = fw.a[f][i][j];
        af.push(Q(N.a(f + 1, i + 1, j + 1, t), N.aT(f + 1, i + 1, j + 1, t), av, {
          role: 'ca', help: 'ca', src: ASRC[s.act](N.z(f + 1, i + 1, j + 1, t), zv), tex: ATEX[s.act](N.zT(f + 1, i + 1, j + 1, t)), wrongs: keep([{ v: zv, why: 'noAct' }], av), at: { f, i, j },
        }));
      }
      step('ac_' + t, 'cnn.act', t, (L) => L.cn.act(t), af, { stage: 'a' });
      // ----- A3. пулинг
      if (d.pool) {
        const pf = [];
        for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) {
          const cs = poolCells(d, i, j);
          const vals = cs.map(([rr, qq]) => fw.a[f][rr][qq]);
          const nm = cs.map(([rr, qq]) => N.a(f + 1, rr + 1, qq + 1, t));
          const tx = cs.map(([rr, qq]) => N.aT(f + 1, rr + 1, qq + 1, t));
          const pv = fw.P[f][i][j];
          const o = { role: 'pool', at: { f, i, j } };
          if (s.pool === 'max') {
            const [ar, aq] = fw.arg[f][i][j];
            Object.assign(o, { help: 'pmax', src: N.a(f + 1, ar + 1, aq + 1, t), tex: '\\max(' + tx.join(',\\ ') + ')', wrongs: keep([{ v: seq(vals) / vals.length, why: 'cnPoolAvg' }, { v: Math.min(...vals), why: 'cnPoolMin' }], pv) });
          } else {
            Object.assign(o, { help: 'pavg', src: '(' + nm.join(' + ') + ')/' + vals.length, tex: '\\tfrac14(' + tx.join(' + ') + ')', wrongs: keep([{ v: Math.max(...vals), why: 'cnPoolMax' }, { v: seq(vals), why: 'cnNoDiv' }], pv) });
          }
          pf.push(Q(N.p(f + 1, i + 1, j + 1, t), N.pT(f + 1, i + 1, j + 1, t), pv, o));
        }
        step('pl_' + t, 'cnn.pool', t, (L) => L.cn.pool(s.pool, t), pf, { stage: 'p' });
      }
      // ----- A4. выпрямление (только «Подробно»): h_k — клетки карт по строкам, карта за картой
      const hf = [];
      // порядок «по столбцам» — частая ошибка: какое число стоит на месте k при таком порядке
      const colMajor = [];
      for (let f = 0; f < d.F; f++) for (let j = 0; j < d.Wp; j++) for (let i = 0; i < d.Hp; i++) colMajor.push((d.pool ? fw.P : fw.a)[f][i][j]);
      fw.h.forEach((hv, kk) => {
        hf.push(Q(N.h(kk + 1, t), N.hT(kk + 1, t), hv, { role: 'flat', help: 'flat', guided: true, src: srcName(kk, t), tex: srcTex(kk, t), wrongs: keep([{ v: colMajor[kk], why: 'cnColMajor' }], hv), at: { k: kk } }));
      });
      step('fl_' + t, 'cnn.flat', t, (L) => L.cn.flat(t), hf, { stage: 'h' });
      // ----- A5. выходной слой
      const of = [];
      for (let i = 1; i <= d.nO; i++) {
        const row = net.W[i - 1];
        const ov = fw.o[i - 1];
        const g = row.map((_, kk) => N.w(i, kk + 1, t) + '*' + N.h(kk + 1, t));
        const gF = row.map((_, kk) => N.w(i, kk + 1, t) + '*' + srcName(kk, t));
        const gT = row.map((_, kk) => N.wT(i, kk + 1, t) + N.hT(kk + 1, t));
        const gTF = row.map((_, kk) => N.wT(i, kk + 1, t) + srcTex(kk, t));
        of.push(Q(N.o(i, t), N.oT(i, t), ov, {
          role: 'fo', help: 'fo', src: g.join(' + ') + ' + ' + N.c(i, t), srcFree: gF.join(' + ') + ' + ' + N.c(i, t), tex: gT.join(' + ') + ' + ' + N.cT(i, t), texFree: gTF.join(' + ') + ' + ' + N.cT(i, t),
          wrongs: keep([{ v: ov - net.c[i - 1], why: 'noBias' }], ov), at: { i: i - 1 },
        }));
      }
      if (s.out !== 'id') {
        for (let i = 1; i <= d.nO; i++) {
          const yv = fw.yh[i - 1];
          let src;
          let tex;
          if (s.out === 'softmax') {
            src = 'exp(' + N.o(i, t) + ')/(' + I(d.nO).map((k) => 'exp(' + N.o(k + 1, t) + ')').join(' + ') + ')';
            tex = '\\frac{e^{' + N.oT(i, t) + '}}{' + I(d.nO).map((k) => 'e^{' + N.oT(k + 1, t) + '}').join(' + ') + '}';
          } else {
            src = 'sigma(' + N.o(i, t) + ')';
            tex = '\\sigma(' + N.oT(i, t) + ')';
          }
          of.push(Q(N.yh(i, t), N.yhT(i, t), yv, { role: s.out === 'softmax' ? 'p' : 'a', help: 'fyh', src, tex, wrongs: keep([{ v: fw.o[i - 1], why: 'noAct' }], yv), at: { i: i - 1 } }));
        }
      }
      step('fc_' + t, 'cnn.fc', t, (L) => L.cn.fc(t), of, { stage: 'o' });
      // ----- B. ошибка и потери
      const lf = [];
      const yh = fw.yh;
      if (s.loss === 'mse') {
        for (let i = 1; i <= d.nO; i++) {
          const v = yh[i - 1] - s.y[i - 1];
          lf.push(Q(N.er(i, t), N.erT(i, t), v, { role: 'err', help: 'err', guided: true, src: N.yh(i, t) + ' - ' + N.y(i), tex: N.erT(i, t), wrongs: keep([{ v: -v, why: 'order' }], v) }));
        }
        const src = '1/2*(' + I(d.nO).map((k) => N.er(k + 1, t) + '^2').join(' + ') + ')';
        const srcF = '1/2*(' + I(d.nO).map((k) => '(' + N.yh(k + 1, t) + ' - ' + N.y(k + 1) + ')^2').join(' + ') + ')';
        const tex = d.nO > 1 ? '\\tfrac12\\bigl(' + I(d.nO).map((k) => '(' + N.erT(k + 1, t) + ')^{2}').join(' + ') + '\\bigr)' : '\\tfrac12(' + N.erT(1, t) + ')^{2}';
        lf.push(Q(N.L(t), N.LT(t), r.L, { role: 'loss', help: 'closs', src, srcFree: srcF, tex, wrongs: keep([{ v: 2 * r.L, why: 'half' }], r.L) }));
      } else if (s.loss === 'bce') {
        const src = '-(' + I(d.nO).map((k) => N.y(k + 1) + '*ln(' + N.yh(k + 1, t) + ') + (1 - ' + N.y(k + 1) + ')*ln(1 - ' + N.yh(k + 1, t) + ')').join(' + ') + ')';
        const tex = '-\\bigl(' + I(d.nO).map((k) => N.yT(k + 1) + '\\ln ' + N.yhT(k + 1, t) + ' + (1 - ' + N.yT(k + 1) + ')\\ln(1 - ' + N.yhT(k + 1, t) + ')').join(' + ') + '\\bigr)';
        lf.push(Q(N.L(t), N.LT(t), r.L, { role: 'loss', help: 'closs', src, tex, wrongs: [] }));
      } else {
        const src = '-(' + I(d.nO).map((k) => N.y(k + 1) + '*ln(' + N.yh(k + 1, t) + ')').join(' + ') + ')';
        const tex = '-\\bigl(' + I(d.nO).map((k) => N.yT(k + 1) + '\\ln ' + N.yhT(k + 1, t)).join(' + ') + '\\bigr)';
        lf.push(Q(N.L(t), N.LT(t), r.L, { role: 'loss', help: 'closs', src, tex, wrongs: [] }));
      }
      step('loss_' + t, 'cnn.loss', t, (L) => L.cn.loss(t), lf, { stage: 'L' });
      if (t === U && !(s.steps === 0 && t === 0)) break;
      const bw = r.bw;
      // ----- C1. ошибка выхода δ° = ∂L/∂o
      const ofs = [];
      if (!bw.simple) {
        for (let i = 1; i <= d.nO; i++) {
          ofs.push(Q(N.pho(i, t), "\\sigma'(" + N.oT(i, t) + ')', bw.phiO[i - 1], {
            role: 'phi', help: 'cphi', guided: true, src: N.yh(i, t) + '*(1 - ' + N.yh(i, t) + ')', tex: N.yhT(i, t) + '(1 - ' + N.yhT(i, t) + ')', wrongs: keep([{ v: yh[i - 1], why: 'sigSelf' }], bw.phiO[i - 1]),
          }));
        }
      }
      for (let i = 1; i <= d.nO; i++) {
        const v = bw.dO[i - 1];
        const diff = N.yh(i, t) + ' - ' + N.y(i);
        const diffT = N.yhT(i, t) + ' - ' + N.yT(i);
        const o = { role: 'delta', help: 'dout', at: { i: i - 1 } };
        if (bw.simple) {
          Object.assign(o, { src: s.loss === 'mse' ? N.er(i, t) : diff, srcFree: diff, tex: diffT, wrongs: keep([{ v: -v, why: 'order' }, { v: s.loss === 'ce' && s.y[i - 1] ? yh[i - 1] : NaN, why: 'pMinus' }], v) });
        } else {
          Object.assign(o, {
            src: N.er(i, t) + '*' + N.pho(i, t), srcFree: '(' + diff + ')*' + N.yh(i, t) + '*(1 - ' + N.yh(i, t) + ')',
            tex: '(' + diffT + ")\\,\\sigma'(" + N.oT(i, t) + ')', texFree: '(' + diffT + ')\\cdot ' + N.yhT(i, t) + '(1 - ' + N.yhT(i, t) + ')',
            wrongs: keep([{ v: yh[i - 1] - s.y[i - 1], why: 'noPhi' }], v),
          });
        }
        ofs.push(Q(N.dO(i, t), N.dOT(i, t), v, o));
      }
      step('o_' + t, 'cnn.out', t, (L) => L.cn.out(t), ofs, { stage: 'o' });
      // ----- C2. градиенты выходного слоя
      const gf = [];
      for (let i = 1; i <= d.nO; i++) {
        fw.h.forEach((hv, kk) => {
          const v = bw.gW[i - 1][kk];
          gf.push(Q(N.g(N.w(i, kk + 1), t), N.dL(N.wT(i, kk + 1, 0), t), v, {
            role: 'gw', help: 'cgw', src: N.dO(i, t) + '*' + N.h(kk + 1, t), srcFree: N.dO(i, t) + '*' + srcName(kk, t), tex: N.dOT(i, t) + N.hT(kk + 1, t), texFree: N.dOT(i, t) + srcTex(kk, t),
            wrongs: keep([{ v: bw.dO[i - 1], why: 'gwNoX' }], v), at: { i: i - 1, k: kk },
          }));
        });
      }
      for (let i = 1; i <= d.nO; i++) gf.push(Q(N.g(N.c(i), t), N.dL(N.cT(i, 0), t), bw.gc[i - 1], { role: 'gb', help: 'cgc', src: N.dO(i, t), tex: N.dOT(i, t), wrongs: [], at: { i: i - 1 } }));
      step('gf_' + t, 'cnn.gfc', t, (L) => L.cn.gfc(t), gf, { stage: 'o' });
      // ----- C3. назад через выходной слой и выпрямление: ∂L/∂p (или ∂L/∂a без пулинга)
      const bh = [];
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) {
        const kk = flatIdx(d, f, i, j);
        const v = bw.gh[kk];
        const parts = I(d.nO).map((q) => N.w(q + 1, kk + 1, t) + '*' + N.dO(q + 1, t));
        const partsT = I(d.nO).map((q) => N.wT(q + 1, kk + 1, t) + N.dOT(q + 1, t));
        const wr = d.nO > 1 ? [{ v: net.W[0][kk] * bw.dO[0], why: 'cnBackOne' }] : [];
        wr.push({ v: bw.dO.length === 1 ? bw.dO[0] : NaN, why: 'cnBackNoW' });
        bh.push(Q(gqName(f + 1, i + 1, j + 1, t), gqTex(f + 1, i + 1, j + 1, t), v, { role: 'back', help: 'cgq', src: parts.join(' + '), tex: partsT.join(' + '), wrongs: keep(wr, v), at: { f, i, j, k: kk } }));
      }
      step('bh_' + t, 'cnn.back', t, (L) => L.cn.back(d.pool, t), bh, { stage: d.pool ? 'p' : 'a' });
      // ----- C4. назад через пулинг: ∂L/∂a
      if (d.pool) {
        const bp = [];
        for (let f = 0; f < d.F; f++) for (let rr = 0; rr < d.Ho; rr++) for (let qq = 0; qq < d.Wo; qq++) {
          const v = bw.ga[f][rr][qq];
          // окна, куда входит клетка (rr, qq)
          const wins = [];
          for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) if (poolCells(d, i, j).some(([a1, b1]) => a1 === rr && b1 === qq)) wins.push([i, j]);
          let src;
          let tex;
          const wr = [];
          if (s.pool === 'max') {
            const won = wins.filter(([i, j]) => fw.arg[f][i][j][0] === rr && fw.arg[f][i][j][1] === qq);
            src = won.length ? won.map(([i, j]) => gqName(f + 1, i + 1, j + 1, t)).join(' + ') : '0';
            tex = won.length ? won.map(([i, j]) => gqTex(f + 1, i + 1, j + 1, t)).join(' + ') : '0';
            const allG = seq(wins.map(([i, j]) => bw.gP[f][i][j]));
            wr.push({ v: allG / 4, why: 'cnSpread' }, { v: allG, why: 'cnAllCells' });
          } else {
            src = wins.length ? '(' + wins.map(([i, j]) => gqName(f + 1, i + 1, j + 1, t)).join(' + ') + ')/4' : '0';
            tex = wins.length ? '\\tfrac14(' + wins.map(([i, j]) => gqTex(f + 1, i + 1, j + 1, t)).join(' + ') + ')' : '0';
            wr.push({ v: seq(wins.map(([i, j]) => bw.gP[f][i][j])), why: 'cnNoDiv4' });
          }
          bp.push(Q(gaName(f + 1, rr + 1, qq + 1, t), gaTex(f + 1, rr + 1, qq + 1, t), v, { role: 'unpool', help: s.pool === 'max' ? 'unmax' : 'unavg', src, tex, wrongs: keep(wr, v), at: { f, i: rr, j: qq } }));
        }
        step('bp_' + t, 'cnn.unpool', t, (L) => L.cn.unpool(s.pool, t), bp, { stage: 'a' });
      }
      // ----- C5. через активацию: δ = ∂L/∂z = ∂L/∂a · φ′(z)
      const bz = [];
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
        const zv = fw.z[f][i][j];
        const av = fw.a[f][i][j];
        const ph = bw.phi[f][i][j];
        const wrP = [{ v: s.act === 'relu' ? NaN : ACTD[s.act](av, ACTF[s.act](av)), why: 'phiOfA' }, { v: s.act === 'relu' ? NaN : av, why: s.act === 'sig' ? 'sigSelf' : 'tanhSelf' }];
        bz.push(Q(N.ph(f + 1, i + 1, j + 1, t), PTEX[s.act](N.zT(f + 1, i + 1, j + 1, t)), ph, {
          role: 'phi', help: 'cphi', guided: true, src: DSRC[s.act](N.z(f + 1, i + 1, j + 1, t), N.a(f + 1, i + 1, j + 1, t), zv), tex: DTEX[s.act](N.zT(f + 1, i + 1, j + 1, t), N.aT(f + 1, i + 1, j + 1, t)), wrongs: keep(wrP, ph), at: { f, i, j },
        }));
      }
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
        const v = bw.dz[f][i][j];
        const ga = bw.ga[f][i][j];
        const zv = fw.z[f][i][j];
        const gn = gaName(f + 1, i + 1, j + 1, t);
        const gt = gaTex(f + 1, i + 1, j + 1, t);
        bz.push(Q(N.d(f + 1, i + 1, j + 1, t), N.dT(f + 1, i + 1, j + 1, t), v, {
          role: 'delta', help: 'cdz',
          src: gn + '*' + N.ph(f + 1, i + 1, j + 1, t), srcFree: gn + '*' + (s.act === 'relu' ? DSRC.relu(null, null, zv) : '(' + DSRC[s.act](N.z(f + 1, i + 1, j + 1, t), N.a(f + 1, i + 1, j + 1, t), zv) + ')'),
          tex: gt + '\\,' + PTEX[s.act](N.zT(f + 1, i + 1, j + 1, t)), texFree: gt + '\\cdot ' + (s.act === 'relu' ? DTEX.relu(N.zT(f + 1, i + 1, j + 1, t)) : '(' + DTEX[s.act](N.zT(f + 1, i + 1, j + 1, t), N.aT(f + 1, i + 1, j + 1, t)) + ')'),
          wrongs: keep([{ v: ga, why: 'noPhi' }, { v: s.act === 'relu' ? NaN : ga * ACTD[s.act](fw.a[f][i][j], ACTF[s.act](fw.a[f][i][j])), why: 'phiOfA' }], v), at: { f, i, j },
        }));
      }
      step('bz_' + t, 'cnn.dz', t, (L) => L.cn.dz(t), bz, { stage: 'z' });
      // ----- C6. градиенты ядра и сдвига: сумма по всем окнам (одно ядро на всю карту — общие веса)
      const gk = [];
      for (let f = 0; f < d.F; f++) {
        for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
          const val = bw.gK[f][c][u][v];
          const parts = [];
          const partsT = [];
          let first = null;
          let flip = 0;
          for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
            const x = cell(d, i, j, u, v);
            if (x) {
              parts.push(N.d(f + 1, i + 1, j + 1, t) + '*' + N.x(c + 1, x[0] + 1, x[1] + 1));
              partsT.push(N.dT(f + 1, i + 1, j + 1, t) + N.xT(c + 1, x[0] + 1, x[1] + 1));
              if (first === null) first = bw.dz[f][i][j] * s.x[c][x[0]][x[1]];
            }
            const xf = cell(d, i, j, d.k - 1 - u, d.k - 1 - v);
            if (xf) flip += bw.dz[f][i][j] * s.x[c][xf[0]][xf[1]];
          }
          gk.push(Q(N.g(N.k(f + 1, c + 1, u + 1, v + 1), t), N.dL(N.kT(f + 1, c + 1, u + 1, v + 1, 0), t), val, {
            role: 'gk', help: 'cgk', src: parts.length ? parts.join(' + ') : '0', tex: partsT.length ? partsT.join(' + ') : '0',
            wrongs: keep([{ v: parts.length > 1 ? first : NaN, why: 'cnOneTerm' }, { v: flip, why: 'cnFlipG' }], val), at: { f, c, u, v },
          }));
        }
        const all = [];
        const allT = [];
        for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
          all.push(N.d(f + 1, i + 1, j + 1, t));
          allT.push(N.dT(f + 1, i + 1, j + 1, t));
        }
        const gbv = bw.gb[f];
        gk.push(Q(N.g(N.b(f + 1), t), N.dL(N.bT(f + 1, 0), t), gbv, {
          role: 'gb', help: 'cgb', src: all.join(' + '), tex: allT.join(' + '), wrongs: keep([{ v: bw.dz[f][0][0], why: 'cnOneTerm' }, { v: gbv / all.length, why: 'cnMean' }], gbv), at: { f },
        }));
      }
      step('gk_' + t, 'cnn.gk', t, (L) => L.cn.gk(t), gk, { stage: 'k' });
      // ----- C7. (по условию) градиент по входу: полная свёртка δ с перевёрнутым ядром
      if (s.gx) {
        const gxf = [];
        for (let c = 0; c < d.C; c++) for (let rr = 0; rr < d.H; rr++) for (let qq = 0; qq < d.Wd; qq++) {
          const val = bw.gX[c][rr][qq];
          const parts = [];
          const partsT = [];
          let noflip = 0;
          for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
            const x = cell(d, i, j, u, v);
            if (x && x[0] === rr && x[1] === qq) {
              parts.push(N.d(f + 1, i + 1, j + 1, t) + '*' + N.k(f + 1, c + 1, u + 1, v + 1, t));
              partsT.push(N.dT(f + 1, i + 1, j + 1, t) + N.kT(f + 1, c + 1, u + 1, v + 1, t));
              noflip += bw.dz[f][i][j] * net.K[f][c][d.k - 1 - u][d.k - 1 - v];
            }
          }
          gxf.push(Q(N.g(N.x(c + 1, rr + 1, qq + 1), t), N.dL(N.xT(c + 1, rr + 1, qq + 1), t), val, {
            role: 'gx', help: 'cgx', src: parts.length ? parts.join(' + ') : '0', tex: partsT.length ? partsT.join(' + ') : '0',
            wrongs: keep([{ v: noflip, why: 'cnNoFlipX' }, { v: parts.length > 1 ? bw.dz[0][0][0] * net.K[0][c][0][0] : NaN, why: 'cnOneTerm' }], val), at: { c, i: rr, j: qq },
          }));
        }
        step('gx_' + t, 'cnn.gx', t, (L) => L.cn.gx(t), gxf, { stage: 'x' });
      }
      if (t === U) break;
      // ----- D. обновление: выходной слой, затем ядра; сдвиг со своим знаком
      const nx = it[t + 1].net;
      const upQ = (name, lhs, old, oldT, gName, gTex, v, ov, gv, at) => Q(name, lhs, v, {
        role: 'new', help: 'newAll', src: old + ' + (-eta*' + gName + ')', tex: oldT + ' + \\bigl(-\\eta\\,' + gTex + '\\bigr)',
        wrongs: keep([{ v: ov + s.eta * gv, why: 'upHill' }, { v: ov - gv, why: 'noEta' }, { v: -s.eta * gv, why: 'shiftOnly' }], v), at,
      });
      const uf = [];
      net.W.forEach((row, i) => row.forEach((w, kk) => uf.push(upQ(N.w(i + 1, kk + 1, t + 1), N.wT(i + 1, kk + 1, t + 1), N.w(i + 1, kk + 1, t), N.wT(i + 1, kk + 1, t),
        N.g(N.w(i + 1, kk + 1), t), N.dL(N.wT(i + 1, kk + 1, 0), t), nx.W[i][kk], w, bw.gW[i][kk], { i, k: kk }))));
      net.c.forEach((cv, i) => uf.push(upQ(N.c(i + 1, t + 1), N.cT(i + 1, t + 1), N.c(i + 1, t), N.cT(i + 1, t), N.g(N.c(i + 1), t), N.dL(N.cT(i + 1, 0), t), nx.c[i], cv, bw.gc[i], { i })));
      step('uf_' + t, 'cnn.upfc', t, (L) => L.cn.upfc(t), uf, { stage: 'o' });
      const uk = [];
      for (let f = 0; f < d.F; f++) {
        for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
          uk.push(upQ(N.k(f + 1, c + 1, u + 1, v + 1, t + 1), N.kT(f + 1, c + 1, u + 1, v + 1, t + 1), N.k(f + 1, c + 1, u + 1, v + 1, t), N.kT(f + 1, c + 1, u + 1, v + 1, t),
            N.g(N.k(f + 1, c + 1, u + 1, v + 1), t), N.dL(N.kT(f + 1, c + 1, u + 1, v + 1, 0), t), nx.K[f][c][u][v], net.K[f][c][u][v], bw.gK[f][c][u][v], { f, c, u, v }));
        }
        uk.push(upQ(N.b(f + 1, t + 1), N.bT(f + 1, t + 1), N.b(f + 1, t), N.bT(f + 1, t), N.g(N.b(f + 1), t), N.dL(N.bT(f + 1, 0), t), nx.b[f], net.b[f], bw.gb[f], { f }));
      }
      step('uk_' + t, 'cnn.upk', t, (L) => L.cn.upk(t), uk, { stage: 'k' });
    }
  }

  /* =================================================================================
   * Тексты (ru / en / uz)
   * ================================================================================= */
  const ACT_NAME = {
    ru: { relu: 'ReLU', sig: 'сигмоида', tanh: 'tanh', id: 'линейный', softmax: 'softmax' },
    en: { relu: 'ReLU', sig: 'sigmoid', tanh: 'tanh', id: 'linear', softmax: 'softmax' },
    uz: { relu: 'ReLU', sig: 'sigmoida', tanh: 'tanh', id: 'chiziqli', softmax: 'softmax' },
  };
  const POOL_NAME = {
    ru: { none: 'без пулинга', max: 'max-пулинг 2×2', avg: 'усредняющий пулинг 2×2' },
    en: { none: 'no pooling', max: '2×2 max pooling', avg: '2×2 average pooling' },
    uz: { none: 'pulingsiz', max: '2×2 max-puling', avg: '2×2 o‘rtacha puling' },
  };
  const LOSS_NAME = {
    ru: { mse: 'квадратичные потери $L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: 'бинарная перекрёстная энтропия $L = -\\bigl(y\\ln\\hat y + (1 - y)\\ln(1 - \\hat y)\\bigr)$', ce: 'перекрёстная энтропия $L = -\\sum_i y_i\\ln\\hat y_i$' },
    en: { mse: 'squared loss $L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: 'binary cross-entropy $L = -\\bigl(y\\ln\\hat y + (1 - y)\\ln(1 - \\hat y)\\bigr)$', ce: 'cross-entropy $L = -\\sum_i y_i\\ln\\hat y_i$' },
    uz: { mse: 'kvadratik yo‘qotish $L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: 'binar kross-entropiya $L = -\\bigl(y\\ln\\hat y + (1 - y)\\ln(1 - \\hat y)\\bigr)$', ce: 'kross-entropiya $L = -\\sum_i y_i\\ln\\hat y_i$' },
  };
  /** Короткая запись устройства: 5×5 → свёртка 3×3 ×1, s = 1 → ReLU → max 2×2 → 4 → 1 (σ). */
  function archShort(s) {
    const d = dims(s);
    return (d.C > 1 ? d.C + '×' : '') + d.H + '×' + d.Wd + ' → ' + d.F + '×' + d.k + '×' + d.k + (d.st > 1 ? ' s' + d.st : '') + (d.pad ? ' p' + d.pad : '') + ' → ' + d.F + '×' + d.Ho + '×' + d.Wo + (d.pool ? ' → ' + s.pool + ' → ' + d.F + '×' + d.Hp + '×' + d.Wp : '') + ' → ' + d.flat + ' → ' + d.nO;
  }
  const T = {
    ru: {
      title: 'Свёрточная сеть',
      summary: 'Тренажёр: свёрточная сеть (CNN) по косточкам — свёртка окном, активация, пулинг, выпрямление, выходной слой, потери, обратный проход до градиента ядра и шаг обучения; полная расшифровка каждой клетки карт.',
      kind: 'Свёрточная сеть (CNN)',
      kindDesc: 'Свёртка $z_{ij} = \\sum_{u,v} k_{uv}\\,x_{i+u-1,\\,j+v-1} + b$, активация, пулинг, выпрямление, выходной слой; обратный проход до $\\frac{\\partial L}{\\partial K}$ — суммы по всем окнам.',
      levels: [
        { name: 'Простой', desc: 'Один канал, один фильтр 2×2, шаг 1, ReLU, без пулинга или с max-пулингом, один выход и квадратичные потери.' },
        { name: 'Средний', desc: 'Ядро 3×3 или шаг 2, отступ, усредняющий пулинг, сигмоида и перекрёстная энтропия, два фильтра.' },
        { name: 'Сложный', desc: 'Два канала или два фильтра с max-пулингом, softmax на несколько классов, градиент по входу $\\frac{\\partial L}{\\partial X}$, два шага обучения.' },
      ],
      task: (n, gx) => (n === 0 ? 'Сделайте прямой проход (свёртка, активация, пулинг, выход), посчитайте потери и обратным проходом найдите градиенты ядра, сдвигов и весов выходного слоя' + (gx ? ', а также градиент по входу $\\frac{\\partial L}{\\partial X}$' : '') + '.' : 'Сделайте ' + (n === 1 ? 'один шаг обучения' : n + ' шага обучения') + ': прямой проход, потери, обратный проход до градиента ядра' + (gx ? ' (и по входу)' : '') + ', обновление всех параметров — и проверьте прямым проходом с новыми весами, уменьшились ли потери.'),
      arch: 'Устройство', lossL: 'Потери', data: 'Данные', start: 'Начальные параметры', step: 'шаг', input: 'Вход', kernel: 'Ядро', head: 'Выходной слой', filters: (F, k) => (F === 1 ? 'фильтр ' + k : F + ' фильтра ' + k), flatOrder: 'выпрямление по строкам, карта за картой',
      conv: (t) => (t ? 'Проверка: свёртка с новым ядром' : 'Свёртка: карта признаков $Z$'),
      act: (t) => (t ? 'Проверка: активация' : 'Активация: карта $A = \\varphi(Z)$'),
      pool: (k, t) => (t ? 'Проверка: пулинг' : (k === 'max' ? 'Max-пулинг' : 'Усредняющий пулинг') + ' 2×2: карта $P$'),
      flat: (t) => (t ? 'Проверка: выпрямление' : 'Выпрямление: карты → вектор $\\mathbf h$'),
      fc: (t) => (t ? 'Проверка: выходной слой' : 'Выходной слой: $o = W\\mathbf h + c$'),
      loss: (t) => (t ? 'Проверка: потери после шага ' + t : 'Ошибка и потери'),
      out: (t) => 'Обратный проход: ошибка выхода $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      gfc: (t) => 'Градиенты выходного слоя: $\\frac{\\partial L}{\\partial W}$, $\\frac{\\partial L}{\\partial c}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      back: (pool, t) => 'Назад через выходной слой: $\\frac{\\partial L}{\\partial ' + (pool ? 'P' : 'A') + '}$ (обратно в форму карты)' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      unpool: (k, t) => 'Назад через ' + (k === 'max' ? 'max-пулинг' : 'усредняющий пулинг') + ': $\\frac{\\partial L}{\\partial A}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      dz: (t) => 'Через активацию: $\\delta = \\frac{\\partial L}{\\partial Z}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      gk: (t) => 'Градиенты ядра и сдвига: $\\frac{\\partial L}{\\partial K}$, $\\frac{\\partial L}{\\partial b}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      gx: (t) => 'Градиент по входу: $\\frac{\\partial L}{\\partial X}$' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
      upfc: (t) => 'Обновление выходного слоя (шаг ' + (t + 1) + ')',
      upk: (t) => 'Обновление ядра и сдвига (шаг ' + (t + 1) + ')',
      moreNote: (n) => (n === 0 ? 'По условию — один прямой и обратный проход. Хотите обучать дальше — создайте следующий шаг: обновление ядра, сдвигов и весов $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ и прямой проход после него.' : 'По условию — ' + (n === 1 ? '1 шаг обучения' : n + ' шага обучения') + '. Хотите дальше — создайте следующий шаг: обратный проход, обновление и прямой проход после него.'),
    },
    en: {
      title: 'Convolutional network',
      summary: 'Practice: a convolutional network (CNN) bone by bone — the sliding-window convolution, activation, pooling, flattening, the output layer, the loss, the backward pass down to the kernel gradient and a training step; every cell of every map decoded.',
      kind: 'Convolutional network (CNN)',
      kindDesc: 'Convolution $z_{ij} = \\sum_{u,v} k_{uv}\\,x_{i+u-1,\\,j+v-1} + b$, activation, pooling, flattening, the output layer; the backward pass down to $\\frac{\\partial L}{\\partial K}$ — sums over all windows.',
      levels: [
        { name: 'Easy', desc: 'One channel, one 2×2 filter, stride 1, ReLU, no pooling or max pooling, one output and squared loss.' },
        { name: 'Medium', desc: 'A 3×3 kernel or stride 2, padding, average pooling, sigmoid and cross-entropy, two filters.' },
        { name: 'Hard', desc: 'Two channels or two filters with max pooling, softmax over several classes, the input gradient $\\frac{\\partial L}{\\partial X}$, two training steps.' },
      ],
      task: (n, gx) => (n === 0 ? 'Do the forward pass (convolution, activation, pooling, output), compute the loss and find by the backward pass the gradients of the kernel, the biases and the output weights' + (gx ? ', and also the input gradient $\\frac{\\partial L}{\\partial X}$' : '') + '.' : 'Make ' + (n === 1 ? 'one training step' : n + ' training steps') + ': forward pass, loss, backward pass down to the kernel gradient' + (gx ? ' (and the input)' : '') + ', update of all parameters — and check by a forward pass with the new weights whether the loss went down.'),
      arch: 'Structure', lossL: 'Loss', data: 'Data', start: 'Initial parameters', step: 'step', input: 'Input', kernel: 'Kernel', head: 'Output layer', filters: (F, k) => (F === 1 ? 'one ' + k + ' filter' : F + ' ' + k + ' filters'), flatOrder: 'flattened row by row, map after map',
      conv: (t) => (t ? 'Check: convolution with the new kernel' : 'Convolution: the feature map $Z$'),
      act: (t) => (t ? 'Check: activation' : 'Activation: the map $A = \\varphi(Z)$'),
      pool: (k, t) => (t ? 'Check: pooling' : (k === 'max' ? '2×2 max pooling' : '2×2 average pooling') + ': the map $P$'),
      flat: (t) => (t ? 'Check: flattening' : 'Flattening: maps → the vector $\\mathbf h$'),
      fc: (t) => (t ? 'Check: output layer' : 'Output layer: $o = W\\mathbf h + c$'),
      loss: (t) => (t ? 'Check: loss after step ' + t : 'Error and loss'),
      out: (t) => 'Backward pass: the output error $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      gfc: (t) => 'Gradients of the output layer: $\\frac{\\partial L}{\\partial W}$, $\\frac{\\partial L}{\\partial c}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      back: (pool, t) => 'Back through the output layer: $\\frac{\\partial L}{\\partial ' + (pool ? 'P' : 'A') + '}$ (back into the shape of the map)' + (t ? ' (step ' + (t + 1) + ')' : ''),
      unpool: (k, t) => 'Back through ' + (k === 'max' ? 'max pooling' : 'average pooling') + ': $\\frac{\\partial L}{\\partial A}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      dz: (t) => 'Through the activation: $\\delta = \\frac{\\partial L}{\\partial Z}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      gk: (t) => 'Gradients of the kernel and the bias: $\\frac{\\partial L}{\\partial K}$, $\\frac{\\partial L}{\\partial b}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      gx: (t) => 'The input gradient: $\\frac{\\partial L}{\\partial X}$' + (t ? ' (step ' + (t + 1) + ')' : ''),
      upfc: (t) => 'Update of the output layer (step ' + (t + 1) + ')',
      upk: (t) => 'Update of the kernel and the bias (step ' + (t + 1) + ')',
      moreNote: (n) => (n === 0 ? 'The problem asks for one forward and backward pass. Want to train further — create the next step: update of the kernel, the biases and the weights $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ and the forward pass after it.' : 'The problem asks for ' + (n === 1 ? '1 training step' : n + ' training steps') + '. Want more — create the next step: backward pass, update and the forward pass after it.'),
    },
    uz: {
      title: 'Svyortkali tarmoq',
      summary: 'Mashq: svyortkali tarmoq (CNN) mayda detallarigacha — oyna bilan svyortka, aktivatsiya, puling, tekislash, chiqish qatlami, yo‘qotish, yadro gradiyentigacha teskari o‘tish va o‘qitish qadami; xaritalarning har bir katagi ochib beriladi.',
      kind: 'Svyortkali tarmoq (CNN)',
      kindDesc: 'Svyortka $z_{ij} = \\sum_{u,v} k_{uv}\\,x_{i+u-1,\\,j+v-1} + b$, aktivatsiya, puling, tekislash, chiqish qatlami; $\\frac{\\partial L}{\\partial K}$ gacha teskari o‘tish — barcha oynalar bo‘yicha yig‘indilar.',
      levels: [
        { name: 'Oson', desc: 'Bitta kanal, bitta 2×2 filtr, qadam 1, ReLU, pulingsiz yoki max-puling bilan, bitta chiqish va kvadratik yo‘qotish.' },
        { name: 'O‘rta', desc: '3×3 yadro yoki 2 qadam, chekka to‘ldirish, o‘rtacha puling, sigmoida va kross-entropiya, ikkita filtr.' },
        { name: 'Qiyin', desc: 'Ikki kanal yoki max-pulingli ikki filtr, bir necha sinfga softmax, kirish bo‘yicha gradiyent $\\frac{\\partial L}{\\partial X}$, ikki o‘qitish qadami.' },
      ],
      task: (n, gx) => (n === 0 ? 'To‘g‘ri o‘tishni bajaring (svyortka, aktivatsiya, puling, chiqish), yo‘qotishni hisoblang va teskari o‘tish bilan yadro, siljishlar va chiqish vaznlari gradiyentlarini toping' + (gx ? ', shuningdek kirish bo‘yicha gradiyent $\\frac{\\partial L}{\\partial X}$ ni' : '') + '.' : n + ' ta o‘qitish qadamini bajaring: to‘g‘ri o‘tish, yo‘qotish, yadro gradiyentigacha teskari o‘tish' + (gx ? ' (va kirish bo‘yicha)' : '') + ', barcha parametrlarni yangilash — va yangi vaznlar bilan to‘g‘ri o‘tishda yo‘qotish kamayganini tekshiring.'),
      arch: 'Tuzilishi', lossL: 'Yo‘qotish', data: 'Ma’lumotlar', start: 'Boshlang‘ich parametrlar', step: 'qadam', input: 'Kirish', kernel: 'Yadro', head: 'Chiqish qatlami', filters: (F, k) => F + ' ta ' + k + ' filtr', flatOrder: 'satrma-satr tekislash, xarita ketidan xarita',
      conv: (t) => (t ? 'Tekshiruv: yangi yadro bilan svyortka' : 'Svyortka: $Z$ belgilar xaritasi'),
      act: (t) => (t ? 'Tekshiruv: aktivatsiya' : 'Aktivatsiya: $A = \\varphi(Z)$ xarita'),
      pool: (k, t) => (t ? 'Tekshiruv: puling' : '2×2 ' + (k === 'max' ? 'max-puling' : 'o‘rtacha puling') + ': $P$ xarita'),
      flat: (t) => (t ? 'Tekshiruv: tekislash' : 'Tekislash: xaritalar → $\\mathbf h$ vektor'),
      fc: (t) => (t ? 'Tekshiruv: chiqish qatlami' : 'Chiqish qatlami: $o = W\\mathbf h + c$'),
      loss: (t) => (t ? 'Tekshiruv: ' + t + '-qadamdan keyingi yo‘qotish' : 'Xatolik va yo‘qotish'),
      out: (t) => 'Teskari o‘tish: chiqish xatosi $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      gfc: (t) => 'Chiqish qatlami gradiyentlari: $\\frac{\\partial L}{\\partial W}$, $\\frac{\\partial L}{\\partial c}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      back: (pool, t) => 'Chiqish qatlami orqali orqaga: $\\frac{\\partial L}{\\partial ' + (pool ? 'P' : 'A') + '}$ (xarita shakliga qaytarib)' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      unpool: (k, t) => (k === 'max' ? 'Max-puling' : 'O‘rtacha puling') + ' orqali orqaga: $\\frac{\\partial L}{\\partial A}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      dz: (t) => 'Aktivatsiya orqali: $\\delta = \\frac{\\partial L}{\\partial Z}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      gk: (t) => 'Yadro va siljish gradiyentlari: $\\frac{\\partial L}{\\partial K}$, $\\frac{\\partial L}{\\partial b}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      gx: (t) => 'Kirish bo‘yicha gradiyent: $\\frac{\\partial L}{\\partial X}$' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
      upfc: (t) => 'Chiqish qatlamini yangilash (' + (t + 1) + '-qadam)',
      upk: (t) => 'Yadro va siljishni yangilash (' + (t + 1) + '-qadam)',
      moreNote: (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish. Davom ettirmoqchi bo‘lsangiz, keyingi qadamni yarating: yadro, siljishlar va vaznlarni yangilash $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ va undan keyingi to‘g‘ri o‘tish.' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami. Davom ettirish uchun keyingi qadamni yarating: teskari o‘tish, yangilash va undan keyingi to‘g‘ri o‘tish.'),
    },
  };
  const TL = (lang) => T[lang] || T.ru;
  const cnOf = (X) => ({ conv: X.conv, act: X.act, pool: X.pool, flat: X.flat, fc: X.fc, loss: X.loss, out: X.out, gfc: X.gfc, back: X.back, unpool: X.unpool, dz: X.dz, gk: X.gk, gx: X.gx, upfc: X.upfc, upk: X.upk });

  /* ------------------------- таблицы ядра: тексты шагов, подсказки, справка, ошибки ------------------------- */
  const tables = {
    STR: {
      ru: { kinds: { cnn: T.ru.kind }, kindsDesc: { cnn: T.ru.kindDesc }, cn: cnOf(T.ru) },
      en: { kinds: { cnn: T.en.kind }, kindsDesc: { cnn: T.en.kindDesc }, cn: cnOf(T.en) },
      uz: { kinds: { cnn: T.uz.kind }, kindsDesc: { cnn: T.uz.kindDesc }, cn: cnOf(T.uz) },
    },
    INTRO: {
      ru: {
        'cnn.conv': 'Ядро $K$ скользит по входу окном $k\\times k$ с шагом $s$. В каждой позиции — сумма произведений «элемент ядра × пиксель под ним» по всем каналам, плюс сдвиг $b$. Ядро не переворачивают: $k_{11}$ ложится на левый верхний пиксель окна.',
        'cnn.act': 'К каждой клетке карты $Z$ — функция активации: $a_{ij} = \\varphi(z_{ij})$.',
        'cnn.pool': 'Окно 2×2 проходит по карте активаций и сжимает её: из четырёх чисел остаётся одно — максимум или среднее.',
        'cnn.flat': 'Карты вытягиваются в один вектор $\\mathbf h$: строка за строкой, карта первого фильтра, затем второго.',
        'cnn.fc': 'Обычный полносвязный слой: $o_i = \\sum_k w_{ik} h_k + c_i$, затем активация выхода.',
        'cnn.loss': 'Сравните ответ сети с правильным $y$: разность и потери по формуле условия.',
        'cnn.out': 'Обратный проход начинается с выхода: $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$.',
        'cnn.gfc': 'Как в Dense: $\\frac{\\partial L}{\\partial w_{ik}} = \\delta^{\\circ}_i h_k$, $\\frac{\\partial L}{\\partial c_i} = \\delta^{\\circ}_i$.',
        'cnn.back': 'Ошибка уходит назад через старые веса $W$: $\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\delta^{\\circ}_i$. Число $h_k$ — это клетка карты, поэтому градиент кладут обратно в ту же клетку.',
        'cnn.unpool': 'Пулинг возвращает градиент в карту активаций: у максимума — только победившей клетке окна, у среднего — каждой клетке по четверти.',
        'cnn.dz': 'Через активацию: $\\delta_{ij} = \\frac{\\partial L}{\\partial a_{ij}}\\,\\varphi\'(z_{ij})$ — клетка за клеткой.',
        'cnn.gk': 'Одно ядро работает во всех окнах (общие веса), поэтому его градиент — сумма по всем позициям: $\\frac{\\partial L}{\\partial k_{uv}} = \\sum_{i,j}\\delta_{ij}\\,x_{i+u-1,\\,j+v-1}$ — это свёртка входа с картой $\\delta$. Сдвиг входит в каждую клетку: $\\frac{\\partial L}{\\partial b} = \\sum_{i,j}\\delta_{ij}$.',
        'cnn.gx': 'Пиксель входа попадает в несколько окон и в каждом умножается на свой элемент ядра; градиент собирает все эти вклады — полная свёртка карты $\\delta$ с перевёрнутым ядром.',
        'cnn.upfc': 'Веса выходного слоя сдвигаются против своих градиентов: $\\theta \\leftarrow \\theta + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\bigr)$.',
        'cnn.upk': 'Каждый элемент ядра и сдвиг — тоже: $k \\leftarrow k + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial k}\\bigr)$.',
      },
      en: {
        'cnn.conv': 'The kernel $K$ slides over the input with a $k\\times k$ window and stride $s$. At every position — the sum of products “kernel element × the pixel under it” over all channels, plus the bias $b$. The kernel is not flipped: $k_{11}$ lies on the top-left pixel of the window.',
        'cnn.act': 'Apply the activation to every cell of the map $Z$: $a_{ij} = \\varphi(z_{ij})$.',
        'cnn.pool': 'A 2×2 window walks over the activation map and shrinks it: of four numbers one is left — the maximum or the mean.',
        'cnn.flat': 'The maps are stretched into one vector $\\mathbf h$: row after row, the map of the first filter, then the second.',
        'cnn.fc': 'An ordinary fully connected layer: $o_i = \\sum_k w_{ik} h_k + c_i$, then the output activation.',
        'cnn.loss': 'Compare the network’s answer with the correct $y$: the difference and the loss by the formula of the problem.',
        'cnn.out': 'The backward pass starts at the output: $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$.',
        'cnn.gfc': 'As in Dense: $\\frac{\\partial L}{\\partial w_{ik}} = \\delta^{\\circ}_i h_k$, $\\frac{\\partial L}{\\partial c_i} = \\delta^{\\circ}_i$.',
        'cnn.back': 'The error goes back through the old weights $W$: $\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\delta^{\\circ}_i$. The number $h_k$ is a cell of a map, so its gradient goes back into the same cell.',
        'cnn.unpool': 'Pooling returns the gradient into the activation map: for the maximum — only to the winning cell of the window, for the mean — a quarter to every cell.',
        'cnn.dz': 'Through the activation: $\\delta_{ij} = \\frac{\\partial L}{\\partial a_{ij}}\\,\\varphi\'(z_{ij})$ — cell by cell.',
        'cnn.gk': 'One kernel works in all windows (shared weights), so its gradient is a sum over all positions: $\\frac{\\partial L}{\\partial k_{uv}} = \\sum_{i,j}\\delta_{ij}\\,x_{i+u-1,\\,j+v-1}$ — a convolution of the input with the map $\\delta$. The bias enters every cell: $\\frac{\\partial L}{\\partial b} = \\sum_{i,j}\\delta_{ij}$.',
        'cnn.gx': 'An input pixel falls into several windows and is multiplied by its own kernel element in each; the gradient collects all these contributions — a full convolution of the map $\\delta$ with the flipped kernel.',
        'cnn.upfc': 'The output weights move against their gradients: $\\theta \\leftarrow \\theta + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\bigr)$.',
        'cnn.upk': 'So does every kernel element and the bias: $k \\leftarrow k + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial k}\\bigr)$.',
      },
      uz: {
        'cnn.conv': '$K$ yadro kirish bo‘ylab $k\\times k$ oyna bilan $s$ qadamda siljiydi. Har bir holatda — barcha kanallar bo‘yicha «yadro elementi × uning ostidagi piksel» ko‘paytmalari yig‘indisi, plyus $b$ siljish. Yadro ag‘darilmaydi: $k_{11}$ oynaning chap yuqori pikseliga tushadi.',
        'cnn.act': '$Z$ xaritaning har bir katagiga aktivatsiya: $a_{ij} = \\varphi(z_{ij})$.',
        'cnn.pool': '2×2 oyna aktivatsiyalar xaritasi bo‘ylab yuradi va uni siqadi: to‘rtta sondan bittasi qoladi — maksimum yoki o‘rtacha.',
        'cnn.flat': 'Xaritalar bitta $\\mathbf h$ vektorga cho‘ziladi: satr ketidan satr, birinchi filtr xaritasi, keyin ikkinchisi.',
        'cnn.fc': 'Oddiy to‘liq bog‘langan qatlam: $o_i = \\sum_k w_{ik} h_k + c_i$, keyin chiqish aktivatsiyasi.',
        'cnn.loss': 'Tarmoq javobini to‘g‘ri $y$ bilan solishtiring: ayirma va shartdagi formula bo‘yicha yo‘qotish.',
        'cnn.out': 'Teskari o‘tish chiqishdan boshlanadi: $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$.',
        'cnn.gfc': 'Dense dagidek: $\\frac{\\partial L}{\\partial w_{ik}} = \\delta^{\\circ}_i h_k$, $\\frac{\\partial L}{\\partial c_i} = \\delta^{\\circ}_i$.',
        'cnn.back': 'Xato eski $W$ vaznlar orqali orqaga ketadi: $\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\delta^{\\circ}_i$. $h_k$ soni — xarita katagi, shuning uchun gradiyent xuddi shu katakka qaytariladi.',
        'cnn.unpool': 'Puling gradiyentni aktivatsiyalar xaritasiga qaytaradi: maksimumda — faqat oynaning g‘olib katagiga, o‘rtachada — har bir katakka chorakdan.',
        'cnn.dz': 'Aktivatsiya orqali: $\\delta_{ij} = \\frac{\\partial L}{\\partial a_{ij}}\\,\\varphi\'(z_{ij})$ — katakma-katak.',
        'cnn.gk': 'Bitta yadro barcha oynalarda ishlaydi (umumiy vaznlar), shuning uchun uning gradiyenti — barcha holatlar bo‘yicha yig‘indi: $\\frac{\\partial L}{\\partial k_{uv}} = \\sum_{i,j}\\delta_{ij}\\,x_{i+u-1,\\,j+v-1}$ — kirishning $\\delta$ xarita bilan svyortkasi. Siljish har bir katakka kiradi: $\\frac{\\partial L}{\\partial b} = \\sum_{i,j}\\delta_{ij}$.',
        'cnn.gx': 'Kirish pikseli bir nechta oynaga tushadi va har birida yadroning o‘z elementiga ko‘paytiriladi; gradiyent bu hissalarning barchasini yig‘adi — $\\delta$ xaritaning ag‘darilgan yadro bilan to‘liq svyortkasi.',
        'cnn.upfc': 'Chiqish qatlami vaznlari o‘z gradiyentlariga qarshi siljiydi: $\\theta \\leftarrow \\theta + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\bigr)$.',
        'cnn.upk': 'Yadroning har bir elementi va siljish ham: $k \\leftarrow k + \\bigl(-\\eta\\,\\frac{\\partial L}{\\partial k}\\bigr)$.',
      },
    },
    HINT: {
      ru: {
        'cnn.conv': 'Окно выхода $(i, j)$ начинается с пикселя $(s(i-1)+1-p,\\ s(j-1)+1-p)$ входа ($s$ — шаг, $p$ — отступ; при $p = 1$ первое окно захватывает рамку отступа). Наложите ядро на окно и сложите произведения совпавших клеток, затем прибавьте $b$. Клетки отступа — нули.',
        'cnn.act': (p) => ({ relu: 'ReLU оставляет положительное и обнуляет отрицательное: $a = \\max(0, z)$.', sig: 'Сигмоида: $a = \\sigma(z) = \\frac{1}{1 + e^{-z}}$; при $z = 0$ это $0{,}5$.', tanh: '$a = \\tanh z = \\frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}$ — по калькулятору; знак $a$ совпадает со знаком $z$.' })[p.cnn.act],
        'cnn.pool': 'Окно пулинга $(i, j)$ — клетки карты $A$ со строк $s(i-1)+1, s(i-1)+2$ и столбцов $s(j-1)+1, s(j-1)+2$, где $s$ — шаг пулинга.',
        'cnn.flat': 'Сначала первая строка первой карты слева направо, потом вторая строка… Если фильтров два — затем карта второго фильтра.',
        'cnn.fc': 'Строка весов на вектор $\\mathbf h$, плюс сдвиг $c$; затем активация выхода, если она не линейная.',
        'cnn.loss': 'Разность $\\hat y - y$ (выход минус ответ), затем формула потерь.',
        'cnn.out': (p) => p.cnn.out === 'sig' && p.cnn.loss === 'mse' ? 'Ошибка выхода — производная потерь по $o$ (до активации выхода). Сигмоида с квадратичными потерями: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$ — разность умножается на производную сигмоиды.' : 'Ошибка выхода — производная потерь по $o$ (до активации выхода). ' + (p.cnn.out === 'id' ? 'Линейный выход и квадратичные потери' : p.cnn.out === 'sig' ? 'Сигмоида и бинарная перекрёстная энтропия' : 'Softmax и перекрёстная энтропия') + ' сокращаются в простую разность: $\\delta^{\\circ} = \\hat y - y$.',
        'cnn.gfc': 'Вес $w_{ik}$ умножает $h_k$ и попадает в выход $i$: его градиент — $\\delta^{\\circ}_i h_k$.',
        'cnn.back': 'Клетка карты, ставшая числом $h_k$, влияет на все выходы: $\\sum_i w_{ik}\\delta^{\\circ}_i$ — столбец $k$ матрицы $W$.',
        'cnn.unpool': (p) => (p.cnn.pool === 'max' ? 'В каждом окне градиент получает только клетка, где был максимум, остальные — 0' + ((p.cnn.pstride || 2) < 2 ? '; окна перекрываются (шаг 1): если клетка — максимум нескольких окон, вклады складываются.' : '.') : 'Каждая клетка окна получает четверть градиента окна' + ((p.cnn.pstride || 2) < 2 ? '; окна перекрываются (шаг 1): клетка из нескольких окон собирает четверти от каждого.' : '.')),
        'cnn.dz': (p) => 'Умножьте градиент по клетке $A$ на производную активации в этой клетке: ' + ({ relu: '$\\operatorname{ReLU}\'(z) = [z > 0]$ — 1 там, где $z > 0$, иначе 0.', sig: '$\\sigma\'(z) = a(1 - a)$ — через уже найденное $a$.', tanh: '$\\tanh\'(z) = 1 - a^2$ — через уже найденное $a$.' })[p.cnn.act],
        'cnn.gk': 'Для $k_{uv}$ возьмите в каждом окне $(i, j)$ пиксель, на который ложится $k_{uv}$, умножьте на $\\delta_{ij}$ и сложите по всем окнам. Для $b$ сложите все $\\delta_{ij}$.',
        'cnn.gx': 'Найдите все окна, куда попал пиксель, и в каждом — элемент ядра, который на него лёг; сложите $\\delta_{ij}\\cdot k_{uv}$.',
        'cnn.upfc': 'Новое значение = старое + $(-\\eta)\\cdot$ градиент.',
        'cnn.upk': 'Новое значение = старое + $(-\\eta)\\cdot$ градиент — для каждого элемента ядра и сдвига.',
      },
      en: {
        'cnn.conv': 'The output window $(i, j)$ starts at the input pixel $(s(i-1)+1-p,\\ s(j-1)+1-p)$ ($s$ is the stride, $p$ the padding; with $p = 1$ the first window takes in the padding frame). Lay the kernel on the window, add the products of matching cells, then add $b$. Padding cells are zeros.',
        'cnn.act': (p) => ({ relu: 'ReLU keeps the positive and zeroes the negative: $a = \\max(0, z)$.', sig: 'The sigmoid: $a = \\sigma(z) = \\frac{1}{1 + e^{-z}}$; at $z = 0$ it is $0.5$.', tanh: '$a = \\tanh z = \\frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}$ — with a calculator; $a$ has the sign of $z$.' })[p.cnn.act],
        'cnn.pool': 'The pooling window $(i, j)$ is the cells of the map $A$ in rows $s(i-1)+1, s(i-1)+2$ and columns $s(j-1)+1, s(j-1)+2$, where $s$ is the pooling stride.',
        'cnn.flat': 'First the first row of the first map from left to right, then the second row… With two filters, the map of the second filter comes next.',
        'cnn.fc': 'A row of weights times the vector $\\mathbf h$, plus the bias $c$; then the output activation if it is not linear.',
        'cnn.loss': 'The difference $\\hat y - y$ (output minus answer), then the loss formula.',
        'cnn.out': (p) => p.cnn.out === 'sig' && p.cnn.loss === 'mse' ? 'The output error is the derivative of the loss with respect to $o$ (before the output activation). A sigmoid with squared loss: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$ — the difference is multiplied by the sigmoid derivative.' : 'The output error is the derivative of the loss with respect to $o$ (before the output activation). ' + (p.cnn.out === 'id' ? 'A linear output and squared loss' : p.cnn.out === 'sig' ? 'A sigmoid and binary cross-entropy' : 'Softmax and cross-entropy') + ' cancel into a simple difference: $\\delta^{\\circ} = \\hat y - y$.',
        'cnn.gfc': 'The weight $w_{ik}$ multiplies $h_k$ and goes into output $i$: its gradient is $\\delta^{\\circ}_i h_k$.',
        'cnn.back': 'The map cell that became the number $h_k$ affects all outputs: $\\sum_i w_{ik}\\delta^{\\circ}_i$ — column $k$ of the matrix $W$.',
        'cnn.unpool': (p) => (p.cnn.pool === 'max' ? 'In every window only the cell of the maximum gets the gradient, the others get 0' + ((p.cnn.pstride || 2) < 2 ? '; the windows overlap (stride 1): if a cell is the maximum of several windows, the contributions add up.' : '.') : 'Every cell of the window gets a quarter of the window’s gradient' + ((p.cnn.pstride || 2) < 2 ? '; the windows overlap (stride 1): a cell in several windows collects a quarter from each.' : '.')),
        'cnn.dz': (p) => 'Multiply the gradient of the cell of $A$ by the activation derivative in this cell: ' + ({ relu: '$\\operatorname{ReLU}\'(z) = [z > 0]$ — 1 where $z > 0$, otherwise 0.', sig: '$\\sigma\'(z) = a(1 - a)$ — from the $a$ you already found.', tanh: '$\\tanh\'(z) = 1 - a^2$ — from the $a$ you already found.' })[p.cnn.act],
        'cnn.gk': 'For $k_{uv}$ take in every window $(i, j)$ the pixel $k_{uv}$ lies on, multiply it by $\\delta_{ij}$ and add over all windows. For $b$ add all the $\\delta_{ij}$.',
        'cnn.gx': 'Find all windows the pixel fell into and in each the kernel element that lay on it; add the $\\delta_{ij}\\cdot k_{uv}$.',
        'cnn.upfc': 'New value = old + $(-\\eta)\\cdot$ gradient.',
        'cnn.upk': 'New value = old + $(-\\eta)\\cdot$ gradient — for every kernel element and the bias.',
      },
      uz: {
        'cnn.conv': 'Chiqishning $(i, j)$ oynasi kirishning $(s(i-1)+1-p,\\ s(j-1)+1-p)$ pikselidan boshlanadi ($s$ — qadam, $p$ — chekka to‘ldirish; $p = 1$ da birinchi oyna to‘ldirish ramkasini ham oladi). Yadroni oynaga qo‘ying, mos kataklar ko‘paytmalarini qo‘shing, keyin $b$ ni qo‘shing. To‘ldirish kataklari — nollar.',
        'cnn.act': (p) => ({ relu: 'ReLU musbatni qoldiradi, manfiyni nolga aylantiradi: $a = \\max(0, z)$.', sig: 'Sigmoida: $a = \\sigma(z) = \\frac{1}{1 + e^{-z}}$; $z = 0$ da bu $0{,}5$.', tanh: '$a = \\tanh z = \\frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}$ — kalkulyatorda; $a$ ning ishorasi $z$ niki bilan bir xil.' })[p.cnn.act],
        'cnn.pool': 'Pulingning $(i, j)$ oynasi — $A$ xaritaning $s(i-1)+1, s(i-1)+2$ satrlari va $s(j-1)+1, s(j-1)+2$ ustunlaridagi kataklar, $s$ — puling qadami.',
        'cnn.flat': 'Avval birinchi xaritaning birinchi satri chapdan o‘ngga, keyin ikkinchi satr… Filtr ikkita bo‘lsa — keyin ikkinchi filtr xaritasi.',
        'cnn.fc': 'Vaznlar satri $\\mathbf h$ vektorga, plyus $c$ siljish; keyin chiqish aktivatsiyasi, agar u chiziqli bo‘lmasa.',
        'cnn.loss': '$\\hat y - y$ ayirma (chiqish minus javob), keyin yo‘qotish formulasi.',
        'cnn.out': (p) => p.cnn.out === 'sig' && p.cnn.loss === 'mse' ? 'Chiqish xatosi — yo‘qotishning $o$ bo‘yicha hosilasi (chiqish aktivatsiyasidan oldin). Kvadratik yo‘qotishli sigmoida: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$ — ayirma sigmoida hosilasiga ko‘paytiriladi.' : 'Chiqish xatosi — yo‘qotishning $o$ bo‘yicha hosilasi (chiqish aktivatsiyasidan oldin). ' + (p.cnn.out === 'id' ? 'Chiziqli chiqish va kvadratik yo‘qotish' : p.cnn.out === 'sig' ? 'Sigmoida va binar kross-entropiya' : 'Softmax va kross-entropiya') + ' oddiy ayirmaga qisqaradi: $\\delta^{\\circ} = \\hat y - y$.',
        'cnn.gfc': '$w_{ik}$ vazn $h_k$ ni ko‘paytiradi va $i$-chiqishga tushadi: uning gradiyenti — $\\delta^{\\circ}_i h_k$.',
        'cnn.back': '$h_k$ soniga aylangan xarita katagi barcha chiqishlarga ta’sir qiladi: $\\sum_i w_{ik}\\delta^{\\circ}_i$ — $W$ matritsaning $k$-ustuni.',
        'cnn.unpool': (p) => (p.cnn.pool === 'max' ? 'Har bir oynada gradiyentni faqat maksimum turgan katak oladi, qolganlari — 0' + ((p.cnn.pstride || 2) < 2 ? '; oynalar ustma-ust tushadi (qadam 1): katak bir nechta oynaning maksimumi bo‘lsa, hissalar qo‘shiladi.' : '.') : 'Oynaning har bir katagi oyna gradiyentining choragini oladi' + ((p.cnn.pstride || 2) < 2 ? '; oynalar ustma-ust tushadi (qadam 1): bir nechta oynadagi katak har biridan chorak yig‘adi.' : '.')),
        'cnn.dz': (p) => '$A$ katagi bo‘yicha gradiyentni shu katakdagi aktivatsiya hosilasiga ko‘paytiring: ' + ({ relu: '$\\operatorname{ReLU}\'(z) = [z > 0]$ — $z > 0$ bo‘lsa 1, aks holda 0.', sig: '$\\sigma\'(z) = a(1 - a)$ — topilgan $a$ orqali.', tanh: '$\\tanh\'(z) = 1 - a^2$ — topilgan $a$ orqali.' })[p.cnn.act],
        'cnn.gk': '$k_{uv}$ uchun har bir $(i, j)$ oynada $k_{uv}$ tushadigan pikselni oling, $\\delta_{ij}$ ga ko‘paytiring va barcha oynalar bo‘yicha qo‘shing. $b$ uchun barcha $\\delta_{ij}$ larni qo‘shing.',
        'cnn.gx': 'Piksel tushgan barcha oynalarni va har birida unga tushgan yadro elementini toping; $\\delta_{ij}\\cdot k_{uv}$ larni qo‘shing.',
        'cnn.upfc': 'Yangi qiymat = eski + $(-\\eta)\\cdot$ gradiyent.',
        'cnn.upk': 'Yangi qiymat = eski + $(-\\eta)\\cdot$ gradiyent — yadroning har bir elementi va siljish uchun.',
      },
    },
    NUDGE: {
      ru: {
        cz: 'Проверьте окно: какие пиксели входа лежат под ядром в этой позиции (шаг и отступ), каждое произведение и сдвиг $b$.', ca: 'Примените активацию к $z$ этой клетки.',
        pmax: 'Найдите наибольшее из четырёх чисел окна.', pavg: 'Сложите четыре числа окна и разделите на 4.', flat: 'Выпрямление идёт по строкам: какая клетка карты стоит на месте $k$?',
        fo: 'Каждый вес на своё $h_k$, плюс сдвиг $c$.', fyh: 'Примените активацию выхода к $o$.', err: 'Выход сети минус правильный ответ.', closs: 'Подставьте выход и ответ в формулу потерь условия.',
        dout: 'Ошибка выхода — $\\frac{\\partial L}{\\partial o}$; посмотрите, какая пара «выход + потери» в задаче.', cgw: 'Ошибка выхода, умноженная на $h_k$, который вес умножает.', cgc: 'Градиент сдвига выхода равен ошибке выхода.',
        cgq: 'Соберите вклады всех выходов: $\\sum_i w_{ik}\\delta^{\\circ}_i$.', unmax: 'Градиент получает только клетка максимума своего окна.', unavg: 'Каждая клетка окна получает четверть градиента окна.',
        cphi: 'Производная активации в $z$ этой клетки.', cdz: 'Градиент клетки $A$ на $\\varphi\'(z)$ той же клетки.',
        cgk: 'Сумма по всем окнам: $\\delta$ окна на пиксель под этим элементом ядра.', cgb: 'Сумма всех $\\delta$ карты этого фильтра.', cgx: 'Сумма по всем окнам, куда попал пиксель: $\\delta$ окна на элемент ядра над пикселем.',
        newAll: 'Прибавьте к старому значению $-\\eta\\cdot$ градиент.',
      },
      en: {
        cz: 'Check the window: which input pixels lie under the kernel at this position (stride and padding), every product and the bias $b$.', ca: 'Apply the activation to $z$ of this cell.',
        pmax: 'Find the largest of the four numbers of the window.', pavg: 'Add the four numbers of the window and divide by 4.', flat: 'Flattening goes row by row: which map cell stands at place $k$?',
        fo: 'Each weight times its $h_k$, plus the bias $c$.', fyh: 'Apply the output activation to $o$.', err: 'The network output minus the correct answer.', closs: 'Put the output and the answer into the loss formula of the problem.',
        dout: 'The output error is $\\frac{\\partial L}{\\partial o}$; look at which pair “output + loss” the problem has.', cgw: 'The output error times the $h_k$ the weight multiplies.', cgc: 'The gradient of the output bias equals the output error.',
        cgq: 'Collect the contributions of all outputs: $\\sum_i w_{ik}\\delta^{\\circ}_i$.', unmax: 'Only the cell of the maximum of its window gets the gradient.', unavg: 'Every cell of the window gets a quarter of the window’s gradient.',
        cphi: 'The activation derivative at $z$ of this cell.', cdz: 'The gradient of the cell of $A$ times $\\varphi\'(z)$ of the same cell.',
        cgk: 'A sum over all windows: the window’s $\\delta$ times the pixel under this kernel element.', cgb: 'The sum of all $\\delta$ of this filter’s map.', cgx: 'A sum over all windows the pixel fell into: the window’s $\\delta$ times the kernel element above the pixel.',
        newAll: 'Add $-\\eta\\cdot$ gradient to the old value.',
      },
      uz: {
        cz: 'Oynani tekshiring: shu holatda yadro ostida kirishning qaysi piksellari yotadi (qadam va to‘ldirish), har bir ko‘paytma va $b$ siljish.', ca: 'Aktivatsiyani shu katakning $z$ iga qo‘llang.',
        pmax: 'Oynadagi to‘rtta sonning eng kattasini toping.', pavg: 'Oynadagi to‘rtta sonni qo‘shing va 4 ga bo‘ling.', flat: 'Tekislash satrma-satr: $k$-o‘rinda xaritaning qaysi katagi turadi?',
        fo: 'Har bir vazn o‘z $h_k$ siga, plyus $c$ siljish.', fyh: 'Chiqish aktivatsiyasini $o$ ga qo‘llang.', err: 'Tarmoq chiqishi minus to‘g‘ri javob.', closs: 'Chiqish va javobni shartdagi yo‘qotish formulasiga qo‘ying.',
        dout: 'Chiqish xatosi — $\\frac{\\partial L}{\\partial o}$; masalada qaysi «chiqish + yo‘qotish» jufti ekaniga qarang.', cgw: 'Chiqish xatosi vazn ko‘paytiradigan $h_k$ ga ko‘paytirilgan.', cgc: 'Chiqish siljishi gradiyenti chiqish xatosiga teng.',
        cgq: 'Barcha chiqishlar hissasini yig‘ing: $\\sum_i w_{ik}\\delta^{\\circ}_i$.', unmax: 'Gradiyentni faqat o‘z oynasining maksimum katagi oladi.', unavg: 'Oynaning har bir katagi oyna gradiyentining choragini oladi.',
        cphi: 'Shu katak $z$ idagi aktivatsiya hosilasi.', cdz: '$A$ katagi gradiyenti shu katakning $\\varphi\'(z)$ iga.',
        cgk: 'Barcha oynalar bo‘yicha yig‘indi: oyna $\\delta$ si shu yadro elementi ostidagi pikselga.', cgb: 'Shu filtr xaritasidagi barcha $\\delta$ lar yig‘indisi.', cgx: 'Piksel tushgan barcha oynalar bo‘yicha yig‘indi: oyna $\\delta$ si piksel ustidagi yadro elementiga.',
        newAll: 'Eski qiymatga $-\\eta\\cdot$ gradiyentni qo‘shing.',
      },
    },
    WRONG: {
      ru: {
        cnFlip: 'Ядро перевёрнуто. В свёрточных сетях «свёртка» — это взаимная корреляция: ядро накладывают как есть, $k_{11}$ — на левый верхний пиксель окна.',
        cnOneCh: 'Учтён только первый канал. Ядро фильтра имеет срез для каждого канала, и произведения всех каналов складываются в одно число $z$.',
        cnStride: 'Окно сдвинуто на 1 пиксель, а шаг (stride) $s = 2$: окно выхода $(i, j)$ начинается с пикселя $(2i - 1,\\ 2j - 1)$ (с учётом отступа).',
        cnPoolAvg: 'Это среднее окна, а пулинг здесь — максимум.', cnPoolMin: 'Это минимум окна, а нужен максимум.', cnPoolMax: 'Это максимум окна, а пулинг здесь — среднее.', cnNoDiv: 'Это сумма окна; среднее — сумма, делённая на 4.',
        cnColMajor: 'Выпрямлено по столбцам. Порядок — по строкам: вся первая строка карты слева направо, затем вторая.',
        cnBackOne: 'Учтён только первый выход. Число $h_k$ входит во все выходы, вклады складываются: $\\sum_i w_{ik}\\delta^{\\circ}_i$.',
        cnBackNoW: 'Это ошибка выхода $\\delta^{\\circ}$; до клетки карты она доходит через вес: $w_{k}\\,\\delta^{\\circ}$.',
        cnSpread: 'При max-пулинге градиент не делится поровну: его получает только клетка, где был максимум, остальные клетки окна получают 0.',
        cnAllCells: 'Градиент максимума получает только победившая клетка окна, а не все четыре.',
        cnNoDiv4: 'Среднее делит на 4: каждая клетка окна получает $\\tfrac14$ градиента окна.',
        cnOneTerm: 'Это вклад одного окна. Ядро (и сдвиг) общие для всех позиций карты — градиент складывается по всем окнам.',
        cnFlipG: 'Взяты не те пиксели: для $k_{uv}$ в окне $(i, j)$ нужен пиксель со смещением $(u, v)$ от начала окна, как в прямом проходе.',
        cnMean: 'Это среднее $\\delta$; сдвиг входит в каждую клетку карты с множителем 1, поэтому градиент — сумма.',
        cnNoFlipX: 'Ядро не перевёрнуто. Пиксель $x_{rq}$ в окне $(i, j)$ умножался на $k_{r-i+1,\\,q-j+1}$, поэтому обратно идёт ядро, перевёрнутое на 180°.',
        gwNoX: 'Это только ошибка выхода $\\delta^{\\circ}_i$; градиент веса — $\\delta^{\\circ}_i h_k$, ещё умножьте на $h_k$.',
      },
      en: {
        cnFlip: 'The kernel is flipped. In convolutional networks “convolution” is cross-correlation: the kernel is laid as it is, $k_{11}$ on the top-left pixel of the window.',
        cnOneCh: 'Only the first channel is counted. A filter kernel has a slice for every channel, and the products of all channels add up into one number $z$.',
        cnStride: 'The window moved by 1 pixel, but the stride is $s = 2$: the output window $(i, j)$ starts at pixel $(2i - 1,\\ 2j - 1)$ (taking the padding into account).',
        cnPoolAvg: 'This is the mean of the window, but the pooling here is the maximum.', cnPoolMin: 'This is the minimum of the window; the maximum is needed.', cnPoolMax: 'This is the maximum of the window, but the pooling here is the mean.', cnNoDiv: 'This is the sum of the window; the mean is the sum divided by 4.',
        cnColMajor: 'Flattened by columns. The order is by rows: the whole first row of the map from left to right, then the second.',
        cnBackOne: 'Only the first output is counted. The number $h_k$ enters all outputs, the contributions add up: $\\sum_i w_{ik}\\delta^{\\circ}_i$.',
        cnBackNoW: 'This is the output error $\\delta^{\\circ}$; it reaches the map cell through the weight: $w_{k}\\,\\delta^{\\circ}$.',
        cnSpread: 'With max pooling the gradient is not shared equally: only the cell of the maximum gets it, the other cells of the window get 0.',
        cnAllCells: 'Only the winning cell of the window gets the gradient of the maximum, not all four.',
        cnNoDiv4: 'The mean divides by 4: every cell of the window gets $\\tfrac14$ of the window’s gradient.',
        cnOneTerm: 'This is the contribution of one window. The kernel (and the bias) is shared by all positions of the map — the gradient adds up over all windows.',
        cnFlipG: 'Wrong pixels: for $k_{uv}$ in window $(i, j)$ you need the pixel shifted by $(u, v)$ from the start of the window, as in the forward pass.',
        cnMean: 'This is the mean of the $\\delta$; the bias enters every cell of the map with factor 1, so the gradient is the sum.',
        cnNoFlipX: 'The kernel is not flipped. Pixel $x_{rq}$ in window $(i, j)$ was multiplied by $k_{r-i+1,\\,q-j+1}$, so the kernel goes back rotated by 180°.',
        gwNoX: 'This is only the output error $\\delta^{\\circ}_i$; the weight gradient is $\\delta^{\\circ}_i h_k$, multiply by $h_k$ as well.',
      },
      uz: {
        cnFlip: 'Yadro ag‘darilgan. Svyortkali tarmoqlarda «svyortka» — o‘zaro korrelyatsiya: yadro qanday bo‘lsa, shunday qo‘yiladi, $k_{11}$ — oynaning chap yuqori pikseliga.',
        cnOneCh: 'Faqat birinchi kanal hisobga olingan. Filtr yadrosida har bir kanal uchun qatlam bor, barcha kanallar ko‘paytmalari bitta $z$ soniga qo‘shiladi.',
        cnStride: 'Oyna 1 pikselga siljigan, qadam (stride) esa $s = 2$: chiqishning $(i, j)$ oynasi $(2i - 1,\\ 2j - 1)$ pikseldan boshlanadi (to‘ldirishni hisobga olib).',
        cnPoolAvg: 'Bu oynaning o‘rtachasi, bu yerda puling esa — maksimum.', cnPoolMin: 'Bu oynaning minimumi, maksimum kerak.', cnPoolMax: 'Bu oynaning maksimumi, bu yerda puling esa — o‘rtacha.', cnNoDiv: 'Bu oyna yig‘indisi; o‘rtacha — 4 ga bo‘lingan yig‘indi.',
        cnColMajor: 'Ustunlar bo‘yicha tekislangan. Tartib — satrlar bo‘yicha: xaritaning butun birinchi satri chapdan o‘ngga, keyin ikkinchisi.',
        cnBackOne: 'Faqat birinchi chiqish hisobga olingan. $h_k$ soni barcha chiqishlarga kiradi, hissalar qo‘shiladi: $\\sum_i w_{ik}\\delta^{\\circ}_i$.',
        cnBackNoW: 'Bu chiqish xatosi $\\delta^{\\circ}$; xarita katagiga u vazn orqali yetadi: $w_{k}\\,\\delta^{\\circ}$.',
        cnSpread: 'Max-pulingda gradiyent teng bo‘linmaydi: uni faqat maksimum turgan katak oladi, oynaning qolgan kataklari 0 oladi.',
        cnAllCells: 'Maksimum gradiyentini oynaning to‘rttala katagi emas, faqat g‘olib katak oladi.',
        cnNoDiv4: 'O‘rtacha 4 ga bo‘ladi: oynaning har bir katagi oyna gradiyentining $\\tfrac14$ ini oladi.',
        cnOneTerm: 'Bu bitta oyna hissasi. Yadro (va siljish) xaritaning barcha holatlari uchun umumiy — gradiyent barcha oynalar bo‘yicha qo‘shiladi.',
        cnFlipG: 'Noto‘g‘ri piksellar olingan: $(i, j)$ oynada $k_{uv}$ uchun oyna boshidan $(u, v)$ ga siljigan piksel kerak, to‘g‘ri o‘tishdagidek.',
        cnMean: 'Bu $\\delta$ larning o‘rtachasi; siljish xaritaning har bir katagiga 1 ko‘paytuvchi bilan kiradi, shuning uchun gradiyent — yig‘indi.',
        cnNoFlipX: 'Yadro ag‘darilmagan. $x_{rq}$ piksel $(i, j)$ oynada $k_{r-i+1,\\,q-j+1}$ ga ko‘paytirilgan edi, shuning uchun orqaga 180° ga burilgan yadro ketadi.',
        gwNoX: 'Bu faqat chiqish xatosi $\\delta^{\\circ}_i$; vazn gradiyenti — $\\delta^{\\circ}_i h_k$, yana $h_k$ ga ko‘paytiring.',
      },
    },
    FHELP: {},
    VERR: {
      ru: { cnn: 'свёрточная сеть: x — 1–2 канала по 3–6 строк одинаковой длины 3–6; K — 1–2 фильтра, у каждого по срезу k×k (k = 2 или 3) на канал; b — по числу на фильтр; stride 1 | 2, pad 0 | 1; act relu | sig | tanh; pool none | max | avg (окно 2×2, pstride 1 | 2); карта свёртки — не больше 16 клеток на все фильтры, весов ядер не больше 18, длина h не больше 8; W — 1–3 строки по длине h (весов не больше 24), c — по строке; out id | sig | softmax; loss mse (out id или sig) | bce (out sig, 0 ≤ y ≤ 1) | ce (softmax, ≥ 2 выходов, y — одна единица); η > 0, шагов 0–2; gx — только если у входа не больше 16 клеток' },
      en: { cnn: 'convolutional network: x — 1–2 channels of 3–6 rows of the same length 3–6; K — 1–2 filters, each with one k×k slice (k = 2 or 3) per channel; b — one number per filter; stride 1 | 2, pad 0 | 1; act relu | sig | tanh; pool none | max | avg (2×2 window, pstride 1 | 2); the convolution map has at most 16 cells over all filters, at most 18 kernel weights, h at most 8 long; W — 1–3 rows as long as h (at most 24 weights), c — one per row; out id | sig | softmax; loss mse (out id or sig) | bce (out sig, 0 ≤ y ≤ 1) | ce (softmax, ≥ 2 outputs, y has a single one); η > 0, 0–2 steps; gx only if the input has at most 16 cells' },
      uz: { cnn: 'svyortkali tarmoq: x — uzunligi bir xil 3–6 bo‘lgan 3–6 satrli 1–2 kanal; K — 1–2 filtr, har birida har bir kanalga k×k qatlam (k = 2 yoki 3); b — har bir filtrga bitta son; stride 1 | 2, pad 0 | 1; act relu | sig | tanh; pool none | max | avg (2×2 oyna, pstride 1 | 2); svyortka xaritasi barcha filtrlar bo‘yicha 16 katakdan oshmaydi, yadro vaznlari 18 tadan, h uzunligi 8 dan oshmaydi; W — h uzunligidagi 1–3 satr (vaznlar 24 tadan oshmaydi), c — har satrga bitta; out id | sig | softmax; loss mse (out id yoki sig) | bce (out sig, 0 ≤ y ≤ 1) | ce (softmax, ≥ 2 chiqish, y — bitta bir); η > 0, 0–2 qadam; gx — faqat kirishda 16 tadan ko‘p katak bo‘lmasa' },
    },
    CAT_OF: {
      cnFlip: 'local', cnOneCh: 'local', cnStride: 'local', cnFlipG: 'local', cnNoFlipX: 'local',
      cnPoolAvg: 'matrix', cnPoolMin: 'matrix', cnPoolMax: 'matrix', cnNoDiv: 'matrix', cnColMajor: 'matrix', cnSpread: 'matrix', cnAllCells: 'matrix', cnNoDiv4: 'matrix',
      cnBackOne: 'fork', cnBackNoW: 'fork', cnOneTerm: 'fork', cnMean: 'fork',
    },
    CAT_TEXT: {
      ru: {
        fork: ['общие веса: суммы по окнам', 'Больше задач, где градиент ядра и сдвига — сумма по многим окнам (карта побольше, шаг 1).'],
        local: ['окно свёртки: какие пиксели под ядром', 'Больше задач на окно свёртки: шаг 2, отступ, два канала, ядро 3×3.'],
        matrix: ['пулинг и выпрямление', 'Больше задач с max- и усредняющим пулингом и двумя фильтрами (порядок выпрямления).'],
        weight: ['градиент веса и сдвига', 'Больше задач на градиенты весов выходного слоя и сдвигов.'],
        act: ['активация и её производная', 'Больше задач, где градиент проходит через ReLU, сигмоиду или tanh карты.'],
        softmax: ['softmax и перекрёстная энтропия', 'Больше сетей с softmax на несколько классов: δ = ŷ − y.'],
      },
      en: {
        fork: ['shared weights: sums over windows', 'More problems where the kernel and bias gradients are sums over many windows (a bigger map, stride 1).'],
        local: ['the convolution window: which pixels lie under the kernel', 'More problems on the convolution window: stride 2, padding, two channels, a 3×3 kernel.'],
        matrix: ['pooling and flattening', 'More problems with max and average pooling and two filters (the flattening order).'],
        weight: ['weight and bias gradients', 'More problems on the gradients of the output weights and the biases.'],
        act: ['the activation and its derivative', 'More problems where the gradient passes through ReLU, the sigmoid or tanh of the map.'],
        softmax: ['softmax and cross-entropy', 'More networks with softmax over several classes: δ = ŷ − y.'],
      },
      uz: {
        fork: ['umumiy vaznlar: oynalar bo‘yicha yig‘indilar', 'Yadro va siljish gradiyentlari ko‘p oynalar bo‘yicha yig‘indi bo‘lgan masalalar ko‘proq (kattaroq xarita, qadam 1).'],
        local: ['svyortka oynasi: yadro ostida qaysi piksellar', 'Svyortka oynasiga masalalar ko‘proq: qadam 2, to‘ldirish, ikki kanal, 3×3 yadro.'],
        matrix: ['puling va tekislash', 'Max va o‘rtacha pulingli va ikki filtrli masalalar ko‘proq (tekislash tartibi).'],
        weight: ['vazn va siljish gradiyenti', 'Chiqish qatlami vaznlari va siljishlar gradiyentlariga masalalar ko‘proq.'],
        act: ['aktivatsiya va uning hosilasi', 'Gradiyent xaritaning ReLU, sigmoida yoki tanh i orqali o‘tadigan masalalar ko‘proq.'],
        softmax: ['softmax va kross-entropiya', 'Bir necha sinfga softmax li tarmoqlar ko‘proq: δ = ŷ − y.'],
      },
    },
  };
  // справка поля (значок «?»): что это, формула, как считать, пример, частая ошибка
  const FH = (t, what, rule, how, exIn, ex, err) => ({ t, what, rule, how, exIn, ex, err });
  tables.FHELP.ru = {
    cz: FH('Клетка карты свёртки $z_{ij}$', 'Отклик фильтра в одной позиции окна: насколько участок входа под ядром похож на рисунок ядра.', 'z_{ij} = \\sum_{c}\\sum_{u,v} k_{c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b',
      ['Найдите окно: начало $(s(i-1)+1-p,\\ s(j-1)+1-p)$, размер $k\\times k$; клетки вне входа (отступ) — нули.', 'Умножьте каждый элемент ядра на пиксель под ним.', 'Сложите произведения (по всем каналам) и прибавьте $b$.'],
      '$K = \\begin{bmatrix} 1 & 0 \\\\ 0 & -1 \\end{bmatrix}$, окно $\\begin{bmatrix} 2 & 1 \\\\ 0 & 3 \\end{bmatrix}$, $b = 0{,}5$', ['z = 1\\cdot 2 + 0\\cdot 1 + 0\\cdot 0 + (-1)\\cdot 3 + 0{,}5 = -0{,}5'], 'Ядро не переворачивают: в нейросетях это взаимная корреляция, $k_{11}$ ложится на левый верхний пиксель окна.'),
    ca: FH('Клетка карты активаций $a_{ij}$', 'Функция активации, применённая к клетке карты свёртки.', 'a_{ij} = \\varphi(z_{ij})', ['Возьмите $z$ этой клетки.', 'Примените активацию (в поле можно писать sigma(z_11), tanh(z_11)).'], '$z = -0{,}5$, ReLU', ['a = \\max(0,\\ -0{,}5) = 0'], 'Не путайте $z$ и $a$: дальше (пулинг, выход) идёт $a$.'),
    pmax: FH('Max-пулинг $p_{ij}$', 'Наибольшее из четырёх чисел окна 2×2 карты активаций: «есть ли признак где-то в этом участке».', 'p_{ij} = \\max_{(r,q)\\in\\text{окно}} a_{rq}', ['Найдите окно 2×2 (шаг пулинга $s$: строки $s(i-1)+1$, $s(i-1)+2$).', 'Выберите наибольшее число.'], 'окно $\\begin{bmatrix} 0 & 1{,}5 \\\\ 0{,}2 & 0 \\end{bmatrix}$', ['p = 1{,}5'], 'Запомните, какая клетка победила: на обратном пути градиент получит только она.'),
    pavg: FH('Усредняющий пулинг $p_{ij}$', 'Среднее четырёх чисел окна 2×2.', 'p_{ij} = \\tfrac14\\sum_{(r,q)\\in\\text{окно}} a_{rq}', ['Сложите четыре числа окна.', 'Разделите на 4.'], 'окно $\\begin{bmatrix} 0 & 1{,}5 \\\\ 0{,}2 & 0 \\end{bmatrix}$', ['p = \\tfrac14(0 + 1{,}5 + 0{,}2 + 0) = 0{,}425'], 'Не забудьте разделить: сумма — не среднее.'),
    flat: FH('Элемент выпрямленного вектора $h_k$', 'Карты превращаются в один столбец, чтобы на них работал обычный полносвязный слой. Число не меняется — меняется только адрес.', 'h = (p_{11}, p_{12}, \\dots, p_{21}, \\dots)^{\\mathsf T}', ['Идите по карте строка за строкой, слева направо.', 'После последней клетки первой карты — карта второго фильтра.'], 'карта $\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$', ['h = (1,\\ 2,\\ 3,\\ 4)'], 'Не по столбцам: $(1, 3, 2, 4)$ — другой порядок, и веса $w_{ik}$ встанут не к тем клеткам.'),
    fo: FH('Выход сети до активации $o_i$', 'Обычный полносвязный слой поверх признаков свёртки.', 'o_i = \\sum_k w_{ik}\\,h_k + c_i', ['Умножьте каждый вес строки $i$ на свой $h_k$.', 'Сложите и прибавьте $c_i$.'], '$w = (1, -1)$, $h = (2, 0{,}5)$, $c = 0{,}1$', ['o = 1\\cdot 2 + (-1)\\cdot 0{,}5 + 0{,}1 = 1{,}6'], 'Если выход линейный, $o$ и есть ответ сети $\\hat y$.'),
    fyh: FH('Ответ сети $\\hat y_i$', 'Активация выхода: сигмоида — вероятность класса «да», softmax — вероятности классов.', '\\hat y = \\sigma(o) = \\frac{1}{1 + e^{-o}},\\qquad \\hat y_i = \\frac{e^{o_i}}{\\sum_k e^{o_k}}', ['Возьмите $o$.', 'Примените активацию выхода (в поле: sigma(o), exp(o1)/(exp(o1) + exp(o2))).'], '$o = 0$', ['\\sigma(0) = 0{,}5'], 'Вероятности softmax в сумме дают 1 — удобная проверка.'),
    err: FH('Ошибка на выходе $\\hat y - y$', 'Насколько ответ сети отличается от правильного; знак — завышен или занижен.', 'e_i = \\hat y_i - y_i', ['Из выхода вычтите правильный ответ.'], '$\\hat y = 0{,}8$, $y = 1$', ['\\hat y - y = -0{,}2'], 'Порядок важен: $\\hat y - y$, а не $y - \\hat y$.'),
    closs: FH('Потери $L$', 'Одно число: насколько сеть ошиблась на этом примере. Обучение его уменьшает.', 'L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2,\\quad L = -\\bigl(y\\ln\\hat y + (1-y)\\ln(1-\\hat y)\\bigr),\\quad L = -\\sum_i y_i\\ln\\hat y_i', ['Возьмите выход и ответ.', 'Подставьте в формулу потерь условия.'], '$\\hat y - y = -0{,}2$', ['L = \\tfrac12(-0{,}2)^2 = 0{,}02'], 'У квадратичных потерь не забудьте $\\tfrac12$.'),
    dout: FH('Ошибка выхода $\\delta^{\\circ}_i$', 'Производная потерь по выходу до активации — с неё начинается обратный проход.', '\\delta^{\\circ}_i = \\frac{\\partial L}{\\partial o_i}', ['Линейный выход + квадратичные потери, сигмоида + бинарная, softmax + обычная перекрёстная энтропия: $\\hat y - y$.', 'Сигмоида + квадратичные потери: $(\\hat y - y)\\,\\hat y(1 - \\hat y)$.'], '$\\hat y = 0{,}8$, $y = 1$, сигмоида и BCE', ['\\delta^{\\circ} = 0{,}8 - 1 = -0{,}2'], 'Знак говорит, куда двигать выход: $\\delta^{\\circ} < 0$ — выход надо увеличить.'),
    cgw: FH('Градиент веса выхода $\\frac{\\partial L}{\\partial w_{ik}}$', 'Вес $w_{ik}$ умножает признак $h_k$ и попадает в выход $i$.', '\\frac{\\partial L}{\\partial w_{ik}} = \\delta^{\\circ}_i\\,h_k', ['Возьмите ошибку выхода $\\delta^{\\circ}_i$.', 'Умножьте на $h_k$.'], '$\\delta^{\\circ} = -0{,}2$, $h_3 = 1{,}5$', ['\\frac{\\partial L}{\\partial w_{3}} = -0{,}2\\cdot 1{,}5 = -0{,}3'], 'Если признак $h_k = 0$ (ReLU выключил клетку), вес на этом примере не учится.'),
    cgc: FH('Градиент сдвига выхода $\\frac{\\partial L}{\\partial c_i}$', 'Сдвиг входит в $o_i$ с множителем 1.', '\\frac{\\partial L}{\\partial c_i} = \\delta^{\\circ}_i', ['Перепишите ошибку выхода.'], '$\\delta^{\\circ} = -0{,}2$', ['\\frac{\\partial L}{\\partial c} = -0{,}2'], 'Ничего не умножайте — производная $o$ по $c$ равна 1.'),
    cgq: FH('Градиент по клетке карты (через выход)', 'Клетка карты (после пулинга — клетка $P$, без пулинга — клетка $A$) стала числом $h_k$; оно входит во все выходы с весами $w_{ik}$. Градиент собирает вклады всех выходов и возвращается в ту же клетку карты.', '\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\,\\delta^{\\circ}_i', ['Найдите номер $k$ клетки в векторе $\\mathbf h$.', 'Сложите $w_{ik}\\delta^{\\circ}_i$ по всем выходам.'], '$w_{3} = 2$, $\\delta^{\\circ} = -0{,}2$', ['\\frac{\\partial L}{\\partial h_3} = 2\\cdot(-0{,}2) = -0{,}4'], 'Берётся столбец $k$ матрицы $W$, а не строка.'),
    unmax: FH('Назад через max-пулинг', 'Максимум пропускает изменение только от клетки, которая победила: остальные клетки окна на ответ не влияют.', '\\frac{\\partial L}{\\partial a_{rq}} = \\sum_{\\text{окна, где } a_{rq} \\text{ — максимум}} \\frac{\\partial L}{\\partial p_{ij}}', ['Для каждой клетки карты $A$ найдите окна, в которых она была максимумом.', 'Сложите градиенты этих окон; если таких окон нет — 0.'], 'окно с максимумом в правом верхнем углу, $\\frac{\\partial L}{\\partial p} = -0{,}4$', ['\\frac{\\partial L}{\\partial A} = \\begin{bmatrix} 0 & -0{,}4 \\\\ 0 & 0 \\end{bmatrix}'], 'Не делите градиент на 4 — это правило усредняющего пулинга.'),
    unavg: FH('Назад через усредняющий пулинг', 'Каждая клетка окна входит в среднее с весом $\\tfrac14$.', '\\frac{\\partial L}{\\partial a_{rq}} = \\sum_{\\text{окна с } a_{rq}} \\tfrac14\\,\\frac{\\partial L}{\\partial p_{ij}}', ['Для каждой клетки найдите окна, где она есть.', 'Сложите четверти их градиентов.'], '$\\frac{\\partial L}{\\partial p} = -0{,}4$', ['\\frac{\\partial L}{\\partial a} = \\tfrac14\\cdot(-0{,}4) = -0{,}1\\ \\text{у каждой клетки окна}'], 'При шаге пулинга 1 окна перекрываются — клетка получает вклады нескольких окон.'),
    cphi: FH('Производная активации $\\varphi\'(z)$', 'Насколько активация в этой клетке пропускает изменение.', '\\operatorname{ReLU}\'(z) = [z > 0],\\quad \\sigma\'(z) = a(1 - a),\\quad \\tanh\'(z) = 1 - a^2', ['Возьмите $z$ (или $a$) клетки.', 'Подставьте в производную активации.'], '$a = 0{,}8$, сигмоида', ['\\sigma\' = 0{,}8\\cdot 0{,}2 = 0{,}16'], 'Производную берут в $z$ клетки; через $a$ её удобно выразить у сигмоиды и tanh.'),
    cdz: FH('Ошибка клетки свёртки $\\delta_{ij}$', 'Производная потерь по клетке карты $Z$ до активации.', '\\delta_{ij} = \\frac{\\partial L}{\\partial a_{ij}}\\,\\varphi\'(z_{ij})', ['Возьмите градиент по клетке $A$.', 'Умножьте на $\\varphi\'(z)$ этой клетки.'], '$\\frac{\\partial L}{\\partial a} = -0{,}4$, $z = 1{,}2$, ReLU', ['\\delta = -0{,}4\\cdot 1 = -0{,}4'], 'У ReLU при $z \\le 0$ ошибка гаснет: $\\delta = 0$.'),
    cgk: FH('Градиент элемента ядра $\\frac{\\partial L}{\\partial k_{uv}}$', 'Одно ядро работает во всех окнах (общие веса), поэтому его элемент получает вклад от каждого окна: ошибку окна, умноженную на пиксель, который он там умножал.', '\\frac{\\partial L}{\\partial k_{c,uv}} = \\sum_{i,j}\\delta_{ij}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p}', ['Для каждого окна $(i, j)$ найдите пиксель под $k_{uv}$.', 'Умножьте на $\\delta_{ij}$.', 'Сложите по всем окнам.'], 'карта $\\delta = \\begin{bmatrix} 1 & 0 \\\\ -1 & 2 \\end{bmatrix}$, пиксели под $k_{11}$: $2,\\ 1,\\ 0,\\ 3$', ['\\frac{\\partial L}{\\partial k_{11}} = 1\\cdot 2 + 0\\cdot 1 + (-1)\\cdot 0 + 2\\cdot 3 = 8'], 'Это вся карта градиента — свёртка входа $X$ с картой $\\delta$: $\\frac{\\partial L}{\\partial K} = X \\star \\Delta$.'),
    cgb: FH('Градиент сдвига фильтра $\\frac{\\partial L}{\\partial b}$', 'Сдвиг прибавляется в каждой клетке карты, поэтому получает вклад от каждой.', '\\frac{\\partial L}{\\partial b_f} = \\sum_{i,j}\\delta_{f,ij}', ['Сложите все клетки карты $\\delta$ этого фильтра.'], '$\\delta = \\begin{bmatrix} 1 & 0 \\\\ -1 & 2 \\end{bmatrix}$', ['\\frac{\\partial L}{\\partial b} = 1 + 0 - 1 + 2 = 2'], 'Сумма, а не среднее.'),
    cgx: FH('Градиент по пикселю входа $\\frac{\\partial L}{\\partial x_{rq}}$', 'Пиксель попадает в несколько окон и в каждом умножается на свой элемент ядра — вклады складываются. Это то, что слой отдал бы слою ниже.', '\\frac{\\partial L}{\\partial x_{c,rq}} = \\sum_{f}\\sum_{\\text{окна }(i,j)\\ni x_{rq}}\\delta_{f,ij}\\,k_{f,c,\\,r-s(i-1)+p,\\ q-s(j-1)+p}', ['Найдите все окна, где есть пиксель.', 'В каждом — элемент ядра над пикселем.', 'Сложите $\\delta_{ij}\\cdot k_{uv}$.'], 'пиксель $x_{22}$, ядро 2×2, шаг 1', ['\\frac{\\partial L}{\\partial x_{22}} = \\delta_{11}k_{22} + \\delta_{12}k_{21} + \\delta_{21}k_{12} + \\delta_{22}k_{11}'], 'Индексы ядра идут в обратную сторону — это полная свёртка $\\Delta$ с ядром, перевёрнутым на 180°.'),
    newAll: FH('Новое значение параметра', 'Шаг градиентного спуска: параметр сдвигается против своего градиента.', '\\theta_{\\text{нов}} = \\theta + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\Bigr)', ['Умножьте градиент на $-\\eta$.', 'Прибавьте к старому значению.'], '$k = 0{,}5$, $\\frac{\\partial L}{\\partial k} = 8$, $\\eta = 0{,}01$', ['k_{\\text{нов}} = 0{,}5 + (-0{,}01\\cdot 8) = 0{,}42'], 'Все параметры обновляют одновременно, после того как найдены все градиенты.'),
  };
  tables.FHELP.en = {
    cz: FH('A cell of the convolution map $z_{ij}$', 'The filter’s response at one window position: how much the patch of the input under the kernel looks like the kernel’s pattern.', 'z_{ij} = \\sum_{c}\\sum_{u,v} k_{c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b',
      ['Find the window: start $(s(i-1)+1-p,\\ s(j-1)+1-p)$, size $k\\times k$; cells outside the input (padding) are zeros.', 'Multiply every kernel element by the pixel under it.', 'Add the products (over all channels) and add $b$.'],
      '$K = \\begin{bmatrix} 1 & 0 \\\\ 0 & -1 \\end{bmatrix}$, window $\\begin{bmatrix} 2 & 1 \\\\ 0 & 3 \\end{bmatrix}$, $b = 0.5$', ['z = 1\\cdot 2 + 0\\cdot 1 + 0\\cdot 0 + (-1)\\cdot 3 + 0.5 = -0.5'], 'The kernel is not flipped: in neural networks this is cross-correlation, $k_{11}$ lies on the top-left pixel of the window.'),
    ca: FH('A cell of the activation map $a_{ij}$', 'The activation applied to a cell of the convolution map.', 'a_{ij} = \\varphi(z_{ij})', ['Take $z$ of this cell.', 'Apply the activation (in the box you may write sigma(z_11), tanh(z_11)).'], '$z = -0.5$, ReLU', ['a = \\max(0,\\ -0.5) = 0'], 'Do not mix up $z$ and $a$: what goes on (pooling, output) is $a$.'),
    pmax: FH('Max pooling $p_{ij}$', 'The largest of the four numbers of a 2×2 window of the activation map: “is the feature somewhere in this patch”.', 'p_{ij} = \\max_{(r,q)\\in\\text{window}} a_{rq}', ['Find the 2×2 window (pooling stride $s$: rows $s(i-1)+1$, $s(i-1)+2$).', 'Pick the largest number.'], 'window $\\begin{bmatrix} 0 & 1.5 \\\\ 0.2 & 0 \\end{bmatrix}$', ['p = 1.5'], 'Remember which cell won: on the way back only it gets the gradient.'),
    pavg: FH('Average pooling $p_{ij}$', 'The mean of the four numbers of a 2×2 window.', 'p_{ij} = \\tfrac14\\sum_{(r,q)\\in\\text{window}} a_{rq}', ['Add the four numbers of the window.', 'Divide by 4.'], 'window $\\begin{bmatrix} 0 & 1.5 \\\\ 0.2 & 0 \\end{bmatrix}$', ['p = \\tfrac14(0 + 1.5 + 0.2 + 0) = 0.425'], 'Do not forget to divide: the sum is not the mean.'),
    flat: FH('An element of the flattened vector $h_k$', 'The maps become one column so that an ordinary fully connected layer can work on them. The number does not change — only its address does.', 'h = (p_{11}, p_{12}, \\dots, p_{21}, \\dots)^{\\mathsf T}', ['Walk over the map row by row, from left to right.', 'After the last cell of the first map comes the map of the second filter.'], 'map $\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$', ['h = (1,\\ 2,\\ 3,\\ 4)'], 'Not by columns: $(1, 3, 2, 4)$ is another order, and the weights $w_{ik}$ would meet the wrong cells.'),
    fo: FH('The network output before the activation $o_i$', 'An ordinary fully connected layer on top of the convolution features.', 'o_i = \\sum_k w_{ik}\\,h_k + c_i', ['Multiply every weight of row $i$ by its $h_k$.', 'Add up and add $c_i$.'], '$w = (1, -1)$, $h = (2, 0.5)$, $c = 0.1$', ['o = 1\\cdot 2 + (-1)\\cdot 0.5 + 0.1 = 1.6'], 'If the output is linear, $o$ is the network’s answer $\\hat y$ itself.'),
    fyh: FH('The network’s answer $\\hat y_i$', 'The output activation: a sigmoid gives the probability of “yes”, softmax gives the class probabilities.', '\\hat y = \\sigma(o) = \\frac{1}{1 + e^{-o}},\\qquad \\hat y_i = \\frac{e^{o_i}}{\\sum_k e^{o_k}}', ['Take $o$.', 'Apply the output activation (in the box: sigma(o), exp(o1)/(exp(o1) + exp(o2))).'], '$o = 0$', ['\\sigma(0) = 0.5'], 'The softmax probabilities add up to 1 — a handy check.'),
    err: FH('The output error $\\hat y - y$', 'How far the network’s answer is from the correct one; the sign tells too high or too low.', 'e_i = \\hat y_i - y_i', ['Subtract the correct answer from the output.'], '$\\hat y = 0.8$, $y = 1$', ['\\hat y - y = -0.2'], 'The order matters: $\\hat y - y$, not $y - \\hat y$.'),
    closs: FH('The loss $L$', 'One number: how wrong the network is on this example. Training makes it smaller.', 'L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2,\\quad L = -\\bigl(y\\ln\\hat y + (1-y)\\ln(1-\\hat y)\\bigr),\\quad L = -\\sum_i y_i\\ln\\hat y_i', ['Take the output and the answer.', 'Put them into the loss formula of the problem.'], '$\\hat y - y = -0.2$', ['L = \\tfrac12(-0.2)^2 = 0.02'], 'For the squared loss do not forget the $\\tfrac12$.'),
    dout: FH('The output error $\\delta^{\\circ}_i$', 'The derivative of the loss with respect to the output before the activation — the backward pass starts with it.', '\\delta^{\\circ}_i = \\frac{\\partial L}{\\partial o_i}', ['Linear output + squared loss, sigmoid + binary, softmax + ordinary cross-entropy: $\\hat y - y$.', 'Sigmoid + squared loss: $(\\hat y - y)\\,\\hat y(1 - \\hat y)$.'], '$\\hat y = 0.8$, $y = 1$, sigmoid and BCE', ['\\delta^{\\circ} = 0.8 - 1 = -0.2'], 'The sign tells where to move the output: $\\delta^{\\circ} < 0$ — the output should grow.'),
    cgw: FH('The gradient of an output weight $\\frac{\\partial L}{\\partial w_{ik}}$', 'The weight $w_{ik}$ multiplies the feature $h_k$ and goes into output $i$.', '\\frac{\\partial L}{\\partial w_{ik}} = \\delta^{\\circ}_i\\,h_k', ['Take the output error $\\delta^{\\circ}_i$.', 'Multiply by $h_k$.'], '$\\delta^{\\circ} = -0.2$, $h_3 = 1.5$', ['\\frac{\\partial L}{\\partial w_{3}} = -0.2\\cdot 1.5 = -0.3'], 'If the feature is $h_k = 0$ (ReLU switched the cell off), the weight does not learn on this example.'),
    cgc: FH('The gradient of the output bias $\\frac{\\partial L}{\\partial c_i}$', 'The bias enters $o_i$ with factor 1.', '\\frac{\\partial L}{\\partial c_i} = \\delta^{\\circ}_i', ['Copy the output error.'], '$\\delta^{\\circ} = -0.2$', ['\\frac{\\partial L}{\\partial c} = -0.2'], 'Do not multiply by anything — the derivative of $o$ with respect to $c$ is 1.'),
    cgq: FH('The gradient of a map cell (through the output)', 'The map cell (a cell of $P$ after pooling, of $A$ without pooling) became the number $h_k$; it enters all outputs with the weights $w_{ik}$. The gradient collects the contributions of all outputs and returns into the same map cell.', '\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\,\\delta^{\\circ}_i', ['Find the number $k$ of the cell in the vector $\\mathbf h$.', 'Add $w_{ik}\\delta^{\\circ}_i$ over all outputs.'], '$w_{3} = 2$, $\\delta^{\\circ} = -0.2$', ['\\frac{\\partial L}{\\partial h_3} = 2\\cdot(-0.2) = -0.4'], 'You take column $k$ of the matrix $W$, not a row.'),
    unmax: FH('Back through max pooling', 'The maximum passes on changes only from the cell that won: the other cells of the window do not affect the answer.', '\\frac{\\partial L}{\\partial a_{rq}} = \\sum_{\\text{windows where } a_{rq} \\text{ is the max}} \\frac{\\partial L}{\\partial p_{ij}}', ['For every cell of the map $A$ find the windows where it was the maximum.', 'Add the gradients of those windows; if there are none — 0.'], 'a window with the maximum in the top-right corner, $\\frac{\\partial L}{\\partial p} = -0.4$', ['\\frac{\\partial L}{\\partial A} = \\begin{bmatrix} 0 & -0.4 \\\\ 0 & 0 \\end{bmatrix}'], 'Do not divide the gradient by 4 — that is the rule of average pooling.'),
    unavg: FH('Back through average pooling', 'Every cell of the window enters the mean with weight $\\tfrac14$.', '\\frac{\\partial L}{\\partial a_{rq}} = \\sum_{\\text{windows with } a_{rq}} \\tfrac14\\,\\frac{\\partial L}{\\partial p_{ij}}', ['For every cell find the windows it is in.', 'Add the quarters of their gradients.'], '$\\frac{\\partial L}{\\partial p} = -0.4$', ['\\frac{\\partial L}{\\partial a} = \\tfrac14\\cdot(-0.4) = -0.1\\ \\text{for every cell of the window}'], 'With pooling stride 1 the windows overlap — a cell gets contributions from several windows.'),
    cphi: FH('The activation derivative $\\varphi\'(z)$', 'How much the activation in this cell lets a change through.', '\\operatorname{ReLU}\'(z) = [z > 0],\\quad \\sigma\'(z) = a(1 - a),\\quad \\tanh\'(z) = 1 - a^2', ['Take $z$ (or $a$) of the cell.', 'Put it into the derivative of the activation.'], '$a = 0.8$, sigmoid', ['\\sigma\' = 0.8\\cdot 0.2 = 0.16'], 'The derivative is taken at $z$ of the cell; for the sigmoid and tanh it is handy to write it through $a$.'),
    cdz: FH('The error of a convolution cell $\\delta_{ij}$', 'The derivative of the loss with respect to a cell of the map $Z$ before the activation.', '\\delta_{ij} = \\frac{\\partial L}{\\partial a_{ij}}\\,\\varphi\'(z_{ij})', ['Take the gradient of the cell of $A$.', 'Multiply by $\\varphi\'(z)$ of this cell.'], '$\\frac{\\partial L}{\\partial a} = -0.4$, $z = 1.2$, ReLU', ['\\delta = -0.4\\cdot 1 = -0.4'], 'With ReLU at $z \\le 0$ the error dies: $\\delta = 0$.'),
    cgk: FH('The gradient of a kernel element $\\frac{\\partial L}{\\partial k_{uv}}$', 'One kernel works in all windows (shared weights), so its element gets a contribution from every window: the window’s error times the pixel it multiplied there.', '\\frac{\\partial L}{\\partial k_{c,uv}} = \\sum_{i,j}\\delta_{ij}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p}', ['For every window $(i, j)$ find the pixel under $k_{uv}$.', 'Multiply by $\\delta_{ij}$.', 'Add over all windows.'], 'the map $\\delta = \\begin{bmatrix} 1 & 0 \\\\ -1 & 2 \\end{bmatrix}$, the pixels under $k_{11}$: $2,\\ 1,\\ 0,\\ 3$', ['\\frac{\\partial L}{\\partial k_{11}} = 1\\cdot 2 + 0\\cdot 1 + (-1)\\cdot 0 + 2\\cdot 3 = 8'], 'The whole gradient map is a convolution of the input $X$ with the map $\\delta$: $\\frac{\\partial L}{\\partial K} = X \\star \\Delta$.'),
    cgb: FH('The gradient of a filter bias $\\frac{\\partial L}{\\partial b}$', 'The bias is added in every cell of the map, so it gets a contribution from each.', '\\frac{\\partial L}{\\partial b_f} = \\sum_{i,j}\\delta_{f,ij}', ['Add all cells of this filter’s $\\delta$ map.'], '$\\delta = \\begin{bmatrix} 1 & 0 \\\\ -1 & 2 \\end{bmatrix}$', ['\\frac{\\partial L}{\\partial b} = 1 + 0 - 1 + 2 = 2'], 'The sum, not the mean.'),
    cgx: FH('The gradient of an input pixel $\\frac{\\partial L}{\\partial x_{rq}}$', 'The pixel falls into several windows and is multiplied by its own kernel element in each — the contributions add up. This is what the layer would pass to the layer below.', '\\frac{\\partial L}{\\partial x_{c,rq}} = \\sum_{f}\\sum_{\\text{windows }(i,j)\\ni x_{rq}}\\delta_{f,ij}\\,k_{f,c,\\,r-s(i-1)+p,\\ q-s(j-1)+p}', ['Find all windows containing the pixel.', 'In each — the kernel element above the pixel.', 'Add the $\\delta_{ij}\\cdot k_{uv}$.'], 'pixel $x_{22}$, a 2×2 kernel, stride 1', ['\\frac{\\partial L}{\\partial x_{22}} = \\delta_{11}k_{22} + \\delta_{12}k_{21} + \\delta_{21}k_{12} + \\delta_{22}k_{11}'], 'The kernel indices run backwards — this is a full convolution of $\\Delta$ with the kernel rotated by 180°.'),
    newAll: FH('The new value of a parameter', 'A gradient descent step: the parameter moves against its gradient.', '\\theta_{\\text{new}} = \\theta + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\Bigr)', ['Multiply the gradient by $-\\eta$.', 'Add to the old value.'], '$k = 0.5$, $\\frac{\\partial L}{\\partial k} = 8$, $\\eta = 0.01$', ['k_{\\text{new}} = 0.5 + (-0.01\\cdot 8) = 0.42'], 'All parameters are updated at once, after all gradients are found.'),
  };
  tables.FHELP.uz = {
    cz: FH('Svyortka xaritasi katagi $z_{ij}$', 'Filtrning oynaning bitta holatidagi javobi: yadro ostidagi kirish bo‘lagi yadro rasmiga qanchalik o‘xshaydi.', 'z_{ij} = \\sum_{c}\\sum_{u,v} k_{c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b',
      ['Oynani toping: boshi $(s(i-1)+1-p,\\ s(j-1)+1-p)$, o‘lchami $k\\times k$; kirishdan tashqaridagi kataklar (to‘ldirish) — nollar.', 'Yadroning har bir elementini ostidagi pikselga ko‘paytiring.', 'Ko‘paytmalarni (barcha kanallar bo‘yicha) qo‘shing va $b$ ni qo‘shing.'],
      '$K = \\begin{bmatrix} 1 & 0 \\\\ 0 & -1 \\end{bmatrix}$, oyna $\\begin{bmatrix} 2 & 1 \\\\ 0 & 3 \\end{bmatrix}$, $b = 0{,}5$', ['z = 1\\cdot 2 + 0\\cdot 1 + 0\\cdot 0 + (-1)\\cdot 3 + 0{,}5 = -0{,}5'], 'Yadro ag‘darilmaydi: neyron tarmoqlarda bu o‘zaro korrelyatsiya, $k_{11}$ oynaning chap yuqori pikseliga tushadi.'),
    ca: FH('Aktivatsiyalar xaritasi katagi $a_{ij}$', 'Svyortka xaritasi katagiga qo‘llangan aktivatsiya.', 'a_{ij} = \\varphi(z_{ij})', ['Shu katakning $z$ ini oling.', 'Aktivatsiyani qo‘llang (maydonga sigma(z_11), tanh(z_11) yozish mumkin).'], '$z = -0{,}5$, ReLU', ['a = \\max(0,\\ -0{,}5) = 0'], '$z$ va $a$ ni adashtirmang: keyin (puling, chiqish) $a$ ketadi.'),
    pmax: FH('Max-puling $p_{ij}$', 'Aktivatsiyalar xaritasining 2×2 oynasidagi to‘rtta sonning eng kattasi: «belgi shu bo‘lakning biror joyida bormi».', 'p_{ij} = \\max_{(r,q)\\in\\text{oyna}} a_{rq}', ['2×2 oynani toping (puling qadami $s$: $s(i-1)+1$, $s(i-1)+2$ satrlar).', 'Eng katta sonni tanlang.'], 'oyna $\\begin{bmatrix} 0 & 1{,}5 \\\\ 0{,}2 & 0 \\end{bmatrix}$', ['p = 1{,}5'], 'Qaysi katak g‘olib bo‘lganini eslab qoling: orqaga yo‘lda gradiyentni faqat u oladi.'),
    pavg: FH('O‘rtacha puling $p_{ij}$', '2×2 oynadagi to‘rtta sonning o‘rtachasi.', 'p_{ij} = \\tfrac14\\sum_{(r,q)\\in\\text{oyna}} a_{rq}', ['Oynadagi to‘rtta sonni qo‘shing.', '4 ga bo‘ling.'], 'oyna $\\begin{bmatrix} 0 & 1{,}5 \\\\ 0{,}2 & 0 \\end{bmatrix}$', ['p = \\tfrac14(0 + 1{,}5 + 0{,}2 + 0) = 0{,}425'], 'Bo‘lishni unutmang: yig‘indi — o‘rtacha emas.'),
    flat: FH('Tekislangan vektor elementi $h_k$', 'Ustiga oddiy to‘liq bog‘langan qatlam ishlashi uchun xaritalar bitta ustunga aylanadi. Son o‘zgarmaydi — faqat uning manzili o‘zgaradi.', 'h = (p_{11}, p_{12}, \\dots, p_{21}, \\dots)^{\\mathsf T}', ['Xarita bo‘ylab satrma-satr, chapdan o‘ngga yuring.', 'Birinchi xaritaning oxirgi katagidan keyin ikkinchi filtr xaritasi keladi.'], 'xarita $\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$', ['h = (1,\\ 2,\\ 3,\\ 4)'], 'Ustunlar bo‘yicha emas: $(1, 3, 2, 4)$ — boshqa tartib, $w_{ik}$ vaznlar noto‘g‘ri kataklarga tushadi.'),
    fo: FH('Aktivatsiyadan oldingi tarmoq chiqishi $o_i$', 'Svyortka belgilari ustidagi oddiy to‘liq bog‘langan qatlam.', 'o_i = \\sum_k w_{ik}\\,h_k + c_i', ['$i$-satrning har bir vaznini o‘z $h_k$ siga ko‘paytiring.', 'Qo‘shing va $c_i$ ni qo‘shing.'], '$w = (1, -1)$, $h = (2, 0{,}5)$, $c = 0{,}1$', ['o = 1\\cdot 2 + (-1)\\cdot 0{,}5 + 0{,}1 = 1{,}6'], 'Chiqish chiziqli bo‘lsa, $o$ ning o‘zi tarmoq javobi $\\hat y$.'),
    fyh: FH('Tarmoq javobi $\\hat y_i$', 'Chiqish aktivatsiyasi: sigmoida «ha» ehtimolini, softmax sinflar ehtimollarini beradi.', '\\hat y = \\sigma(o) = \\frac{1}{1 + e^{-o}},\\qquad \\hat y_i = \\frac{e^{o_i}}{\\sum_k e^{o_k}}', ['$o$ ni oling.', 'Chiqish aktivatsiyasini qo‘llang (maydonda: sigma(o), exp(o1)/(exp(o1) + exp(o2))).'], '$o = 0$', ['\\sigma(0) = 0{,}5'], 'Softmax ehtimollari yig‘indisi 1 ga teng — qulay tekshiruv.'),
    err: FH('Chiqishdagi xatolik $\\hat y - y$', 'Tarmoq javobi to‘g‘risidan qanchalik farq qiladi; ishora — oshib yoki kamayib ketgan.', 'e_i = \\hat y_i - y_i', ['Chiqishdan to‘g‘ri javobni ayiring.'], '$\\hat y = 0{,}8$, $y = 1$', ['\\hat y - y = -0{,}2'], 'Tartib muhim: $y - \\hat y$ emas, $\\hat y - y$.'),
    closs: FH('$L$ yo‘qotish', 'Bitta son: tarmoq shu misolda qanchalik adashdi. O‘qitish uni kamaytiradi.', 'L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2,\\quad L = -\\bigl(y\\ln\\hat y + (1-y)\\ln(1-\\hat y)\\bigr),\\quad L = -\\sum_i y_i\\ln\\hat y_i', ['Chiqish va javobni oling.', 'Shartdagi yo‘qotish formulasiga qo‘ying.'], '$\\hat y - y = -0{,}2$', ['L = \\tfrac12(-0{,}2)^2 = 0{,}02'], 'Kvadratik yo‘qotishda $\\tfrac12$ ni unutmang.'),
    dout: FH('Chiqish xatosi $\\delta^{\\circ}_i$', 'Yo‘qotishning aktivatsiyadan oldingi chiqish bo‘yicha hosilasi — teskari o‘tish shundan boshlanadi.', '\\delta^{\\circ}_i = \\frac{\\partial L}{\\partial o_i}', ['Chiziqli chiqish + kvadratik yo‘qotish, sigmoida + binar, softmax + oddiy kross-entropiya: $\\hat y - y$.', 'Sigmoida + kvadratik yo‘qotish: $(\\hat y - y)\\,\\hat y(1 - \\hat y)$.'], '$\\hat y = 0{,}8$, $y = 1$, sigmoida va BCE', ['\\delta^{\\circ} = 0{,}8 - 1 = -0{,}2'], 'Ishora chiqishni qayerga siljitishni aytadi: $\\delta^{\\circ} < 0$ — chiqishni oshirish kerak.'),
    cgw: FH('Chiqish vazni gradiyenti $\\frac{\\partial L}{\\partial w_{ik}}$', '$w_{ik}$ vazn $h_k$ belgini ko‘paytiradi va $i$-chiqishga tushadi.', '\\frac{\\partial L}{\\partial w_{ik}} = \\delta^{\\circ}_i\\,h_k', ['Chiqish xatosi $\\delta^{\\circ}_i$ ni oling.', '$h_k$ ga ko‘paytiring.'], '$\\delta^{\\circ} = -0{,}2$, $h_3 = 1{,}5$', ['\\frac{\\partial L}{\\partial w_{3}} = -0{,}2\\cdot 1{,}5 = -0{,}3'], 'Belgi $h_k = 0$ bo‘lsa (ReLU katakni o‘chirgan), vazn bu misolda o‘rganmaydi.'),
    cgc: FH('Chiqish siljishi gradiyenti $\\frac{\\partial L}{\\partial c_i}$', 'Siljish $o_i$ ga 1 ko‘paytuvchi bilan kiradi.', '\\frac{\\partial L}{\\partial c_i} = \\delta^{\\circ}_i', ['Chiqish xatosini ko‘chiring.'], '$\\delta^{\\circ} = -0{,}2$', ['\\frac{\\partial L}{\\partial c} = -0{,}2'], 'Hech narsaga ko‘paytirmang — $o$ ning $c$ bo‘yicha hosilasi 1.'),
    cgq: FH('Xarita katagi bo‘yicha gradiyent (chiqish orqali)', 'Xarita katagi (pulingdan keyin — $P$ katagi, pulingsiz — $A$ katagi) $h_k$ soniga aylandi; u barcha chiqishlarga $w_{ik}$ vaznlar bilan kiradi. Gradiyent barcha chiqishlar hissasini yig‘adi va xaritaning xuddi shu katagiga qaytadi.', '\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\,\\delta^{\\circ}_i', ['Katakning $\\mathbf h$ vektordagi $k$ raqamini toping.', 'Barcha chiqishlar bo‘yicha $w_{ik}\\delta^{\\circ}_i$ ni qo‘shing.'], '$w_{3} = 2$, $\\delta^{\\circ} = -0{,}2$', ['\\frac{\\partial L}{\\partial h_3} = 2\\cdot(-0{,}2) = -0{,}4'], '$W$ matritsaning satri emas, $k$-ustuni olinadi.'),
    unmax: FH('Max-puling orqali orqaga', 'Maksimum o‘zgarishni faqat g‘olib katakdan o‘tkazadi: oynaning qolgan kataklari javobga ta’sir qilmaydi.', '\\frac{\\partial L}{\\partial a_{rq}} = \\sum_{a_{rq} \\text{ maksimum bo‘lgan oynalar}} \\frac{\\partial L}{\\partial p_{ij}}', ['$A$ xaritaning har bir katagi uchun u maksimum bo‘lgan oynalarni toping.', 'Shu oynalar gradiyentlarini qo‘shing; bunday oyna bo‘lmasa — 0.'], 'maksimumi o‘ng yuqori burchakdagi oyna, $\\frac{\\partial L}{\\partial p} = -0{,}4$', ['\\frac{\\partial L}{\\partial A} = \\begin{bmatrix} 0 & -0{,}4 \\\\ 0 & 0 \\end{bmatrix}'], 'Gradiyentni 4 ga bo‘lmang — bu o‘rtacha puling qoidasi.'),
    unavg: FH('O‘rtacha puling orqali orqaga', 'Oynaning har bir katagi o‘rtachaga $\\tfrac14$ vazn bilan kiradi.', '\\frac{\\partial L}{\\partial a_{rq}} = \\sum_{a_{rq} \\text{ bor oynalar}} \\tfrac14\\,\\frac{\\partial L}{\\partial p_{ij}}', ['Har bir katak uchun u bor oynalarni toping.', 'Ular gradiyentlarining choraklarini qo‘shing.'], '$\\frac{\\partial L}{\\partial p} = -0{,}4$', ['\\frac{\\partial L}{\\partial a} = \\tfrac14\\cdot(-0{,}4) = -0{,}1\\ \\text{oynaning har bir katagida}'], 'Puling qadami 1 bo‘lsa, oynalar ustma-ust tushadi — katak bir nechta oynadan hissa oladi.'),
    cphi: FH('Aktivatsiya hosilasi $\\varphi\'(z)$', 'Shu katakdagi aktivatsiya o‘zgarishni qanchalik o‘tkazadi.', '\\operatorname{ReLU}\'(z) = [z > 0],\\quad \\sigma\'(z) = a(1 - a),\\quad \\tanh\'(z) = 1 - a^2', ['Katakning $z$ (yoki $a$) ini oling.', 'Aktivatsiya hosilasiga qo‘ying.'], '$a = 0{,}8$, sigmoida', ['\\sigma\' = 0{,}8\\cdot 0{,}2 = 0{,}16'], 'Hosila katakning $z$ ida olinadi; sigmoida va tanh da uni $a$ orqali yozish qulay.'),
    cdz: FH('Svyortka katagi xatosi $\\delta_{ij}$', 'Yo‘qotishning aktivatsiyadan oldingi $Z$ xarita katagi bo‘yicha hosilasi.', '\\delta_{ij} = \\frac{\\partial L}{\\partial a_{ij}}\\,\\varphi\'(z_{ij})', ['$A$ katagi bo‘yicha gradiyentni oling.', 'Shu katakning $\\varphi\'(z)$ iga ko‘paytiring.'], '$\\frac{\\partial L}{\\partial a} = -0{,}4$, $z = 1{,}2$, ReLU', ['\\delta = -0{,}4\\cdot 1 = -0{,}4'], 'ReLU da $z \\le 0$ bo‘lsa xato so‘nadi: $\\delta = 0$.'),
    cgk: FH('Yadro elementi gradiyenti $\\frac{\\partial L}{\\partial k_{uv}}$', 'Bitta yadro barcha oynalarda ishlaydi (umumiy vaznlar), shuning uchun uning elementi har bir oynadan hissa oladi: oyna xatosining u yerda ko‘paytirgan pikselga ko‘paytmasi.', '\\frac{\\partial L}{\\partial k_{c,uv}} = \\sum_{i,j}\\delta_{ij}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p}', ['Har bir $(i, j)$ oyna uchun $k_{uv}$ ostidagi pikselni toping.', '$\\delta_{ij}$ ga ko‘paytiring.', 'Barcha oynalar bo‘yicha qo‘shing.'], '$\\delta = \\begin{bmatrix} 1 & 0 \\\\ -1 & 2 \\end{bmatrix}$ xarita, $k_{11}$ ostidagi piksellar: $2,\\ 1,\\ 0,\\ 3$', ['\\frac{\\partial L}{\\partial k_{11}} = 1\\cdot 2 + 0\\cdot 1 + (-1)\\cdot 0 + 2\\cdot 3 = 8'], 'Butun gradiyent xaritasi — $X$ kirishning $\\delta$ xarita bilan svyortkasi: $\\frac{\\partial L}{\\partial K} = X \\star \\Delta$.'),
    cgb: FH('Filtr siljishi gradiyenti $\\frac{\\partial L}{\\partial b}$', 'Siljish xaritaning har bir katagida qo‘shiladi, shuning uchun har biridan hissa oladi.', '\\frac{\\partial L}{\\partial b_f} = \\sum_{i,j}\\delta_{f,ij}', ['Shu filtr $\\delta$ xaritasining barcha kataklarini qo‘shing.'], '$\\delta = \\begin{bmatrix} 1 & 0 \\\\ -1 & 2 \\end{bmatrix}$', ['\\frac{\\partial L}{\\partial b} = 1 + 0 - 1 + 2 = 2'], 'O‘rtacha emas, yig‘indi.'),
    cgx: FH('Kirish pikseli bo‘yicha gradiyent $\\frac{\\partial L}{\\partial x_{rq}}$', 'Piksel bir nechta oynaga tushadi va har birida yadroning o‘z elementiga ko‘paytiriladi — hissalar qo‘shiladi. Qatlam pastki qatlamga aynan shuni beradi.', '\\frac{\\partial L}{\\partial x_{c,rq}} = \\sum_{f}\\sum_{x_{rq} \\text{ bor }(i,j)\\text{ oynalar}}\\delta_{f,ij}\\,k_{f,c,\\,r-s(i-1)+p,\\ q-s(j-1)+p}', ['Piksel bor barcha oynalarni toping.', 'Har birida — piksel ustidagi yadro elementi.', '$\\delta_{ij}\\cdot k_{uv}$ larni qo‘shing.'], '$x_{22}$ piksel, 2×2 yadro, qadam 1', ['\\frac{\\partial L}{\\partial x_{22}} = \\delta_{11}k_{22} + \\delta_{12}k_{21} + \\delta_{21}k_{12} + \\delta_{22}k_{11}'], 'Yadro indekslari teskari yo‘nalishda — bu $\\Delta$ ning 180° ga burilgan yadro bilan to‘liq svyortkasi.'),
    newAll: FH('Parametrning yangi qiymati', 'Gradiyent tushish qadami: parametr o‘z gradiyentiga qarshi siljiydi.', '\\theta_{\\text{yangi}} = \\theta + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\Bigr)', ['Gradiyentni $-\\eta$ ga ko‘paytiring.', 'Eski qiymatga qo‘shing.'], '$k = 0{,}5$, $\\frac{\\partial L}{\\partial k} = 8$, $\\eta = 0{,}01$', ['k_{\\text{yangi}} = 0{,}5 + (-0{,}01\\cdot 8) = 0{,}42'], 'Barcha parametrlar barcha gradiyentlar topilgandan keyin bir vaqtda yangilanadi.'),
  };

  /* =================================================================================
   * Условие, разбор шага, памятка, итог
   * ================================================================================= */
  const mtex = (M, nt, lang, d = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((a) => nt(a, lang, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
  const vtexRow = (v, nt, lang, d = 4) => '\\begin{bmatrix}' + v.map((a) => nt(a, lang, d)).join(' & ') + '\\end{bmatrix}';
  function statement(p, lang, K) {
    const s = p.cnn;
    const X = TL(lang);
    const N = names(s);
    const d = N.dm;
    const nt = K.ntex;
    const L3 = lang === 'en' || lang === 'uz' ? lang : 'ru';
    const f = 'z_{f,ij} = \\sum_{c}\\sum_{u,v} k_{f,c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b_f,\\quad a = \\varphi(z),\\quad ' + (d.pool ? 'p = \\operatorname{pool}(a),\\quad ' : '') + 'o = W\\mathbf h + c';
    const extra = [];
    const parts = [
      X.input + ' ' + (d.C > 1 ? d.C + '×' : '') + d.H + '×' + d.Wd,
      X.filters(d.F, d.k + '×' + d.k) + ', $s = ' + d.st + '$, $p = ' + d.pad + '$ → ' + d.F + '×' + d.Ho + '×' + d.Wo,
      ACT_NAME[L3][s.act],
    ];
    if (d.pool) parts.push(POOL_NAME[L3][s.pool] + (d.pst !== 2 ? ' ($s = ' + d.pst + '$)' : '') + ' → ' + d.F + '×' + d.Hp + '×' + d.Wp);
    parts.push('$\\mathbf h \\in \\mathbb R^{' + d.flat + '}$ (' + X.flatOrder + ')', X.head + ' ' + d.flat + ' → ' + d.nO + (s.out !== 'id' ? ' (' + ACT_NAME[L3][s.out] + ')' : ''));
    extra.push(X.arch + ': ' + parts.join(' → ') + '. ' + X.lossL + ': ' + LOSS_NAME[L3][s.loss] + '.');
    const xs = s.x.map((ch, c) => N.XV(c + 1) + ' = ' + mtex(ch, nt, lang, 4)).join(',\\quad ');
    const lab = (i) => (s.labels && s.labels.y && s.labels.y[i] ? ' (' + s.labels.y[i] + ')' : '');
    const ys = s.y.map((v, i) => '$' + N.yT(i + 1) + ' = ' + nt(v, lang) + '$' + lab(i)).join(', ');
    extra.push(X.data + ': $' + xs + '$; ' + ys + '; ' + X.step + ' $\\eta = ' + nt(s.eta, lang) + '$.');
    const ks = [];
    for (let fi = 0; fi < d.F; fi++) {
      for (let c = 0; c < d.C; c++) ks.push(N.KV(fi + 1, c + 1, 0) + ' = ' + mtex(s.K[fi][c], nt, lang, 4));
      ks.push(N.bT(fi + 1, 0) + ' = ' + nt(s.b[fi], lang));
    }
    const ws = 'W = ' + mtex(s.W, nt, lang, 4) + ',\\ c = ' + (d.nO > 1 ? vtexRow(s.c, nt, lang) + '^{\\mathsf T}' : nt(s.c[0], lang));
    extra.push(X.start + ': $' + ks.join(',\\ ') + ',\\quad ' + ws + '$');
    return { formula: f, short: 'CNN ' + archShort(s), task: X.task(s.steps, !!s.gx), extra };
  }
  const EXPL = {
    ru: {
      conv: (list) => 'Карта признаков: ' + list + '. Большое $z$ — участок входа похож на рисунок ядра.',
      act: 'Активация отсеяла слабые отклики: дальше пойдёт карта $A$.', pool: 'Пулинг сжал карту: осталось главное из каждого окна. Запомните победителей — обратный путь пройдёт через них.',
      flat: 'Карты вытянуты в вектор — дальше работает обычный полносвязный слой.', fc: (list) => 'Ответ сети: ' + list + '.',
      loss: (L, dl) => 'Потери $' + L + '$.' + (dl === null ? '' : dl < 0 ? ' Меньше, чем до шага, — обучение идёт в нужную сторону.' : ' Больше, чем до шага: шаг $\\eta$ слишком велик.'),
      out: 'Ошибка выхода: знак говорит, увеличивать или уменьшать выход.', gfc: 'Градиенты выходного слоя готовы — как в полносвязной сети.',
      back: 'Градиент дошёл до карт: у каждой клетки — насколько потери реагируют на неё.', unpool: 'Градиент прошёл через пулинг: у max — только победителям окон, остальным 0.',
      dz: 'Карта $\\delta$ готова: там, где активация гасит сигнал, ошибка тоже гаснет.', gk: 'Градиент ядра — сумма по всем окнам: одно ядро учится на всей картинке сразу.',
      gx: 'Градиент по входу показывает, какие пиксели сильнее всего влияют на потери (карта значимости).', upfc: 'Веса выходного слоя сдвинуты против градиентов.', upk: 'Ядро и сдвиг сдвинуты против градиентов — фильтр чуть лучше ищет нужный рисунок.',
    },
    en: {
      conv: (list) => 'The feature map: ' + list + '. A large $z$ means the patch of the input looks like the kernel’s pattern.',
      act: 'The activation filtered out weak responses: the map $A$ goes on.', pool: 'Pooling shrank the map: the main thing of every window is left. Remember the winners — the way back goes through them.',
      flat: 'The maps are stretched into a vector — an ordinary fully connected layer works next.', fc: (list) => 'The network’s answer: ' + list + '.',
      loss: (L, dl) => 'The loss is $' + L + '$.' + (dl === null ? '' : dl < 0 ? ' Smaller than before the step — training goes the right way.' : ' Larger than before the step: the step $\\eta$ is too big.'),
      out: 'The output error: the sign tells whether to raise or lower the output.', gfc: 'The gradients of the output layer are ready — as in a fully connected network.',
      back: 'The gradient reached the maps: every cell knows how strongly the loss reacts to it.', unpool: 'The gradient passed through pooling: for max — only to the winners of the windows, 0 to the rest.',
      dz: 'The map $\\delta$ is ready: where the activation kills the signal, the error dies too.', gk: 'The kernel gradient is a sum over all windows: one kernel learns from the whole picture at once.',
      gx: 'The input gradient shows which pixels affect the loss most (a saliency map).', upfc: 'The output weights moved against their gradients.', upk: 'The kernel and the bias moved against their gradients — the filter finds its pattern a bit better.',
    },
    uz: {
      conv: (list) => 'Belgilar xaritasi: ' + list + '. Katta $z$ — kirish bo‘lagi yadro rasmiga o‘xshaydi.',
      act: 'Aktivatsiya kuchsiz javoblarni chiqarib tashladi: keyin $A$ xarita ketadi.', pool: 'Puling xaritani siqdi: har bir oynadan asosiysi qoldi. G‘oliblarni eslab qoling — orqaga yo‘l ular orqali o‘tadi.',
      flat: 'Xaritalar vektorga cho‘zildi — keyin oddiy to‘liq bog‘langan qatlam ishlaydi.', fc: (list) => 'Tarmoq javobi: ' + list + '.',
      loss: (L, dl) => 'Yo‘qotish $' + L + '$.' + (dl === null ? '' : dl < 0 ? ' Qadamdan oldingidan kichik — o‘qitish to‘g‘ri tomonga ketyapti.' : ' Qadamdan oldingidan katta: $\\eta$ qadam juda katta.'),
      out: 'Chiqish xatosi: ishora chiqishni oshirish yoki kamaytirishni aytadi.', gfc: 'Chiqish qatlami gradiyentlari tayyor — to‘liq bog‘langan tarmoqdagidek.',
      back: 'Gradiyent xaritalarga yetdi: har bir katak uchun — yo‘qotish unga qanchalik javob beradi.', unpool: 'Gradiyent puling orqali o‘tdi: max da — faqat oynalar g‘oliblariga, qolganlariga 0.',
      dz: '$\\delta$ xarita tayyor: aktivatsiya signalni so‘ndirgan joyda xato ham so‘nadi.', gk: 'Yadro gradiyenti — barcha oynalar bo‘yicha yig‘indi: bitta yadro butun rasmdan birdaniga o‘rganadi.',
      gx: 'Kirish bo‘yicha gradiyent qaysi piksellar yo‘qotishga eng kuchli ta’sir qilishini ko‘rsatadi (ahamiyat xaritasi).', upfc: 'Chiqish qatlami vaznlari gradiyentlarga qarshi siljidi.', upk: 'Yadro va siljish gradiyentlarga qarshi siljidi — filtr kerakli rasmni biroz yaxshiroq qidiradi.',
    },
  };
  function explain(p, s, lang, K) {
    const X = EXPL[lang] || EXPL.ru;
    const v = (f) => K.ntex(f.value, lang, 4);
    const it = runOf(p.cnn, s.t + 1);
    const short = (fs) => fs.slice(0, 9).map((f) => '$' + f.lhs + ' = ' + v(f) + '$').join(', ') + (fs.length > 9 ? ', …' : '');
    switch (s.type) {
      case 'cnn.conv': return X.conv(short(s.fields));
      case 'cnn.act': return X.act;
      case 'cnn.pool': return X.pool;
      case 'cnn.flat': return X.flat;
      case 'cnn.fc': return X.fc(short(s.fields.filter((f) => f.role !== 'fo' || p.cnn.out === 'id')));
      case 'cnn.loss': return X.loss(names(p.cnn).LT(s.t) + ' = ' + K.ntex(it[s.t].L, lang, 5), s.t ? it[s.t].L - it[s.t - 1].L : null);
      default: {
        const k = s.type.replace('cnn.', '');
        return typeof X[k] === 'string' ? X[k] : '';
      }
    }
  }
  const HOWTO = {
    ru: { title: 'Как решать', link: 'Обратный проход — в уроке', items: ['A. Свёртка: окно $k\\times k$ с шагом $s$, $z_{ij} = \\sum k_{uv}x_{\\dots} + b$; активация $a = \\varphi(z)$; пулинг 2×2; выпрямление по строкам; выход $o = W\\mathbf h + c$.', 'B. Ошибка $\\hat y - y$ и потери $L$.', 'C. Назад: $\\delta^{\\circ}$, $\\frac{\\partial L}{\\partial W} = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\delta^{\\circ}_i$ обратно в карту, через пулинг (max — победителю), $\\delta = \\frac{\\partial L}{\\partial a}\\varphi\'(z)$, $\\frac{\\partial L}{\\partial K} = X\\star\\Delta$ (сумма по окнам), $\\frac{\\partial L}{\\partial b} = \\sum\\delta$.', 'D. Обновление: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.', 'E. Проверка: прямой проход с новыми весами — потери должны уменьшиться.'] },
    en: { title: 'How to solve', link: 'The backward pass — in lesson', items: ['A. Convolution: a $k\\times k$ window with stride $s$, $z_{ij} = \\sum k_{uv}x_{\\dots} + b$; activation $a = \\varphi(z)$; 2×2 pooling; flattening by rows; output $o = W\\mathbf h + c$.', 'B. The error $\\hat y - y$ and the loss $L$.', 'C. Backwards: $\\delta^{\\circ}$, $\\frac{\\partial L}{\\partial W} = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\delta^{\\circ}_i$ back into the map, through pooling (max — to the winner), $\\delta = \\frac{\\partial L}{\\partial a}\\varphi\'(z)$, $\\frac{\\partial L}{\\partial K} = X\\star\\Delta$ (a sum over windows), $\\frac{\\partial L}{\\partial b} = \\sum\\delta$.', 'D. Update: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.', 'E. Check: a forward pass with the new weights — the loss should go down.'] },
    uz: { title: 'Qanday yechish', link: 'Teskari o‘tish — darsda', items: ['A. Svyortka: $s$ qadamli $k\\times k$ oyna, $z_{ij} = \\sum k_{uv}x_{\\dots} + b$; aktivatsiya $a = \\varphi(z)$; 2×2 puling; satrlar bo‘yicha tekislash; chiqish $o = W\\mathbf h + c$.', 'B. $\\hat y - y$ xatolik va $L$ yo‘qotish.', 'C. Orqaga: $\\delta^{\\circ}$, $\\frac{\\partial L}{\\partial W} = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\frac{\\partial L}{\\partial h_k} = \\sum_i w_{ik}\\delta^{\\circ}_i$ xaritaga qaytarib, puling orqali (max — g‘olibga), $\\delta = \\frac{\\partial L}{\\partial a}\\varphi\'(z)$, $\\frac{\\partial L}{\\partial K} = X\\star\\Delta$ (oynalar bo‘yicha yig‘indi), $\\frac{\\partial L}{\\partial b} = \\sum\\delta$.', 'D. Yangilash: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.', 'E. Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish — yo‘qotish kamayishi kerak.'] },
  };
  function howto(p, lang) {
    const H = HOWTO[lang] || HOWTO.ru;
    return { title: H.title, items: H.items.slice(), lesson: '8.3', anchor: 'equations', link: H.link + ' 8.3' };
  }
  const SUMT = { ru: { t: '$t$', L: 'потери $L^{(t)}$', yh: '$\\hat{\\mathbf y}^{(t)}$' }, en: { t: '$t$', L: 'loss $L^{(t)}$', yh: '$\\hat{\\mathbf y}^{(t)}$' }, uz: { t: '$t$', L: 'yo‘qotish $L^{(t)}$', yh: '$\\hat{\\mathbf y}^{(t)}$' } };
  function summary(p, lang, K) {
    const ok = (p.st && p.st.ok) || {};
    const s = p.cnn;
    const it = runOf(s, s.steps + 3);
    const T2 = SUMT[lang] || SUMT.ru;
    const rows = [];
    for (let t = 0; t < it.length; t++) {
      if (!(ok['loss_' + t] === 1 || ok['loss_' + t] === 2)) continue;
      rows.push(['$' + t + '$', '$(' + it[t].fw.yh.map((v) => K.ntex(v, lang, 4)).join(lang === 'en' ? ',\\ ' : ';\\ ') + ')$', '$' + K.ntex(it[t].L, lang, 5) + '$']);
    }
    return { head: [T2.t, T2.yh, T2.L], rows };
  }

  /* =================================================================================
   * Проверка условия (от ИИ, из набора, из конструктора «Своя сеть»)
   * ================================================================================= */
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(isNum);
  const isGrid = (g, H, W) => Array.isArray(g) && g.length === H && g.every((row) => nums(row, W));
  /** Нормализованная сеть или null (без вычислений). */
  function readSpec(q) {
    if (!q || !Array.isArray(q.x) || !Array.isArray(q.K)) return null;
    const C = q.x.length;
    if (C < 1 || C > LIM.C || !Array.isArray(q.x[0])) return null;
    const H = q.x[0].length;
    const Wd = Array.isArray(q.x[0][0]) ? q.x[0][0].length : 0;
    if (H < LIM.hw[0] || H > LIM.hw[1] || Wd < LIM.hw[0] || Wd > LIM.hw[1] || !q.x.every((ch) => isGrid(ch, H, Wd))) return null;
    const F = q.K.length;
    if (F < 1 || F > LIM.F) return null;
    const k = Array.isArray(q.K[0]) && Array.isArray(q.K[0][0]) ? q.K[0][0].length : 0;
    if (!LIM.k.includes(k) || !q.K.every((kf) => Array.isArray(kf) && kf.length === C && kf.every((kc) => isGrid(kc, k, k)))) return null;
    if (!nums(q.b, F)) return null;
    const stride = Math.round(Number(q.stride));
    const pad = Math.round(Number(q.pad || 0));
    if (![1, 2].includes(stride) || ![0, 1].includes(pad)) return null;
    const act = String(q.act);
    const pool = String(q.pool || 'none');
    const pstride = Math.round(Number(q.pstride || 2));
    if (!ACTS.includes(act) || !POOLS.includes(pool) || ![1, 2].includes(pstride)) return null;
    const s0 = { x: q.x, K: q.K, stride, pad, pool, pstride, W: q.W || [] };
    if (!Array.isArray(q.W) || q.W.length < 1 || q.W.length > LIM.out) return null;
    const d = dims(s0);
    if (d.Ho < 1 || d.Wo < 1 || d.F * d.Ho * d.Wo > LIM.map || d.F * d.C * d.k * d.k > LIM.ker) return null;
    if (d.pool && (d.Ho < 2 || d.Wo < 2 || d.Hp < 1 || d.Wp < 1)) return null;
    if (d.flat > LIM.flat || d.flat * d.nO > LIM.w || !q.W.every((row) => nums(row, d.flat)) || !nums(q.c, d.nO)) return null;
    const out = String(q.out);
    const loss = String(q.loss);
    if (!OUTS.includes(out) || !LOSSES.includes(loss) || !nums(q.y, d.nO)) return null;
    if (out === 'softmax' && (loss !== 'ce' || d.nO < 2)) return null;
    if (loss === 'ce' && (out !== 'softmax' || !q.y.every((v) => v === 0 || v === 1) || q.y.reduce((a, v) => a + v, 0) !== 1)) return null;
    if (loss === 'bce' && (out !== 'sig' || !q.y.every((v) => v >= 0 && v <= 1))) return null;
    if (loss === 'mse' && out === 'softmax') return null;
    const eta = Number(q.eta);
    const steps = Math.round(Number(q.steps));
    if (!(eta > 0 && eta <= 10) || !(steps >= 0 && steps <= 2)) return null;
    const gx = !!q.gx;
    if (gx && C * H * Wd > LIM.gx) return null;
    const spec = { x: clone(q.x), K: clone(q.K), b: q.b.slice(), stride, pad, act, pool, pstride, W: q.W.map((r) => r.slice()), c: q.c.slice(), out, loss, y: q.y.slice(), eta, steps, gx };
    const lab = q.labels;
    if (lab && typeof lab === 'object' && Array.isArray(lab.y)) {
      const ly = lab.y.slice(0, d.nO).map((x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 24));
      if (ly.some(Boolean)) spec.labels = { y: ly };
    }
    return spec;
  }
  /** Ошибки численного устройства: излом ReLU, ничья в окне max-пулинга, переполнение. */
  function numErrors(spec, U) {
    const it = run(spec, U);
    const errs = [];
    const d = dims(spec);
    const flat3 = (g) => [].concat(...g.map((m) => [].concat(...m)));
    const kink = it.slice(0, U + 1).some((r) => spec.act === 'relu' && flat3(r.fw.z).some((v) => Math.abs(v) < 1e-9));
    if (kink) errs.push('kink');
    if (d.pool && spec.pool === 'max') {
      const tie = it.slice(0, U + 1).some((r) => {
        for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) {
          const vals = poolCells(d, i, j).map(([a, b]) => r.fw.a[f][a][b]).sort((x, y) => y - x);
          if (Math.abs(vals[0] - vals[1]) < 1e-9) return true;
        }
        return false;
      });
      if (tie) errs.push('tie');
    }
    const all = [];
    it.forEach((r) => {
      all.push(r.L, ...flat3(r.fw.z), ...r.fw.o, ...flat3(r.bw.dz), ...flat3(r.net.K.map((kf) => [].concat(...kf))), ...r.net.W.flat());
    });
    if (!all.every((v) => isNum(v) && Math.abs(v) < BIG)) errs.push('blow');
    if (spec.loss !== 'mse' && it.some((r) => r.fw.yh.some((v) => v <= 1e-12 || v >= 1 - 1e-12))) errs.push('blow');
    return [...new Set(errs)];
  }
  const VV = {
    ru: { kink: 'входы ReLU не должны попадать в излом: z = 0', tie: 'в окне max-пулинга два одинаковых максимума — непонятно, куда идёт градиент', blow: 'числа слишком велики или не определены' },
    en: { kink: 'ReLU inputs must not hit the kink: z = 0', tie: 'a max-pooling window has two equal maxima — it is unclear where the gradient goes', blow: 'the numbers are too large or undefined' },
    uz: { kink: 'ReLU kirishlari sinish nuqtasiga tushmasligi kerak: z = 0', tie: 'max-puling oynasida ikkita teng maksimum — gradiyent qayerga ketishi noaniq', blow: 'sonlar juda katta yoki aniqlanmagan' },
  };
  function validate(r, p, errors, lang) {
    const spec = readSpec(r.cnn);
    if (!spec) {
      errors.push((tables.VERR[lang] || tables.VERR.ru).cnn);
      return;
    }
    numErrors(spec, spec.steps + 1).forEach((e) => errors.push((VV[lang] || VV.ru)[e]));
    if (!errors.length) p.cnn = spec;
  }
  /** Ответы модели для сверки: потери до шага и градиенты сдвигов фильтров. */
  const answers = (D) => [['out', D.it[0].L], ['grad', D.it[0].bw.gb]];
  const more = {
    max: () => 3,
    steps: (p) => p.cnn.steps,
    can: (p, U) => numErrors(p.cnn, U).length === 0,
  };
  const moreNote = (p, lang) => TL(lang).moreNote(p.cnn.steps);
  /** Редактор формулы (значок «Разобрать»): выход сети как функция одного выбранного пикселя — нет, сеть велика; не даём. */
  const calcInfo = () => null;

  /* =================================================================================
   * Полная расшифровка: лист A–E
   * ================================================================================= */
  const SH = {
    ru: {
      A: 'Прямой проход: свёртка → активация → ' + '…' + ' → выход', B: 'Ошибка: прямой проход закончен', C: 'Обратный проход: от выхода до ядра', D: (eta) => 'Обновление: все параметры сразу, $\\eta = ' + eta + '$', E: 'Проверка: новые параметры на том же примере',
      A2: (pool) => 'Прямой проход: свёртка → активация → ' + (pool ? 'пулинг → ' : '') + 'выпрямление → выход',
      input: (C, pad) => 'Вход' + (C > 1 ? ': ' + C + ' канала' : '') + (pad ? ' (с нулевым отступом ' + pad + ')' : ''), kernels: 'Ядра и сдвиги', convM: (f, F) => 'Свёртка' + (F > 1 ? ' фильтра ' + f : '') + ': карта $Z$ целиком',
      cell: (f, i, j, F) => 'Клетка $(' + i + ',' + j + ')$' + (F > 1 ? ' фильтра ' + f : '') + ': окно и произведения', windowIs: 'окно входа под ядром', actM: (a) => 'Активация ' + a + ' — клетка за клеткой',
      poolM: (k) => (k === 'max' ? 'Max-пулинг' : 'Усредняющий пулинг') + ' 2×2', flat: 'Выпрямление: карты → вектор $\\mathbf h$ (по строкам, карта за картой)', fc: 'Выходной слой $o = W\\mathbf h + c$', outAct: (a) => 'Ответ сети: ' + a,
      err: (y) => 'Сравнение с правильным ответом' + (y ? ' (' + y + ')' : ''), loss: 'Потери',
      dOut: 'Ошибка выхода $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$', dOutWhy: { id: 'линейный выход и квадратичные потери: остаётся $\\hat y - y$', bce: 'сигмоида и бинарная перекрёстная энтропия: $\\sigma\'(o)$ сокращается, остаётся $\\hat y - y$', ce: 'softmax и перекрёстная энтропия: остаётся $\\hat{\\mathbf y} - \\mathbf y$', gen: 'сигмоида и квадратичные потери: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$' },
      gfc: 'Градиенты выходного слоя: $\\frac{\\partial L}{\\partial W} = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\frac{\\partial L}{\\partial c} = \\delta^{\\circ}$',
      back: (pool) => 'Назад к картам: $\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}\\delta^{\\circ}$ — обратно в форму карты ' + (pool ? '$P$' : '$A$'),
      unpool: (k) => 'Назад через ' + (k === 'max' ? 'max-пулинг: градиент — победителю окна' : 'усредняющий пулинг: каждой клетке по $\\tfrac14$'),
      dz: 'Через активацию: $\\Delta = \\frac{\\partial L}{\\partial A}\\odot\\varphi\'(Z)$', gk: (f, F) => 'Градиент ядра' + (F > 1 ? ' фильтра ' + f : '') + ': $\\frac{\\partial L}{\\partial K} = X \\star \\Delta$ — сумма по всем окнам',
      gkCell: 'по окнам: $\\delta$ окна × пиксель под этим элементом', gb: (f, F) => 'Градиент сдвига' + (F > 1 ? ' фильтра ' + f : '') + ': сумма карты $\\Delta$',
      gx: 'Градиент по входу: полная свёртка $\\Delta$ с перевёрнутым ядром', upd: 'Выходной слой: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$', updK: (f, F) => 'Ядро и сдвиг' + (F > 1 ? ' фильтра ' + f : ''),
      re: 'Повторный прямой проход с новыми параметрами (без округления)', cmp: 'Что изменилось', lossDown: (k) => 'потери уменьшились в ' + k + ' раза', lossUp: 'потери выросли: шаг $\\eta$ слишком велик',
      padNote: 'нули по краям — отступ: окно может выходить за край картинки', shared: 'Одно и то же ядро во всех окнах: это и есть общие веса свёрточного слоя.',
    },
    en: {
      A: 'Forward pass', B: 'Error: the forward pass is over', C: 'Backward pass: from the output down to the kernel', D: (eta) => 'Update: all parameters at once, $\\eta = ' + eta + '$', E: 'Check: the new parameters on the same example',
      A2: (pool) => 'Forward pass: convolution → activation → ' + (pool ? 'pooling → ' : '') + 'flattening → output',
      input: (C, pad) => 'Input' + (C > 1 ? ': ' + C + ' channels' : '') + (pad ? ' (with zero padding ' + pad + ')' : ''), kernels: 'Kernels and biases', convM: (f, F) => 'Convolution' + (F > 1 ? ' of filter ' + f : '') + ': the whole map $Z$',
      cell: (f, i, j, F) => 'Cell $(' + i + ',' + j + ')$' + (F > 1 ? ' of filter ' + f : '') + ': the window and the products', windowIs: 'the input window under the kernel', actM: (a) => 'Activation ' + a + ' — cell by cell',
      poolM: (k) => (k === 'max' ? '2×2 max pooling' : '2×2 average pooling'), flat: 'Flattening: maps → the vector $\\mathbf h$ (by rows, map after map)', fc: 'Output layer $o = W\\mathbf h + c$', outAct: (a) => 'The network’s answer: ' + a,
      err: (y) => 'Comparison with the correct answer' + (y ? ' (' + y + ')' : ''), loss: 'Loss',
      dOut: 'The output error $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$', dOutWhy: { id: 'linear output and squared loss: what remains is $\\hat y - y$', bce: 'sigmoid and binary cross-entropy: $\\sigma\'(o)$ cancels, what remains is $\\hat y - y$', ce: 'softmax and cross-entropy: what remains is $\\hat{\\mathbf y} - \\mathbf y$', gen: 'sigmoid and squared loss: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$' },
      gfc: 'Gradients of the output layer: $\\frac{\\partial L}{\\partial W} = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\frac{\\partial L}{\\partial c} = \\delta^{\\circ}$',
      back: (pool) => 'Back to the maps: $\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}\\delta^{\\circ}$ — back into the shape of the map ' + (pool ? '$P$' : '$A$'),
      unpool: (k) => 'Back through ' + (k === 'max' ? 'max pooling: the gradient goes to the winner of the window' : 'average pooling: $\\tfrac14$ to every cell'),
      dz: 'Through the activation: $\\Delta = \\frac{\\partial L}{\\partial A}\\odot\\varphi\'(Z)$', gk: (f, F) => 'The kernel gradient' + (F > 1 ? ' of filter ' + f : '') + ': $\\frac{\\partial L}{\\partial K} = X \\star \\Delta$ — a sum over all windows',
      gkCell: 'over the windows: the window’s $\\delta$ × the pixel under this element', gb: (f, F) => 'The bias gradient' + (F > 1 ? ' of filter ' + f : '') + ': the sum of the map $\\Delta$',
      gx: 'The input gradient: a full convolution of $\\Delta$ with the flipped kernel', upd: 'The output layer: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$', updK: (f, F) => 'The kernel and the bias' + (F > 1 ? ' of filter ' + f : ''),
      re: 'A forward pass again with the new parameters (no rounding)', cmp: 'What changed', lossDown: (k) => 'the loss became ' + k + ' times smaller', lossUp: 'the loss went up: the step $\\eta$ is too big',
      padNote: 'zeros at the edges are the padding: the window may go over the edge of the picture', shared: 'The same kernel in every window: these are the shared weights of a convolutional layer.',
    },
    uz: {
      A: 'To‘g‘ri o‘tish', B: 'Xatolik: to‘g‘ri o‘tish tugadi', C: 'Teskari o‘tish: chiqishdan yadrogacha', D: (eta) => 'Yangilash: barcha parametrlar birdaniga, $\\eta = ' + eta + '$', E: 'Tekshiruv: xuddi shu misolda yangi parametrlar',
      A2: (pool) => 'To‘g‘ri o‘tish: svyortka → aktivatsiya → ' + (pool ? 'puling → ' : '') + 'tekislash → chiqish',
      input: (C, pad) => 'Kirish' + (C > 1 ? ': ' + C + ' kanal' : '') + (pad ? ' (' + pad + ' nol to‘ldirish bilan)' : ''), kernels: 'Yadrolar va siljishlar', convM: (f, F) => (F > 1 ? f + '-filtr ' : '') + 'svyortkasi: butun $Z$ xarita',
      cell: (f, i, j, F) => (F > 1 ? f + '-filtrning ' : '') + '$(' + i + ',' + j + ')$ katagi: oyna va ko‘paytmalar', windowIs: 'yadro ostidagi kirish oynasi', actM: (a) => 'Aktivatsiya ' + a + ' — katakma-katak',
      poolM: (k) => (k === 'max' ? '2×2 max-puling' : '2×2 o‘rtacha puling'), flat: 'Tekislash: xaritalar → $\\mathbf h$ vektor (satrlar bo‘yicha, xarita ketidan xarita)', fc: 'Chiqish qatlami $o = W\\mathbf h + c$', outAct: (a) => 'Tarmoq javobi: ' + a,
      err: (y) => 'To‘g‘ri javob bilan solishtirish' + (y ? ' (' + y + ')' : ''), loss: 'Yo‘qotish',
      dOut: 'Chiqish xatosi $\\delta^{\\circ} = \\frac{\\partial L}{\\partial o}$', dOutWhy: { id: 'chiziqli chiqish va kvadratik yo‘qotish: $\\hat y - y$ qoladi', bce: 'sigmoida va binar kross-entropiya: $\\sigma\'(o)$ qisqaradi, $\\hat y - y$ qoladi', ce: 'softmax va kross-entropiya: $\\hat{\\mathbf y} - \\mathbf y$ qoladi', gen: 'sigmoida va kvadratik yo‘qotish: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$' },
      gfc: 'Chiqish qatlami gradiyentlari: $\\frac{\\partial L}{\\partial W} = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\frac{\\partial L}{\\partial c} = \\delta^{\\circ}$',
      back: (pool) => 'Xaritalarga orqaga: $\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}\\delta^{\\circ}$ — ' + (pool ? '$P$' : '$A$') + ' xarita shakliga qaytarib',
      unpool: (k) => (k === 'max' ? 'Max-puling orqali orqaga: gradiyent oyna g‘olibiga' : 'O‘rtacha puling orqali orqaga: har bir katakka $\\tfrac14$'),
      dz: 'Aktivatsiya orqali: $\\Delta = \\frac{\\partial L}{\\partial A}\\odot\\varphi\'(Z)$', gk: (f, F) => (F > 1 ? f + '-filtr ' : '') + 'yadro gradiyenti: $\\frac{\\partial L}{\\partial K} = X \\star \\Delta$ — barcha oynalar bo‘yicha yig‘indi',
      gkCell: 'oynalar bo‘yicha: oyna $\\delta$ si × shu element ostidagi piksel', gb: (f, F) => (F > 1 ? f + '-filtr ' : '') + 'siljish gradiyenti: $\\Delta$ xarita yig‘indisi',
      gx: 'Kirish bo‘yicha gradiyent: $\\Delta$ ning ag‘darilgan yadro bilan to‘liq svyortkasi', upd: 'Chiqish qatlami: $\\theta \\leftarrow \\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$', updK: (f, F) => (F > 1 ? f + '-filtr ' : '') + 'yadro va siljish',
      re: 'Yangi parametrlar bilan qayta to‘g‘ri o‘tish (yaxlitlashsiz)', cmp: 'Nima o‘zgardi', lossDown: (k) => 'yo‘qotish ' + k + ' marta kamaydi', lossUp: 'yo‘qotish oshdi: $\\eta$ qadam juda katta',
      padNote: 'chetdagi nollar — to‘ldirish: oyna rasm chetidan chiqishi mumkin', shared: 'Barcha oynalarda xuddi shu yadro: svyortkali qatlamning umumiy vaznlari aynan shu.',
    },
  };
  function sheet(p, lang, t, K) {
    const s = p.cnn;
    const N = names(s);
    const d = N.dm;
    const X = SH[lang] || SH.ru;
    const L3 = lang === 'en' || lang === 'uz' ? lang : 'ru';
    const it = runOf(s, t + 1);
    const r = it[t];
    const r2 = it[t + 1];
    const net = r.net;
    const fw = r.fw;
    const bw = r.bw;
    const dg = (x, dd) => (x && Math.abs(x) < 0.01 ? Math.max(dd, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : dd);
    const nt = (x, dd = 4) => K.ntex(x, lang, dg(x, dd));
    const pn = (x, dd = 4) => K.pn(x, lang, dg(x, dd));
    const M = (A, dd = 4) => '\\begin{bmatrix}' + A.map((row) => row.map((a) => (a === null ? '\\cdot' : nt(a, dd))).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    const V = (v, dd = 4) => '\\begin{bmatrix}' + v.map((a) => nt(a, dd)).join(' \\\\ ') + '\\end{bmatrix}';
    const RT = (v, dd = 4) => '\\begin{bmatrix}' + v.map((a) => nt(a, dd)).join(' & ') + '\\end{bmatrix}';
    const sum = (vals, dd = 4) => vals.map((v, k) => (k === 0 ? nt(v, dd) : v < 0 ? ' - ' + nt(-v, dd) : ' + ' + nt(v, dd))).join('');
    const XP = MC.nnBase && MC.nnBase.steps ? MC.nnBase.steps(nt, pn, lang) : null;
    const mo = (line, f) => (XP ? Object.assign(line, { more: f() }) : line);
    const m = (tex, c) => Object.assign({ tex, form: 'm' }, c ? { c } : {});
    const e = (tex, c) => Object.assign({ tex, form: 'e' }, c ? { c } : {});
    const txt = (tex) => ({ tex, form: 'm', text: true });
    const item = (title, steps, lines, hl) => ({ title, steps, lines, hl: hl || null });
    const I = (n) => Array.from({ length: n }, (_, k) => k);
    const ACTN = ACT_NAME[L3];
    const padded = (ch) => {
      if (!d.pad) return ch;
      const out = grid(d.H + 2 * d.pad, d.Wd + 2 * d.pad);
      ch.forEach((row, r0) => row.forEach((v, q0) => (out[r0 + d.pad][q0 + d.pad] = v)));
      return out;
    };
    /** Прямой проход итерации R (номер tt): пункты; full — с поэлементными клетками. */
    const fwItems = (R, tt, full) => {
      const out = [];
      const nw = R.net;
      const F2 = R.fw;
      for (let f = 0; f < d.F; f++) {
        const cv = 'cv_' + tt;
        const kers = I(d.C).map((c) => N.KV(f + 1, c + 1, tt) + ' = ' + M(nw.K[f][c]));
        out.push(item(X.convM(f + 1, d.F), [cv], [
          m(N.ZV(f + 1, tt) + ' = ' + I(d.C).map((c) => N.XV(c + 1) + ' \\star ' + N.KV(f + 1, c + 1, tt)).join(' + ') + ' + ' + N.bT(f + 1, tt) + ',\\quad ' + kers.join(',\\ ') + ',\\ ' + N.bT(f + 1, tt) + ' = ' + nt(nw.b[f])),
          m(N.ZV(f + 1, tt) + ' = ' + M(F2.z[f])),
        ], { phase: 'fw', stage: 'z', f }));
        if (full) {
          for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
            const ws = [];
            const xs = [];
            const sym = [];
            const win = [];
            for (let c = 0; c < d.C; c++) {
              const wc = grid(d.k, d.k);
              for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
                const x = cell(d, i, j, u, v);
                const xv = x ? s.x[c][x[0]][x[1]] : 0;
                wc[u][v] = xv;
                if (x) {
                  ws.push(nw.K[f][c][u][v]);
                  xs.push(xv);
                  sym.push(N.kT(f + 1, c + 1, u + 1, v + 1, tt) + N.xT(c + 1, x[0] + 1, x[1] + 1));
                }
              }
              win.push(wc);
            }
            const prods = ws.map((w, n) => w * xs[n]);
            const zv = F2.z[f][i][j];
            const lines = [
              m('\\text{' + X.windowIs + '}:\\ ' + win.map((wc) => M(wc)).join(',\\ ') + ',\\quad ' + I(d.C).map((c) => N.KV(f + 1, c + 1, tt)).join(',\\ ') + ' = ' + I(d.C).map((c) => M(nw.K[f][c])).join(',\\ ')),
              e(N.zT(f + 1, i + 1, j + 1, tt) + ' = ' + sym.join(' + ') + ' + ' + N.bT(f + 1, tt)),
              e('= ' + ws.map((w, n) => pn(w) + '\\cdot ' + pn(xs[n])).join(' + ') + ' + ' + pn(nw.b[f])),
              mo(e('= ' + sum(prods.concat([nw.b[f]])) + ' = ' + nt(zv), ['dot', 'affine']), () => XP.dot(ws, xs, nw.b[f], null)),
            ];
            out.push(item(X.cell(f + 1, i + 1, j + 1, d.F), [cv], lines, { phase: 'fw', stage: 'z', f, i, j }));
          }
        }
      }
      // активация
      const ac = 'ac_' + tt;
      const aLines = I(d.F).map((f) => m(N.AV(f + 1, tt) + ' = ' + (s.act === 'relu' ? '\\operatorname{ReLU}' : s.act === 'sig' ? '\\sigma' : '\\tanh') + '(' + N.ZV(f + 1, tt) + ') = ' + M(F2.a[f])));
      if (full) {
        for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
          const zv = F2.z[f][i][j];
          const av = F2.a[f][i][j];
          const zi = N.zT(f + 1, i + 1, j + 1, tt);
          const ai = N.aT(f + 1, i + 1, j + 1, tt);
          const tx = s.act === 'relu' ? ai + ' = \\max(0,\\ ' + nt(zv) + ') = ' + nt(av) : s.act === 'sig' ? ai + ' = \\sigma(' + nt(zv) + ') = \\frac{1}{1 + e^{' + nt(-zv) + '}} = ' + nt(av) : ai + ' = \\tanh(' + nt(zv) + ') = ' + nt(av);
          void zi;
          aLines.push(mo(e(tx), () => XP.act(s.act, zv, av)));
        }
      }
      out.push(item(X.actM(ACTN[s.act]), [ac], aLines, { phase: 'fw', stage: 'a' }));
      // пулинг
      if (d.pool) {
        const pl = 'pl_' + tt;
        const pLines = I(d.F).map((f) => m(N.PV(f + 1, tt) + ' = ' + (s.pool === 'max' ? '\\operatorname{maxpool}' : '\\operatorname{avgpool}') + '(' + N.AV(f + 1, tt) + ') = ' + M(F2.P[f])));
        if (full) {
          for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) {
            const cs = poolCells(d, i, j);
            const vals = cs.map(([a1, b1]) => F2.a[f][a1][b1]);
            const pv = F2.P[f][i][j];
            const head = N.pT(f + 1, i + 1, j + 1, tt);
            if (s.pool === 'max') pLines.push(e(head + ' = \\max(' + vals.map((v) => nt(v)).join(',\\ ') + ') = ' + nt(pv)));
            else pLines.push(mo(e(head + ' = \\tfrac14(' + sum(vals) + ') = \\tfrac14\\cdot ' + nt(seq(vals)) + ' = ' + nt(pv)), () => [XP.sumLine(vals, seq(vals))]));
          }
        }
        out.push(item(X.poolM(s.pool), [pl], pLines, { phase: 'fw', stage: 'p' }));
      }
      // выпрямление
      out.push(item(X.flat, ['fl_' + tt], [m('\\mathbf h' + (tt ? '^{(' + tt + ')}' : '') + ' = ' + RT(F2.h) + '^{\\mathsf T}'),
        e(F2.h.map((hv, kk) => N.hT(kk + 1, tt) + ' = ' + (() => {
          const [f, i, j] = unflat(d, kk);
          return d.pool ? N.pT(f + 1, i + 1, j + 1, tt) : N.aT(f + 1, i + 1, j + 1, tt);
        })()).join(',\\ '))], { phase: 'fw', stage: 'h' }));
      // выход
      const fc = 'fc_' + tt;
      const oL = [m((d.nO > 1 ? '\\mathbf o' : 'o') + (tt ? '^{(' + tt + ')}' : '') + ' = W' + (tt ? '^{(' + tt + ')}' : '') + '\\mathbf h' + (tt ? '^{(' + tt + ')}' : '') + ' + c' + (tt ? '^{(' + tt + ')}' : '') + ' = ' + M(nw.W) + V(F2.h) + ' + ' + (d.nO > 1 ? V(nw.c) : nt(nw.c[0])) + ' = ' + (d.nO > 1 ? V(F2.o) : nt(F2.o[0])))];
      if (full) F2.o.forEach((ov, i) => oL.push(mo(e(N.oT(i + 1, tt) + ' = ' + nw.W[i].map((w, kk) => pn(w) + '\\cdot ' + pn(F2.h[kk])).join(' + ') + ' + ' + pn(nw.c[i]) + ' = ' + nt(ov)), () => XP.dot(nw.W[i], F2.h, nw.c[i], null))));
      out.push(item(X.fc, [fc], oL, { phase: 'fw', stage: 'o' }));
      if (s.out !== 'id') {
        const yl = [m((d.nO > 1 ? '\\hat{\\mathbf y}' : '\\hat y') + (tt ? '^{(' + tt + ')}' : '') + ' = ' + (s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + (d.nO > 1 ? '\\mathbf o' : 'o') + ') = ' + (d.nO > 1 ? V(F2.yh) : nt(F2.yh[0])))];
        if (full) F2.yh.forEach((yv, i) => yl.push(mo(e(N.yhT(i + 1, tt) + ' = ' + nt(yv)), () => (s.out === 'softmax' ? XP.softmax(F2.o, i) : XP.act('sig', F2.o[i], yv)))));
        out.push(item(X.outAct(ACTN[s.out]), [fc], yl, { phase: 'fw', stage: 'o' }));
      }
      return out;
    };
    const blocks = [];
    // ---------- A
    const inLines = s.x.map((ch, c) => m(N.XV(c + 1) + ' = ' + M(ch) + (d.pad ? ',\\quad \\text{pad}(' + N.XV(c + 1) + ') = ' + M(padded(ch)) : '')));
    if (d.pad) inLines.push(txt(X.padNote));
    const kLines = [];
    for (let f = 0; f < d.F; f++) kLines.push(m(I(d.C).map((c) => N.KV(f + 1, c + 1, t) + ' = ' + M(net.K[f][c])).join(',\\ ') + ',\\quad ' + N.bT(f + 1, t) + ' = ' + nt(net.b[f])));
    kLines.push(txt(X.shared));
    blocks.push({ key: 'A', title: X.A2(d.pool), graph: 'fw', items: [item(X.input(d.C, d.pad), [], inLines, { phase: 'fw', stage: 'x' }), item(X.kernels, [], kLines, { phase: 'fw', stage: 'k' })].concat(fwItems(r, t, true)) });
    // ---------- B
    const yh = fw.yh;
    const lk = 'loss_' + t;
    const bItems = [];
    const ylab = s.labels && s.labels.y && s.labels.y.some(Boolean) ? s.labels.y.filter(Boolean).join(', ') : '';
    const nO = d.nO;
    const yV = nO > 1 ? '\\mathbf y' : 'y';
    const yhV = (nO > 1 ? '\\hat{\\mathbf y}' : '\\hat y') + (t ? '^{(' + t + ')}' : '');
    const vec = (v) => (nO > 1 ? V(v) : nt(v[0]));
    if (s.loss === 'mse') {
      const ev = yh.map((v, i) => v - s.y[i]);
      bItems.push(item(X.err(ylab), [lk], [m(yhV + ' - ' + yV + ' = ' + vec(yh) + ' - ' + vec(s.y) + ' = ' + vec(ev))], { phase: 'fw', stage: 'L' }));
      const sq = ev.map((v) => K.sqTex(pn(v))).join(' + ');
      bItems.push(item(X.loss, [lk], [mo(m(N.LT(t) + ' = \\tfrac12' + (nO > 1 ? '\\bigl(' + sq + '\\bigr)' : '\\cdot ' + sq) + ' = ' + nt(r.L, 5), ['mse']), () => yh.map((v, i) => ({ tex: '\\tfrac12(' + nt(v) + ' - ' + pn(s.y[i]) + ')^{2} = ' + nt((v - s.y[i]) ** 2 / 2, 5), c: ['mse'], more: XP.mse(v, s.y[i], 5) })))], { phase: 'fw', stage: 'L' }));
    } else if (s.loss === 'bce') {
      const terms = yh.map((a, i) => (s.y[i] ? nt(s.y[i]) + '\\ln ' + nt(a) : '') + (1 - s.y[i] ? (s.y[i] ? ' + ' : '') + nt(1 - s.y[i]) + '\\ln(1 - ' + nt(a) + ')' : '')).join(' + ');
      bItems.push(item(X.loss, [lk], [m(N.LT(t) + ' = -\\bigl(y\\ln\\hat y + (1 - y)\\ln(1 - \\hat y)\\bigr) = -\\bigl(' + terms + '\\bigr) = ' + nt(r.L, 5), ['bce', 'ln'])], { phase: 'fw', stage: 'L' }));
    } else {
      const c = s.y.indexOf(1);
      bItems.push(item(X.loss, [lk], [m(N.LT(t) + ' = -\\sum_i y_i\\ln\\hat y_i = -\\ln\\hat y_{' + (c + 1) + '} = -\\ln ' + nt(yh[c]) + ' = ' + nt(r.L, 5), ['ce', 'ln'])], { phase: 'fw', stage: 'L' }));
    }
    blocks.push({ key: 'B', title: X.B, graph: null, items: bItems });
    // ---------- C
    const cItems = [];
    const why = s.out === 'sig' && s.loss === 'mse' ? 'gen' : s.loss === 'ce' ? 'ce' : s.loss === 'bce' ? 'bce' : 'id';
    const ol = [txt(X.dOutWhy[why])];
    yh.forEach((av, i) => {
      if (why === 'gen') ol.push(mo(e(N.dOT(i + 1, t) + ' = (' + nt(av) + ' - ' + pn(s.y[i]) + ')\\cdot ' + nt(av) + '\\cdot(1 - ' + nt(av) + ') = ' + nt(bw.dO[i])), () => [XP.prod(av - s.y[i], bw.phiO[i])]));
      else ol.push(e(N.dOT(i + 1, t) + ' = ' + nt(av) + ' - ' + pn(s.y[i]) + ' = ' + nt(bw.dO[i])));
    });
    cItems.push(item(X.dOut, ['o_' + t], ol, { phase: 'bw', stage: 'o' }));
    const gl = [m('\\frac{\\partial L}{\\partial W} = ' + (nO > 1 ? V(bw.dO) : nt(bw.dO[0])) + RT(fw.h) + ' = ' + M(bw.gW), ['outer']), m('\\frac{\\partial L}{\\partial c} = ' + (nO > 1 ? V(bw.gc) : nt(bw.gc[0])))];
    bw.gW.forEach((row, i) => row.forEach((g, kk) => gl.push(mo(e(N.dL(N.wT(i + 1, kk + 1, 0), t) + ' = ' + pn(bw.dO[i]) + '\\cdot ' + pn(fw.h[kk]) + ' = ' + nt(g)), () => [XP.prod(bw.dO[i], fw.h[kk])]))));
    cItems.push(item(X.gfc, ['gf_' + t], gl, { phase: 'bw', stage: 'o' }));
    const WT = fw.h.map((_, kk) => net.W.map((row) => row[kk]));
    const bl = [m('\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}' + (nO > 1 ? '\\delta^{\\circ}' : '\\delta^{\\circ}') + ' = ' + M(WT) + (nO > 1 ? V(bw.dO) : nt(bw.dO[0])) + ' = ' + V(bw.gh), ['transpose', 'paths'])];
    for (let f = 0; f < d.F; f++) bl.push(m('\\frac{\\partial L}{\\partial ' + (d.pool ? N.PV(f + 1, t) : N.AV(f + 1, t)) + '} = ' + M(bw.gP[f])));
    if (nO > 1) bw.gh.forEach((g, kk) => bl.push(mo(e('\\frac{\\partial L}{\\partial h_{' + (kk + 1) + '}} = ' + net.W.map((row, i) => pn(row[kk]) + '\\cdot ' + pn(bw.dO[i])).join(' + ') + ' = ' + nt(g)), () => XP.dot(net.W.map((row) => row[kk]), bw.dO, null, null))));
    cItems.push(item(X.back(d.pool), ['bh_' + t], bl, { phase: 'bw', stage: d.pool ? 'p' : 'a' }));
    if (d.pool) {
      const ul = I(d.F).map((f) => m('\\frac{\\partial L}{\\partial ' + N.AV(f + 1, t) + '} = ' + M(bw.ga[f])));
      if (s.pool === 'max') {
        for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) {
          const [a1, b1] = fw.arg[f][i][j];
          ul.push(e('\\max\\text{ ' + (L3 === 'en' ? 'of window' : L3 === 'uz' ? 'oyna' : 'окна') + ' }(' + (i + 1) + ',' + (j + 1) + ') = ' + N.aT(f + 1, a1 + 1, b1 + 1, t) + '\\ \\Rightarrow\\ ' + N.dL(N.aT(f + 1, a1 + 1, b1 + 1, t), t) + '\\mathrel{+}= ' + nt(bw.gP[f][i][j])));
        }
      } else {
        for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) ul.push(e('\\tfrac14\\cdot ' + pn(bw.gP[f][i][j]) + ' = ' + nt(bw.gP[f][i][j] / 4)));
      }
      cItems.push(item(X.unpool(s.pool), ['bp_' + t], ul, { phase: 'bw', stage: 'a' }));
    }
    const dl = [];
    for (let f = 0; f < d.F; f++) {
      dl.push(m("\\varphi'(" + N.ZV(f + 1, t) + ') = ' + M(bw.phi[f]), ['dact']));
      dl.push(m(N.DV(f + 1, t) + ' = ' + M(bw.ga[f]) + '\\odot ' + M(bw.phi[f]) + ' = ' + M(bw.dz[f]), ['hadamard', 'delta']));
    }
    for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
      const ga = bw.ga[f][i][j];
      const ph = bw.phi[f][i][j];
      dl.push(mo(e(N.dT(f + 1, i + 1, j + 1, t) + ' = ' + pn(ga) + '\\cdot ' + pn(ph) + ' = ' + nt(bw.dz[f][i][j])), () => XP.dact(s.act, fw.z[f][i][j], fw.a[f][i][j], ph).concat([XP.prod(ga, ph)])));
    }
    cItems.push(item(X.dz, ['bz_' + t], dl, { phase: 'bw', stage: 'z' }));
    for (let f = 0; f < d.F; f++) {
      const kl = [m(I(d.C).map((c) => '\\frac{\\partial L}{\\partial ' + N.KV(f + 1, c + 1, 0) + '} = ' + N.XV(c + 1) + ' \\star ' + N.DV(f + 1, t) + ' = ' + M(bw.gK[f][c])).join(',\\quad '))];
      kl.push(txt(X.gkCell));
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const ds = [];
        const xs = [];
        for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
          const x = cell(d, i, j, u, v);
          if (x) {
            ds.push(bw.dz[f][i][j]);
            xs.push(s.x[c][x[0]][x[1]]);
          }
        }
        kl.push(mo(e(N.dL(N.kT(f + 1, c + 1, u + 1, v + 1, 0), t) + ' = ' + (ds.length ? ds.map((dv, n) => pn(dv) + '\\cdot ' + pn(xs[n])).join(' + ') : '0') + ' = ' + nt(bw.gK[f][c][u][v])), () => (ds.length ? XP.dot(ds, xs, null, null) : [])));
      }
      cItems.push(item(X.gk(f + 1, d.F), ['gk_' + t], kl, { phase: 'bw', stage: 'k', f }));
      const all = [].concat(...bw.dz[f]);
      cItems.push(item(X.gb(f + 1, d.F), ['gk_' + t], [mo(e(N.dL(N.bT(f + 1, 0), t) + ' = \\sum_{i,j}' + N.dT(f + 1, 'i', 'j', 0).replace('_{' + (d.F > 1 ? (f + 1) + ',' : '') + 'ij}', '_{' + (d.F > 1 ? (f + 1) + ',' : '') + 'ij}') + ' = ' + sum(all) + ' = ' + nt(bw.gb[f])), () => [XP.sumLine(all, bw.gb[f])])], { phase: 'bw', stage: 'k', f }));
    }
    if (s.gx) {
      const xl = s.x.map((_, c) => m('\\frac{\\partial L}{\\partial ' + N.XV(c + 1) + '} = ' + M(bw.gX[c]), ['paths']));
      cItems.push(item(X.gx, ['gx_' + t], xl, { phase: 'bw', stage: 'x' }));
    }
    blocks.push({ key: 'C', title: X.C, graph: 'bw', items: cItems });
    // ---------- D
    const eta = s.eta;
    const dItems = [];
    const ul = [m('W' + '^{(' + (t + 1) + ')} = ' + M(net.W, 6) + ' + (' + nt(-eta) + ')\\cdot ' + M(bw.gW, 6) + ' = ' + M(r2.net.W, 6), ['gdstep']),
      m('c^{(' + (t + 1) + ')} = ' + (nO > 1 ? V(net.c, 6) : nt(net.c[0], 6)) + ' + (' + nt(-eta) + ')\\cdot ' + (nO > 1 ? V(bw.gc, 6) : pn(bw.gc[0], 6)) + ' = ' + (nO > 1 ? V(r2.net.c, 6) : nt(r2.net.c[0], 6)), ['gdstep'])];
    net.W.forEach((row, i) => row.forEach((w, kk) => ul.push(mo(e(N.wT(i + 1, kk + 1, t + 1) + ' = ' + nt(w, 6) + ' + (' + nt(-eta) + ')\\cdot ' + pn(bw.gW[i][kk], 6) + ' = ' + nt(r2.net.W[i][kk], 6)), () => XP.step(w, eta, bw.gW[i][kk], r2.net.W[i][kk])))));
    dItems.push(item(X.upd, ['uf_' + t], ul, { phase: 'up', stage: 'o' }));
    for (let f = 0; f < d.F; f++) {
      const kl = I(d.C).map((c) => m(N.KV(f + 1, c + 1, t + 1) + ' = ' + M(net.K[f][c], 6) + ' + (' + nt(-eta) + ')\\cdot ' + M(bw.gK[f][c], 6) + ' = ' + M(r2.net.K[f][c], 6), ['gdstep']));
      kl.push(mo(e(N.bT(f + 1, t + 1) + ' = ' + nt(net.b[f], 6) + ' + (' + nt(-eta) + ')\\cdot ' + pn(bw.gb[f], 6) + ' = ' + nt(r2.net.b[f], 6)), () => XP.step(net.b[f], eta, bw.gb[f], r2.net.b[f])));
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const k0 = net.K[f][c][u][v];
        kl.push(mo(e(N.kT(f + 1, c + 1, u + 1, v + 1, t + 1) + ' = ' + nt(k0, 6) + ' + (' + nt(-eta) + ')\\cdot ' + pn(bw.gK[f][c][u][v], 6) + ' = ' + nt(r2.net.K[f][c][u][v], 6)), () => XP.step(k0, eta, bw.gK[f][c][u][v], r2.net.K[f][c][u][v])));
      }
      dItems.push(item(X.updK(f + 1, d.F), ['uk_' + t], kl, { phase: 'up', stage: 'k', f }));
    }
    blocks.push({ key: 'D', title: X.D(nt(eta)), graph: 'up', items: dItems });
    // ---------- E
    const eItems = fwItems(r2, t + 1, false).map((x) => Object.assign(x, { hl: Object.assign({}, x.hl, { phase: 're' }) }));
    const yh2 = r2.fw.yh;
    const cmp = [m('\\hat{\\mathbf y}:\\ ' + vec(yh) + '\\ \\to\\ ' + vec(yh2)), m('L:\\ ' + nt(r.L, 5) + '\\ \\to\\ ' + nt(r2.L, 5))];
    const ratio = r2.L > 0 ? r.L / r2.L : Infinity;
    cmp.push(txt(r2.L < r.L ? X.lossDown('$' + (Number.isFinite(ratio) ? nt(ratio, 2) : '\\infty') + '$') : X.lossUp));
    eItems.push(item(X.cmp, ['loss_' + (t + 1)], cmp, { phase: 're', stage: 'L' }));
    if (eItems.length) eItems[0].title = X.re + ' · ' + eItems[0].title;
    blocks.push({ key: 'E', title: X.E, graph: 're', items: eItems });
    return { t, blocks };
  }

  /* =================================================================================
   * Схема ответа ИИ (фрагмент для ядра) и экспорт
   * ================================================================================= */
  const schema = (K) => K.obj({
    x: K.arr(K.arr(K.arr(K.nm))), K: K.arr(K.arr(K.arr(K.arr(K.nm)))), b: K.arr(K.nm),
    stride: { type: 'integer', enum: [1, 2] }, pad: { type: 'integer', enum: [0, 1] }, act: { type: 'string', enum: ACTS },
    pool: { type: 'string', enum: POOLS }, pstride: { type: 'integer', enum: [1, 2] },
    W: K.arr(K.arr(K.nm)), c: K.arr(K.nm), out: { type: 'string', enum: OUTS }, loss: { type: 'string', enum: LOSSES },
    y: K.arr(K.nm), eta: K.nm, steps: { type: 'integer' }, gx: { type: 'boolean' }, labels: K.obj({ y: K.arr(K.str) }),
  });

  MC.nnArch = MC.nnArch || {};
  MC.nnArch.cnn = {
    kind: KIND, ACTS, OUTS, LOSSES, POOLS, LIM, ACT_NAME, POOL_NAME, T, SH,
    dims, cell, poolCells, flatIdx, unflat, forward, lossOf, backward, run, runOf, names, condKeys, readSpec, numErrors, archShort,
    build, statement, explain, howto, validate, answers, more, moreNote, summary, tables, sheet, schema, calcInfo,
  };
})(typeof window !== 'undefined' ? window : globalThis);
