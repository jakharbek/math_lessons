// Уроки 3.4 «Определитель и обратная матрица» и 3.5 «Собственные векторы»: числа примеров, таблиц, задач и
// формулы рисунков пересчитываются независимо (площадь — многоугольником, решения — подстановкой, растяжения —
// перебором направлений). node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_3_4', 'lesson.js'));
require(path.join(ROOT, 'lessons', 'lesson_3_5', 'lesson.js'));
const { detLesson: D, eigenLesson: E } = globalThis.MC;

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), msg + ': ' + a + ' ≠ ' + b);
const page = (id, lang) => fs.readFileSync(path.join(ROOT, lang === 'ru' ? '' : lang, 'lessons', 'lesson_' + id.replace('.', '_'), 'index.html'), 'utf8');

/* --------------------------- независимая линейная алгебра (матрицы — массивы строк) --------------------------- */
const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
const mm = (A, B) => A.map((r) => T(B).map((c) => r.reduce((s, x, i) => s + x * c[i], 0)));
const mv = (A, v) => A.map((r) => r.reduce((s, x, i) => s + x * v[i], 0));
const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
/** Определитель по перестановкам — прямо из определения Лейбница. */
function det(A) {
  const n = A.length;
  if (n === 1) return A[0][0];
  return A[0].reduce((s, a, j) => s + (j % 2 ? -1 : 1) * a * det(A.slice(1).map((r) => r.filter((_, k) => k !== j))), 0);
}
const same = (A, B, msg, tol = 1e-12) => A.forEach((r, i) => r.forEach((x, j) => close(x, B[i][j], tol, msg + ' [' + i + '][' + j + ']')));
const vecSame = (a, b, msg, tol = 1e-12) => a.forEach((x, i) => close(x, b[i], tol, msg + ' [' + i + ']'));
/** Ориентированная площадь многоугольника формулой шнурков. */
const shoelace = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0) / 2;
/** Наибольшее и наименьшее растяжение матрицы 2×2 перебором направлений. */
function stretches(A) {
  let hi = 0;
  let lo = Infinity;
  for (let i = 0; i < 200000; i++) {
    const t = (Math.PI * i) / 200000;
    const L = Math.hypot(...mv(A, [Math.cos(t), Math.sin(t)]));
    hi = Math.max(hi, L);
    lo = Math.min(lo, L);
  }
  return [hi, lo];
}
const A = [[4, 1], [2, 3]];
const flat = (M) => [M[0][0], M[0][1], M[1][0], M[1][1]];

/* ================================================= урок 3.4 ================================================= */
test('3.4: определитель — ориентированная площадь при любом расположении столбцов; прибавление столбца её не меняет', () => {
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 24; j++) {
      const p = [2 * Math.cos(i * 0.31), 2 * Math.sin(i * 0.31)];
      const q = [1.5 * Math.cos(j * 0.29 + 1), 1.5 * Math.sin(j * 0.29 + 1)];
      const S = shoelace([[0, 0], p, [p[0] + q[0], p[1] + q[1]], q]);
      const d = D.det([p[0], q[0], p[1], q[1]]);
      close(d, S, 1e-12, 'площадь');
      const k = (i - 12) / 6;
      close(D.det([p[0], q[0] + k * p[0], p[1], q[1] + k * p[1]]), d, 1e-12, 'сдвиг столбца');
      // угол и длины — как в доказательстве
      close(3 * Math.sin(j * 0.29 + 1 - i * 0.31), d, 1e-9, 'rs·sin(β − α)');
    }
  }
});

test('3.4: сквозной пример — det A = 10, обратная, веса (1; 2); det(2A) = 40', () => {
  assert.equal(det(A), 10);
  const inv = [[0.3, -0.1], [-0.2, 0.4]];
  same(mm(A, inv), eye(2), 'A·A⁻¹');
  same(mm(inv, A), eye(2), 'A⁻¹·A');
  vecSame(mv(inv, [6, 8]), [1, 2], 'веса');
  vecSame(D.inv(flat(A)), flat(inv), 'inv рисунка');
  assert.equal(det(A.map((r) => r.map((x) => 2 * x))), 40);
  assert.equal(det([[4, 1], [2, 0.5]]), 0);
});

test('3.4: B = (1 1 0; 1 2 1; 2 3 2) — определитель, система, обратная', () => {
  const B = [[1, 1, 0], [1, 2, 1], [2, 3, 2]];
  assert.equal(det(B), 1);
  assert.deepEqual(mv(B, [1, 1, 2]), [2, 5, 9]);
  same(mm(B, [[1, -2, 1], [0, 2, -1], [-1, -1, 1]]), eye(3), 'B·B⁻¹');
  let f = 1;
  for (let i = 2; i <= 20; i++) f *= i;
  close(f, 2.4e18, 0.02, '20!');
  assert.ok(20 ** 3 / 3 < 3000);
});

test('3.4: шаги метода Гаусса — Жордана на рисунке 4 не меняют решения и дают строки из разбора', () => {
  const want = [[[4, 1, 6], [2, 3, 8]], [[4, 1, 6], [0, 2.5, 5]], [[4, 1, 6], [0, 1, 2]], [[4, 0, 4], [0, 1, 2]], [[1, 0, 1], [0, 1, 2]]];
  want.forEach((M, s) => same(D.gauss(s), M, 'шаг ' + s));
  for (let s = 0; s <= 4; s += 0.05) for (const [a, b, c] of D.gauss(s)) close(a * 1 + b * 2, c, 1e-12, 'точка (1; 2) при s = ' + s);
});

test('3.4: рисунок 3 — решение подстановкой, вырожденные случаи', () => {
  for (let d = -1; d <= 4.001; d += 0.05) {
    for (let b = 0; b <= 10; b += 0.5) {
      const r = D.lines(Math.round(d * 100) / 100, b);
      if (r.kind === 'one') {
        close(4 * r.x + r.y, 6, 1e-9, 'первое');
        close(2 * r.x + (Math.round(d * 100) / 100) * r.y, b, 1e-9, 'второе');
      } else assert.equal(r.kind, b === 3 ? 'many' : 'none');
    }
  }
  assert.deepEqual([D.lines(3, 8).x, D.lines(3, 8).y], [1, 2]);
});

test('3.4: рисунок 2 — путь туда и обратно; ошибка после возврата; P и Q склеиваются', () => {
  for (const k of ['ex', 'rot', 'shear', 'near']) {
    const m = D.MATS[k];
    vecSame(D.along(m, [0.3, 0.8], 2, [0, 0]), [0.3, 0.8], k + ': вернулись');
    vecSame(D.along(m, [0.3, 0.8], 1, [0, 0]), D.mul(m, [0.3, 0.8]), k + ': образ');
  }
  const miss = (k) => Math.hypot(...D.mul(D.inv(D.MATS[k]), D.NOISE));
  close(miss('ex'), 0.041, 0.001, 'промах примера');
  close(miss('near'), 1.118, 0.001, 'промах почти вырожденной');
  assert.equal(D.inv(D.MATS.sing), null);
  const [P, Q] = [[0.15, 0.8], [0.4, 0.3]];
  vecSame(D.mul(D.MATS.sing, P), D.mul(D.MATS.sing, Q), 'P и Q');
});

test('3.4: нормальные уравнения — минимум суммы квадратов', () => {
  const X = [[1, 1], [2, 1], [3, 1]];
  const y = [2, 3, 7];
  same(mm(T(X), X), [[14, 6], [6, 3]], 'XᵀX');
  assert.deepEqual(mv(T(X), y), [29, 12]);
  const sse = (w, b) => X.reduce((s, r, i) => s + (w * r[0] + b - y[i]) ** 2, 0);
  const best = sse(2.5, -1);
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) if (i || j) assert.ok(sse(2.5 + i / 50, -1 + j / 50) > best);
  assert.deepEqual(X.map((r, i) => 2.5 * r[0] - 1 - y[i]), [-0.5, 1, -0.5]);
});

test('3.4: обусловленность — κ ≈ 2,62 и ≈ 402, погрешность 0,35 % → 100 %, рост ≈ 284', () => {
  const kap = (M) => {
    const [hi, lo] = stretches(M);
    return hi / lo;
  };
  close(kap(A), 2.62, 0.002, 'κ(A)');
  close(kap([[1, 1], [1, 1.01]]), 402, 0.002, 'κ почти вырожденной');
  assert.ok(Math.abs(1 * 0 + 1 * 2 - 2) < 1e-12 && Math.abs(0 + 1.01 * 2 - 2.02) < 1e-12 && Math.abs(1 + 1.01 - 2.01) < 1e-12);
  const rel = 0.01 / Math.hypot(2, 2.01);
  close(rel, 0.0035, 0.0001, 'относительная погрешность b');
  close(1 / rel, 284, 0.002, 'рост'); // |Δx|/|x| = √2/√2 = 1
});

test('3.4: ответы задач', () => {
  assert.equal(det([[3, 1], [5, 2]]), 1);
  same(mm([[3, 1], [5, 2]], [[2, -1], [-5, 3]]), eye(2), 'задача 1');
  assert.deepEqual(mv([[2, -1], [-5, 3]], [4, 7]), [1, 1]);
  const G = [[2, 1, 1], [4, 3, 3], [2, 2, 3]];
  assert.deepEqual(mv(G, [1, -1, 2]), [3, 7, 6]);
  assert.equal(det(G), 2);
  for (const k of [-3, 0, 1, 5]) vecSame(mv([[k, 2], [2, k]], [2 / (k - 2), -2 / (k - 2)]), [2, -2], 'параметр k = ' + k);
  vecSame(mv([[-2, 2], [2, -2]], [3, 4]), [2, -2], 'k = −2, y = x + 1');
  same(mm([[1, -1, -2], [0, 1, -3], [0, 0, 1]], [[1, 1, 5], [0, 1, 3], [0, 0, 1]]), eye(3), 'нильпотентная');
  const X = [[1, 2], [2, 4], [3, 6]];
  same(mm(T(X), X), [[14, 28], [28, 56]], 'XᵀX');
  assert.deepEqual(mv(T(X), [5, 10, 15]), [70, 140]);
  for (const l of [0.01, 1, 10]) {
    const c = 70 / (70 + l);
    vecSame(mv([[14 + l, 28], [28, 56 + l]], [c, 2 * c]), [70, 140], 'гребневая, λ = ' + l);
  }
});

/* ================================================= урок 3.5 ================================================= */
const diag = (...d) => d.map((x, i) => d.map((_, j) => (i === j ? x : 0)));
const pow = (M, k) => (k ? mm(pow(M, k - 1), M) : eye(M.length));
const S = [[5, 2], [2, 2]];
/** Av = λv, v ≠ 0. */
const isEig = (M, v, l, msg) => {
  assert.ok(Math.hypot(...v) > 0.1, msg + ': вектор нулевой');
  vecSame(mv(M, v), v.map((x) => l * x), msg, 1e-9);
};

test('3.5: собственные векторы примеров, задач и теста — по определению', () => {
  isEig(A, [1, 1], 5, 'A, 5');
  isEig(A, [1, -2], 2, 'A, 2');
  assert.deepEqual(mv(A, [1, 0]), [4, 2]);
  isEig(S, [2, 1], 6, 'S, 6');
  isEig(S, [-1, 2], 1, 'S, 1');
  isEig([[1, 0], [0, 0]], [1, 0], 1, 'проекция');
  isEig([[1, 0], [0, 0]], [0, 1], 0, 'проекция');
  isEig([[0, 1], [1, 0]], [1, 1], 1, 'отражение');
  isEig([[0, 1], [1, 0]], [1, -1], -1, 'отражение и сумма двух нильпотентных');
  const M = [[3, 1], [0, 2]];
  for (const [v, l] of [[[1, 0], 3], [[1, -1], 2]]) {
    isEig(M, v, l, 'треугольная');
    isEig(mm(M, M), v, l * l, 'A²');
    isEig([[1 / 3, -1 / 6], [0, 1 / 2]], v, 1 / l, 'A⁻¹');
    isEig([[7, 1], [0, 6]], v, l + 4, 'A + 4I');
  }
  same(mm(M, [[1 / 3, -1 / 6], [0, 1 / 2]]), eye(2), 'обратная к треугольной');
  isEig([[1, 2], [2, 1]], [1, 1], 3, 'седло');
  isEig([[1, 2], [2, 1]], [-1, 1], -1, 'седло');
  isEig([[2, 1], [1, 2]], [1, -1], 1, 'вопрос 1');
});

test('3.5: диагонализация — A = VΛV⁻¹, степени и A⁵; S = QΛQᵀ', () => {
  const V = [[1, 1], [1, -2]];
  const Vi = [[2 / 3, 1 / 3], [1 / 3, -1 / 3]];
  same(mm(V, Vi), eye(2), 'V·V⁻¹');
  for (let k = 0; k <= 8; k++) {
    const [a, b] = [5 ** k, 2 ** k];
    same(mm(mm(V, diag(a, b)), Vi), pow(A, k), 'VΛᵏV⁻¹, k = ' + k);
    same([[(2 * a + b) / 3, (a - b) / 3], [(2 * a - 2 * b) / 3, (a + 2 * b) / 3]], pow(A, k), 'формула, k = ' + k);
  }
  assert.deepEqual(pow(A, 5), [[2094, 1031], [2062, 1063]]);
  const Q = [[2, -1], [1, 2]].map((r) => r.map((x) => x / Math.sqrt(5)));
  same(mm(T(Q), Q), eye(2), 'QᵀQ');
  same(mm(mm(Q, diag(6, 1)), T(Q)), S, 'QΛQᵀ');
});

test('3.5: собственные значения рисунков — корни характеристического многочлена, векторы — по определению', () => {
  const list = [...Object.values(E.FIND), ...Object.values(E.POWER)];
  for (let a = -3; a <= 6; a += 0.5) for (let b = -4; b <= 4; b += 0.5) for (const c of [-3, -1, 0, 2, 6]) list.push([a, b, b, c]);
  for (const m of list) {
    const r = E.eig(m);
    const M = [[m[0], m[1]], [m[2], m[3]]];
    if (!r.vals.length) {
      assert.ok((m[0] + m[3]) ** 2 - 4 * det(M) < 0, 'нет действительных корней: ' + m);
      continue;
    }
    for (const l of r.vals) assert.ok(Math.abs(det([[m[0] - l, m[1]], [m[2], m[3] - l]])) < 1e-9, 'det(A − λI): ' + m);
    if (!r.vecs) assert.deepEqual([m[1], m[2], m[0]], [0, 0, m[3]]);
    else r.vecs.forEach((v, i) => vecSame(mv(M, v), v.map((x) => r.vals[i] * x), 'Av = λv: ' + m, 1e-9));
    if (r.vecs && r.vecs.length === 2 && m[1] === m[2]) assert.ok(Math.abs(r.vecs[0][0] * r.vecs[1][0] + r.vecs[0][1] * r.vecs[1][1]) < 1e-9, 'перпендикулярны: ' + m);
  }
  assert.equal(E.eig(E.FIND.rot).vals.length, 0);
  assert.equal(E.eig(E.FIND.shear).vecs.length, 1);
  assert.deepEqual(E.eig(E.POWER.near).vals, [5, 4]);
  assert.deepEqual(E.eig(E.POWER.neg).vals, [5, -3]);
});

test('3.5: степенной метод — таблица, множитель 0,4, старт на второй прямой', () => {
  const rows = [[1, 0, 45, 4], [4, 2, 18.4, 5], [18, 14, 7.1, 5.077], [86, 78, 2.8, 5.042], [422, 406, 1.1, 5.018], [2094, 2062, 0.44, 5.008]];
  const X = E.power(E.FIND.ex, [1, 0], 20);
  rows.forEach(([p, q, ang, lam], k) => {
    assert.deepEqual(mv(pow(A, k), [1, 0]), [p, q]);
    const a = 45 - (Math.atan2(q, p) * 180) / Math.PI;
    assert.ok(Math.abs(a - ang) <= (k === 5 ? 0.005 : 0.05), 'угол, k = ' + k + ': ' + a);
    const w = mv(A, [p, q]);
    assert.ok(Math.abs((p * w[0] + q * w[1]) / (p * p + q * q) - lam) <= 0.0005, 'λ, k = ' + k);
    close(E.lineAngle(X[k], [1, 1]), a, 1e-9, 'рисунок, k = ' + k);
    close(E.rayleigh(E.FIND.ex, X[k]), (p * w[0] + q * w[1]) / (p * p + q * q), 1e-12, 'Рэлей рисунка');
    for (const lang of ['ru', 'en', 'uz']) {
      const n = (v) => String(v).replace('.', lang === 'en' ? '.' : '{,}');
      assert.ok(page('3.5', lang).includes('<td>$' + n(ang) + '^\\circ$</td><td>$' + n(lam) + '$</td>'), lang + ': строка таблицы k = ' + k);
    }
  });
  close(E.lineAngle(X[9], [1, 1]) / E.lineAngle(X[8], [1, 1]), 0.4, 0.001, 'множитель');
  const st = E.power(E.FIND.ex, E.snap(E.FIND.ex, -63, 0.6), 20);
  assert.ok(st.every((x) => E.lineAngle(x, [1, -2]) < 1e-3), 'со второй прямой не сходит');
  assert.equal(Math.ceil(Math.log(10) / Math.log(10 / 9)), 22);
});

test('3.5: квадратичная форма — главные оси, вид по знакам, линии уровня рисунка', () => {
  const f = (x, y) => 5 * x * x + 4 * x * y + 2 * y * y;
  for (let i = 0; i < 40; i++) {
    const [x, y] = [Math.cos(i) * (1 + i / 9), Math.sin(2 * i)];
    const [u, v] = [(2 * x + y) / Math.sqrt(5), (-x + 2 * y) / Math.sqrt(5)];
    close(6 * u * u + v * v, f(x, y), 1e-12, 'главные оси');
    const n = x * x + y * y;
    assert.ok(f(x, y) >= n - 1e-9 && f(x, y) <= 6 * n + 1e-9, 'границы');
    close((3 * (x + y) ** 2) / 2 - (y - x) ** 2 / 2, x * x + 4 * x * y + y * y, 1e-12, 'задача 4');
  }
  assert.equal(f(1, 1), 11);
  for (const [lev, abc] of [[4, [5, 2, 2]], [-9, [5, 4, 2]], [1, [1, 2, 4]]]) {
    const pts = E.level(...abc, lev, 30, 720).filter(Boolean);
    assert.ok(pts.length > 20);
    for (const [x, y] of pts) close(abc[0] * x * x + 2 * abc[1] * x * y + abc[2] * y * y, lev, 1e-9, 'уровень');
  }
  const kind = (a, b, c) => E.formKind(E.eig([a, b, b, c]).vals);
  assert.deepEqual([kind(5, 2, 2), kind(5, 4, 2), kind(1, 2, 4), kind(-1, 0, -2), kind(-1, 2, -4), kind(0, 0, 0), kind(3, 0, 3)], ['bowl', 'saddle', 'trough', 'dome', 'ridge', 'zero', 'bowl']);
  const [hi, lo] = stretches(S);
  close(hi / lo, 6, 1e-6, 'κ(S)');
});

test('3.5: шаг градиентного спуска, подписчики', () => {
  const run = (eta, t) => {
    let x = [1, 0];
    for (let i = 0; i < t; i++) x = x.map((v, j) => v - eta * mv(S, x)[j]);
    return Math.hypot(...x);
  };
  assert.ok(run(0.332, 5000) < 1e-6 && run(0.335, 5000) > 1e6, 'порог 1/3');
  close(run(2 / 7, 7), (5 / 7) ** 7, 1e-12, 'ровно qᵗ');
  assert.ok(run(2 / 7, 21) <= 1e-3 && run(2 / 7, 20) > 1e-3, '21 шаг');
  const P = [[0.9, 0.2], [0.1, 0.8]];
  let x = [0, 300];
  for (let k = 0; k <= 12; k++) {
    vecSame(x, [200 - 200 * 0.7 ** k, 100 + 200 * 0.7 ** k], 'подписчики, k = ' + k, 1e-9);
    x = mv(P, x);
  }
});

test('3.5: PCA — ковариация, дисперсия проекций, доли; облако рисунка', () => {
  const Z = E.center(E.POINTS);
  assert.deepEqual(Z, [[-3, -2], [-1, 0], [1, 2], [3, 0]]);
  same(mm(T(Z), Z).map((r) => r.map((v) => v / 4)), S, 'C');
  assert.deepEqual(E.cov(Z), [5, 2, 2, 2]);
  const q = [2 / Math.sqrt(5), 1 / Math.sqrt(5)];
  vecSame(Z.map((z) => (z[0] * q[0] + z[1] * q[1]) * Math.sqrt(5)), [-8, -2, 4, 6], 'проекции');
  let best = 0;
  for (let d = 0; d < 180; d += 0.05) best = Math.max(best, E.variance(Z, E.at(d)));
  close(best, 6, 1e-5, 'наибольшая дисперсия');
  close(E.variance(Z, q), 6, 1e-12, 'на первой компоненте');
  assert.deepEqual([6 / 7, 5 / 7, 2 / 7].map((v) => Math.round(100 * v)), [86, 71, 29]);
  same(mm(T(E.POINTS), E.POINTS).map((r) => r.map((v) => v / 4)), [[30, 22], [22, 18]], 'без центрирования');
  const g = E.eig([30, 22, 22, 18]).vecs[0];
  assert.ok(Math.abs(g[0] - 0.79) < 0.005 && Math.abs(g[1] - 0.61) < 0.005);
  const C = E.center(E.cloud(60));
  assert.ok(C.every((p) => Math.abs(p[0]) < 4.2 && Math.abs(p[1]) < 3), 'облако в кадре');
  const e = E.eig(E.cov(C));
  let m = 0;
  for (let d = 0; d < 180; d += 0.05) m = Math.max(m, E.variance(C, E.at(d)));
  close(m, e.vals[0], 1e-5, 'облако');
});

test('3.5: ненулевые собственные значения XᵀX и XXᵀ совпадают', () => {
  const X = [[1, 2, 0], [0, 1, 3]];
  const B = mm(X, T(X));
  const r = E.eig([B[0][0], B[0][1], B[1][0], B[1][1]]);
  r.vals.forEach((l, i) => {
    assert.ok(l > 0);
    isEig(mm(T(X), X), mv(T(X), r.vecs[i]), l, 'Xᵀw');
  });
  assert.ok(Math.abs(det(mm(T(X), X))) < 1e-9);
});

test('3.4 и 3.5: в формулах теста нет удвоенных слэшей перед командами', () => {
  for (const id of ['3.4', '3.5']) for (const lang of ['ru', 'en', 'uz']) {
    const quiz = JSON.parse(page(id, lang).match(/<script type="application\/json">([\s\S]*?)<\/script>/)[1]);
    for (const q of quiz) for (const s of [q.q, q.explain, ...q.options]) assert.ok(!/\\\\[a-z]/.test(s), id + ' ' + lang + ': ' + s);
  }
});
