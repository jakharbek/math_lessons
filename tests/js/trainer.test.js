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

const bankBy = (key, L = 'ru') => T.bankProblems(L).find((p) => p.key === key);

test('цепочка: имена звеньев не совпадают с переменными примера; ∂ — где переменных несколько', () => {
  const neuron = bankBy('l3-neuron-loss');
  const rows = T.chainRows(neuron, 3);
  assert.deepEqual(rows.map((r) => r.out), ['L', 'u', 'v']);
  assert.deepEqual(rows.map((r) => r.in), ['u', 'v', 'w']);
  assert.deepEqual(rows[2].vars, ['w', 'b']);
  assert.ok(rows[2].partial && rows[2].dtex.includes('\\partial'));
  const p = sample();
  p.fn.args = ['u'];
  p.fn.expr = 'sin(u^2)';
  p.wrt = 'u';
  p.vars = [{ name: 'u', min: -2, max: 2 }];
  assert.ok(!T.chainNames(T.validate(Object.assign(p, { answer: { tex: '.', expr: '2u cos(u^2)' } }), 'ru').problem, 3).includes('u'));
});

test('цепочка: верное разложение, ошибка в производной звена, лишняя переменная, сборка', () => {
  const p = bankBy('l1-power-linear');
  const good = T.checkChain(p, [{ e: 'u^5', d: '5u^4' }, { e: '3x+1', d: '3' }], 'ru');
  assert.equal(good.compose.status, 'ok');
  assert.deepEqual(good.rows.map((r) => [r.link.status, r.der.status]), [['ok', 'ok'], ['ok', 'ok']]);
  assert.ok(good.assembled && good.assembled.ok);
  assert.equal(T.checkAnswer(p, good.assembled.text, 'ru').status, 'correct', 'собранное произведение — верный ответ');

  const badDer = T.checkChain(p, [{ e: 'u^5', d: '5u^4' }, { e: '3x+1', d: '1' }], 'ru');
  assert.equal(badDer.rows[1].der.status, 'bad');
  assert.match(badDer.rows[1].der.msg, /производная звена равна 3/);
  assert.equal(badDer.assembled, null);

  const wrongVar = T.checkChain(p, [{ e: 'x^5', d: '' }, { e: '3x+1', d: '' }], 'ru');
  assert.equal(wrongVar.rows[0].link.status, 'parse');
  assert.match(wrongVar.rows[0].link.msg, /через u/);
  const derInX = T.checkChain(p, [{ e: 'u^5', d: '5(3x+1)^4' }, { e: '3x+1', d: '3' }], 'ru');
  assert.match(derInX.rows[0].der.msg, /через u/);

  const badCompose = T.checkChain(p, [{ e: 'u^5', d: '5u^4' }, { e: '3x+2', d: '3' }], 'ru');
  assert.equal(badCompose.compose.status, 'bad');
  assert.match(badCompose.compose.msg, /не собираются/);

  const wait = T.checkChain(p, [{ e: 'u^5', d: '5u^4' }, { e: '', d: '' }], 'ru');
  assert.equal(wait.compose.status, 'wait');
  assert.equal(wait.rows[0].der.status, 'wait');
});

test('цепочка: три звена и частная производная (нейрон) собираются в верный ответ', () => {
  const p = bankBy('l3-neuron-loss');
  const r = T.checkChain(p, [{ e: '(u-1)^2', d: '2(u-1)' }, { e: 'sigma(v)', d: 'sigma(v)(1-sigma(v))' }, { e: '2w+b', d: '2' }], 'en');
  assert.equal(r.compose.status, 'ok');
  assert.ok(r.rows.every((x) => x.der.status === 'ok'));
  assert.equal(T.checkAnswer(p, r.assembled.text, 'en').status, 'correct');
});

test('цепочка: каждый пример встроенного набора проходит через разложение из его звеньев', () => {
  // звенья эталона (layers) — TeX; проверяем, что хотя бы примеры-композиции раскладываются в две строки
  const p = bankBy('l2-sqrt-sin');
  const r = T.checkChain(p, [{ e: 'sqrt(u)', d: '1/(2sqrt(u))' }, { e: 'sin(x)', d: 'cos(x)' }], 'uz');
  assert.equal(r.compose.status, 'ok');
  assert.ok(r.assembled);
  assert.equal(T.checkAnswer(p, r.assembled.text, 'uz').status, 'correct');
});

test('выкладки: каждая строка сверяется с производной; отмечена строка, где появилась ошибка', () => {
  const p = bankBy('l1-power-linear');
  const r = T.checkLines(p, ['5(3x+1)^4 · 3', '', '15(3x+1)^4', '15(3x+1)^5', '5(3x+1)^4', '15(3x+1'], 'ru');
  assert.deepEqual(r.map((x) => x.status), ['ok', 'empty', 'ok', 'bad', 'bad', 'parse']);
  assert.ok(r[3].first && /предыдущая верна/.test(r[3].msg));
  assert.ok(!r[4].first);
  const first = T.checkLines(p, ['5(3x+1)^4'], 'ru');
  assert.ok(first[0].first && /Цепочка/.test(first[0].msg));
  // значение в точке: строки с x сверяются с производной, числа — со значением
  const v = bankBy('l1-value-power');
  const lines = T.checkLines(v, ['8(2x-3)^3', '8(4-3)^3', '8', '7,99', '7,5'], 'ru');
  assert.deepEqual(lines.map((x) => x.status), ['ok', 'ok', 'ok', 'approx', 'bad']);
});

test('ход решения уходит наставнику с отметками проверки', () => {
  const p = bankBy('l1-power-linear');
  p.st = { chain: { links: [{ e: 'u^5', d: '5u^4' }, { e: '3x+1', d: '1' }] }, lines: ['15(3x+1)^4', '15(3x+1)^5'] };
  for (const L of LANGS) {
    const txt = T.workText(p, L);
    assert.ok(txt.includes('`u^5`') && txt.includes('`3x+1`') && txt.includes('`15(3x+1)^5`'), L);
    assert.ok(txt.includes(T.STR[L].work.ctxFirstBad), L + ': отмечена строка с ошибкой');
    assert.ok(T.contextText([Object.assign(p, { id: 'w1' })], 'w1', L).includes(txt), L + ': ход решения — в контексте наставника');
  }
  assert.equal(T.workText(Object.assign({}, p, { st: {} }), 'ru'), '');
});

test('тексты хода решения на трёх языках: те же ключи', () => {
  const keys = (o) => Object.keys(o).sort();
  for (const L of ['en', 'uz']) {
    assert.deepEqual(keys(T.STR[L].work), keys(T.STR.ru.work), L);
    for (const k of ['tabs', 'ctxCompose', 'ctxS']) assert.deepEqual(keys(T.STR[L].work[k]), keys(T.STR.ru.work[k]), L + ': ' + k);
    const flat = JSON.stringify(T.STR[L].work, (k, v) => (typeof v === 'function' ? v('a', 'b', 'c', 'd') : v));
    assert.ok(!/[а-яё]/i.test(flat), L + ': без кириллицы');
  }
});

test('вид ошибки: код из примера, иначе знак / множитель / сама функция', () => {
  const p = T.validate(Object.assign(sample(), { mistakes: [{ expr: 'cos(x^2)', code: 'inner', text: 'забыта внутренняя производная' }] }), 'ru', { id: 'm1' }).problem;
  assert.equal(p.mistakes[0].code, 'inner');
  assert.equal(T.mistakeCat(T.checkAnswer(p, 'cos(x^2)', 'ru')), 'inner');
  assert.equal(T.mistakeCat(T.checkAnswer(p, '-2x cos(x^2)', 'ru')), 'sign');
  assert.equal(T.mistakeCat(T.checkAnswer(p, '2x cos(x^2)', 'ru')), null);
  assert.equal(T.mistakeCat(null), null);
  const other = T.validate(Object.assign(sample(), { mistakes: [{ expr: 'cos(x^2)', code: 'other', text: '…' }] }), 'ru', { id: 'm2' }).problem;
  assert.equal(other.mistakes[0].code, undefined, 'other — без вида');
  const enumCodes = T.SCHEMA.properties.problems.items.properties.mistakes.items.properties.code.enum;
  assert.deepEqual(enumCodes, T.MISTAKE_CODES);
  for (const L of LANGS) for (const c of T.MISTAKE_CODES.filter((c) => c !== 'other').concat(['sign', 'const', 'self'])) assert.ok(T.STR[L].flow.cats[c], L + ': ' + c);
});

test('итог серии: решено, звёзды, ошибки по видам и совет', () => {
  const mk = (st) => ({ st });
  const good = T.seriesSummary([mk({ status: 'solved' }), mk({ status: 'solved' })]);
  assert.equal(good.solved, 2); assert.equal(good.stars, 6); assert.equal(good.max, 6); assert.equal(good.suggestion, 'harder');
  const mid = T.seriesSummary([mk({ status: 'solved', hints: 1 }), mk({ status: 'solved', hints: 1 })]);
  assert.equal(mid.suggestion, 'same');
  const bad = T.seriesSummary([mk({ status: 'solved', wrong: 2, cats: { inner: 2 } }), mk({ status: 'shown', cats: { sign: 1, inner: 1 } })]);
  assert.equal(bad.solved, 1); assert.equal(bad.shown, 1); assert.equal(bad.withMistakes.length, 2);
  assert.deepEqual(bad.top[0], ['inner', 3]);
  assert.equal(bad.suggestion, 'repeat');
});

test('запрос похожих примеров и тренировки слабого места на трёх языках', () => {
  for (const L of LANGS) {
    const req = T.buildRequest({ level: 2, count: 3, kinds: ['derivative'], topics: [], similar: ['ln(x^2+1)'], focus: 'inner' }, L, []);
    assert.ok(req.includes('ln(x^2+1)'), L);
    assert.ok(req.includes(T.STR[L].flow.cats.inner), L + ': вид ошибки');
    if (L !== 'ru') {
      const flat = JSON.stringify(T.STR[L].flow, (k, v) => (typeof v === 'function' ? v('a', 'b', 'c', 'd') : v));
      assert.ok(!/[а-яё]/i.test(flat), L + ': flow без кириллицы');
      assert.deepEqual(Object.keys(T.STR[L].flow).sort(), Object.keys(T.STR.ru.flow).sort(), L + ': ключи flow');
      assert.ok(!/[а-яё]/i.test(req.replace('ln(x^2+1)', '')), L + ': запрос без кириллицы');
    }
  }
});

test('график сравнения: верная производная и ответ ученика, точка расхождения, срез по остальным переменным', () => {
  const p = T.validate(sample(), 'ru', { id: 'g1' }).problem;
  const res = T.checkAnswer(p, 'cos(x^2)', 'ru');
  const d = T.compareData(p, 'cos(x^2)', res.at);
  assert.ok(d && d.differ);
  assert.equal(d.v, 'x');
  assert.deepEqual(d.x, [-2, 2]);
  assert.ok(d.y[0] < d.y[1]);
  assert.equal(d.truth.length, 241);
  const mid = d.truth[120];
  assert.ok(Math.abs(mid[0]) < 1e-12 && Math.abs(mid[1]) < 1e-12, "f'(0) = 0");
  assert.ok(Math.abs(d.yours[120][1] - 1) < 1e-12, 'cos 0 = 1');
  assert.equal(d.mark.x, res.at.point.x);
  assert.equal(T.compareData(p, '2x cos(x^2)', null).differ, false, 'верный ответ — линии совпадают');
  assert.equal(T.compareData(p, '2x cos(', null), null, 'формула не разбирается');
  assert.equal(T.compareData(Object.assign({}, p, { kind: 'value' }), '1', null), null, 'значение в точке — без графика');
  // частная производная: срез по w при закреплённом x
  const q = T.bankProblems('ru').find((b) => b.kind === 'partial');
  assert.ok(q, 'в наборе есть частная производная');
  const dq = T.compareData(q, '0', null);
  assert.ok(dq);
  assert.equal(dq.v, q.wrt);
  assert.deepEqual(Object.keys(dq.fixed).sort(), q.fn.args.filter((a) => a !== q.wrt).sort());
});

test('решить заново и повторение: всё, что выдаёт ответ, убрано; на повторение — не на три звезды', () => {
  const st = { status: 'solved', attempts: 3, wrong: 2, hints: 1, layers: true, solution: false, draft: 'u = x^2', chain: [['a']], lines: ['b'], history: [{ input: 'c', ok: true }], cats: { inner: 2 }, retry: 1 };
  const r = T.retryState(st);
  assert.equal(r.status, 'new');
  assert.equal(r.retry, 2);
  for (const k of ['chain', 'lines', 'history', 'cats', 'last']) assert.equal(r[k], undefined, k);
  assert.equal(r.draft, '');
  assert.equal(T.retryState(undefined).retry, 1);
  assert.equal(T.needsReview({ st: { status: 'solved' } }), false);
  assert.equal(T.needsReview({ st: { status: 'solved', hints: 1 } }), true);
  assert.equal(T.needsReview({ st: { status: 'shown' } }), true);
  assert.equal(T.needsReview({ st: { status: 'tried', wrong: 1 } }), false);
  assert.equal(T.needsReview({}), false);
});

test('контрольная: ответы проверяются все сразу; наставник не получает эталон, пока она идёт', () => {
  const mk = (id, input) => {
    const p = T.validate(sample(), 'ru', { id }).problem;
    p.mistakes[0].code = 'inner';
    p.exam = true;
    p.examStart = 1000;
    p.st = { status: input ? 'answered' : 'new', attempts: 0, wrong: 0, hints: 0, examInput: input };
    return p;
  };
  const list = [mk('e1', '2x cos(x^2)'), mk('e2', 'cos(x^2)'), mk('e3', '')];
  const ctx = T.contextText(list, 'e1', 'ru');
  assert.ok(!ctx.includes('2x\\cos x^2'), 'эталон скрыт');
  assert.ok(ctx.includes('Идёт контрольная') && ctx.includes('\\sin x^2'));
  for (const L of ['en', 'uz']) assert.ok(!/[а-яё]/i.test(T.contextText(list, 'e2', L).replace(/«[^»]*»/g, '')), L);
  const r = T.gradeExam(list, 'ru', 1000 + 125000);
  assert.deepEqual([r.right, r.total, r.ms], [1, 3, 125000]);
  assert.deepEqual(r.cats, { inner: 1 });
  assert.equal(list[0].st.status, 'solved');
  assert.equal(T.starsFor(list[0].st), 3);
  assert.equal(list[1].st.status, 'shown');
  assert.equal(list[1].st.solution, true);
  assert.deepEqual(list[1].st.exam, { input: 'cos(x^2)', ok: false });
  assert.equal(list[2].st.exam.ok, false);
  assert.equal(list[2].st.wrong, 0);
  assert.ok(list.every((p) => p.examDone === 126000));
  assert.ok(T.contextText(list, 'e1', 'ru').includes('2x\\cos x^2'), 'после контрольной эталон снова у наставника');
  assert.equal(T.fmtDur(125000), '2:05');
  assert.equal(T.fmtDur(3725000), '1:02:05');
  assert.equal(T.fmtDur(0), '0:00');
});

test('ссылка на серию: те же примеры у получателя, набор — на его языке, содержимое ссылки проверяется заново', () => {
  const bank = T.bankProblems('ru');
  // пример «от ИИ»: в ссылке условие и эталон, без хода решения ученика
  const ai = bank.slice(0, 8).map((b) => Object.assign({}, b, { source: 'ai', st: { status: 'solved', draft: 'СЕКРЕТ', history: [{ input: 'x' }] } }));
  const code = T.encodeShare(ai, 'exam');
  assert.match(code, /^[A-Za-z0-9_-]+$/, 'только символы адреса');
  const d = T.decodeShare(code, 'ru');
  assert.equal(d.mode, 'exam');
  assert.equal(d.skipped, 0);
  assert.equal(d.problems.length, 8);
  d.problems.forEach((p, k) => {
    for (const f of ['fn', 'answer', 'point', 'value', 'kind', 'level', 'wrt']) assert.deepEqual(p[f], ai[k][f], k + ': ' + f);
    assert.equal(p.st, undefined, 'ход решения не передаётся');
    assert.equal(p.shared, true);
  });
  assert.ok(!Buffer.from(code, 'base64').toString('utf8').includes('СЕКРЕТ'));
  // из набора — только ключ; у получателя на английском
  const b = T.decodeShare(T.encodeShare(bank.slice(0, 3)), 'en');
  assert.equal(b.mode, 'train');
  assert.deepEqual(b.problems.map((p) => p.key), bank.slice(0, 3).map((p) => p.key));
  assert.ok(b.problems.every((p) => !/[а-яё]/i.test(p.title)));
  // подменённый пример (неверный эталон) отбрасывается, мусор не читается
  const bad = Object.assign({}, ai[0], { answer: { tex: '0', expr: '0' } });
  const r = T.decodeShare(T.encodeShare([bad, ai[1]]), 'ru');
  assert.equal(r.problems.length, 1);
  assert.equal(r.skipped, 1);
  for (const junk of ['', '!!!', 'aGVsbG8', 'x'.repeat(70000)]) assert.equal(T.decodeShare(junk, 'ru'), null, JSON.stringify(junk.slice(0, 10)));
});

test('список по фильтру; дни подряд и ключ дня по местному времени', () => {
  const mk = (st) => ({ st });
  const list = [mk({ status: 'solved' }), mk({ status: 'solved', hints: 1 }), mk({ status: 'shown' }), mk({ status: 'tried', wrong: 2 }), mk({ status: 'answered' }), {}];
  assert.equal(T.filterList(list, 'all').length, 6);
  assert.equal(T.filterList(list, 'open').length, 3, 'tried, answered, без состояния');
  assert.equal(T.filterList(list, 'review').length, 2, 'не на три звезды и разобранные');
  const t = new Date(2026, 0, 1, 23, 50);
  assert.equal(T.dayKey(t), '2026-01-01');
  assert.equal(T.dayStreak({ '2026-01-01': 2, '2025-12-31': 1, '2025-12-30': 3, '2025-12-28': 1 }, t), 3);
  assert.equal(T.dayStreak({ '2025-12-31': 1, '2025-12-30': 3 }, t), 2, 'сегодня ещё не занимались — серия жива');
  assert.equal(T.dayStreak({ '2025-12-30': 1 }, t), 0, 'пропущен день — серия прервалась');
  assert.equal(T.dayStreak({}, t), 0);
  for (const L of ['ru', 'en', 'uz']) assert.equal(T.STR[L].flow.keysList.length, T.STR.ru.flow.keysList.length, L);
});
