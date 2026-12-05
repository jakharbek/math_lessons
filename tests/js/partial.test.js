// Тесты рисунков урока 6.1 о частных производных: каталог поверхностей (значение и обе частные производные),
// обрезка прямых по коробке, движок поверхностей MC.Plot3D (проекция, линии уровня, шаги анимации).
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/plot3d.js', 'lessons/lesson_6_1/partial.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const P = MC.partial61;
const P3 = MC.Plot3D;

const grid = (dom, n) => Array.from({ length: n + 1 }, (_, i) => dom[0] + ((dom[1] - dom[0]) * i) / n);

test('поверхности: частные производные совпадают с разностными, точка по умолчанию внутри области', () => {
  const h = 1e-5;
  for (const key of P.ORDER) {
    const fn = P.SURF[key];
    for (const x of grid(fn.x, 12)) {
      for (const y of grid(fn.y, 12)) {
        const dx = (fn.f(x + h, y) - fn.f(x - h, y)) / (2 * h);
        const dy = (fn.f(x, y + h) - fn.f(x, y - h)) / (2 * h);
        assert.ok(Math.abs(dx - fn.fx(x, y)) < 1e-5 * (1 + Math.abs(dx)), key + ': ∂f/∂x в ' + x + ', ' + y);
        assert.ok(Math.abs(dy - fn.fy(x, y)) < 1e-5 * (1 + Math.abs(dy)), key + ': ∂f/∂y в ' + x + ', ' + y);
      }
    }
    assert.ok(fn.p[0] > fn.x[0] && fn.p[0] < fn.x[1] && fn.p[1] > fn.y[0] && fn.p[1] < fn.y[1], key + ': точка в области');
    assert.ok(fn.tex && fn.fxTex && fn.fyTex, key + ': формулы');
  }
});

test('поверхности: диапазон z вмещает функцию — коробка не обрезает поверхность', () => {
  for (const key of P.ORDER) {
    const fn = P.SURF[key];
    let lo = Infinity;
    let hi = -Infinity;
    for (const x of grid(fn.x, 80)) for (const y of grid(fn.y, 80)) {
      lo = Math.min(lo, fn.f(x, y));
      hi = Math.max(hi, fn.f(x, y));
    }
    assert.ok(lo >= fn.z[0] - 1e-9 && hi <= fn.z[1] + 1e-9, key + ': [' + lo + ', ' + hi + '] ⊂ ' + fn.z);
    assert.ok(hi - lo > 0.7 * (fn.z[1] - fn.z[0]), key + ': диапазон не слишком широк');
  }
});

test('срез по x и по y: функция одной переменной и её производная', () => {
  const fn = P.SURF.ravine;
  const sx = P.sliceOf(fn, 'x', [1, 2]);
  assert.equal(sx.g(3), 9 + 20);
  assert.equal(sx.dg(1), 2);
  assert.deepEqual(sx.at(1), [1, 2, 21]);
  const sy = P.sliceOf(fn, 'y', [1, 2]);
  assert.equal(sy.dg(2), 20); // пример урока: ∇f(1, 2) = (2, 20)
  assert.equal(sy.other, 'x');
});

test('обрезка прямых: касательная остаётся в коробке, направление — в области', () => {
  const fn = P.SURF.bowl;
  const tt = P.clipLine(fn, [1, 0.6, 1.36], [1, 0, 2], -5, 5);
  for (const t of tt) {
    const z = 1.36 + 2 * t;
    assert.ok(1 + t >= -2 - 1e-9 && 1 + t <= 2 + 1e-9 && z >= -1e-9 && z <= 8 + 1e-9);
  }
  assert.ok(Math.abs(tt[0] - -0.68) < 1e-9 && Math.abs(tt[1] - 1) < 1e-9);
  const u = [Math.SQRT1_2, Math.SQRT1_2];
  const [a, b] = P.dirRange(fn, [0, 0], u);
  assert.ok(Math.abs(a + 2 * Math.SQRT2) < 1e-9 && Math.abs(b - 2 * Math.SQRT2) < 1e-9);
});

test('Plot3D: линии уровня лежат на уровне, шаги анимации идут подряд', () => {
  const f = (x, y) => x * x + y * y;
  const [lv] = P3.isolines(f, [-2, 2], [-2, 2], [1], 40);
  assert.ok(lv.segs.length > 20);
  for (const s of lv.segs) for (const [x, y] of s) assert.ok(Math.abs(f(x, y) - 1) < 0.02);
  const st = [{ key: 'a', dur: 1 }, { key: 'b', dur: 2 }];
  assert.deepEqual(P3.stageAt(st, 0.5), { key: 'a', u: 0.5, start: 0 });
  assert.deepEqual(P3.stageAt(st, 2), { key: 'b', u: 0.5, start: 1 });
  assert.equal(P3.stageAt(st, 9).u, 1);
  assert.equal(P3.ease(0), 0);
  assert.equal(P3.ease(1), 1);
  assert.equal(P3.ease(0.5), 0.5);
});

test('граф вычислений: прямой проход даёт f, обратный — ∂f/∂x и ∂f/∂y', () => {
  const pts = [[1, 0.6], [-0.8, -1.1], [1.3, -0.6], [0.5, -0.45], [-1.7, 1.2], [0, 0]];
  for (const key of P.ORDER) {
    const fn = P.SURF[key];
    assert.ok(P.GRAPHS[key], 'граф для ' + key);
    for (const [x, y] of pts) {
      const G = P.graphRun(key, x, y);
      const tol = 1e-9 * (1 + Math.abs(fn.f(x, y)));
      assert.ok(Math.abs(G.by.f.val - fn.f(x, y)) < tol, key + ': f');
      assert.ok(Math.abs(G.by.x.adj - fn.fx(x, y)) < 1e-9 * (1 + Math.abs(fn.fx(x, y))), key + ': ∂f/∂x');
      assert.ok(Math.abs(G.by.y.adj - fn.fy(x, y)) < 1e-9 * (1 + Math.abs(fn.fy(x, y))), key + ': ∂f/∂y');
      assert.equal(G.by.f.adj, 1);
      for (const n of G.nodes) for (const id of n.in || []) assert.ok(G.by[id].col < n.col, 'рёбра идут слева направо');
    }
  }
  // в «холме» x входит дважды: в x² и в множитель x · e — вклады путей складываются
  assert.equal(P.graphRun('hill', 0.5, -0.45).by.x.out, 2);
});
