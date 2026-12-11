// Часть VIII «Обратное распространение ошибки» (уроки 8.1–8.4): движок MC.backprop сверяется с разностными
// производными, числа примеров уроков — с вычислением, тренажёры дают целые ответы, проверка градиента урока 8.4
// находит подложенные ошибки по слоям. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_8_1', 'backprop.js'));
require(path.join(ROOT, 'lessons', 'lesson_8_2', 'lesson.js'));
require(path.join(ROOT, 'lessons', 'lesson_8_4', 'lesson.js'));
const { backprop: B, jacLesson, gradCheck } = globalThis.MC;
const M = B.mlp;

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), msg + ': ' + a + ' ≠ ' + b);

test('8.1: обратный и прямой режим графов урока совпадают с разностными производными', () => {
  for (const [k, spec] of Object.entries(B.GRAPHS)) {
    const r = B.rng(11);
    for (let t = 0; t < 20; t++) {
      const vals = Object.fromEntries(spec.inputs.map(([id, , lo, hi]) => [id, lo + (hi - lo) * r()]));
      const G = B.run(spec, vals);
      for (const n of G.inputs) {
        close(n.adj, B.numPartial(spec, vals, n.id), 1e-6, k + ' ∂f/∂' + n.id);
        const Gf = B.run(spec, vals, n.id);
        close(Gf.out.dot, n.adj, 1e-12, k + ' прямой режим по ' + n.id);
      }
    }
  }
});

test('8.1: числа примеров урока', () => {
  const s = B.run(B.GRAPHS.simple, B.defaults(B.GRAPHS.simple));
  assert.deepEqual([s.out.val, s.by.x.adj, s.by.y.adj, s.by.z.adj], [-9, -3, -3, 3]);
  const f = B.run(B.GRAPHS.fork, B.defaults(B.GRAPHS.fork));
  assert.deepEqual([f.out.val, f.by.x.adj, f.by.y.adj], [10, 7, 2]);
  const n = B.run(B.GRAPHS.neuron, B.defaults(B.GRAPHS.neuron));
  assert.equal(n.out.val, 0.125);
  assert.deepEqual([n.by.w.adj, n.by.x.adj, n.by.b.adj], [-0.25, -0.125, -0.125]);
});

test('8.1: тренажёр графа — целые значения и производные', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const spec = B.drillGraph(seed);
    const G = B.run(spec, B.defaults(spec));
    for (const nd of G.nodes) {
      assert.ok(Number.isInteger(nd.val) && Number.isInteger(nd.adj), 'seed ' + seed + ' узел ' + nd.id + ': ' + nd.val + ', ' + nd.adj);
      assert.ok(Math.abs(nd.adj) <= 99);
    }
  }
});

test('8.2: якобиан слоя tanh и линейный слой урока', () => {
  const r = B.rng(5);
  for (let t = 0; t < 30; t++) {
    const u = [4 * r() - 2, 4 * r() - 2];
    const Jm = jacLesson.J(u);
    for (let j = 0; j < 2; j++) {
      const h = 1e-6;
      const up = u.slice(); up[j] += h;
      const um = u.slice(); um[j] -= h;
      const fp = jacLesson.F(up), fm = jacLesson.F(um);
      for (let i = 0; i < 2; i++) close(Jm[i][j], (fp[i] - fm[i]) / (2 * h), 1e-6, 'J[' + i + '][' + j + ']');
    }
  }
  const { W, x, zbar } = jacLesson.LIN;
  assert.deepEqual(M.matVec(W, x), [1, 4, 1]);
  assert.deepEqual(M.outer(zbar, x), [[2, 1], [-2, -1], [4, 2]]);
  assert.deepEqual(M.matTVec(W, zbar), [-1, 1]);
});

test('8.3: градиент сети совпадает с разностным (все активации, softmax и линейный выход)', () => {
  for (const act of Object.keys(M.ACT)) {
    for (const out of ['softmax', 'linear']) {
      const net = M.randomNet([3, 5, 4, 3], act, out, 17, 1.2);
      // ненулевые сдвиги: при нулевых у ReLU бывает z = 0 ровно на изломе
      const r = B.rng(3);
      net.b.forEach((bl) => bl.forEach((_, i) => (bl[i] = r() - 0.5)));
      const x = [0.3, -0.8, 1.1];
      const y = out === 'softmax' ? [0, 1, 0] : [0.5, -1, 2];
      const bw = M.backward(net, M.forward(net, x), y);
      for (const q of M.params(net)) {
        const g = M.gradOf(bw, q);
        const n = M.numGrad(net, x, y, q);
        assert.ok(Math.abs(g - n) < 1e-7 || M.relErr(g, n) < 1e-6, act + '/' + out + ' ' + JSON.stringify(q) + ': ' + g + ' vs ' + n);
      }
    }
  }
});

test('8.3: числа примера 2–2–2 из урока', () => {
  const { net, x, y } = M.EXAMPLE;
  const fw = M.forward(net, x);
  assert.deepEqual(fw.z[1], [1, 1.5]);
  assert.deepEqual(fw.z[2], [-0.5, 2]);
  close(fw.p[0], 0.0759, 1e-3, 'p₁');
  close(M.loss(net, fw, y), 2.579, 1e-3, 'L');
  const bw = M.backward(net, fw, y);
  close(bw.delta[2][0], -0.924, 1e-3, 'δ²₁');
  close(bw.delta[2][1], 0.924, 1e-3, 'δ²₂');
  close(bw.delta[1][0], -1.848, 1e-3, 'δ¹₁');
  close(bw.delta[1][1], 2.772, 1e-3, 'δ¹₂');
  // шаг спуска η = 0,1
  const n2 = M.clone(net);
  n2.W.forEach((Wl, l) => Wl.forEach((row, i) => row.forEach((_, j) => (row[j] -= 0.1 * bw.dW[l][i][j]))));
  n2.b.forEach((bl, l) => bl.forEach((_, i) => (bl[i] -= 0.1 * bw.db[l][i])));
  const f2 = M.forward(n2, x);
  close(f2.z[1][0], 2.109, 1e-3, 'z¹₁ после шага');
  close(f2.z[1][1], -0.163, 1e-2, 'z¹₂ после шага');
  close(f2.z[2][0], 2.396, 1e-3, 'z²₁ после шага');
  close(f2.p[0], 0.992, 1e-3, 'p₁ после шага');
  close(M.loss(n2, f2, y), 0.008257, 1e-3, 'L после шага');
});

test('8.3: тренажёр сети — целые ответы', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const d = B.drillNet(seed);
    assert.ok(d, 'seed ' + seed);
    const nums = [...d.fw.z[1], ...d.fw.z[2], ...d.bw.delta[1], ...d.bw.delta[2], ...d.bw.dW.flat(2), ...d.bw.db.flat()];
    for (const v of nums) assert.ok(Number.isInteger(v), 'seed ' + seed + ': ' + v);
  }
});

test('8.3: устойчивые softmax и log-sum-exp', () => {
  const p = M.softmax([1000, 1001]);
  close(p[0], 0.269, 1e-3, 'p₁');
  close(p[1], 0.731, 1e-3, 'p₂');
  close(M.logSumExp([1000, 1001]), 1001 + Math.log(1 + Math.exp(-1)), 1e-15, 'lse');
  close(M.logSumExp([0, -921]) - -921, 921, 1e-9, 'потери ≈ 921');
});

test('8.4: погрешность разностных формул — минимумы как в уроке', () => {
  let bf = [Infinity, 0], bc = [Infinity, 0];
  for (let k = -150; k <= -10; k++) {
    const lh = k / 10;
    const [ef, ec] = gradCheck.diffErrors(lh);
    if (ef < bf[0]) bf = [ef, lh];
    if (ec < bc[0]) bc = [ec, lh];
  }
  assert.ok(bf[0] < 1e-7 && bf[0] > 1e-10, 'минимум вперёд ' + bf[0]);
  assert.ok(bf[1] >= -9 && bf[1] <= -7, 'лучший шаг вперёд 10^' + bf[1]);
  assert.ok(bc[0] < 2e-10, 'минимум центральной ' + bc[0]);
  assert.ok(bc[1] >= -6.5 && bc[1] <= -4, 'лучший шаг центральной 10^' + bc[1]);
  assert.ok(gradCheck.diffErrors(-15)[0] > 0.01 && gradCheck.diffErrors(-15)[1] > 0.01, 'h = 1e-15 — ошибка в первом знаке');
  const { f, d2, d3, x } = gradCheck.F;
  close(f(x), 2.287, 1e-3, 'f(1)');
  close(d2(x), 2.937, 1e-3, "f''(1)");
  close(Math.abs(d3(x)), 1.637, 1e-3, "f'''(1)");
});

test('8.4: проверка градиента находит подложенные ошибки по слоям', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const e = (bug) => Object.fromEntries(gradCheck.checkGroups(seed, bug).map((g) => [g.key, g.err]));
    const ok = e('none');
    for (const k in ok) assert.ok(ok[k] < 1e-6, 'seed ' + seed + ' верный ' + k + ': ' + ok[k]);
    const noY = e('noY');
    for (const k in noY) assert.ok(noY[k] > 1e-2, 'забыто −y задевает ' + k);
    for (const bug of ['noPhi', 'phiOfA']) {
      const v = e(bug);
      assert.ok(v.W3 < 1e-6 && v.b3 < 1e-6, bug + ': выходной слой верен');
      assert.ok(v.W2 > 1e-3 && v.W1 > 1e-3, bug + ': нижние слои расходятся');
    }
    const s = e('sign');
    assert.ok(s.W3 < 1e-6 && s.W2 > 1e-2 && s.b2 > 1e-2, 'знак в δ: портит слой 2');
    assert.ok(s.W1 < 1e-6 && s.b1 < 1e-6, 'знак в δ: в слое 1 две ошибки сокращаются');
  }
});

test('8.4: затухание и взрыв градиента по глубине', () => {
  const ratio = (act, scale) => {
    const { grad } = M.depthProfile({ depth: 16, act, scale });
    return grad[0] / grad[grad.length - 1];
  };
  assert.ok(ratio('sigmoid', 1) < 1e-6, 'сигмоида затухает');
  assert.ok(ratio('relu', 1) < 0.05, 'ReLU с 1/√n затухает');
  const he = ratio('relu', Math.SQRT2);
  assert.ok(he > 0.05 && he < 20, 'ReLU с He держится: ' + he);
  assert.ok(ratio('relu', 2) > 20, 'ReLU с 2/√n взрывается');
});
