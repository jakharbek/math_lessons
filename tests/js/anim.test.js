// Тесты анимаций тренажёра «Цепное правило» (trainers/chain-rule/anim.js): данные графиков и таблиц для каждого
// примера встроенного набора на трёх языках. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/chain-rule/bank.js', 'trainers/chain-rule/dtable.js', 'trainers/chain-rule/anim.js', 'trainers/chain-rule/trainer.js']) require(path.join(ROOT, f));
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
