// Тесты тренажёра «Градиентный спуск» (trainers/gradient-descent): расчёт методов и теория урока 6.3, встроенный
// набор, проверка ответов и типичные ошибки, проверка задач от ИИ, ход решения, рисунок (чистые функции views.js),
// регистрация в программе и страницы трёх языков. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/gradient-descent/bank.js', 'trainers/gradient-descent/gd.js', 'trainers/gradient-descent/views.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const G = MC.gdTrainer._pure;
const V = MC.gdViews._pure;
const LANGS = ['ru', 'en', 'uz'];
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const bank = (key, L = 'ru') => {
  const p = G.bankProblems(L).find((x) => x.key === key);
  assert.ok(p, 'нет задачи ' + key);
  return Object.assign({}, p, { st: null });
};
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
/** Число так, как его ввёл бы ученик: без экспоненты (ее разбор формул не знает). */
const typed = (x) => {
  const s = String(x);
  if (!/e/i.test(s)) return s;
  const [m, e] = s.split(/e/i);
  return m + '*10^(' + Number(e) + ')';
};
const answers = (p, step) => {
  const D = G.data(p);
  const out = {};
  for (const f of step.fields) out[f.key] = f.type === 'choice' ? f.value : f.type === 'expr' ? D.F.gtext(f.i) : typed(f.value);
  return out;
};
const solveAll = (p, mode = 'guided', L = 'ru') => {
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  for (const s of G.plan(p, mode, L)) {
    const a = answers(p, s);
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + s.key + ': эталон не прошёл проверку ' + JSON.stringify(r.fields));
    p.st.ok[s.key] = 1;
  }
};

/* ------------------------------------ методы и теория ------------------------------------ */
test('методы: спуск, тяжёлый шарик и Нестеров считают по формулам урока 6.3', () => {
  const F = G.compileFn({ name: 'f', args: ['x', 'y'], expr: 'x^2 + 5*y^2' });
  assert.ok(F.ok);
  const gd = G.iterate(F, { method: 'gd', eta: 0.18, x0: [2, 1], T: 2 });
  assert.ok(close(gd.X[1][0], 1.28) && close(gd.X[1][1], -0.8));
  assert.ok(close(gd.X[2][0], 0.8192) && close(gd.X[2][1], 0.64));
  // тяжёлый шарик: x_{t+1} = x_t − η∇f(x_t) + β(x_t − x_{t−1}), x_{−1} = x_0
  const hb = G.iterate(F, { method: 'hb', eta: 0.1, beta: 0.5, x0: [1, 1], T: 2 });
  const x1 = [1 - 0.1 * 2, 1 - 0.1 * 10];
  assert.ok(close(hb.X[1][0], x1[0]) && close(hb.X[1][1], x1[1]));
  const x2 = [x1[0] - 0.1 * 2 * x1[0] + 0.5 * (x1[0] - 1), x1[1] - 0.1 * 10 * x1[1] + 0.5 * (x1[1] - 1)];
  assert.ok(close(hb.X[2][0], x2[0]) && close(hb.X[2][1], x2[1]));
  // Нестеров: градиент в точке заглядывания
  const nag = G.iterate(F, { method: 'nag', eta: 0.1, beta: 0.5, x0: [1, 1], T: 2 });
  const y1 = [x1[0] + 0.5 * (x1[0] - 1), x1[1] + 0.5 * (x1[1] - 1)];
  assert.ok(close(nag.Y[1][0], y1[0]) && close(nag.Y[1][1], y1[1]));
  assert.ok(close(nag.X[2][0], y1[0] - 0.1 * 2 * y1[0]) && close(nag.X[2][1], y1[1] - 0.1 * 10 * y1[1]));
});

test('теория: L, μ, κ квадратичной функции, пороги, множители и число шагов — как в уроке 6.3', () => {
  const F = G.compileFn({ name: 'f', args: ['x', 'y'], expr: '0.5*(x^2 + 25*y^2)' });
  const q = G.quadInfo(F);
  assert.ok(close(q.L, 25) && close(q.mu, 1) && close(q.kappa, 25));
  const th = G.theory(q.L, q.mu);
  assert.ok(close(th.gd.etaMax, 2 / 25) && close(th.gd.eta1, 1 / 25) && close(th.gd.etaOpt, 2 / 26));
  assert.ok(close(th.gd.qOpt, 24 / 26));
  assert.equal(G.stepsTo(th.gd.qOpt, 6), 173); // таблица урока 6.3: κ = 25, лучший шаг
  assert.equal(G.stepsTo(1 - 1 / 25, 6), 339); // шаг 1/L: q = 1 − 1/κ
  assert.equal(G.stepsTo(99 / 101, 6), 691); // κ = 100
  assert.ok(close(th.rho, 4 / 6) && close(th.hb.beta, (4 / 6) ** 2) && close(th.hb.eta, 4 / 36));
  assert.ok(close(th.nag.eta, 1 / 25) && close(th.nag.beta, 4 / 6));
  // q(η) = max(|1 − ημ|, |1 − ηL|): минимум — в η* = 2/(μ + L)
  for (const e of [0.01, 0.05, 0.07, 0.09]) assert.ok(G.qOf(e, 25, 1) >= th.gd.qOpt - 1e-12);
  assert.ok(close(G.qOf(th.gd.etaOpt, 25, 1), th.gd.qOpt));
  // поворот: x² + xy + y² — гессиан [[2, 1], [1, 2]], L = 3, μ = 1
  const R = G.quadInfo(G.compileFn({ name: 'f', args: ['x', 'y'], expr: 'x^2 + x*y + y^2' }));
  assert.ok(close(R.L, 3) && close(R.mu, 1));
  assert.ok(Math.abs(R.xstar[0]) < 1e-9 && Math.abs(R.xstar[1]) < 1e-9);
  // неквадратичная функция — не квадратичная
  assert.equal(G.quadInfo(G.compileFn({ name: 'f', args: ['x', 'y'], expr: '(1-x)^2 + 5*(y-x^2)^2' })), null);
});

test('теорема 4 численно: на квадратичных функциях ‖x_t − x*‖ ≤ q(η)^t ‖x_0 − x*‖', () => {
  const fns = ['x^2 + 5*y^2', '0.5*(x^2 + 25*y^2)', 'x^2 + x*y + y^2', '3*(x-1)^2 + (y+2)^2 + x*y', '50*w^2 + 0.5*b^2'];
  for (const expr of fns) {
    const args = /w/.test(expr) ? ['w', 'b'] : ['x', 'y'];
    const F = G.compileFn({ name: 'f', args, expr });
    const q = G.quadInfo(F);
    assert.ok(q && q.mu > 0, expr);
    for (const eta of [0.5 / q.L, 1 / q.L, 2 / (q.L + q.mu), 1.9 / q.L]) {
      const r = G.iterate(F, { method: 'gd', eta, x0: [3, -2], T: 30 });
      const qq = G.qOf(eta, q.L, q.mu);
      const d0 = Math.hypot(3 - q.xstar[0], -2 - q.xstar[1]);
      r.X.forEach((P, t) => assert.ok(Math.hypot(P[0] - q.xstar[0], P[1] - q.xstar[1]) <= Math.pow(qq, t) * d0 * (1 + 1e-7) + 1e-12, expr + ' η=' + eta + ' t=' + t));
    }
  }
});

test('поведение спуска: монотонно, с колебаниями, на месте, расходится — по множителям 1 − ηλ', () => {
  const F = G.compileFn({ name: 'f', args: ['x'], expr: 'x^2' });
  const v = (eta) => G.classify(F, { method: 'gd', eta, x0: [4] });
  assert.equal(v(0.25), 'monotone');
  assert.equal(v(0.75), 'oscillate');
  assert.equal(v(1), 'stall');
  assert.equal(v(1.1), 'diverge');
});

test('правило Армихо: пробы до условия, принятый шаг не меньше min(η₀, 2β(1 − c)/L)', () => {
  for (const key of ['armijo-1d', 'armijo-ravine']) {
    const p = bank(key);
    const D = G.data(p);
    const A = D.arm;
    assert.ok(A.trials.length >= 2 && A.trials.length <= 5, key + ': число проб');
    A.trials.forEach((t, k) => {
      assert.equal(t.ok, k === A.trials.length - 1, key + ': принимается последняя проба');
      assert.ok(close(t.eta, p.armijo.eta0 * Math.pow(p.armijo.shrink, k)));
      assert.ok(close(t.thr, A.f0 - p.armijo.c * t.eta * A.g2));
    });
    assert.ok(A.eta >= Math.min(p.armijo.eta0, (2 * p.armijo.shrink * (1 - p.armijo.c)) / D.quad.L) - 1e-12, key);
  }
  const p = bank('armijo-ravine');
  assert.ok(close(G.data(p).arm.eta, 0.0625));
});

/* ------------------------------------ встроенный набор ------------------------------------ */
test('набор: 23 задачи, все форматы и уровни, каждая проходит проверку на трёх языках', () => {
  assert.equal(MC.gdBank.length, 23);
  const keys = MC.gdBank.map((b) => b.key);
  assert.equal(new Set(keys).size, keys.length, 'ключи без повторов');
  for (const k of G.KINDS) assert.ok(MC.gdBank.some((b) => b.kind === k), 'формат ' + k);
  for (const lv of [1, 2, 3]) assert.ok(MC.gdBank.some((b) => b.level === lv), 'уровень ' + lv);
  for (const L of LANGS) {
    const list = G.bankProblems(L);
    assert.equal(list.length, 23, L);
    for (const p of list) {
      assert.ok(p.title && p.idea, p.key + ' (' + L + '): название и идея');
      if (L !== 'ru') assert.ok(!/[а-яё]/i.test(p.title + p.story + p.idea), p.key + ': кириллица (' + L + ')');
    }
  }
});

test('набор: эталон каждого шага проходит проверку, тексты шагов полные, в en/uz — без кириллицы', () => {
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      for (const mode of G.hasModes(p0) ? G.MODES : ['guided']) {
        const p = Object.assign({}, p0, { st: null });
        const s = G.statement(p, L);
        const texts = [s.formula, s.task, ...s.extra];
        const steps = G.plan(p, mode, L);
        assert.ok(steps.length, p.key + ': шаги');
        for (const st of steps) {
          assert.ok(st.fields.length, p.key + ' ' + st.key + ': поля');
          for (const f of st.fields) if (f.type === 'num') assert.ok(Number.isFinite(f.value), p.key + ' ' + f.key);
          texts.push(st.title, G.stepIntro(p, st, L), ...G.hints(p, st.key, L), G.explain(p, st.key, L));
          assert.equal(G.hints(p, st.key, L).length, 2, p.key + ' ' + st.key + ': две подсказки');
        }
        for (const t of texts) assert.ok(typeof t === 'string' && !/undefined|NaN|null|\[object/.test(t), p.key + ' (' + L + '): ' + t);
        if (L !== 'ru') for (const t of texts) assert.ok(!/[а-яё]/i.test(t), p.key + ' (' + L + '): кириллица — ' + t);
        solveAll(p, mode, L);
        const pr = G.progress(p, mode);
        assert.ok(pr.done && pr.solved, p.key + ': решена');
        assert.equal(G.starsFor(p, mode), 3);
        assert.equal(G.statusOf(p, mode), 'solved');
      }
    }
  }
});

test('набор: числа задач совпадают с уроками 6.1 и 6.3', () => {
  const par = G.data(bank('parabola'));
  assert.deepEqual(par.run.X.map((x) => x[0]), [4, 2, 1, 0.5]);
  assert.equal(par.verdict, 'monotone');
  assert.equal(G.data(bank('overshoot')).verdict, 'oscillate');
  assert.equal(G.data(bank('blowup')).verdict, 'diverge');
  const rv = G.data(bank('rate-ravine')).r;
  assert.ok(close(rv.L, 10) && close(rv.mu, 2) && close(rv.kappa, 5));
  assert.ok(close(rv.etaOpt, 1 / 6) && close(rv.q, 0.8) && close(rv.qOpt, 2 / 3));
  assert.equal(rv.count, 18);
  assert.equal(G.data(bank('rate-k25')).r.count, 173);
  assert.equal(G.data(bank('rate-scale')).r.count, 691);
  const hb = G.data(bank('hb-theory'));
  assert.ok(close(hb.th.rho, 0.5) && close(hb.eta, 0.25) && close(hb.beta, 0.25));
  assert.ok(close(hb.run.X[2][0], 1) && close(hb.run.X[2][1], 1));
  const lr = G.data(bank('linreg'));
  assert.ok(close(lr.run.X[1][0], 1.3) && close(lr.run.X[1][1], 0.8) && close(lr.run.Fv[1], 1.685));
});

/* ------------------------------------ проверка ответов ------------------------------------ */
test('проверка: дробь, корень и округление принимаются; округление переносится в следующий шаг', () => {
  const p = bank('rate-ravine');
  assert.ok(G.check(p, 'thr', { etaMax: '0.2', eta1: '0,1', etaOpt: '1/6' }, 'ru').ok);
  const r = G.check(p, 'thr', { etaMax: '0.2', eta1: '0.1', etaOpt: '0,167' }, 'ru');
  assert.ok(r.ok);
  assert.equal(r.fields.etaOpt.status, 'approx');
  assert.equal(G.check(p, 'thr', { etaMax: '0.2', eta1: '0.1', etaOpt: '0,2' }, 'ru').fields.etaOpt.status, 'wrong');
  // логистические потери: ученик округлил шаг 1, следующий шаг считает от своего числа
  const lg = bank('logistic');
  const s0 = G.plan(lg, 'free', 'ru')[0];
  const a0 = {};
  s0.fields.forEach((f) => (a0[f.key] = (Math.round(f.value * 1000) / 1000).toString()));
  lg.st = { in: Object.assign({}, a0), ok: {}, h: {}, w: 0 };
  assert.ok(G.check(lg, s0.key, a0, 'ru', 'free', lg.st).ok);
  lg.st.ok[s0.key] = 1;
  const x1 = G.parseNum(a0[s0.fields[0].key]);
  const F = G.data(lg).F;
  const x2 = x1 - G.data(lg).eta * F.g([x1])[0];
  const s1 = G.plan(lg, 'free', 'ru')[1];
  const a1 = {};
  a1[s1.fields[0].key] = x2.toFixed(4);
  a1[s1.fields[1].key] = F.f([x2]).toFixed(4);
  const r1 = G.check(lg, s1.key, a1, 'ru', 'free', lg.st);
  assert.ok(r1.ok, JSON.stringify(r1.fields));
});

test('проверка: типичные ошибки узнаются и объясняются', () => {
  const W = G.WRONG.ru;
  const msg = (p, key, inputs, field) => G.check(p, key, inputs, 'ru', 'guided', p.st).fields[field].msg;
  // шаг по градиенту, а не против: x₁ = 4 + 0,25·8 = 6
  const par = bank('parabola');
  assert.equal(msg(par, 'it0', { g0_0: '-8', s0_0: '2', x0_0: '6', f0: '36' }, 'g0_0'), W.sign);
  assert.equal(msg(par, 'it0', { g0_0: '8', s0_0: '2', x0_0: '6', f0: '36' }, 's0_0'), W.upHill);
  assert.equal(msg(par, 'it0', { g0_0: '8', s0_0: '-2', x0_0: '6', f0: '36' }, 'x0_0'), W.upHill);
  // забытый η: сдвиг равен градиенту
  assert.equal(msg(par, 'it0', { g0_0: '8', s0_0: '-8', x0_0: '-4', f0: '16' }, 's0_0'), W.noEta);
  // порог 2/L против 1/L, лучший шаг, множители
  const rv = bank('rate-ravine');
  assert.equal(msg(rv, 'thr', { etaMax: '0.1', eta1: '0.2', etaOpt: '0.1' }, 'etaMax'), W.etaMax1);
  assert.equal(msg(rv, 'thr', { etaMax: '0.1', eta1: '0.2', etaOpt: '0.1' }, 'eta1'), W.eta1Max);
  assert.equal(msg(rv, 'thr', { etaMax: '0.2', eta1: '0.1', etaOpt: '0.1' }, 'etaOpt'), W.etaOptIs1);
  assert.equal(msg(rv, 'curv', { L: '2', mu: '10', kappa: '0.2' }, 'kappa'), W.kappaInv);
  assert.equal(msg(rv, 'count', { count: '17' }, 'count'), W.countFloor);
  // формула производной: знак и сама функция
  const lg = bank('logistic');
  assert.equal(G.check(lg, 'grad', { gf0: '-1/(1+e^z)' }, 'ru').ok, true);
  assert.equal(G.check(lg, 'grad', { gf0: '1/(1+e^z)' }, 'ru').fields.gf0.msg, W.exprSign);
  // неразобранное число — просьба ввести число
  assert.equal(G.check(par, 'it0', { g0_0: 'восемь' }, 'ru').fields.g0_0.status, 'parse');
  assert.equal(G.check(par, 'it0', {}, 'ru').fields.g0_0.status, 'empty');
});

/* ------------------------------------ задачи от ИИ ------------------------------------ */
const aiRaw = () => ({
  kind: 'steps', level: 2, title: 'Овраг', story: '', idea: 'Шаг слишком велик для крутого направления.',
  fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + 5*y^2', grad: ['2*x', '10*y'] }, x0: [2, 1], eta: 0.18, beta: 0, method: 'gd', steps: 2,
  verdict: true, formula: false, theory: false, armijo: { eta0: 0, shrink: 0, c: 0 }, ask: [], digits: 3, countFor: 'opt',
  answers: { points: [[1.28, -0.8], [0.8192, 0.64]], values: [4.8384, 2.71909], verdict: 'oscillate', L: 0, mu: 0, kappa: 0, etaMax: 0, etaOpt: 0, q: 0, count: 0, accepted: 0 },
});

test('задачи от ИИ: верная принимается, ошибочные ответы, градиент и поведение отклоняются', () => {
  const ok = G.validate(aiRaw(), 'ru');
  assert.ok(ok.ok, (ok.errors || []).join('; '));
  const bad1 = aiRaw();
  bad1.answers.points[1] = [0.82, 0.6];
  assert.equal(G.validate(bad1, 'ru').ok, false);
  const bad2 = aiRaw();
  bad2.fn.grad = ['2*x', '5*y'];
  assert.equal(G.validate(bad2, 'ru').ok, false);
  const bad3 = aiRaw();
  bad3.answers.verdict = 'monotone';
  assert.equal(G.validate(bad3, 'ru').ok, false);
  const bad4 = aiRaw();
  bad4.fn.args = ['x', 'y', 'z'];
  assert.equal(G.validate(bad4, 'ru').ok, false);
  const rate = Object.assign(aiRaw(), { kind: 'rate', fn: { name: 'f', args: ['x', 'y'], expr: '(1-x)^2 + 5*(y-x^2)^2', grad: [] }, ask: ['curv'] });
  assert.equal(G.validate(rate, 'ru').ok, false, 'неквадратичная функция в формате «скорость»');
  // запрос, сообщения, разбор JSON
  const req = G.buildRequest({ level: 3, kinds: ['armijo', 'momentum'], count: 2, wishes: 'побольше банана' }, 'ru');
  assert.match(req, /2 задачи/);
  assert.match(req, /armijo/);
  assert.match(req, /побольше банана/);
  const msgs = G.messagesFor(req, 'ru', { previous: '{}', list: 'Задача 1: ошибка' });
  assert.deepEqual(msgs.map((m) => m.role), ['system', 'user', 'assistant', 'user']);
  assert.deepEqual(G.parseJson('```json\n{"problems": []}\n```'), { problems: [] });
  assert.equal(G.parseJson('нет'), null);
  // схема: все поля обязательны (структурированный вывод)
  const item = G.SCHEMA.properties.problems.items;
  assert.deepEqual(item.required.slice().sort(), Object.keys(item.properties).sort());
  // rawOf → validate возвращает ту же задачу
  const again = G.validate(G.rawOf(ok.problem), 'ru');
  assert.ok(again.ok);
  assert.deepEqual(G.data(again.problem).run.X, G.data(ok.problem).run.X);
});

/* ------------------------------------ ход решения ------------------------------------ */
test('ход решения: подсказки и показанные ответы снимают звёзды, статус, контекст наставника', () => {
  const p = bank('ravine');
  assert.equal(G.statusOf(p), 'new');
  solveAll(p);
  assert.equal(G.starsFor(p), 3);
  p.st.h.it0 = 1;
  assert.equal(G.starsFor(p), 2);
  p.st.ok.it1 = 2;
  assert.equal(G.starsFor(p), 1);
  assert.equal(G.statusOf(p), 'shown');
  p.st.w = 3;
  assert.equal(G.starsFor(p), 0);
  const q = bank('ravine');
  q.st = { in: { g0_0: '4' }, ok: {}, h: {}, w: 0 };
  assert.equal(G.statusOf(q), 'tried');
  const ctx = G.contextText(q, 'ru', 'guided');
  assert.match(ctx, /x\^2 \+ 5y\^2|x\^{2} \+ 5y\^{2}|5 ?y/);
  assert.match(ctx, /Эталон/);
  assert.ok(ctx.includes('4'));
  const rows = G.summaryRows(p, 5);
  assert.equal(rows.length, 8);
  assert.ok(rows[2].mine && !rows[3].mine);
});

test('тексты тренажёра на трёх языках: те же ключи, системный промпт en/uz без кириллицы', () => {
  const keys = (o) => Object.keys(o).sort();
  for (const L of ['en', 'uz']) {
    for (const name of ['STR', 'WRONG', 'TX', 'HINT', 'HINT2', 'VERR', 'REQ', 'NUDGE', 'MEAN', 'HOWTO']) assert.deepEqual(keys(G[name][L]), keys(G[name].ru), L + ': ' + name);
    assert.ok(!/[а-яё]/i.test(G.SYSTEM[L]), L + ': SYSTEM');
    assert.ok(!/[а-яё]/i.test(JSON.stringify(G.WRONG[L]) + JSON.stringify(G.STR[L].kinds) + JSON.stringify(G.STR[L].verdicts)), L + ': тексты');
    assert.deepEqual(keys(MC.gdViews.STR[L]), keys(MC.gdViews.STR.ru), L + ': рисунок');
    assert.ok(!/[а-яё]/i.test(JSON.stringify(MC.gdViews.STR[L], (k, v) => (typeof v === 'function' ? v(1) : v))), L + ': рисунок без кириллицы');
  }
  // числа по правилам языка
  assert.equal(G.num(-0.25, 'ru'), '−0,25');
  assert.equal(G.num(-0.25, 'en'), '−0.25');
  assert.equal(G.ptex([1.5, -2], 'ru'), '(1{,}5;\\ -2)');
  assert.equal(G.ptex([1.5, -2], 'en'), '(1.5,\\ -2)');
});

/* ------------------------------- обучение: что проверить, подсказки, смысл ------------------------------- */
test('неверный ответ: в каждом поле — не просто «Неверно», а что проверить; ответ при этом не выдаётся', () => {
  for (const L of LANGS) {
    const W = G.STR[L].wrong;
    for (const p0 of G.bankProblems(L)) {
      for (const mode of G.hasModes(p0) ? G.MODES : ['guided']) {
        const p = Object.assign({}, p0, { st: null });
        for (const step of G.plan(p, mode, L)) {
          for (const f of step.fields) {
            if (f.type !== 'num') continue;
            const bad = Number.isInteger(f.value) ? f.value + 7 : f.value * 1.37 + 3.1;
            const inputs = {};
            step.fields.forEach((g) => (inputs[g.key] = g.key === f.key ? String(bad).replace('.', L === 'en' ? '.' : ',') : g.type === 'choice' ? g.value : g.type === 'expr' ? p.fn.expr : String(g.value)));
            const r = G.check(p, step.key, inputs, L, mode, G.stOf(p)).fields[f.key];
            assert.equal(r.status, 'wrong', p.key + ' ' + f.key);
            assert.ok(r.msg && r.msg !== W, p.key + ' ' + f.key + ' (' + L + '): только «' + r.msg + '»');
            const val = G.num(f.value, L, 6);
            if (Math.abs(f.value) > 1e-9 && val.length > 1) assert.ok(!r.msg.includes('= ' + val), p.key + ' ' + f.key + ': ответ в сообщении — ' + r.msg);
            if (L !== 'ru') assert.ok(!/[а-яё]/i.test(r.msg), r.msg);
          }
        }
      }
    }
  }
});

test('формула производной: число вместо формулы, лишний множитель, проверка в старте', () => {
  const W = G.WRONG.ru;
  const par = bank('parabola');
  const msg = (src) => G.checkExpr(par, { key: 'gf0', i: 0, type: 'expr' }, src, 'ru').msg;
  assert.equal(msg('8'), W.exprValue);
  assert.equal(msg('x'), W.exprFactor);
  assert.equal(msg('4x'), W.exprFactor);
  assert.equal(msg('-2x'), W.exprSign);
  assert.equal(msg('x^2'), W.exprSelf);
  assert.ok(msg('2x+1').includes("f'(x_0) = 9") && msg('2x+1').includes('8'), msg('2x+1'));
  assert.equal(G.checkExpr(par, { key: 'gf0', i: 0, type: 'expr' }, '2*x', 'ru').status, 'correct');
});

test('подсказки лесенкой: вторая подставляет числа задачи, но не называет ответы шага', () => {
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      const p = Object.assign({}, p0, { st: null });
      for (const step of G.plan(p, 'guided', L)) {
        if (step.key === 'grad' || step.key === 'verdict' || step.key === 'curv' || step.key === 'thr' || step.key === 'params') continue;
        const h2 = G.hints(p, step.key, L)[1];
        for (const f of step.fields) {
          if (f.type !== 'num' || Math.abs(f.value) < 1e-9) continue;
          // числа условия (текущая и прошлая точки) в подсказке быть могут, даже если совпали с ответом
          const R = G.data(p).run;
          const given = [].concat(p.x0, R && step.t !== undefined ? R.X[step.t].concat(R.X[Math.max(0, step.t - 1)]) : []);
          if (given.some((g) => Math.abs(g - f.value) < 1e-9)) continue;
          const v = G.ntex(f.value, L);
          // ответ шага не стоит в подсказке как результат «= ответ»
          const esc = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          assert.ok(!new RegExp('= ' + esc + '(\\$|[;.]|$)').test(h2), p.key + ' ' + step.key + ' ' + f.key + ' (' + L + '): ' + h2);
        }
      }
    }
  }
  const h = G.hints(bank('parabola'), 'it0', 'ru')[1];
  assert.ok(h.includes('x_{0} = 4') && h.includes("f'(x) = 2 x") && h.includes('0{,}25'), h);
});

test('разбор шага объясняет смысл: направление, перескок минимума, длина шага, инерция', () => {
  const M = G.MEAN.ru;
  const par = bank('parabola');
  assert.ok(G.meaning(par, 0, 'ru').includes(M.right));
  assert.ok(G.meaning(par, 1, 'ru').includes(M.shorter('2')), G.meaning(par, 1, 'ru'));
  assert.ok(G.explain(par, 'it0', 'ru').endsWith(M.right));
  const ov = bank('overshoot');
  assert.ok(G.meaning(ov, 0, 'ru').includes('перескочила'), G.meaning(ov, 0, 'ru'));
  assert.ok(G.meaning(bank('ravine'), 0, 'ru').includes(M.dir));
  assert.ok(G.meaning(bank('hb-1d'), 1, 'ru').includes(M.mom));
  assert.ok(!G.meaning(bank('hb-1d'), 2, 'ru').includes(M.zero), 'у инерции точка движется и при нулевой производной');
});

test('памятка «Как решать»: у каждого формата, на трёх языках, ссылка ведёт на раздел урока', () => {
  for (const L of LANGS) {
    for (const k of G.KINDS) {
      const h = G.howto({ kind: k }, L);
      assert.ok(h.items.length >= 3, k);
      const pre = L === 'ru' ? '' : L + '/';
      const html = fs.readFileSync(path.join(ROOT, pre + 'lessons/lesson_' + h.lesson.replace('.', '_') + '/index.html'), 'utf8');
      const m = html.match(new RegExp('<section id="' + h.anchor + '">\\s*<h2>([^<]*)</h2>'));
      assert.ok(m, k + ': раздел #' + h.anchor + ' в уроке ' + h.lesson);
      assert.ok(h.link.includes(m[1]), k + ' (' + L + '): «' + h.link + '» ≠ «' + m[1] + '»');
      if (L !== 'ru') assert.ok(!/[а-яё]/i.test(h.items.join(' ') + h.link), k + ' ' + L);
    }
  }
});

/* ------------------------------------ рисунок ------------------------------------ */
test('рисунок: открывается только решённое, шаги проигрывателя, граф шага, область и «что если»', () => {
  const p = bank('nag-2d');
  let op = V.opened(p);
  assert.equal(op.its, 0);
  assert.deepEqual(V.stagesOf(p, op, 'ru'), []);
  const g0 = V.graphOf(p, 'it0', 'ru', op);
  assert.ok(g0.nodes.find((n) => n.id === 'n').val === '?', 'новая точка скрыта, пока шаг не решён');
  solveAll(p);
  op = V.opened(p);
  assert.equal(op.its, p.T);
  assert.ok(op.done);
  const st = V.stagesOf(p, op, 'ru');
  assert.deepEqual(st.map((s) => s.key), ['it0', 'it1']);
  assert.ok(st.every((s) => s.dur > 0 && s.detail));
  for (const L of LANGS) {
    const g = V.graphOf(p, 'it1', L, op);
    assert.equal(g.cols, 7);
    assert.ok(g.nodes.every((n) => n.val !== '?' && !/NaN|undefined/.test(n.val + n.name + n.show)), L);
    assert.ok(g.edges.every((e) => g.nodes.some((n) => n.id === e.a) && g.nodes.some((n) => n.id === e.b)));
    assert.equal(g.nodes.find((n) => n.id === 'n').val, G.ptxt(G.data(p).run.X[2], L, 3));
  }
  // все точки пути — внутри области рисунка
  for (const key of ['parabola', 'ravine', 'banana', 'linreg', 'rate-rotated', 'armijo-banana', 'hb-theory']) {
    const q = bank(key);
    const box = V.boxOf(q);
    const D = G.data(q);
    for (const P of V.keyPoints(q)) {
      assert.ok(P[0] >= box.x[0] && P[0] <= box.x[1], key + ': x');
      if (D.n === 2) assert.ok(P[1] >= box.y[0] && P[1] <= box.y[1], key + ': y');
      else assert.ok(D.F.f(P) >= box.y[0] && D.F.f(P) <= box.y[1], key + ': f');
    }
    if (D.n === 2) {
      const lv = V.levelsOf(q, box);
      assert.ok(lv.levels.every((c, i) => i === 0 || c > lv.levels[i - 1]), key + ': уровни растут');
    }
  }
  // «что если» с параметрами задачи — то же поведение, что в задаче
  const r = bank('ravine');
  const D = G.data(r);
  assert.equal(V.whatIf(r, D.eta, 0).verdict, D.verdict);
  assert.equal(V.whatIf(r, 0.05, 0).verdict, 'monotone');
  assert.equal(V.whatIf(r, 0.25, 0).verdict, 'diverge');
  assert.ok(V.etaMaxOf(r) > 2 / D.quad.L);
  // формат «скорость»: путь открывается вместе с ответом о поведении
  const rr = bank('rate-ravine');
  assert.deepEqual(V.stagesOf(rr, V.opened(rr), 'ru'), []);
  solveAll(rr);
  assert.deepEqual(V.stagesOf(rr, V.opened(rr), 'ru').map((s) => s.key), ['run']);
  const gr = V.graphOf(rr, 'rate', 'ru', V.opened(rr));
  assert.equal(gr.nodes.find((n) => n.id === 'k').val, G.num(5, 'ru', 4));
  // Армихо: в «Кратко» пробы открываются вместе с принятым шагом
  const ar = bank('armijo-ravine');
  solveAll(ar, 'free');
  assert.equal(V.opened(ar, 'free').trials, G.data(ar).arm.trials.length);
});

/* ------------------------------------ программа и страницы ------------------------------------ */
test('программа курса: тренажёр под уроками 6.3 и 6.1, страницы трёх языков совпадают по структуре', () => {
  const tr = MC.course.trainer('gradient-descent');
  assert.ok(tr);
  assert.equal(tr.lesson, '6.3');
  assert.deepEqual(tr.also, ['6.1']);
  for (const id of [tr.lesson, ...tr.also]) assert.ok(MC.course.lessons.some((l) => l.id === id && l.status === 'ready'), 'урок ' + id);
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && tr.i18n.summary[L] && !/[а-яё]/i.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/gradient-descent/index.html', en: 'en/trainers/gradient-descent/index.html', uz: 'uz/trainers/gradient-descent/index.html' };
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('gradient-descent', '', L), f);
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  }
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    rows: (html.match(/<tr>/g) || []).length,
    math: (html.match(/\$/g) || []).length,
    eq: (html.match(/class="eq/g) || []).length,
    lang: /<html lang="(\w+)"/.exec(html)[1],
  });
  const ruHtml = read(files.ru);
  const ru = shape(ruHtml);
  assert.match(ruHtml, /data-scripts="\.\.\/\.\.\/assets\/js\/plot3d\.js,\.\.\/\.\.\/assets\/js\/calc\.js,bank\.js,gd\.js,views\.js,app\.js"/);
  for (const L of ['en', 'uz']) {
    const html = read(files[L]);
    const s = shape(html);
    assert.equal(s.lang, L);
    assert.deepEqual(s.ids, ru.ids, L + ': id разделов');
    assert.equal(s.rows, ru.rows, L + ': строки таблиц');
    assert.equal(s.math, ru.math, L + ': формулы');
    assert.equal(s.eq, ru.eq, L + ': выключные формулы');
    assert.ok(!/[а-яё]/i.test(html), L + ': кириллица на странице');
    assert.match(html, /data-root="\.\.\/\.\.\/\.\.\/"/);
    assert.match(html, /data-scripts="\.\.\/\.\.\/\.\.\/assets\/js\/plot3d\.js,\.\.\/\.\.\/\.\.\/assets\/js\/calc\.js,\.\.\/\.\.\/\.\.\/trainers\/gradient-descent\/bank\.js,\.\.\/\.\.\/\.\.\/trainers\/gradient-descent\/gd\.js,\.\.\/\.\.\/\.\.\/trainers\/gradient-descent\/views\.js,\.\.\/\.\.\/\.\.\/trainers\/gradient-descent\/app\.js"/);
  }
  const n = String(MC.gdBank.length);
  for (const f of Object.values(files)) assert.ok(read(f).includes(' ' + n + ' '), f + ': число задач набора — ' + n);
  // уроки 6.1 и 6.3 на трёх языках ссылаются на тренажёр
  for (const pre of ['', 'en/', 'uz/']) for (const l of ['6_1', '6_3']) assert.match(read(pre + 'lessons/lesson_' + l + '/index.html'), /href="\.\.\/\.\.\/trainers\/gradient-descent\/index\.html"/, pre + l);
});

/* ------------------- ответ выражением через имена: η, точки, поля выше ------------------- */
/** Ответы шага выражениями через имена (как написал бы ученик): сдвиг через g, точка через s, значение через новую точку. */
/** Ввод шага выражениями через имена (G.exprFor); у полей без такой записи — эталон. */
function exprInputs(p, step, mode = 'guided') {
  const out = {};
  for (const f of step.fields) {
    const e = G.exprFor(p, step.key, f.key, mode);
    out[f.key] = e ? e.src : f.type === 'choice' ? f.value : String(f.value);
  }
  return out;
}
test('ответ выражением: имена условия, прошлых шагов и полей выше считаются и принимаются во всех задачах набора', () => {
  let n = 0;
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      const p = Object.assign({}, p0, { st: null });
      const st = G.stOf(p);
      for (const step of G.plan(p, 'guided', L)) {
        if (step.fields.some((f) => f.type === 'expr')) {
          st.ok[step.key] = 2;
          continue;
        }
        const inputs = exprInputs(p, step);
        const r = G.check(p, step.key, inputs, L, 'guided', st);
        for (const f of step.fields) assert.ok(['correct', 'approx'].includes(r.fields[f.key].status), p.key + ' ' + L + ' ' + f.key + ' «' + inputs[f.key] + '»: ' + r.fields[f.key].msg);
        Object.assign(st.in, inputs);
        st.ok[step.key] = 1;
        n++;
      }
    }
  }
  assert.ok(n > 150, 'шагов: ' + n);
});
test('ответ выражением: значение и подстановка в TeX, ошибки имён, округлённые числа в выражении', () => {
  const p = Object.assign({}, G.bankProblems('ru').find((x) => x.key === 'shifted'), { st: null });
  const inputs = { g0_0: '2x0 - 6', s0_0: '-eta*g0', x0_0: 'x0 + s0', f0: 'x1^2 - 6x1 + 10' };
  const r = G.evalField(p, 'it0', 's0_0', inputs.s0_0, inputs);
  assert.ok(r.ok);
  assert.equal(r.value, 1.5);
  const e = G.evalTex(r, 'ru');
  assert.equal(e.expr, '-\\eta g_{0}');
  assert.equal(e.subst, '-0{,}25 \\cdot \\left(-6\\right)');
  assert.equal(e.value, '1{,}5');
  assert.equal(G.evalTex(G.evalField(p, 'it0', 'x0_0', inputs.x0_0, inputs), 'en').value, '1.5');
  // контекст: поле с курсором видит только поля выше
  assert.deepEqual(G.context(p, 'it0', 's0_0', inputs).map((x) => x.name), ['eta', 'x0', 'g0']);
  assert.deepEqual(G.context(p, 'it1', 'g1_0', {}).map((x) => x.name), ['eta', 'x0', 'x1']);
  // неизвестное имя — словом целиком и со списком; поле выше без числа; не определено
  for (const L of LANGS) {
    const bad = G.evalField(p, 'it0', 's0_0', '-eta*g5', inputs);
    assert.equal(bad.error.code, 'unknown');
    assert.match(G.evalMessage(bad, L), /g5/);
    assert.match(G.evalMessage(bad, L), /eta, x0, g0/);
    const pend = G.evalField(p, 'it0', 's0_0', '-eta*g0', {});
    assert.equal(pend.error.code, 'pending');
    assert.match(G.evalMessage(pend, L), /f'\(x_\{0\}\)/);
    assert.ok(G.evalMessage(G.evalField(p, 'it0', 'g0_0', '1/(x0)', {}), L).length > 10);
    const chk = G.check(p, 'it0', { g0_0: '-6', s0_0: '-eta*g5', x0_0: '1,5', f0: '3,25' }, L, 'guided', G.stOf(p)).fields.s0_0;
    assert.equal(chk.status, 'parse');
  }
  // η и eta — одно имя; в выражении с округлёнными числами засчитывается округление
  assert.equal(G.evalField(p, 'it0', 's0_0', '-η*g0', inputs).value, 1.5);
  assert.equal(G.literalDecimals('2 - 0,25*1,33'), 2);
  assert.equal(G.literalDecimals('x0 + 1/6'), -1);
  assert.equal(G.near(1.6667, 5 / 3, '1 + 0,6667'), 'approx');
  assert.equal(G.near(1.7, 5 / 3, '1 + 0,7'), false);
  // свой ответ ученика с округлением переносится и в выражение ниже
  const q = Object.assign({}, G.bankProblems('ru').find((x) => x.key === 'quartic'), { st: null });
  const st = G.stOf(q);
  const step = G.plan(q, 'guided', 'ru').find((s) => s.key === 'it1');
  const R = G.data(q).run;
  st.ok = { grad: 2, it0: 1 };
  const g = Number(R.G[1][0].toFixed(3));
  const res = G.check(q, 'it1', { g1_0: String(g), s1_0: '-eta*g1', x1_0: 'x1 + s1', f1: String(R.Fv[2]) }, 'ru', 'guided', st).fields;
  assert.ok(['correct', 'approx'].includes(res.s1_0.status), res.s1_0.msg);
  assert.ok(['correct', 'approx'].includes(res.x1_0.status), res.x1_0.msg);
});
test('TeX выражения: свои имена переменных и «·» между числами (MC.expr.toTeX)', () => {
  const c = MC.expr.compile('x0 - eta g0', ['x0', 'eta', 'g0']);
  assert.equal(c.tex('.', { names: { x0: 'x_{0}', eta: '\\eta', g0: 'g_{0}' } }), 'x_{0} - \\eta g_{0}');
  assert.equal(c.tex('.'), 'x_{0} - eta g_{0}');
  const d = MC.expr.compile('0.25 (-6)', []);
  assert.equal(d.tex('.'), '0.25 \\left(-6\\right)');
  assert.equal(d.tex('.', { dot: true }), '0.25 \\cdot \\left(-6\\right)');
});

test('запись поля через имена (exprFor): есть у каждого вычисляемого поля и принимается проверкой в обоих режимах', () => {
  const roles = new Set();
  let n = 0;
  for (const p0 of G.bankProblems('ru')) {
    for (const mode of ['guided', 'free']) {
      const p = Object.assign({}, p0, { st: null });
      const st = G.stOf(p);
      for (const step of G.plan(p, mode, 'ru')) {
        if (step.fields.some((f) => f.type === 'expr')) {
          st.ok[step.key] = 2;
          continue;
        }
        const inputs = exprInputs(p, step, mode);
        for (const f of step.fields) if (G.exprFor(p, step.key, f.key, mode)) roles.add(f.role);
        const r = G.check(p, step.key, inputs, 'ru', mode, st);
        for (const f of step.fields) assert.ok(['correct', 'approx'].includes(r.fields[f.key].status), p.key + ' ' + mode + ' ' + f.key + ' «' + inputs[f.key] + '»');
        Object.assign(st.in, inputs);
        st.ok[step.key] = 1;
        n++;
      }
    }
  }
  assert.ok(n > 100);
  for (const r of ['g', 's', 'v', 'y', 'x', 'f', 'rho', 'peta', 'pbeta', 'kappa', 'etaMax', 'eta1', 'etaOpt', 'q', 'qOpt', 'ag', 'g2', 'f0', 'th', 'fa']) assert.ok(roles.has(r), 'нет записи у роли ' + r);
  const p = bank('shifted');
  const ex0 = G.exprFor(p, 'it0', 'x0_0');
  assert.deepEqual([ex0.src, ex0.tex, ex0.texEn], ['x0 + s0', 'x_{0} + s_{0}', 'x_{0} + s_{0}']);
  // «Кратко»: полей градиента и сдвига нет — запись через формулу производной в точке
  assert.match(G.exprFor(p, 'it0', 'x0_0', 'free').src, /^x0 \+ \(-eta\*\(.*x0.*\)\)$/);
});

test('справка поля: у каждого поля набора на трёх языках — смысл, формула, порядок, пример; без ответа шага', () => {
  for (const k of ['ru', 'en', 'uz']) assert.deepEqual(Object.keys(G.FHELP[k]).sort(), Object.keys(G.FHELP.ru).sort(), k);
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      for (const mode of ['guided', 'free']) {
        const p = Object.assign({}, p0, { st: null });
        for (const step of G.plan(p, mode, L)) {
          for (const f of step.fields) {
            const h = G.fieldHelp(p, step.key, f.key, L, mode);
            assert.ok(h && h.t && h.what && h.rule && h.how.length && h.exIn && h.ex.length, p.key + ' ' + L + ' ' + f.key);
            const all = JSON.stringify(h);
            if (L !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(all), p.key + ' ' + L + ' ' + f.key);
            if (L === 'en') assert.ok(!all.includes('{,}'), 'в en — десятичная точка');
            // запись «в этой задаче» — через имена, без числа ответа поля
            if (h.here && f.type === 'num' && Math.abs(f.value) > 1e-9 && !Number.isInteger(f.value)) assert.ok(!h.here.tex.includes(G.ntex(f.value, L, 6)), p.key + ' ' + f.key + ' ' + h.here.tex);
          }
        }
      }
    }
  }
  // метод выбирает справку: градиент Нестерова — в заглянувшей точке; новая точка — своя у каждого метода
  const nag = G.bankProblems('ru').find((x) => x.kind === 'momentum' && x.method === 'nag' && !x.theory);
  const step = G.plan(nag, 'guided', 'ru').find((s) => s.t === 0);
  assert.equal(G.fieldHelp(nag, step.key, step.fields.find((f) => f.role === 'g').key).key, 'g_nag');
  assert.equal(G.fieldHelp(nag, step.key, step.fields.find((f) => f.role === 'x').key).key, 'x_nag');
  // знаки однозначны: сдвиг прибавляется со своим знаком, поле сдвига раскрыто — x₁ = x₀ + s₀ = x₀ + (−η f′(x₀))
  const sh = bank('shifted');
  const hx = G.fieldHelp(sh, 'it0', 'x0_0');
  assert.equal(hx.here.tex, 'x_{0} + s_{0}');
  assert.equal(hx.here.open, "x_{0} + \\bigl(-\\eta\\,f'(x_{0})\\bigr)");
  for (const L of LANGS) for (const k of ['x', 'x_hb', 'x_nag', 'ax']) assert.ok(!/ - \\eta/.test(G.FHELP[L][k].rule), L + ' ' + k + ': ' + G.FHELP[L][k].rule);
  // пока формула производной не найдена, справка градиента её не выдаёт
  const fp = G.bankProblems('ru').find((x) => x.formula && x.kind === 'steps');
  const it0 = G.plan(fp, 'guided', 'ru').find((s) => s.key === 'it0');
  assert.equal(G.fieldHelp(Object.assign({}, fp, { st: { ok: {} } }), 'it0', it0.fields[0].key).here, null);
  assert.ok(G.fieldHelp(Object.assign({}, fp, { st: { ok: { grad: 1 } } }), 'it0', it0.fields[0].key).here);
});

test('«Решить самому» и ответ одного поля: звезда за подсмотренное снимается, решение засчитывается', () => {
  const p = bank('ravine');
  solveAll(p);
  assert.equal(G.starsFor(p), 3);
  // ответ шага показали, потом решили заново самому — шаг решён, но одна звезда снята
  p.st.seen = { it1: 1 };
  assert.equal(G.statusOf(p), 'solved');
  assert.equal(G.starsFor(p), 2);
  assert.ok(G.progress(p).peeked);
  // ответ одного поля
  const q = bank('ravine');
  solveAll(q);
  q.st.fs = { x0_0: 1 };
  assert.equal(G.starsFor(q), 2);
  q.st.h.it0 = 1;
  assert.equal(G.starsFor(q), 1);
  // показ и подсмотр вместе — одна звезда, не две
  q.st.h = {};
  q.st.ok.it2 = 2;
  assert.equal(G.starsFor(q), 2);
});

test('шаги сверх условия: «Создать следующий шаг» — те же числа, проверка и запись через имена; на звёзды не влияют', () => {
  let n = 0;
  for (const p0 of G.bankProblems('ru').filter((x) => x.kind === 'steps' || x.kind === 'momentum')) {
    for (const mode of ['guided', 'free']) {
      const p = Object.assign({}, p0, { st: null });
      const st = G.stOf(p);
      const base = G.plan(p, mode, 'ru').map((s) => s.key);
      assert.equal(G.totalSteps(p), p.T);
      // добавляем, пока можно (у расходящегося спуска — пока числа разумны)
      let k = 0;
      while (G.canMore(p) && k < 4) {
        st.more = (st.more || 0) + 1;
        k++;
      }
      if (p.key === 'blowup') assert.ok(k >= 1, 'blowup: хотя бы один шаг можно добавить');
      else assert.equal(k, 4, p.key);
      assert.equal(G.moreOf(p), k);
      assert.equal(G.totalSteps(p), p.T + k);
      const steps = G.plan(p, mode, 'ru');
      // шаги условия — те же и в том же порядке, добавленные — после них, с номерами T, T+1, …
      assert.deepEqual(steps.filter((s) => !s.extra).map((s) => s.key), base);
      const ext = steps.filter((s) => s.extra);
      assert.deepEqual(ext.map((s) => s.key), Array.from({ length: k }, (_, i) => 'it' + (p.T + i)));
      assert.deepEqual(steps.slice(-k).map((s) => s.key), ext.map((s) => s.key));
      // числа добавленных шагов — продолжение того же спуска (D.long)
      const D = G.data(p);
      for (const s of ext) for (const f of s.fields) if (f.role === 'x') assert.ok(close(f.value, D.long.X[s.t + 1][f.i]), p.key + ' ' + f.key);
      // решаем всё: шаги условия — эталоном, добавленные — записью через имена
      let pr = null;
      for (const step of steps) {
        if (step.extra) {
          pr = G.progress(p, mode);
          assert.equal(pr.done, true, p.key + ': задача решена до добавленных шагов');
          assert.equal(pr.next, step.key, p.key + ': следующий — добавленный шаг');
        }
        const inputs = step.extra && !step.fields.some((f) => f.type !== 'num') ? exprInputs(p, step, mode) : answers(p, step);
        const r = G.check(p, step.key, inputs, 'ru', mode, st);
        assert.ok(r.ok, p.key + ' ' + mode + ' ' + step.key + ' ' + JSON.stringify(r.fields));
        Object.assign(st.in, inputs);
        // добавленный шаг подсматриваем и берём подсказку — звёзды не меняются
        if (step.extra) {
          st.h[step.key] = 2;
          st.fs = Object.assign(st.fs || {}, { [step.fields[0].key]: 1 });
          st.ok[step.key] = 2;
        } else st.ok[step.key] = 1;
        n++;
      }
      pr = G.progress(p, mode);
      assert.equal(G.starsFor(p, mode), 3, p.key);
      assert.equal(pr.solved, true);
      assert.deepEqual([pr.more.n, pr.more.count, pr.more.solved], [k, k, 0]);
      assert.equal(pr.next, null);
    }
  }
  assert.ok(n > 80);
});

test('шаги сверх условия: таблица и рисунок не подсказывают ответ непройденного шага; путь пересчитывается', () => {
  const p = bank('shifted');
  const st = G.stOf(p);
  for (const s of G.plan(p, 'guided', 'ru')) st.ok[s.key] = 1;
  const runLen = G.data(p).run.X.length;
  assert.equal(runLen, p.T + 1);
  assert.equal(G.summaryRows(p, 5).length, p.T + 6);
  st.more = 2;
  // тот же объект данных (рисунок держит его), путь длиннее
  assert.equal(G.data(p).run.X.length, p.T + 3);
  let rows = G.summaryRows(p, 5);
  assert.equal(rows.length, p.T + 1, 'пока добавленный шаг не пройден — без «что было бы дальше»');
  assert.equal(V.opened(p, 'guided').preview, false);
  st.ok['it' + p.T] = 1;
  rows = G.summaryRows(p, 5);
  assert.equal(rows.length, p.T + 2);
  assert.equal(rows[p.T + 1].extra, true);
  st.ok['it' + (p.T + 1)] = 1;
  rows = G.summaryRows(p, 5);
  assert.equal(rows.length, p.T + 2 + 1 + 5);
  assert.deepEqual(rows.filter((r) => r.extra).map((r) => r.t), [p.T + 1, p.T + 2]);
  const op = V.opened(p, 'guided');
  assert.deepEqual([op.its, op.total, op.preview], [p.T + 2, p.T + 2, true]);
  // у других форматов шагов сверх условия нет
  for (const key of ['rate1d', 'armijo-1d']) {
    const q = bank(key);
    G.stOf(q).more = 3;
    assert.equal(G.moreOf(q), 0);
    assert.equal(G.canMore(q), false);
    assert.ok(!G.plan(q, 'guided', 'ru').some((s) => s.extra));
  }
  // расходящийся спуск: шаги можно добавлять, пока числа не уходят за 10⁴
  const b = Object.assign(bank('blowup'), { eta: 1.5 });
  const sb = G.stOf(b);
  while (G.canMore(b)) sb.more = (sb.more || 0) + 1;
  const last = G.data(b).run.X[G.totalSteps(b)];
  assert.ok(Math.abs(last[0]) < 1e4);
  assert.ok(G.moreOf(b) < G.MORE_MAX);
  // предел — MORE_MAX
  const s = bank('parabola');
  G.stOf(s).more = 999;
  assert.equal(G.moreOf(s), G.MORE_MAX);
  assert.equal(G.canMore(s), false);
});
