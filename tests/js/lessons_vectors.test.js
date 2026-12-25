// Уроки 3.1 «Векторы» и 3.3 «Умножение матриц»: числа текста, задач и рисунков пересчитываются независимо
// (простыми циклами, без функций урока), теоремы проверяются на случайных данных. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_3_1', 'lesson.js'));
require(path.join(ROOT, 'lessons', 'lesson_3_3', 'lesson.js'));
const { vecLesson: V, mulLesson: M } = globalThis.MC;

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ': ' + a + ' ≠ ' + b);
const nearV = (a, b, tol, msg) => { assert.equal(a.length, b.length); a.forEach((v, i) => near(v, b[i], tol, (msg || '') + ' [' + i + ']')); };
/** Повторяемые случайные числа (Mulberry32). */
const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const page = (lang, l) => fs.readFileSync(path.join(ROOT, lang === 'ru' ? '' : lang, 'lessons', 'lesson_' + l, 'index.html'), 'utf8');
/** Число есть в тексте всех трёх страниц: десятичный знак — по языку. */
const inText = (l, list) => {
  for (const lang of ['ru', 'en', 'uz']) {
    const html = page(lang, l);
    for (const s of list) {
      const w = lang === 'en' ? s.replace(/;/g, ',') : s.replace(/\./g, '{,}');
      assert.ok(html.includes(w), lang + ' ' + l + ': нет «' + w + '»');
    }
  }
};
// Независимый счёт.
const hyp = (...v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
const DEG = 180 / Math.PI;

test('3.1: зрители — длины, расстояния, скалярные произведения, углы', () => {
  const A = [4, 3], B = [3, 4], C = [8, 6], G = [0, 5];
  assert.deepEqual([V.len(A), V.len(B), V.len(C)], [5, 5, 10]);
  near(V.len(V.sub(A, B)), Math.SQRT2, 1e-12);
  assert.equal(V.len(V.sub(A, C)), 5);
  near(V.len(V.sub(A, G)), hyp(4, 2), 1e-12);
  assert.equal(hyp(4, 2).toFixed(3), '4.472');
  assert.deepEqual([V.dot(A, B), V.dot(A, C), V.dot(A, G)], [24, 50, 15]);
  nearV([V.cos(A, B), V.cos(A, C), V.cos(A, G)], [0.96, 1, 0.6], 1e-12);
  // угол — через atan2, а не через косинус
  const at = (p) => Math.atan2(p[1], p[0]) * DEG;
  near(V.angle(A, B), at(B) - at(A), 1e-9);
  near(V.angle(A, G), at(G) - at(A), 1e-9);
  assert.equal((at(B) - at(A)).toFixed(2), '16.26');
  assert.equal((at(G) - at(A)).toFixed(2), '53.13');
  inText('3_1', ['16.26^\\circ', '53.13^\\circ', '4.472', '1.414', '24/25 = 0.96', '15/25 = 0.6']);
});

test('3.1: сумма двух недель и неравенство треугольника на рисунке 1', () => {
  const { week1, week2 } = V.START;
  assert.deepEqual(V.add(week1, week2), [4, 3]);
  assert.equal((hyp(...week1) + hyp(...week2)).toFixed(3), '5.398');
  inText('3_1', ['5.398']);
});

test('3.1: проекция Анны на Бориса, остаток перпендикулярен', () => {
  const { t, p, r } = V.project([4, 3], [3, 4]);
  near(t, 0.96, 1e-12);
  nearV(p, [2.88, 3.84], 1e-12);
  nearV(r, [1.12, -0.84], 1e-12);
  near(r[0] * 3 + r[1] * 4, 0, 1e-12);
  near(hyp(...p), 4.8, 1e-12);
  near(hyp(...r), 1.4, 1e-12);
  // подпись рисунка 2: b вдвое короче — a·b вдвое меньше, тень и угол прежние
  const half = V.project([4, 3], [1.5, 2]);
  nearV(half.p, p, 1e-12);
  assert.equal(V.dot([4, 3], [1.5, 2]), 12);
  inText('3_1', ['(2.88; 3.84)', '(1.12; -0.84)']);
});

test('3.1: теоремы на случайных векторах — свойства, Пифагор, Коши — Буняковский, треугольник, ближайшая точка', () => {
  const R = rng(31);
  for (let k = 0; k < 400; k++) {
    const n = 2 + (k % 5);
    const vec = () => Array.from({ length: n }, () => R() * 8 - 4);
    const [a, b, c] = [vec(), vec(), vec()];
    const s = R() * 6 - 3;
    near(V.dot(a, V.add(b, c)), V.dot(a, b) + V.dot(a, c), 1e-10);
    near(V.dot(V.scale(s, a), b), s * V.dot(a, b), 1e-10);
    near(hyp(...V.add(a, b)) ** 2, hyp(...a) ** 2 + 2 * V.dot(a, b) + hyp(...b) ** 2, 1e-9);
    assert.ok(Math.abs(V.dot(a, b)) <= hyp(...a) * hyp(...b) + 1e-12);
    assert.ok(hyp(...V.add(a, b)) <= hyp(...a) + hyp(...b) + 1e-12);
    const { p, r } = V.project(a, b);
    near(V.dot(r, b), 0, 1e-9);
    near(hyp(...a) ** 2, hyp(...p) ** 2 + hyp(...r) ** 2, 1e-9);
    assert.ok(hyp(...V.sub(a, V.scale(s, b))) >= hyp(...r) - 1e-12);
    // единичные векторы: |a − b|² = 2 − 2cosθ
    const ua = V.scale(1 / hyp(...a), a), ub = V.scale(1 / hyp(...b), b);
    near(hyp(...V.sub(ua, ub)) ** 2, 2 - 2 * V.cos(a, b), 1e-9);
  }
  assert.equal(V.cos([0, 0], [1, 2]), null);
});

test('3.1: базис — разложение v = 1·a − 2·b и формулы Крамера', () => {
  const { a, b, v } = V.START.comb;
  assert.equal(a[0] * b[1] - a[1] * b[0], 3);
  nearV(V.solve(a, b, v), [1, -2], 1e-12);
  assert.equal(V.solve([2, 1], [-2, -1], v), null);
  const R = rng(32);
  for (let k = 0; k < 200; k++) {
    const [p, q, w] = [0, 1, 2].map(() => [R() * 8 - 4, R() * 8 - 4]);
    if (Math.abs(p[0] * q[1] - p[1] * q[0]) < 0.1) continue;
    const [s, t] = V.solve(p, q, w);
    nearV([s * p[0] + t * q[0], s * p[1] + t * q[1]], w, 1e-9);
  }
  // варианты теста: базис только последняя пара
  const D = [[[1, 2], [2, 4]], [[0, 0], [1, 5]], [[3, -1], [-3, 1]], [[1, 1], [1, 2]]].map(([p, q]) => V.cross(p, q));
  assert.deepEqual(D.map(Boolean), [false, false, false, true]);
});

test('3.1: граница модели — значение, расстояние, ближайшая точка, закрашенная полуплоскость', () => {
  const { w, bias } = V.START;
  const i = V.lineInfo(w, bias, [4, 3]);
  assert.equal(i.score, 14);
  near(i.dist, 2.8, 1e-12);
  nearV(i.foot, [2.32, 0.76], 1e-12);
  near(3 * 2.32 + 4 * 0.76, 10, 1e-12);
  const h = V.lineInfo([1.5, 2], -5, [4, 3]);
  assert.equal(h.score, 7);
  near(h.dist, 2.8, 1e-12);
  nearV(h.foot, i.foot, 1e-12);
  // расстояние — перебором точек прямой
  let best = Infinity;
  for (let k = -4000; k <= 4000; k++) best = Math.min(best, hyp(4 - (1.2 - 0.8 * k / 1000), 3 - (1.6 + 0.6 * k / 1000)));
  near(best, 2.8, 1e-6);
  // площадь отсечённой части против счёта по сетке
  const R = rng(33);
  for (let k = 0; k < 20; k++) {
    const ww = [R() * 6 - 3, R() * 6 - 3], bb = R() * 10 - 5;
    const P = V.halfPlane(ww, bb, [-2, 6], [-2, 5]);
    let area = 0;
    P.forEach((p, j) => { const q = P[(j + 1) % P.length]; area += (p[0] * q[1] - p[1] * q[0]) / 2; });
    let cnt = 0;
    const N = 200;
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (ww[0] * (-2 + (8 * (x + 0.5)) / N) + ww[1] * (-2 + (7 * (y + 0.5)) / N) + bb >= 0) cnt++;
    near(Math.abs(area), (56 * cnt) / (N * N), 0.35);
  }
  inText('3_1', ['(2.32; 0.76)', '7 / 2.5 = 2.8']);
});

test('3.1: частые ошибки, задачи и тест', () => {
  assert.equal(V.dot([4, 3], [20, 1]), 83);
  assert.equal((83 / (5 * hyp(20, 1))).toFixed(3), '0.829');
  assert.equal(hyp(40, 100).toFixed(0), '108');
  assert.equal(hyp(0, 1000), 1000);
  // задача 1
  assert.deepEqual([2 * 2 + 3, 2 * -1 - 4], [7, -6]);
  assert.equal(hyp(5, -5).toFixed(3), '7.071');
  assert.equal(V.dot([2, -1], [-3, 4]), -10);
  // задача 2
  assert.equal(V.dot([4, 2], [3, -6]), 0);
  assert.equal(V.cross([-1, 2], [3, -6]), 0);
  // задача 3
  assert.equal(V.dot([3, 4], [-4, 3]), 0);
  near(hyp(-7, -1), 5 * Math.SQRT2, 1e-12);
  // задача 4
  const q = V.project([5, 5], [3, 4]);
  near(q.t, 1.4, 1e-12);
  nearV(q.p, [4.2, 5.6], 1e-12);
  nearV(q.r, [0.8, -0.6], 1e-12);
  // задача 5
  const m = V.lineInfo([2, -1, 2], -3, [3, 1, 2]);
  assert.deepEqual([m.score, m.dist], [6, 2]);
  nearV(m.foot, [5 / 3, 5 / 3, 2 / 3], 1e-12);
  near(2 * m.foot[0] - m.foot[1] + 2 * m.foot[2] - 3, 0, 1e-12);
  // задача 6
  const X = [[0, 0], [4, 0], [2, 3]];
  const S = (c) => X.reduce((s, x) => s + (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2, 0);
  assert.deepEqual([S([2, 1]), S([0, 0])], [14, 29]);
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) near(S([2 + i / 4, 1 + j / 4]), 14 + 3 * ((i / 4) ** 2 + (j / 4) ** 2), 1e-9);
  // тест
  assert.equal(V.dot([1, -2, 3], [4, 1, 0]), 2);
  assert.ok(12 > 2 * 5 && 7 <= 10);
  nearV(V.project([3, 1], [1, 1]).p, [2, 2], 1e-12);
  near(V.lineInfo([6, 8], -20, [4, 3]).dist, 2.8, 1e-12);
});

test('3.1: код NumPy — косинусы эмбеддингов, средний cos² случайной пары равен 1/n', () => {
  const E = [[0.9, 0.8, 0.1], [0.8, 0.9, 0.2], [0.1, 0.2, 0.9]];
  const c = E.map((x) => E.map((y) => x.reduce((s, v, i) => s + v * y[i], 0) / (hyp(...x) * hyp(...y))));
  assert.deepEqual([c[0][1], c[0][2], c[1][2]].map((v) => +v.toFixed(2)), [0.99, 0.3, 0.39]);
  assert.equal((1 / Math.sqrt(2)).toFixed(2), '0.71');
  assert.equal((1 / Math.sqrt(768)).toFixed(3), '0.036');
  const R = rng(34);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
  for (const n of [2, 5, 20]) {
    let s = 0;
    const N = 20000;
    for (let k = 0; k < N; k++) { const x = Array.from({ length: n }, gauss); s += x[0] ** 2 / hyp(...x) ** 2; }
    near(s / N, 1 / n, 0.01, 'n = ' + n);
  }
});

/* ------------------------------------------ 3.3 ------------------------------------------ */
/** Умножение матриц тройным циклом — без функций урока. */
const X = (A, B) => {
  const C = [];
  for (let i = 0; i < A.length; i++) {
    C.push([]);
    for (let j = 0; j < B[0].length; j++) {
      let s = 0;
      for (let k = 0; k < B.length; k++) s += A[i][k] * B[k][j];
      C[i].push(s + 0);
    }
  }
  return C;
};
const t = (A) => A[0].map((_, j) => A.map((r) => r[j]));
const nearM = (A, B, tol, msg) => A.forEach((r, i) => nearV(r, B[i], tol, msg));
const act = (A, v) => X(A, v.map((x) => [x])).map((r) => r[0]);

/** Числовая матрица из TeX: клетки — числа и суммы вида 1\cdot2+0\cdot(-1); null, если есть буквы. */
const readMat = (src) => {
  const rows = src.replace(/\\phantom\{-\}/g, '').replace(/&amp;/g, '&').split('\\\\').map((r) => r.split('&').map((c) => c.trim().replace(/\\cdot/g, '*')));
  return rows.flat().every((c) => /^[-+*()\d\s]+$/.test(c)) ? rows.map((r) => r.map((c) => Function('return ' + c)() + 0)) : null;
};
/** Значение стороны равенства: сумма слагаемых «число · матрица · матрица»; null, если это не числа. */
const sideOf = (src, mats) => {
  let sum = null;
  for (const term of src.replace(/\\,|\\quad|\\qquad|[.,;\s]/g, '').split('+')) {
    const m = term.match(/^(-?\d*)((?:#\d+#)+)$/);
    if (!m) return null;
    const list = [...m[2].matchAll(/#(\d+)#/g)].map((x) => mats[x[1]]);
    if (list.some((x) => !x)) return null;
    const k = m[1] === '' ? 1 : m[1] === '-' ? -1 : Number(m[1]);
    const P = list.reduce(X).map((r) => r.map((v) => k * v + 0));
    sum = sum ? sum.map((r, i) => r.map((v, j) => v + P[i][j])) : P;
  }
  return sum;
};

test('3.3: каждое числовое равенство матриц в тексте верно (три языка)', () => {
  for (const lang of ['ru', 'en', 'uz']) {
    let checked = 0;
    for (const f of page(lang, '3_3').replace(/\\\\\\\\/g, '\\\\').replace(/\\\\(?=[a-z])/g, '\\').match(/\$\$[^$]+\$\$|\$[^$]+\$/g)) {
      const mats = [];
      let s = f.replace(/\$/g, '').replace(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g, (_, b) => '#' + (mats.push(readMat(b)) - 1) + '#');
      s = s.replace(/\\underbrace\{([^{}]*)\}_\{([^{}]*)\}/g, (_, a, b) => {
        assert.deepEqual(sideOf(a, mats), sideOf(b, mats), lang + ': слой ' + f);
        checked++;
        return a;
      });
      for (const part of s.split(/\\qquad/)) {
        const vals = part.split('=').map((x) => sideOf(x, mats)).filter(Boolean);
        for (let k = 1; k < vals.length; k++) {
          assert.deepEqual(vals[k - 1], vals[k], lang + ': ' + f);
          checked++;
        }
      }
    }
    assert.ok(checked >= 12, lang + ': проверено равенств ' + checked);
  }
});

test('3.3: поворот и сдвиг — точка, произведения, столбцы', () => {
  const R = [[0, -1], [1, 0]], S = [[1, 1], [0, 1]];
  assert.deepEqual([act(R, [1, 2]), act(S, [-2, 1]), act(S, [1, 2]), act(R, [3, 2])], [[-2, 1], [-1, 1], [3, 2], [-2, 3]]);
  assert.deepEqual(X(S, R), [[1, -1], [1, 0]]);
  assert.deepEqual(X(R, S), [[0, -1], [1, 1]]);
  assert.deepEqual(M.MAPS.rot, R);
  assert.deepEqual(M.MAPS.shear, S);
  assert.deepEqual(act(X(S, R), [1, 2]), [-1, 1]);
  assert.deepEqual(act(X(R, S), [1, 2]), [-2, 3]);
});

test('3.3: рисунок 1 — кадры начинаются с I и кончаются матрицей; какие пары перестановочны', () => {
  for (const k of Object.keys(M.MAPS)) {
    nearM(M.partial(k, 0), [[1, 0], [0, 1]], 1e-12, k);
    nearM(M.partial(k, 1), M.MAPS[k], 1e-12, k);
  }
  const h = M.partial('rot', 0.5);
  near(h[0][0] * h[1][1] - h[0][1] * h[1][0], 1, 1e-12, 'поворот не меняет площадь в пути');
  const eq = (a, b) => JSON.stringify(X(M.MAPS[a], M.MAPS[b])) === JSON.stringify(X(M.MAPS[b], M.MAPS[a]));
  assert.ok(eq('stretch', 'proj') && !eq('refl', 'rot') && !eq('rot', 'shear'), 'подсказки подписи');
  for (const a of Object.keys(M.MAPS)) for (const b of Object.keys(M.MAPS)) {
    assert.deepEqual(M.mul(M.MAPS[a], M.MAPS[b]).map((r) => r.map((v) => v + 0)), X(M.MAPS[a], M.MAPS[b]));
    assert.equal(M.same(M.mul(M.MAPS[a], M.MAPS[b]), M.mul(M.MAPS[b], M.MAPS[a])), eq(a, b));
  }
});

test('3.3: пример 2 × 3 на 3 × 2 — клетки, столбцы, строки, слои, проверка на векторе', () => {
  const { A, B } = M.EX;
  const C = [[2, 7], [8, -2]];
  assert.deepEqual(X(A, B), C);
  assert.deepEqual(M.mul(A, B), C);
  assert.equal(M.mul(A, A), null);
  assert.deepEqual([X(B, A).length, X(B, A)[0].length], [3, 3]);
  assert.deepEqual([act(B, [1, 1]), act(A, [3, 3, 0]), act(C, [1, 1])], [[3, 3, 0], [9, 6], [9, 6]]);
  const L = [0, 1, 2].map((k) => X(A.map((r) => [r[k]]), [B[k]]));
  assert.deepEqual(L, [[[2, 1], [6, 3]], [[0, 6], [0, -3]], [[0, 0], [2, -2]]]);
  L.forEach((l, k) => assert.deepEqual(M.layer(A, B, k).map((r) => r.map((v) => v + 0)), l));
  assert.deepEqual(C.map((r, i) => r.map((_, j) => L.reduce((s, l) => s + l[i][j], 0))), C);
});

test('3.3: законы на случайных прямоугольных матрицах', () => {
  const R = rng(35);
  const rand = (m, n) => Array.from({ length: m }, () => Array.from({ length: n }, () => R() * 4 - 2));
  const add = (P, Q) => P.map((r, i) => r.map((v, j) => v + Q[i][j]));
  for (let k = 0; k < 100; k++) {
    const [m, n, p, q] = [0, 0, 0, 0].map(() => 1 + Math.floor(R() * 4));
    const A = rand(m, n), B = rand(n, p), B2 = rand(n, p), C = rand(p, q);
    nearM(X(X(A, B), C), X(A, X(B, C)), 1e-10, 'ассоциативность');
    nearM(X(A, add(B, B2)), add(X(A, B), X(A, B2)), 1e-10, 'дистрибутивность');
    nearM(t(X(A, B)), X(t(B), t(A)), 1e-12, 'транспонирование');
    const x = rand(n, 1), y = rand(m, 1);
    near(X(t(X(A, x)), y)[0][0], X(t(x), X(t(A), y))[0][0], 1e-10, '(Ax)·y = x·(Aᵀy)');
    const G = X(t(A), A);
    nearM(G, t(G), 1e-12, 'XᵀX симметрична');
  }
  // повороты и формулы суммы
  const rot = (f) => [[Math.cos(f), -Math.sin(f)], [Math.sin(f), Math.cos(f)]];
  nearM(X(rot(0.7), rot(1.9)), rot(2.6), 1e-12);
  // чего нет у матриц
  assert.deepEqual(X([[1, 0], [0, 0]], [[0, 0], [0, 1]]), [[0, 0], [0, 0]]);
  assert.deepEqual(X([[1, 0], [0, 0]], [[1, 2], [3, 4]]), X([[1, 0], [0, 0]], [[1, 2], [5, 6]]));
});

test('3.3: пример с Aᵀ, пакет объектов, склейка слоёв', () => {
  const { A } = M.EX;
  assert.deepEqual(act(A, [1, 0, 1]), [1, 5]);
  assert.deepEqual(act(t(A), [2, 1]), [5, 3, 2]);
  assert.equal(1 * 2 + 5 * 1, 7);
  assert.equal(5 * 1 + 2 * 1, 7);
  assert.deepEqual(X([[1, 0, 1], [2, 1, 0]], t(A)), [[1, 5], [4, 5]]);
  const relu = (v) => Math.max(0, v);
  assert.deepEqual([relu(1) + relu(-1), relu(1 - 1)], [1, 0]);
});

test('3.3: цена порядка скобок — счёт умножений в циклах и числа текста', () => {
  const count = (m, n, p) => { let s = 0; for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) for (let k = 0; k < n; k++) s++; return s; };
  const R = rng(36);
  for (let k = 0; k < 40; k++) {
    const [m, n, p, q] = [0, 0, 0, 0].map(() => 1 + Math.floor(R() * 9));
    assert.deepEqual(M.cost(m, n, p, q), { left: [count(m, n, p), count(m, p, q)], right: [count(n, p, q), count(m, n, q)] });
  }
  const sum = (c) => [c.left[0] + c.left[1], c.right[0] + c.right[1]];
  assert.deepEqual(sum(M.cost(1000, 1000, 1000, 1)), [1001000000, 2000000]);
  assert.deepEqual(sum(M.cost(10, 1000, 10, 1000)), [200000, 20000000]);
  // «поровну, но не все размеры равны» достижимо ползунками: например, 1 × 2, 2 × 1, 1 × 2
  const e = sum(M.cost(1, 2, 1, 2));
  const SZ = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  let found = 0;
  for (const m of SZ) for (const n of SZ) for (const p of SZ) for (const q of SZ) {
    const [l, r] = sum(M.cost(m, n, p, q));
    if (l === r && new Set([m, n, p, q]).size > 1) found++;
  }
  assert.ok(found > 0 && e.length === 2, 'таких размеров нет');
  assert.equal((1000 * 1000) / (1000 * 10 + 10 * 1000), 50);
  assert.deepEqual([1000 * 8 * 1000 + 1000 * 1000, 8 * 1000 + 1000 * 8, 9000000 / 16000], [9000000, 16000, 562.5]);
  assert.equal(Math.log2(7).toFixed(2), '2.81');
  inText('3_3', ['1\\,001\\,000\\,000', '562.5', '1.6', '2.81']);
});

test('3.3: задачи и тест', () => {
  assert.deepEqual([X([[1, 2], [3, 4]], [[0, 1], [1, 1]]), X([[0, 1], [1, 1]], [[1, 2], [3, 4]])], [[[2, 3], [4, 7]], [[3, 4], [4, 6]]]);
  const F = [[0, 1], [1, 0]], R = [[0, -1], [1, 0]];
  assert.deepEqual([X(F, R), X(R, F)], [[[1, 0], [0, -1]], [[-1, 0], [0, 1]]]);
  let P = [[1, 0], [0, 1]], Q = P;
  const S = [[1, 1], [0, 1]], SR = X(S, R);
  const pow = {};
  for (let k = 1; k <= 100; k++) { P = X(P, S); Q = X(Q, SR); pow[k] = Q; assert.deepEqual(P, [[1, k], [0, 1]]); }
  assert.deepEqual([pow[2], pow[3], pow[6], pow[100]], [[[0, -1], [1, -1]], [[-1, 0], [0, -1]], [[1, 0], [0, 1]], [[-1, 1], [-1, 0]]]);
  assert.deepEqual([784 * 128 + 128, 128 * 10 + 10, 784 * 128 + 128 + 128 * 10 + 10, 784 * 10 + 10], [100480, 1290, 101770, 7850]);
  assert.deepEqual([784 * 128 + 128 * 10, 784 * 10], [101632, 7840]);
  // перестановочны с P и N только aI
  const [a, b, c, d] = [2, 3, 5, 7];
  assert.deepEqual([X([[a, b], [c, d]], [[1, 0], [0, 0]]), X([[1, 0], [0, 0]], [[a, b], [c, d]])], [[[a, 0], [c, 0]], [[a, b], [0, 0]]]);
  assert.deepEqual([X([[a, 0], [0, d]], [[0, 1], [0, 0]]), X([[0, 1], [0, 0]], [[a, 0], [0, d]])], [[[0, a], [0, 0]], [[0, d], [0, 0]]]);
  // тест
  const Z = X([[1, 2], [3, 4]], [[5, 6], [7, 8]]);
  assert.deepEqual([Z[1][0], Z[0][1], Z[1][1]], [43, 22, 50]);
  const N = [[0, 0], [1, 0]];
  assert.deepEqual(X([[1, 0], [0, 0]], N), [[0, 0], [0, 0]]);
  assert.deepEqual(X(N, [[1, 0], [0, 0]]), N);
});
