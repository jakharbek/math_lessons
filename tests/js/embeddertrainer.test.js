// Тесты тренажёра «Embedder» (trainers/embedder): прямой проход против формул, написанных заново, все производные — против
// разностных, набор на трёх языках (числом и записью через имена, в обоих режимах), типичные ошибки, подсказки без ответа,
// лист, карточки, «Что по чему», «Что если», разбор, 3D-модель, «Своя задача», лаборатория (word2vec обучается здесь же), страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const EM = 'trainers/embedder/';
const NN = 'trainers/neural-net/';
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'assets/js/cam3d.js', NN + 'mathbase.js', NN + 'symbols.js', NN + 'wbw.js', NN + 'walkp.js',
  'trainers/backprop/bp.js', ...['emb', 'help', 'steptext', 'texts', 'bank', 'embtr', 'base', 'sheet', 'quant', 'views', 'dep', 'net3d', 'walk', 'w2v', 'lab', 'custom'].map((x) => EM + x + '.js')]) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.embedderTrainer._pure;
const E = MC.emb;
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const near = (a, b, m, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);
const of = (key, L = 'ru') => G.bankProblems(L).find((p) => p.key === key);
const fresh = (p0) => {
  const p = Object.assign({}, p0, { st: null });
  G.stOf(p);
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  return p;
};
function solveAll(p, mode, L, how) {
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  for (const s of G.plan(p, mode, L)) {
    const a = {};
    for (const f of s.fields) {
      const e = how === 'expr' && f.type === 'num' ? G.exprFor(p, s.key, f.key, mode) : null;
      a[f.key] = e && e.src ? e.src : f.type === 'num' ? String(f.value) : f.value;
    }
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(r.fields).slice(0, 400));
    p.st.ok[s.key] = 1;
  }
  return p;
}

/* ---------------------------------------------------------------- движок против формул */
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const len = (a) => Math.sqrt(dot(a, a));
const mean = (A) => A[0].map((_, j) => A.reduce((s, r) => s + r[j], 0) / A.length);
const lsm = (v, k) => v[k] - Math.log(v.reduce((s, x) => s + Math.exp(x), 0)); // ln softmax
const lsig = (x) => -Math.log(1 + Math.exp(-x));
/** Потери по определению; N — параметры, s — условие. */
const LOSS = {
  lookup: (N, s) => {
    const h = mean(s.ids.map((i) => N.E[i - 1]));
    const o = N.b.map((b, k) => dot(h, N.W.map((r) => r[k])) + b);
    return o.length === 1 ? -(s.y * lsig(o[0]) + (1 - s.y) * lsig(-o[0])) : -lsm(o, s.y - 1);
  },
  sgns: (N) => N.U.reduce((a, u, k) => a - lsig((k ? -1 : 1) * dot(N.v, u)), 0),
  cbow: (N, s) => { const h = mean(N.C); return -lsm(N.U.map((u) => dot(h, u)), s.y - 1); },
  glove: (N, s) => N.C.reduce((a, c, j) => a + Math.min(1, (s.X[j] / s.xmax) ** 0.75) * (dot(N.w, c) + N.b + N.B[j] - Math.log(s.X[j])) ** 2, 0),
  contrast: (N, s) => {
    const u = (v) => (s.norm ? v.map((x) => x / len(v)) : v);
    const S = N.a.map((a) => N.b.map((b) => dot(u(a), u(b)) / s.tau));
    const ce = (A) => A.reduce((q, r, i) => q - lsm(r, i), 0) / A.length;
    return s.sym ? (ce(S) + ce(S[0].map((_, j) => S.map((r) => r[j])))) / 2 : ce(S);
  },
};

test('движок: потери — по определению, все градиенты — как у разностной производной, шаг — против градиента', () => {
  let grads = 0;
  const cases = G.bankProblems('ru').filter((p) => E.trainable(p.kind));
  for (const k of E.TRAIN) for (let i = 0; i < 4; i++) { const p = MC.embedderCustom.problemOf(k, MC.embedderCustom.randomGood(k, 'ru'), 'ru').problem; p.key = k + ' случайная ' + i; cases.push(p); }
  for (const p of cases) {
    const s = p[p.kind];
    for (let n = 0; n <= s.steps; n++) {
      const M = E.modelOf(p, n);
      near(M.g.L, LOSS[p.kind](M.net, s), p.key + ' L' + n);
      for (const q of M.nodes.filter((x) => x.kind === 'param')) {
        const at = (h) => { const N = E.clone(M.net); const z = E.slot(p.kind, N, q.id); z.set(z.get() + h); return LOSS[p.kind](N, s); };
        const d = (at(1e-5) - at(-1e-5)) / 2e-5;
        near(M.bar[q.id], d, p.key + ' ∂L/∂' + q.id, 1e-6 * Math.max(1, Math.abs(d)));
        if (n < s.steps) near(E.modelOf(p, n + 1).g[q.id], M.g[q.id] - s.eta * M.bar[q.id], p.key + ' шаг ' + q.id);
        grads++;
      }
    }
    if (s.steps && !/случайная/.test(p.key)) assert.ok(E.modelOf(p, 1).g.L < E.modelOf(p).g.L, p.key + ': потери после шага не упали');
  }
  assert.ok(grads > 300, String(grads));
});

test('движок: PMI и косинус соседств, шум c^{3/4}, позиции, RoPE и поиск — по определениям', () => {
  for (const p of G.bankProblems('ru')) {
    const s = p[p.kind];
    const g = E.modelOf(p).g;
    if (p.kind === 'cooc') {
      const V = [...new Set(s.tokens)];
      const X = V.map((a) => V.map((b) => s.tokens.reduce((q, t, i) => q + s.tokens.filter((u, j) => t === a && u === b && j !== i && Math.abs(i - j) <= s.m).length, 0)));
      const sum = X.map((r) => r.reduce((a, b) => a + b, 0));
      const D = sum.reduce((a, b) => a + b, 0);
      const row = (a) => X[a].map((x, j) => (x ? Math.max(0, Math.log((x * D) / (sum[a] * sum[j]))) : 0));
      const [a, b] = [row(V.indexOf(s.a)), row(V.indexOf(s.b))];
      assert.equal(g.D, D, p.key);
      near(g.c, dot(a, b) / (len(a) * len(b)), p.key + ' косинус');
    }
    if (p.kind === 'sgns' && s.counts) { const w = s.counts.map((c) => c ** 0.75); w.forEach((x, i) => near(g['q' + (i + 1)], x / w.reduce((a, b) => a + b, 0), p.key)); }
    if (p.kind === 'pos') {
      const w = (i) => s.base ** ((-2 * i) / s.d);
      if (s.mode === 'sin') s.pos.forEach((m, t) => { for (let i = 0; i < s.d; i++) near(g['p' + (t + 1) + '_' + (i + 1)], (i % 2 ? Math.cos : Math.sin)(m * w(i >> 1)), p.key); });
      else {
        const rot = (v, m) => v.map((x, i) => { const t = m * w(i >> 1); return i % 2 ? v[i - 1] * Math.sin(t) + x * Math.cos(t) : x * Math.cos(t) - v[i + 1] * Math.sin(t); });
        near(g.g, dot(rot(s.q, s.pos[0]), rot(s.k, s.pos[1])), p.key);
      }
      near(g.g, g.gs, p.key + ': произведение зависит только от сдвига');
    }
    if (p.kind === 'sent') {
      const v = s.texts.map((ids) => { const A = ids.filter(Boolean).map((i) => s.E[i - 1].slice(0, s.cut || s.E[0].length)); return s.pool === 'max' ? A[0].map((_, j) => Math.max(...A.map((r) => r[j]))) : s.pool === 'mean' ? mean(A) : null; });
      if (v.every(Boolean)) v.slice(1).forEach((x, i) => near(g['c' + (i + 2)], dot(v[0], x) / (len(v[0]) * len(x)), p.key + ' текст ' + (i + 2)));
    }
  }
});

/* ---------------------------------------------------------------- набор */
test('набор: 22 задачи восьми форматов и трёх уровней решаются на трёх языках в обоих режимах', () => {
  assert.equal(MC.embedderBank.length, 22);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 22, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3]);
    assert.deepEqual([...new Set(ps.map((p) => p.kind))].sort(), [...E.KINDS].sort());
    for (const p0 of ps) {
      if (L !== 'ru') assert.doesNotMatch((p0.title + p0.story + p0.idea + JSON.stringify(G.statement(fresh(p0), L, 'guided'))), CYR, p0.key + ' ' + L);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) {
        const p = solveAll(fresh(p0), mode, L, how);
        for (const s of G.plan(p, mode, L)) {
          const e = G.explain(p, s.key, L);
          assert.ok(e && !/undefined|NaN|\[object/.test(e + s.title), p.key + ' ' + s.key);
          if (L !== 'ru') assert.doesNotMatch((e + s.title), CYR, p.key + ' ' + s.key + ' ' + L);
        }
        const S = G.summary(p, L);
        assert.ok(S.rows.length && !/undefined|NaN/.test(JSON.stringify(S)));
      }
      assert.ok(G.howto(p0, L).items.length >= 3);
    }
  }
});

test('типичные ошибки не принимаются и объясняются; подсказки не выдают ответ; справка у каждого поля', () => {
  const whys = new Set();
  const D0 = (L, v) => String(+(+v).toFixed(4)).replace('.', L === 'en' ? '.' : '{,}');
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const D = G.data(p);
    for (const s of G.plan(p, 'guided', L)) {
      const right = {};
      for (const f of s.fields) right[f.key] = f.type === 'num' ? String(f.value) : f.value;
      const h = G.hints(p, s.key, L, 'guided');
      assert.ok(h[0] && h[0].length > 10 && !/undefined|=>/.test(h.join()), p.key + ' ' + s.key);
      for (const f of s.fields) {
        const H = G.fieldHelp(p, s.key, f.key, L, 'guided');
        assert.ok(H && H.t && H.what && H.rule, p.key + ' ' + f.key);
        if (L === 'en') assert.ok(!/\{,\}/.test(JSON.stringify(H)), 'десятичная запятая: ' + f.key);
        assert.ok(G.NUDGE[L][f.help], 'нет «что проверить»: ' + f.help);
        if (f.type === 'num' && h[1]) for (const line of h[1].split('  \n').filter((l) => l.startsWith('$' + f.lhs + ' ='))) assert.notEqual(line.slice(1, -1).split(' = ').pop(), D0(L, f.value), 'подсказка выдаёт ответ: ' + p.key + ' ' + line);
        for (const w of (D.byName[f.name || f.key] || f).wrongs || []) {
          assert.ok(G.WRONG[L][w.why], L + ': нет текста ошибки ' + w.why);
          if (w.v === f.value || (typeof w.v === 'number' && Math.abs(w.v - f.value) < 1e-6 * Math.max(1, Math.abs(f.value)))) continue;
          const r = G.check(p, s.key, Object.assign({}, right, { [f.key]: String(w.v) }), L, 'guided', p.st).fields[f.key];
          assert.ok(!['correct', 'approx'].includes(r.status) && r.msg, p.key + ' ' + f.key + ' ' + w.why + ': ' + JSON.stringify(r));
          whys.add(w.why);
        }
      }
      Object.assign(p.st.in, right);
      p.st.ok[s.key] = 1;
    }
  }
  assert.ok(whys.size >= 12, 'видов ошибок: ' + [...whys]);
});

/* ---------------------------------------------------------------- лист, карточки, разбор */
const tex = (t) => [...String(t).matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const words = (t) => String(t).replace(/\\text\{[^}]*\}/g, '');
test('лист и карточки: арифметика сходится, величины размечены и имеют карточку, понятия есть', () => {
  const Q = MC.embQ;
  let eqs = 0;
  let cards = 0;
  const eq = (tx, m) => { assert.doesNotMatch(tx, /undefined|NaN/, m); const r = arith(tx); eqs += r.checked; assert.equal(r.bad, null, m + ': ' + tx + ' — ' + r.bad); };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const at = Q.graph(p).at;
    const seen = new Set();
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) for (const b of MC.embSheet.sheet(p, L, t).blocks) for (const it of b.items) {
      it.steps.forEach((k) => seen.add(k));
      if (L !== 'ru') assert.doesNotMatch(words(it.title + it.lines.map((l) => l.text || '').join()), CYR, p.key);
      for (const l of it.lines) {
        for (const x of [l, ...(l.more || [])]) (x.tex ? [x.tex] : tex(x.text)).forEach((y) => eq(y, p.key + ' ' + it.title));
        (l.c || []).forEach((x) => assert.ok(MC.nnBase.CONCEPTS[x], 'понятие ' + x));
      }
    }
    G.plan(p, 'guided', L).forEach((s) => assert.ok(seen.has(s.key), p.key + ': шага нет на листе ' + s.key));
    for (const q of Q.graph(p).list) {
      const I = Q.info(p, q.name, L);
      assert.ok(I && I.kind && I.what, p.key + ' ' + q.name);
      for (const x of I.from) {
        eq(x, p.key + ' карточка ' + q.name);
        for (const k of Q.mark(x, Q.ctxOf(p, 0)).matchAll(/nn=([^}]*)/g)) assert.ok(at.has(k[1]), p.key + ': нет величины ' + k[1]);
      }
      if (L !== 'ru') assert.doesNotMatch(words(I.kind + I.what + I.notes.join()), CYR, p.key + ' ' + q.name);
      cards++;
    }
  }
  assert.ok(eqs > 3000 && cards > 2000, eqs + ' ' + cards);
});

test('«Что по чему»: каждая пара — как сдвиг величины, накопленные — как у движка', () => {
  const W = MC.nnWbw;
  let pairs = 0;
  for (const p of G.bankProblems('ru')) {
    if (!E.trainable(p.kind)) continue;
    const M = W.model(fresh(p), 0);
    const bars = W.backward(M);
    for (const id of M.ids) {
      if (id !== 'L') near(bars[id], M.bar[id], p.key + ' ' + id);
      for (const T of M.ids) if (M.BY[T].in) { const d = W.deriv(M, T, id); near(d, W.nudge(M, T, id).q, p.key + ' ∂' + T + '/∂' + id, 1e-4 * Math.max(1, Math.abs(d))); pairs++; }
    }
  }
  assert.ok(pairs > 3000, String(pairs));
});

test('«Что если»: каждый ползунок меняет условие, вывод — на языке страницы и из чисел', () => {
  const D = MC.embDep;
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const s0 = p[p.kind];
    const b = D.outcome(p, s0);
    const K = D.knobs(p);
    assert.ok((K.length || p.kind === 'cooc') && !b.error, p.key);
    for (const k of K) {
      const s = E.clone(s0);
      const v = k.get(s);
      assert.ok(v >= k.min - 1e-9 && v <= k.max + 1e-9, p.key + ' ' + k.id);
      const h = k.int ? 1 : k.step;
      k.set(s, v + h <= k.max + 1e-9 ? v + h : v - h);
      const t = D.insight(p, k, b, s, L);
      assert.ok((t.length || p.kind === 'pos') && !/undefined|NaN/.test(t.join()), p.key + ' ' + k.id);
      if (L !== 'ru') assert.doesNotMatch(words(t.join()), CYR, p.key + ' ' + k.id);
    }
  }
});

test('разбор по шагам: число шагов — от задачи, тексты и вопросы на трёх языках', () => {
  assert.equal(MC.embWalk.KEYS.length, 9);
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const w = MC.embWalk.walkOf(p, L);
    assert.equal(w.steps.length, w.count, p.key);
    for (const s of w.steps) {
      s.tex.forEach((t) => assert.equal(arith(t).bad, null, p.key + ': ' + t));
      for (const t of [s.title, ...s.text, ...s.qa.flatMap((q) => [q.q, ...q.a])]) {
        assert.ok(t && !/undefined|NaN/.test(t), p.key + ' ' + s.id);
        assert.equal((t.match(/\$/g) || []).length % 2, 0, p.key + ': ' + t);
        if (L !== 'ru') assert.doesNotMatch(words(t), CYR, p.key + ' ' + L);
      }
    }
  }
});

/* ---------------------------------------------------------------- рисунки */
test('3D-модель: бруски не пересекаются, всё в кадре во всех видах, нерешённое — «?»', () => {
  const C3 = MC.cam3d;
  const D = MC.emb3D;
  for (const L of LANGS) for (const p of G.bankProblems(L)) for (const mode of D.MODES(p)) for (const k of MC.embViews.keysOf(p)) for (const nr of [false, true]) {
    const [W, H] = nr ? [340, 380] : [720, 480];
    const S = D.scene(p, k, () => true, L, nr, mode);
    const B = S.boxes;
    assert.ok(B.length || mode === 'space', p.key);
    assert.equal(new Set(B.map((b) => b.id)).size, B.length, p.key + ' ' + k);
    B.forEach((a, i) => B.slice(0, i).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1e-6 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2 - 1e-6, p.key + ' ' + k + ': ' + a.id + ' и ' + b.id)));
    const pts = D.pointsOf(S);
    for (const v of Object.values(nr ? D.VIEW_N : D.VIEW)) {
      const P = C3.projector(C3.fitCam(pts, v.yaw, v.pitch, W, H, D.FOV), W, H);
      pts.forEach((q) => { const t = P(q); assert.ok(t.x > -2 && t.x < W + 2 && t.y > -2 && t.y < H + 2, p.key + ' ' + k + ': за кадром'); });
    }
  }
  const p = of('em-sgns-first');
  const hid = D.scene(p, MC.embViews.keysOf(p).at(-1), () => false, 'ru').boxes;
  assert.ok(hid.some((b) => b.label === '?') && hid.filter((b) => /\.(s|p|L)\d*$/.test(b.id)).every((b) => b.label === '?'));
});

/* ---------------------------------------------------------------- своя задача и лаборатория */
test('«Своя задача»: запись и чтение условия обратны, готовые примеры и случайные числа решаются', () => {
  const C = MC.embedderCustom;
  for (const L of LANGS) {
    for (const p of G.bankProblems(L)) {
      const r = C.read(p.kind, C.write(p.kind, p[p.kind], L), L);
      assert.deepEqual(r.errs, [], L + ' ' + p.key);
      const [a, b] = [E.clone(p[p.kind]), E.clone(r.spec)];
      if (a.classes && a.b.length === 1) { delete a.classes; delete b.classes; }
      assert.deepEqual(b, a, L + ' ' + p.key);
    }
    for (const k of E.KINDS) {
      for (let i = 0; i < 4; i++) { const s = C.randomGood(k, L); assert.ok(s, k); solveAll(fresh(C.problemOf(k, s, L).problem), 'guided', L, 'expr'); }
    }
  }
});

test('лаборатория: word2vec на учебном корпусе находит группы и аналогии, поиск по смыслу — верный текст', () => {
  const Lb = MC.embedderLab;
  const W = MC.w2v;
  LANGS.forEach((L, i) => {
    const list = W.sents(Lb.corpusOf(L));
    const M = W.fit(list, Lb.opt(Lb.DEF));
    assert.deepEqual([...M.v(W.PAIRS(L)[0][0][0])], [...W.fit(list, Lb.opt(Lb.DEF)).v(W.PAIRS(L)[0][0][0])], 'то же зерно — те же векторы');
    const pr = W.purity(M, W.GROUPS(L));
    assert.ok(pr.ok / pr.all > 0.9, L + ' ' + JSON.stringify(pr));
    const [x, y] = W.PAIRS(L)[0];
    const abc = [x[1], x[0], y[0]];
    const A = W.analogy(M, ...abc);
    const rows = [1, 16].map((d) => Lb.dimRow(W.fit(list, { ...Lb.opt(Lb.DEF), d }), L));
    const share = W.pca(Lb.mapWords(M, true, L).map((q) => W.unit(M.v(q)))).share;
    const F = Lb.FIND[i];
    F.q.forEach(([q, want]) => { const R = Lb.search(M, F.docs, q).rows; assert.equal(R.reduce((a, b) => (b.m > a.m ? b : a)).i, want, L + ': ' + q); });
    for (const t of [Lb.trainReport(M, true, share, L), Lb.nearReport(M, x[0], L), Lb.anaReport(M, A, abc, true, L), Lb.findReport(Lb.search(M, F.docs, F.q[0][0]), L), Lb.dimReport(rows, L), Lb.posReport(Lb.posData(20, 32, 10000), 20, 32, L)]) {
      assert.ok(t.length > 20 && !/undefined|NaN/.test(t), t);
      if (L !== 'ru') assert.doesNotMatch(t, CYR);
    }
  });
  const a = Array.from({ length: 6 }, (_, k) => Math.sin(k));
  const b = Array.from({ length: 6 }, (_, k) => Math.cos(2 * k));
  near(dot(Lb.rotate(a, 3, 100), Lb.rotate(b, 10, 100)), dot(Lb.rotate(a, 20, 100), Lb.rotate(b, 27, 100)), 'RoPE: важен только сдвиг');
});

/* ---------------------------------------------------------------- страницы */
test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('embedder');
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/embedder/index.html', en: 'en/trainers/embedder/index.html', uz: 'uz/trainers/embedder/index.html' };
  const shape = (h) => ({ ids: [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), math: (h.match(/\$/g) || []).length, tags: [...h.slice(h.indexOf('<body')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]) });
  const scripts = (h) => h.match(/data-scripts="([^"]+)"/)[1].split(',');
  const base = (h) => scripts(h).map((q) => path.basename(q));
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('embedder', '', L), f);
    const h = read(f);
    assert.deepEqual(shape(h), shape(read(files.ru)), L);
    assert.deepEqual(base(h), base(read(files.ru)), L);
    for (const q of scripts(h)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    assert.ok(h.includes(' ' + MC.embedderBank.length + ' '), f + ': число задач набора');
    for (const t of ['tText', 'tNear', 'tFind', 'tDim', 'tPos'].map((k) => MC.embedderLab.TXT[L][k])) assert.ok(h.includes(t), f + ': ' + t);
    if (L !== 'ru') assert.ok(!CYR.test(h), L + ': кириллица');
  }
  const conf = MC.trainerConf;
  assert.deepEqual([conf.core === G, conf.views === MC.embViews, conf.store, conf.host], [true, true, 'embedder-trainer', 'em']);
});
