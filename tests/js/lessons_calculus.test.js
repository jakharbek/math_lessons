// Уроки 2.3 «Правила дифференцирования», 2.4 «Цепное правило», 2.7 «Ряд Тейлора»: формулы рисунков, числа таблиц,
// примеров и ответы задач считаются заново (разностные производные, перебор, прямое вычисление). node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
const load = (id) => require(path.join(ROOT, 'lessons', 'lesson_' + id.replace('.', '_'), 'lesson.js'));
const MC = globalThis.MC;
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), msg + ': ' + a + ' ≠ ' + b);
const D = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
const D2 = (f, x, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
/** Число a, округлённое до знаков записи s («0,609»), совпадает с s. */
const shown = (s, a, msg) => {
  const t = s.replace(',', '.').replace('−', '-');
  const k = (t.split('.')[1] || '').length;
  assert.ok(Math.abs(Number(t) - a) <= 0.5 * 10 ** -k * (1 + 1e-6), msg + ': в тексте ' + s + ', посчитано ' + a);
};
const page = (id, lang = 'ru') => fs.readFileSync(path.join(ROOT, lang === 'ru' ? '' : lang, 'lessons', 'lesson_' + id.replace('.', '_'), 'index.html'), 'utf8');
/** Записи чисел действительно стоят в тексте всех трёх страниц. */
const inText = (id, list) => {
  for (const L of ['ru', 'en', 'uz']) {
    const html = page(id, L);
    for (const s of list) assert.ok(html.includes(L === 'en' ? s.replace(/,/g, '.').replace(/−/g, '-') : s.replace(/,/g, '{,}').replace(/−/g, '-')), id + ' ' + L + ': нет числа ' + s);
  }
};
const sigma = (x) => 1 / (1 + Math.exp(-x));

/* =========================== 2.3 Правила дифференцирования =========================== */
load('2.3');

test('2.3: функции и пары рисунков — производные совпадают с разностными, предел прироста площади = u′v + uv′', () => {
  const { FN, PAIRS, pieces } = MC.rulesLesson;
  for (const [k, fn] of Object.entries(FN)) {
    for (let i = 0; i <= 24; i++) {
      const x = fn.x[0] + ((fn.x[1] - fn.x[0]) * (i + 0.37)) / 25;
      close(fn.d(x), D(fn.f, x), 1e-6, k + " f'(" + x + ')');
      if (fn.dd) close(fn.dd(x), D2(fn.f, x), 1e-4, k + ' f″(' + x + ')');
      if (fn.dy) assert.ok(fn.d(x) >= fn.dy[0] && fn.d(x) <= fn.dy[1], k + ': f′ в кадре');
      if (fn.ddy) assert.ok(fn.dd(x) >= fn.ddy[0] && fn.dd(x) <= fn.ddy[1], k + ': f″ в кадре');
    }
  }
  for (const [k, p] of Object.entries(PAIRS)) {
    for (const x of [0.4, 0.75, 1, 1.6]) {
      close(p.du(x), D(p.u, x), 1e-7, k + ' u′');
      close(p.dv(x), D(p.v, x), 1e-7, k + ' v′');
      close(pieces(p, x, 1e-6).lim, D((t) => p.u(t) * p.v(t), x), 1e-7, k + ' (uv)′');
      for (const h of [0.5, 0.01]) {
        const q = pieces(p, x, h);
        close(q.a + q.b + q.c, q.sum, 1e-9, k + ': три куска дают весь прирост');
      }
    }
  }
});

test('2.3: таблица прироста площади x²·x³ в точке 1', () => {
  const { PAIRS, pieces } = MC.rulesLesson;
  [[0.1, '2,1', '3,31', '0,6951', '6,1051'], [0.01, '2,01', '3,0301', '0,0609', '5,1010'], [0.001, '2,001', '3,0030', '0,0060', '5,0100']].forEach(([h, a, b, c, s]) => {
    const q = pieces(PAIRS.pow, 1, h);
    shown(a, q.a, 'v·Δu/h');
    shown(b, q.b, 'u·Δv/h');
    shown(c, q.c, 'уголок/h');
    shown(s, q.sum, 'сумма/h');
    inText('2.3', [a, b, c, s]);
  });
});

test('2.3: теорема Лагранжа на рисунке — точки c внутри, наклон равен среднему; у |x| через ноль точки нет', () => {
  const { FN, mvtPoints } = MC.rulesLesson;
  for (const k of ['cub', 'run', 'flat', 'quart']) {
    const fn = FN[k];
    for (let i = 0; i < 40; i++) {
      const a = fn.x[0] + (fn.x[1] - fn.x[0]) * 0.02 * i;
      const b = a + (fn.x[1] - a) * (0.15 + 0.02 * i);
      const r = mvtPoints(fn, a, b);
      assert.ok(r.c.length >= 1, k + ' [' + a + '; ' + b + ']: теорема обещает точку');
      for (const c of r.c) {
        assert.ok(c > a && c < b);
        close(D(fn.f, c), r.k, 1e-5, k + ' f′(c)');
      }
    }
  }
  assert.equal(mvtPoints(FN.abs, -1, 1.5).c.length, 0);
  close(Math.sqrt(4 / 3), 2 / Math.sqrt(3), 1e-12, 'c для x³');
  shown('1,155', 2 / Math.sqrt(3), 'c для x³');
});

test('2.3: вид точки на рисунке 3', () => {
  const { FN, kindAt } = MC.rulesLesson;
  const k = (key, x) => kindAt(FN[key], x, 1e-3);
  assert.deepEqual([k('run', 1), k('run', -1), k('run', 0), k('run', Math.sqrt(3)), k('run', 0.5), k('run', 2)], ['max', 'min', 'infl', 'infl', 'up', 'down']);
  assert.deepEqual([k('cub', -1), k('cub', 1), k('cub', 0), k('flat', 0), k('flat', 0.5)], ['max', 'min', 'infl', 'flat', 'up']);
  assert.deepEqual([k('quart', 0), k('quart', 1), k('quart', 1 / Math.sqrt(3))], ['max', 'min', 'infl']);
});

test('2.3: числа примеров', () => {
  const f = (x) => x / (x * x + 1);
  assert.deepEqual([f(0), f(1), f(2)], [0, 0.5, 0.4]);
  close(D(f, 2), -0.12, 1e-8, "f'(2)");
  shown('−0,11998', (f(2.001) - f(2)) / 0.001, 'разностное отношение');
  close(D2(f, 1), -0.5, 1e-5, 'f″(1)');
  close(D2(f, -1), 0.5, 1e-5, 'f″(−1)');
  close(D2(f, Math.sqrt(3)), 0, 1e-5, 'f″(√3)');
  const L = (w) => (w - 2) ** 2 + (3 * w - 3) ** 2;
  for (const w of [-1, 0, 1.1, 3]) close(L(w), 10 * w * w - 22 * w + 13, 1e-12, 'L(w)');
  close(L(1.1), 0.9, 1e-12, 'L(1,1)');
  close(D(L, 1.1), 0, 1e-8, 'L′(1,1)');
  close(D(Math.tan, 0.7), 1 + Math.tan(0.7) ** 2, 1e-8, 'tg′');
  close(D(Math.atan, 0.7), 1 / (1 + 0.49), 1e-8, 'arctg′');
  shown('0,5171', (Math.exp(0.1) - 1.1) / 0.01, 'Лопиталь');
  [[0, '0,5', '0,25'], [1, '0,7311', '0,1966'], [2, '0,8808', '0,1050'], [5, '0,9933', '0,0066'], [10, '0,99995', '0,00005']].forEach(([x, s, d]) => {
    shown(s, sigma(x), 'σ(' + x + ')');
    shown(d, sigma(x) * (1 - sigma(x)), 'σ′(' + x + ')');
    close(D(sigma, x), sigma(x) * (1 - sigma(x)), 1e-7, 'σ′ = σ(1 − σ)');
    inText('2.3', [s, d]);
  });
  // зажатие (1 + t)^{1/t} из доказательства
  for (const t of [0.9, 0.37, 0.1, 0.013]) {
    const n = Math.floor(1 / t);
    const m = (1 + t) ** (1 / t);
    assert.ok((1 + 1 / (n + 1)) ** n < m && m < (1 + 1 / n) ** (n + 1), 't = ' + t);
    const s = Math.min(t, 0.8);
    const r = s / (1 - s);
    close((1 - s) ** (-1 / s), (1 + r) ** (1 / r) * (1 + r), 1e-10, 't < 0');
  }
});

test('2.3: ответы задач', () => {
  close(D((x) => 4 * x ** 3 - 5 * x * x + 7 - 2 / x, 1), 4, 1e-7, 'задача 1');
  const g = (x) => x * x * Math.log(x);
  const m = Math.exp(-0.5);
  close(D(g, m), 0, 1e-7, 'задача 2: критическая точка');
  shown('0,607', m, 'задача 2');
  shown('−0,184', g(m), 'задача 2: минимум');
  close(D(Math.tanh, 0.8), 1 - Math.tanh(0.8) ** 2, 1e-8, 'tanh′');
  for (const x of [-3, -0.1, 0.1, 2]) assert.ok(Math.exp(x) > 1 + x);
  const F = (p, r) => (2 * p * r) / (p + r);
  close(F(0.9, 0.3), 0.45, 1e-12, 'F');
  close(D((p) => F(p, 0.3), 0.9), 0.125, 1e-7, '∂F/∂p');
  close(D((r) => F(0.9, r), 0.3), 1.125, 1e-7, '∂F/∂r');
  const q = (x) => (x * x) / Math.exp(x);
  close(D(q, 2), 0, 1e-8, 'задача 6: максимум');
  shown('0,541', q(2), 'задача 6: значение');
  shown('0,586', 2 - Math.SQRT2, 'перегиб');
  shown('3,414', 2 + Math.SQRT2, 'перегиб');
  close(D2(q, 2 - Math.SQRT2), 0, 1e-6, 'f″ в перегибе');
  for (const [a, b] of [[0, 1], [-2, 3], [5, 5.1]]) assert.ok(Math.abs(sigma(a) - sigma(b)) <= Math.abs(a - b) / 4);
});

/* =========================== 2.4 Цепное правило =========================== */
require(path.join(ROOT, 'lessons', 'lesson_8_1', 'backprop.js'));
load('2.4');

test('2.4: рисунок «шаг сквозь звенья» — производные звеньев и сложной функции, растяжения перемножаются', () => {
  const { LINKS, relay } = MC.chainLesson;
  for (const [k, P] of Object.entries(LINKS)) {
    for (let i = 0; i <= 20; i++) {
      const x = P.x[0] + ((P.x[1] - 0.5 - P.x[0]) * i) / 20;
      const q = relay(P, x, 1e-6);
      close(P.dg(x), D(P.g, x), 1e-6, k + ' g′');
      close(P.df(q.u), D(P.f, q.u, 1e-6), 1e-5, k + ' f′');
      close(q.lim, D((t) => P.f(P.g(t)), x), 1e-6, k + ' (f∘g)′');
      const r = relay(P, x, 0.3);
      if (r.ry !== null) close(r.ru * r.ry, r.r, 1e-9, k + ': Δu/h · Δy/Δu = Δy/h');
    }
  }
  assert.equal(relay(LINKS.sin, -0.15, 0.3).ry, null, 'Δu = 0 у x² при симметричном шаге');
  [[0.1, '0,3', '1,29', '4,3', '12,9'], [0.01, '0,03', '0,1209', '4,03', '12,09'], [0.001, '0,003', '0,012009', '4,003', '12,009']].forEach(([h, du, dy, r2, r]) => {
    const q = relay(LINKS.sq, 1, h);
    [[du, q.du], [dy, q.dy], [r2, q.ry], [r, q.r]].forEach(([s, v]) => shown(s, v, 'h = ' + h));
    inText('2.4', [du, dy, r2, r]);
  });
});

test('2.4: полная производная вдоль пути равна разностной; вклады уничтожаются при t = 1/6', () => {
  const { along, PATH } = MC.chainLesson;
  for (let t = PATH.t[0]; t <= PATH.t[1]; t += 0.05) {
    const q = along(t);
    close(q.d, D((s) => along(s).F, t), 1e-6, 'dF/dt');
    close(q.F, (3 * t * t - t - 1) ** 2, 1e-12, 'F(t)');
    assert.ok(q.F <= 6.5);
  }
  assert.deepEqual([along(1).cw, along(1).cb, along(1).d], [12, -2, 10]);
  const c = along(1 / 6);
  close(c.cw, -c.cb, 1e-12, 'вклады');
  assert.ok(Math.abs(c.cw) > 1 && c.F > 1);
});

test('2.4: графы рисунка 3 и таблица обратного прохода', () => {
  const { NETS } = MC.chainLesson;
  const BP = MC.backprop;
  for (const [k, N] of Object.entries(NETS)) {
    for (const w of [-1, 0.6, 1, 2.4]) {
      const v = { ...Object.fromEntries(N.inputs), w };
      const G = BP.run(N, v);
      close(G.by.w.adj, BP.numPartial(N, v, 'w'), 1e-6, k + ' ∂L/∂w');
    }
    assert.deepEqual([...N.order].sort(), BP.run(N, {}).nodes.map((n) => n.id).sort(), k + ': порядок называет все узлы');
  }
  const b = BP.run(NETS.pen, {}).by;
  assert.deepEqual(['L', 'R', 'A', 's', 'p', 'w'].map((i) => [b[i].val, b[i].adj]), [[1, 1], [0.5, 1], [0.5, 1], [1, 0.5], [2, -1], [1, -1]]);
});

test('2.4: сигмоидный нейрон, формулы и ответы задач', () => {
  const L = (w, b) => 0.5 * (sigma(2 * w + b) - 1) ** 2;
  const a = sigma(1);
  const dz = (a - 1) * a * (1 - a);
  shown('0,7311', a, 'a');
  shown('0,0362', L(0.6, -0.2), 'L');
  shown('−0,2689', a - 1, 'a − y');
  shown('−0,1058', D((w) => L(w, -0.2), 0.6), '∂L/∂w');
  shown('−0,0529', D((b) => L(0.6, b), -0.2), '∂L/∂b');
  shown('0,7058', 0.6 - 2 * dz, 'w после шага');
  shown('−0,1471', -0.2 - dz, 'b после шага');
  shown('0,0242', L(0.6 - 2 * dz, -0.2 - dz), 'L после шага');
  inText('2.4', ['0,7311', '0,0362', '0,1058', '0,0529', '0,7058', '0,1471', '0,0242']);
  close(D((x) => 3 ** x, 0.7), 3 ** 0.7 * Math.log(3), 1e-8, 'aˣ');
  close(D((x) => x ** 1.7, 2), 1.7 * 2 ** 0.7, 1e-8, 'x^α');
  close(D((x) => Math.log(1 + Math.exp(x)), 0.4), sigma(0.4), 1e-8, 'softplus');
  close(D((x) => x ** x, 2), 4 * (1 + Math.log(2)), 1e-7, 'xˣ');
  // задачи
  close(D((x) => (5 * x - 2) ** 4, 1.2), 20 * 4 ** 3, 1e-6, '1а');
  close(D((x) => Math.sqrt(1 + x * x), 1.2), 1.2 / Math.sqrt(2.44), 1e-8, '1г');
  close(D((t) => Math.cos(t) * Math.sin(t), 0.4), Math.cos(0.8), 1e-8, '2');
  const bell = (x) => Math.exp((-x * x) / 2);
  for (let x = -4; x <= 4; x += 0.01) assert.ok(Math.abs(D(bell, x)) <= Math.exp(-0.5) + 1e-8);
  shown('0,6065', -D(bell, 1), 'наклон колокола');
  const s5 = sigma(-5);
  shown('0,0067', s5, 'σ(−5)');
  shown('−0,0066', D((z) => 0.5 * (sigma(z) - 1) ** 2, -5), 'L₁');
  shown('−0,9933', D((z) => -Math.log(sigma(z)), -5), 'L₂');
  assert.ok((1 - s5) / ((1 - s5) * s5 * (1 - s5)) > 150);
  close(D((w) => 0.5 * (w * w * 2 - 10) ** 2, 3), 96, 1e-6, 'один вес в двух слоях');
  assert.equal(Math.round(1.5 ** 20), 3325);
  assert.equal(4 ** 5, 1024);
  // оценка (|w|/4)ⁿ
  for (const w of [0.5, 2, -3, 6]) {
    const chain = (u) => { for (let i = 0; i < 6; i++) u = sigma(w * u); return u; };
    assert.ok(Math.abs(D(chain, 0.3, 1e-4)) <= (Math.abs(w) / 4) ** 6 + 1e-9);
  }
});

/* =========================== 2.7 Ряд Тейлора =========================== */
load('2.7');
const factorial = (n) => (n < 2 ? 1 : n * factorial(n - 1));

test('2.7: коэффициенты рисунка 1 — производные в нуле, остаток и область совпадения', () => {
  const { FN, poly, rest, reach } = MC.taylorLesson;
  for (const [k, fn] of Object.entries(FN)) {
    if (k === 'flat') continue;
    close(fn.c(0), fn.f(0), 1e-12, k + ' c0');
    close(fn.c(1), D(fn.f, 0), 1e-8, k + ' c1');
    close(fn.c(2), D2(fn.f, 0, 1e-3) / 2, 1e-5, k + ' c2');
    close(fn.c(3), D((x) => D2(fn.f, x, 1e-2), 0, 1e-2) / 6, 1e-3, k + ' c3');
    for (const x of [-0.4, 0.3]) close(poly(fn, 40, x), fn.f(x), 1e-12, k + ' сумма ряда');
    for (const n of [0, 2, 5]) {
      close(rest(fn, n, 0.4), fn.f(0.4) - poly(fn, n, 0.4), 1e-12, 'остаток');
      const r = reach(fn, n);
      const st = Math.max(-fn.x[0], fn.x[1]) / 1000; // шаг перебора в reach
      if (r > 0.002 && r < 0.98) assert.ok(Math.abs(fn.f(r) - poly(fn, n, r)) <= 0.01 && [r + st, -r - st].some((x) => !(Math.abs(fn.f(x) - poly(fn, n, x)) <= 0.01 - 1e-9)), k + ' n=' + n + ' reach');
    }
  }
  assert.ok(reach(FN.exp, 20) > 4.9 && reach(FN.sin, 20) > 5);
  for (const n of [5, 10, 20]) assert.ok(reach(FN.ln, n) < 1 && reach(FN.rat, n) < 1, 'за радиус сходимости область не выходит');
  assert.equal(poly(FN.flat, 20, 1), 0);
});

test('2.7: оценка остатка действительно оценка (рисунок 2), точка ξ существует', () => {
  const { FN, rest, bound } = MC.taylorLesson;
  const grid = { exp: [-5, 5], sin: [0.1, 10], ln: [-0.9, 1.5] };
  for (const [k, [a, b]] of Object.entries(grid)) {
    for (let x = a; x <= b + 1e-9; x += 0.1) {
      if (Math.abs(x) < 0.05) continue;
      for (let n = 0; n <= 20; n++) assert.ok(Math.abs(rest(FN[k], n, x)) <= bound(k, n, x) * (1 + 1e-6) + 1e-13, k + ' x=' + x + ' n=' + n);
    }
  }
  for (const x of [-3, 0.5, 2]) for (const n of [0, 1, 4]) {
    const xi = Math.log((rest(FN.exp, n, x) * factorial(n + 1)) / x ** (n + 1));
    assert.ok(xi * Math.sign(x) > 0 && Math.abs(xi) < Math.abs(x), 'ξ между 0 и x');
  }
});

test('2.7: таблица, примеры и ответы задач', () => {
  const E = (x, n) => { let s = 0; for (let k = 0; k <= n; k++) s += x ** k / factorial(k); return s; };
  shown('1,6487', Math.exp(0.5), 'e^0,5');
  [['1,5', '0,1487'], ['1,625', '0,0237'], ['1,6458', '0,0029'], ['1,6484', '0,0003']].forEach(([t, r], i) => {
    shown(t, E(0.5, i + 1), 'T');
    shown(r, Math.exp(0.5) - E(0.5, i + 1), 'R');
  });
  shown('0,84167', 1 - 1 / 6 + 1 / 120, 'T5(1)');
  shown('0,84147', Math.sin(1), 'sin 1');
  shown('2,7182815', E(1, 9), 'e');
  assert.ok(3 / factorial(9) > 8.2e-6 && 3 / factorial(9) < 8.35e-6 && 3 / factorial(10) < 1e-6 && Math.E - E(1, 9) < 1e-6);
  const Ln = (x, n) => { let s = 0; for (let k = 1; k <= n; k++) s -= (-x) ** k / k; return s; };
  shown('0,6882', Ln(1, 100), 'ln 2, сто членов');
  shown('0,6931', Math.log(2), 'ln 2');
  shown('−2,4', Ln(1.5, 10), 'ln 2,5');
  shown('−96,8', Ln(1.5, 20), 'ln 2,5');
  shown('0,916', Math.log(2.5), 'ln 2,5');
  shown('0,018', Math.exp(-4), 'e^-4');
  shown('1,4', Math.exp(-25) * 1e11, 'e^-25');
  shown('0,49958', (1 - Math.cos(0.1)) / 0.01, 'предел 1');
  shown('0,16658', (0.1 - Math.sin(0.1)) / 0.001, 'предел 2');
  shown('0,97440', Math.log(2) + 0.25 + 0.25 / 8, 'softplus T2');
  shown('0,97408', Math.log(1 + Math.exp(0.5)), 'softplus');
  shown('0,62246', sigma(0.5), 'σ(0,5)');
  const sp = (x) => Math.log(1 + Math.exp(x));
  for (const x of [0.1, 0.01]) assert.ok(Math.abs(sp(x) - Math.log(2) - x / 2 - x * x / 8) < x ** 4 / 150);
  // задачи
  shown('1,048809', Math.sqrt(1.1), '√1,1');
  const e1 = Math.abs(Math.sqrt(1.1) - 1.04875);
  assert.ok(e1 > 5.5e-5 && e1 < 6.25e-5);
  const g = (x) => Math.exp(-x * x);
  close(D2((x) => D2(g, x, 0.02), 0, 0.02), 12, 5e-3, 'f⁗(0)');
  shown('−0,3330', (0.1 * Math.cos(0.1) - Math.sin(0.1)) / 0.001, 'предел 3');
  shown('1,0517', (Math.exp(0.1) - 1) / 0.1, 'A');
  shown('1,00167', (Math.exp(0.1) - Math.exp(-0.1)) / 0.2, 'B');
  assert.equal(1 + 1e-17, 1);
  shown('1,666', (0.1 - Math.sin(0.1)) * 1e4, 'sin 0,1');
  shown('0,368', Math.exp(-1), 'e^-1');
  inText('2.7', ['1,6487', '0,84167', '0,84147', '2,7182815', '0,6882', '0,97440', '0,97408', '0,62246', '1,048809', '0,3330', '1,00167']);
  // код
  const ser = (x, n) => { let s = 1; let t = 1; for (let k = 1; k <= n; k++) { t *= x / k; s += t; } return s; };
  assert.equal(ser(0.5, 8), 1.6487212650359622);
  assert.equal(ser(-20, 100), 6.147561828914626e-9);
  assert.ok(20 ** 20 / factorial(20) > 4e7 && 20 ** 20 / factorial(20) < 4.5e7);
});

test('2.7: матрица Гессе для (3w + b − 2)², модель и шаги рисунка 3', () => {
  const L = (w, b) => (3 * w + b - 2) ** 2;
  for (const [h1, h2] of [[0.3, -0.2], [2, 5], [-1, 0.7]]) {
    const q = -12 * h1 - 4 * h2 + 0.5 * (18 * h1 * h1 + 2 * 6 * h1 * h2 + 2 * h2 * h2);
    close(L(h1, h2) - 4, q, 1e-12, 'второй порядок точен');
  }
  const { LOSS, model, newton } = MC.taylorLesson;
  for (let w = -5; w <= 6; w += 0.5) {
    close(LOSS.d(w), D(LOSS.f, w), 1e-7, "L'");
    close(LOSS.dd(w), D2(LOSS.f, w), 1e-5, 'L″');
    const h = newton(w);
    for (const e of [-0.3, 0.3]) assert.ok(model(w, h) < model(w, h + e), 'вершина');
    assert.ok(w + h > -5 && w + h < 6, 'шаг Ньютона в кадре');
    assert.ok(w - 5 * LOSS.d(w) > LOSS.x[0] && w - 5 * LOSS.d(w) < LOSS.x[1], 'шаг спуска в кадре');
  }
  let w = -2;
  for (let i = 0; i < 4; i++) w += newton(w);
  assert.ok(Math.abs(LOSS.d(w)) < 5e-5, 'четыре шага из −2');
  const v = -4 + newton(-4);
  assert.ok(v - 1.1775 > 2.9 && v < 4.3, 'из −4 — перелёт');
});
