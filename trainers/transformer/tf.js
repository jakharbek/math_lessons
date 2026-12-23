/* =====================================================================================
 * Тренажёр «Трансформер» (trainers/transformer), архитектура: чистая логика без DOM — MC.nnArch.transformer.
 *
 * Плагин ядра тренажёров (MC.bpTrainer.make, trainers/backprop/bp.js) — как Dense, CNN и RNN. Источник истины один —
 * граф величин graph(spec, net, n): у каждой величины — имя для выражений, TeX, формула, входы, локальные производные и
 * шаг ленты, который её открывает. Из графа получаются и шаги решения (build), и обратный проход, и карточки величин,
 * «Что по чему», 3D-модель (quant.js, net3d.js). Поэтому числа везде одни и те же.
 *
 * Блок трансформера, строки — позиции (как в «Attention Is All You Need»: Q = X W^Q):
 *   X = E + P;  Q = X W^Q, K = Z W^K, V = Z W^V (Z = X — самовнимание, Z = память кодировщика — перекрёстное);
 *   S = Q Kᵀ/√d_k, α = softmax(S) по строкам (с причинной маской — только по j ≤ i), H = α V;
 *   M = [H^A; H^B] W^O (или просто склейка, если W^O нет);  R = X + M;  FFN: φ(R W^1 + b^1) W^2 + b^2;  R′ = R + FFN;
 *   нормализация LayerNorm или RMSNorm (без обучаемых γ и β, без ε) — после суммы (post) или перед подслоем (pre);
 *   выход o_i = r_i W^U + b^U, ŷ = выход(o); ответ — с последней позиции (last), с каждой (all) или со среднего (mean).
 * Если ответ читают с последней позиции, строятся только нужные для него строки: запрос последней позиции, ключи и
 * значения всех видимых — ровно то, что трансформер считает при порождении текста с KV-кэшем.
 * Градиент — цепное правило по графу: ∂L/∂q = Σ ∂L/∂c·∂c/∂q по стрелкам. Проверка — tests/js/transformertrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;
  const KIND = 'transformer';
  const OUTS = ['id', 'sig', 'softmax'];
  const LOSSES = ['mse', 'bce', 'ce'];
  const READS = ['last', 'all', 'mean'];
  const NORMS = ['none', 'ln', 'rms'];
  const PLACES = ['post', 'pre'];
  const ACTS = ['relu', 'gelu', 'silu'];
  const MASKS = ['none', 'causal'];
  /** Пределы: длина, память, размеры, головы, скрытый слой FFN, выходы, параметры, полей в одном шаге. */
  const LIM = { T: [2, 4], S: [1, 4], d: 4, dk: 3, heads: 2, f: 3, nO: 3, par: 60, fields: 24 };
  const BIG = 1e6;
  /** Константа приближения GELU: φ(z) = z·σ(1,702 z). */
  const GK = 1.702;
  const HN = ['A', 'B'];

  const seq = (a) => a.reduce((s, v) => s + v, 0);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const sigm = (u) => 1 / (1 + Math.exp(-u));
  const ACTF = { relu: (z) => (z > 0 ? z : 0), gelu: (z) => z * sigm(GK * z), silu: (z) => z * sigm(z), sig: sigm, id: (z) => z };
  const ACTD = {
    relu: (z) => (z > 0 ? 1 : 0),
    gelu: (z) => sigm(GK * z) + GK * z * sigm(GK * z) * (1 - sigm(GK * z)),
    silu: (z) => sigm(z) + z * sigm(z) * (1 - sigm(z)),
    sig: (z) => sigm(z) * (1 - sigm(z)),
    id: () => 1,
  };

  /* =================================================================================
   * Размеры
   * ================================================================================= */
  /** rows — позиции, для которых нужен запрос; outs — позиции с ответом (у mean — одна «позиция» 0 — среднее). */
  function dims(s) {
    const T = s.x.length;
    const cross = !!s.mem;
    const dk = s.heads[0].Q[0].length;
    const nH = s.heads.length;
    const o = {
      T, d: s.x[0].length, cross, S: cross ? s.mem.length : T, dm: cross ? s.mem[0].length : s.x[0].length, dk, nH,
      cat: dk * nH, D: s.O ? s.O[0].length : dk * nH, f: s.ffn ? s.ffn.b1.length : 0, nO: s.bU.length,
      rows: s.read === 'last' ? [T] : J(T), outs: s.read === 'all' ? J(T) : s.read === 'mean' ? [0] : [T], all: s.read === 'all', mean: s.read === 'mean',
    };
    o.sees = (i) => J(o.S).filter((j) => s.mask !== 'causal' || j <= i);
    o.keys = J(o.S).filter((j) => o.rows.some((i) => o.sees(i).includes(j)));
    o.heads = HN.slice(0, nH);
    o.nPar = nH * (o.d * dk + 2 * o.dm * dk) + (s.O ? o.cat * o.D : 0) + (s.ffn ? o.D * o.f + o.f + o.f * o.D + o.D : 0) + o.D * o.nO + o.nO;
    return o;
  }
  const PARS = (s) => [].concat(...s.heads.map((_, h) => ['Q', 'K', 'V'].map((m) => ({ key: m + HN[h], role: 'w' + m.toLowerCase(), h, m }))),
    s.O ? [{ key: 'O', role: 'wo' }] : [], s.ffn ? [{ key: 'W1', role: 'w1' }, { key: 'b1', role: 'b1' }, { key: 'W2', role: 'w2' }, { key: 'b2', role: 'b2' }] : [], [{ key: 'U', role: 'wu' }, { key: 'bU', role: 'bu' }]);
  /** Параметры сети: матрица (строки) или вектор по ключу PARS. */
  function netOf(s) {
    const net = {};
    s.heads.forEach((H, h) => ['Q', 'K', 'V'].forEach((m) => (net[m + HN[h]] = clone(H[m]))));
    if (s.O) net.O = clone(s.O);
    if (s.ffn) ['W1', 'b1', 'W2', 'b2'].forEach((k) => (net[k] = clone(s.ffn[k])));
    net.U = clone(s.U);
    net.bU = s.bU.slice();
    return net;
  }
  const yOf = (s, t) => (s.read === 'all' ? s.y[t - 1] : s.y[0]);
  function lossOf(loss, yh, y) {
    if (loss === 'bce') return -seq(yh.map((a, i) => (y[i] ? y[i] * Math.log(a) : 0) + (1 - y[i] ? (1 - y[i]) * Math.log(1 - a) : 0)));
    if (loss === 'ce') return -seq(yh.map((p, i) => (y[i] ? y[i] * Math.log(p) : 0)));
    return 0.5 * seq(yh.map((a, i) => (a - y[i]) ** 2));
  }

  /* =================================================================================
   * Обозначения. В TeX: голова — верхний индекс A, B (если голов две), шаг обучения — ^{(n)}, позиция — первый нижний
   * индекс, номер числа — второй; если размер равен 1, индекс не пишется.
   * ================================================================================= */
  function names(s) {
    const d = dims(s);
    const two = d.nH > 1;
    const hn = (h) => (two ? HN[h] : '');
    const sx = (n) => (n ? '_' + n : '');
    const sup = (a, n) => (a || n ? '^{' + (a || '') + (a && n ? '\\,' : '') + (n ? '(' + n + ')' : '') + '}' : '');
    const sub = (...p) => {
      const q = p.filter((x) => x !== '' && x != null);
      return q.length ? '_{' + q.join(',') + '}' : '';
    };
    const ix = (len, i) => (len > 1 ? String(i) : '');
    const nx = (len, i) => (len > 1 ? '_' + i : '');
    // величина потока: буква, верхняя метка, позиция t, номер i из len
    const st = (nm, tex, len, a = '') => (t, i, n) => [nm + a + t + nx(len, i) + sx(n), tex + sup(a, n) + sub(String(t), ix(len, i))];
    const one = (nm, tex) => (t, n) => [nm + t + sx(n), tex + sup('', n) + sub(String(t))];
    const mat = (nm, a, r, c) => (i, j, n) => [nm + (r * c > 1 ? '_' + i + j : '') + sx(n), 'w' + sup(a, n) + (r * c > 1 ? '_{' + i + j + '}' : '')];
    const vec = (nm, a, len) => (i, n) => [nm + nx(len, i) + sx(n), 'b' + sup(a, n) + sub(ix(len, i))];
    const ot = (t) => (d.all ? String(t) : '');
    const out = (nm, tex) => (t, i, n) => [nm + ot(t) + nx(d.nO, i) + sx(n), tex + sup('', n) + sub(ot(t), ix(d.nO, i))];
    const o = {
      dm: d, hn, sup, sub, ix, sx,
      e: st('e', 'e', d.d), p: st('p', 'p', d.d), x: st('x', 'x', d.d), c: st('c', 'c', d.dm),
      mux: one('mux', R`\mu^{x}`), sdx: one('sdx', R`\sigma^{x}`), xn: st('xn', R`\tilde x`, d.d),
      m: st('m', 'm', d.D), r: st('r', 'r', d.D), mua: one('mu', R`\mu`), sda: one('sd', R`\sigma`), rn: st('rn', R`\tilde r`, d.D),
      z: st('z', 'z', d.f || 1), u: st('u', 'u', d.f || 1), f: st('f', 'f', d.D), rr: st('rr', "r'", d.D),
      mub: one('mub', R`\mu'`), sdb: one('sdb', R`\sigma'`), rrn: st('rrn', R`\tilde r'`, d.D),
      mp: (i, n) => ['mp' + nx(d.D, i) + sx(n), R`\langle r\rangle` + sup('', n) + sub(ix(d.D, i))],
      lt: (t, n) => ['L' + t + sx(n), 'L' + sup('', n) + sub(String(t))],
      L: (n) => ['L' + sx(n), 'L' + (n ? '^{(' + n + ')}' : '')],
      y: (t, i) => ['y' + ot(t) + nx(d.nO, i), 'y' + sub(ot(t), ix(d.nO, i))],
      yh: out('yh', R`\hat y`), dO: (t, i, n) => ['dO' + ot(t) + nx(d.nO, i) + sx(n), R`\delta^{\circ` + (n ? '(' + n + ')' : '') + '}' + sub(ot(t), ix(d.nO, i))],
      wo: mat('wo', 'O', d.cat, d.D), w1: mat('w1', '1', d.D, d.f), b1: vec('b1', '1', d.f), w2: mat('w2', '2', d.f, d.D), b2: vec('b2', '2', d.D),
      wu: mat('wu', 'U', d.D, d.nO), bu: vec('bu', 'U', d.nO),
      dL: (tex, n) => R`\frac{\partial ` + o.L(n)[1] + R`}{\partial ` + tex + '}',
      head: (h) => {
        const a = hn(h);
        const pair = (nm, tex) => (i, j, n) => [nm + a + i + '_' + j + sx(n), tex + sup(a, n) + sub(i, j)];
        return {
          q: st('q', 'q', d.dk, a), k: st('k', 'k', d.dk, a), v: st('v', 'v', d.dk, a), h: st('h', 'h', d.dk, a), s: pair('s', 's'), a: pair('al', R`\alpha`),
          wq: mat('wq' + a, 'Q' + a, d.d, d.dk), wk: mat('wk' + a, 'K' + a, d.dm, d.dk), wv: mat('wv' + a, 'V' + a, d.dm, d.dk),
        };
      },
    };
    o.o = s.out === 'id' ? o.yh : out('o', 'o');
    // матрицы и строки целиком
    const big = (L, r, c) => (r * c > 1 ? L : L.toLowerCase());
    const bf = (L, len) => (len > 1 ? R`\mathbf ` + L : L);
    o.W = (key, n) => {
      if (key === 'O') return big('W', d.cat, d.D) + sup('O', n);
      if (key === 'W1') return big('W', d.D, d.f) + sup('1', n);
      if (key === 'W2') return big('W', d.f, d.D) + sup('2', n);
      if (key === 'b1') return bf('b', d.f) + sup('1', n);
      if (key === 'b2') return bf('b', d.D) + sup('2', n);
      if (key === 'U') return big('W', d.D, d.nO) + sup('U', n);
      if (key === 'bU') return bf('b', d.nO) + sup('U', n);
      return big('W', key[0] === 'Q' ? d.d : d.dm, d.dk) + sup(key[0] + (two ? key[1] : ''), n);
    };
    return o;
  }

  /* =================================================================================
   * Граф величин одного шага обучения
   * ================================================================================= */
  function graph(p, net, n) {
    const s = p[KIND];
    const N = names(s);
    const d = N.dm;
    const nodes = [];
    const BY = {};
    const nm = {};
    const pv = n ? n - 1 : null;
    const add = (o) => {
      nodes.push(o);
      BY[o.id] = o;
      nm[o.id] = o.name;
      return o.id;
    };
    const leaf = (id, kind, role, nt, v, o) => add(Object.assign({ id, kind, role, name: nt[0], tex: nt[1], v, fw: null, bar: null }, o));
    /** Вычисляемая: ins — [[id, d(g), dtex, dsrc]]. Повторов входов быть не должно. */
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
    const E = (id) => nm[id];
    const one = (id) => [id, () => 1, '1', '1'];
    /** Σ a·w (+ сдвиг): вход a, вес w. */
    const linear = (id, role, nt, pairs, bias, fw, o) => mid(id, role, nt,
      [].concat(...pairs.map(([a, w]) => [[a, (g) => g[w], X(w), E(w)], [w, (g) => g[a], X(a), E(a)]]), bias ? [one(bias)] : []),
      (g) => pairs.reduce((q, [a, w]) => q + g[a] * g[w], 0) + (bias ? g[bias] : 0),
      pairs.map(([a, w]) => E(a) + '*' + E(w)).concat(bias ? [E(bias)] : []).join(' + '), pairs.map(([a, w]) => X(a) + R`\,` + X(w)).concat(bias ? [X(bias)] : []).join(' + '), fw,
      Object.assign({ pairs: pairs.map(([a, w]) => [w, a]), bias }, o));
    const sum2 = (id, role, nt, a, b, fw, o) => mid(id, role, nt, [one(a), one(b)], (g) => g[a] + g[b], E(a) + ' + ' + E(b), X(a) + ' + ' + X(b), fw, o);

    // ----- параметры
    const pmat = (key, role, nt, fwd, h) => net[key].forEach((row, i) => row.forEach((v, j) => leaf(key + '.' + (i + 1) + '.' + (j + 1), 'param', role, nt(i + 1, j + 1, n), v, { i: i + 1, j: j + 1, h, key, fw: n ? fwd + pv : null })));
    const pvec = (key, role, nt, fwd) => net[key].forEach((v, i) => leaf(key + '.' + (i + 1), 'param', role, nt(i + 1, n), v, { i: i + 1, key, fw: n ? fwd + pv : null }));
    const HD = d.heads.map((_, h) => N.head(h));
    d.heads.forEach((_, h) => {
      const H = HD[h];
      const u = 'up' + (h + 1) + '_';
      pmat('Q' + HN[h], 'wq', H.wq, u, h);
      pmat('K' + HN[h], 'wk', H.wk, u, h);
      pmat('V' + HN[h], 'wv', H.wv, u, h);
    });
    if (s.O) pmat('O', 'wo', N.wo, 'uo_');
    if (s.ffn) {
      pmat('W1', 'w1', N.w1, 'uf_');
      pvec('b1', 'b1', N.b1, 'uf_');
      pmat('W2', 'w2', N.w2, 'uf_');
      pvec('b2', 'b2', N.b2, 'uf_');
    }
    pmat('U', 'wu', N.wu, 'uu_');
    pvec('bU', 'bu', N.bu, 'uu_');

    // ----- данные: X = E + P, память
    const useX = d.cross ? d.rows : [...new Set(d.keys.concat(d.rows))].sort((a, b) => a - b);
    let rk = 0;
    if (s.pos) {
      useX.forEach((t) => J(d.d).forEach((i) => leaf('e.' + t + '.' + i, 'input', 'e', N.e(t, i, 0), s.x[t - 1][i - 1], { t, i })));
      useX.forEach((t) => J(d.d).forEach((i) => leaf('p.' + t + '.' + i, 'input', 'p', N.p(t, i, 0), s.pos[t - 1][i - 1], { t, i })));
      rk++;
      useX.forEach((t) => J(d.d).forEach((i) => sum2('x.' + t + '.' + i, 'x', N.x(t, i, 0), 'e.' + t + '.' + i, 'p.' + t + '.' + i, 'px_0', { t, i, rk, help: 'tpx', data: true })));
    } else useX.forEach((t) => J(d.d).forEach((i) => leaf('x.' + t + '.' + i, 'input', 'x', N.x(t, i, 0), s.x[t - 1][i - 1], { t, i })));
    if (d.cross) d.keys.forEach((t) => J(d.dm).forEach((i) => leaf('c.' + t + '.' + i, 'input', 'c', N.c(t, i, 0), s.mem[t - 1][i - 1], { t, i })));
    d.outs.forEach((t) => J(d.nO).forEach((i) => leaf('y.' + t + '.' + i, 'input', 'y', N.y(t, i), yOf(s, t)[i - 1], { t, i })));

    /** Нормализация строки: вход src(i), выход id.t.i; LayerNorm — μ, σ; RMSNorm — σ (среднее квадратичное). */
    const norm = (id, roles, src, D, t, nMu, nSd, nY, it, fw, extra) => {
      const xs = J(D).map((i) => src(i));
      const ln = s.norm === 'ln';
      const mu = roles[0] + '.' + t;
      const sd = roles[1] + '.' + t;
      const O = Object.assign({ t }, extra);
      rk++;
      if (ln) {
        mid(mu, roles[0], nMu(t, it), xs.map((x) => [x, () => 1 / D, R`\tfrac{1}{${D}}`, '1/' + D]), (g) => seq(xs.map((x) => g[x])) / D,
          '(' + xs.map(E).join(' + ') + ')/' + D, R`\tfrac{1}{${D}}\bigl(` + xs.map(X).join(' + ') + R`\bigr)`, fw, Object.assign({}, O, { rk, guided: true, help: 'tmu', xs, D }));
        rk++;
      }
      const dev = (g, x) => g[x] - (ln ? g[mu] : 0);
      const devS = (x) => (ln ? '(' + E(x) + ' - ' + E(mu) + ')' : E(x));
      // у величины уже есть верхний индекс (номер шага, штрих) — квадрат только через скобки
      const devT = (x) => (ln ? '(' + X(x) + ' - ' + X(mu) + ')' : /[\^']/.test(X(x)) ? '(' + X(x) + ')' : X(x));
      const sT = nSd(t, it)[1];
      const sE = nSd(t, it)[0];
      mid(sd, roles[1], nSd(t, it), xs.map((x) => [x, (g) => dev(g, x) / (D * g[sd]), R`\frac{` + (ln ? X(x) + ' - ' + X(mu) : X(x)) + '}{' + D + R`\,` + sT + '}', devS(x) + '/(' + D + '*' + sE + ')'])
        .concat(ln ? [[mu, (g) => -seq(xs.map((x) => dev(g, x))) / (D * g[sd]), R`-\frac{1}{${D}\,` + sT + R`}\sum_i\bigl(` + X(xs[0]).replace(/1\}$/, 'i}') + ' - ' + X(mu) + R`\bigr)`, '0']] : []),
      (g) => Math.sqrt(seq(xs.map((x) => dev(g, x) ** 2)) / D),
      'sqrt((' + xs.map((x) => devS(x) + '^2').join(' + ') + ')/' + D + ')', R`\sqrt{\tfrac{1}{${D}}\bigl(` + xs.map((x) => devT(x) + '^{2}').join(' + ') + R`\bigr)}`, fw, Object.assign({}, O, { rk, guided: true, help: ln ? 'tsd' : 'trms', xs, D, mu: ln ? mu : null }));
      rk++;
      xs.forEach((x, k) => {
        const me = id + '.' + t + '.' + (k + 1);
        const yt = nY(t, k + 1, it)[1];
        mid(me, id, nY(t, k + 1, it), [[x, (g) => 1 / g[sd], R`\frac{1}{` + sT + '}', '1/' + sE]].concat(ln ? [[mu, (g) => -1 / g[sd], R`-\frac{1}{` + sT + '}', '-1/' + sE]] : [], [[sd, (g) => -g[me] / g[sd], R`-\frac{` + yt + '}{' + sT + '}', '-' + nY(t, k + 1, it)[0] + '/' + sE]]),
          (g) => dev(g, x) / g[sd], devS(x) + '/' + sE, R`\frac{` + (ln ? X(x) + ' - ' + X(mu) : X(x)) + '}{' + sT + '}', fw, Object.assign({}, O, { i: k + 1, rk, help: 'tnm', x, sd, mu: ln ? mu : null }));
      });
    };

    let base = (t, i) => 'x.' + t + '.' + i;
    if (s.norm !== 'none' && s.place === 'pre') {
      const r0 = rk;
      let r1 = rk;
      const src = base;
      useX.forEach((t) => {
        rk = r0;
        norm('xn', ['mux', 'sdx'], (i) => src(t, i), d.d, t, N.mux, N.sdx, N.xn, 0, 'nx_0', { data: true });
        r1 = rk;
      });
      rk = r1;
      base = (t, i) => 'xn.' + t + '.' + i;
    }
    // ----- внимание
    const kv = d.cross ? (t, i) => 'c.' + t + '.' + i : base;
    const sq = Math.sqrt(d.dk);
    rk++;
    const rkA = rk;
    d.heads.forEach((A, h) => {
      const H = HD[h];
      const I = (r, ...a) => r + A + '.' + a.join('.');
      const pk = (h + 1) + '_' + n;
      const proj = (r, W, nt, src, D, ts) => ts.forEach((t) => J(d.dk).forEach((j) => linear(I(r, t, j), r, nt(t, j, n), J(D).map((i) => [src(t, i), W + A + '.' + i + '.' + j]), null, 'p' + pk, { t, i: j, h, rk: rkA, help: 't' + r })));
      proj('q', 'Q', H.q, base, d.d, d.rows);
      proj('k', 'K', H.k, kv, d.dm, d.keys);
      proj('v', 'V', H.v, kv, d.dm, d.keys);
      d.rows.forEach((i) => d.sees(i).forEach((j) => {
        const prs = J(d.dk).map((c) => [I('q', i, c), I('k', j, c)]);
        const dv = (T1) => (d.dk > 1 ? [R`\frac{${T1}}{\sqrt{${d.dk}}}`] : [T1])[0];
        const ds = (e) => (d.dk > 1 ? e + '/sqrt(' + d.dk + ')' : e);
        mid(I('s', i, j), 's', H.s(i, j, n), [].concat(...prs.map(([q, k]) => [[q, (g) => g[k] / sq, dv(X(k)), ds(E(k))], [k, (g) => g[q] / sq, dv(X(q)), ds(E(q))]])),
          (g) => seq(prs.map(([q, k]) => g[q] * g[k])) / sq, ds(d.dk > 1 ? '(' + prs.map(([q, k]) => E(q) + '*' + E(k)).join(' + ') + ')' : E(prs[0][0]) + '*' + E(prs[0][1])),
          dv(prs.map(([q, k]) => X(q) + R`\,` + X(k)).join(' + ')), 's' + pk, { t: i, i, j, h, rk: rkA + 1, help: 'ts', prs });
      }));
      d.rows.forEach((i) => {
        const js = d.sees(i);
        const ss = js.map((j) => I('s', i, j));
        const as = js.map((j) => I('a', i, j));
        js.forEach((j, q) => {
          const me = as[q];
          mid(me, 'a', H.a(i, j, n), js.map((k, c) => [ss[c], (g) => g[me] * ((c === q ? 1 : 0) - g[as[c]]), c === q ? H.a(i, j, n)[1] + R`\bigl(1 - ` + H.a(i, j, n)[1] + R`\bigr)` : '-' + H.a(i, j, n)[1] + R`\,` + H.a(i, k, n)[1],
            c === q ? H.a(i, j, n)[0] + '*(1 - ' + H.a(i, j, n)[0] + ')' : '-' + H.a(i, j, n)[0] + '*' + H.a(i, k, n)[0]]),
          (g) => {
            const m = Math.max(...ss.map((x) => g[x]));
            return Math.exp(g[ss[q]] - m) / seq(ss.map((x) => Math.exp(g[x] - m)));
          },
          js.length > 1 ? 'exp(' + E(ss[q]) + ')/(' + ss.map((x) => 'exp(' + E(x) + ')').join(' + ') + ')' : '1',
          js.length > 1 ? R`\frac{e^{` + X(ss[q]) + '}}{' + ss.map((x) => 'e^{' + X(x) + '}').join(' + ') + '}' : R`\frac{e^{` + X(ss[q]) + '}}{e^{' + X(ss[q]) + '}}', 'a' + pk, { t: i, i, j, h, rk: rkA + 2, help: 'ta', ss, as });
        });
      });
      d.rows.forEach((i) => J(d.dk).forEach((c) => {
        const prs = d.sees(i).map((j) => [I('a', i, j), I('v', j, c)]);
        mid(I('h', i, c), 'h', H.h(i, c, n), [].concat(...prs.map(([a, v]) => [[a, (g) => g[v], X(v), E(v)], [v, (g) => g[a], X(a), E(a)]])), (g) => seq(prs.map(([a, v]) => g[a] * g[v])),
          prs.map(([a, v]) => E(a) + '*' + E(v)).join(' + '), prs.map(([a, v]) => X(a) + R`\,` + X(v)).join(' + '), 'h' + pk, { t: i, i: c, h, rk: rkA + 3, help: 'th', prs });
      }));
    });
    rk = rkA + 3;
    const cat = (t, i) => 'h' + HN[Math.floor((i - 1) / d.dk)] + '.' + t + '.' + (((i - 1) % d.dk) + 1);
    let cur = cat;
    if (s.O) {
      rk++;
      d.rows.forEach((t) => J(d.D).forEach((j) => linear('m.' + t + '.' + j, 'm', N.m(t, j, n), J(d.cat).map((i) => [cat(t, i), 'O.' + i + '.' + j]), null, 'mo_' + n, { t, i: j, rk, help: 'tm' })));
      cur = (t, i) => 'm.' + t + '.' + i;
    }
    const each = (f) => {
      const r0 = rk;
      let r1 = rk;
      d.rows.forEach((t) => {
        rk = r0;
        f(t);
        r1 = rk;
      });
      rk = r1;
    };
    if (s.res) {
      rk++;
      const src = cur;
      d.rows.forEach((t) => J(d.D).forEach((i) => sum2('r.' + t + '.' + i, 'r', N.r(t, i, n), 'x.' + t + '.' + i, src(t, i), 'ra_' + n, { t, i, rk, help: 'tr' })));
      cur = (t, i) => 'r.' + t + '.' + i;
    }
    let ffIn = cur;
    if (s.norm !== 'none' && (s.place === 'post' || s.ffn)) {
      const src = cur;
      each((t) => norm('rn', ['mua', 'sda'], (i) => src(t, i), d.D, t, N.mua, N.sda, N.rn, n, 'na_' + n));
      ffIn = (t, i) => 'rn.' + t + '.' + i;
      if (s.place === 'post') cur = ffIn;
    }
    if (s.ffn) {
      const inn = ffIn;
      const act = s.ffn.act;
      rk++;
      d.rows.forEach((t) => J(d.f).forEach((k) => linear('z.' + t + '.' + k, 'z', N.z(t, k, n), J(d.D).map((i) => [inn(t, i), 'W1.' + i + '.' + k]), 'b1.' + k, 'fa_' + n, { t, i: k, rk, guided: true, help: 'tz' })));
      rk++;
      d.rows.forEach((t) => J(d.f).forEach((k) => {
        const z = 'z.' + t + '.' + k;
        const zE = E(z);
        const zT = X(z);
        const c = act === 'gelu' ? '1.702*' : '';
        const cT = act === 'gelu' ? R`c\,` : '';
        const A = act === 'relu' ? [(g) => (g[z] > 0 ? zE : '0'), R`\max(0,\ ${zT})`, (g) => (g[z] > 0 ? '1' : '0'), R`[\,${zT} > 0\,]`]
          : [() => zE + '*sigma(' + c + zE + ')', zT + R`\,\sigma(` + cT + zT + ')', () => 'sigma(' + c + zE + ') + ' + c + zE + '*sigma(' + c + zE + ')*(1 - sigma(' + c + zE + '))', R`\sigma(` + cT + zT + ') + ' + cT + zT + R`\,\sigma(` + cT + zT + R`)\bigl(1 - \sigma(` + cT + zT + R`)\bigr)`];
        mid('u.' + t + '.' + k, 'u', N.u(t, k, n), [[z, (g) => ACTD[act](g[z]), A[3], A[2]]], (g) => ACTF[act](g[z]), A[0], A[1], 'fa_' + n, { t, i: k, rk, act, help: 'tu' });
      }));
      rk++;
      d.rows.forEach((t) => J(d.D).forEach((i) => linear('f.' + t + '.' + i, 'f', N.f(t, i, n), J(d.f).map((k) => ['u.' + t + '.' + k, 'W2.' + k + '.' + i]), 'b2.' + i, 'fb_' + n, { t, i, rk, help: 'tf' })));
      const old = cur;
      cur = (t, i) => 'f.' + t + '.' + i;
      if (s.res) {
        rk++;
        d.rows.forEach((t) => J(d.D).forEach((i) => sum2('rr.' + t + '.' + i, 'rr', N.rr(t, i, n), old(t, i), 'f.' + t + '.' + i, 'rb_' + n, { t, i, rk, help: 'trr' })));
        cur = (t, i) => 'rr.' + t + '.' + i;
      }
      if (s.norm !== 'none' && s.place === 'post') {
        const src = cur;
        each((t) => norm('rrn', ['mub', 'sdb'], (i) => src(t, i), d.D, t, N.mub, N.sdb, N.rrn, n, 'nb_' + n));
        cur = (t, i) => 'rrn.' + t + '.' + i;
      }
    }
    const fin = cur;
    let read = fin;
    if (d.mean) {
      rk++;
      J(d.D).forEach((i) => {
        const xs = d.rows.map((t) => fin(t, i));
        mid('mp.' + i, 'mp', N.mp(i, n), xs.map((x) => [x, () => 1 / d.T, R`\tfrac{1}{${d.T}}`, '1/' + d.T]), (g) => seq(xs.map((x) => g[x])) / d.T, '(' + xs.map(E).join(' + ') + ')/' + d.T, R`\tfrac{1}{${d.T}}\bigl(` + xs.map(X).join(' + ') + R`\bigr)`, 'fo_' + n, { i, rk, help: 'tmp' });
      });
      read = (t, i) => 'mp.' + i;
    }
    // ----- ответ и потери
    const lin = s.out === 'id';
    const oid = (t, i) => (lin ? 'yh.' : 'o.') + t + '.' + i;
    rk++;
    d.outs.forEach((t) => J(d.nO).forEach((i) => linear(oid(t, i), lin ? 'yh' : 'o', N.o(t, i, n), J(d.D).map((c) => [read(t, c), 'U.' + c + '.' + i]), 'bU.' + i, 'fo_' + n, { t, i, rk, help: 'to' })));
    const softs = [];
    if (!lin) {
      rk++;
      d.outs.forEach((t) => {
        const os = J(d.nO).map((i) => oid(t, i));
        const ys = J(d.nO).map((i) => 'yh.' + t + '.' + i);
        if (s.out === 'softmax') softs.push(os);
        J(d.nO).forEach((i) => {
          const me = ys[i - 1];
          const [aE, aT] = N.yh(t, i, n);
          if (s.out === 'softmax') {
            mid(me, 'yh', [aE, aT], os.map((o, k) => [o, (g) => g[me] * ((k === i - 1 ? 1 : 0) - g[ys[k]]), k === i - 1 ? aT + '(1 - ' + aT + ')' : '-' + aT + R`\,` + N.yh(t, k + 1, n)[1], '0']), (g) => {
              const m = Math.max(...os.map((o) => g[o]));
              return Math.exp(g[os[i - 1]] - m) / seq(os.map((o) => Math.exp(g[o] - m)));
            }, 'exp(' + E(os[i - 1]) + ')/(' + os.map((o) => 'exp(' + E(o) + ')').join(' + ') + ')', R`\frac{e^{` + X(os[i - 1]) + '}}{' + os.map((o) => 'e^{' + X(o) + '}').join(' + ') + '}', 'fo_' + n, { t, i, rk, act: 'softmax', help: 'tyh' });
          } else mid(me, 'yh', [aE, aT], [[os[i - 1], (g) => g[me] * (1 - g[me]), aT + '(1 - ' + aT + ')', '0']], (g) => sigm(g[os[i - 1]]), 'sigma(' + E(os[i - 1]) + ')', R`\sigma(` + X(os[i - 1]) + ')', 'fo_' + n, { t, i, rk, act: 'sig', help: 'tyh' });
        });
      });
    }
    rk++;
    const lts = [];
    const outs = [];
    const ysAll = [];
    d.outs.forEach((t) => {
      const yh = J(d.nO).map((i) => 'yh.' + t + '.' + i);
      const y = J(d.nO).map((i) => 'y.' + t + '.' + i);
      outs.push(...yh);
      ysAll.push(...y);
      const ins = [].concat(...yh.map((h, k) => {
        const q = y[k];
        const hT = X(h);
        const yT = X(q);
        if (s.loss === 'bce') return [[h, (g) => (g[h] - g[q]) / (g[h] * (1 - g[h])), R`\frac{${hT} - ${yT}}{${hT}(1 - ${hT})}`, '0'], [q, (g) => Math.log((1 - g[h]) / g[h]), R`\ln\frac{1 - ${hT}}{${hT}}`, '0']];
        if (s.loss === 'ce') return [[h, (g) => -g[q] / g[h], R`-\frac{${yT}}{${hT}}`, '0'], [q, (g) => -Math.log(g[h]), R`-\ln ${hT}`, '0']];
        return [[h, (g) => g[h] - g[q], hT + ' - ' + yT, '0'], [q, (g) => g[q] - g[h], '-(' + hT + ' - ' + yT + ')', '0']];
      }));
      let src;
      let tex;
      if (s.loss === 'mse') {
        src = '1/2*(' + yh.map((h, k) => '(' + E(h) + ' - ' + E(y[k]) + ')^2').join(' + ') + ')';
        tex = d.nO > 1 ? R`\tfrac12\bigl(` + yh.map((h, k) => '(' + X(h) + ' - ' + X(y[k]) + ')^{2}').join(' + ') + R`\bigr)` : R`\tfrac12(` + X(yh[0]) + ' - ' + X(y[0]) + ')^{2}';
      } else if (s.loss === 'bce') {
        src = '-(' + yh.map((h, k) => E(y[k]) + '*ln(' + E(h) + ') + (1 - ' + E(y[k]) + ')*ln(1 - ' + E(h) + ')').join(' + ') + ')';
        tex = R`-\bigl(` + yh.map((h, k) => X(y[k]) + R`\ln ` + X(h) + ' + (1 - ' + X(y[k]) + R`)\ln(1 - ` + X(h) + ')').join(' + ') + R`\bigr)`;
      } else {
        src = '-(' + yh.map((h, k) => E(y[k]) + '*ln(' + E(h) + ')').join(' + ') + ')';
        tex = R`-\bigl(` + yh.map((h, k) => X(y[k]) + R`\ln ` + X(h)).join(' + ') + R`\bigr)`;
      }
      const id = d.all ? 'Lt.' + t : 'L';
      mid(id, d.all ? 'Lt' : 'L', d.all ? N.lt(t, n) : N.L(n), ins, (g) => lossOf(s.loss, yh.map((h) => g[h]), y.map((q) => g[q])), src, tex, 'loss_' + n, { t, rk, help: d.all ? 'tlt' : 'tl', kind: d.all ? 'mid' : 'out', yh, y });
      if (d.all) lts.push(id);
    });
    if (d.all) {
      rk++;
      mid('L', 'L', N.L(n), lts.map(one), (g) => seq(lts.map((q) => g[q])), lts.map(E).join(' + '), lts.map(X).join(' + '), 'loss_' + n, { rk, help: 'tl', kind: 'out' });
    }
    return finish({ p, t: n, N, dm: d, s, net, lin, nodes, BY, outs, ys: ysAll, lts, softs, loss: s.loss, fin, read, cat, oid });
  }

  /** Имена градиентов, шаги обратного прохода, значения и накопленные. */
  const BSTEP = { o: 'do', yh: 'do', mp: 'by', rr: 'br', rrn: 'bz', mub: 'bz', sdb: 'bz', f: 'br', z: 'bu', u: 'bu', rn: 'bn', mua: 'bn', sda: 'bn', r: 'bm', m: 'bm', wu: 'gu', bu: 'gu', w1: 'gf', b1: 'gf', w2: 'gf', b2: 'gf', wo: 'go' };
  /** Погрешность double вместо нуля (10⁻¹⁷) — это ноль. */
  const tidy = (v) => (Math.abs(v) < 1e-14 ? 0 : v);
  function finish(M) {
    const { nodes, BY, s, dm: d, N, t: n } = M;
    M.ids = nodes.map((x) => x.id);
    M.anc = {};
    M.g = {};
    nodes.forEach((x) => {
      M.g[x.id] = x.in ? tidy(x.f(M.g)) : x.v;
      x.v = M.g[x.id];
      if (typeof x.src === 'function') x.src = x.src(M.g);
      Object.keys(x.dsrc || {}).forEach((k) => {
        if (typeof x.dsrc[k] === 'function') x.dsrc[k] = x.dsrc[k](M.g);
      });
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
    // псевдоним: единственный потребитель с производной 1 — градиент тот же, отдельного поля нет
    const alias = (id) => {
      const u = uses[id] || [];
      const x = BY[id];
      if (x.kind !== 'mid' || u.length !== 1 || BY[u[0]].dtex[id] !== '1' || ['o', 'yh', 'Lt'].includes(x.role)) return id;
      return alias(u[0]);
    };
    const suf = (h) => (h == null ? '' : String(h + 1));
    M.gName = (id0) => {
      const x = BY[alias(id0)];
      if (x.role === 'o' || (M.lin && x.role === 'yh')) return N.dO(x.t, x.i, n);
      return ['g' + x.name, N.dL(x.tex.replace('\\,(' + n + ')', '').replace('^{(' + n + ')}', ''), n)];
    };
    nodes.forEach((x) => {
      x.al = alias(x.id);
      if (x.role === 'L') return void (x.bar = null);
      if (x.role === 'Lt') x.bar = 'loss_' + n;
      else if (x.role === 'y' || (x.role === 'yh' && !M.lin)) x.bar = 'do_' + n;
      else if (x.data || x.kind === 'input') x.bar = null;
      else if (['q', 'k', 'v'].includes(x.role)) x.bar = 'bq' + suf(x.h) + '_' + n;
      else if (x.role === 's') x.bar = 'bs' + suf(x.h) + '_' + n;
      else if (x.role === 'a') x.bar = 'bs' + suf(x.h) + '_' + n;
      else if (['wq', 'wk', 'wv'].includes(x.role)) x.bar = 'gp' + suf(x.h) + '_' + n;
      else x.bar = (BSTEP[x.role] || 'bm') + '_' + n;
    });
    // величины-псевдонимы открываются вместе со своим оригиналом; данные — после градиентов весов внимания
    nodes.forEach((x) => {
      if (x.al !== x.id) x.bar = BY[x.al].bar;
      else if (x.role === 'h') x.bar = (s.O ? 'bh' : 'bm') + '_' + n;
      if ((x.data || x.kind === 'input') && x.role !== 'y') x.bar = 'gp' + d.nH + '_' + n;
    });
    M.stages = () => stages(M);
    return M;
  }
  /** Шаги обратного прохода «Что по чему»: слои графа от потерь к данным, параметры — сразу после своего слоя. */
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
  /** Шаг спуска: θ + (−η ∂L/∂θ). */
  function stepNet(net, M, eta) {
    const nx = clone(net);
    M.nodes.forEach((x) => {
      if (x.kind !== 'param') return;
      const g = M.bar[x.id];
      if (x.j) nx[x.key][x.i - 1][x.j - 1] += -eta * g;
      else nx[x.key][x.i - 1] += -eta * g;
    });
    return nx;
  }
  /** Итерации обучения: [M_0 … M_U] — графы величин. */
  const RUNS = typeof WeakMap === 'function' ? new WeakMap() : null;
  function runOf(p, U) {
    const s = p[KIND];
    let it = RUNS && RUNS.get(s);
    if (!it) {
      it = [];
      if (RUNS) RUNS.set(s, it);
    }
    while (it.length <= U) {
      const n = it.length;
      const net = n ? stepNet(it[n - 1].net, it[n - 1], s.eta) : netOf(s);
      it.push(graph(p, net, n));
    }
    return it;
  }
  const modelOf = (p, n = 0) => runOf(p, n)[n];
  /** Потери при заданных параметрах — для проверки сдвигом. */
  const lossAt = (s, net) => graph({ kind: KIND, [KIND]: s }, net, 0).g.L;

  /* =================================================================================
   * Лента: шаги решения и поля — из графа
   * ================================================================================= */
  /** Подставить вместо имён промежуточных величин «Подробно» их записи (для режима «Кратко»). */
  function expand(src, map) {
    let e = src;
    for (let k = 0; k < 6; k++) {
      const q = e.replace(/[A-Za-z][A-Za-z0-9_]*/g, (w) => (map[w] ? '(' + map[w] + ')' : w));
      if (q === e) break;
      e = q;
    }
    return e;
  }
  /** Вклады стрелок в ∂L/∂x: [{c, src, tex, v}]. */
  function gradTerms(M, id) {
    return M.uses[id].map((c) => {
      const C = M.BY[c];
      const [gE, gT] = M.gName(c);
      const ds = C.dsrc[id];
      const dt = C.dtex[id];
      const v = M.bar[c] * C.d[id](M.g);
      if (ds === '0') return { c, src: null, tex: null, v };
      if (ds === '1') return { c, src: gE, tex: gT, v };
      const neg = ds[0] === '-' && !/[ ]/.test(ds);
      const body = neg ? '(' + ds + ')' : / [+-] /.test(ds) ? '(' + ds + ')' : ds;
      const sm = (() => {
        let q = 0;
        for (let i = 0; i < dt.length; i++) {
          if ('({['.includes(dt[i])) q++;
          else if (')}]'.includes(dt[i])) q--;
          else if ((dt[i] === '+' || dt[i] === '-') && !q) return true;
        }
        return false;
      })();
      return { c, src: gE + '*' + body, tex: gT + R`\,` + (sm ? R`\bigl(` + dt + R`\bigr)` : dt), v };
    });
  }
  const joinT = (a) => a.join(' + ');

  function build(p, D, U, K) {
    const s = p[KIND];
    const d = dims(s);
    const it = runOf(p, U);
    const N = it[0].N;
    D.it = it;
    D.N = N;
    const { Q, giv } = K;
    const near0 = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
    const keep = (list, v) => list.filter((q) => K.finite(q.v) && !near0(q.v, v));
    it[0].nodes.forEach((x) => !x.in && x.kind === 'input' && D.given.push(giv(x.name, x.tex, x.v)));
    it[0].nodes.forEach((x) => x.kind === 'param' && D.given.push(giv(x.name, x.tex, x.v)));
    D.given.push(giv('eta', '\\eta', s.eta));
    const S0 = s.steps;
    const isCond = (key, n) => {
      const back = /^(do|by|b[a-z]|g[a-z])/.test(key) && !/^(px)/.test(key);
      const upd = /^u/.test(key);
      return upd ? n < S0 : back ? n < S0 || (S0 === 0 && n === 0) : n <= S0;
    };
    for (let n = 0; n <= U; n++) {
      const M = it[n];
      const { BY, g, bar, nodes } = M;
      const V = (id) => g[id];
      const guidedMap = {};
      nodes.forEach((x) => {
        if (x.in && x.guided) guidedMap[x.name] = x.src;
      });
      const free = (src) => expand(src, guidedMap);
      const step = (key, type, fields, extra) => {
        if (!fields.length) return;
        const k = key + '_' + n;
        D.steps.push(Object.assign({ key: k, type: 'tf.' + type, t: n, title: (L) => L.tf[type](n, extra && extra.h != null && d.nH > 1 ? HN[extra.h] : '', d), fields, extra: !isCond(key, n) }, extra || {}));
      };
      const fwd = (key) => nodes.filter((x) => x.in && x.fw === key + '_' + n);
      const fld = (x, o) => {
        const src = x.src;
        const fr = free(src);
        return Q(x.name, x.tex, x.v, Object.assign({ role: 'n', help: x.help, src, srcFree: fr, tex: x.ss && x.ss.length === 1 ? '1' : x.ftex, texFree: x.ss && x.ss.length === 1 ? '1' : x.ftex, guided: x.guided || undefined, node: x.id, at: { t: x.t, i: x.i, h: x.h }, wrongs: keep(wrongFw(M, x), x.v) }, o || {}));
      };
      const type0 = (key, type, extra) => step(key, type, fwd(key).map((x) => fld(x)), extra);
      // ----- A. прямой проход
      if (n === 0) {
        type0('px', 'px', { stage: 'x' });
        type0('nx', 'nx', { stage: 'x' });
      }
      d.heads.forEach((_, h) => {
        const q = h + 1;
        type0('p' + q, 'qkv', { h, stage: 'qkv' });
        type0('s' + q, 'score', { h, stage: 's' });
        type0('a' + q, 'attn', { h, stage: 'a' });
        type0('h' + q, 'head', { h, stage: 'h' });
      });
      type0('mo', 'mix', { stage: 'm' });
      type0('ra', 'resA', { stage: 'r' });
      type0('na', 'normA', { stage: 'rn' });
      type0('fa', 'ffn1', { stage: 'u' });
      type0('fb', 'ffn2', { stage: 'f' });
      type0('rb', 'resB', { stage: 'rr' });
      type0('nb', 'normB', { stage: 'rrn' });
      type0('fo', 'out', { stage: 'o' });
      // ----- B. потери
      const lf = [];
      if (s.loss === 'mse') {
        d.outs.forEach((t) => J(d.nO).forEach((i) => {
          const h = BY['yh.' + t + '.' + i];
          const y = BY['y.' + t + '.' + i];
          const v = h.v - y.v;
          const nmE = h.name.replace(/^yh/, 'er');
          guidedMap[nmE] = h.name + ' - ' + y.name;
          lf.push(Q(nmE, h.tex + ' - ' + y.tex, v, { role: 'err', help: 'err', guided: true, src: h.name + ' - ' + y.name, tex: h.tex + ' - ' + y.tex, wrongs: keep([{ v: -v, why: 'order' }], v), at: { t, i } }));
        }));
      }
      fwd('loss').forEach((x) => {
        const o = {};
        if (s.loss === 'mse' && x.yh) {
          o.src = '1/2*(' + x.yh.map((h) => BY[h].name.replace(/^yh/, 'er') + '^2').join(' + ') + ')';
          o.srcFree = x.src;
        }
        lf.push(fld(x, o));
      });
      step('loss', 'loss', lf, { stage: 'L' });
      if (n === U && !(S0 === 0 && n === 0)) break;
      // ----- C. обратный проход
      /** Поле градиента: сумма по стрелкам. */
      const gfld = (id, o = {}) => {
        const x = BY[id];
        const tm = gradTerms(M, id).filter((q) => q.src);
        const [nmG, texG] = M.gName(id);
        const src = o.src || joinT(tm.map((q) => q.src));
        const tex = o.tex || joinT(tm.map((q) => q.tex));
        if (o.guided) guidedMap[nmG] = src;
        return Q(nmG, texG, bar[id], { role: x.kind === 'param' ? 'gw' : 'back', help: o.help, guided: o.guided, src, srcFree: free(src), tex, texFree: tex, node: id, grad: true, at: { t: x.t, i: x.i, h: x.h }, wrongs: keep(wrongBw(M, x, tm), bar[id]) });
      };
      const own = (f) => nodes.filter((x) => f(x) && x.al === x.id && M.uses[x.id]).map((x) => x.id);
      const roles = (...rs) => own((x) => rs.includes(x.role) && !x.data && x.kind !== 'input');
      // δ° выхода
      step('do', 'dout', d.outs.flatMap((t) => J(d.nO).map((i) => {
        const h = BY['yh.' + t + '.' + i];
        const y = BY['y.' + t + '.' + i];
        const v = bar[M.oid(t, i)];
        const [nmG, texG] = N.dO(t, i, n);
        return Q(nmG, texG, v, { role: 'delta', help: 'tdo', src: h.name + ' - ' + y.name, tex: h.tex + ' - ' + y.tex, node: M.oid(t, i), grad: true, at: { t, i }, wrongs: keep([{ v: -v, why: 'order' }, { v: s.loss === 'ce' && y.v ? h.v : NaN, why: 'pMinus' }], v) });
      })), { stage: 'o' });
      step('gu', 'gradU', roles('wu', 'bu').map((id) => gfld(id, { help: BY[id].role === 'wu' ? 'tgw' : 'tgb' })), { stage: 'pu' });
      const nrm = (rs) => own((x) => x.role === rs[0]).map((id) => gfld(id, { help: 'tgback' })).concat(own((x) => x.role === rs[1]).map((id) => gfld(id, { guided: true, help: 'tgsd' })), own((x) => x.role === rs[2]).map((id) => gfld(id, { guided: true, help: 'tgmu', src: joinT(gradTerms(M, id).filter((q) => q.src).map((q) => q.src)) })));
      if (d.mean) step('by', 'backMean', roles('mp').map((id) => gfld(id, { help: 'tgback' })), { stage: 'rr' });
      if (s.ffn) {
        step('bz', 'backNormB', nrm(['rrn', 'sdb', 'mub']), { stage: 'rrn' });
        step('br', 'backResB', roles('rr', 'f').map((id) => gfld(id, { help: 'tgback' })), { stage: 'rr' });
        step('bu', 'backFfn', roles('u').map((id) => gfld(id, { guided: true, help: 'tgu' })).concat(roles('z').map((id) => gfld(id, { help: 'tgz' }))), { stage: 'u' });
        step('gf', 'gradF', roles('w1', 'b1', 'w2', 'b2').map((id) => gfld(id, { help: BY[id].role[0] === 'w' ? 'tgw' : 'tgb' })), { stage: 'pf' });
      }
      step('bn', 'backNormA', nrm(['rn', 'sda', 'mua']), { stage: 'rn' });
      const mm = roles('r', 'm').concat(s.O ? [] : roles('h'));
      step('bm', 'backResA', mm.map((id) => gfld(id, { help: 'tgskip' })), { stage: 'r' });
      if (s.O) {
        step('go', 'gradO', roles('wo').map((id) => gfld(id, { help: 'tgw' })), { stage: 'po' });
        step('bh', 'backMix', roles('h').map((id) => gfld(id, { help: 'tgback' })), { stage: 'h' });
      }
      d.heads.forEach((A, h) => {
        const inH = (r) => own((x) => x.role === r && x.h === h);
        const q = h + 1;
        const fs = [];
        inH('a').forEach((id) => fs.push(gfld(id, { guided: true, help: 'tga' })));
        d.rows.forEach((i) => {
          const js = d.sees(i);
          const as = js.map((j) => 'a' + A + '.' + i + '.' + j);
          const mv = seq(as.map((a) => g[a] * bar[a]));
          const mN = 'gm' + N.hn(h) + i + N.sx(n);
          const mT = R`\overline{g}` + N.sup(N.hn(h), n) + N.sub(String(i));
          const gA = as.map((a) => M.gName(a));
          const mS = joinT(as.map((a, c) => BY[a].name + '*' + gA[c][0]));
          if (js.length > 1) {
            guidedMap[mN] = mS;
            fs.push(Q(mN, mT, mv, { role: 'mean', help: 'tgm', guided: true, src: mS, tex: joinT(as.map((a, c) => BY[a].tex + R`\,` + gA[c][1])), wrongs: keep([{ v: seq(as.map((a) => bar[a])) / as.length, why: 'tfMeanG' }], mv), at: { t: i, h } }));
          }
          js.forEach((j, c) => {
            const id = 's' + A + '.' + i + '.' + j;
            const a = BY[as[c]];
            const ga = bar[a.id];
            const src = js.length > 1 ? a.name + '*(' + gA[c][0] + ' - ' + mN + ')' : '0';
            const tex = js.length > 1 ? a.tex + R`\,\Bigl(` + gA[c][1] + ' - ' + mT + R`\Bigr)` : '0';
            const v = bar[id];
            const [gn, gt] = M.gName(id);
            fs.push(Q(gn, gt, v, { role: 'back', help: 'tgs', src, srcFree: free(src), tex, node: id, grad: true, at: { t: i, i: j, h }, wrongs: keep([{ v: a.v * (1 - a.v) * ga, why: 'tfDiag' }, { v: ga - mv, why: 'tfNoA' }, { v: ga, why: 'tfSkipSoft' }], v) }));
          });
        });
        step('bs' + q, 'backSoft', fs, { h, stage: 's' });
        step('bq' + q, 'backQkv', ['q', 'k', 'v'].flatMap(inH).map((id) => gfld(id, { help: 'tg' + BY[id].role })), { h, stage: 'qkv' });
        step('gp' + q, 'gradP', ['wq', 'wk', 'wv'].flatMap(inH).map((id) => gfld(id, { help: 'tgp' })), { h, stage: 'ph' });
      });
      if (n === U) break;
      // ----- D. обновление
      const nx = it[n + 1].BY;
      const up = (f) => nodes.filter((x) => x.kind === 'param' && f(x)).map((x) => {
        const y = nx[x.id];
        const [gE, gT] = M.gName(x.id);
        return Q(y.name, y.tex, y.v, {
          role: 'new', help: 'newAll', src: x.name + ' + (-eta*' + gE + ')', tex: x.tex + R` + \bigl(-\eta\,` + gT + R`\bigr)`, node: x.id, at: { i: x.i, j: x.j, h: x.h },
          wrongs: keep([{ v: x.v + s.eta * bar[x.id], why: 'upHill' }, { v: x.v - bar[x.id], why: 'noEta' }, { v: -s.eta * bar[x.id], why: 'shiftOnly' }], y.v),
        });
      });
      step('uu', 'updU', up((x) => x.key === 'U' || x.key === 'bU'), { stage: 'pu' });
      if (s.ffn) step('uf', 'updF', up((x) => ['W1', 'b1', 'W2', 'b2'].includes(x.key)), { stage: 'pf' });
      if (s.O) step('uo', 'updO', up((x) => x.key === 'O'), { stage: 'po' });
      d.heads.forEach((_, h) => step('up' + (h + 1), 'updP', up((x) => x.h === h), { h, stage: 'ph' }));
    }
  }

  /* ----------------------------- узнаваемые ошибки ----------------------------- */
  function wrongFw(M, x) {
    const { g, BY, s, dm: d, net } = M;
    const v = x.v;
    const A = x.h != null ? HN[x.h] : '';
    const w = [];
    const at = (id) => (BY[id] ? g[id] : NaN);
    switch (x.role) {
      case 'q': case 'k': case 'v': {
        const M0 = net[x.role.toUpperCase() + A];
        const xs = x.pairs.map(([, a]) => g[a]);
        if (M0.length === M0[0].length && M0.length > 1) w.push({ v: seq(xs.map((q, i) => q * M0[x.i - 1][i])), why: 'tfRowCol' });
        const oth = { q: ['K'], k: ['Q'], v: ['K', 'Q'] }[x.role];
        oth.forEach((o) => net[o + A].length === xs.length && w.push({ v: seq(xs.map((q, i) => q * net[o + A][i][x.i - 1])), why: 'tfWrongW' }));
        if (d.cross && x.role !== 'q' && d.dm === d.d && s.x[x.t - 1]) w.push({ v: seq(s.x[x.t - 1].map((q, i) => q * M0[i][x.i - 1])), why: 'tfCrossX' });
        if (s.pos && x.role !== 'v' && !d.cross) w.push({ v: seq(s.x[x.t - 1].map((q, i) => q * M0[i][x.i - 1])), why: 'tfNoPos' });
        break;
      }
      case 'x': w.push({ v: at('e.' + x.t + '.' + x.i), why: 'tfNoPos' }, { v: at('e.' + x.t + '.' + x.i) * at('p.' + x.t + '.' + x.i), why: 'tfPosMul' }); break;
      case 's': {
        const dt = seq(x.prs.map(([q, k]) => g[q] * g[k]));
        w.push({ v: d.dk > 1 ? dt : NaN, why: 'tfNoScale' }, { v: d.dk > 1 ? dt / d.dk : NaN, why: 'tfDk' });
        w.push({ v: seq(J(d.dk).map((c) => at('q' + A + '.' + x.j + '.' + c) * at('k' + A + '.' + x.i + '.' + c))) / Math.sqrt(d.dk), why: 'tfSwap' });
        w.push({ v: seq(J(d.dk).map((c) => at('q' + A + '.' + x.i + '.' + c) * at('v' + A + '.' + x.j + '.' + c))) / Math.sqrt(d.dk), why: 'tfQV' });
        break;
      }
      case 'a': {
        const ss = x.ss.map((q) => g[q]);
        if (s.mask === 'causal' && x.ss.length < d.S && d.all | d.mean) {
          const full = J(d.S).map((j) => seq(J(d.dk).map((c) => at('q' + A + '.' + x.i + '.' + c) * at('k' + A + '.' + j + '.' + c))) / Math.sqrt(d.dk));
          w.push({ v: Math.exp(g[x.ss[x.as.indexOf(x.id)]]) / seq(full.map(Math.exp)), why: 'tfMask' });
        }
        const col = d.rows.filter((i) => d.sees(i).includes(x.j)).map((i) => at('s' + A + '.' + i + '.' + x.j));
        const me = g['s' + A + '.' + x.i + '.' + x.j];
        if (col.length > 1) w.push({ v: Math.exp(me) / seq(col.map(Math.exp)), why: 'tfCol' });
        if (ss.length > 1) w.push({ v: me / seq(ss), why: 'tfLin' }, { v: me, why: 'noAct' }, { v: Math.exp(me), why: 'tfNoSum' });
        break;
      }
      case 'h': {
        const js = d.sees(x.t);
        w.push({ v: seq(js.map((j) => at('v' + A + '.' + j + '.' + x.i))) / js.length, why: 'tfMean' }, { v: seq(js.map((j) => at('a' + A + '.' + x.t + '.' + j) * at('k' + A + '.' + j + '.' + x.i))), why: 'tfHK' },
          { v: seq(js.map((j) => at('s' + A + '.' + x.t + '.' + j) * at('v' + A + '.' + j + '.' + x.i))), why: 'tfHS' });
        break;
      }
      case 'm': {
        const hs = x.pairs.map(([, a]) => g[a]);
        if (d.nH > 1) w.push({ v: seq(hs.slice(0, d.dk).map((q, i) => q * net.O[i][x.i - 1])), why: 'tfOneHead' });
        if (d.cat === d.D && d.D > 1) w.push({ v: seq(hs.map((q, i) => q * net.O[x.i - 1][i])), why: 'tfRowCol' });
        break;
      }
      case 'r': case 'rr': w.push({ v: g[x.in[1]], why: 'tfNoRes' }); break;
      case 'mux': case 'mua': case 'mub': w.push({ v: v * x.D, why: 'tfNoMean' }); break;
      case 'sdx': case 'sda': case 'sdb': w.push({ v: v * v, why: 'tfVar' }, { v: v * Math.sqrt(x.D / (x.D - 1)), why: 'tfBessel' }, { v: v * Math.sqrt(x.D), why: 'tfRmsN' }, { v: x.mu ? Math.sqrt(seq(x.xs.map((q) => g[q] ** 2)) / x.D) : NaN, why: 'tfNoMu' }); break;
      case 'xn': case 'rn': case 'rrn': w.push({ v: x.mu ? g[x.x] - g[x.mu] : g[x.x], why: 'tfNoSd' }, { v: x.mu ? g[x.x] / g[x.sd] : NaN, why: 'tfNoMu' }); break;
      case 'z': w.push({ v: v - g[x.bias], why: 'noBias' }); break;
      case 'u': w.push({ v: g[x.in[0]], why: 'noAct' }, { v: s.ffn.act === 'relu' ? NaN : ACTF.relu(g[x.in[0]]), why: 'tfRelu' }, { v: s.ffn.act === 'relu' ? NaN : sigm((s.ffn.act === 'gelu' ? GK : 1) * g[x.in[0]]), why: 'tfGate' }); break;
      case 'f': w.push({ v: v - g[x.bias], why: 'noBias' }, { v: seq(x.pairs.map(([q, a]) => g[q] * g[a.replace('u.', 'z.')])) + g[x.bias], why: 'tfFz' }); break;
      case 'mp': w.push({ v: v * d.T, why: 'tfNoMean' }, { v: g[x.in[x.in.length - 1]], why: 'tfLastTok' }); break;
      case 'yh': case 'o':
        if (x.pairs) {
          w.push({ v: v - g[x.bias], why: 'noBias' });
          if (d.rows.length === 1 && !M.dm.mean) {
            const xx = x.pairs.map(([q], c) => [g[q], at('x.' + d.T + '.' + (c + 1))]);
            if (d.D === d.d && !d.cross) w.push({ v: seq(xx.map(([q, a]) => q * a)) + g[x.bias], why: 'tfRawX' });
          }
        } else w.push({ v: g['o.' + x.t + '.' + x.i], why: 'noAct' });
        break;
      case 'L': case 'Lt':
        if (x.yh && s.loss === 'mse') w.push({ v: 2 * v, why: 'half' });
        if (x.role === 'L' && d.all) w.push({ v: v / d.T, why: 'tfLmean' }, { v: g['Lt.' + d.T], why: 'tfLlast' });
        break;
      default:
    }
    return w;
  }
  function wrongBw(M, x, tm) {
    const { bar, g, s, dm: d } = M;
    const v = bar[x.id];
    const w = [];
    const vs = tm.map((q) => q.v);
    if (x.kind === 'param') {
      const n = d.outs.length;
      if (x.role === 'wu') w.push({ v: bar['bU.' + x.j], why: 'gwNoX' });
      if (x.role === 'w1' || x.role === 'w2') w.push({ v: bar[x.role.replace('w', 'b') + '.' + x.j], why: 'gwNoX' });
      if (vs.length > 1) w.push({ v: vs[vs.length - 1], why: 'tfOnePos' }, { v: v / vs.length, why: 'tfMeanPos' });
      if (x.role === 'wq' && !d.cross) w.push({ v: seq(M.uses[x.id].map((c) => bar[c] * (g['kA.' + M.BY[c].t + '.' + x.i] || NaN))), why: 'tfGwK' });
      if (n && ['wq', 'wk', 'wv', 'wo', 'wu', 'w1', 'w2'].includes(x.role)) {
        const o = M.BY[x.key + '.' + x.j + '.' + x.i];
        if (o && x.i !== x.j) w.push({ v: bar[o.id], why: 'transpose' });
      }
      return w;
    }
    const us = M.uses[x.id];
    if (['r', 'm', 'rn', 'rr', 'h', 'rrn', 'mp', 'xn'].includes(x.role) || x.role === 'f') {
      const skip = us.find((c) => ['r', 'rr'].includes(M.BY[c].role) && M.BY[c].dtex[x.id] === '1');
      if (skip && us.length > 1) w.push({ v: bar[skip], why: 'tfOnlySkip' }, { v: v - bar[skip], why: 'tfNoSkip' });
      const nr = us.find((c) => ['rn', 'rrn'].includes(M.BY[c].role));
      if (nr) w.push({ v: tm.filter((q) => ['rn', 'rrn'].includes(M.BY[q.c].role)).reduce((a, q) => a + q.v, 0), why: 'tfNormOnly' }, { v: bar[nr], why: 'tfSkipNorm' });
      if (d.mean && us.length === 1 && M.BY[us[0]].role === 'mp') w.push({ v: bar[us[0]], why: 'tfNoMean' });
    }
    if (x.role === 'z') w.push({ v: bar[us[0]], why: 'noPhi' });
    if (['q', 'k', 'v'].includes(x.role)) {
      if (vs.length > 1) w.push({ v: vs[vs.length - 1], why: x.role === 'q' ? 'tfOneKey' : 'tfOneQuery' });
      if (d.dk > 1 && x.role !== 'v') w.push({ v: v * Math.sqrt(d.dk), why: 'tfNoScale' });
    }
    if (x.role === 'a') w.push({ v: seq(J(d.dk).map((c) => bar['h' + HN[x.h] + '.' + x.i + '.' + c] * g['k' + HN[x.h] + '.' + x.j + '.' + c])), why: 'tfHK' });
    if (['sda', 'sdb'].includes(x.role)) w.push({ v: -v, why: 'sign' });
    if (['mua', 'mub'].includes(x.role)) w.push({ v: -v, why: 'sign' });
    return w;
  }

  /** Короткая запись устройства. */
  function archShort(s) {
    const d = dims(s);
    const fn = { relu: 'ReLU', gelu: 'GELU', silu: 'SiLU' };
    return 'T = ' + d.T + (d.cross ? ', S = ' + d.S : '') + ' · d = ' + d.d + ' · ' + (d.nH > 1 ? d.nH + ' × ' : '') + 'd_k = ' + d.dk + (s.mask === 'causal' ? ' · mask' : '') + (s.res ? ' · +' : '') + (s.norm !== 'none' ? ' · ' + (s.norm === 'ln' ? 'LN' : 'RMS') + ' ' + s.place : '') + (s.ffn ? ' · FFN ' + d.f + ' ' + fn[s.ffn.act] : '') + ' → ' + d.nO + (s.out === 'softmax' ? ' softmax' : s.out === 'sig' ? ' σ' : '') + (d.all ? ' ×' + d.T : '');
  }

  /* =================================================================================
   * Проверка условия
   * ================================================================================= */
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(isNum);
  const isM = (g, r, c) => Array.isArray(g) && g.length === r && g.every((row) => nums(row, c));
  const within = (v, [a, b]) => v >= a && v <= b;
  const has = (x) => Array.isArray(x) && x.length > 0;
  /** Нормализованная сеть или null. */
  function readSpec(q) {
    if (!q || !has(q.x) || !has(q.x[0]) || !has(q.heads) || !has(q.U) || !has(q.U[0]) || !has(q.bU)) return null;
    const T = q.x.length;
    const d = q.x[0].length;
    if (!within(T, LIM.T) || d > LIM.d || !isM(q.x, T, d) || q.heads.length > LIM.heads) return null;
    if (has(q.pos) && !isM(q.pos, T, d)) return null;
    const mem = has(q.mem) ? q.mem : null;
    if (mem && (!within(mem.length, LIM.S) || !has(mem[0]) || mem[0].length > LIM.d || !isM(mem, mem.length, mem[0].length))) return null;
    const dm = mem ? mem[0].length : d;
    const H0 = q.heads[0];
    if (!H0 || !has(H0.Q) || !has(H0.Q[0])) return null;
    const dk = H0.Q[0].length;
    if (dk > LIM.dk || !q.heads.every((h) => h && isM(h.Q, d, dk) && isM(h.K, dm, dk) && isM(h.V, dm, dk))) return null;
    const cat = dk * q.heads.length;
    const O = has(q.O) ? q.O : null;
    if (O && (!has(O[0]) || O[0].length > LIM.d || !isM(O, cat, O[0].length))) return null;
    const D = O ? O[0].length : cat;
    if (D > LIM.d) return null;
    const res = !!q.res;
    if (res && D !== d) return null;
    const norm = NORMS.includes(q.norm) ? q.norm : 'none';
    const place = PLACES.includes(q.place) ? q.place : 'post';
    let ffn = null;
    if (q.ffn && has(q.ffn.b1)) {
      const f = q.ffn.b1.length;
      if (f > LIM.f || !isM(q.ffn.W1, D, f) || !nums(q.ffn.b1, f) || !isM(q.ffn.W2, f, D) || !nums(q.ffn.b2, D) || !ACTS.includes(q.ffn.act)) return null;
      ffn = { W1: clone(q.ffn.W1), b1: q.ffn.b1.slice(), W2: clone(q.ffn.W2), b2: q.ffn.b2.slice(), act: q.ffn.act };
    }
    // LayerNorm у двух чисел всегда даёт ±1, а у одного — 0/0
    const need = norm === 'ln' ? 3 : norm === 'rms' ? 2 : 1;
    if ((place === 'post' && D < need) || (place === 'pre' && (d < need || (ffn && D < need)))) return null;
    const nO = q.bU.length;
    const out = String(q.out);
    const loss = String(q.loss);
    const read = String(q.read || 'last');
    const mask = MASKS.includes(q.mask) ? q.mask : 'none';
    if (nO > LIM.nO || !isM(q.U, D, nO) || !nums(q.bU, nO) || !OUTS.includes(out) || !READS.includes(read)) return null;
    if (mask === 'causal' && mem) return null;
    if ({ id: 'mse', sig: 'bce', softmax: 'ce' }[out] !== loss) return null;
    if (!isM(q.y, read === 'all' ? T : 1, nO)) return null;
    if (loss === 'ce' && (nO < 2 || !q.y.every((r) => r.every((v) => v === 0 || v === 1) && seq(r) === 1))) return null;
    if (loss === 'bce' && !q.y.every((r) => r.every((v) => v >= 0 && v <= 1))) return null;
    const eta = Number(q.eta);
    const steps = Math.round(Number(q.steps));
    if (!(eta > 0 && eta <= 10) || !(steps >= 0 && steps <= 2)) return null;
    const spec = { x: clone(q.x), pos: has(q.pos) ? clone(q.pos) : null, mem: mem ? clone(mem) : null, mask, heads: q.heads.map((h) => ({ Q: clone(h.Q), K: clone(h.K), V: clone(h.V) })), O: O ? clone(O) : null, res, norm, place, ffn, U: clone(q.U), bU: q.bU.slice(), out, loss, read, y: clone(q.y), eta, steps };
    const dd = dims(spec);
    if (dd.nPar > LIM.par || (dd.rows.length + 2 * dd.keys.length) * dk > LIM.fields) return null;
    const lab = q.labels;
    const str = (a, k) => (Array.isArray(a) ? a.slice(0, k).map((x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 24)) : []);
    if (lab && typeof lab === 'object') {
      const L = { x: str(lab.x, T), y: str(lab.y, nO), m: str(lab.m, dd.S) };
      if (L.x.some(Boolean) || L.y.some(Boolean) || L.m.some(Boolean)) spec.labels = L;
    }
    return spec;
  }
  /** Ошибки численного устройства: излом ReLU, нулевой разброс перед нормализацией, переполнение. */
  function numErrors(spec, U) {
    const errs = new Set();
    let it;
    try {
      it = runOf({ kind: KIND, [KIND]: spec }, U);
    } catch (e) {
      return ['blow'];
    }
    it.slice(0, U + 1).forEach((M) => {
      M.nodes.forEach((x) => {
        const v = M.g[x.id];
        if (!isNum(v) || Math.abs(v) > BIG || !isNum(M.bar[x.id]) || Math.abs(M.bar[x.id]) > BIG) errs.add(/^sd/.test(x.role) || ['xn', 'rn', 'rrn'].includes(x.role) ? 'flat' : 'blow');
        if (x.role === 'z' && spec.ffn.act === 'relu' && Math.abs(v) < 1e-9) errs.add('kink');
        if (/^sd/.test(x.role) && !(v > 1e-3)) errs.add('flat');
        if (x.role === 'yh' && spec.loss !== 'mse' && (v <= 1e-12 || v >= 1 - 1e-12)) errs.add('blow');
      });
    });
    if (errs.has('flat')) errs.delete('blow');
    return [...errs];
  }
  /** Синусоидальные позиции: p_{t,2k} = sin(t/base^{2k/d}), p_{t,2k+1} = cos(…); t — с нуля. */
  function sinPos(T, d, base = 10000) {
    return J(T).map((t) => J(d).map((i) => {
      const k = Math.floor((i - 1) / 2);
      const a = (t - 1) / Math.pow(base, (2 * k) / d);
      return i % 2 ? Math.sin(a) : Math.cos(a);
    }));
  }

  MC.nnArch = MC.nnArch || {};
  MC.nnArch[KIND] = {
    kind: KIND, OUTS, LOSSES, READS, NORMS, PLACES, ACTS, MASKS, LIM, GK, HN, ACTF, ACTD,
    dims, PARS, netOf, yOf, lossOf, names, graph, stepNet, runOf, modelOf, lossAt, gradTerms, stages, readSpec, numErrors, sinPos, archShort, build, clone,
  };
})(typeof window !== 'undefined' ? window : globalThis);
