/* =====================================================================================
 * Тренажёр «Embedder» (trainers/embedder): чистая логика восьми форматов, без DOM — плагины MC.nnArch.<формат>.
 *
 *   cooc     — соседства в тексте → PMI, PPMI → косинус двух строк (эмбеддинги без нейросети);
 *   lookup   — слой эмбеддингов: строки таблицы E → среднее → классификатор → потери → градиент по строкам E → шаг;
 *   sgns     — word2vec, skip-gram с отрицательными примерами (по желанию — распределение шума c^{3/4});
 *   cbow     — word2vec, CBOW с полным softmax;   glove — GloVe: вес f(X), ошибка s − ln X, шаг;
 *   pos      — позиции: синусоиды (sin) или повороты RoPE (rope);
 *   sent     — вектор текста: пулинг, обрезка (Matryoshka), косинус, поиск ближайшего;
 *   contrast — InfoNCE: пары в пакете, температура, softmax по строкам (и столбцам), градиент через нормировку, шаг.
 *
 * Источник истины один — граф величин graph(p, net, n): у величины есть имя для выражений, TeX, формула, входы, локальные
 * производные и шаг ленты. Из графа получаются шаги решения (build), обратный проход, лист, карточки, «Что по чему»,
 * «Что если», рисунок и 3D. blocks(M) — те же величины матрицами: их рисуют views.js и net3d.js.
 * Проверка — tests/js/embeddertrainer.test.js (все производные — против разностных).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;
  const KINDS = ['cooc', 'lookup', 'sgns', 'cbow', 'glove', 'pos', 'sent', 'contrast'];
  const TRAIN = ['lookup', 'sgns', 'cbow', 'glove', 'contrast'];
  const LIM = {
    tokens: [4, 12], vocab: 6, m: 2, V: 6, T: [2, 4], d: 3, C: 3, K: 3, ctx: [2, 3], glove: 3, docs: [2, 3], len: 5, B: [2, 3], num: 20, more: 3, word: 18,
  };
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
    M.norm = (id, xs, step, o) => M.mid(id, 'vlen', xs.map((x) => [x, (g) => g[x] / g[id], frac(X(x), o.tex || symT(o.base, o.sub, o.sup)), N(x) + '/' + id + sx(n)]), (g) => Math.sqrt(seq(xs.map((x) => g[x] ** 2))),
      'sqrt(' + xs.map((x) => N(x) + '^2').join(' + ') + ')', R`\sqrt{` + xs.map((x) => (n ? '\\bigl(' + X(x) + '\\bigr)' : X(x)) + '^2').join(' + ') + '}', step, Object.assign({ xs, w: (g) => [{ v: g[id] ** 2, why: 'emSqrt' }, { v: seq(xs.map((x) => Math.abs(g[x]))), why: 'emL1' }] }, o));
    /** softmax: вероятность места k среди ss. */
    M.soft = (id, role, ss, k, step, o) => M.mid(id, role,
      ss.map((q, j) => [q, (g) => g[id] * ((j === k ? 1 : 0) - sm(ss.map((z) => g[z]), j)), j === k ? 'p\\,(1 - p)'.replace(/p/g, o.me) : '-' + o.me + R`\,` + o.of(j), j === k ? o.ne + '*(1 - ' + o.ne + ')' : '-' + o.ne + '*' + o.no(j)]),
      (g) => sm(ss.map((z) => g[z]), k), 'exp(' + N(ss[k]) + ')/(' + ss.map((q) => 'exp(' + N(q) + ')').join(' + ') + ')', frac('e^{' + X(ss[k]) + '}', ss.map((q) => 'e^{' + X(q) + '}').join(' + ')), step,
      Object.assign({ ss, k, w: (g) => { const v = ss.map((z) => g[z]); return [{ v: v[k] / seq(v), why: 'emLin' }, { v: v[k], why: 'emRaw' }, { v: Math.exp(v[k]), why: 'emNoSum' }]; } }, o));
    M.row = (ids) => ids;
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
   * Форматы. graph(M) строит величины, M.steps = [[ключ, тип]] — прямой проход по порядку, M.back — обратный,
   * M.upd — обновление [[ключ, тип, [id параметров]]], M.blocks — матрицы для рисунка, M.vecs — векторы для плоскости.
   * ================================================================================= */
  const VB = (M, key, ids, o) => (M.vecs = M.vecs || []).push(Object.assign({ key, ids }, o));
  const D = {};

  /* ---------------- соседства, PMI, косинус ---------------- */
  /** Счёт соседств: словарь в порядке появления и матрица V×V. */
  function coocOf(s) {
    const vocab = [...new Set(s.tokens)];
    const at = (w) => vocab.indexOf(w);
    const N = vocab.map(() => vocab.map(() => 0));
    s.tokens.forEach((w, i) => s.tokens.forEach((c, j) => { if (i !== j && Math.abs(i - j) <= s.m) N[at(w)][at(c)]++; }));
    return { vocab, N, sum: N.map(seq), D: seq(N.map(seq)) };
  }
  D.cooc = (M) => {
    const s = M.s;
    const C = coocOf(s);
    M.cooc = C;
    const ab = [C.vocab.indexOf(s.a), C.vocab.indexOf(s.b)];
    const nmW = [s.a, s.b];
    const V = C.vocab.length;
    ab.forEach((r, q) => C.vocab.forEach((c, j) => M.mid('n' + (q + 1) + '_' + (j + 1), 'cnt', [], () => C.N[r][j], null, null, 'cn', { base: 'n', sub: [tt(nmW[q]), tt(c)], pn: 'n', by: [q + 1, j + 1], w: () => {
      const pos = s.tokens.map((w, i) => (w === nmW[q] ? i : -1)).filter((i) => i >= 0);
      const right = seq(pos.map((i) => s.tokens.filter((x, k) => k > i && k - i <= s.m && x === c).length));
      const one1 = seq(pos.map((i) => s.tokens.filter((x, k) => Math.abs(k - i) === 1 && x === c).length));
      return [{ v: right, why: 'emRight' }, { v: one1, why: 'emWin' }, { v: s.tokens.filter((x) => x === c).length, why: 'emFreq' }];
    } })));
    C.vocab.forEach((c, j) => {
      const q = ab.indexOf(j);
      const row = q >= 0 ? J(V).map((k) => 'n' + (q + 1) + '_' + k) : null;
      M.mid('N' + (j + 1), 'marg', row ? row.map(M.one) : [], (g) => (row ? seq(row.map((z) => g[z])) : C.sum[j]), row ? row.map(M.N).join(' + ') : null, row ? row.map(M.X).join(' + ') : null, 'mr', { base: 'N', sub: tt(c), w: () => [{ v: s.tokens.filter((x) => x === c).length, why: 'emFreq' }] });
    });
    M.mid('D', 'total', J(V).map((j) => M.one('N' + j)), (g) => seq(J(V).map((j) => g['N' + j])), J(V).map((j) => 'N' + j).join(' + '), J(V).map((j) => M.X('N' + j)).join(' + '), 'mr', { base: 'D', w: () => [{ v: s.tokens.length, why: 'emDtok' }, { v: C.D / 2, why: 'emHalf' }] });
    ab.forEach((r, q) => J(V).forEach((j) => {
      const nn = 'n' + (q + 1) + '_' + j;
      const [A, B] = ['N' + (r + 1), 'N' + j];
      const has = C.N[r][j - 1] > 0;
      const o = { sub: [tt(nmW[q]), tt(C.vocab[j - 1])], by: [q + 1, j] };
      if (!has) {
        M.mid('pp' + (q + 1) + '_' + j, 'ppmi', [[nn, () => 0, '0', '0']], () => 0, null, null, null, Object.assign({ base: R`\mathrm{PPMI}`, pn: 'PPMI', zero: true }, o));
        return;
      }
      const same = A === B;
      M.mid('pm' + (q + 1) + '_' + j, 'pmi', [[nn, (g) => 1 / g[nn], frac('1', M.X(nn)), '1/' + nn], ['D', (g) => 1 / g.D, frac('1', 'D'), '1/D'], [A, (g) => (same ? -2 : -1) / g[A], frac(same ? '-2' : '-1', M.X(A)), (same ? '-2/' : '-1/') + A]].concat(same ? [] : [[B, (g) => -1 / g[B], frac('-1', M.X(B)), '-1/' + B]]),
        (g) => Math.log((g[nn] * g.D) / (g[A] * g[B])), 'ln(' + nn + '*D/(' + A + '*' + B + '))', R`\ln` + frac(M.X(nn) + R`\cdot D`, M.X(A) + R`\cdot ` + M.X(B)), 'pm', Object.assign({ base: R`\mathrm{PMI}`, pn: 'PMI', w: (g) => {
          const x = (g[nn] * g.D) / (g[A] * g[B]);
          return [{ v: x, why: 'emNoLn' }, { v: Math.log2(x), why: 'emLog2' }, { v: Math.log(g[nn] / (g[A] * g[B])), why: 'emNoD' }];
        } }, o));
      const pm = 'pm' + (q + 1) + '_' + j;
      const pos = C.N[r][j - 1] * C.D > C.sum[r] * C.sum[j - 1]; // ветвь max: PMI > 0
      M.mid('pp' + (q + 1) + '_' + j, 'ppmi', [[pm, (g) => (g[pm] > 0 ? 1 : 0), pos ? '1' : '0', pos ? '1' : '0']], (g) => Math.max(0, g[pm]), pos ? pm : '0', R`\max(0,\ ` + M.X(pm) + ')', 'pp', Object.assign({ base: R`\mathrm{PPMI}`, pn: 'PPMI', w: (g) => [{ v: g[pm], why: 'emNeg' }, { v: Math.abs(g[pm]), why: 'emAbs' }] }, o));
    }));
    const row = (q) => J(V).map((j) => 'pp' + q + '_' + j);
    const nz = (q) => row(q).filter((x) => !M.BY[x].zero);
    const L2 = (q, id) => M.norm(id, nz(q), 'cs', { base: 'r', sub: tt(nmW[q - 1]) });
    L2(1, 'ra');
    L2(2, 'rb');
    const both = J(V).filter((j) => [1, 2].every((q) => !M.BY['pp' + q + '_' + j].zero));
    if (both.length) M.dot('dt', 'vdot', both.map((j) => ['pp1_' + j, 'pp2_' + j]), null, 'cs', { base: 'g' });
    else M.mid('dt', 'vdot', [], () => 0, '0', '0', 'cs', { base: 'g' });
    M.mid('c', 'cos', cosIns(M, 'dt', 'ra', 'rb', 'c'), (g) => g.dt / (g.ra * g.rb), 'dt/(ra*rb)', frac(M.X('dt'), M.X('ra') + R`\cdot ` + M.X('rb')), 'cs', { base: R`\cos`, w: (g) => [{ v: g.dt, why: 'emDotCos' }, { v: g.dt / (g.ra ** 2 * g.rb ** 2), why: 'emSqrt' }] });
    M.steps = [['cn', 'count'], ['mr', 'marg'], ['pm', 'pmi'], ['pp', 'ppmi'], ['cs', 'cosine']];
    M.out = 'c';
    M.blocks = [
      { key: 'n', title: ['Соседства', 'Neighbours', 'Qo‘shnichilik'], tex: 'n', stage: 'cn', cols: C.vocab, rows: [1, 2].map((q) => ({ label: nmW[q - 1], ids: J(V).map((j) => 'n' + q + '_' + j) })) },
      { key: 'N', title: ['Всего соседств', 'Neighbour totals', 'Jami qo‘shnilar'], tex: 'N', stage: 'mr', cols: C.vocab.concat('D'), rows: [{ label: '', ids: J(V).map((j) => 'N' + j).concat('D') }] },
      { key: 'pm', title: ['PMI', 'PMI', 'PMI'], tex: 'PMI', stage: 'pm', cols: C.vocab, rows: [1, 2].map((q) => ({ label: nmW[q - 1], ids: J(V).map((j) => (M.BY['pm' + q + '_' + j] ? 'pm' + q + '_' + j : null)) })) },
      { key: 'pp', title: ['Строки PPMI — эмбеддинги слов', 'PPMI rows are the word embeddings', 'PPMI satrlari — so‘z embeddinglari'], tex: 'PPMI', stage: 'pp', cols: C.vocab, rows: [1, 2].map((q) => ({ label: nmW[q - 1], ids: row(q) })) },
      { key: 'c', title: ['Сходство', 'Similarity', 'O‘xshashlik'], tex: R`\cos`, stage: 'cs', cols: ['r₁', 'r₂', 'g', 'cos'], rows: [{ label: '', ids: ['ra', 'rb', 'dt', 'c'] }] },
    ];
    M.vecs = [];
  };
  function cosIns(M, d, a, b, me) {
    return [[d, (g) => 1 / (g[a] * g[b]), frac('1', M.X(a) + R`\,` + M.X(b)), '1/(' + a + '*' + b + ')'],
      [a, (g) => -g[me] / g[a], '-' + frac(R`\cos`, M.X(a)), '-' + me + '/' + a], [b, (g) => -g[me] / g[b], '-' + frac(R`\cos`, M.X(b)), '-' + me + '/' + b]];
  }

  /* ---------------- слой эмбеддингов ---------------- */
  D.lookup = (M) => {
    const { s, net } = M;
    const [V, d, T, C] = [net.E.length, net.E[0].length, s.ids.length, net.b.length];
    const cnt = net.E.map((_, r) => s.ids.filter((q) => q === r + 1).length);
    M.cnt = cnt;
    net.E.forEach((row, r) => row.forEach((v, i) => M.leaf('E' + (r + 1) + '_' + (i + 1), 'param', 'E', v, { base: 'E', sub: [r + 1, i + 1], fix: !cnt[r], idle: !cnt[r] })));
    J(d).forEach((i) => J(C).forEach((c) => M.leaf('W' + i + '_' + c, 'param', 'W', net.W[i - 1][c - 1], { base: 'W', sub: [i, c] })));
    J(C).forEach((c) => M.leaf('b' + c, 'param', 'b', net.b[c - 1], { base: 'b', sub: C > 1 ? c : '' }));
    s.ids.forEach((r, t) => J(d).forEach((i) => {
      const e = 'E' + r + '_' + i;
      M.mid('e' + (t + 1) + '_' + i, 'erow', [M.one(e)], (g) => g[e], M.N(e), M.X(e), 'lk', { base: 'e', sub: [t + 1, i], look: true, w: (g) => [{ v: g['E' + (t + 1) + '_' + i], why: 'emRowT' }, { v: g['E' + i + '_' + r], why: 'emCol' }] });
    }));
    J(d).forEach((i) => M.mean('h' + i, 'mean', J(T).map((t) => 'e' + t + '_' + i), 'mn', { base: 'h', sub: i, w: (g) => [{ v: g['h' + i] * T, why: 'emSum' }, { v: seq([...new Set(s.ids)].map((r) => g['E' + r + '_' + i])) / new Set(s.ids).size, why: 'emUniq' }] }));
    J(C).forEach((c) => M.dot('o' + c, 'logit', J(d).map((i) => ['h' + i, 'W' + i + '_' + c]), ['b' + c], 'sc', { base: 'o', sub: C > 1 ? c : '', delta: true, w: (g) => [{ v: g['o' + c] - g['b' + c], why: 'noBias' }] }));
    outAndLoss(M, J(C).map((c) => 'o' + c), s.y, C === 1);
    M.steps = [['lk', 'look'], ['mn', 'mean'], ['sc', 'score'], ['pr', 'prob'], ['ls', 'loss']];
    const use = [...new Set(s.ids)].sort((a, b) => a - b);
    M.back = [
      ['do', 'delta', J(C).map((c) => ({ id: 'o' + c }))],
      ['gu', 'gout', J(C).flatMap((c) => J(d).map((i) => ({ id: 'W' + i + '_' + c, help: 'gdx', w: () => [{ v: M.bar['b' + c], why: 'gwNoX' }] })).concat([{ id: 'b' + c, help: 'gb' }]))],
      ['gh', 'gmean', J(d).map((i) => ({ id: 'h' + i, help: 'gvec' }))],
      ['ge', 'gemb', use.flatMap((r) => J(d).map((i) => {
        const k = cnt[r - 1];
        const [gn, gt] = [() => M.gName('h' + i)[0], () => M.gName('h' + i)[1]];
        return { id: 'E' + r + '_' + i, help: 'gemb', src: () => (k > 1 ? k + '*' : '') + gn() + '/' + T, tex: () => frac(String(k), T) + R`\,` + gt(), w: () => [{ v: M.bar['h' + i], why: 'emNoMeanG' }, { v: k > 1 ? M.bar['h' + i] / T : NaN, why: 'emOnce' }, { v: k > 1 ? (M.bar['h' + i] * k) / use.length : NaN, why: 'emUniq' }] };
      }))],
    ];
    M.barOf = (x) => (x.role === 'erow' ? 'ge' : 'do');
    M.extraFields.ge = (K) => [K.Q('zr' + sx(M.n), R`n_0`, V - use.length, { role: 'zrow', help: 'zrow', src: null, tex: null, wrongs: [{ v: V - T, why: 'emUniq' }, { v: use.length, why: 'emUsed' }] })];
    M.upd = [['uo', 'updOut', J(C).flatMap((c) => J(d).map((i) => 'W' + i + '_' + c).concat('b' + c))], ['ue', 'updEmb', use.flatMap((r) => J(d).map((i) => 'E' + r + '_' + i))]];
    M.out = 'L';
    M.outs = J(C).map((c) => 'p' + c);
    M.defBot = 'E' + s.ids[0] + '_1';
    const W = s.words || [];
    const lab = (r) => W[r - 1] || String(r);
    M.blocks = [
      { key: 'E', title: ['Таблица эмбеддингов', 'Embedding table', 'Embeddinglar jadvali'], tex: 'E', stage: 'lk', gstage: 'ge', rows: J(V).map((r) => ({ label: lab(r), ids: J(d).map((i) => 'E' + r + '_' + i), off: !cnt[r - 1] })) },
      { key: 'e', title: ['Строки по номерам', 'Rows by ids', 'Raqamlar bo‘yicha satrlar'], tex: 'e', stage: 'lk', gstage: 'ge', rows: s.ids.map((r, t) => ({ label: lab(r), ids: J(d).map((i) => 'e' + (t + 1) + '_' + i) })) },
      { key: 'h', title: ['Среднее', 'Mean', 'O‘rtacha'], tex: 'h', stage: 'mn', gstage: 'gh', rows: [{ label: 'h', ids: J(d).map((i) => 'h' + i) }] },
      { key: 'W', title: ['Веса выхода', 'Output weights', 'Chiqish og‘irliklari'], tex: 'W', side: true, stage: 'sc', gstage: 'gu', rows: J(d).map((i) => ({ label: 'W' + sbn(i), ids: J(C).map((c) => 'W' + i + '_' + c) })).concat([{ label: 'b', ids: J(C).map((c) => 'b' + c) }]) },
      { key: 'p', title: ['Выход', 'Output', 'Chiqish'], tex: 'p', stage: 'pr', gstage: 'do', cols: (s.classes && s.classes.length === Math.max(2, C) && C > 1 ? s.classes : J(C).map(String)), rows: [{ label: 'o', ids: J(C).map((c) => 'o' + c) }, { label: 'p', ids: J(C).map((c) => 'p' + c) }] },
      { key: 'L', title: ['Потери', 'Loss', 'Yo‘qotish'], tex: 'L', stage: 'ls', rows: [{ label: 'L', ids: ['L'] }] },
    ];
    J(V).forEach((r) => VB(M, 'E' + r, J(d).map((i) => 'E' + r + '_' + i), { label: lab(r), cls: cnt[r - 1] ? 'a' : 'off', upd: !!cnt[r - 1] }));
    VB(M, 'h', J(d).map((i) => 'h' + i), { label: 'h', cls: 'h', stage: 'mn' });
  };
  const sbn = (i) => String(i).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]);
  /** p = σ(o) или softmax(o) и L = −ln p верного ответа. y: номер верного (softmax) или 0/1 (сигмоида). */
  function outAndLoss(M, os, y, sigm) {
    const C = os.length;
    if (sigm) {
      const o = os[0];
      sigNode(M, 'p1', o, 'pr', { base: 'p' });
      M.y = { [o]: y };
      M.mid('L', 'loss', [['p1', (g) => (y ? -1 / g.p1 : 1 / (1 - g.p1)), y ? '-' + frac('1', M.X('p1')) : frac('1', '1 - ' + M.X('p1')), y ? '-1/' + M.N('p1') : '1/(1 - ' + M.N('p1') + ')']], (g) => -Math.log(y ? g.p1 : 1 - g.p1), y ? '-ln(' + M.N('p1') + ')' : '-ln(1 - ' + M.N('p1') + ')', y ? R`-\ln ` + M.X('p1') : R`-\ln(1 - ` + M.X('p1') + ')', 'ls', { base: 'L', w: (g) => [{ v: -g.L, why: 'sign' }, { v: -Math.log(y ? 1 - g.p1 : g.p1), why: 'emOther' }] });
      return;
    }
    const me = (c) => 'p' + (c + 1);
    os.forEach((o, c) => {
      const T = (k) => (M.n ? 'p^{(' + M.n + ')}_{' : 'p_{') + (k + 1) + '}';
      M.soft(me(c), 'soft', os, c, 'pr', { base: 'p', sub: c + 1, me: T(c), of: T, ne: me(c) + sx(M.n), no: (k) => me(k) + sx(M.n) });
    });
    M.y = Object.fromEntries(os.map((o, c) => [o, c + 1 === y ? 1 : 0]));
    const py = 'p' + y;
    M.mid('L', 'loss', [[py, (g) => -1 / g[py], '-' + frac('1', M.X(py)), '-1/' + M.N(py)]], (g) => -Math.log(g[py]), '-ln(' + M.N(py) + ')', R`-\ln ` + M.X(py), 'ls', { base: 'L', w: (g) => [{ v: -g.L, why: 'sign' }, { v: -Math.log(g['p' + ((y % C) + 1)]), why: 'emOther' }, { v: -seq(os.map((_, c) => Math.log(g[me(c)]))), why: 'emAllLn' }] });
    M.softs = [os.slice()];
  }
  const sigNode = (M, id, o, step, q) => M.mid(id, 'sig', [[o, (g) => g[id] * (1 - g[id]), 'p\\,(1 - p)'.replace(/p/g, 'P').replace(/P/g, () => symOf(M, q)), id + sx(M.n) + '*(1 - ' + id + sx(M.n) + ')']], (g) => sig(g[o]), '1/(1 + exp(-(' + M.N(o) + ')))', R`\sigma(` + M.X(o) + ')', step, Object.assign({ w: (g) => [{ v: g[o], why: 'noAct' }, { v: 1 - g[id], why: 'emOther' }, { v: Math.exp(g[o]), why: 'emNoSum' }] }, q));
  const symOf = (M, q) => q.base + (M.n ? '^{(' + M.n + ')}' : '') + (q.sub ? '_{' + q.sub + '}' : '');

  /* ---------------- word2vec: skip-gram с отрицательными примерами ---------------- */
  D.sgns = (M) => {
    const { s, net } = M;
    const d = net.v.length;
    const K = net.U.length;
    J(d).forEach((i) => M.leaf('v' + i, 'param', 'v', net.v[i - 1], { base: 'v', sub: i }));
    net.U.forEach((u, j) => u.forEach((x, i) => M.leaf('u' + (j + 1) + '_' + (i + 1), 'param', 'u', x, { base: 'u', sub: [j + 1, i + 1] })));
    if (s.counts && M.n === 0) {
      s.counts.forEach((c, k) => M.leaf('c' + (k + 1), 'input', 'count', c, { base: 'c', sub: k + 1, side: true }));
      const ks = J(s.counts.length);
      ks.forEach((k) => M.mid('r' + k, 'pw', [['c' + k, (g) => 0.75 * g['c' + k] ** -0.25, R`\tfrac34 c_{` + k + '}^{-1/4}', '3/4*c' + k + '^(-1/4)']], (g) => g['c' + k] ** 0.75, 'c' + k + '^(3/4)', 'c_{' + k + '}^{3/4}', 'nz', { base: 'r', sub: k, side: true, guided: true, w: (g) => [{ v: g['c' + k] * 0.75, why: 'emMul34' }] }));
      ks.forEach((k) => {
        const o = ks.filter((q) => q !== k);
        M.mid('q' + k, 'noise', [['r' + k, (g) => (1 - g['q' + k]) / seq(ks.map((q) => g['r' + q])), frac('1 - q_{' + k + '}', R`\sum r`), '(1 - q' + k + ')/(' + ks.map((q) => 'r' + q).join(' + ') + ')']].concat(o.map((j) => ['r' + j, (g) => -g['q' + k] / seq(ks.map((q) => g['r' + q])), '-' + frac('q_{' + k + '}', R`\sum r`), '-q' + k + '/(' + ks.map((q) => 'r' + q).join(' + ') + ')'])),
          (g) => g['r' + k] / seq(ks.map((q) => g['r' + q])), 'r' + k + '/(' + ks.map((q) => 'r' + q).join(' + ') + ')', frac('r_{' + k + '}', ks.map((q) => 'r_{' + q + '}').join(' + ')), 'nz', { base: 'q', sub: k, side: true, w: (g) => [{ v: g['c' + k] / seq(ks.map((q) => g['c' + q])), why: 'emNo34' }] });
      });
    }
    J(K).forEach((j) => M.dot('s' + j, 'score', J(d).map((i) => ['v' + i, 'u' + j + '_' + i]), null, 'sc', { base: 's', sub: j, delta: true, w: (g) => [{ v: g['u' + j + '_1'] * g.v1, why: 'emPart' }] }));
    J(K).forEach((j) => sigNode(M, 'p' + j, 's' + j, 'pr', { base: 'p', sub: j }));
    M.y = Object.fromEntries(J(K).map((j) => ['s' + j, j === 1 ? 1 : 0]));
    const X = (j) => M.X('p' + j);
    const N = (j) => M.N('p' + j);
    M.mid('L', 'nsl', J(K).map((j) => (j === 1 ? ['p1', (g) => -1 / g.p1, '-' + frac('1', X(1)), '-1/' + N(1)] : ['p' + j, (g) => 1 / (1 - g['p' + j]), frac('1', '1 - ' + X(j)), '1/(1 - ' + N(j) + ')'])),
      (g) => -Math.log(g.p1) - seq(J(K).slice(1).map((j) => Math.log(1 - g['p' + j]))), J(K).map((j) => '-ln(' + (j > 1 ? '1 - ' : '') + N(j) + ')').join(' ').replace(/ -ln/g, ' - ln'), J(K).map((j) => (j > 1 ? R`-\ln(1 - ` + X(j) + ')' : R`-\ln ` + X(j))).join(' '), 'ls',
      { base: 'L', w: (g) => [{ v: -seq(J(K).map((j) => Math.log(g['p' + j]))), why: 'emNegLn' }, { v: -Math.log(g.p1), why: 'emOnlyPos' }, { v: -g.L, why: 'sign' }] });
    M.steps = (s.counts && M.n === 0 ? [['nz', 'noise']] : []).concat([['sc', 'score'], ['pr', 'prob'], ['ls', 'loss']]);
    M.back = [
      ['do', 'delta', J(K).map((j) => ({ id: 's' + j }))],
      ['gu', 'gctx', J(K).flatMap((j) => J(d).map((i) => ({ id: 'u' + j + '_' + i, help: 'gdx', w: () => [{ v: M.bar['s' + j], why: 'emNoVec' }, { v: M.bar['s' + j] * M.g['u' + j + '_' + i], why: 'emOwn' }] })))],
      ['gv', 'gcen', J(d).map((i) => ({ id: 'v' + i, help: 'gvec', w: () => [{ v: M.bar.s1 * M.g['u1_' + i], why: 'emOnlyPosG' }, { v: M.bar['v' + i] / K, why: 'emAvgG' }] }))],
    ];
    M.upd = [['uu', 'updCtx', J(K).flatMap((j) => J(d).map((i) => 'u' + j + '_' + i))], ['uv', 'updCen', J(d).map((i) => 'v' + i)]];
    M.out = 'L';
    M.outs = J(K).map((j) => 'p' + j);
    M.defBot = 'v1';
    const W = s.words || [];
    const lab = (j) => W[j] || (j ? 'u' + sbn(j) : 'v');
    M.blocks = [
      { key: 'v', title: ['Центральное слово', 'Centre word', 'Markaziy so‘z'], tex: 'v', stage: 'sc', gstage: 'gv', rows: [{ label: lab(0), ids: J(d).map((i) => 'v' + i) }] },
      { key: 'u', title: ['Сосед и шум', 'Neighbour and noise', 'Qo‘shni va shovqin'], tex: 'u', side: true, stage: 'sc', gstage: 'gu', rows: J(K).map((j) => ({ label: lab(j), ids: J(d).map((i) => 'u' + j + '_' + i), good: j === 1 })) },
      { key: 's', title: ['Оценки и вероятности', 'Scores and probabilities', 'Baholar va ehtimolliklar'], tex: 'p', stage: 'pr', gstage: 'do', cols: ['s', 'p'], rows: J(K).map((j) => ({ label: lab(j), ids: ['s' + j, 'p' + j], good: j === 1 })) },
      { key: 'L', title: ['Потери', 'Loss', 'Yo‘qotish'], tex: 'L', stage: 'ls', rows: [{ label: 'L', ids: ['L'] }] },
    ];
    if (s.counts && M.n === 0) M.blocks.unshift({ key: 'q', title: ['Откуда берут шум', 'Where the noise comes from', 'Shovqin qayerdan olinadi'], tex: 'q', stage: 'nz', apart: true, cols: ['c', 'r', 'q'], rows: J(s.counts.length).map((k) => ({ label: String(k), ids: ['c' + k, 'r' + k, 'q' + k] })) });
    VB(M, 'v', J(d).map((i) => 'v' + i), { label: lab(0), cls: 'h', upd: true });
    J(K).forEach((j) => VB(M, 'u' + j, J(d).map((i) => 'u' + j + '_' + i), { label: lab(j), cls: j === 1 ? 'a' : 'b', upd: true }));
  };

  /* ---------------- word2vec: CBOW ---------------- */
  D.cbow = (M) => {
    const { s, net } = M;
    const [C, V, d] = [net.C.length, net.U.length, net.C[0].length];
    net.C.forEach((r, c) => r.forEach((x, i) => M.leaf('c' + (c + 1) + '_' + (i + 1), 'param', 'c', x, { base: 'c', sub: [c + 1, i + 1] })));
    net.U.forEach((r, j) => r.forEach((x, i) => M.leaf('u' + (j + 1) + '_' + (i + 1), 'param', 'u', x, { base: 'u', sub: [j + 1, i + 1] })));
    J(d).forEach((i) => M.mean('h' + i, 'mean', J(C).map((c) => 'c' + c + '_' + i), 'mn', { base: 'h', sub: i, w: (g) => [{ v: g['h' + i] * C, why: 'emSum' }] }));
    J(V).forEach((j) => M.dot('s' + j, 'score', J(d).map((i) => ['h' + i, 'u' + j + '_' + i]), null, 'sc', { base: 's', sub: j, delta: true, w: (g) => [{ v: g.h1 * g['u' + j + '_1'], why: 'emPart' }, { v: C * g['s' + j], why: 'emSum' }] }));
    outAndLoss(M, J(V).map((j) => 's' + j), s.y, false);
    M.steps = [['mn', 'mean'], ['sc', 'score'], ['pr', 'prob'], ['ls', 'loss']];
    M.back = [
      ['do', 'delta', J(V).map((j) => ({ id: 's' + j }))],
      ['gu', 'gctx', J(V).flatMap((j) => J(d).map((i) => ({ id: 'u' + j + '_' + i, help: 'gdx', w: () => [{ v: M.bar['s' + j], why: 'emNoVec' }, { v: M.bar['s' + j] * M.g['u' + j + '_' + i], why: 'emOwn' }] })))],
      ['gh', 'gmean', J(d).map((i) => ({ id: 'h' + i, help: 'gvec', w: () => [{ v: M.bar['s' + s.y] * M.g['u' + s.y + '_' + i], why: 'emOnlyPosG' }] }))],
      ['gc', 'gin', J(C).flatMap((c) => J(d).map((i) => ({ id: 'c' + c + '_' + i, help: 'gshare', w: () => [{ v: M.bar['h' + i], why: 'emNoMeanG' }] })))],
    ];
    M.upd = [['uu', 'updCtx', J(V).flatMap((j) => J(d).map((i) => 'u' + j + '_' + i))], ['uc', 'updIn', J(C).flatMap((c) => J(d).map((i) => 'c' + c + '_' + i))]];
    M.out = 'L';
    M.outs = J(V).map((j) => 'p' + j);
    M.defBot = 'c1_1';
    const lc = (c) => (s.ctx || [])[c - 1] || 'c' + sbn(c);
    const lu = (j) => (s.words || [])[j - 1] || 'u' + sbn(j);
    M.blocks = [
      { key: 'c', title: ['Соседи', 'Context words', 'Qo‘shni so‘zlar'], tex: 'c', stage: 'mn', gstage: 'gc', rows: J(C).map((c) => ({ label: lc(c), ids: J(d).map((i) => 'c' + c + '_' + i) })) },
      { key: 'h', title: ['Среднее', 'Mean', 'O‘rtacha'], tex: 'h', stage: 'mn', gstage: 'gh', rows: [{ label: 'h', ids: J(d).map((i) => 'h' + i) }] },
      { key: 'u', title: ['Словарь выхода', 'Output vocabulary', 'Chiqish lug‘ati'], tex: 'u', side: true, stage: 'sc', gstage: 'gu', rows: J(V).map((j) => ({ label: lu(j), ids: J(d).map((i) => 'u' + j + '_' + i), good: j === s.y })) },
      { key: 's', title: ['Оценки и вероятности', 'Scores and probabilities', 'Baholar va ehtimolliklar'], tex: 'p', stage: 'pr', gstage: 'do', cols: ['s', 'p'], rows: J(V).map((j) => ({ label: lu(j), ids: ['s' + j, 'p' + j], good: j === s.y })) },
      { key: 'L', title: ['Потери', 'Loss', 'Yo‘qotish'], tex: 'L', stage: 'ls', rows: [{ label: 'L', ids: ['L'] }] },
    ];
    J(C).forEach((c) => VB(M, 'c' + c, J(d).map((i) => 'c' + c + '_' + i), { label: lc(c), cls: 'c', upd: true }));
    VB(M, 'h', J(d).map((i) => 'h' + i), { label: 'h', cls: 'h', stage: 'mn' });
    J(V).forEach((j) => VB(M, 'u' + j, J(d).map((i) => 'u' + j + '_' + i), { label: lu(j), cls: j === s.y ? 'a' : 'b', upd: true }));
  };

  /* ---------------- GloVe ---------------- */
  D.glove = (M) => {
    const { s, net } = M;
    const [K, d] = [net.C.length, net.w.length];
    J(d).forEach((i) => M.leaf('w' + i, 'param', 'v', net.w[i - 1], { base: 'w', sub: i }));
    M.leaf('b', 'param', 'b', net.b, { base: 'b' });
    net.C.forEach((r, j) => r.forEach((x, i) => M.leaf('c' + (j + 1) + '_' + (i + 1), 'param', 'u', x, { base: R`\tilde w`, pn: 'w̃', sub: [j + 1, i + 1] })));
    J(K).forEach((j) => M.leaf('t' + j, 'param', 'b', net.B[j - 1], { base: R`\tilde b`, pn: 'b̃', sub: j }));
    J(K).forEach((j) => M.leaf('X' + j, 'input', 'xcnt', s.X[j - 1], { base: 'X', sub: j, fix: true }));
    J(K).forEach((j) => {
      const x = 'X' + j;
      M.mid('k' + j, 'lnx', [[x, (g) => 1 / g[x], frac('1', M.X(x)), '1/' + x]], (g) => Math.log(g[x]), 'ln(' + x + ')', R`\ln X_{` + j + '}', 'wt', { tex: R`\ell_{` + j + '}', base: 'ℓ', sub: j, fix: true, guided: true, w: (g) => [{ v: Math.log10(g[x]), why: 'emLg' }] });
      const cap = s.X[j - 1] >= s.xmax;
      M.mid('f' + j, 'fw', [[x, (g) => (cap ? 0 : (0.75 * g['f' + j]) / g[x]), cap ? '0' : R`\tfrac34` + frac('f_{' + j + '}', M.X(x)), cap ? '0' : '3/4*f' + j + '/' + x]], (g) => Math.min(1, (g[x] / s.xmax) ** 0.75), cap ? '1' : '(' + x + '/xm)^(3/4)', cap ? R`\min\Bigl(1,\ ` + fxT(j) + R`\Bigr)` : fxT(j), 'wt', { base: 'f', sub: j, fix: true, w: (g) => [{ v: g[x] / s.xmax, why: 'emNo34' }, { v: cap ? (g[x] / s.xmax) ** 0.75 : NaN, why: 'emNoCap' }] });
    });
    J(K).forEach((j) => M.dot('s' + j, 'gsc', J(d).map((i) => ['w' + i, 'c' + j + '_' + i]), ['b', 't' + j], 'sc', { base: 's', sub: j, delta: true, w: (g) => [{ v: g['s' + j] - g.b, why: 'emOneB' }, { v: g['s' + j] - g['t' + j], why: 'emOneB' }, { v: g['s' + j] - g.b - g['t' + j], why: 'noBias' }] }));
    J(K).forEach((j) => M.mid('e' + j, 'gerr', [M.one('s' + j), ['k' + j, () => -1, '-1', '-1']], (g) => g['s' + j] - g['k' + j], M.N('s' + j) + ' - ' + M.N('k' + j), M.X('s' + j) + ' - ' + M.X('k' + j), 'er', { base: 'e', sub: j, w: (g) => [{ v: -g['e' + j], why: 'order' }, { v: g['s' + j] - g['X' + j], why: 'emNoLnX' }] }));
    const E = (j) => [M.N('e' + j), M.X('e' + j), M.N('f' + j), M.X('f' + j)];
    M.mid('L', 'gloss', J(K).flatMap((j) => [['e' + j, (g) => 2 * g['f' + j] * g['e' + j], '2\\,' + E(j)[3] + '\\,' + E(j)[1], '2*' + E(j)[2] + '*' + E(j)[0]], ['f' + j, (g) => g['e' + j] ** 2, E(j)[1] + '^2', E(j)[0] + '^2']]),
      (g) => seq(J(K).map((j) => g['f' + j] * g['e' + j] ** 2)), J(K).map((j) => E(j)[2] + '*' + E(j)[0] + '^2').join(' + '), J(K).map((j) => E(j)[3] + '\\,' + (M.n ? '\\bigl(' + E(j)[1] + '\\bigr)' : E(j)[1]) + '^2').join(' + '), 'er', { base: 'L', w: (g) => [{ v: seq(J(K).map((j) => g['e' + j] ** 2)), why: 'emNoF' }, { v: g.L / 2, why: 'emHalfL' }, { v: seq(J(K).map((j) => g['f' + j] * Math.abs(g['e' + j]))), why: 'emNoSq' }] });
    M.steps = [['wt', 'weight'], ['sc', 'gscore'], ['er', 'gerr']];
    M.back = [
      ['do', 'gdelta', J(K).map((j) => ({ id: 's' + j, help: 'gdel', src: () => '2*' + E(j)[2] + '*' + E(j)[0], tex: () => '2\\,' + E(j)[3] + '\\,' + E(j)[1], w: () => [{ v: M.bar['s' + j] / 2, why: 'emTwo' }, { v: 2 * M.g['e' + j], why: 'emNoF' }] }))],
      ['gu', 'gctx', J(K).flatMap((j) => J(d).map((i) => ({ id: 'c' + j + '_' + i, help: 'gdx', w: () => [{ v: M.bar['s' + j] * M.g['c' + j + '_' + i], why: 'emOwn' }, { v: M.bar['s' + j], why: 'emNoVec' }] })).concat([{ id: 't' + j, help: 'gb' }]))],
      ['gv', 'gcen', J(d).map((i) => ({ id: 'w' + i, help: 'gvec' })).concat([{ id: 'b', help: 'gb' }])],
    ];
    M.upd = [['uu', 'updCtx', J(K).flatMap((j) => J(d).map((i) => 'c' + j + '_' + i).concat('t' + j))], ['uv', 'updCen', J(d).map((i) => 'w' + i).concat('b')]];
    M.out = 'L';
    M.outs = J(K).map((j) => 'e' + j);
    M.defBot = 'w1';
    const lab = (j) => (s.words || [])[j] || (j ? 'w̃' + sbn(j) : 'w');
    M.blocks = [
      { key: 'X', title: ['Счёт и вес пары', 'Count and pair weight', 'Son va juftlik vazni'], tex: 'X', stage: 'wt', cols: ['X', 'ln X', 'f'], rows: J(K).map((j) => ({ label: lab(j), ids: ['X' + j, 'k' + j, 'f' + j] })) },
      { key: 'w', title: ['Слово', 'Word', 'So‘z'], tex: 'w', stage: 'sc', gstage: 'gv', cols: J(d).map(String).concat('b'), rows: [{ label: lab(0), ids: J(d).map((i) => 'w' + i).concat('b') }] },
      { key: 'u', title: ['Соседи', 'Context words', 'Qo‘shni so‘zlar'], tex: R`\tilde w`, side: true, stage: 'sc', gstage: 'gu', cols: J(d).map(String).concat('b̃'), rows: J(K).map((j) => ({ label: lab(j), ids: J(d).map((i) => 'c' + j + '_' + i).concat('t' + j) })) },
      { key: 's', title: ['Предсказание и ошибка', 'Prediction and error', 'Bashorat va xato'], tex: 'e', stage: 'er', gstage: 'do', cols: ['s', 'e'], rows: J(K).map((j) => ({ label: lab(j), ids: ['s' + j, 'e' + j] })) },
      { key: 'L', title: ['Потери', 'Loss', 'Yo‘qotish'], tex: 'L', stage: 'er', rows: [{ label: 'L', ids: ['L'] }] },
    ];
    VB(M, 'w', J(d).map((i) => 'w' + i), { label: lab(0), cls: 'h', upd: true });
    J(K).forEach((j) => VB(M, 'c' + j, J(d).map((i) => 'c' + j + '_' + i), { label: lab(j), cls: 'a', upd: true }));
  };
  const fxT = (j) => R`\Bigl(\frac{X_{` + j + R`}}{x_{\max}}\Bigr)^{3/4}`;

  /* ---------------- позиции ---------------- */
  D.pos = (M) => {
    const s = M.s;
    const rope = s.mode === 'rope';
    const h = s.d / 2;
    const [a, b] = s.pos;
    J(h).forEach((k) => M.mid('w' + k, 'omega', [], () => 1 / s.base ** ((2 * (k - 1)) / s.d), '1/base^(' + 2 * (k - 1) + '/' + s.d + ')', R`\frac{1}{B^{` + 2 * (k - 1) + '/' + s.d + '}}', 'om', { base: R`\omega`, pn: 'ω', sub: k, w: () => [{ v: 1 / s.base ** ((k - 1) / s.d), why: 'emExp' }, { v: s.base ** ((2 * (k - 1)) / s.d), why: 'emInv' }] }));
    const pn = [a, b];
    const pt = ['m', 'n'];
    const ang = (t, k) => M.mid('t' + t + '_' + k, 'angle', [['w' + k, () => pn[t - 1], String(pn[t - 1]), String(pn[t - 1])]], (g) => pn[t - 1] * g['w' + k], pt[t - 1] + 'p*w' + k, pt[t - 1] + R`\,` + M.X('w' + k), 'an', { base: R`\theta`, pn: 'θ', sub: [t, k], w: () => [{ v: ((pn[t - 1] + 1) * M.first0['w' + k]), why: 'emFrom1' }] });
    M.first0 = Object.fromEntries(J(h).map((k) => ['w' + k, 1 / s.base ** ((2 * (k - 1)) / s.d)]));
    if (!rope) {
      [1, 2].forEach((t) => J(h).forEach((k) => ang(t, k)));
      [1, 2].forEach((t) => J(h).forEach((k) => {
        const th = 't' + t + '_' + k;
        const [i, j] = [2 * k - 1, 2 * k];
        M.mid('p' + t + '_' + i, 'pe', [[th, (g) => Math.cos(g[th]), R`\cos ` + M.X(th), 'cos(' + th + ')']], (g) => Math.sin(g[th]), 'sin(' + th + ')', R`\sin ` + M.X(th), 'pe', { base: 'p', sub: [t, i], w: (g) => [{ v: Math.cos(g[th]), why: 'emSinCos' }, { v: Math.sin((g[th] * Math.PI) / 180), why: 'emDeg' }] });
        M.mid('p' + t + '_' + j, 'pe', [[th, (g) => -Math.sin(g[th]), R`-\sin ` + M.X(th), '-sin(' + th + ')']], (g) => Math.cos(g[th]), 'cos(' + th + ')', R`\cos ` + M.X(th), 'pe', { base: 'p', sub: [t, j], w: (g) => [{ v: Math.sin(g[th]), why: 'emSinCos' }, { v: Math.cos((g[th] * Math.PI) / 180), why: 'emDeg' }] });
      }));
      s.e.forEach((v, i) => M.leaf('e' + (i + 1), 'input', 'evec', v, { base: 'e', sub: i + 1 }));
      s.e.forEach((_, i) => { const [x, y] = ['e' + (i + 1), 'p1_' + (i + 1)]; M.mid('x' + (i + 1), 'addpe', [M.one(x), M.one(y)], (g) => g[x] + g[y], x + ' + ' + y, M.X(x) + ' + ' + M.X(y), 'ad', { base: 'x', sub: i + 1, w: (g) => [{ v: g[x] * g[y], why: 'emPosMul' }] }); });
      M.dot('g', 'vdot', J(s.d).map((i) => ['p1_' + i, 'p2_' + i]), null, 'sh', { base: 'g', tex: R`p_1\cdot p_2`, w: () => [] });
      M.mid('gs', 'shift', J(h).map((k) => ['w' + k, (g) => -(b - a) * Math.sin((b - a) * g['w' + k]), R`-k\sin(k\,` + M.X('w' + k) + ')', '-(np - mp)*sin((np - mp)*w' + k + ')']), (g) => seq(J(h).map((k) => Math.cos((b - a) * g['w' + k]))), J(h).map((k) => 'cos((np - mp)*w' + k + ')').join(' + '), J(h).map((k) => R`\cos\bigl((n - m)\,` + M.X('w' + k) + R`\bigr)`).join(' + '), 'sh', { base: 'G', tex: 'G(n - m)', w: (g) => [{ v: seq(J(h).map((k) => Math.cos((b + a) * g['w' + k]))), why: 'emPlus' }] });
      M.steps = [['om', 'omega'], ['an', 'angle'], ['pe', 'pe'], ['ad', 'addpe'], ['sh', 'shift']];
      M.out = 'gs';
      M.blocks = [
        { key: 'w', title: ['Частоты', 'Frequencies', 'Chastotalar'], tex: R`\omega`, stage: 'om', rows: [{ label: 'ω', ids: J(h).map((k) => 'w' + k) }] },
        { key: 't', title: ['Углы', 'Angles', 'Burchaklar'], tex: R`\theta`, stage: 'an', rows: [1, 2].map((t) => ({ label: String(pn[t - 1]), ids: J(h).map((k) => 't' + t + '_' + k) })) },
        { key: 'p', title: ['Векторы позиций', 'Position vectors', 'Pozitsiya vektorlari'], tex: 'p', stage: 'pe', rows: [1, 2].map((t) => ({ label: String(pn[t - 1]), ids: J(s.d).map((i) => 'p' + t + '_' + i) })) },
        { key: 'x', title: ['Эмбеддинг + позиция', 'Embedding + position', 'Embedding + pozitsiya'], tex: 'x', stage: 'ad', rows: [{ label: 'e', ids: J(s.d).map((i) => 'e' + i) }, { label: 'x', ids: J(s.d).map((i) => 'x' + i) }] },
        { key: 'g', title: ['Произведение позиций', 'Product of positions', 'Pozitsiyalar ko‘paytmasi'], tex: 'G', stage: 'sh', cols: ['p₁·p₂', 'G'], rows: [{ label: '', ids: ['g', 'gs'] }] },
      ];
      [1, 2].forEach((t) => VB(M, 'p' + t, J(s.d).map((i) => 'p' + t + '_' + i), { label: 'p' + sbn(t), cls: t === 1 ? 'a' : 'b', stage: 'pe', circle: true }));
      return;
    }
    s.q.forEach((v, i) => M.leaf('q' + (i + 1), 'input', 'evec', v, { base: 'q', sub: i + 1 }));
    s.k.forEach((v, i) => M.leaf('k' + (i + 1), 'input', 'evec', v, { base: 'k', sub: i + 1 }));
    [1, 2].forEach((t) => J(h).forEach((k) => ang(t, k)));
    [['q', 1], ['k', 2]].forEach(([c, t]) => J(h).forEach((k) => {
      const th = 't' + t + '_' + k;
      const [x, y] = [c + (2 * k - 1), c + 2 * k];
      const T = M.X(th);
      const [A, B] = [M.X(x), M.X(y)];
      const cs = R`\cos ` + T;
      const sn = R`\sin ` + T;
      const r1 = c + 'r' + (2 * k - 1);
      const r2 = c + 'r' + 2 * k;
      M.mid(r1, 'rot', [[x, (g) => Math.cos(g[th]), cs, 'cos(' + th + ')'], [y, (g) => -Math.sin(g[th]), '-' + sn, '-sin(' + th + ')'], [th, (g) => -g[x] * Math.sin(g[th]) - g[y] * Math.cos(g[th]), '-' + A + sn + ' - ' + B + cs, '-' + x + '*sin(' + th + ') - ' + y + '*cos(' + th + ')']], (g) => g[x] * Math.cos(g[th]) - g[y] * Math.sin(g[th]), x + '*cos(' + th + ') - ' + y + '*sin(' + th + ')', A + cs + ' - ' + B + sn, 'r' + c, { base: c + "'", sub: 2 * k - 1, w: (g) => [{ v: g[x] * Math.cos(g[th]) + g[y] * Math.sin(g[th]), why: 'emBackRot' }] });
      M.mid(r2, 'rot', [[x, (g) => Math.sin(g[th]), sn, 'sin(' + th + ')'], [y, (g) => Math.cos(g[th]), cs, 'cos(' + th + ')'], [th, (g) => g[x] * Math.cos(g[th]) - g[y] * Math.sin(g[th]), A + cs + ' - ' + B + sn, x + '*cos(' + th + ') - ' + y + '*sin(' + th + ')']], (g) => g[x] * Math.sin(g[th]) + g[y] * Math.cos(g[th]), x + '*sin(' + th + ') + ' + y + '*cos(' + th + ')', A + sn + ' + ' + B + cs, 'r' + c, { base: c + "'", sub: 2 * k, w: (g) => [{ v: -g[x] * Math.sin(g[th]) + g[y] * Math.cos(g[th]), why: 'emBackRot' }] });
    }));
    M.dot('g', 'vdot', J(s.d).map((i) => ['qr' + i, 'kr' + i]), null, 'sh', { base: 'g', tex: R`q'\cdot k'`, w: () => [{ v: seq(s.q.map((x, i) => x * s.k[i])), why: 'emNoRot' }] });
    const parts = J(h).map((k) => {
      const [i, j] = [2 * k - 1, 2 * k];
      const f = '(np - mp)*w' + k;
      const F = R`\bigl((n - m)\,` + M.X('w' + k) + R`\bigr)`;
      return { src: '(q' + i + '*k' + i + ' + q' + j + '*k' + j + ')*cos(' + f + ') + (q' + j + '*k' + i + ' - q' + i + '*k' + j + ')*sin(' + f + ')', tex: '(q_{' + i + '}k_{' + i + '} + q_{' + j + '}k_{' + j + R`})\cos` + F + ' + (q_{' + j + '}k_{' + i + '} - q_{' + i + '}k_{' + j + R`})\sin` + F, f: (g, w) => (g['q' + i] * g['k' + i] + g['q' + j] * g['k' + j]) * Math.cos((b - a) * w) + (g['q' + j] * g['k' + i] - g['q' + i] * g['k' + j]) * Math.sin((b - a) * w) };
    });
    const fg = (g) => seq(parts.map((q, k) => q.f(g, g['w' + (k + 1)])));
    const ins = J(h).map((k) => 'w' + k).concat(J(s.d).flatMap((i) => ['q' + i, 'k' + i]));
    M.mid('gs', 'shiftr', ins.map((id) => [id, (g) => { const e = 1e-6; const A = Object.assign({}, g, { [id]: g[id] + e }); const B = Object.assign({}, g, { [id]: g[id] - e }); return (fg(A) - fg(B)) / (2 * e); }, '', '']), fg, parts.map((q) => q.src).join(' + '), parts.map((q) => q.tex).join(' + '), 'sh', { base: 'G', tex: 'G(n - m)' });
    M.steps = [['om', 'omega'], ['an', 'angle'], ['rq', 'rotq'], ['rk', 'rotk'], ['sh', 'shiftr']];
    M.out = 'gs';
    M.blocks = [
      { key: 'w', title: ['Частоты', 'Frequencies', 'Chastotalar'], tex: R`\omega`, stage: 'om', rows: [{ label: 'ω', ids: J(h).map((k) => 'w' + k) }] },
      { key: 't', title: ['Углы', 'Angles', 'Burchaklar'], tex: R`\theta`, stage: 'an', rows: [1, 2].map((t) => ({ label: String(pn[t - 1]), ids: J(h).map((k) => 't' + t + '_' + k) })) },
      { key: 'q', title: ['Запрос до и после поворота', 'The query before and after rotation', 'So‘rov: burishdan oldin va keyin'], tex: "q'", stage: 'rq', rows: [{ label: 'q', ids: J(s.d).map((i) => 'q' + i) }, { label: 'q′', ids: J(s.d).map((i) => 'qr' + i) }] },
      { key: 'k', title: ['Ключ до и после поворота', 'The key before and after rotation', 'Kalit: burishdan oldin va keyin'], tex: "k'", side: true, stage: 'rk', rows: [{ label: 'k', ids: J(s.d).map((i) => 'k' + i) }, { label: 'k′', ids: J(s.d).map((i) => 'kr' + i) }] },
      { key: 'g', title: ['Оценка внимания', 'Attention score', 'Diqqat bahosi'], tex: 'G', stage: 'sh', cols: ['q′·k′', 'G'], rows: [{ label: '', ids: ['g', 'gs'] }] },
    ];
    [['q', 'a'], ['k', 'b']].forEach(([c, cl]) => { VB(M, c, J(s.d).map((i) => c + i), { label: c, cls: cl, thin: true }); VB(M, c + 'r', J(s.d).map((i) => c + 'r' + i), { label: c + '′', cls: cl, stage: 'r' + c, from: c }); });
  };

  /* ---------------- векторы текстов и поиск ---------------- */
  D.sent = (M) => {
    const s = M.s;
    const d0 = s.E[0].length;
    const d = s.cut || d0;
    const used = new Set(s.texts.flat());
    s.E.forEach((row, r) => row.forEach((v, i) => M.leaf('E' + (r + 1) + '_' + (i + 1), 'input', 'E', v, { base: 'E', sub: [r + 1, i + 1], idle: !used.has(r + 1) || i >= d })));
    const K = s.texts.length;
    const nmT = (t) => (t === 1 ? 'q' : 'd' + sbn(t - 1));
    const sub = (t, i) => [t === 1 ? 'q' : t - 1, i];
    s.texts.forEach((ids, t0) => J(d).forEach((i) => {
      const t = t0 + 1;
      const real = ids.filter((r) => r > 0);
      const id = 'm' + t + '_' + i;
      const col = (r) => 'E' + r + '_' + i;
      const o = { base: 'm', sub: sub(t, i) };
      if (s.pool === 'cls') { const e = col(real[0]); return void M.mid(id, 'pool', [M.one(e)], (g) => g[e], M.N(e), M.X(e), 'po', Object.assign({ w: (g) => [{ v: seq(real.map((r) => g[col(r)])) / real.length, why: 'emNotMean' }] }, o)); }
      const uq = [...new Set(real)].map(col);
      const top = uq.reduce((a, b) => (M.BY[b].v > M.BY[a].v ? b : a)); // победитель max
      if (s.pool === 'max') return void M.mid(id, 'pool', uq.map((e) => [e, (g) => (uq.reduce((a, b) => (g[b] > g[a] ? b : a)) === e ? 1 : 0), e === top ? '1' : '0', e === top ? '1' : '0']), (g) => Math.max(...uq.map((e) => g[e])), M.N(top), R`\max(` + uq.map(M.X).join(R`,\ `) + ')', 'po', Object.assign({ w: (g) => [{ v: seq(real.map((r) => g[col(r)])) / real.length, why: 'emNotMean' }, { v: Math.max(...uq.map((e) => Math.abs(g[e]))), why: 'emAbs' }] }, o));
      const cn = uq.map((e) => real.filter((r) => col(r) === e).length);
      const L = real.length;
      return void M.mid(id, 'pool', uq.map((e, q) => [e, () => cn[q] / L, frac(cn[q], L), cn[q] + '/' + L]), (g) => seq(real.map((r) => g[col(r)])) / L, L > 1 ? '(' + real.map((r) => M.N(col(r))).join(' + ') + ')/' + L : M.N(uq[0]), L > 1 ? frac(real.map((r) => M.X(col(r))).join(' + '), L) : M.X(uq[0]), 'po', Object.assign({ w: (g) => [{ v: ids.length > L ? (g[id] * L) / ids.length : NaN, why: 'emPad' }, { v: g[id] * L, why: 'emSum' }] }, o));
    }));
    const xs = (t) => J(d).map((i) => 'm' + t + '_' + i);
    if (s.sim === 'cos') J(K).forEach((t) => M.norm('r' + t, xs(t), 'nr', { base: 'r', sub: t === 1 ? 'q' : t - 1 }));
    J(K).slice(1).forEach((t) => {
      const cos = s.sim === 'cos';
      M.dot('g' + t, 'vdot', J(d).map((i) => ['m1_' + i, 'm' + t + '_' + i]), null, 'si', { base: 'g', sub: t - 1 });
      if (!cos) return;
      M.mid('c' + t, 'cos', cosIns(M, 'g' + t, 'r1', 'r' + t, 'c' + t), (g) => g['g' + t] / (g.r1 * g['r' + t]), 'g' + t + '/(r1*r' + t + ')', frac(M.X('g' + t), M.X('r1') + R`\cdot ` + M.X('r' + t)), 'si', { tex: R`\cos_{` + (t - 1) + '}', base: 'cos', sub: t - 1, w: (g) => [{ v: g['g' + t], why: 'emDotCos' }, { v: g['g' + t] / (g.r1 ** 2 * g['r' + t] ** 2), why: 'emSqrt' }] });
    });
    const sc = (t) => (s.sim === 'cos' ? 'c' : 'g') + t;
    M.sc = sc;
    M.steps = [['po', 'pool']].concat(s.sim === 'cos' ? [['nr', 'vlen']] : [], [['si', 'sim'], ['be', 'best']]);
    const opts = J(K).slice(1).map((t) => String(t - 1));
    M.extraFields.be = () => {
      const g = M.g;
      const top = (f) => opts.reduce((a, b) => (f(+b + 1) > f(+a + 1) ? b : a));
      const best = top((t) => g[sc(t)]);
      const L = Object.fromEntries(opts.map((o) => [o, ['текст ' + o, 'text ' + o, o + '-matn']]).map(([o, v]) => [o, { ru: v[0], en: v[1], uz: v[2] }]));
      const w = [];
      if (s.sim === 'cos') { const q = top((t) => g['g' + t]); if (q !== best) w.push({ v: q, why: 'emByDot' }); }
      opts.forEach((o) => { if (o !== best && !w.some((x) => x.v === o)) w.push({ v: o, why: 'emNotBest' }); });
      M.best = +best;
      return [{ key: 'best', name: 'best', lhs: R`j^{*}`, type: 'choice', value: best, options: opts, labels: L, role: 'pick', help: 'best', show: best, wrongs: w }];
    };
    M.out = sc(2);
    const lab = (r) => (s.words || [])[r - 1] || String(r);
    M.blocks = [
      { key: 'E', title: ['Эмбеддинги токенов', 'Token embeddings', 'Token embeddinglari'], tex: 'E', stage: 'po', rows: s.E.map((row, r) => ({ label: lab(r + 1), ids: row.map((_, i) => 'E' + (r + 1) + '_' + (i + 1)), off: !used.has(r + 1) })) },
      { key: 'm', title: ['Векторы текстов', 'Text vectors', 'Matn vektorlari'], tex: 'm', stage: 'po', rows: J(K).map((t) => ({ label: nmT(t), ids: xs(t) })) },
    ].concat(s.sim === 'cos' ? [{ key: 'r', title: ['Длины', 'Lengths', 'Uzunliklar'], tex: 'r', stage: 'nr', side: true, rows: J(K).map((t) => ({ label: nmT(t), ids: ['r' + t] })) }] : [], [
      { key: 'c', title: ['Сходство с запросом', 'Similarity to the query', 'So‘rovga o‘xshashlik'], tex: R`\cos`, stage: 'si', cols: s.sim === 'cos' ? ['g', 'cos'] : ['g'], rows: J(K).slice(1).map((t) => ({ label: nmT(t), ids: ['g' + t].concat(s.sim === 'cos' ? ['c' + t] : []) })) }]);
    J(K).forEach((t) => VB(M, 'm' + t, xs(t), { label: nmT(t), cls: t === 1 ? 'h' : 'a', stage: 'po' }));
  };

  /* ---------------- InfoNCE ---------------- */
  D.contrast = (M) => {
    const { s, net } = M;
    const [B, d] = [net.a.length, net.a[0].length];
    const I = J(B);
    const Q = J(d);
    I.forEach((i) => Q.forEach((c) => M.leaf('a' + i + '_' + c, 'param', 'v', net.a[i - 1][c - 1], { base: 'a', sub: [i, c] })));
    I.forEach((i) => Q.forEach((c) => M.leaf('b' + i + '_' + c, 'param', 'u', net.b[i - 1][c - 1], { base: 'b', sub: [i, c] })));
    const unit = (k, x) => I.forEach((i) => {
      const r = 'r' + k + i;
      M.norm(r, Q.map((c) => k + i + '_' + c), 'nr', { base: 'r', sup: k, psup: k, sub: i });
    }) || I.forEach((i) => Q.forEach((c) => {
      const [y, r] = [k + i + '_' + c, 'r' + k + i];
      M.mid(x + i + '_' + c, 'unit', [[y, (g) => 1 / g[r], frac('1', M.X(r)), '1/' + M.N(r)], [r, (g) => -g[y] / g[r] ** 2, '-' + frac(M.X(y), (M.n ? '\\bigl(' + M.X(r) + '\\bigr)' : M.X(r).replace('^{' + k + '}', '{}^{' + k + '}')) + '^2').replace('{}^', '^').replace('^{' + k + '}_{' + i + '}^2', R`^{` + k + R`\,2}_{` + i + '}'), '-' + M.N(y) + '/' + M.N(r) + '^2']], (g) => g[y] / g[r], M.N(y) + '/' + M.N(r), frac(M.X(y), M.X(r)), 'un', { base: R`\hat ` + k, pn: k + '̂', sub: [i, c], w: (g) => [{ v: g[y] / g[r] ** 2, why: 'emSqrt' }, { v: g[y] * g[r], why: 'emMulLen' }] });
    }));
    if (s.norm) { unit('a', 'x'); unit('b', 'y'); }
    const x = (i, c) => (s.norm ? 'x' : 'a') + i + '_' + c;
    const y = (i, c) => (s.norm ? 'y' : 'b') + i + '_' + c;
    I.forEach((i) => I.forEach((j) => {
      const ps = Q.map((c) => [x(i, c), y(j, c)]);
      const id = 's' + i + '_' + j;
      M.mid(id, 'sim', ps.flatMap(([p, q]) => [[p, (g) => g[q] / s.tau, frac(M.X(q), R`\tau`), M.N(q) + '/tau'], [q, (g) => g[p] / s.tau, frac(M.X(p), R`\tau`), M.N(p) + '/tau']]), (g) => seq(ps.map(([p, q]) => g[p] * g[q])) / s.tau, '(' + ps.map(([p, q]) => M.N(p) + '*' + M.N(q)).join(' + ') + ')/tau', frac(ps.map(([p, q]) => M.X(p) + R`\,` + M.X(q)).join(' + '), R`\tau`), 'sc', { base: 's', sub: [i, j], delta: true, w: (g) => [{ v: g[id] * s.tau, why: 'emNoTau' }, { v: g[id] * s.tau * s.tau, why: 'emTauMul' }] });
    }));
    const soft = (nm, line) => I.forEach((i) => I.forEach((j) => {
      const ss = I.map((k) => (line ? 's' + i + '_' + k : 's' + k + '_' + j));
      const T = (k) => nm + (M.n ? '^{(' + M.n + ')}' : '') + '_{' + (line ? i + ',' + (k + 1) : k + 1 + ',' + j) + '}';
      const Nn = (k) => nm + (line ? i + '_' + (k + 1) : k + 1 + '_' + j) + sx(M.n);
      const me = line ? j - 1 : i - 1;
      M.soft(nm + i + '_' + j, line ? 'soft' : 'softc', ss, me, line ? 'pr' : 'pc', { base: nm, sub: [i, j], me: T(me), of: T, ne: Nn(me), no: Nn });
      const xw = M.BY[nm + i + '_' + j].w;
      const other = I.map((k) => (line ? 's' + k + '_' + j : 's' + i + '_' + k));
      M.BY[nm + i + '_' + j].w = (g) => [{ v: sm(other.map((z) => g[z]), line ? i - 1 : j - 1), why: line ? 'emByCol' : 'emByRow' }].concat(xw(g));
    }));
    soft('p', true);
    if (s.sym) soft('q', false);
    const dg = I.map((i) => 'p' + i + '_' + i).concat(s.sym ? I.map((i) => 'q' + i + '_' + i) : []);
    const Z = dg.length;
    M.mid('L', 'nce', dg.map((q) => [q, (g) => -1 / (Z * g[q]), '-' + frac('1', Z + R`\,` + M.X(q)), '-1/(' + Z + '*' + M.N(q) + ')']), (g) => -seq(dg.map((q) => Math.log(g[q]))) / Z, '-(' + dg.map((q) => 'ln(' + M.N(q) + ')').join(' + ') + ')/' + Z, '-' + frac(dg.map((q) => R`\ln ` + M.X(q)).join(' + '), Z), 'ls', { base: 'L', w: (g) => [{ v: g.L * Z, why: 'emNoMeanL' }, { v: -g.L, why: 'sign' }] });
    M.softs = I.map((i) => I.map((j) => 's' + i + '_' + j));
    M.steps = (s.norm ? [['nr', 'vlen'], ['un', 'unit']] : []).concat([['sc', 'sims'], ['pr', 'softr']], s.sym ? [['pc', 'softc']] : [], [['ls', 'nce']]);
    const delta = (i, j) => {
      const e = i === j ? 1 : 0;
      const [pN, pT] = [M.N('p' + i + '_' + j), M.X('p' + i + '_' + j)];
      const q = s.sym ? 'q' + i + '_' + j : null;
      return { id: 's' + i + '_' + j, help: 'cdel', src: () => (q ? '(' + pN + ' - ' + e + ' + ' + M.N(q) + ' - ' + e + ')/' + 2 * B : '(' + pN + ' - ' + e + ')/' + B), tex: () => (q ? frac(pT + ' - ' + e + ' + ' + M.X(q) + ' - ' + e, 2 * B) : frac(pT + ' - ' + e, B)), w: () => [{ v: M.bar['s' + i + '_' + j] * B, why: 'emNoB' }, { v: M.g['p' + i + '_' + j] / B, why: 'pMinus' }] };
    };
    const over = (id) => ({ id, help: 'gsim', w: () => [{ v: M.bar[id] * s.tau, why: 'emNoTauG' }] });
    M.back = [
      ['do', 'cdelta', I.flatMap((i) => I.map((j) => delta(i, j)))],
      ['ga', 'ganch', I.flatMap((i) => Q.map((c) => over(x(i, c))))], ['gb', 'gpos', I.flatMap((i) => Q.map((c) => over(y(i, c))))],
    ];
    if (s.norm) [['a', 'ha', 'x'], ['b', 'hb', 'y']].forEach(([k, key]) => M.back.push([key, 'gthru' + k, I.map((i) => ({ id: 'r' + k + i, help: 'grad_r', guided: true, w: () => [{ v: -M.bar['r' + k + i], why: 'sign' }] })).concat(I.flatMap((i) => Q.map((c) => ({ id: k + i + '_' + c, help: 'gthru', w: () => [{ v: M.bar[(k === 'a' ? 'x' : 'y') + i + '_' + c], why: 'emSkipNorm' }, { v: M.bar[(k === 'a' ? 'x' : 'y') + i + '_' + c] / M.g['r' + k + i], why: 'emNoProj' }] }))))]));
    M.upd = [['ua', 'updA', I.flatMap((i) => Q.map((c) => 'a' + i + '_' + c))], ['ub', 'updB', I.flatMap((i) => Q.map((c) => 'b' + i + '_' + c))]];
    M.out = 'L';
    M.outs = I.flatMap((i) => I.map((j) => 'p' + i + '_' + j));
    M.defBot = 'a1_1';
    const la = (i) => (s.words || [])[i - 1] || 'a' + sbn(i);
    const lb = (i) => (s.pos || [])[i - 1] || 'b' + sbn(i);
    const mat = (nm) => I.map((i) => ({ label: la(i), ids: I.map((j) => nm + i + '_' + j), diag: i }));
    M.blocks = [
      { key: 'a', title: ['Запросы', 'Queries', 'So‘rovlar'], tex: 'a', stage: s.norm ? 'nr' : 'sc', gstage: s.norm ? 'ha' : 'ga', rows: I.map((i) => ({ label: la(i), ids: Q.map((c) => 'a' + i + '_' + c) })) },
      { key: 'b', title: ['Их пары', 'Their pairs', 'Ularning juftlari'], tex: 'b', side: true, stage: s.norm ? 'nr' : 'sc', gstage: s.norm ? 'hb' : 'gb', rows: I.map((i) => ({ label: lb(i), ids: Q.map((c) => 'b' + i + '_' + c) })) },
    ].concat(s.norm ? [
      { key: 'r', title: ['Длины', 'Lengths', 'Uzunliklar'], tex: 'r', stage: 'nr', gstage: 'ha', apart: true, cols: ['rᵃ', 'rᵇ'], rows: I.map((i) => ({ label: String(i), ids: ['ra' + i, 'rb' + i] })) },
      { key: 'x', title: ['Единичные запросы', 'Unit queries', 'Birlik so‘rovlar'], tex: R`\hat a`, stage: 'un', gstage: 'ga', rows: I.map((i) => ({ label: la(i), ids: Q.map((c) => 'x' + i + '_' + c) })) },
      { key: 'y', title: ['Единичные пары', 'Unit pairs', 'Birlik juftlar'], tex: R`\hat b`, side: true, stage: 'un', gstage: 'gb', rows: I.map((i) => ({ label: lb(i), ids: Q.map((c) => 'y' + i + '_' + c) })) }] : [], [
      { key: 's', title: ['Сходства, делённые на τ', 'Similarities divided by τ', 'τ ga bo‘lingan o‘xshashliklar'], tex: 's', stage: 'sc', gstage: 'do', cols: I.map(lb), rows: mat('s') },
      { key: 'p', title: ['Вероятности по строкам', 'Probabilities by rows', 'Satrlar bo‘yicha ehtimolliklar'], tex: 'p', stage: 'pr', gstage: 'do', cols: I.map(lb), rows: mat('p') }], s.sym ? [
      { key: 'q', title: ['Вероятности по столбцам', 'Probabilities by columns', 'Ustunlar bo‘yicha ehtimolliklar'], tex: 'q', stage: 'pc', gstage: 'do', cols: I.map(lb), rows: mat('q') }] : [], [
      { key: 'L', title: ['Потери', 'Loss', 'Yo‘qotish'], tex: 'L', stage: 'ls', rows: [{ label: 'L', ids: ['L'] }] }]);
    I.forEach((i) => { VB(M, 'a' + i, Q.map((c) => 'a' + i + '_' + c), { label: la(i), cls: 'a', upd: true, pair: i }); VB(M, 'b' + i, Q.map((c) => 'b' + i + '_' + c), { label: lb(i), cls: 'b', upd: true, pair: i }); });
  };

  /* =================================================================================
   * Параметры, итерации
   * ================================================================================= */
  const NET = {
    cooc: () => ({}), pos: () => ({}), sent: () => ({}),
    lookup: (s) => ({ E: clone(s.E), W: clone(s.W), b: s.b.slice() }), sgns: (s) => ({ v: s.v.slice(), U: clone(s.U) }), cbow: (s) => ({ C: clone(s.C), U: clone(s.U) }),
    glove: (s) => ({ w: s.w.slice(), b: s.b, C: clone(s.C), B: s.B.slice() }), contrast: (s) => ({ a: clone(s.a), b: clone(s.b) }),
  };
  /** Куда в net записан параметр id. */
  function slot(kind, net, id) {
    const m = /^([A-Za-z]+)(\d+)?(?:_(\d+))?$/.exec(id);
    const [i, j] = [m[2] ? +m[2] - 1 : null, m[3] ? +m[3] - 1 : null];
    const T = { lookup: { E: 'E', W: 'W', b: 'b' }, sgns: { v: 'v', u: 'U' }, cbow: { c: 'C', u: 'U' }, glove: { w: 'w', b: 'b', c: 'C', t: 'B' }, contrast: { a: 'a', b: 'b' } }[kind][m[1]];
    const A = net[T];
    return i === null ? { get: () => net[T], set: (v) => { net[T] = v; } } : j === null ? { get: () => A[i], set: (v) => { A[i] = v; } } : { get: () => A[i][j], set: (v) => { A[i][j] = v; } };
  }
  function graph(p, net, n, first) {
    const M = Graph(p, net, n);
    M.first = first || M;
    D[p.kind](M);
    if (M.nodes.some((x) => x.side && x.kind === 'mid') === false) M.side = false;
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
      c.push(graph(p, net, c.length, c[0]));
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
    return M.uses[id].filter((c) => M.bar[c] != null).map((c) => {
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
    if (s.eta) o.push(['eta', R`\eta`, s.eta]);
    if (s.tau) o.push(['tau', R`\tau`, s.tau]);
    if (s.xmax) o.push(['xm', R`x_{\max}`, s.xmax]);
    if (p.kind === 'pos') o.push(['mp', 'm', s.pos[0]], ['np', 'n', s.pos[1]], ['base', 'B', s.base]);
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
      const step = (key, type, fields, ph) => { if (fields.length) DD.steps.push({ key: key + '_' + n, base: key, type: 'em.' + type, t: n, ph, title: (L) => L.em.t(type, n, trainable(p.kind)), fields, extra: ph === 'fw' ? n > S0 : ph === 'bw' ? n >= S0 && !(S0 === 0 && n === 0) : n >= S0 }); };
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
        return K.Q(a, b, M.bar[q.id], { role: x.kind === 'param' ? 'gw' : x.delta ? 'delta' : 'back', help: q.help || 'delta', guided: q.guided, src: F.src, srcFree: free(F.src), tex: F.tex, texFree: F.tex, node: q.id, grad: true, wrongs: keep(K, (q.w ? q.w() : []).concat(x.delta && !q.src ? [{ v: -M.bar[q.id], why: 'order' }, { v: M.y[q.id] ? M.g[F.p] : NaN, why: 'pMinus' }] : []), M.bar[q.id]) });
      };
      M.back.forEach(([key, type, list]) => step(key, type, list.map(gf).concat(M.extraFields[key] ? M.extraFields[key](K) : []), 'bw'));
      if (n === U) break;
      const nx = it[n + 1].BY;
      M.upd.forEach(([key, type, ids]) => step(key, type, ids.map((id) => {
        const x = M.BY[id];
        const [a, b] = M.gName(id);
        const y = nx[id];
        return K.Q(y.name, y.tex, y.v, { role: 'new', help: 'newAll', src: x.name + ' + (-eta*' + a + ')', tex: x.tex + R` + \bigl(-\eta\,` + b + R`\bigr)`, node: id, upd: true, wrongs: keep(K, [{ v: x.v + s.eta * M.bar[id], why: 'upHill' }, { v: x.v - M.bar[id], why: 'noEta' }, { v: -s.eta * M.bar[id], why: 'shiftOnly' }], y.v) });
      }), 'up'));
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
  const isM = (g, r, c) => Array.isArray(g) && g.length === r && g.every((row) => nums(row, c));
  const within = (v, [a, b]) => v >= a && v <= b;
  const rows = (g) => (Array.isArray(g) && Array.isArray(g[0]) ? [g.length, g[0].length] : [0, 0]);
  const txt = (x) => String(x == null ? '' : x).replace(/[\\$]/g, '').replace(/\s+/g, ' ').trim().replace(/^(.{17}).{2,}$/u, '$1…');
  const wordsOf = (a, n) => (Array.isArray(a) && a.length === n && a.every((x) => txt(x)) ? a.map(txt) : null);
  const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const dOk = (d) => d === 2 || d === 3;
  const hyper = (q) => (Number(q.eta) > 0 && Number(q.eta) <= 10 && isInt(Number(q.steps), 0, 2) ? { eta: Number(q.eta), steps: Number(q.steps) } : null);
  const READ = {
    cooc(q) {
      const t = (Array.isArray(q.tokens) ? q.tokens : []).map(txt).filter(Boolean);
      const voc = new Set(t);
      if (!within(t.length, LIM.tokens) || t.some((x) => /\s/.test(x)) || voc.size < 3 || voc.size > LIM.vocab || !isInt(q.m, 1, LIM.m)) return null;
      const [a, b] = [txt(q.a), txt(q.b)];
      return a !== b && voc.has(a) && voc.has(b) ? { tokens: t, m: q.m, a, b } : null;
    },
    lookup(q) {
      const [V, d] = rows(q.E);
      const C = Array.isArray(q.b) ? q.b.length : 0;
      const h = hyper(q);
      if (V < 3 || V > LIM.V || !dOk(d) || !isM(q.E, V, d) || C < 1 || C > LIM.C || !isM(q.W, d, C) || !nums(q.b, C) || !h) return null;
      if (!Array.isArray(q.ids) || !within(q.ids.length, LIM.T) || !q.ids.every((r) => isInt(r, 1, V)) || !(C === 1 ? isInt(q.y, 0, 1) : isInt(q.y, 1, C))) return null;
      const o = Object.assign({ E: clone(q.E), ids: q.ids.slice(), W: clone(q.W), b: q.b.slice(), y: q.y }, h);
      const w = wordsOf(q.words, V);
      const c = wordsOf(q.classes, Math.max(2, C));
      return Object.assign(o, w ? { words: w } : {}, c ? { classes: c } : {});
    },
    sgns(q) {
      const [K, d] = rows(q.U);
      const h = hyper(q);
      if (K < 2 || K > LIM.K + 1 || !dOk(d) || !isM(q.U, K, d) || !nums(q.v, d) || !h) return null;
      const o = Object.assign({ v: q.v.slice(), U: clone(q.U) }, h);
      if (Array.isArray(q.counts) && q.counts.length) { if (!within(q.counts.length, [2, 4]) || !q.counts.every((c) => isInt(c, 1, 100000))) return null; o.counts = q.counts.slice(); }
      const w = wordsOf(q.words, K + 1);
      return w ? Object.assign(o, { words: w }) : o;
    },
    cbow(q) {
      const [C, d] = rows(q.C);
      const [V] = rows(q.U);
      const h = hyper(q);
      if (!within(C, LIM.ctx) || !dOk(d) || !isM(q.C, C, d) || V < 2 || V > LIM.vocab || !isM(q.U, V, d) || !isInt(q.y, 1, V) || !h) return null;
      const o = Object.assign({ C: clone(q.C), U: clone(q.U), y: q.y }, h);
      const [w, c] = [wordsOf(q.words, V), wordsOf(q.ctx, C)];
      return Object.assign(o, w ? { words: w } : {}, c ? { ctx: c } : {});
    },
    glove(q) {
      const [K, d] = rows(q.C);
      const h = hyper(q);
      if (K < 1 || K > LIM.glove || !dOk(d) || !isM(q.C, K, d) || !nums(q.w, d) || !isNum(q.b) || !nums(q.B, K) || !h) return null;
      if (!Array.isArray(q.X) || q.X.length !== K || !q.X.every((x) => Number(x) >= 1 && x <= 1e6) || !(q.xmax >= 1 && q.xmax <= 1e6)) return null;
      const o = Object.assign({ w: q.w.slice(), b: q.b, C: clone(q.C), B: q.B.slice(), X: q.X.slice(), xmax: q.xmax }, h);
      const w = wordsOf(q.words, K + 1);
      return w ? Object.assign(o, { words: w }) : o;
    },
    pos(q) {
      const d = Number(q.d);
      if (!['sin', 'rope'].includes(q.mode) || (d !== 2 && d !== 4) || !(q.base >= 2 && q.base <= 100000) || !Array.isArray(q.pos) || q.pos.length !== 2 || !q.pos.every((x) => isInt(x, 0, 50)) || q.pos[0] === q.pos[1]) return null;
      const o = { mode: q.mode, d, base: q.base, pos: q.pos.slice() };
      if (q.mode === 'sin') return nums(q.e, d) ? Object.assign(o, { e: q.e.slice() }) : null;
      return nums(q.q, d) && nums(q.k, d) ? Object.assign(o, { q: q.q.slice(), k: q.k.slice() }) : null;
    },
    sent(q) {
      const [V, d] = rows(q.E);
      if (V < 2 || V > LIM.V || !dOk(d) || !isM(q.E, V, d) || !Array.isArray(q.texts) || !within(q.texts.length, [LIM.docs[0] + 1, LIM.docs[1] + 1])) return null;
      if (!q.texts.every((t) => Array.isArray(t) && t.length >= 1 && t.length <= LIM.len && t.every((r) => isInt(r, 0, V)) && t[0] > 0 && !t.some((r, k) => k && r > 0 && t[k - 1] === 0))) return null;
      if (!['mean', 'cls', 'max'].includes(q.pool) || !['cos', 'dot'].includes(q.sim)) return null;
      const cut = q.cut ? Number(q.cut) : 0;
      if (cut && !(cut === 2 && d === 3)) return null;
      const o = { E: clone(q.E), texts: clone(q.texts), pool: q.pool, sim: q.sim };
      if (cut) o.cut = cut;
      const w = wordsOf(q.words, V);
      return w ? Object.assign(o, { words: w }) : o;
    },
    contrast(q) {
      const [B, d] = rows(q.a);
      const h = hyper(q);
      if (!within(B, LIM.B) || !dOk(d) || B * d > 6 || !isM(q.a, B, d) || !isM(q.b, B, d) || !(q.tau >= 0.05 && q.tau <= 5) || !h) return null;
      const o = Object.assign({ a: clone(q.a), b: clone(q.b), tau: q.tau, norm: !!q.norm, sym: !!q.sym }, h);
      const [w, c] = [wordsOf(q.words, B), wordsOf(q.pos, B)];
      return Object.assign(o, w ? { words: w } : {}, c ? { pos: c } : {});
    },
  };
  /** Численно непригодные данные: [код V, ...]. */
  function numErrors(p, U) {
    const s = p[p.kind];
    let it;
    try { it = runOf(p, U); } catch (e) { return ['blow']; }
    const bad = new Set();
    it.slice(0, U + 1).forEach((M) => M.nodes.forEach((x) => {
      if (!Number.isFinite(x.v)) bad.add(['cos', 'unit'].includes(x.role) ? 'zero' : 'blow');
      else if (Math.abs(x.v) > (x.role === 'count' || x.role === 'xcnt' ? 1e7 : BIG)) bad.add('blow');
      if (M.bar && x.role !== 'xcnt' && x.role !== 'lnx' && x.role !== 'fw' && !(Math.abs(M.bar[x.id]) < BIG * 100)) bad.add('blow');
      if (x.role === 'vlen' && !(x.v > 1e-3)) bad.add('zero');
      if (['sig', 'soft', 'softc'].includes(x.role) && (x.v < 1e-6 || x.v > 1 - 1e-6)) bad.add('sat');
    }));
    if (bad.has('zero')) bad.delete('blow');
    if (p.kind === 'cooc' && !bad.size && !(it[0].g.ra > 0 && it[0].g.rb > 0)) bad.add('zero');
    if (p.kind === 'sent' && !bad.size) {
      const v = s.texts.slice(1).map((_, k) => it[0].g[it[0].sc(k + 2)]).sort((a, b) => b - a);
      if (v[0] - v[1] < 0.005) bad.add('tie');
      if (s.pool === 'max' && s.texts.some((t) => J(s.cut || s.E[0].length).some((i) => { const c = [...new Set(t.filter((r) => r > 0))].map((r) => s.E[r - 1][i - 1]).sort((a, b) => b - a); return c.length > 1 && c[0] === c[1]; }))) bad.add('tieMax');
    }
    return [...bad];
  }
  /** Плоское поле emb ответа ИИ → данные формата: одинаковые буквы разных форматов там разведены по именам. */
  function fromAI(k, z) {
    if (!z || typeof z !== 'object') return null;
    const o = Object.assign({}, z);
    if (k === 'cooc') Object.assign(o, { a: z.wa, b: z.wb });
    if (k === 'lookup') o.b = z.bias;
    if (k === 'glove') Object.assign(o, { w: z.v, b: (z.bias || [])[0], B: z.biasC });
    if (k === 'contrast') Object.assign(o, { a: z.A, b: z.B, pos: z.pairs });
    return o;
  }
  function validate(r, p, errors, lang) {
    const k = p.kind;
    const V = MC.embTexts.V[lang] || MC.embTexts.V.ru;
    let q = r[k] || fromAI(k, r.emb) || {};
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
    const list = (ids) => ids.map((id) => g[id]);
    if (M.kind === 'cooc') return [['out', g.c], ['grad', list(J(LIM.vocab).map((j) => 'N' + j).filter((x) => M.BY[x]))]];
    if (M.kind === 'pos') return [['out', g.gs], ['grad', list(M.nodes.filter((x) => x.role === 'angle').map((x) => x.id))]];
    if (M.kind === 'sent') return [['out', Math.max(...M.s.texts.slice(1).map((_, k) => g[M.sc(k + 2)]))], ['grad', M.s.texts.slice(1).map((_, k) => g[M.sc(k + 2)])]];
    return [['out', g.L], ['grad', M.nodes.filter((x) => x.delta).map((x) => M.bar[x.id])]];
  }
  const more = {
    max: () => LIM.more, steps: (p) => p[p.kind].steps,
    can: (p, U) => { try { return !numErrors(p, U).length; } catch (e) { return false; } },
  };
  /** Короткая запись устройства. */
  function archShort(p) {
    const s = p[p.kind];
    return {
      cooc: () => 'm = ' + s.m + ' · T = ' + s.tokens.length, lookup: () => 'V = ' + s.E.length + ' · d = ' + s.E[0].length + ' · T = ' + s.ids.length + ' → ' + s.b.length, sgns: () => 'd = ' + s.v.length + ' · K = ' + (s.U.length - 1), cbow: () => 'C = ' + s.C.length + ' · d = ' + s.C[0].length + ' · V = ' + s.U.length,
      glove: () => 'd = ' + s.w.length + ' · ' + s.X.length + ' × X', pos: () => (s.mode === 'rope' ? 'RoPE' : 'sin/cos') + ' · d = ' + s.d, sent: () => s.pool + ' · ' + s.sim + (s.cut ? ' · d → ' + s.cut : ''), contrast: () => 'B = ' + s.a.length + ' · d = ' + s.a[0].length + ' · τ' + (s.norm ? ' · ‖·‖' : '') + (s.sym ? ' · ⇄' : ''),
    }[p.kind]();
  }

  const X = () => MC.embTexts;
  MC.nnArch = MC.nnArch || {};
  KINDS.forEach((k) => {
    MC.nnArch[k] = Object.assign({
      kind: k, single: !trainable(k), build, validate, answers, runOf, archShort,
      statement: (p, lang, K) => X().statement(p, lang, K), explain: (p, s, lang, K) => X().explain(p, s, lang, K), howto: (p, lang) => X().howto(p, lang),
      summary: (p, lang, K) => X().summary(p, lang, K), sheet: (p, lang, t) => MC.embSheet.sheet(p, lang, t),
    }, trainable(k) ? { more, moreNote: (p, lang) => X().moreNote(p, lang) } : {});
  });
  MC.emb = { KINDS, TRAIN, LIM, trainable, tt, sx, sbn, seq, J, clone, coocOf, graph, runOf, modelOf, NET, slot, gradTerms, gradForm, expand, updStep, live, stages, consts, numErrors, READ, archShort, dataOf: (p) => MC.embedderTrainer._pure.data(p) };
})(typeof window !== 'undefined' ? window : globalThis);
