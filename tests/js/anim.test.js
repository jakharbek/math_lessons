// Тесты анимаций тренажёра «Цепное правило» (trainers/chain-rule/anim.js): данные графиков и таблиц для каждого
// примера встроенного набора на трёх языках. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/chain-rule/bank.js', 'trainers/chain-rule/dtable.js', 'trainers/chain-rule/gradient.js', 'assets/js/plot3d.js', 'trainers/chain-rule/animviews.js', 'trainers/chain-rule/anim.js', 'trainers/chain-rule/trainer.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const A = MC.trainerAnim;
const T = MC.trainer.chainRule._pure;
const LANGS = ['ru', 'en', 'uz'];

test('анимация примера: у каждого примера набора — кривая и таблица значений внутри отрезка', () => {
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const d = A.exampleData(p, L);
      assert.ok(d, p.key + ' (' + L + ')');
      assert.ok(d.f.pts.filter(Boolean).length > 100, p.key + ': кривая вычислима');
      assert.ok(d.f.y[0] < d.f.y[1]);
      assert.ok(d.rows.length >= 3 && d.rows.length <= 8, p.key + ': строк ' + d.rows.length);
      for (const r of d.rows) {
        assert.ok(r.x >= d.sweep.x[0] - 1e-9 && r.x <= d.sweep.x[1] + 1e-9, p.key + ': x в отрезке');
        assert.ok(Number.isFinite(r.y));
      }
      for (let i = 1; i < d.rows.length; i++) assert.ok(d.rows[i].x > d.rows[i - 1].x, p.key + ': x по возрастанию');
      if (p.kind === 'value') assert.ok(d.x0 && d.rows.some((r) => r.x === d.x0.x), p.key + ': точка задачи в таблице');
    }
  }
});

test('анимация решения: звенья или правило, кривые функции и производной, каждая строка таблицы сходится с разностной производной', () => {
  const modes = { chain: 0, mixed: 0 };
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const d = A.solutionData(p, L);
      assert.ok(d, p.key + ' (' + L + ')');
      modes[d.steps.mode] = (modes[d.steps.mode] || 0) + 1;
      assert.ok(d.steps.lines.length >= 2, p.key + ': строки сборки ответа');
      assert.ok(d.steps.lines.every((s) => !/= =|undefined|NaN/.test(s)), p.key + ': ' + d.steps.lines.join(' | '));
      if (d.steps.mode === 'chain') {
        assert.ok(d.steps.items.length >= 2, p.key + ': не меньше двух звеньев');
        assert.equal(d.cols.length, 1 + (d.steps.items.length - 1) + d.steps.items.length + 1 + 1, p.key + ': x, звенья, производные, произведение, разностная');
      }
      if (d.steps.mode === 'mixed') assert.equal(d.cols.length, 7);
      assert.ok(d.rows.length >= 3, p.key + ': строк ' + d.rows.length);
      for (const r of d.rows) {
        assert.equal(r.cells.length, d.cols.length, p.key + ': ячейки по столбцам');
        assert.ok(r.cells.every(Number.isFinite), p.key + ': числа конечны');
        assert.ok(r.ok, p.key + ' (' + L + '): x = ' + r.x + ' — ответ ' + r.cells[r.cells.length - 2] + ', разностная ' + r.cells[r.cells.length - 1]);
      }
      assert.ok(d.d.pts.filter(Boolean).length > 100, p.key + ': кривая производной');
    }
  }
  assert.ok(modes.chain >= 60 && modes.mixed >= 3, JSON.stringify(modes));
});

test('анимация: закреплённые переменные частной производной и точка задачи; строки интерфейса на трёх языках', () => {
  const partial = T.bankProblems('ru').find((p) => p.kind === 'partial');
  const d = A.solutionData(partial, 'ru');
  const others = partial.fn.args.filter((a) => a !== partial.wrt);
  assert.deepEqual(Object.keys(d.sweep.fixed).sort(), others.sort());
  assert.match(d.fixedText, /\$/);
  const value = T.bankProblems('ru').find((p) => p.kind === 'value');
  const v = A.solutionData(value, 'ru');
  assert.ok(v.x0 && Number.isFinite(v.x0.k));
  assert.ok(Math.abs(v.x0.k - value.value) < 1e-6, 'наклон в точке задачи = ответ');
  assert.match(v.steps.lines[v.steps.lines.length - 1], /= /);
  const flat = (o) => JSON.stringify(o, (k, x) => (typeof x === 'function' ? String(x(...Array(x.length).fill('x'))) : x));
  const keys = (o) => Object.keys(o).sort().join(',');
  for (const L of ['en', 'uz']) {
    assert.equal(keys(A.STR[L]), keys(A.STR.ru), 'ключи строк ' + L);
    assert.doesNotMatch(flat(A.STR[L]), /[а-яё]/i, 'кириллица в ' + L);
  }
});

test('вид «Граф»: прямой проход даёт f, обратный — ответ на входе, у каждого примера набора', () => {
  const V = MC.trainerAnimViews;
  const modes = {};
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const G = V.graphData(p, L);
      assert.ok(G, p.key + ' (' + L + ')');
      modes[G.mode] = (modes[G.mode] || 0) + 1;
      assert.equal(G.nodes[0].id, p.wrt, p.key + ': вход — переменная дифференцирования');
      assert.ok(G.nodes.some((n) => n.id === p.fn.name), p.key + ': узел функции');
      for (const e of G.edges) assert.ok(G.nodes.find((n) => n.id === e.from).col < G.nodes.find((n) => n.id === e.to).col, p.key + ': рёбра идут к функции');
      const D = A.solutionData(p, L);
      for (const x of [G.x].concat(D.rows.map((r) => r.x))) {
        const R = G.run(x);
        if (!R.ok) continue;
        const f = G.fn(x);
        const d = G.answer(x);
        assert.ok(Math.abs(R.val[p.fn.name] - f) <= 1e-9 * (1 + Math.abs(f)), p.key + ': значение f при ' + x);
        assert.ok(Math.abs(R.adj[p.wrt] - d) <= 1e-7 * (1 + Math.abs(d)), p.key + ': производная на входе при ' + x);
      }
      assert.ok(G.run(G.x).ok, p.key + ': точка обратного прохода вычислима');
      if (p.point.some((q) => q.name === p.wrt)) assert.equal(G.x, p.point.find((q) => q.name === p.wrt).value, p.key + ': точка задачи');
    }
  }
  assert.ok(modes.chain > 0 && modes.mixed > 0, JSON.stringify(modes));
  assert.equal(MC.trainerAnimViews.pretty('e^(-x^2) * sqrt(u)^3'), 'e^(−x²) · √(u)³');
});

test('вид «3D»: кривая звеньев, поверхность или путь — наклон касательной совпадает с ответом', () => {
  const V = MC.trainerAnimViews;
  const kinds = {};
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const S = V.spaceData(p, L);
      assert.ok(S, p.key + ' (' + L + '): у примеров набора 3D есть');
      kinds[S.kind] = (kinds[S.kind] || 0) + 1;
      for (const r of [S.x, S.y, S.z]) assert.ok(r[0] < r[1], p.key + ': область');
      if (p.fn.args.length > 1) assert.equal(S.kind, 'surface', p.key);
      const G = V.graphData(p, L);
      const x = G.x;
      if (S.kind === 'surface') {
        assert.ok(Math.abs(S.fn(x) - G.fn(x)) < 1e-9 * (1 + Math.abs(G.fn(x))), p.key + ': срез — сама функция');
        continue;
      }
      const r = S.at(x);
      const d = S.k(x);
      assert.ok(Math.abs(r.f - S.fn(x)) < 1e-9 * (1 + Math.abs(r.f)), p.key + ': точка на кривой');
      assert.ok(Math.abs(r.d - d) < 1e-7 * (1 + Math.abs(d)), p.key + ': наклон = ответ');
      if (S.kind === 'curve') assert.ok(Math.abs(r.dfu * r.du - d) < 1e-7 * (1 + Math.abs(d)), p.key + ': произведение наклонов теней');
      assert.ok(S.pts.filter(Boolean).length > 60, p.key + ': кривая в коробке');
    }
  }
  assert.ok(kinds.curve && kinds.surface && kinds.path, JSON.stringify(kinds));
});
