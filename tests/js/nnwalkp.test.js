// Тесты «Разбора по шагам» задачи тренажёра «Нейронная сеть» (trainers/neural-net/walkp.js): число шагов задаёт сеть,
// шаги ссылаются на настоящие шаги ленты, числа разбора — числа движка Dense, три языка одной формы, страницы подключают модуль.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js', 'trainers/neural-net/dense.js', 'trainers/neural-net/bank.js', 'trainers/neural-net/nn.js', 'trainers/neural-net/walkp.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const WP = MC.nnWalkP;
const A = MC.nnArch.dense;
const G = MC.nnTrainer._pure;
const LANGS = ['ru', 'en', 'uz'];
const dense = (lang) => G.bankProblems(lang).filter((p) => p.kind === 'dense');
/** Сколько шагов должно быть: условие, по нейрону вперёд (+ softmax слоя), ошибка, δ выхода, градиенты по нейрону, δ скрытых по нейрону, по слою обновлений, проверка. */
function expected(s) {
  const Ln = s.sizes.length - 1;
  const neurons = s.sizes.slice(1).reduce((a, n) => a + n, 0);
  const hidden = s.sizes.slice(1, Ln).reduce((a, n) => a + n, 0);
  const soft = s.acts.filter((a) => a === 'softmax').length;
  return 1 + neurons + soft + 1 + 1 + neurons + hidden + Ln + 1;
}

test('число шагов разбора задаёт сеть задачи; 2–2–1 — 14 шагов', () => {
  const ps = dense('ru');
  assert.ok(ps.length >= 10);
  for (const p of ps) {
    const U = Math.max(1, G.updatesOf(p));
    for (let t = 0; t < U; t++) {
      const W = WP.walkOf(p, 'ru', t, G.KIT);
      assert.equal(W.count, expected(p.dense), p.key);
      assert.equal(W.steps.length, W.count);
      W.steps.forEach((x, k) => { assert.equal(x.n, k + 1); assert.equal(x.of, W.count); });
    }
  }
  assert.equal(WP.walkOf(ps.find((p) => p.key === 'nn-sig-221-walk'), 'ru', 0, G.KIT).count, 14);
});

test('шаги разбора ссылаются на шаги ленты задачи, порядок фаз — вперёд, назад, обновление, проверка', () => {
  const ORDER = { given: 0, fw: 1, bw: 2, up: 3, check: 4 };
  for (const p of dense('ru')) {
    const U = Math.max(1, G.updatesOf(p));
    const D = G.data(p);
    const keys = new Set(D.steps.map((s) => s.key));
    for (let t = 0; t < U; t++) {
      const W = WP.walkOf(p, 'ru', t, G.KIT);
      let last = 0;
      for (const x of W.steps) {
        assert.ok(ORDER[x.phase] >= last, p.key + ' ' + x.id + ': порядок фаз');
        last = ORDER[x.phase];
        assert.ok(x.tex.length > 0, p.key + ' ' + x.id);
        // шаги условия задачи есть в ленте; обновление и проверка последней итерации бывают сверх условия
        for (const k of x.keys) if (A.condKeys(p.dense).has(k)) assert.ok(keys.has(k), p.key + ': нет шага ленты ' + k);
      }
    }
  }
});

test('числа разбора — числа движка: итоговые значения и таблица параметров', () => {
  for (const p of dense('en')) {
    const s = p.dense;
    const it = A.run(s, 1);
    const W = WP.walkOf(p, 'en', 0, G.KIT);
    const fmt = (x) => G.KIT.ntex(x, 'en', x && Math.abs(x) < 0.01 ? Math.max(4, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : 4);
    let k = 0;
    for (let l = Ln(s); l >= 1; l--) {
      it[0].net.W[l - 1].forEach((row, i) => row.forEach((w, j) => {
        const r = W.table[k++];
        assert.equal(r.was, w);
        assert.ok(Math.abs(r.g - it[0].bw.dW[l - 1][i][j]) < 1e-12);
        assert.ok(Math.abs(r.now - it[1].net.W[l - 1][i][j]) < 1e-12);
        assert.ok(Math.abs(r.now - (w - s.eta * r.g)) < 1e-12, p.key + ': θ₁ = θ₀ − η g');
      }));
      it[0].net.b[l - 1].forEach((b, i) => { const r = W.table[k++]; assert.ok(Math.abs(r.now - it[1].net.b[l - 1][i]) < 1e-12); });
    }
    assert.equal(k, W.table.length);
    assert.ok(Math.abs(W.L0 - it[0].L) < 1e-12 && Math.abs(W.L1 - it[1].L) < 1e-12);
    const fwl = W.steps.filter((x) => x.id.startsWith('fw-'));
    for (const x of fwl) {
      const [, l, i] = x.id.split('-').map(Number);
      const last = x.tex[x.tex.length - 1];
      const a = it[0].fw.a[l][i - 1];
      const z = it[0].fw.z[l][i - 1];
      assert.ok(last.endsWith('= ' + fmt(s.acts[l - 1] === 'id' || s.acts[l - 1] === 'softmax' ? z : a)), p.key + ' ' + x.id + ': ' + last);
    }
    const loss = W.steps.find((x) => x.id === 'loss');
    assert.ok(loss.tex[loss.tex.length - 1].endsWith('= ' + fmt(it[0].L)), p.key + ': L');
  }
  function Ln(s) { return s.sizes.length - 1; }
});

test('три языка одной формы, в en и uz нет кириллицы, нигде нет undefined и NaN', () => {
  const by = {};
  for (const L of LANGS) by[L] = dense(L);
  by.ru.forEach((p, k) => {
    const W = LANGS.map((L) => WP.walkOf(by[L][k], L, 0, G.KIT));
    W.forEach((w, j) => {
      assert.equal(w.count, W[0].count);
      w.steps.forEach((x, i) => {
        const y = W[0].steps[i];
        assert.equal(x.id, y.id);
        assert.equal(x.tex.length, y.tex.length);
        assert.equal(x.qa.length, y.qa.length);
        assert.equal(x.round.length, y.round.length);
        const str = JSON.stringify([x.title, x.text, x.tex, x.qa, x.round]);
        assert.ok(!/undefined|NaN/.test(str), LANGS[j] + ' ' + p.key + ' ' + x.id);
        if (LANGS[j] !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(str), LANGS[j] + ' ' + p.key + ' ' + x.id + ': кириллица');
        if (LANGS[j] === 'en') assert.ok(!/\{,\}/.test(str), 'en: десятичная точка');
        for (const t of [...x.text, ...x.round]) assert.equal((t.match(/\$/g) || []).length % 2, 0, 'парные $');
      });
    });
  });
  for (const L of LANGS) {
    const X = WP.TX[L];
    for (const k of Object.keys(WP.TX.ru)) assert.ok(k in X, L + ': ' + k);
    for (const k of Object.keys(WP.TX.ru.q)) assert.equal(X.q[k].length, 2, L + ': вопрос ' + k);
  }
  assert.equal(WP.TX.ru.count(14), 'Разбор из 14 шагов');
  assert.equal(WP.TX.ru.count(21), 'Разбор из 21 шага');
});

test('страницы трёх языков подключают walkp.js до custom.js, custom.js ставит разбор в карточку задачи', () => {
  for (const f of ['trainers/neural-net/index.html', 'en/trainers/neural-net/index.html', 'uz/trainers/neural-net/index.html']) {
    const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const a = h.indexOf('walkp.js');
    assert.ok(a > 0 && a < h.indexOf('custom.js'), f);
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'trainers/neural-net/custom.js'), 'utf8'), /MC\.nnWalkP\.mount\(p, ctx\)/);
});
