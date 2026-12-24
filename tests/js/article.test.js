// Статья «Что по чему дифференцировать» (articles/what-by-what): запись в программе, три языка одной структуры,
// ядро MC.whatByWhat (производная по схеме = сумма по путям = разностная производная, обратный проход) и
// каждое число из текста статьи против расчёта. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['core.js', 'course.js']) require(path.join(ROOT, 'assets', 'js', f));
require(path.join(ROOT, 'articles', 'what-by-what', 'article.js'));
const MC = globalThis.MC;
const { course } = MC;
const W = MC.whatByWhat;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const LANGS = ['ru', 'en', 'uz'];
const pageOf = (a, L) => (L === 'ru' ? '' : L + '/') + 'articles/' + a.folder + '/index.html';
const attrs = (html, name) => Array.from(html.matchAll(new RegExp('\\s' + name + '="([^"]*)"', 'g')), (m) => m[1]).concat(Array.from(html.matchAll(new RegExp('\\s' + name + "='([^']*)'", 'g')), (m) => m[1]));
const quizzes = (html) => Array.from(html.matchAll(/<div class="quiz"[^>]*>\s*<script type="application\/json">([\s\S]*?)<\/script>/g), (m) => JSON.parse(m[1]));
const dollars = (html) => (html.replace(/<script[\s\S]*?<\/script>/g, '').match(/(?<!\\)\$/g) || []).length;

test('статьи: запись в программе, переводы, страницы на трёх языках', () => {
  assert.ok(course.articles.length >= 1);
  for (const a of course.articles) {
    assert.ok(course.byId(a.lesson), a.id + ': урок темы ' + a.lesson);
    for (const id of a.also || []) assert.ok(course.byId(id) && course.byId(id).status === 'ready', a.id + ': готовый урок ' + id);
    for (const id of [a.prev, a.next].filter(Boolean)) assert.ok((course.byId(id) && course.byId(id).status === 'ready') || (course.article(id) && id !== a.id), a.id + ': сосед ' + id);
    for (const k of ['title', 'short', 'subtitle', 'summary', 'objectives', 'keywords']) {
      for (const L of LANGS) assert.ok(a.i18n[k][L] && a.i18n[k][L].length, a.id + ': ' + k + ' ' + L);
    }
    for (const L of ['en', 'uz']) {
      assert.equal(a.i18n.objectives[L].length, a.i18n.objectives.ru.length, a.id + ': цели ' + L);
      a.i18n.objectives[L].forEach((o, i) => assert.equal((o.match(/\$/g) || []).length, (a.i18n.objectives.ru[i].match(/\$/g) || []).length, a.id + ': формулы цели ' + (i + 1) + ' ' + L));
      assert.ok(!/[А-Яа-яЁё]/.test(JSON.stringify([a.i18n.title[L], a.i18n.subtitle[L], a.i18n.summary[L], a.i18n.objectives[L]])), a.id + ': кириллица в переводе ' + L);
    }
    assert.equal(course.articleHref(a.id, '../', 'uz'), '../uz/articles/' + a.folder + '/index.html');
    const ru = read(pageOf(a, 'ru'));
    for (const L of LANGS) {
      const rel = pageOf(a, L);
      const html = read(rel);
      const depth = L === 'ru' ? '../../' : '../../../';
      assert.ok(html.includes('<html lang="' + L + '" data-article="' + a.id + '">'), rel + ': lang и data-article');
      assert.ok(html.includes('data-root="' + depth + '"'), rel + ': data-root');
      for (const s of ((/data-scripts="([^"]*)"/.exec(html) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean)) {
        assert.ok(fs.existsSync(path.join(ROOT, path.dirname(rel), s)), rel + ': нет скрипта ' + s);
      }
      assert.ok(/<section id="summary" class="unnumbered">/.test(html) && /<section id="quiz" class="unnumbered">/.test(html), rel + ': итоги и тест');
      for (const ref of attrs(html, 'href').filter((h) => h.startsWith('#'))) assert.ok(attrs(html, 'id').includes(ref.slice(1)), rel + ': ссылка ' + ref);
      for (const l of attrs(html, 'data-lesson')) assert.ok(course.byId(l), rel + ': урок ' + l);
      if (L === 'ru') continue;
      for (const k of ['id', 'class', 'data-widget', 'data-config', 'data-lesson', 'data-stars']) assert.deepEqual(attrs(html, k), attrs(ru, k), rel + ': ' + k);
      assert.equal(dollars(html), dollars(ru), rel + ': число $ (формулы)');
      const qa = quizzes(html);
      const qr = quizzes(ru);
      assert.equal(qa.length, qr.length, rel + ': тесты');
      qa.forEach((q, i) => q.forEach((x, j) => {
        assert.deepEqual(x.answer, qr[i][j].answer, rel + ': ответ вопроса ' + (j + 1));
        assert.equal(x.options.length, qr[i][j].options.length, rel + ': варианты вопроса ' + (j + 1));
      }));
      assert.ok(!/[А-Яа-яЁё]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), rel + ': кириллица в переводе');
    }
  }
});

const g = W.forward();
const bar = W.backward(g);

test('ядро: производная по схеме = сумма по путям = разностная производная (все 19 × 7 пар)', () => {
  const h = 1e-6;
  for (const T of W.IDS.filter((id) => W.BY[id].in)) {
    for (const B of W.IDS) {
      const d = W.deriv(T, B, g);
      // определение статьи: B сдвигаем, независимое держим, зависимое пересчитываем (промежуточную — «прикалываем»)
      const shift = (s) => (W.BY[B].in ? W.forward(null, { [B]: g[B] + s }) : W.forward({ [B]: g[B] + s }));
      const fd = B === T ? 1 : (shift(h)[T] - shift(-h)[T]) / (2 * h);
      assert.ok(Math.abs(d - fd) < 1e-8, T + ' по ' + B + ': ' + d + ' против ' + fd);
      if (!W.dependsOn(T, B) && T !== B) assert.equal(d, 0, T + ' по ' + B + ': нет пути — ноль');
    }
  }
});

test('ядро: обратный проход даёт накопленные ∂L/∂(величина); счёт пар и стрелок как в тексте', () => {
  for (const id of W.IDS) if (id !== 'L') assert.ok(Math.abs(bar[id] - W.deriv('L', id, g)) < 1e-15, 'накопленная ' + id);
  const pairs = W.pairs(g);
  const count = (k) => pairs.filter((p) => p.kind === k).length;
  assert.equal(pairs.length, 71);
  assert.equal(count('local') + count('localAcc'), 20);
  assert.deepEqual([count('local'), count('localAcc'), count('acc'), count('chain')], [18, 2, 16, 35]);
  const per = {};
  for (const p of pairs) per[p.T] = (per[p.T] || 0) + 1;
  assert.deepEqual(per, { z1: 5, a1: 6, z2: 5, a2: 6, z3: 15, a3: 16, L: 18 });
  assert.equal(W.paths('x1', 'L').length, 2);
  assert.equal(W.paths('w11', 'L')[0].length - 1, 5);
  assert.equal(W.paths('v1', 'L')[0].length - 1, 3);
  assert.equal(W.PARAMS.length, 9);
  // в каждом шаге рисунка 2 все потребители уже посчитаны
  const seen = new Set(['L']);
  for (const st of W.STAGES.slice(1)) {
    for (const id of st) for (const c of W.consumers(id)) assert.ok(seen.has(c), id + ': потребитель ' + c + ' ещё не посчитан');
    st.forEach((id) => seen.add(id));
  }
  assert.equal(seen.size, W.IDS.length);
});

test('числа текста статьи совпадают с расчётом на всех трёх языках', () => {
  const s = W.sig;
  const d = (T, B) => W.deriv(T, B, g);
  const L1 = (over) => W.forward(over).L;
  const theta = W.PARAMS.map((p) => bar[p]);
  const n2 = theta.reduce((a, x) => a + x * x, 0);
  const step = {};
  W.PARAMS.forEach((p, i) => (step[p] = g[p] - theta[i]));
  // [значение, знаков после запятой] — каждое должно встретиться в тексте, записанное по правилам языка
  const NUM = [
    [g.a1, 4], [g.a2, 4], [g.z3, 4], [g.a3, 4], [g.L, 4],
    [g.a3 - 1, 4], [1 - g.a3, 4], [g.a3 * (1 - g.a3), 4], [g.a1 * (1 - g.a1), 4], [g.a2 * (1 - g.a2), 4],
    [bar.z3, 4], [bar.a1, 4], [bar.a2, 4], [bar.z1, 4], [bar.v1, 4], [bar.v2, 4], [bar.w12, 4], [bar.w22, 4], [bar.x2, 4], [bar.x1, 5], [bar.x1, 4],
    [d('a3', 'v1'), 4], [d('z3', 'w11'), 4], [d('a3', 'z1'), 4], [d('z3', 'x1'), 4], [d('a2', 'w22'), 4],
    [bar.z1 * 0.1, 5], [bar.z2 * 0.4, 5], [bar.z1 * 0.3, 5],
    [L1(step), 4], [n2, 4], [g.L - L1(step), 4],
    [L1({ v1: 0.701 }), 7], [L1({ v1: 0.699 }), 7],
  ];
  assert.ok(Math.abs(bar.z2 - 0.008982) < 1e-6 && Math.abs(bar.y - (1 - g.a3)) < 1e-15);
  assert.ok(Math.abs((L1({ v1: 0.701 }) - L1({ v1: 0.699 })) / 0.002 - bar.v1) < 1e-6, 'разностная производная по v1');
  assert.ok(Math.abs(s(0.5) - g.a1) < 1e-15 && Math.abs(g.z1 - 0.5) < 1e-12 && Math.abs(g.z2 - 0.6) < 1e-12);
  for (const L of LANGS) {
    const html = read(pageOf(course.article('what-by-what'), L));
    const dec = L === 'en' ? '.' : '{,}';
    for (const [v, k] of NUM) {
      const abs = Math.abs(v).toFixed(k).replace('.', dec);
      assert.ok(html.includes(abs), L + ': в тексте нет ' + abs + ' (' + v + ')');
    }
    // шаг спуска: предсказанное и настоящее падение ошибки — в одном абзаце
    const fmt = (v) => Math.abs(v).toFixed(4).replace('.', dec);
    const para = (html.match(/<p>[^]*?<\/p>/g) || []).find((x) => x.includes(fmt(n2)) && x.includes(fmt(L1(step))));
    assert.ok(para && para.includes('$' + fmt(g.L - L1(step)) + '$'), L + ': падение ошибки после шага ' + fmt(g.L - L1(step)));
    // градиент по девяти параметрам — целиком, в порядке θ
    const sep = L === 'en' ? ',\\ ' : ';\\ ';
    const vec = '(' + theta.map((x) => x.toFixed(4).replace('.', dec)).join(sep) + ')';
    assert.ok(html.includes(vec), L + ': вектор градиента ' + vec);
  }
});

test('разворачивание формул (рисунок 2): стрелки из формул, путь ⇔ буква появляется при разворачивании', () => {
  const comp = W.IDS.filter((id) => W.BY[id].in);
  // в правой части формулы — ровно входы узла: стрелки схемы прочитаны из формул
  for (const T of comp) assert.deepEqual([...W.lettersAt(T, 1)].sort(), [...W.BY[T].in].sort(), T + ': правая часть = входящие стрелки');
  assert.equal(comp.reduce((s, T) => s + W.BY[T].in.length, 0), 20);
  for (const T of comp) {
    const u = W.unfold(T);
    assert.ok(u[u.length - 1].next.length === 0 && u.slice(0, -1).every((s) => s.next.length > 0), T + ': разворачивание кончается, когда остались заданные');
    for (const B of W.IDS) if (B !== T) assert.equal(W.appearsAt(T, B) >= 0, W.dependsOn(T, B), T + ' / ' + B + ': путь ⇔ буква появляется');
    // заданная нижняя — в последней строке ⇔ путь есть
    for (const B of W.IDS.filter((id) => !W.BY[id].in)) assert.equal(u[u.length - 1].letters.has(B), W.dependsOn(T, B), T + ' / ' + B + ': последняя строка');
  }
  assert.deepEqual(['z1', 'a1', 'z3', 'a3', 'L'].map((T) => W.unfold(T).length), [1, 2, 3, 4, 5]);
  assert.equal(W.unfold('a3')[3].letters.size, 11);
  assert.ok(!W.unfold('a3')[3].letters.has('a1') && W.appearsAt('a3', 'a1') === 1, 'a1 пропадает из последней строки, но путь есть');
  assert.deepEqual(['z1', 'a1', 'z2', 'a2', 'z3', 'a3', 'L'].map((T) => W.appearsAt(T, 'v1')), [-1, -1, -1, -1, 0, 1, 2]);
  assert.equal(W.expandTex('a3', 4), '\\sigma\\left(v_1 \\sigma\\left(w_{11} x_1 + w_{12} x_2 + b_1\\right) + v_2 \\sigma\\left(w_{21} x_1 + w_{22} x_2 + b_2\\right) + b_3\\right)');
  // числа раздела: z1 при v1 = 100 не меняется; производные по v1
  assert.equal(W.forward({ v1: 100 }).z1, g.z1);
  assert.ok(Math.abs(W.deriv('a3', 'v1', g) - g.a3 * (1 - g.a3) * g.a1) < 1e-15 && Math.abs(W.deriv('L', 'v1', g) - (g.a3 - 1) * g.a3 * (1 - g.a3) * g.a1) < 1e-15);
  for (const L of LANGS) {
    const html = read(pageOf(course.article('what-by-what'), L));
    assert.ok(html.includes('$5 + 1 + 5 + 1 + 5 + 1 + 2 = 20$') && html.includes('$5 + 10 = 15$'), L + ': счёт стрелок и участников z3');
    assert.ok(html.includes('data-widget="wbw-expand"') && html.includes('id="left-right"'), L + ': рисунок 2 и раздел «право-лево»');
  }
});
