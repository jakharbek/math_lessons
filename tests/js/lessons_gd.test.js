// Урок 6.3 «Градиентный спуск: скорость сходимости и ускорение»: числа таблиц и подписей сверяются с вычислением,
// теоремы урока проверяются численно на квадратичных функциях и логистической регрессии. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_6_3', 'lesson.js'));
const G = globalThis.MC.gdLesson;

const norm = (v) => Math.hypot(...v);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), msg + ': ' + a + ' ≠ ' + b);
const firstBelow = (P, pred) => P.findIndex(pred);

/** Логистическая регрессия с L2: 40 детерминированных точек (Парк — Миллер), признаки (a, b, 1). */
function logreg(lam) {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const X = [];
  const Y = [];
  for (let i = 0; i < 40; i++) {
    const a = r() * 4 - 2;
    const b = r() * 4 - 2;
    X.push([a, b, 1]);
    Y.push(a + 0.5 * b + 0.6 * (r() - 0.5) > 0 ? 1 : -1);
  }
  const m = X.length;
  const dot = (w, x) => w[0] * x[0] + w[1] * x[1] + w[2] * x[2];
  const f = (w) => X.reduce((S, x, i) => S + Math.log1p(Math.exp(-Y[i] * dot(w, x))), 0) / m + (lam / 2) * (w[0] ** 2 + w[1] ** 2 + w[2] ** 2);
  const g = (w) => {
    const out = w.map((v) => lam * v);
    X.forEach((x, i) => {
      const c = -Y[i] / (1 + Math.exp(Y[i] * dot(w, x))) / m;
      for (let j = 0; j < 3; j++) out[j] += c * x[j];
    });
    return out;
  };
  // L ≤ λ_max(XᵀX)/(4m) + λ ≤ след(XᵀX)/(4m) + λ — верхняя оценка, её и используем
  const tr = X.reduce((S, x) => S + x[0] ** 2 + x[1] ** 2 + x[2] ** 2, 0);
  return { f, g, L: tr / (4 * m) + lam, mu: lam };
}
function solve(fn) {
  const P = G.run('nag', fn, [0, 0, 0], { eta: 1 / fn.L, beta: 'auto' }, 20000);
  const xs = P[P.length - 1];
  assert.ok(norm(fn.g(xs)) < 1e-12, 'минимум найден');
  return { xs, fs: fn.f(xs) };
}

test('6.3: функция рисунков 1 и 4 — L = 2,25, x*, лемма о спуске и подпись про шаг 1,05 из x = 0,4', () => {
  const O = G.ONE;
  for (let x = -3; x <= 3; x += 0.01) {
    assert.ok(O.d2(x) > 0 && O.d2(x) <= O.L + 1e-15, 'f″ в (0; L]');
    close(O.d2(x), (O.d(x + 1e-6) - O.d(x - 1e-6)) / 2e-6, 1e-6, 'f″ = (f′)′ в ' + x);
    close(O.d(x), (O.f(x + 1e-6) - O.f(x - 1e-6)) / 2e-6, 1e-6, 'f′ в ' + x);
    for (let y = -3; y <= 3; y += 0.37) assert.ok(O.f(y) <= O.f(x) + O.d(x) * (y - x) + (O.L / 2) * (y - x) ** 2 + 1e-12, 'лемма о спуске');
  }
  assert.ok(Math.abs(O.d(O.xstar)) < 1e-14);
  close(1 / O.L, 0.444, 1e-3, '1/L');
  close(2 / O.L, 0.889, 1e-3, '2/L');
  assert.ok(O.f(0.4 - 1.05 * O.d(0.4)) > O.f(0.4), 'шаг 1,05 из 0,4 увеличивает f');
  assert.ok(O.f(0.4 - 0.88 * O.d(0.4)) < O.f(0.4), 'шаг < 2/L из 0,4 уменьшает f');
});

test('6.3: теорема 1 — убывание за шаг для всех η < 2/L', () => {
  const O = G.ONE;
  for (let x = -3; x <= 3; x += 0.05) {
    for (const eta of [0.05, 0.2, 1 / O.L, 0.6, 0.85]) {
      const d = O.d(x);
      assert.ok(O.f(x - eta * d) <= O.f(x) - eta * (1 - (O.L * eta) / 2) * d * d + 1e-12, 'оценка теоремы 1 в ' + x);
    }
  }
});

test('6.3: пример κ = 25 — таблица множителей и числа шагов', () => {
  const fn = G.quad([1, 25]);
  const th = G.theory(fn.L, fn.mu);
  const x0 = [-4, 1];
  const d0 = norm(x0);
  close(d0, Math.sqrt(17), 1e-12, '|x0|');
  close(th.gd.eta, 2 / 26, 1e-12, 'лучший шаг');
  close(th.rate.gd, 12 / 13, 1e-12, '12/13');
  close(th.hb.eta, 1 / 9, 1e-12, 'η шарика');
  close(th.hb.beta, 4 / 9, 1e-12, 'β шарика');
  close(th.rate.hb, 2 / 3, 1e-12, 'ρ');
  close(th.nag.beta, 2 / 3, 1e-12, 'β Нестерова');
  // «шагов по формуле»: ⌈ln 10⁶ / ln(1/q)⌉
  assert.equal(G.stepsTo(0.96, 1e-6), 339);
  assert.equal(G.stepsTo(12 / 13, 1e-6), 173);
  assert.equal(G.stepsTo(2 / 3, 1e-6), 35);
  assert.equal(G.stepsTo(0.8, 1e-6), 62);
  // «шагов на деле»: первое t, при котором |x_t − x*| < 10⁻⁶ |x0 − x*|
  const real = (m, o) => firstBelow(G.run(m, fn, x0, o, 1000), (p) => norm(p) < 1e-6 * d0);
  assert.equal(real('gd', th.gd1), 338);
  assert.equal(real('gd', th.gd), 173);
  assert.equal(real('hb', th.hb), 42);
  assert.equal(real('nag', th.nag), 75);
  // асимптотический множитель Нестерова по расстоянию на квадратичной функции — 1 − 1/√κ = 0,8
  const P = G.run('nag', fn, x0, th.nag, 400);
  close(norm(P[400]) / norm(P[399]), 0.8, 2e-2, 'множитель Нестерова');
});

test('6.3: таблица числа шагов для κ = 10, 100, 1000 и задачи 1, 5', () => {
  const rows = { 10: [132, 69, 22], 100: [1375, 691, 69], 1000: [13809, 6908, 219] };
  for (const [k, want] of Object.entries(rows)) {
    const th = G.theory(Number(k), 1);
    assert.deepEqual([G.stepsTo(th.rate.gd1, 1e-6), G.stepsTo(th.rate.gd, 1e-6), G.stepsTo(th.rate.hb, 1e-6)], want, 'κ = ' + k);
  }
  // задача 1: x² + 5y² — μ = 2, L = 10
  const th = G.theory(10, 2);
  close(th.gd.eta, 1 / 6, 1e-12, 'η*');
  close(th.rate.gd, 2 / 3, 1e-12, 'q*');
  assert.equal(G.stepsTo(2 / 3, 1e-3), 18);
  close(th.rate.hb, 0.382, 1e-3, 'ρ');
  close(th.hb.eta, 0.191, 1e-3, 'η шарика');
  close(th.hb.beta, 0.146, 1e-3, 'β шарика');
  assert.equal(G.stepsTo(th.rate.hb, 1e-3), 8);
  close(G.qOf(0.18, 10, 2), 0.8, 1e-12, 'η = 0,18 в овраге');
  // задача 4: шаг наискорейшего спуска в (−4; 1)
  const g = [-4, 25];
  close((g[0] ** 2 + g[1] ** 2) / (g[0] ** 2 + 25 * g[1] ** 2), 641 / 15641, 1e-12, 'η наискорейшего');
  // задача 5: κ = 100 → около 690 шагов
  assert.equal(G.stepsTo(99 / 101, 1e-6), 691);
  // тест: κ = 9 → 0,8 и 0,5; κ 100 → 4 → в 25,5 раза
  close(G.theory(9, 1).rate.gd, 0.8, 1e-12, 'κ = 9, спуск');
  close(G.theory(9, 1).rate.hb, 0.5, 1e-12, 'κ = 9, шарик');
  close(Math.log(5 / 3) / Math.log(101 / 99), 25.5, 2e-3, 'во сколько раз меньше шагов');
  // Нестеров для выпуклых: 2/(t + 1)² ≤ 10⁻⁴ → t = 141
  let t = 0;
  while (2 / (t + 1) ** 2 > 1e-4) t++;
  assert.equal(t, 141);
});

test('6.3: теорема 4 — множитель q(η) точен на худшем направлении, лучший шаг 2/(μ + L)', () => {
  for (const lams of [[1, 25], [2, 10], [0.5, 3, 7]]) {
    const fn = G.quad(lams);
    for (const eta of [0.3 / fn.L, 1 / fn.L, 2 / (fn.L + fn.mu), 1.7 / fn.L]) {
      const q = G.qOf(eta, fn.L, fn.mu);
      const P = G.run('gd', fn, lams.map(() => 1), { eta }, 30);
      P.forEach((p, t) => assert.ok(norm(p) <= q ** t * norm(P[0]) * (1 + 1e-12), 'оценка теоремы 4'));
      // худшее направление: ось с λ = μ или λ = L
      const worst = Math.abs(1 - eta * fn.mu) >= Math.abs(1 - eta * fn.L) ? lams.indexOf(fn.mu) : lams.indexOf(fn.L);
      const e = lams.map((_, i) => (i === worst ? 1 : 0));
      close(norm(G.run('gd', fn, e, { eta }, 10)[10]), q ** 10, 1e-9, 'равенство на худшем направлении');
    }
    let best = Infinity;
    for (let e = 0.001; e < 2 / fn.L; e += 0.001 / fn.L) best = Math.min(best, G.qOf(e, fn.L, fn.mu));
    close(best, (fn.L - fn.mu) / (fn.L + fn.mu), 1e-3, 'минимум q');
  }
});

test('6.3: теоремы 2, 3 и 7 на логистической регрессии', () => {
  for (const lam of [0.01, 0.05]) {
    const fn = logreg(lam);
    const { xs, fs } = solve(fn);
    const x0 = [0, 0, 0];
    const d0 = norm(sub(x0, xs));
    const f0 = fn.f(x0) - fs;
    const kappa = fn.L / fn.mu;
    const gd = G.run('gd', fn, x0, { eta: 1 / fn.L }, 3000);
    gd.forEach((p, t) => {
      if (t > 0) assert.ok(fn.f(p) - fs <= (fn.L * d0 * d0) / (2 * t) + 1e-12, 'теорема 2, t = ' + t);
      assert.ok(fn.f(p) - fs <= (1 - 1 / kappa) ** t * f0 + 1e-12, 'теорема 3, t = ' + t);
      if (t > 0) assert.ok(norm(sub(p, xs)) <= norm(sub(gd[t - 1], xs)) + 1e-12, 'расстояние не растёт');
    });
    G.run('nag', fn, x0, { eta: 1 / fn.L, beta: 'auto' }, 3000).forEach((p, t) => {
      assert.ok(fn.f(p) - fs <= (2 * fn.L * d0 * d0) / (t + 1) ** 2 + 1e-12, 'теорема 7 (выпуклая), t = ' + t);
    });
    const b = (Math.sqrt(kappa) - 1) / (Math.sqrt(kappa) + 1);
    G.run('nag', fn, x0, { eta: 1 / fn.L, beta: b }, 3000).forEach((p, t) => {
      assert.ok(fn.f(p) - fs <= (1 - 1 / Math.sqrt(kappa)) ** t * (f0 + (fn.mu / 2) * d0 * d0) + 1e-12, 'теорема 7 (сильно выпуклая), t = ' + t);
    });
    // следствие 1 и неравенство Поляка — Лоясевича
    gd.slice(0, 200).forEach((p) => assert.ok(norm(fn.g(p)) ** 2 >= 2 * fn.mu * (fn.f(p) - fs) - 1e-12, 'PL'));
    for (const T of [1, 10, 100]) {
      const m = Math.min(...gd.slice(0, T).map((p) => norm(fn.g(p))));
      assert.ok(m <= Math.sqrt((2 * fn.L * (fn.f(x0) - fs)) / T) + 1e-12, 'следствие 1, T = ' + T);
    }
  }
});

test('6.3: теорема 6 — тяжёлый шарик на квадратичных функциях, теорема 7 на квадратичных', () => {
  for (const lams of [[1, 25], [1, 100], [0.01, 0.3, 1], [2, 10]]) {
    const fn = G.quad(lams);
    const th = G.theory(fn.L, fn.mu);
    const x0 = lams.map((_, i) => (i % 2 ? 1 : -4));
    const H = G.run('hb', fn, x0, th.hb, 500);
    const r = th.rate.hb;
    const e0 = norm(x0);
    const e1 = norm(H[1]);
    H.forEach((p, t) => assert.ok(norm(p) <= (1 + t) * r ** t * (e0 + e1 / r) * (1 + 1e-9), 'теорема 6, t = ' + t));
    // корни характеристического уравнения комплексные (или кратные) с модулем ρ
    for (const lam of lams) assert.ok(Math.abs(1 + th.hb.beta - th.hb.eta * lam) <= 2 * r + 1e-12, 'дискриминант ≤ 0');
    G.run('nag', fn, x0, th.nag, 500).forEach((p, t) => {
      assert.ok(fn.f(p) <= (1 - 1 / Math.sqrt(th.kappa)) ** t * (fn.f(x0) + (fn.mu / 2) * e0 * e0) * (1 + 1e-9), 'теорема 7, t = ' + t);
    });
  }
});

test('6.3: теорема 5 — поиск с возвратом принимает η ≥ min(η0, 2β(1 − c)/L)', () => {
  const O = G.ONE;
  const f = (v) => O.f(v[0]);
  for (let x = -2.8; x <= 2.8; x += 0.1) {
    for (const o of [{ eta0: 2, c: 0.5, beta: 0.5 }, { eta0: 3, c: 0.1, beta: 0.8 }, { eta0: 0.3, c: 0.9, beta: 0.3 }]) {
      const r = G.armijo(f, [x], [O.d(x)], o);
      assert.ok(r.eta !== null, 'остановился');
      assert.ok(r.eta >= Math.min(o.eta0, (2 * o.beta * (1 - o.c)) / O.L) - 1e-12, 'нижняя граница шага');
      const last = r.trials[r.trials.length - 1];
      assert.ok(last.ok && r.trials.slice(0, -1).every((tr) => !tr.ok), 'принята первая подходящая проба');
    }
  }
  // пример из подписи: x = 2, η0 = 2, c = β = 0,5 — вторая проба η = 1
  assert.equal(G.armijo(f, [2], [O.d(2)], { eta0: 2, c: 0.5, beta: 0.5 }).eta, 1);
});

test('6.3: рисунок 3 — «банан» и число шагов в подписи', () => {
  const pr = G.fig3Params('banana');
  const B = G.BANANA;
  const n = (m) => firstBelow(G.run(m, B, G.FIG3.banana.start, pr[m], 3000), (p) => B.f(p) < 1e-6);
  assert.deepEqual([n('gd'), n('hb'), n('nag')], [1364, 128, 119]);
  // градиент «банана» совпадает с разностным
  for (const p of [[-1.5, 2.5], [0.3, -0.2], [1.2, 1.1]]) {
    const g = B.g(p);
    close(g[0], (B.f([p[0] + 1e-6, p[1]]) - B.f([p[0] - 1e-6, p[1]])) / 2e-6, 1e-6, '∂/∂x');
    close(g[1], (B.f([p[0], p[1] + 1e-6]) - B.f([p[0], p[1] - 1e-6])) / 2e-6, 1e-6, '∂/∂y');
  }
  // квадратичные варианты рисунка сходятся у всех трёх методов
  for (const k of ['k25', 'k100']) {
    const c = G.FIG3[k];
    const p = G.fig3Params(k);
    for (const m of ['gd', 'hb', 'nag']) assert.ok(c.fn.f(G.run(m, c.fn, c.start, p[m], 300)[300]) < c.fn.f(c.start), k + ' ' + m);
  }
});
