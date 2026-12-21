// Тесты «Разбора вручную» тренажёра «Нейронная сеть» (trainers/neural-net/walk.js): варианты разбора и число шагов,
// числа разбора против движка Dense, каждое равенство «в тетради» (из округлённых чисел) против точного значения —
// расхождения в последнем знаке только там, где у шага есть пометка «Округление», шаги на трёх языках одной формы,
// схема сети на каждом шаге, страницы трёх языков.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js', 'trainers/neural-net/dense.js', 'trainers/neural-net/bank.js', 'trainers/neural-net/nn.js', 'trainers/neural-net/walk.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const WK = MC.nnWalk;
const A = MC.nnArch.dense;
const G = MC.nnTrainer._pure;
const LANGS = ['ru', 'en', 'uz'];
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const r4 = (v) => Math.round(v * 1e4) / 1e4;

test('варианты разбора: число шагов совпадает с заявленным, у каждого — задача набора с той же сетью', () => {
  assert.ok(WK.VARIANTS.length >= 1);
  const ids = new Set();
  for (const V of WK.VARIANTS) {
    assert.ok(!ids.has(V.id), 'повтор id ' + V.id);
    ids.add(V.id);
    assert.equal(V.steps.length, V.count, V.id + ': число шагов');
    for (const L of LANGS) assert.ok(V.about[L], V.id + ' ' + L);
    const p = MC.nnBank.find((x) => x.key === V.bank);
    assert.ok(p, V.id + ': нет задачи ' + V.bank);
    const d = p.dense;
    const n = V.net;
    assert.deepEqual(d.sizes, [2, 2, 1]);
    assert.deepEqual(d.acts, ['sig', 'sig']);
    assert.equal(d.loss, 'mse');
    assert.deepEqual(d.x, [n.x1, n.x2]);
    assert.deepEqual(d.y, [n.y]);
    assert.deepEqual(d.W, [[[n.w11, n.w12], [n.w21, n.w22]], [[n.v1, n.v2]]]);
    assert.deepEqual(d.b, [[n.b1, n.b2], [n.b3]]);
    assert.equal(d.eta, n.eta);
  }
  assert.equal(WK.variant('s20').count, 20);
  assert.equal(WK.variant('s10').count, 10);
  assert.equal(WK.VARIANTS[0].id, 's20', 'вариант по умолчанию — подробный');
});

test('числа разбора совпадают с движком Dense (прямой проход, δ, градиенты, новые веса, проверка)', () => {
  for (const V of WK.VARIANTS) {
    const M = WK.model(V.net);
    const p = MC.nnBank.find((x) => x.key === V.bank);
    const it = A.run(p.dense, 1);
    const [f0, f1] = [it[0], it[1]];
    const close = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-12, what + ': ' + a + ' ≠ ' + b);
    close(M.z1, f0.fw.z[1][0], 'z1');
    close(M.a1, f0.fw.a[1][0], 'a1');
    close(M.z2, f0.fw.z[1][1], 'z2');
    close(M.a2, f0.fw.a[1][1], 'a2');
    close(M.z3, f0.fw.z[2][0], 'z3');
    close(M.a3, f0.fw.a[2][0], 'a3');
    close(M.L, f0.L, 'L');
    close(M.d3, f0.bw.delta[2][0], 'δ3');
    close(M.d1, f0.bw.delta[1][0], 'δ1');
    close(M.d2, f0.bw.delta[1][1], 'δ2');
    const dW = f0.bw.dW;
    const db = f0.bw.db;
    const g = { w11: dW[0][0][0], w12: dW[0][0][1], w21: dW[0][1][0], w22: dW[0][1][1], b1: db[0][0], b2: db[0][1], v1: dW[1][0][0], v2: dW[1][0][1], b3: db[1][0] };
    for (const k of WK.PARAMS) close(M.g[k], g[k], '∂L/∂' + k);
    const W1 = f1.net.W;
    const b1 = f1.net.b;
    const nw = { w11: W1[0][0][0], w12: W1[0][0][1], w21: W1[0][1][0], w22: W1[0][1][1], b1: b1[0][0], b2: b1[0][1], v1: W1[1][0][0], v2: W1[1][0][1], b3: b1[1][0] };
    for (const k of WK.PARAMS) close(M.NW[k], nw[k], 'новый ' + k);
    close(M.Ln, f1.L, 'L после шага');
    assert.ok(M.Ln < M.L, 'ошибка упала');
    // проверки сдвигом — разностное отношение близко к производной
    assert.ok(Math.abs((M.Lz3 - M.L) / M.h - M.d3) < 1e-4, 'сдвиг z3');
    assert.ok(Math.abs((M.Lz2 - M.L) / M.h - M.d2) < 1e-4, 'сдвиг z2');
  }
});

test('выкладки «как в тетради»: из округлённых чисел выходит то же, что точно, или у шага есть пометка «Округление»', () => {
  for (const V of WK.VARIANTS) {
  const M = WK.model(V.net);
  const n = M.n;
  const R = (k) => r4(M[k]);
  // [что, как считают в тетради из уже записанных (округлённых) чисел, точное значение]
  const rows = [
    ['a1', 1 / (1 + r4(M.e1)), M.a1], ['a2', 1 / (1 + r4(M.e2)), M.a2],
    ['z3', n.v1 * R('a1') + n.v2 * R('a2') + n.b3, M.z3], ['a3', 1 / (1 + r4(Math.exp(-r4(M.z3)))), M.a3],
    ['u', R('a3') - n.y, M.u], ['u2', R('u') ** 2, M.u2], ['L', 0.5 * r4(R('u') ** 2), M.L],
    ['om3', 1 - R('a3'), M.om3], ['s3', R('a3') * r4(1 - R('a3')), M.s3], ['d3', R('u') * R('s3'), M.d3],
    ['gv1', R('d3') * R('a1'), M.g.v1], ['gv2', R('d3') * R('a2'), M.g.v2], ['gb3', R('d3'), M.g.b3],
    ['ga1', R('d3') * n.v1, M.ga1], ['ga2', R('d3') * n.v2, M.ga2],
    ['s1', R('a1') * r4(1 - R('a1')), M.s1], ['s2', R('a2') * r4(1 - R('a2')), M.s2],
    ['d1', R('d3') * n.v1 * R('s1'), M.d1], ['d2', R('d3') * n.v2 * R('s2'), M.d2],
    ['gw11', R('d1') * n.x1, M.g.w11], ['gw12', R('d1') * n.x2, M.g.w12], ['gb1', R('d1'), M.g.b1],
    ['gw21', R('d2') * n.x1, M.g.w21], ['gw22', R('d2') * n.x2, M.g.w22], ['gb2', R('d2'), M.g.b2],
  ];
  WK.PARAMS.forEach((k) => rows.push(['n' + k, n[k] - n.eta * r4(M.g[k]), M.NW[k]]));
  // проверка новыми весами — из записанных новых весов
  const NW = {};
  WK.PARAMS.forEach((k) => (NW[k] = r4(M.NW[k])));
  const F = WK.forward(n, NW);
  const z1n = NW.w11 * n.x1 + NW.w12 * n.x2 + NW.b1;
  const z2n = NW.w21 * n.x1 + NW.w22 * n.x2 + NW.b2;
  const a1n = r4(1 / (1 + Math.exp(-z1n)));
  const a2n = r4(1 / (1 + Math.exp(-z2n)));
  const z3n = NW.v1 * a1n + NW.v2 * a2n + NW.b3;
  const a3n = r4(1 / (1 + Math.exp(-z3n)));
  rows.push(['z1n', z1n, M.F2.z1], ['z2n', z2n, M.F2.z2], ['z3n', z3n, M.F2.z3], ['a3n', a3n, M.F2.a3], ['Ln', 0.5 * r4((a3n - n.y) ** 2), M.Ln]);
  assert.ok(Math.abs(F.L - M.Ln) < 1e-5);
  const flagged = new Set();
  V.steps.forEach((s) => (s.round || []).forEach((k) => flagged.add(k)));
  const drift = [];
  const skip = V.skip || []; // строки выкладок, которых в варианте нет
  for (const [k, book, exact] of rows) {
    if (skip.includes(k)) continue;
    const ok = WK.r4h(book) === r4(exact);
    if (!ok) drift.push(k);
  }
  assert.deepEqual(drift.sort(), [...flagged].filter((k) => rows.some((r) => r[0] === k)).sort(), V.id + ': расхождения последнего знака без пометки или пометка без расхождения');
  for (const k of flagged) {
    const R0 = WK.ROUND[k];
    assert.ok(R0, 'нет описания пометки ' + k);
    assert.ok(rows.some((r) => r[0] === k), V.id + ': пометка ' + k + ' не сверяется со строкой выкладок');
    assert.notEqual(WK.r4h(R0.from(M)), r4(R0.exact(M)), V.id + ' ' + k + ': пометка о расхождении, которого нет');
    for (const L of LANGS) assert.ok(R0.how[L], k + ' ' + L);
  }
  }
});

test('вариант «сначала сам»: у каждого шага задание буквами без чисел решения, условие — в первом шаге', () => {
  const self = WK.VARIANTS.filter((V) => V.self);
  assert.ok(self.length >= 1);
  for (const V of self) {
    const M = WK.model(V.net);
    for (const L of LANGS) {
      const st = WK.build(V.id, L);
      st.forEach((s) => {
        assert.ok(s.task.length >= 1, V.id + ' ' + L + ' ' + s.n + ': нет задания');
        // в задании нет дробных чисел — ответ не подсказан
        assert.ok(!/\d(\{,\}|\.)\d/.test(s.task.join(' ')), V.id + ' ' + L + ' ' + s.n + ': число в задании');
        assert.ok(s.tex.length >= 1);
      });
      assert.ok(st[0].given.length >= 1, 'условие в первом шаге');
      assert.ok(st.slice(1).every((s) => !s.given.length));
      // решение последнего шага сравнивает новую ошибку со старой
      const last = st[st.length - 1].tex.join(' ');
      assert.ok(last.includes(WK.numTex(M.Ln, 4, L)) && last.includes(WK.numTex(M.L, 4, L)), L);
    }
    // ответы шагов — числа движка: δ₃, градиенты, новые веса
    const ru = WK.build(V.id, 'ru');
    const all = ru.map((s) => s.tex.join(' ')).join(' ');
    for (const v of [M.a1, M.a2, M.a3, M.L, M.d3, M.d1, M.g.v1, M.g.v2, M.g.w12, M.NW.v1, M.NW.w22, M.NW.b2, M.F2.a3, M.Ln]) assert.ok(all.includes(WK.numTex(v, 4, 'ru')), 'нет числа ' + v);
  }
  // у варианта без «сначала сам» заданий нет — решения видны сразу
  assert.ok(WK.build('s20', 'ru').every((s) => !s.task.length && !s.given.length));
});

test('шаги на трёх языках: одна форма, числа по правилам языка, без пустых мест', () => {
  for (const V of WK.VARIANTS) {
    const ru = WK.build(V.id, 'ru');
    assert.equal(ru.length, V.count);
    assert.deepEqual([...new Set(ru.map((s) => s.phase))].filter((p) => !['given', 'fw', 'bw', 'up', 'check'].includes(p)), []);
    for (const L of LANGS) {
      const st = WK.build(V.id, L);
      assert.equal(st.length, ru.length, L);
      st.forEach((s, k) => {
        const r = ru[k];
        assert.equal(s.n, k + 1);
        assert.equal(s.phase, r.phase, L + ' ' + s.n);
        assert.equal(s.tex.length, r.tex.length, L + ' ' + s.n + ': формулы');
        assert.equal(s.text.length, r.text.length, L + ' ' + s.n + ': абзацы');
        assert.equal(s.qa.length, r.qa.length, L + ' ' + s.n + ': вопросы');
        assert.equal(s.round.length, r.round.length, L + ' ' + s.n + ': пометки');
        assert.equal(s.given.length, r.given.length, L + ' ' + s.n + ': условие');
        assert.equal(s.task.length, r.task.length, L + ' ' + s.n + ': задание');
        s.qa.forEach((q, j) => assert.equal(q.a.length, r.qa[j].a.length, L + ' ' + s.n + ' вопрос ' + (j + 1)));
        const all = JSON.stringify([s.title, s.given, s.task, s.tex, s.text, s.round, s.qa]);
        assert.ok(!/undefined|NaN|null/.test(all), L + ' ' + s.n + ': пустое место');
        assert.ok(s.title.trim(), L + ' ' + s.n + ': заголовок');
        if (L !== 'ru') {
          const cyr = all.match(/[а-яё]+/gi);
          assert.ok(!cyr, L + ' ' + s.n + ': кириллица ' + (cyr || []).slice(0, 3));
        }
        // ru/uz — десятичная запятая, en — точка
        if (L === 'en') assert.ok(!/\d\{,\}\d/.test(all), 'en ' + s.n + ': запятая');
        else assert.ok(!/\d\.\d{2,}/.test(JSON.stringify([s.given, s.task, s.tex, s.text])), L + ' ' + s.n + ': точка в числе');
        // $ в тексте парные
        [s.title, ...s.text, ...s.round, ...s.qa.flatMap((q) => [q.q, ...q.a.filter((a) => typeof a === 'string')])].forEach((t) =>
          assert.equal((t.match(/\$/g) || []).length % 2, 0, L + ' ' + s.n + ': непарный $ в «' + t.slice(0, 40) + '»'));
      });
    }
    // в последнем шаге — новая ошибка, в первом — условие
    const M = WK.model(V.net);
    assert.ok(ru[V.count - 1].tex.join(' ').includes(WK.numTex(M.Ln, 4, 'ru')));
    assert.ok(ru[0].given.concat(ru[0].tex).join(' ').includes('y = 1'));
  }
});

test('схема сети: на каждом шаге — что выделено и подписи существуют', () => {
  const EDGE = ['w11', 'w12', 'w21', 'w22', 'v1', 'v2'];
  const NODE = ['h1', 'h2', 'o', 'L'];
  for (const V of WK.VARIANTS) {
    V.steps.forEach((s, k) => {
      const net = s.net || {};
      const hl = net.hl || {};
      (hl.e || []).forEach((e) => assert.ok(EDGE.includes(e), V.id + ' ' + (k + 1) + ': ребро ' + e));
      (hl.n || []).forEach((x) => assert.ok(NODE.includes(x), V.id + ' ' + (k + 1) + ': нейрон ' + x));
      [...(net.g || []), ...(net.n || [])].forEach((p) => assert.ok(WK.PARAMS.includes(p), V.id + ' ' + (k + 1) + ': параметр ' + p));
      if (hl.c) assert.ok(['given', 'fw', 'bw', 'up', 're'].includes(hl.c));
    });
    // по ходу разбора уже посчитанное не пропадает
    let a = 0;
    let g = 0;
    V.steps.forEach((s) => {
      const net = s.net || {};
      if (net.re) return;
      assert.ok((net.a || []).length >= a);
      assert.ok((net.g || []).length >= g);
      a = (net.a || []).length;
      g = (net.g || []).length;
    });
  }
});

test('тексты интерфейса и страницы трёх языков', () => {
  for (const L of ['en', 'uz']) {
    assert.deepEqual(Object.keys(WK.UI[L]).sort(), Object.keys(WK.UI.ru).sort(), 'UI ' + L);
    assert.deepEqual(Object.keys(WK.W[L]).sort(), Object.keys(WK.W.ru).sort(), 'W ' + L);
    assert.ok(!/[а-яё]/i.test(JSON.stringify(WK.UI[L], (k, v) => (typeof v === 'function' ? String(v) : v))), L + ': кириллица в UI');
  }
  for (const L of LANGS) assert.match(WK.UI[L].count(20), /20/);
  const files = { ru: 'trainers/neural-net/index.html', en: 'en/trainers/neural-net/index.html', uz: 'uz/trainers/neural-net/index.html' };
  for (const [L, f] of Object.entries(files)) {
    const html = read(f);
    assert.match(html, /<section id="walk">/, f);
    assert.match(html, /<div id="nn-walk"><\/div>/, f);
    assert.match(html, /wbw\.js,(\.\.\/\.\.\/\.\.\/trainers\/neural-net\/)?walk\.js,/, f + ': скрипт walk.js');
    assert.match(html, /20/, f);
    assert.match(html, /\b10\b/, f);
    assert.ok(html.includes(WK.UI[L].show), f + ': название кнопки «' + WK.UI[L].show + '»');
  }
  // «Решать эту сеть»: задача набора открывается ссылкой #share=…
  for (const L of LANGS) for (const V of WK.VARIANTS) {
    const p = G.bankProblems(L).find((x) => x.key === V.bank);
    assert.ok(p, L + ' ' + V.bank);
    const d = G.decodeShare(G.encodeShare([p], 'train'), L);
    assert.equal(d.problems.length, 1);
    assert.equal(d.problems[0].key, V.bank);
  }
});
