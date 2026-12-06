// Тесты разделов «Градиент в точке» и «Дифференциал и приращение» тренажёра (trainers/chain-rule/gradient.js):
// числа шагов, проверка ответов ученика, статус примера, контрольная, ссылка и резервная копия. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/chain-rule/bank.js', 'trainers/chain-rule/dtable.js', 'trainers/chain-rule/gradient.js', 'trainers/chain-rule/trainer.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const T = MC.trainer.chainRule._pure;
const G = MC.trainerGrad;
const LANGS = ['ru', 'en', 'uz'];
const BANK = MC.trainerBank['chain-rule'];
const bank = (key, L = 'ru') => T.bankProblems(L).find((p) => p.key === key);
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
const fresh = (key) => JSON.parse(JSON.stringify(bank(key)));
const solveParts = (p) => p.parts.forEach((q) => (q.st = { status: 'solved', attempts: 1, wrong: 0, hints: 0 }));

test('набор: у разделов градиента и дифференциала есть примеры всех трёх уровней, они проходят проверку на трёх языках', () => {
  for (const kind of ['gradient', 'differential']) {
    const raw = BANK.filter((b) => b.kind === kind);
    assert.deepEqual([...new Set(raw.map((b) => b.level))].sort(), [1, 2, 3], kind + ': уровни 1–3');
    for (const L of LANGS) {
      for (const b of raw) {
        const r = T.validate(b, L, { source: 'bank' });
        assert.ok(r.ok, b.key + ' (' + L + '): ' + (r.errors || []).join('; '));
        const p = r.problem;
        assert.equal(p.kind, 'total');
        assert.equal(T.kindOf(p), kind);
        assert.ok(T.isTotal(p));
        const st = G.steps(p, L);
        assert.deepEqual(st.map((s) => s.key), G.stepKeys(p));
        for (const s of st) {
          assert.ok(s.fields.length && s.fields.every((f) => Number.isFinite(f.value)), b.key + ' ' + s.key + ': числа');
          for (const t of [s.title, s.text, s.hint, s.explain]) assert.ok(t && !/undefined|NaN|null/.test(t), b.key + ' ' + s.key + ' (' + L + '): ' + t);
          if (L !== 'ru') assert.ok(!/[а-яё]/i.test(s.title + s.text + s.hint + s.explain), b.key + ' ' + s.key + ': без кириллицы (' + L + ')');
          // эталон проходит собственную проверку
          assert.ok(G.check(p, s.key, s.fields.map((f) => String(f.value)), L).ok, b.key + ' ' + s.key + ': эталон верен');
        }
        const task = T.statement(p, L).task;
        assert.ok(task.includes('P_0') && !/undefined|NaN/.test(task), b.key + ': условие ' + task);
      }
    }
  }
});

test('пример из урока: L = (3w + b − 2)², P₀ = (1; 1), шаг (−0,72; 0,51) — числа и таблица как в уроке', () => {
  const p = bank('l1-diff-mse');
  const D = G.data(p);
  assert.deepEqual(D.g, [12, 4]);
  assert.ok(close(D.diff.dF, -6.6) && close(D.diff.DF, -3.8775) && close(D.diff.err, 2.7225), 'dL, ΔL и ΔL − dL');
  assert.ok(close(D.diff.ratio, 9, 1e-9), 'шаг в 3 раза меньше — ошибка в 9 раз меньше');
  // таблица урока: dw, db, ΔL, dL, ΔL − dL
  const lesson = [[-0.72, 0.51, -3.8775, -6.6, 2.7225], [-0.36, 0.255, -2.61938, -3.3, 0.68062], [-0.18, 0.1275, -1.47984, -1.65, 0.17016], [-0.072, 0.051, -0.63278, -0.66, 0.02722], [-0.024, 0.017, -0.21698, -0.22, 0.00302]];
  D.diff.rows.forEach((r, i) => {
    const [dw, db, DL, dL, e] = lesson[i];
    assert.ok(close(r.d[0], dw) && close(r.d[1], db), 'шаг ' + i);
    assert.ok(Math.abs(r.DF - DL) < 6e-6 && Math.abs(r.dF - dL) < 1e-9 && Math.abs(r.err - e) < 6e-6, 'строка ' + i);
  });
  const t = G.table(p, 'ru');
  assert.equal(t.rows.length, 5);
  assert.equal(t.rows[4].ratio, '3\\ \\to\\ 9', 'последний столбец: шаг ÷3 — ошибка ÷9');
  assert.ok(t.rows[1].cells.includes('-2{,}61938'), t.rows[1].cells.join(' '));
  // объяснения шагов — «цена × количество»
  const dF = G.steps(p, 'ru').find((s) => s.key === 'dF');
  assert.match(dF.explain, /12\\cdot \(-0\{,\}72\) \+ 4\\cdot 0\{,\}51 = -8\{,\}64 \+ 2\{,\}04 = -6\{,\}6/);
});

test('проверка чисел: точно, с точностью до округления, выражением; узнаёт типичные ошибки', () => {
  const p = bank('l1-diff-mse');
  assert.equal(G.check(p, 'g', ['12', '4'], 'ru').ok, true);
  assert.equal(G.check(p, 'g', ['12', ''], 'ru').fields[1].status, 'empty');
  assert.equal(G.check(p, 'g', ['12', 'w+1'], 'ru').fields[1].status, 'parse');
  assert.match(G.check(p, 'g', ['4', '4'], 'ru').fields[0].msg, /другой частной/);
  assert.match(G.check(p, 'dF', ['-3,8775'], 'ru').fields[0].msg, /точное приращение/);
  assert.match(G.check(p, 'DF', ['-6.6'], 'en').fields[0].msg, /differential \$dL\$/);
  assert.match(G.check(p, 'DF', ['0,1225'], 'ru').fields[0].msg, /вычтите \$L\(P_0\) = 4\$/);
  assert.match(G.check(p, 'err', ['-2,7225'], 'ru').fields[0].msg, /Знак/);
  assert.match(G.check(p, 'ratio', ['3'], 'ru').fields[0].msg, /квадрату шага/);
  assert.equal(G.check(p, 'ratio', ['9'], 'ru').ok, true);
  assert.equal(G.check(p, 'DF', ['-3.88'], 'ru').fields[0].status, 'approx', 'округление до сотых');
  assert.equal(G.check(p, 'DF', ['-3.8'], 'ru').ok, false, 'грубее записанной точности — неверно');
  const q = bank('l2-grad-sqrt-dir');
  assert.equal(G.check(q, 'norm', ['sqrt(5)/3'], 'ru').fields[0].status, 'correct', 'выражение');
  assert.equal(G.check(q, 'norm', ['0,75'], 'ru').fields[0].status, 'approx');
  assert.match(G.check(q, 'norm', ['5/9'], 'ru').fields[0].msg, /корень/);
  assert.match(G.check(q, 'unit', ['1/3', '2/3'], 'ru').fields[0].msg, /разделить на длину/);
  assert.match(G.check(q, 'unit', ['-0.447', '-0.894'], 'en').fields[0].msg, /steepest descent/);
  assert.match(G.check(q, 'dirder', ['1'], 'ru').fields[0].msg, /нормировать/);
  assert.equal(G.check(q, 'dirder', ['1/sqrt(2)'], 'ru').ok, true);
  const gd = bank('l3-diff-logloss-gd');
  assert.deepEqual(G.stepKeys(gd), ['g', 'd', 'dF', 'DF', 'err', 'ratio']);
  assert.match(G.check(gd, 'd', ['-0.25', '-0.5'], 'ru').fields[0].msg, /против градиента/);
  const D = G.data(gd);
  assert.ok(close(D.diff.dF, -0.5 * D.norm * D.norm), 'шаг спуска: dL = −η|∇L|²');
  assert.ok(D.diff.dF < 0 && D.diff.DF < 0, 'шаг спуска уменьшает потерю');
  assert.match(G.steps(gd, 'ru').find((s) => s.key === 'dF').explain, /< 0/);
});

test('статус: пример решён, когда решены и частные производные, и шаги в точке; подсказка шага снимает звезду', () => {
  const p = fresh('l1-grad-exp');
  solveParts(p);
  T.syncTotal(p);
  assert.equal(p.st.status, 'tried', 'частные найдены, шаги — нет');
  p.st.pt = { in: {}, ok: { g: 1, norm: 1, unit: 1 }, h: {} };
  T.syncTotal(p);
  assert.equal(p.st.status, 'solved');
  assert.equal(T.starsFor(p.st), 3);
  p.st.pt.h.norm = 1;
  T.syncTotal(p);
  assert.equal(T.starsFor(p.st), 2);
  p.st.pt.ok.unit = 2;
  T.syncTotal(p);
  assert.equal(p.st.status, 'shown', 'показанный шаг — пример разобран');
  // решить заново — шаги очищаются
  const undo = T.retryProblem(p);
  assert.equal(p.st.pt, undefined);
  undo();
  assert.ok(p.st.pt);
});

test('контрольная: шаги проверяются вместе с частными производными', () => {
  const p = fresh('l2-diff-dist');
  p.exam = true;
  p.parts.forEach((q) => (q.st = { status: 'answered', examInput: q.answer.expr }));
  const vals = Object.fromEntries(G.steps(p, 'ru').map((s) => [s.key, s.fields.map((f) => String(f.value))]));
  p.st = { status: 'answered', pt: { in: vals, ok: {}, h: {} } };
  T.syncTotal(p);
  assert.ok(p.st.examInput, 'всё заполнено — ответ записан');
  let r = T.gradeExam([p], 'ru');
  assert.equal(r.right, 1);
  assert.equal(p.st.status, 'solved');
  const q = fresh('l2-diff-dist');
  q.exam = true;
  q.parts.forEach((x) => (x.st = { status: 'answered', examInput: x.answer.expr }));
  q.st = { status: 'answered', pt: { in: Object.assign({}, vals, { DF: ['-0.14'] }), ok: {}, h: {} } };
  r = T.gradeExam([q], 'ru');
  assert.equal(r.right, 0, 'неверное ΔL — пример неверен');
  assert.equal(q.st.pt.ok.DF, 2);
  assert.equal(q.st.status, 'shown');
});

test('пример от ИИ: точка, направление и шаг проверяются; ссылка и резервная копия их сохраняют', () => {
  const b = BANK.find((x) => x.key === 'l2-grad-sqrt-dir');
  const ai = Object.assign(JSON.parse(JSON.stringify(b)), { key: undefined });
  const r = T.validate(ai, 'en', { source: 'ai', id: 'a1' });
  assert.ok(r.ok, (r.errors || []).join('; '));
  assert.deepEqual(r.problem.dir, [1, 1]);
  // ∇f(P₀) = 0 — пример отбрасывается
  const zero = Object.assign(JSON.parse(JSON.stringify(ai)), { point: [{ name: 'x', value: 0 }, { name: 'y', value: 0 }] });
  assert.equal(T.validate(zero, 'ru').ok, false);
  // дифференциал без шага и с линейной функцией — тоже
  const d = JSON.parse(JSON.stringify(BANK.find((x) => x.key === 'l1-diff-mse')));
  assert.equal(T.validate(Object.assign({}, d, { step: {} }), 'ru').ok, false);
  assert.equal(T.validate(Object.assign({}, d, { step: { d: [1, -3] } }), 'ru').ok, false, 'шаг вдоль линии уровня 3w + b = const: ΔL = dL = 0');
  assert.equal(T.validate(Object.assign({}, d, { point: [{ name: 'w', value: 1 }] }), 'ru').ok, false);
  // ссылка: пример от ИИ возвращается с теми же данными точки
  const p = r.problem;
  const back = T.decodeShare(T.encodeShare([p], 'train'), 'en').problems[0];
  assert.equal(back.goal, 'grad');
  assert.deepEqual(back.dir, [1, 1]);
  assert.deepEqual(back.point.map((q) => q.value), [1, 2]);
  const dd = T.validate(d, 'ru', { source: 'ai' }).problem;
  const back2 = T.decodeShare(T.encodeShare([dd], 'train'), 'ru').problems[0];
  assert.deepEqual(back2.step, { d: [-0.72, 0.51] });
  // резервная копия: ход шагов переносится, мусор отбрасывается
  dd.st = { status: 'tried', pt: { in: { g: ['12', '4'], bad: ['x'] }, ok: { g: 1, dF: 7 }, h: { dF: 1 }, w: 2 } };
  const file = JSON.stringify(T.backupData({ problems: [dd], cur: dd.id, order: {}, stats: {}, prefs: {} }, 'ru'));
  const rest = T.restoreData(file, 'ru').store.problems[0];
  assert.deepEqual(rest.st.pt, { in: { g: ['12', '4'] }, ok: { g: 1 }, h: { dF: 1 }, w: 2 });
});

test('заказ: форматы gradient и differential есть в схеме и запросе, наставник видит шаги с эталоном', () => {
  assert.ok(T.KINDS.includes('gradient') && T.KINDS.includes('differential'));
  const props = T.SCHEMA.properties.problems.items;
  assert.ok(props.properties.kind.enum.includes('gradient'));
  assert.ok(props.required.includes('dir') && props.required.includes('step'));
  for (const L of LANGS) {
    const req = T.buildRequest({ level: 2, kinds: ['gradient', 'differential'], count: 2 }, L);
    assert.ok(/gradient/.test(req) && /differential/.test(req), L + ': ' + req);
    assert.ok(T.SYSTEM[L].includes('kind = gradient'), L + ': правила для модели');
  }
  const p = fresh('l1-diff-mse');
  const ctx = T.contextText([p], p.id, 'ru');
  assert.match(ctx, /Дифференциал и приращение/);
  assert.match(ctx, /ΔL = −3,8775/);
  p.exam = true;
  assert.ok(!/−3,8775/.test(T.contextText([p], p.id, 'ru')), 'в контрольной эталон шагов не передаётся');
});
