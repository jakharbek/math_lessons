// Уроки 5.1 «Вероятность» и 5.2 «Случайная величина»: числа текста, задач и рисунков считаются заново —
// перебором исходов, численным интегралом, моделированием по зерну. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_5_1', 'lesson.js'));
const P = globalThis.MC.probLesson;

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ': ' + a + ' ≠ ' + b);
const page = (id) => ['', 'en/', 'uz/'].map((l) => fs.readFileSync(path.join(ROOT, l + 'lessons/lesson_' + id.replace('.', '_') + '/index.html'), 'utf8').replaceAll('{,}', '.'));
/** Число v, записанное с d знаками, стоит в тексте всех трёх страниц. */
const inText = (id, v, d) => page(id).forEach((h, i) => assert.ok(h.includes(v.toFixed(d)), id + ', язык ' + i + ': нет числа ' + v.toFixed(d)));
const comb = (n, k) => (k === 0 ? 1 : (comb(n, k - 1) * (n - k + 1)) / k);

/* ------------------------------------- 5.1 ------------------------------------- */
test('5.1: почтовая таблица — доли и формула Байеса дают одно и то же', () => {
  const t = [[120, 80], [40, 760]];
  const all = t.flat().reduce((a, b) => a + b);
  assert.equal(all, 1000);
  const b = P.bayes(200 / all, 120 / 200, 40 / 800);
  near(b.e, 160 / all, 1e-12, 'P(W)');
  near(b.post, 120 / 160, 1e-12, 'P(S | W)');
  near(b.he, 0.12, 1e-12, 'P(S ∩ W)');
  near(0.2 * 0.16, 0.032, 1e-12, 'произведение');
});

test('5.1: медицинский тест, повторный тест, доля больных 10 %', () => {
  const b = P.bayes(0.01, 0.95, 0.05);
  near(b.e, 0.059, 1e-12, 'P(+)');
  near(b.post, 95 / 590, 1e-12, 'P(болен | +)');
  inText('5.1', b.post, 3);
  const second = P.bayes(b.post, 0.95, 0.05).post;
  inText('5.1', second, 3);
  inText('5.1', second / (1 - second), 2);
  inText('5.1', P.bayes(0.1, 0.95, 0.05).post, 3);
});

test('5.1: кости, монеты и комбинаторика — перебором', () => {
  const pairs = [];
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) pairs.push([i, j]);
  const count = (f) => pairs.filter(f).length;
  assert.equal(count(([i, j]) => i + j === 8), 5);
  assert.equal(count(([i, j]) => i === 6 || j === 6), 11);
  assert.equal(count(([i, j]) => i + j >= 10), 6);
  assert.equal(count(([i, j]) => i === 5 && i + j >= 10), 2);
  inText('5.1', 5 / 36, 3);
  inText('5.1', 11 / 36, 3);
  let two = 0;
  for (let m = 0; m < 32; m++) if (m.toString(2).split('1').length - 1 === 2) two++;
  assert.equal(two, 10);
  assert.equal(comb(5, 2), 10);
  assert.equal(comb(23, 2), 253);
  inText('5.1', 1 - (5 / 6) ** 6, 3);
});

test('5.1: попарная независимость без независимости в совокупности', () => {
  const om = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const ev = [(o) => o[0] === 1, (o) => o[1] === 1, (o) => o[0] === o[1]];
  const pr = (f) => om.filter(f).length / 4;
  for (const e of ev) assert.equal(pr(e), 0.5);
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) assert.equal(pr((o) => ev[i](o) && ev[j](o)), 0.25);
  assert.equal(pr((o) => ev.every((e) => e(o))), 0.25);
});

test('5.1: Монти Холл — точный перебор для n дверей и моделирование рисунка', () => {
  const exact = (n) => {
    // первый выбор — дверь 0; приз c, открытая o (пустая, не 0), новая s — наугад из остальных закрытых
    let sw = 0;
    for (let c = 0; c < n; c++) {
      const open = [...Array(n).keys()].filter((d) => d !== 0 && d !== c);
      for (const o of open) {
        const other = [...Array(n).keys()].filter((d) => d !== 0 && d !== o);
        for (const s of other) if (s === c) sw += 1 / n / open.length / other.length;
      }
    }
    return sw;
  };
  for (const n of [3, 4, 5, 10]) {
    near(exact(n), (n - 1) / (n * (n - 2)), 1e-12, 'n = ' + n);
    assert.ok(exact(n) > 1 / n);
  }
  near(exact(3), 2 / 3, 1e-12);
  near(exact(4), 3 / 8, 1e-12);
  const k = P.monty(1, 60000, true);
  assert.equal(k.void, 0);
  near(k.change[k.games] / k.games, 2 / 3, 0.01, 'знает');
  const b = P.monty(2, 60000, false);
  near(b.void / 60000, 1 / 3, 0.01, 'открыт приз');
  near(b.change[b.games] / b.games, 0.5, 0.01, 'наугад');
  assert.equal(b.games + b.void, 60000);
  assert.equal(b.stay[b.games] + b.change[b.games], b.games);
  for (let s = 6; s < 26; s++) {
    // подпись «примерно 2/3» верна для серий по 1000, которые увидит читатель
    const r = P.monty(s, 1000, true);
    near(r.change[r.games] / r.games, 2 / 3, 0.06, 'зерно ' + s);
  }
});

test('5.1: частота — серии повторяются по зерну, а полоса 2√(p(1−p)/n) накрывает около 95 % серий', () => {
  assert.deepEqual(P.successes(11, 0.5, 100), P.successes(11, 0.5, 100));
  for (const p of [0.5, 1 / 6, 0.2]) {
    let hit = 0;
    for (let s = 1; s <= 2000; s++) {
      const n = 1000;
      if (Math.abs(P.successes(s, p, n)[n] / n - p) <= 2 * Math.sqrt((p * (1 - p)) / n)) hit++;
    }
    near(hit / 2000, 0.954, 0.02, 'p = ' + p);
  }
  near(0.25 / (10000 * 0.05 ** 2), 0.01, 1e-12, 'оценка Чебышёва');
});

test('5.1: наивный Байес — произведение отношений и сигмоида; числа примеров', () => {
  const direct = (st) => {
    let s = P.PRIOR;
    let h = 1 - P.PRIOR;
    P.WORDS.forEach((w, i) => {
      if (st[i] === 'yes') { s *= w.s; h *= w.h; }
      if (st[i] === 'no') { s *= 1 - w.s; h *= 1 - w.h; }
    });
    return s / (s + h);
  };
  const V = ['yes', 'no', 'skip'];
  for (const a of V) for (const b of V) for (const c of V) near(P.naive([a, b, c]).p, direct([a, b, c]), 1e-12, a + b + c);
  near(P.naive(['yes', 'skip', 'skip']).p, 0.75, 1e-12);
  near(Math.exp(P.naive(['yes', 'yes', 'no']).z), 14.4, 1e-9);
  near(Math.exp(P.naive(['yes', 'yes', 'yes']).z), 2.4, 1e-9);
  inText('5.1', 14.4 / 15.4, 3);
  inText('5.1', 2.4 / 3.4, 3);
  inText('5.1', 36 / 37, 3);
  inText('5.1', 4 / 202 / (1 / 802), 1);
  inText('5.1', 12 / 13, 2);
  inText('5.1', 0.4 / 0.95, 3);
});

test('5.1: ответы задач', () => {
  inText('5.1', 0.012 / 0.019, 3);
  inText('5.1', 0.95 ** 20, 3);
  inText('5.1', 0.9 ** (1 / 20), 4);
  near(1 / (1 - 0.9 ** (1 / 20)), 190, 1, 'символов на ошибку');
  const post = P.bayes(0.012, 80 / 120, 20 / 880);
  inText('5.1', post.post, 3);
  inText('5.1', post.e, 5);
  const same = (n, N = 365) => {
    let q = 1;
    for (let i = 1; i < n; i++) q *= 1 - i / N;
    return 1 - q;
  };
  inText('5.1', same(22), 3);
  inText('5.1', same(23), 3);
  const N = 2 ** 32;
  assert.ok(same(77162, N) < 0.5 && same(77164, N) > 0.5, 'хеши: ' + same(77163, N));
});

/* ------------------------------------- 5.2 ------------------------------------- */
require(path.join(ROOT, 'lessons', 'lesson_5_2', 'lesson.js'));
const R = globalThis.MC.rvLesson;
/** Составная формула Симпсона. */
function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
/** Среднее и дисперсия по списку равновозможных значений. */
const stat = (v) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return { m, v: v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length };
};

test('5.2: три письма — перебор восьми исходов даёт таблицу, среднее и дисперсию', () => {
  const pmf = [0, 0, 0, 0];
  for (let m = 0; m < 8; m++) {
    const k = (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
    pmf[k] += 0.2 ** k * 0.8 ** (3 - k);
  }
  pmf.forEach((p, k) => {
    near(p, R.binom(3, 0.2, k), 1e-12, 'k = ' + k);
    inText('5.2', p, 3);
    inText('5.2', (k - 0.6) ** 2 * p, 5);
  });
  const M = R.moments(R.PRESETS.spam);
  near(M.mean, 0.6, 1e-12);
  near(M.second, 0.84, 1e-12);
  near(M.var, 0.48, 1e-12);
  near(M.second - M.mean ** 2, M.var, 1e-12);
  near(9 * 0.16, 1.44, 1e-12, 'три копии');
  inText('5.2', Math.sqrt(0.48), 2);
});

test('5.2: рисунок 1 — площадь 1, F накапливает вероятность, среднее и дисперсия', () => {
  const { unif, exp, binom } = R.DIST;
  near(simpson(unif.f, 2, 8), 1, 1e-9);
  near(simpson(exp.f, 0, 80, 8000), 1, 1e-6);
  for (const x of [2.5, 4, 7.3]) near(simpson(unif.f, 2, x), unif.F(x), 1e-9);
  for (const x of [0.5, 2, 9]) near(simpson(exp.f, 0, x), exp.F(x), 1e-9);
  for (const [d, a, b] of [[unif, 2, 8], [exp, 0, 90]]) {
    const m = simpson((x) => x * d.f(x), a, b, 9000);
    near(m, d.mean, 1e-5);
    near(simpson((x) => (x - m) ** 2 * d.f(x), a, b, 9000), d.var, 1e-4);
  }
  near(unif.var, (8 - 2) ** 2 / 12, 1e-12);
  let s = 0;
  for (let k = 0; k <= 10; k++) {
    near(binom.F(k) - binom.F(k - 0.01), binom.f(k), 1e-12, 'скачок в ' + k);
    s += binom.f(k);
    near(binom.F(k + 0.5), s, 1e-12);
  }
  near(s, 1, 1e-12);
  const M = R.moments(Array.from({ length: 11 }, (_, k) => binom.f(k)));
  near(M.mean, binom.mean, 1e-12);
  near(M.var, binom.var, 1e-12);
});

test('5.2: рисунок 2 — сумма вероятностей 1, моменты относительно среднего равны', () => {
  for (const k of Object.keys(R.PRESETS)) near(R.PRESETS[k].reduce((a, b) => a + b, 0), 1, 1e-12, k);
  near(R.moments(R.PRESETS.die).var, 35 / 12, 1e-12);
  near(R.moments(R.PRESETS.ends).mean, 3, 1e-12);
  near(R.moments(R.PRESETS.ends).var, 9, 1e-12);
  let p = R.PRESETS.spam;
  for (const [i, v] of [[3, 0.4], [0, 1], [5, 0.3], [2, 0], [6, 1], [6, 0]]) {
    p = R.setProb(p, i, v);
    near(p[i], v, 1e-12);
    near(p.reduce((a, b) => a + b, 0), 1, 1e-9, 'сумма');
    assert.ok(p.every((q) => q >= 0));
    const m = R.moments(p).mean;
    near(p.reduce((s, q, j) => s + q * (j - m), 0), 0, 1e-9, 'равновесие');
  }
});

test('5.2: рисунок 3 — корреляция облака равна ползунку, у параболы и кольца ковариация нуль', () => {
  for (let r = -1; r <= 1.0001; r += 0.05) {
    const c = R.covOf(R.cloud('line', Math.min(1, r)));
    near(c.rho, Math.min(1, r), 1e-9);
    near(c.sx, 1, 1e-9);
  }
  for (const k of ['parabola', 'ring']) near(R.covOf(R.cloud(k)).cov, 0, 1e-12, k);
  for (const k of ['line', 'parabola', 'ring']) for (const r of [-1, -0.5, 0, 0.7, 1]) for (const [x, y] of R.cloud(k, r)) assert.ok(Math.abs(x) < 3.2 && Math.abs(y) < 3.2, k + ': точка вне рисунка');
});

test('5.2: рисунок 4 — разброс средних σ/√n, большие отклонения не чаще оценки Чебышёва', () => {
  for (const kind of Object.keys(R.SRC)) {
    const S = R.SRC[kind];
    for (const n of [1, 4, 16, 64, 256, 1024]) {
      const v = R.means(kind, n, 2000, 1000 + n);
      const q = stat(v);
      const se = S.sd / Math.sqrt(n);
      near(q.m, S.mu, 5 * se / Math.sqrt(2000), kind + ' среднее, n = ' + n);
      near(Math.sqrt(q.v) / se, 1, 0.08, kind + ' разброс, n = ' + n);
      const far = v.filter((m) => Math.abs(m - S.mu) >= S.eps - 1e-12).length / 2000;
      assert.ok(far <= Math.min(1, S.sd ** 2 / (n * S.eps ** 2)) + 0.03, kind + ', n = ' + n);
    }
  }
});

test('5.2: 84 письма из 100, размер тестовой выборки', () => {
  let s = 0;
  for (let k = 84; k <= 100; k++) s += R.binom(100, 0.8, k);
  inText('5.2', s, 3);
  near(Math.sqrt(0.16 / 100), 0.04, 1e-12);
  near(Math.sqrt(0.16 / 1600), 0.01, 1e-12);
  near(0.25 / 0.01 ** 2, 2500, 1e-6);
  near(0.25 / (0.05 * 0.02 ** 2), 12500, 1e-6);
  near((1.96 * 0.5 / 0.02) ** 2, 2400, 5);
});

test('5.2: несмещённая дисперсия — точный перебор выборок', () => {
  const check = (vals, n) => {
    const s2 = stat(vals).v;
    let sum = 0;
    const N = vals.length ** n;
    for (let c = 0; c < N; c++) {
      const x = Array.from({ length: n }, (_, i) => vals[Math.floor(c / vals.length ** i) % vals.length]);
      sum += stat(x).v * n;
    }
    near(sum / N / (n - 1), s2, 1e-9, 'n = ' + n);
    near(sum / N / n, ((n - 1) / n) * s2, 1e-9);
  };
  check([0, 1], 2);
  check([0, 1], 5);
  check([1, 2, 3, 4, 5, 6], 3);
  near(stat([2, 4, 9]).v * 3, 26, 1e-12);
  inText('5.2', 26 / 3, 2);
});

test('5.2: X² при симметричном X, среднее 1/v, корреляция и сумма', () => {
  const x = [-1, 0, 1];
  near(stat(x.map((v) => v * v * v)).m - stat(x).m * stat(x.map((v) => v * v)).m, 0, 1e-12, 'ковариация');
  near((120 / 20 + 120 / 60) / 2, 4, 1e-12);
  near(Math.hypot(3, 4), 5, 1e-12);
});

test('5.2: ответы задач', () => {
  const die = [1, 2, 3, 4, 5, 6];
  const two = die.flatMap((a) => die.map((b) => a + b));
  near(stat(die).v, 35 / 12, 1e-12);
  near(stat(two).m, 7, 1e-12);
  near(stat(two).v, 35 / 6, 1e-12);
  inText('5.2', 35 / 12, 2);
  inText('5.2', 35 / 6, 2);
  inText('5.2', 35 / 3, 2);
  near(1.8 ** 2 * 9, 29.16, 1e-9);
  const m = simpson((x) => 2 * x * x, 0, 1);
  near(m, 2 / 3, 1e-9);
  near(simpson((x) => (x - m) ** 2 * 2 * x, 0, 1), 1 / 18, 1e-9);
  inText('5.2', 1 / 18, 3);
  inText('5.2', Math.exp(-2), 3);
  near((1 - R.DIST.exp.F(7)) / (1 - R.DIST.exp.F(3)), Math.exp(-2), 1e-12);
  // ансамбль: сумма всех элементов ковариационной матрицы
  const ens = (M, s2, rho) => {
    let t = 0;
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) t += i === j ? s2 : rho * s2;
    return t / M ** 2;
  };
  near(ens(10, 4, 0.5), 2.2, 1e-12);
  // неподвижные точки перестановок
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((v, i) => perms(a.filter((_, j) => j !== i)).map((r) => [v, ...r])));
  for (const n of [2, 3, 5, 6]) {
    const q = stat(perms([...Array(n).keys()]).map((p) => p.filter((v, i) => v === i).length));
    near(q.m, 1, 1e-12);
    near(q.v, 1, 1e-12);
  }
});

test('5.2: начальные веса — дисперсия суммы n·Var(w)·E[x²]', () => {
  const r = R.rng(5);
  const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const z = Array.from({ length: 4000 }, () => {
    let s = 0;
    for (let i = 0; i < 100; i++) s += 0.1 * g() * (i % 2 ? 1 : -1); // вход ±1: E[x²] = 1
    return s;
  });
  near(stat(z).v, 1, 0.08);
});
