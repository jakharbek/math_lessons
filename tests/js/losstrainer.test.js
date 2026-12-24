// Тесты тренажёра «Функции потерь» (trainers/loss): потери против формул, написанных заново, все производные — против
// разностных, сторона роста — против значений слева и справа, набор на трёх языках (числом и записью через имена, в обоих
// режимах), типичные ошибки, подсказки без ответа, лист, карточки, «Что по чему», «Что если», разбор, 3D-модель, раздел «Куда
// растёт loss», «Своя задача», лаборатория, страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const LS = 'trainers/loss/';
const NN = 'trainers/neural-net/';
const FILES = ['loss', 'help', 'steptext', 'texts', 'bank', 'losstr', 'base', 'sheet', 'quant', 'curve', 'kit', 'views', 'dep', 'net3d', 'walk', 'growth', 'lab', 'custom'];
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'assets/js/cam3d.js', NN + 'mathbase.js', NN + 'symbols.js', NN + 'wbw.js', NN + 'walkp.js',
  'trainers/backprop/bp.js', ...FILES.map((x) => LS + x + '.js')]) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.lossTrainer._pure;
const E = MC.loss;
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
const lsm = (v, k) => v[k] - Math.log(v.reduce((s, x) => s + Math.exp(x), 0)); // ln softmax
const lsig = (x) => -Math.log(1 + Math.exp(-x));
const sg = (x) => 1 / (1 + Math.exp(-x));
const sum = (a) => a.reduce((x, y) => x + y, 0);
/** Потери по определению; N — параметры, s — условие. */
const LOSS = {
  grow: (N, s) => sum(N.w.map((w, j) => s.a[j] * ((s.f === 'well' ? w * w : w) - s.c[j]) ** 2)) + s.d,
  reg: (N, s) => sum(s.x.map((x, i) => {
    const e = N.w[0] * x + N.b[0] - s.y[i];
    return { mse: e * e, mae: Math.abs(e), huber: Math.abs(e) <= s.kappa ? (e * e) / 2 : s.kappa * (Math.abs(e) - s.kappa / 2), logcosh: Math.log((Math.exp(e) + Math.exp(-e)) / 2), quantile: Math.max((s.tau - 1) * -e, -s.tau * e) }[s.loss];
  })) / s.x.length,
  bin: (N, s) => {
    const z = sum(N.w.map((w, j) => w * s.x[j])) + N.b[0];
    const [a, y] = [sg(z), s.y];
    const t = y * (1 - (s.eps || 0)) + (s.eps || 0) / 2;
    const pt = y ? a : 1 - a;
    return { bce: () => -(y * lsig(z) + (1 - y) * lsig(-z)), mse: () => (a - y) ** 2, wbce: () => -(s.omega * y * lsig(z) + (1 - y) * lsig(-z)), focal: () => -s.alpha * (1 - pt) ** s.gamma * Math.log(pt), smooth: () => -(t * lsig(z) + (1 - t) * lsig(-z)), hinge: () => Math.max(0, 1 - (2 * y - 1) * z) }[s.loss]();
  },
  multi: (N, s) => {
    const z = N.b.map((b, c) => sum(s.x.map((x, i) => x * N.W[i][c])) + b);
    const C = z.length;
    if (s.eps) return -sum(z.map((_, c) => ((c === s.y - 1 ? 1 - s.eps : 0) + s.eps / C) * lsm(z, c)));
    return -(s.omega ? s.omega[s.y - 1] : 1) * lsm(z, s.y - 1);
  },
  dice: (N, s) => { const p = s.x.map((x) => sg(N.w[0] * x + N.b[0])); return 1 - (2 * sum(p.map((v, i) => v * s.y[i])) + s.eps) / (sum(p) + sum(s.y) + s.eps); },
  triplet: (N, s) => { const D = (a, b) => sum(a.map((v, i) => (v - b[i]) ** 2)); return Math.max(0, D(N.a, N.p) - D(N.a, N.q) + s.m); },
};

test('движок: потери — по определению, градиенты — как разностные, сторона роста — где потери больше, шаг — против неё', () => {
  let grads = 0;
  const cases = G.bankProblems('ru').filter((p) => E.trainable(p.kind));
  if (MC.lossCustom) for (const k of E.TRAIN) for (let i = 0; i < 6; i++) { const p = MC.lossCustom.problemOf(k, MC.lossCustom.randomGood(k, 'ru'), 'ru').problem; p.key = k + ' случайная ' + i; cases.push(p); }
  for (const p of cases) {
    const s = p[p.kind];
    for (let n = 0; n <= s.steps; n++) {
      const M = E.modelOf(p, n);
      near(M.g.L, LOSS[p.kind](M.net, s), p.key + ' L' + n);
      for (const q of M.nodes.filter((x) => x.kind === 'param')) {
        const at = (h) => { const N = E.clone(M.net); const z = E.slot(p.kind, N, q.id); z.set(z.get() + h); return LOSS[p.kind](N, s); };
        const d = (at(1e-5) - at(-1e-5)) / 2e-5;
        near(M.bar[q.id], d, p.key + ' ∂L/∂' + q.id, 1e-5 * Math.max(1, Math.abs(d)));
        const side = E.sideOf(M.bar[q.id]);
        if (side !== 'flat') assert.ok(side === 'right' ? at(1e-5) > at(-1e-5) : at(1e-5) < at(-1e-5), p.key + ': сторона роста ' + q.id);
        if (n < s.steps) {
          const w1 = E.modelOf(p, n + 1).g[q.id];
          near(w1, M.g[q.id] - s.eta * M.bar[q.id], p.key + ' шаг ' + q.id);
          if (side !== 'flat') assert.ok(side === 'right' ? w1 < M.g[q.id] : w1 > M.g[q.id], p.key + ': шаг против роста');
        }
        grads++;
      }
    }
    if (s.steps && !/случайная|ls-grow-far|ls-triplet-zero/.test(p.key)) assert.ok(E.modelOf(p, 1).g.L < E.modelOf(p).g.L, p.key + ': потери после шага не упали');
  }
  assert.ok(grads > 100, String(grads));
});

test('движок: MSE против BCE и расхождения — по определениям; числа из диалога', () => {
  const v = E.modelOf(of('ls-versus-75')).g;
  near(v.a, 0.0066929, 'a', 1e-6);
  near(v.gam, -1.986614, '∂MSE/∂a', 1e-6);
  near(v.gzm, -0.0132074, '∂MSE/∂z', 1e-6);
  near(v.gab, -149.4132, '∂BCE/∂a', 1e-3);
  near(v.gzb, -0.9933071, '∂BCE/∂z', 1e-6);
  near(v.r, 75.2, 'отношение', 0.05);
  for (const p of G.bankProblems('ru').filter((q) => q.kind === 'dist')) {
    const { p: P, q: Q } = p.dist;
    const g = E.modelOf(p).g;
    near(g.H, -sum(P.map((x) => x * Math.log(x))), 'H');
    near(g.C, -sum(P.map((x, i) => x * Math.log(Q[i]))), 'CE');
    near(g.K, sum(P.map((x, i) => x * Math.log(x / Q[i]))), 'KL');
    near(g.R, sum(Q.map((x, i) => x * Math.log(x / P[i]))), 'KL обратный');
    assert.ok(g.K > 0 && g.C > g.H);
  }
});

/* ---------------------------------------------------------------- набор */
test('набор: 30 задач восьми форматов и трёх уровней решаются на трёх языках в обоих режимах', () => {
  assert.equal(MC.lossBank.length, 30);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 30, L);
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
  assert.ok(whys.size >= 40, 'видов ошибок: ' + [...whys]);
});

/* ---------------------------------------------------------------- лист, карточки, разбор */
const tex = (t) => [...String(t).matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const words = (t) => String(t).replace(/\\text\{[^}]*\}/g, '');

/* ---------------------------------------------------------------- лист, карточки, разбор */
test('лист и карточки: арифметика сходится, величины размечены и имеют карточку, понятия есть', () => {
  const Q = MC.lossQ;
  let eqs = 0;
  let cards = 0;
  const eq = (tx, m) => { assert.doesNotMatch(tx, /undefined|NaN/, m); const r = arith(tx); eqs += r.checked; assert.equal(r.bad, null, m + ': ' + tx + ' — ' + r.bad); };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const at = Q.graph(p).at;
    const seen = new Set();
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) for (const b of MC.lossSheet.sheet(p, L, t).blocks) for (const it of b.items) {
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
  assert.ok(pairs > 1500, String(pairs));
});

test('«Что если»: каждый ползунок меняет условие, вывод — на языке страницы и из чисел', () => {
  const D = MC.lossDep;
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const s0 = p[p.kind];
    const b = D.outcome(p, s0);
    const K = D.knobs(p);
    assert.ok(K.length && !b.error, p.key);
    for (const k of K) {
      const s = E.clone(s0);
      const v = k.get(s);
      assert.ok(v >= k.min - 1e-9 && v <= k.max + 1e-9, p.key + ' ' + k.id);
      const h = k.int ? 1 : k.step;
      k.set(s, v + h <= k.max + 1e-9 ? v + h : v - h);
      const t = D.insight(p, k, b, s, L);
      assert.ok(t.length && !/undefined|NaN/.test(t.join()), p.key + ' ' + k.id);
      if (L !== 'ru') assert.doesNotMatch(words(t.join()), CYR, p.key + ' ' + k.id);
    }
  }
});

test('разбор по шагам: число шагов — от задачи, тексты и вопросы на трёх языках', () => {
  assert.equal(MC.lossWalk.KEYS.length, 9);
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const w = MC.lossWalk.walkOf(p, L);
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
test('3D-модель: у каждой пары осей высота — потери движка, наклоны — разностные, точка и новая точка в пределах сетки', () => {
  const D = MC.loss3D;
  for (const p of G.bankProblems('ru')) {
    const N = E.trainable(p.kind) ? p[p.kind].steps : 0;
    for (let n = 0; n <= N; n++) D.axesOf(p).forEach((A, i) => {
      const S = D.scene(p, n, i);
      const g = D.grid(S, 22);
      const m = p.key + ' ' + n + ' ' + JSON.stringify(A);
      assert.ok(Number.isFinite(g.z[0]) && g.z[1] > g.z[0], m);
      [S.at, S.to].filter(Boolean).forEach((q) => {
        const L = S.f(...q);
        assert.ok(L >= g.z[0] - 1e-9 && L <= g.z[1] + 1e-9, m + ': высота ' + L);
        q.forEach((v, k) => assert.ok(v >= [S.x, S.y][k][0] - 1e-9 && v <= [S.x, S.y][k][1] + 1e-9, m + ': за краем'));
      });
      if (S.to && A.k === 'two') near(S.f(...S.at), E.runOf(p, n)[n].g.L, m, 1e-9);
      if (!S.g) return;
      const h = 1e-5;
      const d = [(S.f(S.at[0] + h, S.at[1]) - S.f(S.at[0] - h, S.at[1])) / (2 * h), (S.f(S.at[0], S.at[1] + h) - S.f(S.at[0], S.at[1] - h)) / (2 * h)];
      near(d[0], S.g[0], m, 1e-4 * (1 + Math.abs(d[0])));
      if (A.k === 'two') near(d[1], S.g[1], m, 1e-4 * (1 + Math.abs(d[1])));
    });
  }
});

/* ---------------------------------------------------------------- куда растёт loss */
test('«Куда растёт loss»: числа диалога, сторона роста — по соседним значениям, правило с «если» и без него — одно', () => {
  const W = MC.lossGrowth;
  for (const [id, F] of Object.entries(W.FN)) {
    for (let w = F.xr[0] + 0.13; w < F.xr[1]; w += 0.37) {
      const g = F.d(w);
      if (g == null) continue;
      near(g, W.quot((x) => (F.f(x + 1e-6) + F.f(x)) / 2, w - 5e-7, 1e-6), id + ' ' + w, 1e-3);
      if (Math.abs(g) < 1e-2) continue;
      const P = W.probe(F, w, 1e-4);
      assert.equal(P.s, P.Lp > P.Lm ? 1 : -1, id + ' ' + w);
      assert.ok(Math.sign(P.x1 - w) === -P.s, 'шаг — в другую сторону');
      near(W.withIf(w, g, 0.1), W.noIf(w, g, 0.1), id);
    }
  }
  const sq = W.FN.sq;
  assert.deepEqual([W.probe(sq, -3, 0.1).s, W.probe(sq, 3, 0.1).s, W.probe(sq, 0, 0.1).s], [-1, 1, 0]);
  near(W.quot(sq.f, 3, 0.01), 6.01, 'проба вправо'); near(W.quot(sq.f, 3, -0.01), 5.99, 'проба влево — тот же знак');
  assert.deepEqual([W.quot(W.FN.abs.f, 0, 0.1), W.quot(W.FN.abs.f, 0, -0.1), W.FN.abs.d(0)], [1, -1, null], 'излом: ответы сторон разные');
  assert.deepEqual(W.TWO.g(0.5, 0.5).map((g) => +(0.5 - 0.1 * g).toFixed(9)), [0.7, 0.4], 'одна формула: 0,5 → 0,7 и 0,5 → 0,4');
  // минимум, где потери не ноль: 4 → 3 → 2,5 → 2,25 → 2,125
  assert.deepEqual(W.descend({ f: (w) => (w - 2) ** 2 + 1, d: (w) => 2 * (w - 2) }, 4, 0.25, 4).map((q) => q.w), [4, 3, 2.5, 2.25, 2.125]);
  assert.deepEqual(W.descend(sq, 3, 1.5, 1).map((q) => q.w), [3, -6], 'шаг слишком велик');
  near(W.versus(-5, 1).ratio, 1 / (2 * W.versus(-5, 1).s), 'BCE сильнее в 1/(2σ′) раз', 1e-6);
  near(W.versus(-5, 1).ratio, 75.21, 'около 75', 0.01);
  for (const [z, y] of [[-5, 1], [2, 0], [0.3, 1]]) {
    const V = W.versus(z, y);
    for (const k of ['mse', 'bce']) near(V.gz[k], (W.versus(z + 1e-5, y).L[k] - W.versus(z - 1e-5, y).L[k]) / 2e-5, k, 1e-6);
    assert.equal(Math.sign(V.gz.mse), Math.sign(V.gz.bce), 'цель у них одна');
  }
  const C = W.chain(2, 0.5, 0, 1, 1e-5);
  near(C.dL / 1e-5, C.g, 'цепочка: ΔL ≈ g·Δw', 1e-4);
  near(W.rare(100, 5, 1).p, 0.05, 'редкий класс'); assert.ok(W.rare(100, 5, 30).says);
  for (const L of LANGS) {
    const S = W.say;
    const all = [];
    for (const [id, F] of Object.entries(W.FN)) for (const w of F.pts.concat(-0.7, 1.3)) all.push(S.sign(id, w, 0.1, L), ...[0.5, -0.1, 1e-3].map((h) => S.h(id, w, h, L)));
    for (const a of [-1, 0, 0.5, 1.5, 2]) for (const e of [0.05, 0.5, 1.2]) all.push(S.both(a, 0.5, e, L), S.many(a, 0.4, e, L), S.step(a, e, L));
    for (const z of [-5, 0, 3]) for (const y of [0, 1]) all.push(S.weak(z, y, L), S.chain(W.chain(z, 0.5, 0.1, y, 0.01), L));
    for (const k of [1, 5, 50]) for (const o of [1, 10, 100]) all.push(S.rare(k, o, L));
    for (const t of all.flat()) { assert.ok(t.length > 10 && !/undefined|NaN|Infinity/.test(t), L + ': ' + t); assert.equal(t.split('$').length % 2, 1, t); if (L !== 'ru') assert.doesNotMatch(t, CYR); }
  }
});

/* ---------------------------------------------------------------- своя задача и лаборатория */
test('«Своя задача»: запись и чтение условия обратны, случайные числа решаются', () => {
  const C = MC.lossCustom;
  for (const L of LANGS) {
    for (const p of G.bankProblems(L)) {
      const r = C.read(p.kind, C.write(p.kind, p[p.kind], L), L);
      assert.deepEqual(r.errs, [], L + ' ' + p.key);
      const v = C.problemOf(p.kind, C.write(p.kind, p[p.kind], L), L);
      assert.ok(v.ok, L + ' ' + p.key);
      const vals = (q) => G.plan(fresh(q), 'guided', L).flatMap((s) => s.fields.map((f) => f.value));
      assert.deepEqual(vals(v.problem), vals(p), L + ' ' + p.key);
    }
    for (const k of E.KINDS) for (let i = 0; i < 4; i++) { const s = C.randomGood(k, L); assert.ok(s, k); solveAll(fresh(C.problemOf(k, s, L).problem), 'guided', L, 'expr'); }
  }
  assert.ok(C.problemOf('reg', { ...C.write('reg', of('ls-reg-mse').reg, 'ru'), x: '1 два' }, 'ru').errors.length);
});

test('лаборатория: прямые — с наименьшими потерями, насыщение, редкий класс, лучшая константа, переобучение', () => {
  const B = MC.lossLab;
  for (const F of [B.REG, B.CLS]) for (const [k, q] of Object.entries(F)) for (const x of [-2.3, -0.4, 0.7, 2.6]) {
    const o = { kappa: 1, tau: 0.8, gamma: 2, omega: 3 };
    near(q.d(x, o), (q.f(x + 1e-6, o) - q.f(x - 1e-6, o)) / 2e-6, k + ' ' + x, 1e-5);
  }
  const O = B.outliers(25, 1);
  for (const k of ['mse', 'mae', 'huber']) {
    const best = B.lossOn(k, O.fits[k], O.xs, O.ys, 1);
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) assert.ok(B.lossOn(k, { w: O.fits[k].w + i * 0.05, b: O.fits[k].b + j * 0.1 }, O.xs, O.ys, 1) >= best - 1e-6, k + ': нашлась прямая лучше');
  }
  assert.ok(Math.abs(O.fits.mse.w - O.base.w) > 4 * Math.abs(O.fits.mae.w - O.base.w));
  const S = B.saturate(-5, 0.5, 400);
  assert.ok(S.at.bce < 30 && S.at.mse > 3 * S.at.bce);
  assert.equal(B.saturate(-5, 0.5, 30).at.mse, null);
  const Q = B.rareRun(0.05, 10, 2);
  assert.deepEqual([Q.k, Q.n], [20, 400]);
  assert.ok(Q.r.wbce.rec > Q.r.bce.rec && Q.r.wbce.acc < Q.r.bce.acc, 'вес меняет цену ошибок');
  const a = B.listOf('1 2 3 4 20');
  const C = B.centers(a, 0.8);
  near(C.mse[0], 6, 'среднее'); near(C.mae[0], 3, 'медиана');
  const q = (c) => sum(a.map((y) => Math.max(0.8 * (y - c), 0.2 * (c - y))));
  for (let c = 0; c <= 21; c += 0.25) assert.ok(q(c) >= q(C.quantile[0]) - 1e-9, 'квантиль');
  for (const d of [3, 9]) {
    const V = B.overfit(d);
    V.pts.slice(1).forEach((p, i) => assert.ok(p.a <= V.pts[i].a + 1e-9, 'потери на обучении не растут'));
    assert.ok(V.last.b >= V.best.b);
  }
  for (const L of LANGS) {
    const all = [B.say.curves('reg', ['mse', 'mae', 'huber'], 2, { kappa: 1, tau: 0.8 }, L), B.say.out(O, L), B.say.out(B.outliers(B.OY[7], 1), L), B.say.sat(-5, S, L), B.say.sat(-5, B.saturate(-5, 0.5, 30), L), B.say.rare(Q, L), B.say.mid(C, 0.8, L), B.say.val(B.overfit(9), L), B.say.val(B.overfit(3), L)];
    for (const t of all) { assert.ok(t.length > 10 && !/undefined|NaN/.test(t), t); assert.equal(t.split('$').length % 2, 1, t); if (L !== 'ru') assert.doesNotMatch(t, CYR); }
  }
});

test('выводы разделов верны на краях ползунков', () => {
  const { say } = MC.lossGrowth;
  const B = MC.lossLab;
  assert.deepEqual(['$75$', '2', '74{,}8', '12', '22', '101'].map(E.raz), ['раз', 'раза', 'раза', 'раз', 'раза', 'раз']);
  // проба через дно или излом: названо настоящее отношение с другой стороны
  assert.match(say.h('sq', 0, 1, 'ru')[1], /отношение \$-1\$/);
  assert.match(say.h('abs', 0.5, -1, 'ru')[1], /не изменились.*отношение \$1\$/);
  // «всегда нет» — доля обычных; равновесие классов названо равновесием
  assert.match(say.rare(5, 1, 'ru'), /95.*не ту цель/);
  assert.match(say.rare(5, 19, 'ru'), /ровно \$p=0\{,\}5\$/);
  assert.match(say.rare(5, 30, 'ru'), /перевешивает/);
  assert.match(say.many(0, 0, 0.4, 'ru')[0], /наклона нет, по \$w_2\$ наклона нет/);
  // одинаковый результат не называют разным
  const same = B.say.rare(B.rareRun(0.05, 1, 2), 'ru');
  assert.match(same, /находят поровну/);
  assert.doesNotMatch(same, /но ложных тревог/);
  assert.doesNotMatch(B.say.rare(B.rareRun(0.5, 10, 2), 'ru'), /почти ничего не говорит/);
  // MAE — точный минимум: перебор прямых через пары точек
  for (const last of [-12, 0, 8.9, 14, 26]) {
    const { xs, ys, fits } = B.outliers(last, 1);
    let best = Infinity;
    xs.forEach((x, i) => xs.forEach((u, j) => { if (j > i) { const w = (ys[j] - ys[i]) / (u - x); best = Math.min(best, B.lossOn('mae', { w, b: ys[i] - w * x }, xs, ys)); } }));
    near(B.lossOn('mae', fits.mae, xs, ys), best, 'MAE при y₈ = ' + last, 1e-6);
  }
});

/* ---------------------------------------------------------------- страницы */
test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('loss');
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/loss/index.html', en: 'en/trainers/loss/index.html', uz: 'uz/trainers/loss/index.html' };
  const shape = (h) => ({ ids: [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), math: (h.match(/\$/g) || []).length, tags: [...h.slice(h.indexOf('<body')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]) });
  const scripts = (h) => h.match(/data-scripts="([^"]+)"/)[1].split(',');
  const base = (h) => scripts(h).map((q) => path.basename(q));
  LANGS.forEach((L, i) => {
    const f = files[L];
    assert.equal(MC.course.trainerHref('loss', '', L), f);
    const h = read(f);
    assert.deepEqual(shape(h), shape(read(files.ru)), L);
    assert.deepEqual(base(h), base(read(files.ru)), L);
    for (const q of scripts(h)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    assert.ok(h.includes(' ' + MC.lossBank.length + ' '), f + ': число задач набора');
    assert.deepEqual([...h.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]), ['lecture', 'growth', 'points', 'order', 'solve', 'walk', 'formulas', 'what-by-what', 'syntax', 'how', 'loss-test'], f + ': разделы');
    for (const t of Object.values(MC.lossLab.T.tabs)) assert.ok(h.includes(t[i]), f + ': ' + t[i]);
    if (L !== 'ru') assert.ok(!CYR.test(h), L + ': кириллица');
  });
  assert.ok(MC.lossBank.every((b) => !JSON.stringify(b.title).includes('$')), 'название задачи стоит и на кнопке — без формул');
  const conf = MC.trainerConf;
  assert.deepEqual([conf.core === G, conf.views === MC.lossViews, conf.store, conf.host], [true, true, 'loss-trainer', 'ls']);
});
