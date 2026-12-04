// Тесты тренажёра «Цепное правило»: встроенный набор, проверка присланных ИИ примеров, проверка
// ответов ученика, текст запроса и страницы трёх языков. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/chain-rule/bank.js', 'trainers/chain-rule/trainer.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const T = MC.trainer.chainRule._pure;
const BANK = MC.trainerBank['chain-rule'];
const LANGS = ['ru', 'en', 'uz'];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const sample = () => ({
  level: 1, kind: 'derivative', title: 'Синус квадрата',
  fn: { name: 'f', args: ['x'], tex: '\\sin x^2', expr: 'sin(x^2)' }, wrt: 'x',
  vars: [{ name: 'x', min: -2, max: 2 }], point: [],
  answer: { tex: '2x\\cos x^2', expr: '2x cos(x^2)' },
  layers: [{ tex: 'y=\\sin u', dtex: "y'=\\cos u" }, { tex: 'u=x^2', dtex: "u'=2x" }],
  hints: ['Что здесь внешняя функция?'], solution: 'Решение…',
  mistakes: [{ expr: 'cos(x^2)', text: 'забыта внутренняя производная' }, { expr: '2x cos(x^2)', text: 'это же верный ответ' }],
});

test('встроенный набор: все примеры проходят проверку на трёх языках, уровни 1–3 представлены', () => {
  assert.ok(BANK.length >= 24);
  const keys = new Set();
  for (const b of BANK) {
    assert.ok(!keys.has(b.key), 'повтор ключа ' + b.key);
    keys.add(b.key);
    for (const L of LANGS) {
      const r = T.validate(b, L, { source: 'bank', id: 'b-' + b.key });
      assert.ok(r.ok, b.key + ' (' + L + '): ' + (r.errors || []).join('; '));
      assert.equal(r.problem.mistakes.length, (b.mistakes || []).length, b.key + ': все ошибки неверны и разбираются');
      assert.ok(r.problem.title && !/[а-яё]/i.test(L === 'ru' ? '' : r.problem.title), b.key + ': название ' + L);
    }
  }
  for (const lv of [1, 2, 3]) assert.ok(BANK.filter((b) => b.level === lv).length >= 6, 'уровень ' + lv);
  for (const L of LANGS) assert.equal(T.bankProblems(L).length, BANK.length);
});

test('встроенный набор: шаблонные подсказки и решение собираются на всех языках', () => {
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      assert.ok(T.hintsOf(p, L).length >= 1, p.key + ' ' + L + ': подсказки');
      assert.ok(T.templateSolution(p, L).length > 20, p.key + ' ' + L + ': решение');
      assert.ok(T.statement(p, L), p.key + ' ' + L + ': условие');
    }
  }
});

test('проверка примера от ИИ: верный проходит, «ошибка», совпадающая с ответом, отбрасывается', () => {
  const r = T.validate(sample(), 'ru', { id: 't1' });
  assert.ok(r.ok, (r.errors || []).join('; '));
  assert.equal(r.problem.mistakes.length, 1);
  assert.equal(r.problem.id, 't1');
});

test('проверка примера от ИИ: неверная производная, плохая формула, пустой отрезок, чужая переменная', () => {
  const wrong = sample();
  wrong.answer.expr = 'cos(x^2)';
  let r = T.validate(wrong, 'ru');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /x\s*=/.test(e)), r.errors.join('; '));

  const parse = sample();
  parse.fn.expr = 'sin(x^2';
  assert.equal(T.validate(parse, 'en').ok, false);

  const range = sample();
  range.vars = [{ name: 'x', min: 2, max: 1 }];
  assert.equal(T.validate(range, 'uz').ok, false);

  const wrt = sample();
  wrt.wrt = 'y';
  assert.equal(T.validate(wrt, 'ru').ok, false);
});

test('проверка примера «значение в точке»: точка из строки pi/4 и сверка значения', () => {
  const p = sample();
  p.kind = 'value';
  p.point = [{ name: 'x', value: 'pi/4', tex: '\\tfrac{\\pi}{4}' }];
  const r = T.validate(p, 'ru');
  assert.ok(r.ok, (r.errors || []).join('; '));
  const x = Math.PI / 4;
  assert.ok(Math.abs(r.problem.value - 2 * x * Math.cos(x * x)) < 1e-12);
  // ответ ученика — число
  assert.equal(T.checkAnswer(r.problem, 'x', 'ru').status, 'needNumber');
  assert.equal(T.checkAnswer(r.problem, String(r.problem.value), 'ru').status, 'correct');
  assert.equal(T.checkAnswer(r.problem, r.problem.value.toFixed(2).replace('.', ','), 'ru').status, 'approx');
  assert.equal(T.checkAnswer(r.problem, '5', 'ru').status, 'wrong');
});

test('ответ ученика: равносильные записи, типичная ошибка, знак, множитель, сама функция, ошибка разбора', () => {
  const p = T.validate(sample(), 'ru').problem;
  for (const ok of ['2x cos(x^2)', 'cos(x^2)*2*x', '2·x·cos(x²)', 'x(cos(x^2)+cos(x^2))']) assert.equal(T.checkAnswer(p, ok, 'ru').status, 'correct', ok);
  const m = T.checkAnswer(p, 'cos(x^2)', 'ru');
  assert.equal(m.status, 'wrong');
  assert.ok(m.mistake && /внутренняя/.test(m.mistake.text));
  assert.equal(T.checkAnswer(p, '-2x cos(x^2)', 'ru').hint, 'sign');
  assert.equal(T.checkAnswer(p, '4x cos(x^2)', 'ru').hint, 'const');
  assert.equal(T.checkAnswer(p, 'sin(x^2)', 'ru').hint, 'self');
  const bad = T.checkAnswer(p, '2x cos(x^2', 'ru');
  assert.equal(bad.status, 'parse');
  assert.ok(bad.message);
  assert.equal(T.checkAnswer(p, '', 'en').status, 'parse');
});

test('оценка за пример: звёзды убывают с подсказками и ошибками', () => {
  assert.equal(T.starsFor({ status: 'solved' }), 3);
  assert.equal(T.starsFor({ status: 'solved', hints: 1 }), 2);
  assert.equal(T.starsFor({ status: 'solved', wrong: 2, hints: 1, layers: true }), 1);
  assert.equal(T.starsFor({ status: 'revealed' }), 0);
  assert.equal(T.starsFor(null), 0);
});

test('текст запроса: уровень, количество, пожелания и недавние примеры; сообщения для модели', () => {
  for (const L of LANGS) {
    const req = T.buildRequest({ level: 3, count: 5, kinds: ['value'], topics: ['ml'], wishes: 'WISH-42' }, L, ['sin(x^2)']);
    assert.ok(req.includes('5'), L);
    assert.ok(req.includes('WISH-42'), L + ': пожелания');
    assert.ok(req.includes('sin(x^2)'), L + ': недавние примеры не повторять');
    if (L !== 'ru') assert.ok(!/[а-яё]/i.test(req.replace('WISH-42', '')), L + ': без кириллицы');
    const msgs = T.messagesFor(req, L);
    assert.equal(msgs[0].role, 'system');
    assert.equal(msgs[1].content, req);
    const rep = T.messagesFor(req, L, { previous: '{"problems":[]}', errors: ['ошибка'] });
    assert.equal(rep.length, 4);
    assert.equal(rep[2].role, 'assistant');
  }
  assert.ok(T.SCHEMA && T.SCHEMA.properties && T.SCHEMA.properties.problems);
});

test('разбор JSON ответа модели: голый, в блоке ```json и с текстом вокруг', () => {
  const obj = { problems: [{ a: 1 }] };
  assert.deepEqual(T.parseJson(JSON.stringify(obj)), obj);
  assert.deepEqual(T.parseJson('```json\n' + JSON.stringify(obj) + '\n```'), obj);
  assert.deepEqual(T.parseJson('Вот примеры: ' + JSON.stringify(obj) + ' — удачи!'), obj);
  assert.deepEqual(T.parseJson('[{"a":1}]'), { problems: [{ a: 1 }] });
  assert.throws(() => T.parseJson('не JSON'));
  assert.throws(() => T.parseJson('{"x":1}'));
});

test('контекст наставника: пример, эталон, состояние и черновик ученика', () => {
  const p = T.validate(sample(), 'ru', { id: 'c1' }).problem;
  p.st = { status: 'wrong', attempts: 2, hints: 1, draft: 'u = x^2 …', last: { input: 'cos(x^2)', ok: false } };
  const txt = T.contextText([p], 'c1', 'ru');
  for (const s of ['\\sin x^2', '2x\\cos x^2', '`cos(x^2)`', 'u = x^2', 'забыта внутренняя']) assert.ok(txt.includes(s), s);
  assert.ok(T.contextText([p], 'нет', 'ru'));
});

test('тексты тренажёра на трёх языках: те же ключи', () => {
  const keys = (o) => Object.keys(o).sort();
  for (const L of ['en', 'uz']) {
    assert.deepEqual(keys(T.STR[L]), keys(T.STR.ru), L + ': STR');
    assert.deepEqual(keys(T.MISTAKES[L]), keys(T.MISTAKES.ru), L + ': MISTAKES');
    assert.ok(T.SYSTEM[L] && !/[а-яё]/i.test(T.SYSTEM[L]), L + ': системный промпт без кириллицы');
  }
});

test('программа курса: тренажёр зарегистрирован, страницы трёх языков есть и совпадают по структуре', () => {
  const tr = MC.course.trainer('chain-rule');
  assert.ok(tr);
  assert.ok(MC.course.lessons.some((l) => l.id === tr.lesson), 'урок ' + tr.lesson);
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && tr.i18n.summary[L], L);
  const files = { ru: 'trainers/chain-rule/index.html', en: 'en/trainers/chain-rule/index.html', uz: 'uz/trainers/chain-rule/index.html' };
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('chain-rule', '', L), f);
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  }
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    rows: (html.match(/<tr>/g) || []).length,
    math: (html.match(/\$/g) || []).length,
    lang: /<html lang="(\w+)"/.exec(html)[1],
  });
  const ru = shape(read(files.ru));
  for (const L of ['en', 'uz']) {
    const html = read(files[L]);
    const s = shape(html);
    assert.equal(s.lang, L);
    assert.deepEqual(s.ids, ru.ids, L + ': id разделов');
    assert.equal(s.rows, ru.rows, L + ': строки таблиц');
    assert.equal(s.math, ru.math, L + ': формулы');
    assert.ok(!/[а-яё]/i.test(html), L + ': кириллица на странице');
    assert.match(html, /data-root="\.\.\/\.\.\/\.\.\/"/);
    assert.match(html, /data-scripts="\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/bank\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/trainer\.js"/);
  }
  const n = String(BANK.length);
  for (const f of Object.values(files)) assert.ok(read(f).includes(' ' + n + ' '), f + ': число примеров набора — ' + n);
});
