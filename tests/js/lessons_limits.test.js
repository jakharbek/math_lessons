// Уроки 1.4 «Показательная функция и логарифм» и 2.1 «Предел»: числа таблиц, примеров, задач и формулы рисунков
// считаются заново — независимо от кода уроков. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_1_4', 'lesson.js'));
const { expLesson } = globalThis.MC;

const page = (id) => fs.readFileSync(path.join(ROOT, 'lessons', 'lesson_' + id, 'index.html'), 'utf8');
/** Число x записано в уроке с d знаками после запятой — и именно таким оно получается при вычислении. */
function said(html, x, d, what) {
  const s = Math.abs(x).toFixed(d).replace('.', '{,}');
  assert.ok(html.includes(s), what + ': в уроке нет ' + s);
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, msg + ': ' + a + ' ≠ ' + b);
/** ln через площадь под 1/x (метод Симпсона) — без Math.log. */
function lnArea(x, n = 4000) {
  const h = (x - 1) / n;
  let s = 1 + 1 / x;
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) / (1 + i * h);
  return (s * h) / 3;
}

test('1.4: таблица простых и сложных процентов — умножением год за годом', () => {
  const html = page('1_4');
  let s = 1000;
  for (let t = 1; t <= 50; t++) {
    const prev = s;
    s *= 1.1;
    near(expLesson.GROW.ten(t), s, 1e-6 * s, 'вклад за ' + t + ' лет');
    if (t === 5 || t === 20) {
      said(html, s, 2, 'сумма, год ' + t);
      said(html, s - prev, 2, 'прирост, год ' + t);
    }
    if (t === 50) {
      assert.equal(s.toFixed(2), '117390.85');
      assert.equal((s - prev).toFixed(2), '10671.90');
    }
    if (t === 17) assert.equal(Math.round(s), 5054);
    if (t === 16) assert.ok(s < 5000, 'через 16 лет пяти тысяч ещё нет');
  }
  said(html, 1000 / 1.1, 2, 'год назад');
  said(html, 1000 * Math.sqrt(1.1), 2, 'полгода');
});

test('1.4: приближения 2^√2 степенями с рациональным показателем', () => {
  const html = page('1_4');
  // 2^(p/q) — корень степени q делением пополам, без оператора **
  const pow2 = (p, q) => {
    let lo = 1;
    let hi = 4;
    const target = p * Math.LN2;
    for (let i = 0; i < 80; i++) {
      const m = (lo + hi) / 2;
      if (q * Math.log(m) < target) lo = m;
      else hi = m;
    }
    return lo;
  };
  for (const [p, q] of [[14, 10], [15, 10], [141, 100], [142, 100], [1414, 1000], [1415, 1000], [14142, 1e4], [14143, 1e4]]) said(html, pow2(p, q), 5, '2^' + p / q);
  said(html, pow2(14142135623731, 1e13), 5, '2^√2');
});

test('1.4: (1 + 1/n)^n растёт, (1 + 1/n)^(n+1) убывает, между ними e; таблица и ломаная рисунка 2', () => {
  const html = page('1_4');
  const mul = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= 1 + 1 / n; return r; };
  for (let n = 1; n < 400; n++) {
    assert.ok(mul(n + 1, n + 1) > mul(n, n) && mul(n + 1, n + 2) < mul(n, n + 1), 'монотонность, n = ' + n);
    assert.ok(mul(n, n) < Math.E && Math.E < mul(n, n + 1), 'границы, n = ' + n);
    assert.ok(mul(n, n + 1) - mul(n, n) < 3 / n, 'ширина, n = ' + n);
    near(expLesson.lower(n), mul(n, n), 1e-10, 'нижняя оценка');
    near(expLesson.upper(n), mul(n, n + 1), 1e-10, 'верхняя оценка');
  }
  for (const n of [4, 12, 365]) { said(html, mul(n, n), 4, 'x_' + n); said(html, mul(n, n + 1), 4, 'y_' + n); }
  said(html, mul(1e4, 1e4), 5, 'x_10000');
  said(html, mul(1e4, 1e4 + 1), 5, 'y_10000');
  said(html, mul(5, 6), 6, 'y_5');
  const pts = expLesson.account(4);
  assert.deepEqual(pts.map((p) => p[0]), [0, 0.25, 0.5, 0.75, 1]);
  for (let k = 1; k < pts.length; k++) near(pts[k][1] / pts[k - 1][1], 1.25, 1e-12, 'множитель за период');
  assert.ok(html.includes('n = 96'));
  assert.ok(1.1 ** 95 < 95 ** 2 && Array.from({ length: 300 }, (_, i) => 96 + i).every((n) => 1.1 ** n > n * n), '1,1^n обгоняет n² с n = 96');
});

test('1.4: неравенства e^x ≥ 1 + x и x/(1+x) ≤ ln(1+x) ≤ x; (1 + r/n)^n → e^r', () => {
  for (let x = -5; x <= 5; x += 0.01) {
    assert.ok(Math.exp(x) >= 1 + x - 1e-15, 'x = ' + x);
    if (x > -0.99) assert.ok(Math.log(1 + x) <= x + 1e-15 && Math.log(1 + x) >= x / (1 + x) - 1e-14, 'ln, x = ' + x);
  }
  for (const r of [-2, 0.1, 3]) near((1 + r / 1e6) ** 1e6, Math.exp(r), 1e-4, 'r = ' + r);
  const html = page('1_4');
  said(html, 1000 * (1 + 0.1 / 12) ** 12, 2, 'ежемесячно');
  said(html, 1000 * Math.exp(0.1), 2, 'непрерывно');
  near(1000 * Math.exp(0.1) - 1000 * (1 + 0.1 / 12) ** 12, 0.46, 0.005, 'разница');
});

test('1.4: логарифмы, периоды удвоения и правило 70 — ln посчитан как площадь', () => {
  const html = page('1_4');
  const ln2 = lnArea(2);
  said(html, ln2, 5, 'ln 2');
  said(html, lnArea(1.1), 5, 'ln 1,1');
  for (const [p, d] of [[2, 2], [7, 2], [10, 2]]) said(html, ln2 / lnArea(1 + p / 100), d, 'удвоение при ' + p + ' %');
  near(ln2 / lnArea(1.05), 14.2, 0.05, 'удвоение при 5 %');
  near(expLesson.doubling(1.1), ln2 / lnArea(1.1), 1e-8, 'doubling');
  said(html, lnArea(5) / lnArea(1.1), 2, 'пятикратный рост');
  said(html, lnArea(5) / ln2, 2, 'log₂ 5');
  said(html, lnArea(3) / ln2, 5, 'log₂ 3');
  near(ln2 / -lnArea(0.95), 13.5, 0.05, 'полураспад темпа');
  near(lnArea(100, 200000) / -lnArea(0.95), 89.8, 0.05, 'сто раз');
  said(html, 2 ** -0.1, 3, 'множитель на 10 эпох');
  said(html, lnArea(1.1) / lnArea(10), 4, 'lg 1,1');
  said(html, 1.1 ** 7, 3, '1,1^7');
  said(html, 1.1 ** 8, 3, '1,1^8');
  near(expLesson.logb(9, 27), 1.5, 1e-12, 'log₉ 27');
  near(expLesson.logb(2, 4) + expLesson.logb(2, 2), 3, 1e-12, 'задача 2');
  near(lnArea(1.1) + lnArea(0.9), -0.0101, 5e-5, 'проценты вверх и вниз');
});

test('1.4: сигмоида, шансы, логарифмы вероятностей, log-sum-exp', () => {
  const html = page('1_4');
  for (const z of [-2, -1, 1, 2, 3]) {
    said(html, Math.exp(z), 3, 'шансы z = ' + z);
    const p = 1 / (1 + Math.exp(-z));
    said(html, p, 3, 'σ(' + z + ')');
    near(Math.log(p / (1 - p)), z, 1e-12, 'логит обратен сигмоиде');
  }
  said(html, 1 / (1 + Math.exp(-1.5)), 3, 'σ(1,5)');
  said(html, Math.exp(1.5), 2, 'шансы 1,5');
  said(html, Math.log(9), 3, 'ln 9');
  const ps = [0.9, 0.5, 0.2, 0.8];
  near(ps.reduce((a, b) => a * b), 0.072, 1e-12, 'произведение');
  ps.forEach((p) => said(html, Math.log(p), 3, 'ln ' + p));
  said(html, ps.reduce((a, p) => a + Math.log(p), 0), 3, 'сумма');
  // код урока
  assert.equal(Array(2000).fill(0.4).reduce((a, b) => a * b, 1), 0);
  assert.ok(html.includes('-1832.58') && Math.abs(2000 * Math.log(0.4) + 1832.58) < 0.005);
  near(2000 * Math.log10(0.4), -796, 0.5, 'порядок произведения');
  near(1002 + Math.log(1 + Math.exp(-1) + Math.exp(-2)), 1002.4076, 5e-5, 'LSE');
  assert.ok(Math.E ** Math.PI > Math.PI ** Math.E);
  said(html, Math.E ** Math.PI, 2, 'e^π');
  said(html, Math.PI ** Math.E, 2, 'π^e');
});

test('1.4: рисунок 1 — обе точки остаются на графике при любом основании', () => {
  for (let a = 0.25; a <= 4.001; a += 0.05) {
    const [lo, hi] = expLesson.range(a, [-3, 3], 8);
    assert.ok(lo < hi, 'пустой диапазон при a = ' + a);
    for (const x of [lo, hi]) {
      assert.ok(x >= -3 && x + 1 <= 3 && a ** x <= 8 + 1e-9 && a ** (x + 1) <= 8 + 1e-9, 'a = ' + a + ', x = ' + x);
    }
  }
});

/* ==================================== урок 2.1 «Предел» ==================================== */
require(path.join(ROOT, 'lessons', 'lesson_2_1', 'lesson.js'));
const { limLesson } = globalThis.MC;
const F = (x) => (x ** 3 - 1) / (x - 1);

test('2.1: таблица значений у точки 1 и δ из доказательства', () => {
  const html = page('2_1');
  for (const [x, d] of [[0.5, 2], [0.9, 2], [0.99, 4], [0.999, 6], [1.001, 6], [1.01, 4], [1.1, 2], [1.5, 2]]) said(html, F(x), d, 'f(' + x + ')');
  for (const eps of [5, 2, 1, 0.5, 0.1, 0.01, 0.001]) {
    const d = limLesson.proofDelta(eps);
    const best = limLesson.FN.main.best(eps);
    assert.ok(d <= best, 'δ из доказательства не больше наибольшего, ε = ' + eps);
    let worst = 0;
    for (let i = 1; i < 2000; i++) {
      for (const s of [-1, 1]) {
        const x = 1 + (s * best * i) / 2000;
        const dev = Math.abs(x * x + x - 2);
        assert.ok(dev < eps, 'наибольшее δ годится, ε = ' + eps);
        worst = Math.max(worst, dev);
      }
    }
    const out = 1 + best * 1.001;
    assert.ok(Math.abs(out * out + out - 2) > eps, 'больше взять нельзя, ε = ' + eps);
  }
  said(html, 0.1 / 4, 3, 'δ при ε = 0,1');
  said(html, limLesson.FN.main.best(0.1), 3, 'наибольшее δ при ε = 0,1');
});

test('2.1: рисунок 1 — отклонение и вердикт совпадают с перебором точек', () => {
  for (const key of ['main', 'jump', 'osc']) {
    const { f, L, dev, best } = limLesson.FN[key];
    for (const d of [0.001, 0.03, 0.2, 0.5, 1]) {
      let sup = 0;
      for (let i = 1; i < 40000; i++) {
        for (const s of [-1, 1]) sup = Math.max(sup, Math.abs(f(1 + (s * d * i) / 40000) - L));
      }
      near(sup, dev(d), key === 'osc' ? 1e-3 : 2e-4, key + ', δ = ' + d);
      for (const eps of [0.01, 0.1, 0.4, 0.7, 1.5]) {
        const ok = limLesson.works(key, eps, d);
        if (Math.abs(sup - eps) > 1e-3) assert.equal(ok, sup < eps, key + ', ε = ' + eps + ', δ = ' + d);
        if (Math.abs(d - best(eps)) > 1e-9) assert.equal(ok, d < best(eps) || (key === 'osc' && eps > 1), key + ': наибольшее δ, ε = ' + eps);
      }
    }
  }
});

test('2.1: номер N на рисунке 2 — наименьший; у (−1)ⁿ и √n его нет', () => {
  for (const eps of [0.8, 0.2, 0.05, 0.025]) {
    for (const key of ['alt', 'euler']) {
      const { x, L } = limLesson.SEQ[key];
      const N = limLesson.firstN(key, eps);
      for (let n = N; n < 3000; n++) assert.ok(Math.abs(x(n) - L) < eps, key + ', n = ' + n);
      if (N > 1) assert.ok(Math.abs(x(N - 1) - L) >= eps, key + ': N наименьший');
      assert.ok(N <= 60, key + ': N помещается на рисунок');
    }
  }
  assert.equal(limLesson.firstN('flip', 0.5), null);
  assert.equal(limLesson.firstN('root', 0.5), null);
  near(Math.sqrt(60) - Math.sqrt(59), 0.065, 5e-4, 'подпись рисунка');
});

test('2.1: (2x + 1)/(x + 3) → 2, sin x / x, тригонометрические задачи', () => {
  const html = page('2_1');
  for (const x of [10, 100, 1000]) said(html, (2 * x + 1) / (x + 3), 3, 'дробь при x = ' + x);
  for (const eps of [1, 0.1, 0.001]) for (const k of [1.0001, 2, 50]) assert.ok(Math.abs((2 * (5 / eps) * k + 1) / ((5 / eps) * k + 3) - 2) < eps, 'A = 5/ε');
  for (const x of [1, 0.5, 0.1, 0.01]) {
    const s = x - x ** 3 / 6 + x ** 5 / 120 - x ** 7 / 5040 + x ** 9 / 362880; // ряд, а не Math.sin
    const c = 1 - x ** 2 / 2 + x ** 4 / 24 - x ** 6 / 720 + x ** 8 / 40320 - x ** 10 / 3628800;
    said(html, s / x, 5, 'sin x / x');
    said(html, c, 5, 'cos x');
    assert.ok(c < s / x && s / x < 1, 'зажатие');
  }
  said(html, Math.PI / 180, 5, 'градусы');
  said(html, (1 - Math.cos(0.1)) / 0.01, 5, '(1 − cos x)/x²');
  near(Math.sin(5e-6) / 3e-6, 5 / 3, 1e-9, 'sin 5x / 3x');
  for (let x = -0.9; x < 0.95; x += 0.05) {
    if (Math.abs(x) < 1e-9) continue;
    const q = Math.expm1(x) / x;
    assert.ok(q > Math.min(1, 1 / (1 - x)) && q < Math.max(1, 1 / (1 - x)), 'зажатие (eˣ − 1)/x при x = ' + x);
  }
});

test('2.1: деление пополам — таблица, вложенность, разрывная функция', () => {
  const html = page('2_1');
  const list = limLesson.bisect('cube', 10);
  let [a, b] = [1, 2];
  for (let k = 1; k <= 10; k++) {
    const m = (a + b) / 2;
    const v = m * m * m - 2;
    if (v < 0) a = m; else b = m;
    assert.deepEqual(list[k], [a, b], 'шаг ' + k);
    assert.ok(a ** 3 < 2 && 2 < b ** 3);
    if (k <= 5) {
      assert.ok(html.includes(String(m).replace('.', '{,}')), 'середина ' + m);
      if (k !== 1) said(html, v, 4, 'значение в середине');
    }
  }
  assert.ok(b - a === 1 / 1024 && b - a < 0.001);
  said(html, Math.cbrt(2), 6, '∛2');
  const st = limLesson.bisect('step', 10);
  for (const [l, r] of st) assert.ok(l < 4 / 3 && 4 / 3 <= r, 'отрезки стягиваются к скачку');
  for (let x = 1; x <= 2; x += 0.001) assert.notEqual(limLesson.ROOTS.step.f(x), 0);
});

test('2.1: код урока, температура, softmax, неподвижная точка', () => {
  const html = page('2_1');
  for (const k of [1, 3, 5, 8, 11, 13, 15, 16]) {
    const h = 10 ** -k;
    const v = ((1 + h) ** 3 - 1) / h;
    const line = html.match(new RegExp('^# ' + k + ' ([\\d.]+)', 'm'));
    assert.ok(line, 'строка вывода k = ' + k);
    near(+line[1], v, 1e-6, 'вывод при h = 1e-' + k);
  }
  const sig = (z) => 1 / (1 + Math.exp(-z));
  said(html, sig(1), 4, 'σ(1)');
  said(html, sig(10), 5, 'σ(10)');
  const p1 = (T) => Math.exp(2 / T) / (Math.exp(2 / T) + 2 * Math.exp(1 / T));
  said(html, p1(1), 3, 'softmax, T = 1');
  said(html, p1(0.5), 3, 'softmax, T = 0,5');
  near(p1(0.02), 1, 1e-12, 'T → 0');
  near(p1(1e6), 1 / 3, 1e-6, 'T → ∞');
  let x = 0.5;
  for (let i = 0; i < 200; i++) x = Math.cos(x);
  said(html, x, 6, 'корень cos x = x');
  said(html, Math.log2(1e6), 2, 'log₂ 10⁶');
  assert.ok(2 ** -20 <= 1e-6 && 2 ** -19 > 1e-6);
});
