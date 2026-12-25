// Уроки 5.3 «Нормальное распределение» и 5.4 «Правдоподобие»: числа таблиц, примеров и задач считаются заново —
// численным интегралом, перебором, разностной производной; формулы рисунков (MC.normalLesson, MC.likelihoodLesson)
// сверяются с независимым расчётом, случайные серии воспроизводятся по зерну. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_5_3', 'lesson.js'));
require(path.join(ROOT, 'lessons', 'lesson_5_4', 'lesson.js'));
const N = globalThis.MC.normalLesson;
const K = globalThis.MC.likelihoodLesson;

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, msg + ': ' + a + ' ≠ ' + b);
/** Интеграл методом Симпсона. */
function simpson(f, a, b, n = 4000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
const bell = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
const PhiI = (z) => 0.5 + simpson((t) => bell(t, 0, 1), 0, z);
const pages = (id) => ['', 'en/', 'uz/'].map((L) => [L || 'ru', fs.readFileSync(path.join(ROOT, L, 'lessons', 'lesson_' + id, 'index.html'), 'utf8').replace(/\{,\}/g, '.')]);
/** Число стоит на странице каждого языка в том виде, в каком его даёт расчёт. */
function onPages(id, list) {
  for (const [L, html] of pages(id)) {
    for (const [v, digits, what] of list) {
      const s = v.toFixed(digits);
      assert.ok(new RegExp('(?<![\\d.])' + s.replace('.', '\\.') + '(?!\\d)').test(html), L + ': нет числа ' + s + ' (' + what + ')');
    }
  }
}

/* ================================== 5.3 ================================== */
test('5.3: плотность — площадь 1, среднее μ, дисперсия σ², перегибы μ ± σ', () => {
  for (const [m, s] of [[250, 4], [0, 1], [-1, 0.1]]) {
    const I = (g) => simpson((x) => g(x) * N.pdf(x, m, s), m - 12 * s, m + 12 * s);
    near(I(() => 1), 1, 1e-10, 'площадь');
    near(I((x) => x), m, 1e-8, 'среднее');
    near(I((x) => (x - m) ** 2), s * s, 1e-8, 'дисперсия');
    const d2 = (x, h = s * 1e-3) => (bell(x + h, m, s) - 2 * bell(x, m, s) + bell(x - h, m, s)) / (h * h);
    for (const e of [-1, 1]) assert.ok(d2(m + e * 0.99 * s) < 0 && d2(m + e * 1.01 * s) > 0, 'перегиб');
  }
  near(simpson((z) => Math.exp((-z * z) / 2), -12, 12), Math.sqrt(2 * Math.PI), 1e-10, '√(2π)');
  near(simpson((r) => Math.exp((-r * r) / 2) * 2 * Math.PI * r, 0, 12), 2 * Math.PI, 1e-9, 'кольца');
});

test('5.3: Φ рисунков совпадает с интегралом; таблица, правило 68–95–99,7, примеры и задачи', () => {
  for (let z = -6; z <= 6; z += 0.37) near(N.Phi(z), PhiI(z), 1e-10, 'Φ(' + z + ')');
  const k = (z) => 100 * (2 * PhiI(z) - 1);
  onPages('5_3', [
    ...[0.5, 1, 1.5, 1.645, 1.96, 2, 2.576].map((z) => [PhiI(z), 4, 'Φ(' + z + ')']),
    [k(1), 2, '±σ'], [k(2), 2, '±2σ'], [k(3), 2, '±3σ'], [100 * (1 - 1 / 9), 2, 'Чебышёв k = 3'],
    [PhiI(-2), 4, 'брак'], [100 * PhiI(-2), 2, 'брак, %'], [PhiI(-0.5), 4, 'пачка легче 248'],
    [1 - PhiI(1.5), 4, 'задача 1'], [PhiI(2) - PhiI(-1), 4, 'задача 1, отрезок'], [PhiI(-1), 4, 'задача 3'],
    [1 - PhiI(0.4), 4, 'задача 4'], [1 - PhiI(1.9), 4, 'задача 5'], [bell(250, 250, 4), 4, 'f(250)'],
    [PhiI(0.125) - PhiI(-0.125), 4, 'полоса 249,5–250,5'], [1 / (0.1 * Math.sqrt(2 * Math.PI)), 2, 'высота при σ = 0,1'],
    [1 - (2 / Math.PI) * Math.atan(10), 3, 'хвост Коши'], [Math.sqrt(32), 2, 'сумма двух пачек'],
    [Math.exp(-0.5), 3, 'z = 1'], [Math.exp(-2), 3, 'z = 2'], [Math.exp(-4.5), 3, 'z = 3'],
    [250 - 4 * 2.326, 1, 'задача 2'], [1.96 * Math.sqrt(0.09 / 1000), 4, 'задача 6'], [(1.96 ** 2 * 0.09) / 1e-4, 1, 'размер теста'],
  ]);
  near(PhiI(2.326), 0.99, 2e-5, 'Φ(2,326)');
  near(PhiI(3), 0.9987, 6e-5, 'Φ(3)');
  // хвост нормальной величины за 10: оценка сверху φ(10)/10
  assert.ok((2 * bell(10, 0, 1)) / 10 < 1e-22);
  // задача 5: точный биномиальный хвост
  let c = 1;
  let tail = 0;
  for (let j = 0; j <= 100; j++) {
    if (j >= 60) tail += c;
    c = (c * (100 - j)) / (j + 1);
  }
  onPages('5_3', [[tail / 2 ** 100, 4, '≥ 60 гербов точно']]);
});

test('5.3: квантили Стьюдента 2,776; 2,131; 1,984 — по интегралу плотности', () => {
  for (const [t, nu] of [[2.776, 4], [2.131, 15], [1.984, 99]]) {
    const g = (x) => (1 + (x * x) / nu) ** (-(nu + 1) / 2);
    const all = 2 * simpson((u) => g(Math.tan(u)) / Math.cos(u) ** 2, 0, Math.PI / 2 - 1e-6, 40000);
    near((2 * simpson(g, 0, t)) / all, 0.95, 1e-4, 't при ν = ' + nu);
  }
});

test('5.3: сумма нормальных — свёртка плотностей', () => {
  for (const x of [240, 250, 498, 503]) {
    const f = simpson((t) => bell(t, 250, 4) * bell(x - t, 252, 3), 200, 300);
    near(f, bell(x, 502, 5), 1e-9, 'свёртка в ' + x);
  }
});

test('5.3: таблица зазоров |F_n − Φ| — прямым перебором и численной свёрткой', () => {
  // независимый расчёт: рекурсия по числу слагаемых с отображением «сумма → вероятность»
  const gap = (p, n) => {
    let d = new Map([[0, 1]]);
    for (let i = 0; i < n; i++) {
      const e = new Map();
      for (const [s, q] of d) p.forEach((r, k) => e.set(s + k, (e.get(s + k) || 0) + q * r));
      d = e;
    }
    const m = p.reduce((s, q, k) => s + k * q, 0);
    const v = p.reduce((s, q, k) => s + k * k * q, 0) - m * m;
    let F = 0;
    let g = 0;
    for (const s of [...d.keys()].sort((a, b) => a - b)) {
      const P = PhiI((s - n * m) / Math.sqrt(n * v));
      g = Math.max(g, Math.abs(F - P));
      F += d.get(s);
      g = Math.max(g, Math.abs(F - P));
    }
    return g;
  };
  const die = Array(6).fill(1 / 6);
  const rows = [];
  for (const n of [1, 4, 16, 64]) {
    near(N.zsum('die', n).gap, gap(die, n), 1e-9, 'кубик ' + n);
    near(N.zsum('rare', n).gap, gap([0.9, 0.1], n), 1e-9, 'редкое ' + n);
    // показательное: плотность Эрланга интегрируем численно
    let lf = 0;
    for (let k = 2; k < n; k++) lf += Math.log(k);
    const f = (x) => (x <= 0 ? (n === 1 ? 1 : 0) : Math.exp((n - 1) * Math.log(x) - x - lf));
    let F = 0;
    let g = PhiI(-Math.sqrt(n));
    const h = (n + 6 * Math.sqrt(n)) / 3000;
    for (let i = 0; i < 3000; i++) {
      F += simpson(f, i * h, (i + 1) * h, 4);
      g = Math.max(g, Math.abs(F - N.Phi(((i + 1) * h - n) / Math.sqrt(n))));
    }
    near(N.zsum('exp', n).gap, g, 2e-5, 'показательное ' + n);
    for (const key of ['die', 'rare', 'exp']) rows.push([N.zsum(key, n).gap, 4, key + ', n = ' + n]);
    // неравенство Берри — Эссеена с C = 0,5
    const rho = (0.09 * 0.82) / 0.027; // E|X − p|³/σ³ при p = 0,1
    assert.ok(N.zsum('rare', n).gap <= (0.5 * rho) / Math.sqrt(n), 'Берри — Эссеен');
  }
  onPages('5_3', rows);
  const z = N.zsum('exp', 16);
  assert.ok(z.curve.every((q) => Number.isFinite(q[1]) && q[1] >= 0));
  for (const key of ['die', 'rare']) near(N.zsum(key, 25).bars.reduce((s, q) => s + q.h * q.w, 0), 1, 1e-12, 'площадь столбцов');
});

test('5.3: случайные серии — воспроизводимы, выброс Коши 2186 в первой серии, накрытие 95 %', () => {
  const a = N.running(1, 1000);
  assert.deepEqual(a.cauchy, N.running(1, 1000).cauchy);
  near(a.big[999], 2186.3, 0.05, 'выброс');
  onPages('5_3', [[a.big[999] / 1000, 2, 'вклад выброса']]);
  for (const [z, p] of [[1, 0.6827], [1.96, 0.95], [2.576, 0.99]]) {
    let hit = 0;
    for (let s = 1; s <= 400; s++) hit += N.ciSeries(s, 50, 16, z).filter((q) => q.hit).length;
    near(hit / 20000, p, 4 * Math.sqrt((p * (1 - p)) / 20000), 'накрытие при z = ' + z);
  }
  const r = N.rng(7);
  const xs = Array.from({ length: 40000 }, () => N.gauss(r));
  near(xs.reduce((s, x) => s + x, 0) / 40000, 0, 0.02, 'среднее gauss');
  near(xs.reduce((s, x) => s + x * x, 0) / 40000, 1, 0.03, 'дисперсия gauss');
});

/* ================================== 5.4 ================================== */
const lse = (z) => Math.log(1 + Math.exp(z));

test('5.4: монета — перебор p даёт k/n, площадь под правдоподобием 1/(n + 1)', () => {
  for (const [n, k] of [[10, 7], [20, 6], [4, 0], [3, 3]]) {
    const L = (p) => p ** k * (1 - p) ** (n - k);
    let best = 0;
    for (let i = 0; i <= 10000; i++) if (L(i / 10000) > L(best)) best = i / 10000;
    near(best, k / n, 1e-9, 'максимум ' + k + '/' + n);
    near(simpson((p) => K.binom(n, k, p), 0, 1), 1 / (n + 1), 1e-9, 'площадь');
    near([...Array(n + 1).keys()].reduce((s, j) => s + K.binom(n, j, 0.37), 0), 1, 1e-12, 'сумма по k');
  }
  onPages('5_4', [
    [0.5 ** 10, 6, 'честная'], [0.7 ** 7 * 0.3 ** 3, 6, 'гнутая'], [(0.7 ** 7 * 0.3 ** 3) / 0.5 ** 10, 2, 'отношение'],
    [-1000 * Math.log(0.4), 2, 'сумма логарифмов'], [(0.3 ** 6 * 0.7 ** 14) / 0.5 ** 20, 2, 'задача 1'], [701 / 1002, 4, 'MAP 700 из 1000'],
  ]);
  assert.equal(0.4 ** 1000, 0);
  assert.equal(Math.round(1000 * Math.log10(0.4)), -398);
  assert.equal(Math.floor(1000 * (0.7 * Math.log10(0.7) + 0.3 * Math.log10(0.3))) + 1, -265);
  let tail = 0;
  for (let j = 0; j <= 6; j++) tail += 2 * K.binom(20, j, 0.5);
  onPages('5_4', [[100 * tail, 1, 'двусторонний хвост 6 из 20']]);
  // MAP с плотностью 6p(1 − p): площадь 1, максимум (k + 1)/(n + 2)
  near(simpson((p) => 6 * p * (1 - p), 0, 1), 1, 1e-12, 'априорная плотность');
  const post = (p) => p ** 3 * 6 * p * (1 - p);
  let m = 0;
  for (let i = 0; i <= 10000; i++) if (post(i / 10000) > post(m)) m = i / 10000;
  near(m, 4 / 5, 1e-9, 'MAP 3 из 3');
});

test('5.4: пять пачек — максимум ℓ(μ, σ) перебором; смещение дисперсии', () => {
  const xs = [246, 249, 250, 253, 257];
  assert.deepEqual(K.PACKS, xs);
  const ll = (m, s) => xs.reduce((q, x) => q + Math.log(bell(x, m, s)), 0);
  const f = K.normFit(xs);
  assert.deepEqual([f.mu, f.ss, f.s2, f.u2], [251, 70, 14, 17.5]);
  let b = [-Infinity];
  for (let m = 249; m <= 253; m += 0.05) for (let s = 2; s <= 6; s += 0.01) if (ll(m, s) > b[0]) b = [ll(m, s), m, s];
  near(b[1], 251, 0.026, 'μ̂');
  near(b[2], Math.sqrt(14), 0.006, 'σ̂');
  near(K.normLL(xs, 247, 6), ll(247, 6), 1e-10, 'ℓ');
  onPages('5_4', [[-ll(251, Math.sqrt(14)), 3, 'ℓ max'], [-ll(250, 4), 3, 'ℓ(250, 4)'], [Math.sqrt(14), 2, 'σ̂']]);
  // E[σ̂²] = (n − 1)/n·σ² по случайным выборкам
  const r = N.rng(5);
  let s = 0;
  for (let i = 0; i < 40000; i++) s += K.normFit([0, 0, 0, 0, 0].map(() => N.gauss(r))).s2;
  near(s / 40000, 0.8, 0.012, 'смещение');
});

test('5.4: прямые MSE и MAE — против сеточного поиска, с выбросом и без', () => {
  const { x, y } = K.LINE;
  const out = [...y.slice(0, 5), 17.5];
  for (const Y of [y, out, [3, -1, 4, 1, 5, 9]]) {
    for (const [fit, g] of [[K.ols(x, Y), (e) => e * e], [K.lad(x, Y), Math.abs]]) {
      const F = (w, b) => x.reduce((s, v, i) => s + g(Y[i] - w * v - b), 0);
      const f0 = F(fit.w, fit.b);
      for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) assert.ok(F(fit.w + i * 0.05, fit.b + j * 0.1) >= f0 - 1e-9, 'не минимум');
    }
  }
  onPages('5_4', [[K.ols(x, y).w, 2, 'наклон MSE'], [K.ols(x, out).w, 2, 'наклон MSE с выбросом']]);
  for (const Y of [y, out]) {
    near(K.lad(x, Y).w, 1, 1e-12, 'наклон MAE');
    near(K.lad(x, Y).b, 0.5, 1e-12, 'сдвиг MAE');
  }
});

test('5.4: логистическая регрессия — градиент против разностей, минимум, разделимые классы', () => {
  const C = K.CLS;
  const F = (Y, w, b, lam) => C.x.reduce((s, x, i) => { const p = 1 / (1 + Math.exp(-w * x - b)); return s - (Y[i] ? Math.log(p) : Math.log(1 - p)); }, 0) / 8 + (lam / 2) * w * w;
  const h = 1e-5;
  for (const Y of [C.mix, C.sep]) for (const [w, b, lam] of [[0, 0, 0], [0.7, -0.4, 0], [-1.2, 1, 0.1], [2.5, 0.3, 0.1]]) {
    const g = K.logit(C.x, Y, w, b, lam);
    near(g.total, F(Y, w, b, lam), 1e-12, 'потери');
    near(g.gw, (F(Y, w + h, b, lam) - F(Y, w - h, b, lam)) / (2 * h), 1e-8, '∂w');
    near(g.gb, (F(Y, w, b + h, lam) - F(Y, w, b - h, lam)) / (2 * h), 1e-8, '∂b');
    near(g.like, Math.exp(-8 * F(Y, w, b, 0)), 1e-12, 'произведение');
  }
  const m = K.descend(C.x, C.mix, 0, 0, 0, 1, 200);
  const g = K.logit(C.x, C.mix, m.w, m.b);
  assert.ok(Math.hypot(g.gw, g.gb) < 1e-6);
  onPages('5_4', [[m.w, 4, 'w'], [m.b, 3, 'b'], [g.loss, 4, 'log-loss'], [K.descend(C.x, C.sep, 0, 0, 0, 1, 100).w, 1, '100 шагов'],
    [K.descend(C.x, C.sep, 0, 0, 0, 1, 10000).w, 1, '10 000 шагов'], [K.descend(C.x, C.sep, 0, 0, 0.1, 1, 3000).w, 2, 'со штрафом']]);
  assert.ok(Number.isFinite(K.logit(C.x, C.mix, 500, 0).loss));
});

test('5.4: энтропия, KL, softmax и задачи', () => {
  const p = [0.7, 0.2, 0.1];
  const q = [0.5, 0.3, 0.2];
  const S = (a, f) => a.reduce((s, v, i) => s + f(v, i), 0);
  const H = -S(p, (v) => v * Math.log(v));
  const CE = -S(p, (v, i) => v * Math.log(q[i]));
  const kl = (a, b) => S(a, (v, i) => v * Math.log(v / b[i]));
  near(CE - H, kl(p, q), 1e-12, 'CE = H + KL');
  const Hc = -0.7 * Math.log(0.7) - 0.3 * Math.log(0.3);
  near(Math.exp(10 * kl([0.7, 0.3], [0.5, 0.5])), (0.7 ** 7 * 0.3 ** 3) / 0.5 ** 10, 1e-9, 'отношение правдоподобий');
  const e = [2, 1, 0].map(Math.exp);
  const sm = e.map((v) => v / S(e, (t) => t));
  const s1 = 1 / (1 + Math.exp(-1));
  const [w, b] = [0.5 - (s1 - 1) * 2, 1 - s1];
  const z = 2 * w + b;
  onPages('5_4', [
    [H, 4, 'H'], [CE, 4, 'CE'], [kl(p, q), 4, 'KL'], [kl(q, p), 4, 'KL наоборот'], [Hc, 4, 'H монеты'], [Math.LN2, 4, 'ln 2'], [Math.LN2 - Hc, 4, 'KL монеты'],
    [sm[0], 3, 'softmax 1'], [sm[1], 3, 'softmax 2'], [sm[2], 3, 'softmax 3'], [-Math.log(sm[0]), 3, 'CE softmax'],
    [-Math.log(0.9), 3, '0,9'], [-Math.log(0.01), 3, '0,01'], [0.9 * 0.8 * 0.6, 3, 'задача 2'], [-Math.log(0.432) / 3, 3, 'log-loss'],
    [s1, 4, 'σ(1)'], [lse(-1), 4, 'потери до'], [1 - s1, 4, 'p − y'], [2 * (1 - s1), 4, '∂w'], [w, 4, 'w'], [z, 4, 'z'], [1 / (1 + Math.exp(-z)), 4, 'p после'], [lse(-z), 4, 'потери после'],
    [13 / 5, 1, 'задача 5'], [13 / 10, 1, 'MAP'], [(250 + 253 / 4) / 1.25, 1, 'весы'],
  ]);
  // задача 5: минимум суммы квадратов со штрафом перебором
  const R = (t) => (3 - t) ** 2 + (5 - 2 * t) ** 2 + 5 * t * t;
  assert.ok(R(1.3) < R(1.301) && R(1.3) < R(1.299));
  near((Math.log(2) + Math.log(8)) / 2, 2 * Math.LN2, 1e-12, 'вопрос 5');
});
