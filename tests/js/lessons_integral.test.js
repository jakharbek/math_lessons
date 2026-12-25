// Уроки 4.1 «Площадь под кривой» и 4.2 «Формула Ньютона — Лейбница»: таблицы, примеры и ответы задач считаются
// заново — прямым суммированием, перебором и численным интегралом. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_4_1', 'lesson.js'));
require(path.join(ROOT, 'lessons', 'lesson_4_2', 'lesson.js'));
const A = globalThis.MC.areaLesson;
const N = globalThis.MC.ftcLesson;

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, msg + ': ' + a + ' ≠ ' + b);
/** Составная формула Симпсона — независимый от урока численный интеграл. */
function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
/** Сумма Римана напрямую: c — место точки в полоске, 0 — левый край, 1 — правый. */
const riemann = (f, a, b, n, c) => {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += f(a + (i + c) * h);
  return s * h;
};
const pages = (les) => ['', 'en/', 'uz/'].map((p) => fs.readFileSync(path.join(ROOT, p + 'lessons/' + les + '/index.html'), 'utf8'));
/** Число есть в тексте каждой страницы (в en — с точкой, в ru и uz — «{,}»). */
function inText(les, nums) {
  pages(les).forEach((html, i) => nums.forEach((s) => assert.ok(html.includes(i === 1 ? s : s.replace('.', '{,}')), les + ' [' + i + ']: нет числа ' + s)));
}

/* =============================== 4.1 =============================== */
test('4.1: первообразные функций рисунков дают их численный интеграл', () => {
  for (const [k, fn] of Object.entries(A.FN)) {
    if (k === 'jump') continue;
    close(A.exact(fn), simpson(fn.f, fn.a, fn.b, 200000), 1e-6, k);
  }
  close(A.exact(A.FN.jump), simpson(A.FN.jump.f, 0, 0.6 - 1e-12) + simpson(A.FN.jump.f, 0.6, 1), 1e-9, 'со скачком');
});

test('4.1: таблица сумм для x² и точные формулы ошибок', () => {
  const f = (x) => x * x;
  const T = [
    [4, 0.21875, 0.46875, 0.328125, 0.34375],
    [10, 0.285, 0.385, 0.3325, 0.335],
    [100, 0.32835, 0.33835, 0.333325, 0.33335],
    [1000, 0.3328335, 0.3338335, 0.33333325, 0.3333335],
  ];
  for (const [n, l, r, m, t] of T) {
    const [L, R, M] = [0, 1, 0.5].map((c) => riemann(f, 0, 1, n, c));
    close(L, l, 1e-12, 'L_' + n);
    close(R, r, 1e-12, 'R_' + n);
    close(M, m, 1e-12, 'M_' + n);
    close((L + R) / 2, t, 1e-12, 'T_' + n);
    close(L - 1 / 3, -1 / (2 * n) + 1 / (6 * n * n), 1e-12, 'ошибка L');
    close(M - 1 / 3, -1 / (12 * n * n), 1e-12, 'ошибка M');
    close((L + R) / 2 - 1 / 3, 1 / (6 * n * n), 1e-12, 'ошибка T');
    close((2 * M + (L + R) / 2) / 3, 1 / 3, 1e-12, 'Симпсон');
    inText('lesson_4_1', [l, r, m, t].map(String));
    for (const [how, v] of [['left', L], ['right', R], ['mid', M], ['trap', (L + R) / 2]]) close(A.sum(A.FN.sq, n, how), v, 1e-12, 'рисунок ' + how);
  }
  for (let n = 1; n < 40; n++) {
    let q = 0;
    for (let i = 1; i <= n; i++) q += i * i;
    assert.equal(q, (n * (n + 1) * (2 * n + 1)) / 6);
  }
});

test('4.1: оценка теоремы о монотонной функции верна для случайных разбиений и точек', () => {
  const r = A.rng(5);
  for (const k of ['sq', 'root', 'decay', 'jump']) {
    const fn = A.FN[k];
    const I = A.exact(fn);
    for (let t = 0; t < 200; t++) {
      const x = [fn.a, fn.b, ...Array.from({ length: 1 + Math.floor(r() * 30) }, () => fn.a + (fn.b - fn.a) * r())].sort((u, v) => u - v);
      let s = 0;
      let mesh = 0;
      for (let i = 1; i < x.length; i++) {
        mesh = Math.max(mesh, x[i] - x[i - 1]);
        s += fn.f(x[i - 1] + (x[i] - x[i - 1]) * r()) * (x[i] - x[i - 1]);
      }
      assert.ok(Math.abs(s - I) <= mesh * Math.abs(fn.f(fn.b) - fn.f(fn.a)) + 1e-12, k);
    }
  }
  for (const k of ['sq', 'jump']) for (let n = 2; n <= 40; n++) close(A.upper(A.FN[k], n) - A.lower(A.FN[k], n), 1 / n, 1e-12, 'зазор ' + k + ' при n = ' + n);
});

test('4.1: оценка ошибки средних точек; порядок теряется у √x', () => {
  // decay: |f''| ≤ 1 на [0; 2]
  for (const n of [1, 5, 40]) assert.ok(Math.abs(A.sum(A.FN.decay, n, 'mid') - A.exact(A.FN.decay)) <= 8 / (24 * n * n));
  const k = (key, how) => Math.abs(A.sum(A.FN[key], 100, how) - A.exact(A.FN[key])) / Math.abs(A.sum(A.FN[key], 1000, how) - A.exact(A.FN[key]));
  close(k('sq', 'mid'), 100, 0.1, 'x²');
  close(k('decay', 'trap'), 100, 0.1, 'e^{-x}');
  assert.ok(k('root', 'mid') < 40 && k('root', 'mid') > 25, '√x: ' + k('root', 'mid'));
  close(A.spread(A.FN.sq), Math.sqrt(4 / 45), 1e-6, 'σ для Монте-Карло');
  close(A.spread(A.FN.sq), 0.298, 5e-4, '0,298 в тексте');
});

test('4.1: площадь со знаком на рисунке', () => {
  const w = A.parts(A.FN.wave, 0, 2 * Math.PI);
  close(w.up, 2, 1e-9, 'синус сверху');
  close(w.down, 2, 1e-9, 'синус снизу');
  for (const k of ['wave', 'speed', 'cube']) {
    const fn = A.FN[k];
    for (const [p, q] of [[fn.a, fn.b], [fn.a + 0.3, fn.b - 0.7], [fn.from, fn.to]]) {
      const s = A.parts(fn, p, q);
      close(s.up, simpson((x) => Math.max(fn.f(x), 0), p, q, 60000), 1e-5, k + ' сверху');
      close(s.down, simpson((x) => Math.max(-fn.f(x), 0), p, q, 60000), 1e-5, k + ' снизу');
      close(s.up - s.down, s.total, 1e-9, k + ' итог');
    }
  }
});

test('4.1: примеры, AUC и ответы задач', () => {
  const f = (x) => x * x;
  close(simpson(f, 1, 2), 7 / 3, 1e-12, '∫₁² x²');
  close(simpson((x) => 6 * x * x - 1, 0, 1), 1, 1e-12, 'линейность');
  const auc = (pos, neg) => pos.reduce((s, p) => s + neg.filter((q) => p > q).length, 0) / (pos.length * neg.length);
  close(auc([0.9, 0.7, 0.4], [0.8, 0.3, 0.2]), 7 / 9, 1e-12, 'AUC примера');
  const pos = [0.8, 0.6, 0.35];
  const neg = [0.7, 0.3, 0.2, 0.1];
  close(auc(pos, neg), 5 / 6, 1e-12, 'AUC задачи');
  close(auc(pos.map(f), neg.map(f)), 5 / 6, 1e-12, 'AUC после квадрата');
  assert.equal(riemann(f, 0, 2, 4, 0), 1.75);
  assert.equal(riemann(f, 0, 2, 4, 1), 3.75);
  close(simpson((x) => 2 - x, -1, 3), 4, 1e-12, 'прямая');
  close(simpson((x) => Math.abs(2 - x), -1, 3, 4000), 5, 1e-9, 'модуль');
  close(simpson((x) => Math.sqrt(4 - x * x), -2, 2, 400000), 2 * Math.PI, 1e-5, 'полукруг');
  close(riemann((x) => x ** 3, 0, 1, 10, 1), 0.3025, 1e-12, 'куб');
  close(simpson((x) => Math.exp(x * x), 0, 1), 1.46265, 5e-6, 'e^{x²}');
  close((1 + Math.exp(0.25)) / 2, 1.142, 5e-4, 'нижняя граница');
  close((Math.exp(0.25) + Math.E) / 2, 2.001, 5e-4, 'верхняя граница');
  const left = (n) => 1 / (2 * n) - 1 / (6 * n * n);
  assert.ok(left(5000) <= 1e-4 && left(4999) > 1e-4);
  close(left(4999), 1.00013e-4, 6e-10, '4999');
  assert.ok(1 / (12 * 29 * 29) <= 1e-4 && 1 / (12 * 28 * 28) > 1e-4);
  close((0.298 / 1e-4) ** 2, 8.9e6, 5e4, 'Монте-Карло');
  // тест: правая сумма для x на [0; 2] при двух полосках; среднее x² на [0; 3]
  assert.equal(riemann((x) => x, 0, 2, 2, 1), 3);
  close(simpson(f, 0, 3) / 3, 3, 1e-12, 'среднее');
});

/* =============================== 4.2 =============================== */
const diff = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

test('4.2: таблица первообразных — разностная производная F равна f', () => {
  const sg = (x) => 1 / (1 + Math.exp(-x));
  const T = [
    [(x) => x ** 1.7, (x) => x ** 2.7 / 2.7, [0.3, 1, 2]],
    [(x) => 1 / x, (x) => Math.log(Math.abs(x)), [-2, -0.4, 0.5, 3]],
    [(x) => Math.exp(-0.7 * x), (x) => Math.exp(-0.7 * x) / -0.7, [-1, 0, 2]],
    [(x) => 3 ** x, (x) => 3 ** x / Math.log(3), [-1, 0, 1.5]],
    [Math.sin, (x) => -Math.cos(x), [-1, 0.3, 2]],
    [Math.cos, Math.sin, [-1, 0.3, 2]],
    [(x) => 1 / (1 + x * x), Math.atan, [-2, 0, 1]],
    [(x) => 1 / Math.sqrt(1 - x * x), Math.asin, [-0.6, 0, 0.7]],
    [sg, (x) => Math.log(1 + Math.exp(x)), [-3, 0, 2]],
    [Math.log, (x) => x * Math.log(x) - x, [0.2, 1, 4]],
  ];
  T.forEach(([f, F, xs], i) => xs.forEach((x) => close(diff(F, x), f(x), 1e-7, 'строка ' + (i + 1) + ', x = ' + x)));
});

test('4.2: таблица прибавок площади и среднее значение', () => {
  const P = (x) => x ** 3 / 3;
  for (const [h, d, q] of [[0.1, 0.110333, 1.10333], [0.01, 0.0101003, 1.01003], [0.001, 0.001001, 1.001]]) {
    const v = simpson((t) => t * t, 1, 1 + h);
    close(v, P(1 + h) - P(1), 1e-12, 'прибавка');
    close(v, d, d * 5e-6, 'в таблице');
    close(v / h, q, 6e-6, 'частное');
    inText('lesson_4_2', [String(h), String(d), String(q)]);
  }
  close((1 / Math.sqrt(3)) ** 2, simpson((t) => t * t, 0, 1), 1e-12, 'c = 1/√3');
  close(1 / Math.sqrt(3), 0.577, 5e-4, '0,577');
});

test('4.2: Φ на рисунке — интеграл f, а её наклон — f', () => {
  for (const [k, fn] of Object.entries(N.FN)) {
    for (const u of [0.15, 0.4, 0.62, 0.9]) {
      const x = fn.x[0] + (fn.x[1] - fn.x[0]) * u;
      const low = fn.low === -Infinity ? -40 : fn.low;
      close(fn.Phi(x), fn.jump === undefined ? simpson(fn.f, low, x, 8000) : simpson(fn.f, 0, Math.max(0, x)), 1e-6, k + ', Φ(' + x + ')');
      close(diff(fn.Phi, x), fn.f(x), 1e-6, k + ', наклон');
    }
    for (const z of fn.zeros || []) assert.equal(fn.f(z), 0);
  }
  const S = N.FN.step;
  assert.equal((S.Phi(1e-3) - S.Phi(0)) / 1e-3, 1);
  assert.equal((S.Phi(-1e-3) - S.Phi(0)) / -1e-3 || 0, 0);
});

test('4.2: полоска — среднее между m и M и сходится к f(x); у скачка пределы 0,8 и 0,3', () => {
  for (const [k, fn] of Object.entries(N.ST)) {
    for (const h of [0.6, 0.2, 0.01, 0.001, -0.6, -0.2, -0.01, -0.001]) {
      const s = N.strip(fn, h);
      assert.ok(s.m <= s.q + 1e-12 && s.q <= s.M + 1e-12, k + ' ' + h);
      if (k === 'wave') close(s.q, simpson(fn.f, s.a, s.b) / Math.abs(h), 1e-10, 'средняя высота');
      else close(s.q, h > 0 ? 0.8 : 0.3, 1e-12, 'скачок');
    }
  }
  close(N.strip(N.ST.wave, 0.001).q, N.ST.wave.f(0.7), 2e-3, 'h → 0');
});

test('4.2: замена переменной — площади полосок совпадают', () => {
  for (const n of [2, 6, 20]) {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const s = N.image(n, k);
      close(simpson(N.SUB.g, s.x0, s.x1), s.area, 1e-10, 'слева');
      close(simpson(N.SUB.f, s.u0, s.u1), s.area, 1e-10, 'справа');
      close(s.du / s.dx, s.x0 + s.x1, 1e-12, 'растяжение — 2x в середине полоски');
      sum += s.area;
    }
    close(sum, 0.8946, 5e-5, 'весь интеграл');
  }
});

test('4.2: хвост x^(-p)', () => {
  for (const p of [0.5, 0.9, 1, 1.05, 1.5, 3]) for (const B of [1, 2, 50]) close(N.tail(p, B), simpson((x) => x ** -p, 1, B, 20000), 1e-6, 'p = ' + p);
  close(N.tail(1.5, 1e12), 2, 1e-5, 'предел при p = 1,5');
  close(1 / (1.05 - 1), 20, 1e-9, 'предел при p = 1,05');
  assert.ok(N.tail(0.5, 1e8) > 1e4 && N.tail(1, 1e8) > 18);
});

test('4.2: примеры и ответы задач', () => {
  const E = Math.E;
  const list = [
    [Math.sin, 0, Math.PI, 2], [(x) => 1 / x, 1, E, 1],
    [(t) => t * t - 4 * t + 3, 0, 3, 0], [(x) => x / (1 + x * x), 0, 1, Math.log(2) / 2],
    [(x) => x * Math.exp(x), 0, 1, 1], [(x) => 3 * x * x - 2 * x, 1, 3, 18], [Math.cos, 0, Math.PI / 2, 1],
    [(x) => 1 / Math.sqrt(x), 1, 4, 2], [(t) => 6 - 2 * t, 0, 5, 5], [(x) => x * Math.exp(-x * x), 0, 2, (1 - Math.exp(-4)) / 2],
    [(x) => 1 / (x * Math.log(x)), E, E * E, Math.log(2)], [(x) => x * Math.sin(x), 0, Math.PI, Math.PI],
    [(x) => x * Math.log(x), 1, E, (E * E + 1) / 4], [(x) => 2 * x * (1 + x * x) ** 3, 0, 1, 15 / 4], [(x) => 3 * x * x, 1, 2, 7],
    [(x) => x * Math.exp(-x), 0, 60, 1], [(x) => 2 * Math.exp(-2 * x), 0, 40, 1], [(x) => x * 0.5 * Math.exp(-0.5 * x), 0, 120, 2],
    [(x) => 0.5 * Math.exp(-0.5 * x), 2, 100, 0.368], [(w) => 2 * (w - 3), 0, 0.6, -3.24],
  ];
  list.forEach(([f, a, b, v], i) => close(simpson(f, a, b, 20000), v, v === 0.368 ? 5e-4 : 1e-8, 'интеграл ' + (i + 1)));
  close(simpson((t) => Math.abs(t * t - 4 * t + 3), 0, 3, 3000), 8 / 3, 1e-5, 'путь тележки');
  close(simpson((t) => Math.abs(6 - 2 * t), 0, 5, 5000), 13, 1e-6, 'путь робота');
  for (const a of [0.3, 1, 4]) close(simpson(N.sigmoid, -a, a), a, 1e-9, '∫σ по [−a; a]');
  for (const x of [-5, 0, 3]) close(simpson(N.sigmoid, -45, x, 20000), N.softplus(x), 1e-7, 'softplus');
  // производные интегралов с переменными пределами
  const G = (x) => simpson((t) => Math.exp(-t * t), 0, x * x);
  const Hf = (x) => simpson((t) => Math.exp(-t * t), x, 1);
  for (const x of [0.4, 1.1]) {
    close(diff(G, x, 1e-4), 2 * x * Math.exp(-(x ** 4)), 1e-6, 'G′');
    close(diff(Hf, x, 1e-4), -Math.exp(-x * x), 1e-6, 'H′');
  }
  const g = (x) => Math.exp(-x * x);
  close(simpson(g, 0, 1), 0.746824, 5e-7, '∫e^{−x²}');
  close(riemann(g, 0, 1, 100, 0.5), 0.74683, 5e-6, 'средние точки');
  for (const [v, w] of [[1 - Math.exp(-2.25), 0.8946], [Math.log(2) / 2, 0.3466], [(1 - Math.exp(-4)) / 2, 0.4908], [Math.log(2), 0.6931]]) close(v, w, 5e-5, String(w));
  for (const [v, w] of [[1 - Math.exp(-1.5), 0.777], [1 - Math.exp(-2.25), 0.895], [(E * E + 1) / 4, 2.097], [Math.exp(-1), 0.368]]) close(v, w, 5e-4, String(w));
  inText('lesson_4_2', ['0.8946', '0.3466', '0.4908', '0.6931', '0.777', '2.097', '0.368', '0.746824', '3.24']);
  // производная x² sin(1/x²) не ограничена около нуля
  const D = (x) => 2 * x * Math.sin(1 / x ** 2) - (2 / x) * Math.cos(1 / x ** 2);
  const z = 1 / Math.sqrt(2 * Math.PI * 1000);
  close(diff((x) => x * x * Math.sin(1 / (x * x)), z, 1e-9), D(z), 1e-2, 'F′');
  assert.ok(Math.abs(D(z)) > 150);
});
