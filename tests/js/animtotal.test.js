// Тесты анимации «Единого вида» полного дифференциала (trainers/chain-rule/animtotal.js): данные для всех переменных
// сразу и граф вычислений для каждого примера набора на трёх языках. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/chain-rule/bank.js', 'trainers/chain-rule/dtable.js', 'trainers/chain-rule/gradient.js', 'assets/js/plot3d.js', 'trainers/chain-rule/animviews.js', 'trainers/chain-rule/anim.js', 'trainers/chain-rule/animtotal.js', 'trainers/chain-rule/trainer.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const A = MC.trainerAnimTotal;
const T = MC.trainer.chainRule._pure;
const LANGS = ['ru', 'en', 'uz'];
const totals = (L) => T.bankProblems(L).filter((p) => p.kind === 'total');

test('единый вид: P₀, градиент, срезы и таблица-карта у каждого примера набора', () => {
  for (const L of LANGS) {
    assert.ok(totals(L).length >= 5);
    for (const p of totals(L)) {
      const D = A.totalAnimData(p, L);
      assert.ok(D, p.key + ' (' + L + ')');
      assert.equal(D.P0.length, p.fn.args.length);
      D.args.forEach((v, k) => {
        const r = p.vars.find((q) => q.name === v);
        assert.ok(D.s0[v] >= r.min && D.s0[v] <= r.max, p.key + ': P₀ в области');
        // градиент в P₀ — частные производные из ответа, сверенные с разностной производной
        assert.ok(MC.expr.close(D.g0[k], MC.expr.derivative(D.fs, D.s0, v), 1e-5), p.key + ': ∂/∂' + v);
      });
      assert.ok(Math.hypot(...D.g0) > 1e-6, p.key + ': ∇f(P₀) ≠ 0 — стрелка видна');
      assert.equal(D.slices.length, D.args.length, p.key + ': срез по каждой переменной');
      D.slices.forEach((sl) => assert.ok(sl.pts.filter(Boolean).length > 100, p.key + ': срез по ' + sl.v));
      const g = D.grid;
      assert.ok(g.as.length >= 3 && g.as.length <= 7 && g.bs.length >= 3 && g.bs.length <= 7, p.key + ': размер таблицы');
      assert.ok(g.as.includes(D.s0[D.a]) && g.bs.includes(D.s0[D.b]), p.key + ': P₀ — клетка таблицы');
      for (let i = 1; i < g.bs.length; i++) assert.ok(g.bs[i] < g.bs[i - 1], p.key + ': строки сверху вниз по убыванию, как на карте');
      g.cells.forEach((row, j) => row.forEach((v, i) => assert.ok(MC.expr.close(v, D.f2(g.as[i], g.bs[j]), 1e-12))));
      assert.ok(D.levels.length && D.z[0] < D.z[1]);
    }
  }
});

test('единый вид: ΔF ≈ dF — разница убывает как квадрат шага; проверка ∇ в точках сходится', () => {
  for (const L of LANGS) {
    for (const p of totals(L)) {
      const D = A.totalAnimData(p, L);
      const rows = D.diff.rows;
      assert.ok(rows.length >= 4, p.key);
      for (const r of rows) {
        const s1 = Object.assign({}, D.s0);
        D.args.forEach((v, k) => (s1[v] = D.s0[v] + r.d[k]));
        assert.ok(MC.expr.close(r.dF, D.fs(s1) - D.f0, 1e-12), p.key + ': ΔF');
        assert.ok(MC.expr.close(r.df, D.g0.reduce((m, g, k) => m + g * r.d[k], 0), 1e-12), p.key + ': dF');
        D.args.forEach((v, k) => {
          const rg = p.vars.find((q) => q.name === v);
          assert.ok(s1[v] >= rg.min - 1e-9 && s1[v] <= rg.max + 1e-9, p.key + ': шаг не выходит из области');
        });
      }
      const a = rows[0];
      const z = rows[rows.length - 1];
      const q = z.h / a.h;
      assert.ok(Math.abs(z.err) <= 4 * q * q * Math.abs(a.err) + 1e-9, p.key + ': разница второго порядка малости');
      assert.ok(D.check.rows.length >= 3, p.key);
      assert.ok(D.check.rows.every((r) => r.ok), p.key + ': проверка градиента');
      // строки хода решения: звенья, частные производные, ∇ и d
      assert.equal(D.steps.groups[1].length, D.args.length, p.key);
      assert.ok(D.steps.groups[2].some((t) => t.startsWith('\\nabla')), p.key);
      if (D.steps.common) assert.ok(D.steps.items.length >= 2, p.key + ': общие звенья');
    }
  }
});

test('единый вид: граф — один обратный проход даёт все частные производные', () => {
  for (const L of LANGS) {
    for (const p of totals(L)) {
      const D = A.totalAnimData(p, L);
      const G = A.totalGraph(p, L);
      assert.ok(G, p.key);
      assert.equal(G.nodes.filter((n) => n.input).length, p.fn.args.length, p.key + ': вход у каждой переменной');
      for (const r of [D.s0].concat(D.check.rows.map((x) => x.s))) {
        const R = G.run(r);
        assert.ok(R.ok, p.key);
        assert.ok(MC.expr.close(R.val[p.fn.name], D.fs(r), 1e-9), p.key + ': прямой проход');
        D.args.forEach((v, k) => assert.ok(MC.expr.close(R.adj[v], D.grads(r)[k], 1e-7), p.key + ': ∂/∂' + v + ' на входе'));
      }
    }
  }
  // функция без общих звеньев — граф по записи: x·sin y + y²
  const base = totals('ru')[0];
  const q = JSON.parse(JSON.stringify(base));
  q.fn = { name: 'f', args: ['x', 'y'], tex: 'x\\sin y+y^2', expr: 'x sin(y)+y^2' };
  q.vars = [{ name: 'x', min: -2, max: 2 }, { name: 'y', min: -2, max: 2 }];
  q.parts = [{ wrt: 'x', answer: { tex: '\\sin y', expr: 'sin(y)' } }, { wrt: 'y', answer: { tex: 'x\\cos y+2y', expr: 'x cos(y)+2y' } }];
  const G = A.totalGraph(q, 'ru');
  assert.ok(G && G.mode === 'ast');
  for (const s of [{ x: 1, y: 1 }, { x: -1.5, y: 0.5 }]) {
    const R = G.run(s);
    assert.ok(MC.expr.close(R.adj.x, Math.sin(s.y), 1e-9) && MC.expr.close(R.adj.y, s.x * Math.cos(s.y) + 2 * s.y, 1e-9));
  }
});

test('единый вид: строки на трёх языках', () => {
  const keys = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, pre + k + '.') : [pre + k])).sort();
  const ru = keys(A.STR.ru);
  for (const L of ['en', 'uz']) assert.deepEqual(keys(A.STR[L]), ru, L);
  assert.ok(!/[а-яё]/i.test(JSON.stringify(A.STR.en, (k, v) => (typeof v === 'function' ? String(v) : v))));
  assert.ok(!/[а-яё]/i.test(JSON.stringify(A.STR.uz, (k, v) => (typeof v === 'function' ? String(v) : v))));
});

test('«Решение»: P₀ подставляется в каждую частную производную по шагам, ∇f(P₀) и df — из этих чисел', () => {
  for (const L of LANGS) {
    for (const p of totals(L)) {
      const D = A.totalAnimData(p, L);
      const g = D.steps.groups[2];
      const subs = g.filter((t) => /\(P_0\) &= /.test(t) && !/nabla/.test(t));
      assert.equal(subs.length, p.parts.length, p.id + ' (' + L + '): по строке подстановки на переменную');
      p.parts.forEach((q, k) => assert.ok(subs[k].includes('\\partial ' + p.fn.args[k] + '}(P_0)'), p.id + ': ∂/∂' + p.fn.args[k]));
      // число в конце каждой подстановки — значение градиента в P₀
      subs.forEach((t, k) => {
        const m = t.match(/&(?:\\approx|=) (-?[\d{},.]+)\\end\{aligned\}$/);
        assert.ok(m, p.id + ': итог подстановки ' + t);
        assert.ok(Math.abs(Number(m[1].replace('{,}', '.')) - D.g0[k]) < 1e-4, p.id + ': ' + m[1] + ' ≠ ' + D.g0[k]);
      });
      assert.ok(g.some((t) => /^\\begin\{aligned\}\\nabla|^\\nabla .*\(P_0\)/.test(t)), p.id + ': ∇f(P₀)');
    }
  }
});
