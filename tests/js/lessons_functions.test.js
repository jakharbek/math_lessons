// Уроки 1.1 «Числа и множества», 1.2 «Функция», 1.3 «Преобразования графиков»: числа таблиц, примеров и задач
// считаются заново (перебором, в целых числах, по определению) и сверяются с текстом трёх языков; функции рисунков —
// с независимыми вычислениями. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
for (const f of ['lesson_1_1', 'lesson_1_2', 'lesson_1_3']) require(path.join(ROOT, 'lessons', f, 'lesson.js'));
const { numbersLesson } = globalThis.MC;

const page = (L, f) => fs.readFileSync(path.join(ROOT, L === 'ru' ? '' : L, 'lessons', f, 'index.html'), 'utf8');
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), msg + ': ' + a + ' ≠ ' + b);
/** Каждая строка list есть в тексте трёх языков; в en — точка вместо {,} и запятая вместо «;» между числами. */
function inText(folder, list) {
  for (const L of ['ru', 'en', 'uz']) {
    const html = page(L, folder);
    for (const s of list) {
      const t = L === 'en' ? s.replace(/\{,\}/g, '.').replace(/;/g, ',') : s;
      assert.ok(html.includes(t), folder + ' ' + L + ': нет «' + t + '»');
    }
  }
}
/** Число в записи урока: 0{,}167. */
const tex = (v, d) => v.toFixed(d).replace('.', '{,}');

/* ================================ 1.1 «Числа и множества» ================================ */
test('1.1: таблица приближений √2 — квадраты точные, √2 между столбцами', () => {
  for (let n = 1; n <= 4; n++) {
    const A = numbersLesson.rootDigits(n);
    // перебором: наибольшее целое, квадрат которого меньше 2·10^(2n)
    let k = 10n ** BigInt(n);
    while ((k + 1n) * (k + 1n) < 2n * 10n ** BigInt(2 * n)) k += 1n;
    assert.equal(A, k);
    const d = (x, m) => numbersLesson.decString(x, m, '{,}').replace(/0+$/, '');
    inText('lesson_1_1', [d(A, n), d(A * A, 2 * n), d(A + 1n, n), d((A + 1n) ** 2n, 2 * n)].map((s) => '<td>$' + s + '$</td>'));
  }
  assert.equal(numbersLesson.decString(numbersLesson.rootDigits(8), 8, ','), '1,41421356');
});

test('1.1: деление в столбик — цифры, остатки и период совпадают с определением; 1/29 — период 28', () => {
  for (let q = 2; q <= 29; q++) {
    for (let p = 1; p <= 28; p++) {
      const d = numbersLesson.longDiv(p, q);
      // цифры — по определению: ⌊10^i p/q⌋ в целых числах
      d.digits.forEach((c, i) => {
        const at = (m) => (10n ** BigInt(m) * BigInt(p)) / BigInt(q);
        assert.equal(BigInt(c), at(i + 1) - 10n * at(i), p + '/' + q + ': цифра ' + (i + 1));
      });
      // дробь собирается обратно: x = M / (10^(m+k) − 10^m)
      const all = BigInt(d.whole + d.digits.join(''));
      const head = BigInt(d.whole + d.digits.slice(0, d.pre).join(''));
      const M = d.per ? all - head : all;
      const D = d.per ? 10n ** BigInt(d.pre + d.per) - 10n ** BigInt(d.pre) : 10n ** BigInt(d.pre);
      assert.equal(M * BigInt(q), D * BigInt(p), p + '/' + q + ': обратно в дробь');
      assert.ok(d.per <= q - 1);
      // конечна ровно тогда, когда у знаменателя несократимой дроби нет простых, кроме 2 и 5
      const g = (a, b) => (b ? g(b, a % b) : a);
      let r = q / g(p, q);
      while (r % 2 === 0) r /= 2;
      while (r % 5 === 0) r /= 5;
      assert.equal(d.per === 0, r === 1, p + '/' + q + ': конечность');
    }
  }
  assert.deepEqual(numbersLesson.longDiv(1, 7).rem, [1, 3, 2, 6, 4, 5, 1]);
  assert.equal(numbersLesson.longDiv(1, 29).per, 28);
  assert.equal(numbersLesson.decimalText(numbersLesson.longDiv(1, 13), ','), '0,(076923)');
  assert.equal(numbersLesson.decimalText(numbersLesson.longDiv(7, 22), ','), '0,3(18)');
  assert.equal(numbersLesson.decimalText(numbersLesson.longDiv(3, 11), ','), '0,(27)');
});

test('1.1: операции над промежутками — принадлежность точек, длина и IoU', () => {
  const { combine, inside, iou, length } = numbersLesson;
  const ops = { and: (a, b) => a && b, or: (a, b) => a || b, minus: (a, b) => a && !b, back: (a, b) => b && !a };
  const flags = [true, false];
  for (const [a, b, c, d] of [[1, 5, 4, 7], [0, 3, 3, 5], [2, 4, 1, 6], [0, 1, 5, 6], [1, 5, 1, 5], [2, 6, 2, 4]]) {
    for (const f1 of flags) for (const f2 of flags) {
      const A = { a, b, lc: f1, rc: f1 };
      const B = { a: c, b: d, lc: f2, rc: f2 };
      for (const op of Object.keys(ops)) {
        const R = combine(A, B, op);
        for (let x = -1; x <= 8; x += 0.25) assert.equal(R.some((I) => inside(I, x)), ops[op](inside(A, x), inside(B, x)), op + ' ' + JSON.stringify([A, B, x]));
      }
    }
  }
  const A = { a: 1, b: 5, lc: true, rc: true };
  const B = { a: 4, b: 7, lc: false, rc: false };
  assert.deepEqual(combine(A, B, 'and'), [{ a: 4, b: 5, lc: false, rc: true }]);
  assert.deepEqual(combine(A, B, 'minus'), [{ a: 1, b: 4, lc: true, rc: true }]);
  close(iou(A, B), 1 / 6, 1e-12, 'IoU примера');
  const C = { a: -2, b: 3, lc: true, rc: true };
  const D = { a: -4, b: 2, lc: false, rc: false };
  assert.equal(length(combine(C, D, 'and')), 4);
  assert.equal(length(combine(C, D, 'or')), 7);
  inText('lesson_1_1', [tex(1 / 6, 3), tex(4 / 7, 3), '(4; 5]', '[-2; 2)', '(-4; 3]']);
});

test('1.1: окрестность √2, шаг y = (x + 2/x)/2, нормировка, 100 дробей снаружи, float', () => {
  inText('lesson_1_1', [tex(Math.abs(1.414 - Math.SQRT2), 5), tex(Math.abs(1.41 - Math.SQRT2), 4), tex(17 / 12, 5), tex(577 / 408, 7)]);
  close((3 / 2 + 4 / 3) / 2, 17 / 12, 1e-12, 'первый шаг');
  // 17/12 → (17² + 2·12²)/(2·17·12)
  assert.deepEqual([17 ** 2 + 2 * 12 ** 2, 2 * 17 * 12], [577, 408]);
  assert.equal((577 / 408).toString().slice(0, 7), Math.SQRT2.toString().slice(0, 7)); // 1,41421 — пять общих цифр
  let out = 0;
  for (let n = 1; n <= 1000; n++) if (!(1 / n < 0.01)) out++;
  assert.equal(out, 100);
  close((45 - 30) / 50, 0.3, 1e-12, 'расстояние после нормировки');
  assert.equal(315 / 45, 7);
  assert.equal(990 / 45, 22);
  assert.equal(String(0.1 + 0.2), '0.30000000000000004');
  assert.equal((0.1).toFixed(20), '0.10000000000000000555');
  assert.equal(1e16 + 1, 1e16);
  assert.equal(Math.fround(16777216 + 1), 16777216);
  assert.equal(Number.EPSILON, 2 ** -52);
  // 0,1 = 0,0(0011)₂
  assert.ok((0.1).toString(2).startsWith('0.000110011001100110011'));
});

/* ================================ 1.2 «Функция» ================================ */
const { functionLesson: FL } = globalThis.MC;
/** Числа строки таблицы: содержимое <td>$…$</td> первой строки, где встречается name (ru). */
const cells = (html, re) => {
  const m = re.exec(html);
  assert.ok(m, 'нет строки ' + re);
  return Array.from(m[1].matchAll(/<td>\$([^$]*)\$<\/td>/g), (x) => Number(x[1].replace('{,}', '.')));
};

test('1.2: таблица доставки, композиция, обратная функция', () => {
  const X = [0, 2, 5, 7, 10];
  for (const L of ['ru', 'en', 'uz']) {
    const html = page(L, 'lesson_1_2');
    const rows = Array.from(html.matchAll(/<tr><td>([^$<]*)<\/td>((?:<td>\$[^$]*\$<\/td>)+)<\/tr>/g)).slice(0, 2);
    assert.deepEqual(cells(rows[0][0], /<tr>([\s\S]*)<\/tr>/), X.map((x) => 4 * x + 10), L + ': время');
    assert.deepEqual(cells(rows[1][0], /<tr>([\s\S]*)<\/tr>/), X.map((x) => Math.max(0, 4 * x - 20)), L + ': штраф');
  }
  for (let x = 0; x <= 10; x += 0.25) {
    close(FL.p(FL.f(x)), Math.max(0, 4 * x - 20), 1e-12, 'p(f(x))');
    assert.equal(FL.f(FL.p(x)), 10);
    close((FL.f(x) - 10) / 4, x, 1e-12, 'обратная');
    close(FL.h(FL.f(x)) * 60, 4 * x + 10, 1e-12, 'часы');
  }
  // шкалы рисунка 2 вмещают все значения
  for (const [k, c] of Object.entries(FL.CHAINS)) {
    for (let x = c.d1[0]; x <= c.d1[1]; x += 0.5) {
      const u = c.g1(x);
      assert.ok(u >= c.d2[0] && u <= c.d2[1] && c.g2(u) >= c.d3[0] && c.g2(u) <= c.d3[1], k + ' x=' + x);
    }
  }
});

test('1.2: рисунки 1 и 3 — точки пересечения лежат на кривых, ни одна не пропущена', () => {
  const on = { parabola: (x, y) => y - (x * x - 2), circle: (x, y) => x * x + y * y - 4, half: (x, y) => (y < 0 ? 1 : x * x + y * y - 4), side: (x, y) => x - (y * y - 2) };
  for (const [k, c] of Object.entries(FL.CURVES)) {
    let most = 0;
    for (let i = -60; i <= 60; i++) {
      const x = i / 20;
      const ys = c.at(x);
      ys.forEach((y) => close(on[k](x, y), 0, 1e-9, k + ' x=' + x));
      // независимо: число перемен знака по y на мелкой сетке (кроме касаний)
      let n = 0;
      for (let j = -9000; j < 9000; j++) {
        const [a, b] = [on[k](x, (j + 0.5317) / 1000), on[k](x, (j + 1.5317) / 1000)];
        if (k !== 'half' ? a * b < 0 : j >= 0 && a * b < 0) n++;
      }
      const touch = (k === 'circle' || k === 'half') ? Math.abs(x) === 2 : k === 'side' && x === -2;
      if (!touch) assert.equal(ys.length, n, k + ' x=' + x);
      most = Math.max(most, ys.length);
    }
    assert.equal(c.isFn, most <= 1, k);
  }
  for (const [k, c] of Object.entries(FL.INV)) {
    for (let y = -2.75; y <= 2.75; y += 0.25) {
      const xs = c.solve(y);
      xs.forEach((x) => close(c.f(x), y, 1e-9, k));
      let n = 0;
      for (let j = -9000; j < 9000; j++) {
        const [a, b] = [c.f((j + 0.5317) / 1000) - y, c.f((j + 1.5317) / 1000) - y];
        if (a * b < 0) n++;
      }
      if (y !== 0 || k === 'line' || k === 'cube') assert.equal(xs.length, n, k + ' y=' + y);
    }
  }
});

test('1.2: модель — потери, лучшие параметры (перебором), наибольшая ошибка', () => {
  const L = (w, b) => [[1, 15], [3, 21], [5, 31], [8, 41]].reduce((s, [x, y]) => s + (w * x + b - y) ** 2, 0) / 4;
  assert.equal(FL.mse(4, 10), 1);
  assert.equal(L(5, 10), 28.25);
  const m = FL.best();
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) assert.ok(L(m.w + i / 100, m.b + j / 100) >= L(m.w, m.b) - 1e-12);
  inText('lesson_1_2', [tex(28.25, 2), '\\approx ' + tex(m.w, 2), '\\approx ' + tex(m.b, 2), '\\approx ' + tex(L(m.w, m.b), 2), '\\approx ' + tex(Math.sqrt(28.25), 2)]);
});

test('1.2: ответы задач и теста', () => {
  // задача 3: f(g(x)) = g(f(x)) ровно при 3 ± √3
  const d = (x) => (2 * x * x - 3) - (2 * x - 3) ** 2;
  close(d(3 + Math.sqrt(3)), 0, 1e-9, 'корень 1');
  close(d(3 - Math.sqrt(3)), 0, 1e-9, 'корень 2');
  // задача 4
  const f = (x) => (2 * x + 1) / (x - 3);
  for (const x of [-5, -0.5, 0, 2, 4, 10]) close((3 * f(x) + 1) / (f(x) - 2), x, 1e-9, 'обратная к дроби');
  assert.equal(f(4), 9);
  // задача 5
  const net = (x) => -2 * Math.max(0, 3 * x - 1) + 5;
  assert.deepEqual([-1, 0, 1].map(net), [5, 5, 1]);
  for (const x of [-2, 0.3, 5]) close(-2 * (3 * x - 1) + 5, -6 * x + 7, 1e-12, 'два слоя');
  // разложение ReLU на чётную и нечётную части
  for (const x of [-3, 0, 2]) assert.equal(Math.max(0, x), Math.abs(x) / 2 + x / 2);
  // тест: E(f) для x² + 1 на [−1; 2]
  const v = Array.from({ length: 3001 }, (_, i) => (-1 + i / 1000) ** 2 + 1);
  close(Math.min(...v), 1, 1e-9, 'min');
  close(Math.max(...v), 5, 1e-9, 'max');
});

/* ================================ 1.3 «Преобразования графиков» ================================ */
const { transformLesson: TL } = globalThis.MC;

test('1.3: образ точки лежит на преобразованном графике при всех положениях ползунков', () => {
  let n = 0;
  for (const b of Object.values(TL.BASE)) {
    assert.equal(b.f(0), 0); // синяя точка рисунка — образ начала координат (a; c)
    for (const k of [-3, -2, -1, -0.5, 0.5, 1, 2, 3]) for (const a of [-4, -0.5, 0, 3]) for (const A of [-3, -0.5, 0, 1, 2.5]) for (const c of [-4, 0, 1.5]) {
      const g = TL.apply(b.f, { k, a, A, c });
      for (const x of [0, b.probe, 0.7]) {
        const [X, Y] = TL.image([x, b.f(x)], { k, a, A, c });
        // граница области √x: округление может дать −1e−17 под корнем
        if (b === TL.BASE.root && x === 0) continue;
        close(g(X), Y, 1e-9, JSON.stringify({ k, a, A, c, x }));
        n++;
      }
    }
  }
  assert.ok(n > 1000);
});

test('1.3: порядок — вершины ломаной после каждого шага, цель [3; 5] только у верных дорог', () => {
  const target = TL.flagAt({ k: 2, m: 6 });
  assert.deepEqual(target, [[3, 0], [3.5, 3], [5, 1]]);
  for (const [name, way] of Object.entries(TL.ROUTES)) {
    for (const s of way) for (const [x, y] of TL.flagAt(s)) close(TL.flag(s.k * x - s.m), y, 1e-12, name);
    assert.equal(JSON.stringify(TL.flagAt(way[2])) === JSON.stringify(target), name !== 'wrong', name);
    // каждый шаг — действительно сдвиг или сжатие предыдущего графика
    for (let i = 1; i < 3; i++) {
      const [p, q] = [TL.flagAt(way[i - 1]).map((z) => z[0]), TL.flagAt(way[i]).map((z) => z[0])];
      const shift = q.every((v, j) => Math.abs(v - p[j] - (q[0] - p[0])) < 1e-12);
      const squeeze = q.every((v, j) => Math.abs(v - p[j] / 2) < 1e-12);
      assert.ok(shift || squeeze, name + ' шаг ' + i);
      if (shift) assert.equal(q[0] - p[0], { shift: 6, factor: 3, wrong: 6 }[name]);
    }
  }
  assert.equal(TL.flagAt(TL.ROUTES.wrong[2])[1][0] - target[1][0], 3); // «промахивается на 3»
});

test('1.3: отражения и модуль — по определению', () => {
  const f = (x) => x * x - 2 * x - 1;
  for (let x = -4; x <= 4; x += 0.125) {
    assert.equal(TL.base(x), f(x));
    assert.equal(TL.MIRROR.neg(x) + f(x), 0);
    assert.equal(TL.MIRROR.flip(x), f(-x));
    assert.equal(TL.MIRROR.both(x) + f(-x), 0);
    assert.equal(TL.MIRROR.abs(x), f(x) < 0 ? -f(x) : f(x));
    assert.equal(TL.MIRROR.inabs(x), x < 0 ? f(-x) : f(x));
  }
});

test('1.3: парабола, потери L(w), стандартизация', () => {
  const row = (html, name) => cells(html, new RegExp('<tr><td>\\$' + name.replace(/[()^\\]/g, '\\$&') + '\\$</td>((?:<td>[^\\n]*?</td>)+)</tr>'));
  for (const L of ['ru', 'en', 'uz']) {
    const X = [-1, 0, 1, 2, 3, 4, 5];
    assert.deepEqual(row(page(L, 'lesson_1_3'), 'x^2'), X.map((x) => x * x), L);
    assert.deepEqual(row(page(L, 'lesson_1_3'), '(x - 3)^2'), X.map((x) => (x - 3) ** 2), L);
  }
  for (const x of [-2, 0, 1.3, 7]) close(2 * x * x - 12 * x + 13, 2 * (x - 3) ** 2 - 5, 1e-12, 'полный квадрат');
  inText('lesson_1_3', [tex(3 - Math.sqrt(2.5), 2), tex(3 + Math.sqrt(2.5), 2), tex(2 * Math.log(9), 2), tex(Math.log(9), 3), tex(5 * Math.log(9), 3)]);
  const D = [[1, 3], [2, 2], [3, 7]];
  const mse = (w) => D.reduce((s, [x, y]) => s + (w * x - y) ** 2, 0) / 3;
  for (const w of [-1, 0, 2, 3.5]) close(mse(w), (14 / 3) * (w - 2) ** 2 + 2, 1e-12, 'L(w)');
  const std = (v) => {
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
    return { m, s, z: v.map((x) => (x - m) / s) };
  };
  const S = std([30, 50, 50, 50, 60, 60, 80, 100]);
  assert.deepEqual([S.m, S.s, S.z], [60, 20, [-1.5, -0.5, -0.5, -0.5, 0, 0, 1, 2]]);
  const again = std(S.z);
  close(again.m, 0, 1e-12, 'среднее z');
  close(again.s, 1, 1e-12, 'отклонение z');
  const R = std([12, 12, 20, 20]);
  assert.deepEqual([R.m, R.s, 8 * ((26 - R.m) / R.s) + 40, 2 * 26 + 8], [16, 4, 60, 60]);
});

test('1.3: нейрон — середина и ширина перехода найдены делением пополам', () => {
  const root = (g) => { // g возрастает на [−100; 100]
    let [l, r] = [-100, 100];
    for (let i = 0; i < 100; i++) (g((l + r) / 2) > 0 ? (r = (l + r) / 2) : (l = (l + r) / 2));
    return (l + r) / 2;
  };
  for (const w of [-5, -1, -0.25, 0.25, 2, 4.5]) for (const b of [-6, 0, 3.5]) {
    const s = (x) => 1 / (1 + Math.exp(-(w * x + b)));
    const at = (q) => root((x) => Math.sign(w) * (s(x) - q));
    const N = TL.neuron(w, b);
    close(at(0.5), N.mid, 1e-9, 'середина');
    close(Math.abs(at(0.9) - at(0.1)), N.width, 1e-9, 'ширина');
  }
  assert.equal(TL.neuron(0, 1), null);
  const w = Math.log(9);
  close(TL.sigma(4 * w - 5 * w), 0.1, 1e-12, 'x = 4');
  close(TL.sigma(6 * w - 5 * w), 0.9, 1e-12, 'x = 6');
  close(TL.sigma(-1.7), 1 - TL.sigma(1.7), 1e-12, 'симметрия');
});

test('1.3: ответы задач и теста', () => {
  // задача 3: на [0; 5]
  const f = (x) => -x * x + 4 * x + 1;
  const v = Array.from({ length: 5001 }, (_, i) => f(i / 1000));
  assert.deepEqual([Math.max(...v), Math.min(...v)], [5, -4]);
  close(f(2 + Math.sqrt(5)), 0, 1e-9, 'корень');
  // задача 2
  assert.equal(3 - Math.sqrt(7 + 2), 0);
  // задача 4: вход 6 − 2x лежит в [0; 4] ровно при x из [1; 3]
  for (let x = -1; x <= 5; x += 0.125) assert.equal(6 - 2 * x >= 0 && 6 - 2 * x <= 4, x >= 1 && x <= 3);
  // тест: вершина 3x² + 6x − 1; |x² − 4| = 3 — четыре корня
  assert.equal(3 - 6 - 1, -4);
  let n = 0;
  const h = (x) => Math.abs(x * x - 4) - 3;
  for (let i = -4000; i < 4000; i++) if (h((i + 0.3) / 1000) * h((i + 1.3) / 1000) < 0) n++;
  assert.equal(n, 4);
});
