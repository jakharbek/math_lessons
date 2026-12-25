// Тесты тренажёра «Экстремумы» (trainers/extremum): экстремумы — против прямого перебора значений, набор на трёх языках в обоих
// режимах, типичные ошибки, варианты записи ответа, подсказки без ответа, лист, карточки, понятия, разбор, «Что если»,
// рисунки и 3D, разбор любой функции, навыки с бесконечными вопросами, «Своя задача», лаборатория, страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const NN = 'trainers/neural-net/';
const FILES = ['engine', 'extremum', 'steptext', 'help', 'texts', 'base', 'sheet', 'bank', 'exttr', 'quant', 'map', 'views', 'solve', 'net3d', 'walk', 'dep', 'lab', 'skills', 'custom'];
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', NN + 'mathbase.js', NN + 'symbols.js', NN + 'sheet.js', NN + 'walkp.js',
  'trainers/backprop/bp.js', 'trainers/loss/kit.js', 'trainers/limit/series.js', 'trainers/limit/limit.js', 'trainers/limit/drill.js', 'trainers/limit/chart.js',
  ...FILES.map((x) => 'trainers/extremum/' + x + '.js')]) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.extTrainer._pure;
const E = MC.extremum;
const N = MC.extEngine;
const X = MC.expr;
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
// «is undefined» — обычные слова английского текста; значение undefined ловят русский и узбекский тексты
const BAD = { test: (t) => /NaN|\[object|=>|\$\{|(?<!(?:is|be|are|was|not) |“)undefined(?!:| there)/.test(String(t)) };
const clean = (t, m) => assert.ok(!BAD.test(t), m + ': ' + String(t).slice(0, 300));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const near = (a, b, m, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);
const BANK = Object.fromEntries(LANGS.map((L) => [L, G.bankProblems(L)]));
const of = (key, L = 'ru') => BANK[L].find((p) => p.key === key);
const words = (t) => String(t).replace(/\\text\{[^}]*\}/g, '');
const texIn = (t) => [...String(t).matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const F = (s) => { const c = X.compile(s, ['x', 'y']); assert.ok(c.ok, s); return (x, y) => X.evaluate(c.ast, { x, y }); };
const fresh = (p0) => {
  const p = Object.assign({}, p0, { st: null });
  G.stOf(p);
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  return p;
};
const rightOf = (f) => (f.type === 'num' ? String(f.value) : f.value);
function solveAll(p, mode, L, how) {
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  for (const s of G.plan(p, mode, L)) {
    const a = {};
    for (const f of s.fields) {
      const e = how === 'expr' && f.type === 'num' ? G.exprFor(p, s.key, f.key, mode) : null;
      a[f.key] = e && e.src ? e.src : rightOf(f);
    }
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(r.fields).slice(0, 400));
    p.st.ok[s.key] = 1;
  }
  return p;
}
/** Тип точки по соседям — без производной. */
const typeAt = (f, x, h0 = 1e-2) => {
  const y = f(x);
  const k = [-1, 1].flatMap((s) => [h0, h0 / 3].map((h) => Math.sign(f(x + s * h) - y)));
  return k.every((v) => v < 0) ? 'max' : k.every((v) => v > 0) ? 'min' : 'none';
};
const Q = JSON.stringify;

/* ---------------------------------------------------------------- движок против перебора */
test('движок: критические точки и их типы — те же, что видит перебор значений', () => {
  let seen = 0;
  for (const p of G.bankProblems('ru')) {
    const M = E.dataOf(p).lm;
    if (!M.C || !M.f || !['crit', 'kink', 'second', 'seg', 'line', 'opt', 'param'].includes(p.kind)) continue;
    const f = (x) => N.ev(M.f, x);
    for (const q of M.C.pts) {
      assert.equal(typeAt(f, q.x), q.kind, p.key + ' x = ' + q.x);
      near(f(q.x), q.y, p.key, 1e-9 * Math.max(1, Math.abs(q.y)));
      seen++;
    }
    // ни одного локального экстремума не пропущено: сетка окна
    const [a, b] = M.win;
    const n = 4000;
    const ok = (x) => !M.set || (x > M.set.a + 1e-9 && x < M.set.b - 1e-9);
    for (let i = 1; i < n; i++) {
      const xs = [i - 1, i, i + 1].map((k) => a + ((b - a) * k) / n);
      if (!xs.every(ok)) continue;
      const [u, v, w] = xs.map(f);
      if (![u, v, w].every(Number.isFinite) || Math.max(Math.abs(u), Math.abs(v), Math.abs(w)) > 1e4) continue;
      const e = 1e-9 * Math.max(1, Math.abs(v));
      if ((v > u + e && v > w + e) || (v < u - e && v < w - e)) assert.ok(M.C.pts.some((q) => Math.abs(q.x - xs[1]) < (2 * (b - a)) / n) || (M.poles || []).some((x) => Math.abs(x - xs[1]) < (3 * (b - a)) / n), p.key + ': пропущен экстремум у ' + xs[1]);
    }
  }
  assert.ok(seen > 60, 'точек: ' + seen);
});

test('движок: наибольшее и наименьшее на отрезке и на промежутке — как у густой сетки', () => {
  let seen = 0;
  for (const p of G.bankProblems('ru')) {
    const M = E.dataOf(p).lm;
    if (p.kind === 'plot') {
      const nodes = p.plot.pts.map((t) => t.split(';').map(Number)).map(([x, y]) => ({ x, y }));
      const ys = nodes.map((q) => q.y);
      assert.deepEqual([M.G.M.v, M.G.m.v], [Math.max(...ys), Math.min(...ys)], p.key);
      assert.deepEqual([M.G.M.at, M.G.m.at], [Math.max(...ys), Math.min(...ys)].map((v) => nodes.filter((q) => q.y === v).map((q) => q.x)), p.key);
      continue;
    }
    if (!['seg', 'line', 'opt'].includes(p.kind)) continue;
    const f = (x) => N.ev(M.f, x);
    const { a, b, ca, cb } = M.set;
    const [lo, hi] = [Number.isFinite(a) ? a : -4000, Number.isFinite(b) ? b : 4000];
    const xs = Array.from({ length: 20001 }, (_, i) => lo + ((hi - lo) * i) / 20000);
    for (let k = -9; k <= 3; k += 0.02) xs.push(lo + 10 ** k, hi - 10 ** k, 10 ** k, -(10 ** k));
    M.C.pts.forEach((q) => xs.push(q.x));
    const vs = xs.filter((x) => (x > a || (ca && x === a)) && (x < b || (cb && x === b))).map(f).filter((v) => !Number.isNaN(v));
    const [top, bot] = [vs.reduce((s, v) => Math.max(s, v)), vs.reduce((s, v) => Math.min(s, v))];
    const same = (r, v, s, m) => {
      if (!Number.isFinite(r.v)) return assert.ok(s * v > 3 && Math.sign(r.v) === s, m + ' ' + v + ' ' + r.v);
      assert.ok(s * v <= s * r.v + 1e-7 * Math.max(1, Math.abs(r.v)), m + ': нашлось лучше ' + v + ' при ' + r.v);
      near(v, r.v, m, 2e-2 * Math.max(1, Math.abs(r.v)));
      if (r.has) r.at.forEach((x) => near(f(x), r.v, m + ' в точке ' + x, 1e-8 * Math.max(1, Math.abs(r.v))));
      return seen++;
    };
    const pl = M.plan;
    if (p.kind === 'opt') { near(pl.big ? top : bot, pl.best.v, p.key, 1e-3 * Math.max(1, Math.abs(pl.best.v))); near(f(pl.x), pl.best.v, p.key, 1e-7 * Math.max(1, Math.abs(pl.best.v))); seen++; } else { same(pl.sup, top, 1, p.key + ' наибольшее'); same(pl.inf, bot, -1, p.key + ' наименьшее'); }
  }
  assert.ok(seen > 20, 'проверок: ' + seen);
});

test('движок: две переменные — градиент ноль и тип по кругу; Лагранж — рекорды вдоль линии условия', () => {
  for (const p of G.bankProblems('ru')) {
    const M = E.dataOf(p).lm;
    if (p.kind !== 'two' && p.kind !== 'lagr') continue;
    const f = (x, y) => X.evaluate(M.f, { x, y });
    const h = 1e-4;
    const grad = (g, q) => [(g(q.x + h, q.y) - g(q.x - h, q.y)) / 2 / h, (g(q.x, q.y + h) - g(q.x, q.y - h)) / 2 / h];
    if (p.kind === 'two') {
      for (const q of M.plan.pts) {
        grad(f, q).forEach((v) => near(v, 0, p.key + ' градиент', 1e-5));
        const s = Array.from({ length: 360 }, (_, i) => Math.sign(f(q.x + 0.01 * Math.cos((i * Math.PI) / 180), q.y + 0.01 * Math.sin((i * Math.PI) / 180)) - q.z));
        const t = s.every((v) => v > 0) ? 'min' : s.every((v) => v < 0) ? 'max' : 'saddle';
        assert.equal(q.kind, t, p.key + ' ' + Q(q));
      }
      continue;
    }
    const g = (x, y) => X.evaluate(M.plan.g, { x, y });
    for (const q of M.plan.pts) {
      near(g(q.x, q.y), M.plan.c, p.key + ' условие', 1e-9);
      const [a, b] = [grad(f, q), grad(g, q)];
      [0, 1].forEach((i) => near(a[i], q.l * b[i], p.key + ' ∇f = λ∇g', 1e-5));
    }
    const zs = MC.extMap.along(MC.extMap.lines(g, M.box, M.plan.c, 160)).map((q) => f(q.x, q.y));
    assert.ok(zs.length > 50, p.key);
    if (M.plan.M !== null) { assert.ok(zs.reduce((s, v) => Math.max(s, v)) <= M.plan.M + 2e-2 * Math.max(1, Math.abs(M.plan.M)), p.key + ' максимум'); }
    if (M.plan.m !== null) { assert.ok(zs.reduce((s, v) => Math.min(s, v)) >= M.plan.m - 2e-2 * Math.max(1, Math.abs(M.plan.m)), p.key + ' минимум'); }
  }
});

test('движок: коварные случаи — излом, полюс, перегиб, высшие порядки, предел не достигается', () => {
  const S = (f, s) => { const z = MC.extSolve.analyse(f, s, 'ru'); assert.ok(z.ok, f + ': ' + z.err); return z; };
  assert.deepEqual(S('x^3', '').pts.map((q) => q.kind), ['none']);
  assert.deepEqual(S('abs(x)', '').pts.map((q) => [q.x, q.kind]), [[0, 'min']]);
  assert.deepEqual(S('x^4', '').pts.map((q) => q.kind), ['min']);
  assert.equal(S('1/x', '').pts.length, 0, 'полюс — не критическая точка');
  const z = S('x', '(0; 1)');
  assert.ok(z.sup.v === 1 && !z.sup.has && z.inf.v === 0 && !z.inf.has);
  const e = S('exp(-x)', '[0; inf)');
  assert.ok(e.sup.v === 1 && e.sup.has && e.inf.v === 0 && !e.inf.has);
  const w = S('x^2*exp(-x)', '[0; inf)');
  near(w.sup.v, 4 * Math.exp(-2), 'x²e⁻ˣ', 1e-9);
  assert.ok(!MC.extSolve.analyse('1/x', '[0; 1]', 'ru').ok || !MC.extSolve.analyse('1/x', '[0; 1]', 'ru').sup.has);
});

/* ---------------------------------------------------------------- набор */
test('набор: 64 задачи десяти форматов и трёх уровней решаются на трёх языках в обоих режимах', () => {
  assert.equal(E.KINDS.length, 10);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 64, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3]);
    assert.deepEqual([...new Set(ps.map((p) => p.kind))].sort(), [...E.KINDS].sort());
    for (const p0 of ps) {
      const head = p0.title + p0.story + p0.idea + Q(G.statement(fresh(p0), L, 'guided'));
      clean(head, p0.key);
      assert.ok(!p0.title.includes('$'), 'название задачи стоит и на кнопке — без формул');
      if (L !== 'ru') assert.doesNotMatch(head, CYR, p0.key + ' ' + L);
      if (L === 'en') assert.doesNotMatch(head, /\{,\}\d|operatorname\{(tg|arctg)\}/, p0.key);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) {
        const p = solveAll(fresh(p0), mode, L, how);
        for (const s of G.plan(p, mode, L)) {
          const e = G.explain(p, s.key, L);
          assert.ok((e || s.key === 'v') && !BAD.test(e + s.title), p.key + ' ' + s.key + ': ' + e);
          if (L !== 'ru') assert.doesNotMatch(e + s.title, CYR, p.key + ' ' + s.key + ' ' + L);
        }
        const R = G.summary(p, L);
        assert.ok(R.rows.length && !BAD.test(Q(R)), p.key);
      }
      const h = G.howto(p0, L);
      assert.ok(h.items.length >= 3 && !h.title.includes('$'), p0.key);
    }
  }
});

test('ввод ученика: порядок, повторы, скобки, языки и «нет» — принимаются; опечатка — не ошибка', () => {
  const go = (key, step, field, v, L = 'ru') => {
    const p = fresh(of(key, L));
    // шаги выше — решены: поле может стоять на их числах
    for (const s of G.plan(p, 'guided', L)) { if (s.key === step) break; s.fields.forEach((f) => { p.st.in[f.key] = rightOf(f); }); p.st.ok[s.key] = 1; }
    return G.check(p, step, Object.assign({}, p.st.in, { [field]: v }), L, 'guided', p.st).fields[field];
  };
  const step = G.plan(fresh(of('ex-c-cubic')), 'guided', 'ru').find((s) => s.fields.some((f) => f.role === 'list'));
  const name = step.fields.find((f) => f.role === 'list').key;
  for (const v of ['-2; 2', '2; -2', '−2; 2', '±2', 'x = -2; x = 2', '-2;2;2', '{-2; 2}', '-2 и 2', '-4/2; sqrt(4)']) assert.ok(['correct', 'approx'].includes(go('ex-c-cubic', step.key, name, v).status), v + ': ' + Q(go('ex-c-cubic', step.key, name, v)));
  for (const v of ['2', '-2; 2; 0', 'нет', '-2; 3']) { const r = go('ex-c-cubic', step.key, name, v); assert.ok(r.status === 'wrong' && r.msg, v + ': ' + Q(r)); }
  for (const v of ['-2;; 2)', 'два']) assert.ok(!['correct', 'approx', 'wrong'].includes(go('ex-c-cubic', step.key, name, v).status), v);
  assert.ok(['correct', 'approx'].includes(go('ex-c-cubic', step.key, name, '-2, 2', 'en').status), 'в английском — запятая');
  assert.deepEqual([E.readSet('[-2; 3]').a, E.readSet('[-2, 3]').b, E.readSet('(0; inf)').b, E.readSet('(0; 1]').ca], [-2, 3, Infinity, false]);
});

test('типичные ошибки не принимаются и объясняются; подсказки и обозначения не выдают ответ; справка у каждого поля', () => {
  const whys = new Set();
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const D = G.data(p);
    for (const s of G.plan(p, 'guided', L)) {
      const right = {};
      for (const f of s.fields) right[f.key] = rightOf(f);
      const h = G.hints(p, s.key, L, 'guided');
      assert.ok(h[0] && h[0].length > 10 && !BAD.test(h.join()), p.key + ' ' + s.key + ': ' + h);
      if (L !== 'ru') assert.doesNotMatch(words(h.join()), CYR, p.key + ' ' + s.key);
      for (const f of s.fields) {
        const H = G.fieldHelp(p, s.key, f.key, L, 'guided');
        assert.ok(H && H.t && H.what && H.rule, p.key + ' ' + f.key);
        clean(Q(H), p.key + ' ' + f.key);
        if (L === 'en') assert.ok(!/\{,\}/.test(Q(H)), 'десятичная запятая: ' + f.key);
        if (L !== 'ru') assert.doesNotMatch(words(Q(H)), CYR, f.key);
        assert.ok(G.NUDGE[L][f.help], 'нет «что проверить»: ' + f.help);
        if (f.type === 'num' && h[1]) for (const line of h[1].split('  \n').filter((l) => l.startsWith('$' + f.lhs + ' ='))) assert.notEqual(line.slice(1, -1).split(' = ').pop(), G.KIT.ntex(f.value, L, 4), 'подсказка выдаёт ответ: ' + p.key + ' ' + line);
        const F0 = D.byName[f.name || f.key] || f;
        for (const w of F0.wrongs || []) {
          assert.ok(G.WRONG[L][w.why], L + ': нет текста ошибки ' + w.why);
          if (w.v === f.value || (typeof w.v === 'number' && Math.abs(w.v - f.value) < 1e-6 * Math.max(1, Math.abs(f.value)))) continue;
          const r = G.check(p, s.key, Object.assign({}, right, { [f.key]: String(w.v) }), L, 'guided', p.st).fields[f.key];
          assert.ok(!['correct', 'approx'].includes(r.status) && r.msg, p.key + ' ' + f.key + ' ' + w.why + ' ' + w.v + ': ' + Q(r));
          clean(r.msg, p.key);
          whys.add(w.why);
        }
      }
      Object.assign(p.st.in, right);
      p.st.ok[s.key] = 1;
    }
  }
  assert.ok(whys.size >= 15, 'видов ошибок: ' + [...whys]);
});

test('пока критические точки не найдены, их не выдают ни подписи полей, ни таблица рисунка', () => {
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const plan = G.plan(p, 'guided', 'ru');
    const M = E.dataOf(p).lm;
    if (p.kind === 'plot' || p.kind === 'param' || !M.plan) continue;
    const T = MC.extViews.tableOf(p, null, { lang: 'ru', known: () => false });
    const inner = T.rows.flat().filter((c) => /^\$/.test(c));
    assert.ok(p.kind === 'seg' || p.kind === 'line' ? inner.length <= 4 : inner.length === 0, p.key + ' ' + Q(T.rows));
    if (p.kind === 'two') plan.filter((s) => /^p\d/.test(s.key)).forEach((s) => s.fields.forEach((f) => M.plan.pts.forEach((q) => assert.ok(!f.lhs.includes(E.ptT(q, 'ru')), p.key + ' ' + f.lhs))));
  }
});

/* ---------------------------------------------------------------- лист, карточки, разбор */
test('лист и карточки: арифметика сходится, шаги все на листе, понятия и карточки есть', () => {
  const K = MC.extQ;
  let eqs = 0;
  let cards = 0;
  const eq = (tx, m) => { clean(tx, m); if (/\\lim|\\approx|\\infty|\\Rightarrow|\\to|[<>]/.test(tx)) return; const r = arith(tx); eqs += r.checked; assert.equal(r.bad, null, m + ': ' + tx + ' — ' + r.bad); };
  const deep = (l, m, L) => {
    (l.tex ? [l.tex] : texIn(l.text)).forEach((y) => eq(y, m));
    if (L !== 'ru') assert.doesNotMatch(words(l.text || l.tex), CYR, m);
    (l.c || []).forEach((x) => assert.ok(MC.nnBase.CONCEPTS[x], 'понятие ' + x));
    (l.more || []).forEach((x) => deep(x, m, L));
  };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const seen = new Set();
    for (const b of MC.extSheet.sheet(p, L).blocks) for (const it of b.items) {
      it.steps.forEach((k) => seen.add(k));
      if (L !== 'ru') assert.doesNotMatch(words(b.title + it.title), CYR, p.key);
      it.lines.forEach((l) => deep(l, p.key + ' ' + it.title, L));
    }
    G.plan(p, 'guided', L).forEach((s) => assert.ok(seen.has(s.key), p.key + ': шага нет на листе ' + s.key));
    const list = K.graph(p).list;
    const at = new Set(list.map((q) => q.name));
    for (const q of list) {
      const I = K.info(p, q.name, L);
      assert.ok(I && I.kind && I.what, p.key + ' ' + q.name);
      clean(Q(I), p.key + ' ' + q.name);
      if (L !== 'ru') assert.doesNotMatch(words(I.kind + I.what), CYR, p.key + ' ' + q.name);
      for (const x of I.from || []) for (const k of K.mark(x, K.ctxOf(p, 0)).matchAll(/nn=([^}]*)/g)) assert.ok(at.has(k[1]), p.key + ': нет величины ' + k[1]);
      cards++;
    }
  }
  assert.ok(eqs > 100 && cards > 900, eqs + ' ' + cards);
});

test('«Математическая база»: понятия на трёх языках, связи ведут к существующим', () => {
  const C = MC.nnBase.CONCEPTS;
  for (const list of Object.values(MC.extSheet.CONC)) list.forEach((k) => assert.ok(C[k], k));
  for (const [k, c] of Object.entries(C)) {
    (c.rel || []).forEach((r) => assert.ok(C[r], k + ' → ' + r));
    for (const L of ['en', 'uz']) if (c[L]) assert.doesNotMatch(words(Q(c[L])), CYR, k + ' ' + L);
  }
});

test('разбор по шагам: десять задач раздела — по одной на формат; тексты и вопросы на трёх языках', () => {
  assert.deepEqual(MC.extWalk.KEYS.map(([k]) => k), E.KINDS);
  MC.extWalk.KEYS.forEach(([k, key]) => assert.equal(of(key).kind, k));
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const w = MC.extWalk.walkOf(p, L);
    assert.equal(w.steps.length, w.count, p.key);
    for (const s of w.steps) for (const t of [s.title, ...s.text, ...s.qa.flatMap((q) => [q.q, ...q.a])]) {
      assert.ok(t && !BAD.test(t), p.key + ' ' + s.id + ': ' + t);
      assert.equal((t.match(/\$/g) || []).length % 2, 0, p.key + ': ' + t);
      if (L !== 'ru') assert.doesNotMatch(words(t), CYR, p.key + ' ' + L);
    }
  }
});

test('«Что если»: каждое число условия можно сдвинуть, вывод — из новых чисел, отказ — с причиной', () => {
  const D = MC.extDep;
  let [n, lost] = [0, 0];
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const s0 = p[p.kind];
    const base = { p, list: D.listOf(p, L), M: E.dataOf(p).lm };
    for (const q of D.numbersOf(p.kind, s0)) {
      const s = D.withNumber(s0, q, +(q.v + q.step <= q.max ? q.v + q.step : q.v - q.step).toFixed(6));
      const now = D.outcome(p, s, L);
      n++;
      if (now.error) { lost++; assert.ok(now.why.length && !BAD.test(now.why.join()), p.key); continue; }
      now.spec = s;
      const t = D.insight(p, base, now, L).join(' ');
      assert.ok(t && !BAD.test(t), p.key + ' ' + q.field + ': ' + t);
      if (L !== 'ru') assert.doesNotMatch(words(t), CYR, p.key);
    }
  }
  assert.ok(n > 300 && lost < n / 4, 'сдвигов: ' + n + ', без ответа: ' + lost);
});

/* ---------------------------------------------------------------- рисунки */
test('рисунки: виды есть у каждой задачи, таблица полна, радиус соседства верен; 3D — у двух форматов', () => {
  const V = MC.extViews;
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    assert.ok(V.VIEWS(p).length >= 3, p.key);
    const T = V.tableOf(p, null, { lang: 'ru', known: () => true });
    assert.ok(T.rows.length && T.rows.every((r) => r.length === T.head.length && !r.includes('?') && !BAD.test(r.join())), p.key + ' ' + Q(T));
    const has = MC.ext3D.has(p);
    assert.equal(has, p.kind === 'two' || p.kind === 'lagr', p.key);
    if (!has) continue;
    const Z = MC.ext3D.scene(p);
    assert.ok(Z.z[1] > Z.z[0] && Z.x[1] > Z.x[0] && Z.y[1] > Z.y[0], p.key);
    E.dataOf(p).lm.plan.pts.forEach((q) => assert.ok(q.x >= Z.x[0] && q.x <= Z.x[1] && q.y >= Z.y[0] && q.y <= Z.y[1] && q.z >= Z.z[0] - 1e-9 && q.z <= Z.z[1] + 1e-9, p.key + ': точка вне сцены'));
  }
  near(V.radius((x) => x ** 3 - 12 * x, -2, 16, 'max', null), 6, 'x³ − 12x: сосед выше появляется в x = 4', 1e-6);
  assert.equal(V.radius((x) => x * x, 0, 0, 'min', null), Infinity);
});

/* ---------------------------------------------------------------- навыки */
/** Независимая сверка ответа вопроса: q.chk говорит, что считать. */
function verify(q) {
  const c = q.chk;
  const key = q.keys && q.keys[q.i];
  const h3 = 1e-3;
  switch (c.how) {
    case 'value': { const f = F(c.f); let b = -Infinity; for (let i = 0; i <= 4000; i++) { const v = f(c.a + ((c.b - c.a) * i) / 4000); if (Number.isFinite(v)) b = Math.max(b, c.s * v); } return Math.abs(c.s * b - q.v) < 2e-3 * Math.max(1, Math.abs(q.v)); }
    case 'type': return typeAt(F(c.f), c.x) === key;
    case 'zero': { const f = F(c.f); return Math.abs((f(c.x + 1e-4) - f(c.x - 1e-4)) / 2e-4) < 1e-4; }
    case 'crit': {
      const f = F(c.f);
      const y = f(c.x);
      if (!Number.isFinite(y)) return key === 'undef';
      const [l, r] = [(y - f(c.x - 1e-5)) / 1e-5, (f(c.x + 1e-5) - y) / 1e-5];
      const kink = Math.abs(l - r) > 0.05 && Math.abs(l - r) > 1e-2 * Math.max(1, Math.min(Math.abs(l), Math.abs(r)));
      return key === (kink ? 'nod' : Math.abs(l + r) / 2 < 1e-2 ? 'zero' : 'slope');
    }
    case 'deriv': { const f = F(c.d); const [l, r] = [f(c.x - h3), f(c.x + h3)]; return key === (l > 0 && r < 0 ? 'max' : l < 0 && r > 0 ? 'min' : 'none'); }
    case 'dd': { const f = F(c.f); const d = (f(c.x + h3) + f(c.x - h3) - 2 * f(c.x)) / h3 / h3; return Math.abs((f(c.x + h3) - f(c.x - h3)) / 2 / h3) < 1e-3 && key === (Math.abs(d) < 2e-2 ? 'silent' : d > 0 ? 'min' : 'max'); }
    case 'form': {
      const f = F(c.f);
      const v = Array.from({ length: 7200 }, (_, i) => f(Math.cos((i * Math.PI) / 7200), Math.sin((i * Math.PI) / 7200)));
      const [p, n] = [v.some((z) => z > 1e-6), v.some((z) => z < -1e-6)];
      return key === (p && n ? 'saddle' : v.some((z) => Math.abs(z) <= 1e-6) ? 'silent' : p ? 'min' : 'max');
    }
    case 'line': { const f = F(c.f); let b = -Infinity; for (let i = -20000; i <= 20000; i++) { const [x, y] = c.par(i / 1000); b = Math.max(b, c.s * f(x, y)); } return Math.abs(c.s * b - q.v) < 1e-2; }
    case 'sup': {
      // край области как предел: значения ближе и ближе к нему
      const s = E.readSet(c.set);
      const f = F(c.f);
      const T = (v) => (Number.isFinite(v) ? v : Math.sign(v) * 1e6);
      const [a, b] = [T(s.a), T(s.b)];
      const xs = [a, b];
      for (let i = 0; i <= 4000; i++) xs.push(Math.max(a, -60) + ((Math.min(b, 60) - Math.max(a, -60)) * i) / 4000);
      for (let i = -8; i <= 6; i += 0.05) xs.push(a + 10 ** i, b - 10 ** i, 10 ** i, -(10 ** i));
      let [best, at] = [-Infinity, 0];
      for (const x of xs) if ((x > s.a || (s.ca && x === s.a)) && (x < s.b || (s.cb && x === s.b))) { const v = f(x); if (v > best + 1e-12) { best = v; at = x; } }
      const end = (s.ca && at === s.a) || (s.cb && at === s.b);
      const edge = [s.a, s.b].some((e) => (Number.isFinite(e) ? Math.abs(at - e) < 1e-3 : Math.abs(at) > 20));
      return key === (best > 1e5 || (/ln/.test(c.f) && best > 13) ? 'inf' : end ? 'end' : edge ? 'sup' : 'in');
    }
    case 'nodes': {
      const y = c.nodes.map((z) => z.y);
      if (c.want === 'M' || c.want === 'm') { const v = (c.want === 'M' ? Math.max : Math.min)(...y); const g = c.nodes.filter((z) => z.y === v); return g.length === 1 && g[0].x === q.v; }
      return y.slice(1, -1).filter((v, i) => (c.want === 'max' ? v > y[i] && v > y[i + 2] : v < y[i] && v < y[i + 2])).length === q.v;
    }
    case 'point': {
      const i = c.nodes.findIndex((z) => z.x === c.x);
      const y = c.nodes.map((z) => z.y);
      const loc = i > 0 && i < y.length - 1 && ((y[i] > y[i - 1] && y[i] > y[i + 1]) || (y[i] < y[i - 1] && y[i] < y[i + 1]));
      const g = y[i] === Math.max(...y) || y[i] === Math.min(...y);
      return key === (loc ? (g ? 'both' : 'loc') : g ? 'glob' : 'no');
    }
    default: throw new Error('нет сверки ' + c.how);
  }
}
test('навыки: четырнадцать, вопросы не кончаются, ответ каждого сверен независимо, ошибки объяснены', () => {
  const D = MC.limitDrill;
  assert.equal(MC.extSkills.SKILLS.length, 14);
  for (const s of MC.extSkills.SKILLS) {
    const ids = new Set();
    for (let lv = 1; lv <= 3; lv++) for (let seed = 1; seed <= 70; seed++) {
      const q = D.question(s, seed * 7919 + lv, lv);
      const m = s.id + ' ' + lv + ' ' + seed + ': ' + Q([q.tex, q.v, q.keys && q.keys[q.i], q.chk]);
      ids.add(Q([q.tex, q.ask, q.id]));
      assert.ok(verify(q), m);
      for (const L of LANGS) {
        assert.ok(D.check(q, q.type === 'pick' ? q.i : String(q.v), L).ok, m);
        q.wrongs.forEach((w) => { const r = D.check(q, String(w[0]), L); assert.ok(!r.ok && r.why, m + ' ' + w); });
        const i = LANGS.indexOf(L);
        const t = [q.ask || s.ask, q.tex, ...(q.opts || []), ...q.steps].filter(Boolean).map((z) => (Array.isArray(z) ? z[i] : z)).join(' ');
        clean(t, m);
        if (L !== 'ru') assert.doesNotMatch(words(t), CYR, m);
      }
    }
    assert.ok(ids.size >= 40, s.id + ': разных вопросов ' + ids.size);
  }
});

/* ---------------------------------------------------------------- разбор любой функции, «Своя задача», ИИ */
test('разбор введённой функции: пояснения на трёх языках; ошибки ввода названы', () => {
  const A = MC.extSolve;
  for (const L of LANGS) {
    for (const [f, s] of MC.extLab.EXAMPLES) {
      const z = A.analyse(f, s, L);
      assert.ok(z.ok, f + ' ' + s + ': ' + z.err);
      const t = z.say.join(' ');
      assert.ok(t, f);
      clean(t, f);
      if (L !== 'ru') assert.doesNotMatch(words(t), CYR, f);
    }
    for (const [f, s] of [['x+', ''], ['x*y', ''], ['x', '[3; 1]'], ['x', 'abc']]) { const z = A.analyse(f, s, L); assert.ok(!z.ok && z.err && (L === 'ru' || !CYR.test(z.err)), f + ' ' + s); }
  }
});

test('«Своя задача»: запись и чтение условия обратны, случайные задачи решаются', () => {
  const C = MC.extCustom;
  for (const L of LANGS) {
    for (const p of G.bankProblems(L)) {
      const w = C.write(p.kind, p[p.kind], L);
      assert.deepEqual(C.read(p.kind, w, L).errs || [], [], L + ' ' + p.key);
      const v = C.problemOf(p.kind, w, L);
      assert.ok(v.ok, L + ' ' + p.key + ' ' + Q(v.errors));
      const vals = (q) => G.plan(fresh(q), 'guided', L).flatMap((s) => s.fields.map((f) => f.value));
      assert.deepEqual(vals(v.problem), vals(p), L + ' ' + p.key);
    }
    for (const k of E.KINDS) for (let i = 0; i < 6; i++) { const s = C.randomGood(k, L); assert.ok(s, k); const v = C.problemOf(k, s, L); assert.ok(v.ok, k + ' ' + Q(s) + Q(v.errors)); solveAll(fresh(v.problem), 'guided', L, 'expr'); }
  }
});

test('ссылка на серию: задачи возвращаются теми же', () => {
  for (const L of LANGS) {
    const list = G.bankProblems(L).slice(0, 8);
    const back = G.decodeShare(G.encodeShare(list, 'train'), L);
    assert.deepEqual((back.problems || back.list).map((p) => p.key), list.map((p) => p.key));
  }
});

/* ---------------------------------------------------------------- лаборатория */
test('лаборатория: спуск, края, плоские точки, касание, сетка — верны; выводы на трёх языках', () => {
  const B = MC.extLab;
  const txt = [];
  for (const k of Object.keys(B.HILL)) {
    const h = B.HILL[k];
    const m = B.hill(h);
    m.pts.forEach((q) => { if (q.kind !== 'none') assert.equal(typeAt(m.f, q.x, 1e-3), q.kind, k + ' ' + q.x); });
    for (const eta of [0.01, 0.1, 0.6]) { const bs = B.basins(m, eta); for (let i = 0; i <= 8; i++) { const x = h.a + ((h.b - h.a) * i) / 8; LANGS.forEach((L) => B.say.desc(m, B.roll(m, x, eta), bs, x, eta, L).forEach((t) => txt.push([L, t]))); } }
  }
  for (const e of Object.values(B.ENDS)) for (const [a, b] of [[0, 1], [-1, 2], [1, 3]]) for (const [ca, cb] of [[1, 1], [0, 1], [0, 0]]) {
    const q = { a, b, ca: !!ca, cb: !!cb };
    LANGS.forEach((L) => { const z = MC.extSolve.analyse(e, B.setOf(q), L); if (z.ok) B.say.ends(z, q, L).forEach((t) => txt.push([L, t])); });
  }
  for (const k of [-2, -0.05, 0, 0.5]) for (const n of [3, 4, 5, 6]) for (const s of [1, -1]) {
    const z = B.flat(k, n, s);
    const sg = z.kind === 'min' ? 1 : -1;
    if (z.kind !== 'none') { let r = 0; for (let x = 1e-3; x < 5 && sg * z.f(x) > 0 && sg * z.f(-x) > 0; x += 1e-3) r = x; near(Math.min(z.r, 4.999), r, 'радиус ' + [k, n, s], 3e-3); }
    LANGS.forEach((L) => B.say.flat(k, n, s, L).forEach((t) => txt.push([L, t])));
  }
  for (const g of Object.keys(B.TAN)) {
    const m = B.tan(B.TAN[g]);
    B.price(m).rows.forEach((r) => assert.ok(Number.isFinite(r.fact), g));
    const a = B.spot(m, B.placeOf(m, m.pl.pts[0])).ang;
    assert.ok(Math.min(a, 180 - a) < 4, g + ': в лучшей точке градиенты параллельны, угол ' + a);
    for (const u of [0, 0.3, 0.7, 1]) LANGS.forEach((L) => B.say.tan(m, B.spot(m, u), L).forEach((t) => txt.push([L, t])));
  }
  for (const g of Object.keys(B.TOP)) for (const n of [3, 12, 50, 200]) LANGS.forEach((L) => B.say.grid(g, n, L).forEach((t) => txt.push([L, t])));
  assert.ok(B.cost(B.TOP.smooth, 160) < B.cost(B.TOP.smooth, 10));
  for (const [L, t] of txt) { assert.ok(t && !BAD.test(t) && !/Infinity|\+-|--/.test(t), L + ': ' + t); if (L !== 'ru') assert.doesNotMatch(words(t), CYR); if (L === 'en') assert.doesNotMatch(t, /\{,\}/); }
  for (const p of G.bankProblems('ru')) { const z = B.fromProblem(p); if (z && z.tab === 'calc') assert.ok(MC.extSolve.analyse(z.f, z.set, 'ru').ok, p.key); }
});

/* ---------------------------------------------------------------- страницы */
test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('extremum');
  assert.equal(tr.lesson, '2.2');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/extremum/index.html', en: 'en/trainers/extremum/index.html', uz: 'uz/trainers/extremum/index.html' };
  const shape = (h) => ({ ids: [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), math: (h.match(/\$/g) || []).length, tags: [...h.slice(h.indexOf('<body')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]) });
  const scripts = (h) => h.match(/data-scripts="([^"]+)"/)[1].split(',');
  const base = (h) => scripts(h).map((q) => path.basename(q));
  LANGS.forEach((L, i) => {
    const f = files[L];
    assert.equal(MC.course.trainerHref('extremum', '', L), f);
    const h = read(f);
    assert.deepEqual(shape(h), shape(read(files.ru)), L);
    assert.deepEqual(base(h), base(read(files.ru)), L);
    for (const q of scripts(h)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    for (const m of h.matchAll(/href="(\.\.[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), m[1])), f + ': ' + m[1]);
    assert.ok(h.includes('64'), f + ': число задач набора');
    assert.deepEqual([...h.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]), ['first', 'order', 'solve', 'skills', 'walk', 'formulas', 'traps', 'syntax', 'how', 'extremum-test'], f + ': разделы');
    for (const t of Object.values(MC.extLab.T.tabs || {})) assert.ok(h.includes(t[i]), f + ': ' + t[i]);
    if (L !== 'ru') assert.ok(!CYR.test(h), L + ': кириллица');
    if (L === 'uz') assert.doesNotMatch(h, /[og]'/, 'апостроф вместо ‘');
  });
  const conf = MC.trainerConf;
  assert.deepEqual([conf.core === G, conf.views === MC.extViews, conf.store, conf.host], [true, true, 'extremum-trainer', 'ex']);
});
