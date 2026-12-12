// Тесты тренажёра «Обратное распространение ошибки» (trainers/backprop): встроенный набор на трёх языках,
// эталоны и запись через имена в обоих режимах, типичные ошибки, подсказки без ответа, справка полей, шаги обучения
// сверх условия, проверка задач от ИИ, рисунок (чистые функции views.js), программа курса и страницы трёх языков.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'lessons/lesson_8_1/backprop.js', 'trainers/backprop/bank.js', 'trainers/backprop/bp.js', 'trainers/backprop/views.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const G = MC.bpTrainer._pure;
const V = MC.bpViews._pure;
const LANGS = ['ru', 'en', 'uz'];
const KINDS = ['graph', 'neuron', 'layer', 'mlp', 'gradcheck'];
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const bank = (key, L = 'ru') => {
  const p = G.bankProblems(L).find((x) => x.key === key);
  assert.ok(p, 'нет задачи ' + key);
  return Object.assign({}, p, { st: null });
};
const typed = (x) => {
  const s = String(x);
  if (!/e/i.test(s)) return s;
  const [m, e] = s.split(/e/i);
  return m + '*10^(' + Number(e) + ')';
};
const answers = (p, step, how = 'num', mode = 'guided') => {
  const out = {};
  for (const f of step.fields) {
    if (f.type === 'choice') out[f.key] = f.value;
    else if (how === 'expr') {
      const e = G.exprFor(p, step.key, f.key, mode);
      out[f.key] = e && e.src ? e.src : typed(f.value);
    } else out[f.key] = typed(f.value);
  }
  return out;
};
const modesOf = (p) => (G.hasModes(p) ? ['guided', 'free'] : ['guided']);
/** Решить задачу целиком: каждый шаг — эталоном (или записью через имена), проверка должна принять. */
function solveAll(p, mode = 'guided', L = 'ru', how = 'num') {
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  for (const s of G.plan(p, mode, L)) {
    const a = answers(p, s, how, mode);
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(r.fields));
    p.st.ok[s.key] = 1;
  }
}
/** Ввод шага с одним изменённым полем — после того как шаги выше решены эталоном. */
function tryField(key, mode, stepKey, field, val, L = 'ru') {
  const p = bank(key, L);
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  const pl = G.plan(p, mode, L);
  for (const s of pl) {
    if (s.key === stepKey) break;
    Object.assign(p.st.in, answers(p, s));
    p.st.ok[s.key] = 1;
  }
  const s = pl.find((x) => x.key === stepKey);
  assert.ok(s, key + ': нет шага ' + stepKey);
  const a = answers(p, s);
  a[field] = val;
  return G.check(p, stepKey, a, L, mode, p.st).fields[field];
}

/* ------------------------------------ набор ------------------------------------ */
test('набор: 27 задач всех пяти форматов, каждая проходит проверку на трёх языках', () => {
  assert.equal(MC.bpBank.length, 27);
  const kinds = new Set(MC.bpBank.map((b) => b.kind));
  assert.deepEqual([...kinds].sort(), KINDS.slice().sort());
  const keys = MC.bpBank.map((b) => b.key);
  assert.equal(new Set(keys).size, keys.length, 'ключи задач не повторяются');
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 27);
    for (const b of MC.bpBank) {
      const v = G.validate(b, L, { source: 'bank', id: 'b-' + b.key });
      assert.ok(v.ok, b.key + ' (' + L + '): ' + JSON.stringify(v.errors));
      assert.ok(v.problem.title && v.problem.idea, b.key + ': название и идея');
      if (L !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(v.problem.title + v.problem.idea), b.key + ' ' + L);
    }
  }
});

test('набор: эталон каждого шага принимается в обоих режимах, тексты шагов полны, в en/uz — без кириллицы', () => {
  let n = 0;
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      for (const mode of modesOf(p0)) {
        const p = Object.assign({}, p0, { st: null });
        solveAll(p, mode, L);
        assert.equal(G.statusOf(p, mode), 'solved');
        assert.equal(G.starsFor(p, mode), 3);
        for (const s of G.plan(p, mode, L)) {
          const texts = [G.explain(p, s.key, L), ...G.hints(p, s.key, L, mode), G.stepIntro ? G.stepIntro(p, s, L) : ''].join(' ');
          assert.ok(G.explain(p, s.key, L), p.key + ' ' + s.key + ': разбор шага');
          assert.ok(!/NaN|undefined|Infinity|\[object/.test(texts), p.key + ' ' + s.key + ' (' + L + '): ' + texts.slice(0, 200));
          if (L !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(texts), p.key + ' ' + s.key + ' (' + L + ')');
          n++;
        }
        const head = [G.statement(p, L), G.howto(p, L), G.contextText(p, L)].map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ');
        assert.ok(!/NaN|undefined/.test(head), p.key + ' (' + L + ')');
      }
    }
  }
  assert.ok(n > 300, 'шагов ' + n);
});

test('ответ выражением через имена (exprFor): принимается проверкой в каждом шаге набора, в обоих режимах', () => {
  let n = 0;
  for (const p0 of G.bankProblems('ru')) {
    for (const mode of modesOf(p0)) {
      const p = Object.assign({}, p0, { st: null });
      for (const s of G.plan(p, mode, 'ru')) for (const f of s.fields) if (f.type === 'num' && G.exprFor(p, s.key, f.key, mode)) n++;
      solveAll(p, mode, 'ru', 'expr');
    }
  }
  assert.ok(n > 150, 'полей с записью через имена: ' + n);
  // знак сдвига — явно: w₁ = w₀ + (−η·g)
  const e = G.exprFor(bank('neuron-linear'), 'up0', 'w1');
  assert.equal(e.src, 'w0 + sw0');
  assert.match(e.tex, /w_\{0\} \+ \\Bigl\(-\\eta/);
});

/* ------------------------------------ проверка ответов ------------------------------------ */
test('проверка: верные записи и округление принимаются, неизвестное имя — понятная ошибка разбора', () => {
  assert.equal(tryField('neuron-bce', 'free', 'up0', 'w1', '0.50').status, 'correct');
  assert.equal(tryField('neuron-linear', 'guided', 'fw0', 'z0', 'w0*x+b0').status, 'correct');
  assert.equal(tryField('neuron-linear', 'guided', 'up0', 'w1', 'w0 - eta*gw0').status, 'correct');
  const r = tryField('neuron-linear', 'guided', 'fw0', 'z0', 'zz');
  assert.equal(r.status, 'parse');
  assert.match(r.msg, /zz/);
});

test('проверка: типичные ошибки узнаются и объясняются, а не просто «Неверно»', () => {
  const cases = [
    ['fork', 'guided', 'grad', 'xbar', '4', /один путь/],
    ['neuron-bce', 'free', 'up0', 'w1', '-0.5', /по градиенту/],
    ['sigmoid-mse', 'guided', 'fw', 'a', '0', /до функции активации/],
    ['relu-square', 'guided', 'fw', 'f', '2', /2u/],
    ['mlp-relu', 'guided', 'd10', 'd1_1', 'bk1', /производная функции активации/],
    ['layer-2x2', 'guided', 'gx', 'xb1', '-5', /столбец/],
  ];
  for (const [k, mode, s, f, v, re] of cases) {
    const r = tryField(k, mode, s, f, v);
    assert.equal(r.status, 'wrong', k + ' ' + f);
    assert.match(r.msg, re, k + ' ' + f + ': ' + r.msg);
  }
  // неузнанная ошибка: что проверить по роли поля, без числа ответа
  for (const L of LANGS) {
    const p = bank('neuron-linear', L);
    const step = G.plan(p, 'guided', L).find((s) => s.key === 'fw0');
    const f = step.fields.find((x) => x.key === 'L0');
    const r = tryField('neuron-linear', 'guided', 'fw0', 'L0', '123.456', L);
    assert.equal(r.status, 'wrong');
    assert.ok(r.msg.length > 20, L + ': ' + r.msg);
    assert.ok(!r.msg.includes(G.ntex(f.value, L, 4)), L + ': ответ в сообщении — ' + r.msg);
  }
});

test('подсказки: первая — идея, вторая подставляет числа задачи, но не пишет «= ответ»', () => {
  let n = 0;
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      const p = Object.assign({}, p0, { st: null });
      for (const step of G.plan(p, 'guided', L)) {
        const h = G.hints(p, step.key, L, 'guided');
        assert.ok(h.length >= 1 && h[0], p.key + ' ' + step.key);
        const h2 = h[1] || '';
        assert.ok(!/\+ -/.test(h2), p.key + ' ' + step.key + ': «+ −» без скобок — ' + h2);
        for (const f of step.fields) {
          if (f.type !== 'num' || Math.abs(f.value) < 1e-9) continue;
          const v = G.ntex(f.value, L, 4).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          // строка «формула = подстановка = ответ» недопустима; «∂q/∂x = 1» (формула и есть число) — можно
          // («∂f/∂z = q = 5» — тоже: это значение узла из прямого прохода, а не вычисленный ответ)
          for (const line of h2.split('\n')) {
            const seg = line.trim().split(' = ');
            if (seg.length > 2 && /\\cdot|\+|\\frac|\(/.test(seg[seg.length - 2])) assert.ok(!new RegExp('^' + v + '\\$$').test(seg[seg.length - 1]), p.key + ' ' + step.key + ' ' + f.key + ' (' + L + '): ' + line);
          }
          n++;
        }
      }
    }
  }
  assert.ok(n > 300);
  const h = G.hints(bank('layer-2x2'), 'gx', 'ru')[1];
  assert.ok(h.includes('W_{11}\\bar z_{1}') && h.includes('1 \\cdot 1'), h);
});

test('справка поля: у каждого поля на трёх языках — смысл, формула, порядок, пример; сдвиг со своим знаком', () => {
  for (const k of LANGS) assert.deepEqual(Object.keys(G.FHELP[k]).sort(), Object.keys(G.FHELP.ru).sort(), k);
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      for (const mode of modesOf(p0)) {
        const p = Object.assign({}, p0, { st: null });
        for (const step of G.plan(p, mode, L)) {
          for (const f of step.fields) {
            const h = G.fieldHelp(p, step.key, f.key, L, mode);
            assert.ok(h && h.t && h.what && h.rule && h.how.length && h.exIn && h.ex.length, p.key + ' ' + L + ' ' + f.key);
            const all = JSON.stringify(h);
            if (L !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(all), p.key + ' ' + L + ' ' + f.key);
            if (L === 'en') assert.ok(!all.includes('{,}'), 'в en — десятичная точка: ' + p.key + ' ' + f.key);
          }
        }
      }
    }
  }
  for (const L of LANGS) assert.ok(!/ - \\eta/.test(G.FHELP[L].new.rule), L + ': ' + G.FHELP[L].new.rule);
  assert.equal(G.FHELP.ru.new.rule, 'w_{t+1} = w_t + (-\\eta\\cdot g)');
});

test('звёзды: подсказка, показанный ответ, подсмотренное поле и три ошибки снимают по звезде', () => {
  const p = bank('neuron-sigmoid');
  solveAll(p);
  assert.equal(G.starsFor(p), 3);
  p.st.h.fw0 = 1;
  assert.equal(G.starsFor(p), 2);
  p.st.fs = { z0: 1 };
  assert.equal(G.starsFor(p), 1);
  p.st.w = 3;
  assert.equal(G.starsFor(p), 0);
  const q = bank('fork');
  solveAll(q);
  for (const k of Object.keys(q.st.ok)) q.st.ok[k] = 2;
  assert.equal(G.statusOf(q), 'shown');
  assert.equal(G.starsFor(q), 0);
  const r = bank('fork');
  assert.equal(G.statusOf(r), 'new');
});

/* ------------------------------------ шаги обучения сверх условия ------------------------------------ */
test('шаги сверх условия: у нейрона и сети — новые итерации с проверкой; на звёзды не влияют', () => {
  for (const p0 of G.bankProblems('ru')) {
    const p = Object.assign({}, p0, { st: null });
    if (!G.hasMore(p)) {
      assert.ok(!['neuron', 'mlp'].includes(p.kind), p.key);
      assert.equal(G.canMore(p), false);
      continue;
    }
    for (const mode of modesOf(p)) {
      const q = Object.assign({}, p0, { st: null });
      solveAll(q, mode);
      const base = G.plan(q, mode, 'ru').map((s) => s.key);
      const U0 = G.updatesOf(q);
      let k = 0;
      while (G.canMore(q) && k < 2) {
        q.st.more = (q.st.more || 0) + 1;
        k++;
        assert.ok(G.lastMoreKeys(q).length > 0, q.key + ': шаги последней итерации');
      }
      assert.ok(k >= 1, q.key + ': хотя бы один шаг можно добавить');
      assert.equal(G.moreOf(q), k);
      assert.equal(G.updatesOf(q), U0 + k);
      const steps = G.plan(q, mode, 'ru');
      assert.deepEqual(steps.filter((s) => !s.extra).map((s) => s.key), base, 'шаги условия не меняются');
      const ext = steps.filter((s) => s.extra);
      assert.ok(ext.length >= k);
      assert.deepEqual(G.lastMoreKeys(q), ext.slice(-G.lastMoreKeys(q).length).map((s) => s.key));
      let pr = G.progress(q, mode);
      assert.equal(pr.solved, true);
      assert.equal(pr.next, ext[0].key);
      for (const s of ext) {
        const a = answers(q, s, 'expr', mode);
        const r = G.check(q, s.key, a, 'ru', mode, q.st);
        assert.ok(r.ok, q.key + ' ' + mode + ' ' + s.key + ' ' + JSON.stringify(r.fields));
        Object.assign(q.st.in, a);
        q.st.h[s.key] = 2;
        q.st.ok[s.key] = 2;
      }
      pr = G.progress(q, mode);
      assert.deepEqual([pr.more.n, pr.more.steps, pr.more.count], [k, ext.length, ext.length]);
      assert.equal(G.starsFor(q, mode), 3, q.key + ': добавленные шаги звёзд не снимают');
      assert.ok(G.moreNote(q, 'ru'));
    }
  }
  const m = bank('mlp-relu');
  assert.equal(G.moreMax(m), 3);
  assert.equal(G.moreMax(bank('neuron-linear')), 10);
});

/* ------------------------------------ задачи от ИИ ------------------------------------ */
test('задачи от ИИ: верная принимается, ошибки формата, излом ReLU и неверные ответы модели отклоняются', () => {
  for (const key of ['fork', 'neuron-bce', 'layer-2x2', 'mlp-softmax', 'check-fork']) {
    const raw = G.rawOf(bank(key));
    const v = G.validate(raw, 'ru');
    assert.ok(v.ok, key + ': ' + JSON.stringify(v.errors));
    assert.equal(v.problem.source, 'ai');
  }
  const good = G.rawOf(bank('fork'));
  // ответы модели сверяются с расчётом тренажёра: f = xy + x² = 10, ∂f/∂x = 7, ∂f/∂y = 2
  assert.ok(G.validate(Object.assign({}, good, { answers: { out: 10, grad: [7, 2] } }), 'ru').ok);
  const bad = G.validate(Object.assign({}, good, { answers: { out: 10, grad: [4, 2] } }), 'ru');
  assert.ok(!bad.ok && bad.errors.some((e) => /4/.test(e) && /7/.test(e)), JSON.stringify(bad.errors));
  assert.ok(!G.validate({ kind: 'magic' }, 'ru').ok);
  const op = JSON.parse(JSON.stringify(good));
  op.graph.nodes[0].op = 'conv';
  assert.ok(!G.validate(op, 'ru').ok);
  const kink = { kind: 'graph', graph: { inputs: [{ name: 'x', value: 0 }], nodes: [{ name: 'r', op: 'relu', args: ['x'] }] } };
  const vk = G.validate(kink, 'en');
  assert.ok(!vk.ok && vk.errors.some((e) => /kink/.test(e)), JSON.stringify(vk.errors));
  // запрос к ИИ: системный промпт на языке страницы, в en/uz — без кириллицы; схема знает все форматы
  for (const L of LANGS) {
    const msgs = G.messagesFor(G.buildRequest(G.DEFAULT_ORDER, L), L);
    assert.equal(msgs[0].role, 'system');
    if (L !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(msgs[0].content), L);
  }
  assert.deepEqual(G.SCHEMA.properties.problems.items.properties.kind.enum.slice().sort(), KINDS.slice().sort());
});

/* ------------------------------------ рисунок ------------------------------------ */
test('рисунок: виды по формату, поверхность по двум входам, проигрыватель — только решённые шаги', () => {
  for (const p0 of G.bankProblems('ru')) {
    const p = Object.assign({}, p0, { st: null });
    const vs = V.viewsOf(p);
    assert.ok(vs.graph && vs['2d']);
    if (p.kind === 'layer') assert.equal(vs['3d'], false);
    if (p.kind === 'neuron' || p.kind === 'mlp') assert.equal(vs['3d'], true);
    if (vs['3d'] && (p.kind === 'graph' || p.kind === 'gradcheck')) {
      const two = V.pick3d(p);
      assert.equal(two.length, 2);
      assert.notEqual(two[0], two[1]);
      if (p.kind === 'gradcheck') assert.equal(two[0], p.check.param);
    }
    assert.deepEqual(V.stagesOf(p, 'guided', 'ru'), []);
    solveAll(p);
    const st = V.stagesOf(p, 'guided', 'ru');
    assert.deepEqual(st.map((s) => s.key), G.plan(p, 'guided', 'ru').map((s) => s.key));
    assert.ok(st.every((s) => s.dur > 0 && s.detail), p.key);
  }
  const ps = V.mlpParams(bank('mlp-relu'));
  assert.ok(ps.some((x) => x.key === 'W1_11') && ps.some((x) => x.key === 'b2_1' && x.j === -1));
});

test('сводка задачи: строки таблицы итога в TeX без NaN, на трёх языках', () => {
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      const p = Object.assign({}, p0, { st: null });
      solveAll(p, 'guided', L);
      const s = G.summary(p, L);
      if (p.kind === 'layer') continue; // у слоя итог — матрица на рисунке
      assert.ok(s && s.head && s.rows && s.rows.length, p.key);
      assert.ok(s.rows.every((r) => r.length === s.head.length), p.key);
      assert.ok(!/NaN|undefined/.test(JSON.stringify(s)), p.key + ' ' + L);
      assert.ok(G.labelOf(p));
    }
  }
});

/* ------------------------------------ программа и страницы ------------------------------------ */
test('программа курса: тренажёр под уроками 8.1–8.4, страницы трёх языков совпадают по структуре', () => {
  const tr = MC.course.trainer('backprop');
  assert.ok(tr);
  assert.equal(tr.lesson, '8.1');
  assert.deepEqual(tr.also, ['8.2', '8.3', '8.4']);
  for (const id of [tr.lesson, ...tr.also]) assert.ok(MC.course.lessons.some((l) => l.id === id && l.status === 'ready'), 'урок ' + id);
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && tr.i18n.summary[L] && !/[а-яё]/i.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/backprop/index.html', en: 'en/trainers/backprop/index.html', uz: 'uz/trainers/backprop/index.html' };
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('backprop', '', L), f);
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  }
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    rows: (html.match(/<tr>/g) || []).length,
    math: (html.match(/\$/g) || []).length,
    lang: /<html lang="(\w+)"/.exec(html)[1],
  });
  const ruHtml = read(files.ru);
  const ru = shape(ruHtml);
  assert.match(ruHtml, /data-scripts="\.\.\/\.\.\/assets\/js\/plot3d\.js,\.\.\/\.\.\/assets\/js\/calc\.js,\.\.\/\.\.\/lessons\/lesson_8_1\/backprop\.js,bank\.js,bp\.js,views\.js,app\.js"/);
  for (const L of ['en', 'uz']) {
    const html = read(files[L]);
    const s = shape(html);
    assert.equal(s.lang, L);
    assert.deepEqual(s.ids, ru.ids, L + ': id разделов');
    assert.equal(s.rows, ru.rows, L + ': строки таблиц');
    assert.equal(s.math, ru.math, L + ': формулы');
    assert.ok(!/[а-яё]/i.test(html), L + ': кириллица на странице');
    assert.match(html, /data-root="\.\.\/\.\.\/\.\.\/"/);
    assert.match(html, /trainers\/backprop\/app\.js"/);
  }
  const n = String(MC.bpBank.length);
  for (const f of Object.values(files)) assert.ok(read(f).includes(' ' + n + ' '), f + ': число задач набора — ' + n);
  for (const pre of ['', 'en/', 'uz/']) for (const l of ['8_1', '8_2', '8_3', '8_4']) assert.match(read(pre + 'lessons/lesson_' + l + '/index.html'), /href="\.\.\/\.\.\/trainers\/backprop\/index\.html"/, pre + l);
});

test('тексты тренажёра на трёх языках: те же ключи', () => {
  for (const tbl of ['STR', 'HINT', 'EXPL', 'HOWTO', 'VERR', 'SYSTEM']) {
    const T = G[tbl];
    assert.ok(T && T.ru && T.en && T.uz, tbl);
    if (typeof T.ru === 'object') for (const L of ['en', 'uz']) assert.deepEqual(Object.keys(T[L]).sort(), Object.keys(T.ru).sort(), tbl + ' ' + L);
  }
});
