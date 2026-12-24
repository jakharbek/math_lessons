// Тесты тренажёра «Предел» (trainers/limit): движок — против известных пределов и чисел вблизи точки, планы ε–δ и
// последовательностей — против прямого перебора, набор на трёх языках в обоих режимах, типичные ошибки, подсказки без ответа,
// лист, карточки, понятия, «Что если», разбор, рисунки и 3D, «Своя задача», лаборатория, страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const LM = 'trainers/limit/';
const NN = 'trainers/neural-net/';
const FILES = ['series', 'limit', 'steptext', 'help', 'texts', 'base', 'sheet', 'bank', 'limittr', 'quant', 'chart', 'views', 'net3d', 'solve', 'walk', 'dep', 'lab', 'custom'];
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', NN + 'mathbase.js', NN + 'symbols.js', NN + 'sheet.js', NN + 'walkp.js',
  'trainers/backprop/bp.js', 'trainers/loss/kit.js', ...FILES.map((x) => LM + x + '.js')]) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.limitTrainer._pure;
const E = MC.limit;
const S = MC.limSeries;
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
// «is undefined» — обычные слова английского текста; значение undefined ловят русский и узбекский тексты
const BAD = { test: (t) => /NaN|\[object|=>|(?<!(?:is|be|are|was) |“)undefined/.test(String(t)) };
const clean = (t, m) => assert.ok(!BAD.test(t), m + ': ' + String(t).slice(0, 300));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const near = (a, b, m, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);
const of = (key, L = 'ru') => G.bankProblems(L).find((p) => p.key === key);
const words = (t) => String(t).replace(/\\text\{[^}]*\}/g, '');
const texIn = (t) => [...String(t).matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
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
const lim = (f, a, v = 'x') => S.limit(E.comp(f, [v]).ast, S.at(a), { v });

/* ---------------------------------------------------------------- движок */
test('движок: пределы из учебников — точно, вид неопределённости — верный', () => {
  const e = Math.E;
  for (const [f, a, v, form] of [
    ['(x^2+1)/(x+3)', '2', 1, 'num'], ['(x^2-9)/(x-3)', '3', 6, '0/0'], ['1/(x-2)^2', '2', 'inf', 'c/0'], ['1/(x-2)', '2', 'none', 'c/0'],
    ['(3x^2-5x)/(x^2+4)', 'inf', 3, 'inf/inf'], ['sqrt(x^2+6x)-x', 'inf', 3, 'inf-inf'], ['x*ln(x)', '0+', 0, '0*inf'], ['(1+2/x)^x', 'inf', e * e, '1^inf'],
    ['x^x', '0+', 1, '0^0'], ['x^(1/x)', 'inf', 1, 'inf^0'], ['sin(x)/x', '0', 1, '0/0'], ['(1-cos(x))/x^2', '0', 0.5, '0/0'],
    ['(tan(x)-sin(x))/x^3', '0', 0.5, '0/0'], ['ln(1+x)/x', '0', 1, '0/0'], ['(exp(x)-1)/x', '0', 1, '0/0'], ['(sqrt(1+x)-1)/x', '0', 0.5, '0/0'],
    ['(exp(x)-1-x)/x^2', '0', 0.5, '0/0'], ['(x-sin(x))/x^3', '0', 1 / 6, '0/0'], ['sqrt(x^2+1)/x', '-inf', -1, 'inf/inf'], ['sqrt(x^2+1)/x', 'inf', 1, 'inf/inf'],
    ['ln(x)/x', 'inf', 0, 'inf/inf'], ['x^5/exp(x)', 'inf', 0, 'inf/inf'], ['ln(x)^3/sqrt(x)', 'inf', 0, 'inf/inf'], ['exp(x)/x^9', 'inf', 'inf', 'inf/inf'],
    ['cos(x)^(1/x^2)', '0', e ** -0.5, '1^inf'], ['arctan(x)', '-inf', -Math.PI / 2, null], ['abs(x)/x', '0', 'none', null], ['sin(1/x)', '0', 'none', 'osc'],
    ['x*sin(1/x)', '0', 0, null], ['exp(1/x)', '0', 'none', null], ['exp(-1/x^2)/x^7', '0', 0, null], ['1/ln(x)', '0+', 0, null],
  ]) {
    const r = lim(f, a);
    if (typeof v === 'number') { assert.equal(r.kind, 'num', f); near(r.v, v, f, 1e-9); } else assert.equal(r.kind, v, f);
    assert.equal(r.how, 'series', f + ': предел найден разложением, а не по числам');
    if (form) assert.equal(S.form(E.comp(f, ['x']).ast, S.at(a)), form, f);
  }
});

test('движок: предел каждой задачи — туда идут значения функции; односторонние — каждый со своей стороны', () => {
  let seen = 0;
  for (const p of G.bankProblems('ru')) {
    const M = E.dataOf(p).lm;
    if (!M.f || ['path', 'dq', 'sides', 'seq'].includes(p.kind)) continue;
    const f = (x) => E.evalAt(M, x);
    const goes = (r, at) => {
      // расстояние до предела убывает; бесконечность — значения растут по модулю с верным знаком
      const v = at.map(f);
      const m = p.key + ': ' + v.join(' ');
      if (r.kind === 'num') { const d = v.map((y) => Math.abs(y - r.v)); assert.ok(d[2] <= d[0] + 1e-9 && d[2] < (/ln/.test(JSON.stringify(p[p.kind])) ? 0.6 : 0.12) * Math.max(1, Math.abs(r.v)), m); seen++; }
      else if (r.kind !== 'none') { const s = r.kind === 'inf' ? 1 : -1; assert.ok(s * v[2] > s * v[0] && s * v[2] > 3, m); seen++; }
    };
    if (M.pt.inf) goes(M.L, [30, 100, 300].map((x) => x * Math.sign(M.pt.v)));
    else for (const s of M.pt.side ? [M.pt.side] : [-1, 1]) goes((s < 0 ? M.L.left : M.L.right) || M.L, [0.1, 0.01, 0.002].map((h) => M.pt.v + s * h));
  }
  assert.ok(seen > 45, 'проверок: ' + seen);
});

test('планы: окно δ и номер N — наибольшее и наименьшее из годных, производная и пути — по определению', () => {
  for (const p of G.bankProblems('ru')) {
    const M = E.dataOf(p).lm;
    const g = M.plan;
    if (p.kind === 'eps') {
      const [f, a, eps] = [E.comp(p.eps.f, ['x']).ast, S.at(p.eps.a).v, p.eps.eps];
      const err = (h) => Math.abs(E.ev(f, { x: a + h }) - M.L.v);
      for (let i = 1; i <= 400; i++) for (const s of [-1, 1]) assert.ok(err((s * g.dmax * i) / 400.001) < eps + 1e-9, p.key + ': внутри окна');
      assert.ok(Math.max(err(g.dmax * 1.001), err(-g.dmax * 1.001)) > eps, p.key + ': окно шире уже не годится');
      assert.ok(g.d > 0 && g.d <= g.dmax + 1e-9, p.key + ': найденное δ не больше наибольшего');
    }
    if (p.kind === 'seq' && g.N) {
      const f = E.comp(p.seq.f, ['n']).ast;
      const err = (n) => Math.abs(E.ev(f, { n }) - M.L.v);
      for (let n = g.N; n < g.N + 500; n++) assert.ok(err(n) < p.seq.eps + 1e-12 || n === g.N, p.key + ': после N все члены в полосе');
      assert.ok(err(g.N - 1 || 1) >= p.seq.eps - 1e-12 || g.N <= 1, p.key + ': номер — наименьший');
    }
    if (p.kind === 'dq') { const f = E.comp(p.dq.f, ['x']).ast; const h = 1e-5; near(g.K, (E.ev(f, { x: g.a + h }) - E.ev(f, { x: g.a - h })) / (2 * h), p.key, 1e-5 * Math.max(1, Math.abs(g.K))); }
    if (p.kind === 'path') g.ps.forEach((q) => { if (q.lim.kind === 'num') near(g.F(E.ev(q.x, { t: 1e-4 }), E.ev(q.y, { t: 1e-4 })), q.lim.v, p.key, 2e-3); });
  }
});

/* ---------------------------------------------------------------- набор */
test('набор: 45 задач двенадцати форматов и трёх уровней решаются на трёх языках в обоих режимах', () => {
  assert.equal(MC.limitBank.length, 45);
  assert.equal(E.KINDS.length, 12);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 45, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3]);
    assert.deepEqual([...new Set(ps.map((p) => p.kind))].sort(), [...E.KINDS].sort());
    for (const p0 of ps) {
      const head = p0.title + p0.story + p0.idea + JSON.stringify(G.statement(fresh(p0), L, 'guided'));
      clean(head, p0.key);
      if (L !== 'ru') assert.doesNotMatch(head, CYR, p0.key + ' ' + L);
      if (L === 'en') assert.doesNotMatch(head, /\{,\}\d|operatorname\{(tg|arctg)\}/, p0.key);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) {
        const p = solveAll(fresh(p0), mode, L, how);
        for (const s of G.plan(p, mode, L)) {
          const e = G.explain(p, s.key, L);
          assert.ok(e && !BAD.test(e + s.title), p.key + ' ' + s.key);
          if (L !== 'ru') assert.doesNotMatch(e + s.title, CYR, p.key + ' ' + s.key + ' ' + L);
        }
        const R = G.summary(p, L);
        assert.ok(R.rows.length && !BAD.test(JSON.stringify(R)), p.key);
      }
      const h = G.howto(p0, L);
      assert.ok(h.items.length >= 3 && !h.title.includes('$'), p0.key);
    }
  }
});

test('ответ принимается в любой равносильной записи, а предел — словом и знаком', () => {
  for (const [s, k] of [['inf', 'inf'], ['+inf', 'inf'], ['∞', 'inf'], ['-inf', '-inf'], ['-∞', '-inf'], ['нет', 'none'], ['none', 'none'], ['yo‘q', 'none'], ["yo'q", 'none']]) assert.equal((E.readLim(s) || {}).kind, k, s);
  near(E.readLim('sqrt(2)/4').v, Math.SQRT2 / 4, 'корень');
  near(E.readLim('-1,5').v, -1.5, 'запятая');
  assert.equal(S.exact(0.75).src, '3/4');
  assert.match(S.exact(Math.SQRT2 / 4).tex, /sqrt/);
});

test('типичные ошибки не принимаются и объясняются; подсказки не выдают ответ; справка у каждого поля', () => {
  const whys = new Set();
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const D = G.data(p);
    for (const s of G.plan(p, 'guided', L)) {
      const right = {};
      for (const f of s.fields) right[f.key] = rightOf(f);
      const h = G.hints(p, s.key, L, 'guided');
      assert.ok(h[0] && h[0].length > 10 && !BAD.test(h.join()), p.key + ' ' + s.key + ': ' + h);
      for (const f of s.fields) {
        const H = G.fieldHelp(p, s.key, f.key, L, 'guided');
        assert.ok(H && H.t && H.what && H.rule, p.key + ' ' + f.key);
        if (L === 'en') assert.ok(!/\{,\}/.test(JSON.stringify(H)), 'десятичная запятая: ' + f.key);
        if (L !== 'ru') assert.doesNotMatch(words(JSON.stringify(H)), CYR, f.key);
        assert.ok(G.NUDGE[L][f.help], 'нет «что проверить»: ' + f.help);
        if (f.type === 'num' && h[1]) for (const line of h[1].split('  \n').filter((l) => l.startsWith('$' + f.lhs + ' ='))) assert.notEqual(line.slice(1, -1).split(' = ').pop(), G.KIT.ntex(f.value, L, 4), 'подсказка выдаёт ответ: ' + p.key + ' ' + line);
        for (const w of (D.byName[f.name || f.key] || f).wrongs || []) {
          assert.ok(G.WRONG[L][w.why], L + ': нет текста ошибки ' + w.why);
          if (w.v === f.value || (typeof w.v === 'number' && Math.abs(w.v - f.value) < 1e-6 * Math.max(1, Math.abs(f.value)))) continue;
          const r = G.check(p, s.key, Object.assign({}, right, { [f.key]: String(w.v) }), L, 'guided', p.st).fields[f.key];
          assert.ok(!['correct', 'approx'].includes(r.status) && r.msg, p.key + ' ' + f.key + ' ' + w.why + ' ' + w.v + ': ' + JSON.stringify(r));
          whys.add(w.why);
        }
      }
      Object.assign(p.st.in, right);
      p.st.ok[s.key] = 1;
    }
  }
  assert.ok(whys.size >= 25, 'видов ошибок: ' + [...whys]);
});

/* ---------------------------------------------------------------- лист, карточки, разбор */
test('лист и карточки: арифметика сходится, шаги все на листе, понятия и карточки есть', () => {
  const Q = MC.limitQ;
  let eqs = 0;
  let cards = 0;
  const eq = (tx, m) => { clean(tx, m); if (/\\lim|\\approx|\\infty/.test(tx)) return; const r = arith(tx); eqs += r.checked; assert.equal(r.bad, null, m + ': ' + tx + ' — ' + r.bad); };
  const deep = (l, m, L) => {
    (l.tex ? [l.tex] : texIn(l.text)).forEach((y) => eq(y, m));
    if (L !== 'ru') assert.doesNotMatch(words(l.text || l.tex), CYR, m);
    (l.c || []).forEach((x) => assert.ok(MC.nnBase.CONCEPTS[x], 'понятие ' + x));
    (l.more || []).forEach((x) => deep(x, m, L));
  };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const seen = new Set();
    for (const b of MC.limitSheet.sheet(p, L).blocks) for (const it of b.items) {
      it.steps.forEach((k) => seen.add(k));
      if (L !== 'ru') assert.doesNotMatch(words(b.title + it.title), CYR, p.key);
      it.lines.forEach((l) => deep(l, p.key + ' ' + it.title, L));
    }
    G.plan(p, 'guided', L).forEach((s) => assert.ok(seen.has(s.key), p.key + ': шага нет на листе ' + s.key));
    const at = new Set(Q.graph(p).list.map((q) => q.name));
    for (const q of Q.graph(p).list) {
      const I = Q.info(p, q.name, L);
      assert.ok(I && I.kind && I.what, p.key + ' ' + q.name);
      clean(JSON.stringify(I), p.key + ' ' + q.name);
      if (L !== 'ru') assert.doesNotMatch(words(I.kind + I.what), CYR, p.key + ' ' + q.name);
      for (const x of I.from || []) for (const k of Q.mark(x, Q.ctxOf(p, 0)).matchAll(/nn=([^}]*)/g)) assert.ok(at.has(k[1]), p.key + ': нет величины ' + k[1]);
      cards++;
    }
  }
  assert.ok(eqs > 100 && cards > 900, eqs + ' ' + cards);
});

test('«Математическая база»: понятия пределов на трёх языках, связи ведут к существующим', () => {
  const C = MC.nnBase.CONCEPTS;
  for (const list of Object.values(MC.limitSheet.CONC)) list.forEach((k) => assert.ok(C[k], k));
  for (const [k, c] of Object.entries(C)) {
    (c.rel || []).forEach((r) => assert.ok(C[r], k + ' → ' + r));
    for (const L of ['en', 'uz']) if (c[L]) assert.doesNotMatch(words(JSON.stringify(c[L])), CYR, k + ' ' + L);
  }
});

test('движок: края области, колебания с ростом, вложенные логарифмы и огромные экспоненты', () => {
  for (const [f, a, v] of [
    ['arcsin(x)', '1-', Math.PI / 2], ['arcsin(x)', '-1+', -Math.PI / 2], ['x*(2+sin(x))', 'inf', 'inf'], ['sin(x)-sin(x)', 'inf', 0],
    ['ln(ln(x))', 'inf', 'inf'], ['sin(x)', 'inf', 'none'],
  ]) {
    const r = lim(f, a);
    if (typeof v === 'number') { assert.equal(r.kind, 'num', f); near(r.v, v, f, 1e-6); } else assert.equal(r.kind, v, f);
  }
  assert.notEqual(lim('tan(x)/x', 'inf').kind, 'num'); // полюсы не исчезают: предела нет
  // переполнение не выдаётся за ответ-число
  assert.notEqual(lim('exp(exp(7))', '0').kind, 'num');
});

test('русские слова при числах: раз | раза, шаг | шага | шагов', () => {
  const w = MC.limitTexts.ruForm;
  for (const [v, t] of [[1, 'раз'], [2, 'раза'], [4, 'раза'], [5, 'раз'], [11, 'раз'], [12, 'раз'], [22, 'раза'], [100, 'раз'], ['2,5', 'раза'], ['1 000', 'раз']]) {
    assert.equal(w(v, 'раз', 'раза', 'раз'), t, String(v));
  }
  const say = (eta) => MC.limitLab.say.seq('gd', MC.limitLab.steps('gd', { eta }), { eta }, 'ru');
  assert.match(say(0.1), /10\{,\}3\$ шага\./);
});

test('вопросы разбора — про то, что дала подстановка; причина отказа «Что если» — словами', () => {
  const first = (key, L) => MC.limitWalk.walkOf(of(key, L), L).steps.flatMap((s) => s.qa).map((q) => q.a.join(' '));
  assert.match(first('lm-look-hole', 'ru')[0], /tfrac00/);
  for (const L of LANGS) {
    assert.doesNotMatch(first('lm-look-inf', L)[0], /tfrac00/, L);
    const q = MC.limitWalk.walkOf(of('lm-inf-diff', L), L).steps.flatMap((s) => s.qa)[0].q;
    assert.match(q, /infty - \\infty/, L);
    const p = of('lm-path-xy', L);
    const now = MC.limitDep.outcome(p, { f: p.path.f, paths: ['t; 1', 't; t'] }, L);
    assert.ok(now.error && now.why.length && !/^\w+: /.test(now.why[0]), L + ': ' + now.why);
  }
});

test('лаборатория берёт функцию задачи: игра ε–δ, дорога к точке, последовательность', () => {
  const B = MC.limitLab;
  for (const p of G.bankProblems('ru')) {
    const M = E.dataOf(p).lm;
    if (p.kind === 'eps') { const g = B.ownGame(p); near(B.widest(g, p.eps.eps), Math.min(M.plan.dl, M.plan.dr), p.key, 1e-6); clean(B.say.eps(g, p.eps.eps, 0.1, 'en'), p.key); }
    if (p.kind === 'path') { const o = B.ownLane(p); for (const [d, c] of [[0, 0], [45, 1], [90, -2]]) { const t = B.say.path(o, B.lane(o, d, c), d, c, 'ru'); clean(t, p.key); assert.equal(/поэтому предел есть/.test(t), M.L.kind === 'num', p.key + ': ' + t); } }
    if (p.kind === 'seq') assert.equal(B.calcOf(p).a, 'inf');
  }
  const o = B.ownLane({ path: { f: '1/(x^2+y^2)' } });
  assert.equal(B.lane(o, 30, 1).line, 'inf');
  assert.doesNotMatch(B.say.path(o, B.lane(o, 30, 1), 30, 1, 'ru'), /предел есть/);
  assert.equal(B.lane(B.ownLane({ path: { f: 'x*y/(x^2-y^2)' } }), 45, 1).line, 'undef');
});

test('разбор по шагам: двенадцать задач раздела — по одной на формат; тексты и вопросы на трёх языках', () => {
  assert.deepEqual(MC.limitWalk.KEYS.map(([k]) => k), E.KINDS);
  MC.limitWalk.KEYS.forEach(([k, key]) => assert.equal(of(key).kind, k));
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const w = MC.limitWalk.walkOf(p, L);
    assert.equal(w.steps.length, w.count, p.key);
    for (const s of w.steps) for (const t of [s.title, ...s.text, ...s.qa.flatMap((q) => [q.q, ...q.a])]) {
      assert.ok(t && !BAD.test(t), p.key + ' ' + s.id + ': ' + t);
      assert.equal((t.match(/\$/g) || []).length % 2, 0, p.key + ': ' + t);
      if (L !== 'ru') assert.doesNotMatch(words(t), CYR, p.key + ' ' + L);
    }
  }
});

test('«Что если»: каждое число условия можно сдвинуть, вывод — из новых чисел', () => {
  const D = MC.limitDep;
  let lost = 0;
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const s0 = p[p.kind];
    const b = D.outcome(p, s0, L);
    assert.ok(!b.error, p.key);
    for (const q of D.numbersOf(p.kind, s0)) {
      const now = D.outcome(p, D.withNumber(s0, q, +(q.v + q.step <= q.max ? q.v + q.step : q.v - q.step).toFixed(6)), L);
      if (now.error) { lost++; continue; }
      const t = D.insight(p, b, now, L).join(' ');
      assert.ok(t && !BAD.test(t), p.key + ' ' + q.field + ': ' + t);
      if (L !== 'ru') assert.doesNotMatch(words(t), CYR, p.key);
    }
  }
  assert.ok(lost < 60, 'сдвигов без ответа: ' + lost);
  // (x² − 9)/(x − 3) → (x² − 10)/(x − 3): неопределённость пропала, предела нет
  const p = of('lm-alg-quad');
  assert.ok(D.numbersOf('algebra', p.algebra).length >= 3);
});

/* ---------------------------------------------------------------- рисунки */
test('рисунки: таблица — значения функции, закрытое не показано, виды есть у каждой задачи; 3D — у двух форматов', () => {
  const V = MC.limitViews;
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    assert.ok(V.VIEWS(p).length >= 2, p.key);
    const T = V.tableOf(p);
    assert.ok(T.rows.length >= 4 && T.rows.every((r) => r.length === T.head.length), p.key);
    const has = MC.limit3D.has(p);
    assert.equal(has, p.kind === 'path' || p.kind === 'dq', p.key);
    if (!has) continue;
    const Z = MC.limit3D.scene(p);
    assert.ok(Z.z[1] > Z.z[0] && Z.x[1] > Z.x[0] && Z.y[1] > Z.y[0], p.key);
    const g = E.dataOf(p).lm.plan;
    if (p.kind === 'dq') { near(Z.f(g.a, 1e-3), g.K, p.key, 0.01 * Math.max(1, Math.abs(g.K))); assert.ok(g.K >= Z.z[0] && g.K <= Z.z[1], p.key); }
    else near(Z.f(0.3, 0.2), g.F(0.3, 0.2), p.key);
  }
});

/* ---------------------------------------------------------------- разбор любого предела, «Своя задача» */
test('разбор введённого предела: ответ, форма, пояснения на трёх языках; ошибки ввода названы', () => {
  const A = MC.limitSolve;
  for (const L of LANGS) {
    for (const [f, a] of MC.limitLab.EXAMPLES) {
      const z = A.analyse(f, a, L);
      assert.ok(z.ok && z.say.length && !BAD.test(z.say.join() + A.headTex(z, L)), f);
      if (L !== 'ru') assert.doesNotMatch(words(z.say.join()), CYR, f);
      z.kinds.forEach((k) => assert.ok(A.problemOf(k, z.src, z.a, L), f + ' ' + k));
    }
    assert.ok(!A.analyse('x+', '0', L).ok && !A.analyse('x*y', '0', L).ok && !A.analyse('x', 'abc', L).ok);
  }
  assert.equal(A.analyse('sin(3x)/x', '0', 'ru').rate, 100);
  assert.equal(A.analyse('(-1)^n*n/(n+1)', 'inf', 'ru').L.kind, 'none');
});

test('«Своя задача»: запись и чтение условия обратны, случайные задачи решаются', () => {
  const C = MC.limitCustom;
  for (const L of LANGS) {
    for (const p of G.bankProblems(L)) {
      const w = C.write(p.kind, p[p.kind], L);
      const r = C.read(p.kind, w, L);
      assert.deepEqual(r.errs, [], L + ' ' + p.key);
      const v = C.problemOf(p.kind, w, L);
      assert.ok(v.ok, L + ' ' + p.key);
      const vals = (q) => G.plan(fresh(q), 'guided', L).flatMap((s) => s.fields.map((f) => f.value));
      assert.deepEqual(vals(v.problem), vals(p), L + ' ' + p.key);
    }
    for (const k of E.KINDS) for (let i = 0; i < 6; i++) { const s = C.randomGood(k, L); assert.ok(s, k); solveAll(fresh(C.problemOf(k, s, L).problem), 'guided', L, 'expr'); }
  }
  assert.ok(C.problemOf('algebra', { f: '(x+1)/(x-1)', a: '1' }, 'ru').errors.length, 'не 0/0 — отказ');
});

test('задача от ИИ: неверный ответ модели и ссылка на серию', () => {
  const raw = (out) => ({ kind: 'algebra', level: 1, title: 'Разность квадратов', story: '', idea: 'Сократить множитель.', lim: { f: '(x^2-25)/(x-5)', a: '5' }, answers: { out, grad: [] } });
  assert.ok(G.validate(raw(10), 'ru', {}).ok);
  assert.ok(!G.validate(raw(5), 'ru', {}).ok, 'ответ модели сверяется');
  const list = G.bankProblems('ru').slice(0, 5);
  const back = G.decodeShare(G.encodeShare(list, 'train'), 'ru');
  assert.deepEqual((back.problems || back.list).map((p) => p.key), list.map((p) => p.key));
});

/* ---------------------------------------------------------------- лаборатория */
test('лаборатория: окна, обгоны, цифры компьютера, пути и номера шагов — верны; выводы на трёх языках', () => {
  const B = MC.limitLab;
  const txt = [];
  for (const [id, g] of Object.entries(B.GAME)) for (const eps of [0.02, 0.1, 0.4, 1.2]) {
    const w = B.widest(g, eps);
    if (w > 0) assert.ok(B.worst(g, w * 0.999) < eps + 1e-9, id + ' ' + eps + ': годное окно');
    if (w > 0 && w < g.R * 0.99) assert.ok(B.worst(g, w * 1.01) >= eps * 0.999, id + ' ' + eps + ': шире нельзя');
    LANGS.forEach((L) => txt.push([L, B.say.eps(id, eps, 0.3, L)]));
  }
  for (const [p, k] of [[2, 0.1], [0.5, 1], [5, 0.01], [0.3, 1]]) {
    const r = B.race(p, k);
    if (r.powExp != null) near(p * Math.log(r.powExp), k * r.powExp, 'x^p = e^{kx}', 1e-6);
    if (r.lnPow != null) near(Math.log(r.lnPow * Math.LN10), p * r.lnPow * Math.LN10, 'ln x = x^p', 1e-6);
    LANGS.forEach((L) => txt.push([L, B.say.race(r, L)]));
  }
  for (const id of Object.keys(B.COMP)) {
    const r = B.breakdown(id);
    assert.ok(r.best.eb < 1e-6 && r.rows[14].eg < 1e-12, id + ': вторая запись точна');
    LANGS.forEach((L) => txt.push([L, B.say.comp(r, L)]));
  }
  assert.equal(B.breakdown('cos').rows[8].bad, 0, 'при x = 10⁻⁹ разность 1 − cos x — ноль');
  near(B.lane('xy', 45, 1).line, 0.5, 'xy: прямая y = x');
  near(B.lane('trap', 30, 1).line, 0, 'x²y/(x⁴+y²): по любой прямой — 0', 1e-4);
  near(B.lane('trap', 30, 1).para, 0.5, 'а по параболе — 1/2', 1e-6);
  assert.ok(B.lane('good', 45, 1).rs[3].d < 2e-3 && B.lane('trap', 45, 1).rs[3].d > 0.9, 'разброс на окружностях');
  for (const id of Object.keys(B.LANE)) LANGS.forEach((L) => txt.push([L, B.say.path(id, B.lane(id, 45, 1), 45, 1, L)]));
  for (const id of Object.keys(B.SEQ)) for (const eta of [0.1, 0.5, 1, 1.1]) {
    const o = { eta };
    const N = B.steps(id, o);
    const q = B.SEQ[id];
    N.forEach((n, i) => { if (n) { assert.ok(Math.abs(q.a(n, o) - q.L) < B.EPS[i], id); assert.ok(n === 1 || Math.abs(q.a(n - 1, o) - q.L) >= B.EPS[i], id); } });
    if (id === 'gd') assert.equal(N[0] == null, eta >= 1, 'спуск при η = ' + eta);
    LANGS.forEach((L) => txt.push([L, B.say.seq(id, N, o, L)]));
  }
  for (const [L, t] of txt) { assert.ok(t && !BAD.test(t) && !/Infinity/.test(t), t); if (L !== 'ru') assert.doesNotMatch(words(t), CYR); if (L === 'en') assert.doesNotMatch(t, /\{,\}/); }
  // функция любой задачи набора открывается в лаборатории
  for (const p of G.bankProblems('ru')) { const c = B.calcOf(p); if (B.tabOf(p) === 'calc') assert.ok(c && MC.limitSolve.analyse(c.f, c.a, 'ru').ok, p.key); }
});

/* ---------------------------------------------------------------- страницы */
test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('limit');
  assert.equal(tr.lesson, '2.1');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/limit/index.html', en: 'en/trainers/limit/index.html', uz: 'uz/trainers/limit/index.html' };
  const shape = (h) => ({ ids: [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), math: (h.match(/\$/g) || []).length, tags: [...h.slice(h.indexOf('<body')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]) });
  const scripts = (h) => h.match(/data-scripts="([^"]+)"/)[1].split(',');
  const base = (h) => scripts(h).map((q) => path.basename(q));
  LANGS.forEach((L, i) => {
    const f = files[L];
    assert.equal(MC.course.trainerHref('limit', '', L), f);
    const h = read(f);
    assert.deepEqual(shape(h), shape(read(files.ru)), L);
    assert.deepEqual(base(h), base(read(files.ru)), L);
    for (const q of scripts(h)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    for (const m of h.matchAll(/href="(\.\.[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), m[1])), f + ': ' + m[1]);
    assert.ok(h.includes(' ' + MC.limitBank.length + ' '), f + ': число задач набора');
    assert.deepEqual([...h.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]), ['first', 'parts', 'order', 'solve', 'walk', 'formulas', 'growth', 'breaks', 'syntax', 'how', 'limit-test'], f + ': разделы');
    for (const t of Object.values(MC.limitLab.T.tabs)) assert.ok(h.includes(t[i]), f + ': ' + t[i]);
    if (L !== 'ru') assert.ok(!CYR.test(h), L + ': кириллица');
    // пределы таблицы «Подстановка дала» — как у движка
    const rows = h.slice(h.indexOf('id="first"'), h.indexOf('id="order"'));
    ['= 1$', '= +\\infty$', '= 6$', '= 3$', '= 3$', '= 0$', '= e^2$'].forEach((t) => assert.ok(rows.includes(t), f + ': ' + t));
  });
  assert.ok(MC.limitBank.every((b) => !JSON.stringify(b.title).includes('$')), 'название задачи стоит и на кнопке — без формул');
  const conf = MC.trainerConf;
  assert.deepEqual([conf.core === G, conf.views === MC.limitViews, conf.store, conf.host], [true, true, 'limit-trainer', 'lm']);
});

test('ввод ученика: опечатка — не ошибка, русская раскладка и min{…} читаются, грубое округление просит знаки', () => {
  const G = MC.limitTrainer._pure;
  const by = (k) => G.bankProblems('ru').find((p) => p.key === k);
  const go = (k, step, field, v) => G.check(by(k), step, { [field]: v }, 'ru', 'guided', { in: {}, ok: {} }).fields[field];
  ['х+3', 'X+3', '3 + x'].forEach((v) => assert.equal(go('lm-alg-square', 'g', 'g', v).status, 'correct', v));
  ['x+3)', 'y+3', 'x+3=0'].forEach((v) => assert.equal(go('lm-alg-square', 'g', 'g', v).status, 'parse', v));
  assert.match(go('lm-alg-square', 'g', 'g', 'x+3)').msg, /Скобки/);
  ['нет', '∞', '-inf'].forEach((v) => { const r = go('lm-alg-square', 'e', 'L', v); assert.equal(r.status, 'parse'); assert.match(r.msg, /число/); });
  ['ε/M', 'min{1; ε/M}', 'min(1, 0,03)', 'min(0,03,1)'].forEach((v) => assert.equal(go('lm-eps-line', 'd', 'dl', v).status, 'correct', v));
  assert.equal(go('lm-eps-line', 'd', 'dl', 'min(1; eps)').status, 'wrong');
  // значение рядом с точкой, округлённое до самого предела
  assert.equal(go('lm-dq-square', 'n', 'w3', '6').status, 'rough');
  assert.equal(go('lm-dq-square', 'n', 'w3', '5,99').status !== 'rough', true);
  // бесконечный предел: «нет» получает просьбу о знаке, а не «предел есть»
  assert.equal(go('lm-look-inf', 'e', 'L', 'нет').code, 'limIsInf');
  assert.equal(MC.limitSolve.analyse('sin(х)/х', '0', 'ru').ok, true);
  assert.equal(MC.limitSolve.analyse('1/x', 'бесконечность', 'ru').ok, true);
});
