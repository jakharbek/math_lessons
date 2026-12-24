/* Числа уроков 6.2 «Выпуклость», 6.4 «Стохастический спуск», 6.5 «Метод Ньютона»:
   каждое пересчитано независимо от кода рисунков. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'assets/js/core.js'));
const MC = globalThis.MC;
const page = (id, lang) => fs.readFileSync(path.join(ROOT, lang === 'ru' ? '' : lang, 'lessons', `lesson_${id.replace('.', '_')}`, 'index.html'), 'utf8');
const near = (a, b, eps = 1e-9, msg = '') => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} ≠ ${b}`);
/** Число есть на всех трёх страницах (в en — с точкой). */
const has = (id, ...nums) => nums.forEach((n) => ['ru', 'en', 'uz'].forEach((l) => {
  const s = l === 'en' ? n : n.replace(/(\d)\.(\d)/g, '$1{,}$2');
  assert.ok(page(id, l).includes(s), `${id} ${l}: нет «${s}»`);
}));
const d1 = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
const d2 = (f, x, h = 1e-3) => (-f(x + 2 * h) + 16 * f(x + h) - 30 * f(x) + 16 * f(x - h) - f(x - 2 * h)) / (12 * h * h);
const argmin = (f, a, b) => { for (let i = 0; i < 200; i++) { const m = a + (b - a) / 3, n = b - (b - a) / 3; if (f(m) < f(n)) b = n; else a = m; } return (a + b) / 2; };

/* ---------- 6.2 ---------- */
require(path.join(ROOT, 'lessons/lesson_6_2/lesson.js'));
const C = MC.convexLesson;
const L1 = (w) => ((w - 1) ** 2 + (2 * w - 4) ** 2) / 2;

test('6.2: сквозной пример L(w)', () => {
  for (const w of [-2, 0, 1, 1.8, 3]) near(L1(w), 2.5 * w * w - 9 * w + 8.5, 1e-9);
  near(argmin(L1, -5, 5), 1.8, 1e-6); near(L1(1.8), 0.4); near(L1(1), 2); near(L1(3), 4); near(L1(2), 0.5);
  near((L1(1) + L1(3)) / 2 - L1(2), 2.5);
  near(d1(L1, 1), -4, 1e-6); near(L1(3) - (2 - 4 * 2), 10);
  has('6.2', '2.5\\,w^2 - 9w + 8.5');
});

test('6.2: функции рисунков — хорда и производные', () => {
  for (const [key, F] of Object.entries(C.FN)) {
    const [a, b] = F.x || [-2, 2];
    let bad = 0;
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) {
      const p = a + (b - a) * i / 30, q = a + (b - a) * j / 30;
      for (const t of [0.2, 0.5, 0.7]) if (F.f((1 - t) * p + t * q) > (1 - t) * F.f(p) + t * F.f(q) + 1e-9) bad++;
    }
    assert.equal(bad > 0, key === 'wells', `${key}: выпуклость`);
  }
});

test('6.2: гессиан модели со сдвигом и константы μ', () => {
  const L = (w, b) => ((w + b - 1) ** 2 + (2 * w + b - 4) ** 2) / 2;
  near(L(3, -2), 0);
  near(d2((s) => L(s, 0.3), 0.7), 5, 1e-5); near(d2((s) => L(0.3, s), 0.7), 2, 1e-5);
  near((d2((s) => L(s, s), 0.4) - 5 - 2) / 2, 3, 1e-5);
  const mu = (7 - Math.sqrt(45)) / 2, M = (7 + Math.sqrt(45)) / 2;
  near(mu, 0.146, 5e-4); near(M, 6.854, 5e-4); near(M / mu, 47, 0.05);
  near(mu + M, 7); near(mu * M, 1);
  const q = (x) => x ** 4 / 12 + x * x / 4;
  let min = Infinity;
  for (let x = -3; x <= 3; x += 0.01) min = Math.min(min, d2(q, x));
  near(min, 0.5, 1e-3);
  // подпись к рисунку: μ = 1 из 1,5 помещается, из 0,5 — нет
  const fits = (x0, m) => { for (let y = -4; y <= 4; y += 0.01) if (q(y) < q(x0) + d1(q, x0) * (y - x0) + m / 2 * (y - x0) ** 2 - 1e-7) return false; return true; };
  assert.equal(fits(1.5, 1), true); assert.equal(fits(0.5, 1), false);
  for (const x of [-2, 0, 0.7, 3]) assert.equal(fits(x, 0.5), true);
  has('6.2', '0.146', '6.854');
});

test('6.2: разделимые классы, сеть uvx, модуль из двух нейронов', () => {
  const reg = (l) => argmin((w) => Math.log(1 + Math.exp(-w)) + l / 2 * w * w, 0, 30);
  near(reg(0.1), 1.634, 5e-4); near(reg(0.01), 3.359, 5e-4); has('6.2', '1.634', '3.359');
  const N = (u, v) => ((u * v - 1) ** 2 + (2 * u * v - 4) ** 2) / 2;
  const a = Math.sqrt(1.8);
  near(a, 1.342, 5e-4); near(N(a, a), 0.4); near(N(-a, -a), 0.4); near(N(0, 0), 8.5);
  for (const s of [0.1, 0.3]) {
    near(N(s, s), 8.5 - 9 * s * s + 2.5 * s ** 4, 1e-9); near(N(s, -s), 8.5 + 9 * s * s + 2.5 * s ** 4, 1e-9);
    assert.ok(N(s, s) < 8.5 && N(s, -s) > 8.5);
  }
  const R = (z) => Math.max(0, z), M = (p, r) => [-1, 1].reduce((S, x) => S + (R(p * x) + R(r * x) - 1) ** 2, 0) / 2;
  assert.deepEqual([M(1, -1), M(-1, 1), M(0, 0)], [0, 0, 1]);
});

test('6.2: таблица L1 и L2', () => {
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const l2 = [0, 1, 4, 9, 20].map((l) => r3(argmin((w) => L1(w) + l / 2 * w * w, -5, 5)));
  const l1 = [0, 1, 4, 9, 20].map((l) => r3(Math.abs(argmin((w) => L1(w) + l * Math.abs(w), -5, 5))));
  assert.deepEqual(l2, [1.8, 1.5, 1, 0.643, 0.36]);
  assert.deepEqual(l1, [1.8, 1.6, 1, 0, 0]);
});

test('6.2: ошибки и задачи', () => {
  near(d2((x) => x * x / (1 + x * x), 1), -0.5, 1e-6);
  const w = (x) => x ** 4 - 3 * x * x + x;
  near(argmin(w, -2, -0.8), -1.30, 5e-3); near(argmin(w, 0.8, 2), 1.13, 5e-3); near(1 / Math.sqrt(2), 0.707, 5e-4);
  near(4 - 2 * Math.sqrt(2), 1.172, 5e-4); near((4 - 2 * Math.SQRT2) ** 2 - 8 * (4 - 2 * Math.SQRT2) + 8, 0);
  for (const l of [1e-4, 1]) {           // ридж на одном объекте
    const x = 16 / (10 + l), b = 8 / (10 + l), e = 2 * x + b - 4;
    near(4 * e + l * x, 0); near(2 * e + l * b, 0);
  }
  near(Math.cbrt(1 * 4 * 16), 4); near((1 + 4 + 16) / 3, 7);
  near(((2 - 3) ** 2 + (5 - 3) ** 2) / 2, 2.5); near((3.5 - 3) ** 2, 0.25);
});

/* ---------- 6.4 ---------- */
require(path.join(ROOT, 'lessons/lesson_6_4/lesson.js'));
const G = MC.sgdLesson;
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

test('6.4: восемь доставок — минимум, дисперсия, шаги руками', () => {
  const Y = [1, 1, 2, 3, 3, 4, 5, 5];
  assert.deepEqual(G.Y, Y);
  near(mean(Y), 3); near(mean(Y.map((y) => (y - 3) ** 2)), 2.25);
  const f = (w) => mean(Y.map((y) => (w - y) ** 2 / 2));
  near(argmin(f, -5, 9), 3, 1e-6); near(f(1.5) - f(3), 1.125); near(f(2) - f(3), 0.5);
  const go = (w, ys, eta) => ys.reduce((a, y, t) => { const e = typeof eta === 'function' ? eta(t) : eta; a.push(a[a.length - 1] - e * (a[a.length - 1] - y)); return a; }, [w]);
  assert.deepEqual(go(0, [4, 1, 5], 0.5), [0, 2, 1.5, 3.25]);
  assert.deepEqual(go(1, [5, 1, 3], 0.5), [1, 3, 2, 2.5]);
  const av = go(0, [4, 1, 5], (t) => 1 / (t + 1)); near(av[1], 4); near(av[2], 2.5); near(av[3], 3.33, 5e-3);
  near(go(3, Y, 0.5)[8], 4.59, 5e-3); near(go(3, [...Y].reverse(), 0.5)[8], 1.41, 5e-3);
  near(go(7, [5, 1, 3, 2, 1, 4, 5, 3], (t) => 1 / (t + 1))[8], 3);
});

test('6.4: теорема 1 — перебор всех пакетов', () => {
  const Y = G.Y, n = 8;
  const tuples = (B, repl) => { let r = [[]]; for (let k = 0; k < B; k++) r = r.flatMap((t) => Y.map((_, i) => i).filter((i) => repl || !t.includes(i)).map((i) => [...t, i])); return r; };
  for (const B of [1, 2, 3, 4]) for (const repl of [true, false]) {
    const g = tuples(B, repl).map((t) => 1.5 - mean(t.map((i) => Y[i])));
    near(mean(g), -1.5, 1e-9); const v = mean(g.map((x) => (x + 1.5) ** 2));
    near(v, repl ? 2.25 / B : 2.25 / B * (n - B) / (n - 1), 1e-9);
    near(v, G.batchVar(B, repl), 1e-9);
    const D = G.batchDist(B, repl, 1.5); near(D.reduce((s, d) => s + d.p, 0), 1);
    near(D.filter((d) => d.g > -1e-9).reduce((s, d) => s + d.p, 0), g.filter((x) => x > -1e-9).length / g.length, 1e-9);
    if (B === 1) near(g.filter((x) => x > 0).length / g.length, 0.25);
    if (B === 2 && repl) near(g.filter((x) => x > -1e-9).length / g.length, 0.125);
  }
  assert.equal(G.batchDist(8, false, 1).length, 1);
});

test('6.4: уровень шума, таблица, оценка теоремы 2', () => {
  const r4 = (x) => Math.round(x * 1e4) / 1e4;
  assert.deepEqual([0.5, 0.1, 0.01].map((e) => r4(G.expected(G.SCHED.const(e), 5000, 1, 0)[5000])), [0.75, 0.1184, 0.0113]);
  assert.deepEqual([0.5, 0.1, 0.01].map((e) => { let t = 0; while ((1 - e) ** (2 * t) > 0.01) t++; return t; }), [4, 22, 230]);
  assert.equal(Math.round(G.floorOf(0.5, 1) / G.floorOf(0.01, 1)), 66);
  for (const e of [0.05, 0.3, 1]) for (const B of [1, 4]) {
    const E = G.expected(G.SCHED.const(e), 200, B, 0);
    E.forEach((v, t) => assert.ok(v / 2 <= (1 - e) ** t * 4.5 + e * 2.25 / B / 2 + 1e-12));
    near(E[200], G.floorOf(e, B) + (1 - e) ** 400 * (9 - G.floorOf(e, B)), 1e-9);
  }
  // теорема 4 для примера: η = 2/(t + 2), ν = max(2·2,25; 2·4,5) = 9
  G.expected(G.SCHED.inv(), 2000, 1, 0).forEach((v, t) => assert.ok(v / 2 <= 9 / (t + 2) + 1e-12));
  // среднее многих запусков близко к точному
  for (const k of ['const', 'drop', 'inv']) {
    const s = G.SCHED[k](0.1, 60), E = G.expected(s, 60, 2, 0)[60];
    const m = mean(Array.from({ length: 6000 }, (_, i) => (G.run(s, 60, 2, 0, i + 1)[60] - 3) ** 2));
    near(m / E, 1, 0.08, k);
  }
  has('6.4', '0.1184', '0.0113');
});

test('6.4: теоремы 2 и 4 на регрессии рисунка (точные средние по объектам в малой области)', () => {
  const { reg, DATA } = G;
  const f = (w, b) => mean(DATA.map(([x, y]) => (w * x + b - y) ** 2 / 2));
  near(f(0.3, -1), reg.f(0.3, -1), 1e-9);
  near(d1((s) => f(s, 0.4), 1.1), reg.g(1.1, 0.4)[0], 1e-6); near(d1((s) => f(1.1, s), 0.4), reg.g(1.1, 0.4)[1], 1e-6);
  near(Math.hypot(...reg.g(reg.w, reg.b)), 0, 1e-9);
  const p = G.descend({ B: 4, eta: 0.2, epochs: 3, seed: 1, start: [-0.6, 3.2] }), g = G.descend({ B: 64, eta: 0.2, epochs: 3, seed: 5, start: [-0.6, 3.2] });
  assert.equal(p.length - 1, 48); assert.equal(g.length - 1, 3);
  assert.ok(reg.f(...p[48]) < reg.f(...g[3]));
  assert.ok(0.5 <= 1 / reg.L);
  const a = G.descend({ B: 1, eta: 0.5, epochs: 12, seed: 1, start: [-0.6, 3.2] }), c = G.descend({ B: 64, eta: 0.5, epochs: 12, seed: 1, start: [-0.6, 3.2] });
  assert.ok(reg.f(...a[a.length - 1]) > reg.f(...c[12]));
});

test('6.4: цена точности, инерция, Adam, задачи', () => {
  const gd = [1e-2, 1e-4, 1e-6].map((e) => Math.ceil(Math.log(1 / e) / -Math.log(0.99)));
  assert.deepEqual(gd, [459, 917, 1375]);
  assert.equal(Math.max(2 / 0.01 ** 2, 200), 20000);
  // тяжёлый шар на примере: ковариация пары (e_t, e_{t−1}) итерациями
  const hb = (eta, be) => { let a = 9, b = 9, c = 9; const p = 1 - eta + be; for (let t = 0; t < 20000; t++) [a, b, c] = [p * p * a + be * be * b - 2 * p * be * c + eta * eta * 2.25, a, p * a - be * c]; return a; };
  near(hb(0.01, 0.9), 0.1128, 5e-5); near(hb(0.1, 0), 0.1184, 5e-5);
  near(0.02 / 2.26, 0.00885, 5e-6); near(0.02 / (2.25 / 32 + 0.01), 0.249, 5e-4);
  assert.equal(Math.round(0.249 / 0.00885), 28);
  let w = -3; for (let t = 0; t < 1e5; t++) w *= 1 - 1 / (t + 2) ** 2; near(w, -1.5, 1e-4);
  near(0.1 / Math.sqrt(0.001), 3.16, 5e-3); near(Math.sqrt(0.001), 0.0316, 5e-5);
  let m = 0, v = 0; for (let t = 1; t < 30; t++) { m = 0.9 * m + 0.1 * -7; v = 0.999 * v + 0.001 * 49; near(m / (1 - 0.9 ** t) / Math.sqrt(v / (1 - 0.999 ** t)), -1, 1e-9); }
  const r = G.rng(3); let u = 5; for (let t = 0; t < 400; t++) { const x = r() < 0.5 ? 1 : 2; u -= 0.45 * x * (u * x - 2 * x); } near(u, 2, 1e-9);
});

/* ---------- 6.5 ---------- */
require(path.join(ROOT, 'lessons/lesson_6_5/lesson.js'));
const N = MC.newtonLesson;
const sig = (t) => 1 / (1 + Math.exp(-t));
const iter = (step, x, n) => { const r = [x]; for (let i = 0; i < n; i++) r.push(step(r[i])); return r; };

test('6.5: x − ln x — квадрат ошибки, таблица против градиентного спуска', () => {
  const nt = iter((x) => 2 * x - x * x, 0.5, 6), gd = iter((x) => x - (1 - 1 / x) / 4, 0.5, 80);
  N.newton(N.FN.rate, 0.5, 5, false).xs.forEach((x, i) => near(x, nt[i], 1e-12));
  nt.slice(0, 5).forEach((x, i) => near(1 - nt[i + 1], (1 - x) ** 2, 1e-12));
  near(1 - nt[4], 1.5e-5, 5e-7); near(1 - nt[5], 2.3e-10, 5e-12);
  [0.5, 0.25, 0.1667, 0.1167, 0.0836, 0.0608].forEach((v, i) => near(1 - gd[i], v, 5.1e-5));
  assert.equal(nt.findIndex((x) => 1 - x <= 1e-10), 6); assert.equal(gd.findIndex((x) => 1 - x <= 1e-10), 76);
  has('6.5', '0.1667', '0.1167', '0.0836', '0.0608', '0.99609');
  assert.equal(N.newton(N.FN.rate, 2.2, 1, false).why, 'out');
  assert.equal(N.newton(N.FN.rate, 3, 40, true).why, 'done');
});

test('6.5: производные функций рисунков, корни, цикл, кратный корень', () => {
  for (const f of Object.values(N.FN)) for (const x of [0.3, 0.9, 1.7]) { near(d1(f.f, x), f.d(x), 1e-6); near(d1(f.d, x), f.h(x), 1e-6); }
  for (const g of Object.values(N.EQ)) { for (const x of [-2, 0.4, 1.6]) near(d1(g.g, x), g.d(x), 1e-6); g.roots.forEach((r) => near(g.g(r), 0, 1e-12)); }
  const s = N.tangents(N.EQ.sqrt, 1, 4); near(s[1], 1.5); near(s[2], 1.4167, 5e-5); near(s[3], 1.414216, 5e-7); near(s[4] - Math.SQRT2, 1.6e-12, 1e-13);
  assert.deepEqual(N.tangents(N.EQ.cycle, 0, 4), [0, 1, 0, 1, 0]);
  near(N.tangents(N.EQ.cycle, -1.5, 8).pop(), -1.7692923542, 1e-9);
  N.tangents(N.EQ.double, 3, 6).forEach((x, i) => near(x - 1, 2 / 2 ** i));
  const c = iter((x) => (2 * x + 10 / x ** 2) / 3, 2, 2); near(c[1], 2.1667, 5e-5); near(c[2], 2.154504, 5e-7); near(Math.cbrt(10), 2.154435, 5e-7);
});

test('6.5: теорема 2 — оценка с M и m на ln ch x', () => {
  const f = N.FN.cosh, r = 0.4, m = f.h(r);
  let M = 0; for (let x = -r; x <= r; x += 1e-3) M = Math.max(M, Math.abs(d1(f.h, x)));
  assert.ok(r < 2 * m / M);
  for (const x0 of [0.4, 0.2, -0.35]) {
    const q = M / 2 / m * Math.abs(x0), xs = N.newton(f, x0, 4, false).xs;
    xs.forEach((x, t) => { assert.ok(Math.abs(x) <= 2 * m / M * q ** 2 ** t * 1.001 + 1e-15); if (t) assert.ok(Math.abs(x) <= M / 2 / m * xs[t - 1] ** 2 * 1.001 + 1e-15); });
  }
});

test('6.5: цикл, расходимость, максимум, дробление', () => {
  const st = (x) => x - Math.sinh(2 * x) / 2;
  const a = iter(st, 1, 4), b = iter(st, 1.2, 3);
  [-0.8134, 0.4094, -0.0473, 0.00007].forEach((v, i) => near(a[i + 1], v, 5e-5)); [-1.533, 3.82, -516.6].forEach((v, i) => near(b[i + 1], v, i < 2 ? 5e-4 : 0.05));
  let lo = 1, hi = 2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.sinh(2 * m) < 4 * m) lo = m; else hi = m; }
  near(lo, 1.0887, 5e-5); near(st(lo), -lo, 1e-12);
  near(N.newton(N.FN.cosh, 1.2, 8, true).xs.pop(), 0, 1e-9); near(N.newton(N.FN.cosh, 3.2, 40, true).xs.pop(), 0, 1e-9);
  const w = N.newton(N.FN.well, 0.4, 3, false).xs; near(w[1], -0.2462, 5e-5); near(w[2], 0.0365, 5e-5); near(w[3], -0.0001, 5e-6);
  w.slice(0, 3).forEach((x, i) => near(w[i + 1], 2 * x ** 3 / (3 * x * x - 1)));
  assert.equal(N.newton(N.FN.well, 0.4, 3, true).why, 'up');
});

test('6.5: теорема 3 — множитель 1 − 2cβ/κ² на функции с известными L и μ', () => {
  const f = { f: (x) => x * x / 20 + Math.log(Math.cosh(x)), d: (x) => x / 10 + Math.tanh(x), h: (x) => 0.1 + 1 / Math.cosh(x) ** 2, dom: () => true };
  const k = 1.1 / 0.1, c = 0.25;
  for (const x0 of [0.7, 2, 6, -9]) { const xs = N.newton(f, x0, 30, true, c).xs; xs.slice(1).forEach((x, i) => assert.ok(f.f(x) <= (1 - 2 * c * 0.5 / k ** 2) * f.f(xs[i]) + 1e-12)); near(xs.pop(), 0, 1e-9); }
});

test('6.5: масштаб координат — путь Ньютона один и тот же', () => {
  const { F2, MIN2 } = N;
  near(d1((u) => F2(u, 0), MIN2.u), 0, 1e-8); near(d1((v) => F2(MIN2.u, v), 0), 0, 1e-8);
  const { g, H } = N.deriv2(0.3, -0.2, 5), F = (x, y) => F2(x, 5 * y);
  near(d1((x) => F(x, -0.2), 0.3), g[0], 1e-6); near(d1((y) => F(0.3, y), -0.2), g[1], 1e-5);
  near(d1((x) => N.deriv2(x, -0.2, 5).g[1], 0.3), H[1][0], 1e-5); near(d1((y) => N.deriv2(0.3, y, 5).g[1], -0.2), H[1][1], 1e-4);
  const A = [1, 2, 5, 10].map((s) => N.descend2('newton', s, -2, 1.4));
  A.forEach((p) => { assert.equal(p.length, A[0].length); p.forEach((q, i) => q.forEach((v, j) => near(v, A[0][i][j], 1e-9))); });
  const B = [1, 5, 10].map((s) => N.descend2('grad', s, -2, 1.4).length - 1);
  assert.deepEqual(B, [10, 18, 30]); assert.equal(A[0].length - 1, 4);
});

test('6.5: цена, логистическая регрессия, бустинг, задачи', () => {
  near(1e12 / 3 / 1e11, 3.3, 0.04); near(1e18 / 3 / 1e11 / 86400, 39, 0.5); near(1e6 / 3 / 1e11 * 1e6, 3.3, 0.04);
  const st = (w) => w - (4 * sig(w) - 3) / (4 * sig(w) * (1 - sig(w)));
  const w = iter(st, 0, 3); near(w[1], 1); near(w[2], 1.0963, 5e-5); near(w[3], 1.098611, 5e-7); near(Math.log(3), 1.098612, 5e-7);
  const far = iter(st, 4, 2); near(far[1], -9.14, 5e-3); near(far[2], 6950, 5); near(sig(4), 0.98201, 5e-6);
  near(sig(4) * (1 - sig(4)) / (sig(far[1]) * (1 - sig(far[1]))), 160, 5);
  // IRLS = шаг Ньютона
  const X = [[1, 0.5], [1, -1], [1, 2], [1, 0.1]], y = [1, 0, 1, 0], w0 = [0.2, -0.3];
  const p = X.map((r) => sig(r[0] * w0[0] + r[1] * w0[1])), D = p.map((q) => q * (1 - q));
  const M2 = (z) => { const S = (a, b) => X.reduce((s, r, i) => s + D[i] * r[a] * r[b], 0), t = [0, 1].map((a) => X.reduce((s, r, i) => s + r[a] * z[i], 0)); const [A, B, C] = [S(0, 0), S(0, 1), S(1, 1)], det = A * C - B * B; return [(C * t[0] - B * t[1]) / det, (A * t[1] - B * t[0]) / det]; };
  const s = M2(p.map((q, i) => y[i] - q)), z = M2(X.map((r, i) => D[i] * (r[0] * w0[0] + r[1] * w0[1]) + y[i] - p[i]));
  near(w0[0] + s[0], z[0], 1e-10); near(w0[1] + s[1], z[1], 1e-10);
  // лист: минимум Gw + (H + λ)w²/2
  for (const [G2, H, l, v] of [[-1, 1, 0, 1], [-1, 1, 1, 0.5], [-6, 3, 0, 2], [-6, 3, 1, 1.5], [-600, 300, 1, 1.993], [-6, 2, 1, 2]]) near(argmin((t) => G2 * t + (H + l) * t * t / 2, -5, 5), v, 5e-4);
  const f = (a) => a[0] ** 2 + a[0] * a[1] + 2 * a[1] ** 2 - 4 * a[0] - 2 * a[1];
  near(d1((t) => f([t, 0]), 2), 0, 1e-6); near(d1((t) => f([2, t]), 0), 0, 1e-6);
  near((2 / 3) ** 5.7, 0.1, 2e-3);
  // задача 7: f' = e^x − 2, f''' > 0 — сходимость из любой точки
  for (const x0 of [-3, 0, 8]) { const xs = iter((x) => x - (Math.exp(x) - 2) / Math.exp(x), x0, 60); assert.ok(xs.slice(1).every((x) => x >= Math.LN2 - 1e-12)); near(xs[60], Math.LN2, 1e-9); }
});
