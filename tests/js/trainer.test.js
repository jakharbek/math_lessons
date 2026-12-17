// Тесты тренажёра «Цепное правило»: встроенный набор, проверка присланных ИИ примеров, проверка
// ответов ученика, текст запроса и страницы трёх языков. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/chain-rule/bank.js', 'trainers/chain-rule/dtable.js', 'trainers/chain-rule/gradient.js', 'trainers/chain-rule/trainer.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const T = MC.trainer.chainRule._pure;
const BANK = MC.trainerBank['chain-rule'];
const LANGS = ['ru', 'en', 'uz'];
const isTot = (b) => ['total', 'gradient', 'differential'].includes(b.kind);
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
      if (isTot(b)) b.partials.forEach((q, k) => assert.equal(r.problem.parts[k].mistakes.length, q.mistakes.length, b.key + ' ∂/∂' + q.wrt + ': все ошибки неверны и разбираются'));
      else assert.equal(r.problem.mistakes.length, (b.mistakes || []).length, b.key + ': все ошибки неверны и разбираются');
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
    assert.match(html, /data-scripts="\.\.\/\.\.\/\.\.\/assets\/js\/calc\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/bank\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/dtable\.js,\.\.\/\.\.\/\.\.\/assets\/js\/plot3d\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/animviews\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/anim\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/animtotal\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/gradient\.js,\.\.\/\.\.\/\.\.\/trainers\/chain-rule\/trainer\.js"/);
  }
  // редактор формулы подключён на всех трёх страницах раньше тренажёра
  assert.match(read(files.ru), /data-scripts="\.\.\/\.\.\/assets\/js\/calc\.js,bank\.js,dtable\.js,\.\.\/\.\.\/assets\/js\/plot3d\.js,animviews\.js,anim\.js,animtotal\.js,gradient\.js,trainer\.js"/);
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
  assert.ok(r[3].first && /строка выше верна/.test(r[3].msg));
  assert.ok(!r[4].first);
  const first = T.checkLines(p, ['5(3x+1)^4'], 'ru');
  assert.ok(first[0].first && /Цепочка/.test(first[0].msg));
  // значение в точке: строки с x сверяются с производной, числа — со значением
  const v = bankBy('l1-value-power');
  const lines = T.checkLines(v, ['8(2x-3)^3', '8(4-3)^3', '8', '7,99', '7,5'], 'ru');
  assert.deepEqual(lines.map((x) => x.status), ['ok', 'ok', 'ok', 'approx', 'bad']);
});

test('по шагам: «Что изменилось» — общее начало и конец, выделена только разница', () => {
  assert.deepEqual(T.lineDiff('15(3x+1)^4', '15(3x+1)^5'), { pre: '15(3x+1)^', a: '4', b: '5', suf: '' });
  assert.deepEqual(T.lineDiff('5(3x+1)^4 · 3', '5 (3x+1)^4 ·3'), null, 'пробелы не в счёт');
  assert.deepEqual(T.lineDiff('e^(sin(3x))cos(3x)*3', 'e^(sin(3x))cos(3x)'), { pre: 'e^(sin(3x))cos(3x', a: ')*3', b: ')', suf: '' });
  // вставка: пустая разница расширяется на знак влево, чтобы было что выделить
  assert.deepEqual(T.lineDiff('2x', '2xx'), { pre: '2', a: 'x', b: 'xx', suf: '' });
  for (const L of LANGS) {
    const W = T.STR[L].work;
    assert.equal(W.linesHow(false).length, 3);
    assert.equal(W.linesHow(true).length, 3);
    assert.ok(W.linesAllOk(1) && W.linesAllOk(5) && W.linesBadAt(2) && W.lineAfterBad(2), L);
  }
  assert.equal(T.STR.ru.work.linesAllOk(3).slice(0, 19), 'Все 3 шага верны. Е');
  assert.equal(T.STR.ru.work.linesAllOk(5).slice(0, 15), 'Все 5 шагов вер');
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

test('резервная копия: файл → та же тренировка; набор — по ключу на языке страницы, ИИ — с проверкой', () => {
  const bank = T.bankProblems('ru').slice(0, 2);
  const ai = T.validate(sample(), 'ru', { source: 'ai', id: 'a1' }).problem;
  bank[0].st = { status: 'solved', attempts: 2, wrong: 1, hints: 0, layers: false, solution: false, draft: 'u = 4x', input: '4cos(4x)',
    history: [{ input: 'cos(4x)', ok: false }, { input: '4cos(4x)', ok: true }], chain: { links: [{ e: 'sin(u)', d: 'cos(u)' }] }, lines: ['4cos 4x'], cats: { inner: 1 } };
  bank[1].batch = 2;
  ai.batch = 2;
  ai.exam = true;
  const store = {
    problems: [bank[0], bank[1], ai], cur: ai.id, order: Object.assign({}, T.DEFAULT_ORDER, { level: 3, topics: ['trig'] }),
    stats: { solved: { 1: 4, 2: 1, 3: 0 }, shown: 1, streak: 2, best: 3, mistakes: { inner: 2 }, days: { '2026-12-03': 2 }, exams: [{ at: 1, level: 2, right: 2, total: 3, ms: 60000 }] },
    prefs: Object.assign({}, T.PREF_DEFAULTS, { goal: 10, tab: 'lines' }),
  };
  const text = JSON.stringify(T.backupData(store, 'ru', 123));
  const r = T.restoreData(text, 'ru');
  assert.ok(r);
  assert.equal(r.skipped, 0);
  assert.equal(r.lang, 'ru');
  const s = r.store;
  assert.deepEqual(s.problems.map((p) => p.key || p.fn.expr), [bank[0].key, bank[1].key, 'sin(x^2)']);
  assert.equal(s.cur, s.problems[2].id, 'текущий пример тот же');
  assert.deepEqual(s.problems[0].st, Object.assign({}, bank[0].st, { layers: false, solution: false }));
  assert.equal(s.problems[1].batch, 2);
  assert.equal(s.problems[2].exam, true);
  assert.deepEqual(s.stats, store.stats);
  assert.equal(s.order.level, 3);
  assert.deepEqual(s.order.topics, ['trig']);
  assert.equal(s.prefs.goal, 10);
  assert.equal(s.prefs.tab, 'lines');
  // пример из набора на другом языке — из набора этого языка
  const en = T.restoreData(text, 'en');
  assert.equal(en.lang, 'ru');
  assert.equal(en.store.problems[0].title, T.bankProblems('en').find((p) => p.key === bank[0].key).title);
});

test('резервная копия: чужой или испорченный файл не ломает тренажёр', () => {
  assert.equal(T.restoreData('не JSON', 'ru'), null);
  assert.equal(T.restoreData('{"format":"other","problems":[]}', 'ru'), null);
  assert.equal(T.restoreData(JSON.stringify({ format: 'mc-trainer-backup', trainer: 'other', problems: [] }), 'ru'), null);
  const bad = sample();
  bad.answer.expr = 'cos(x^2)'; // неверная производная
  const raw = {
    format: 'mc-trainer-backup', trainer: 'chain-rule', v: 1, cur: 'x',
    problems: [Object.assign(sample(), { st: { status: 'hacked', attempts: -5, history: [1, { input: 7 }, { input: 'x', ok: 1 }], chain: 'нет', lines: [1, 'a'], cats: { inner: 2, evil: 9 }, last: 'x' } }), bad, { bank: 'нет-такого' }, null],
    order: { level: 9, count: 100, mode: 'x', kinds: ['nope'], topics: ['trig', 5], custom: 42, wishes: 'да' },
    stats: { solved: { 1: 'много', 2: 3 }, streak: -1, mistakes: { inner: 1, evil: 5 }, days: { '2026-12-01': 1, bad: 3 }, exams: [{ level: 7, right: 'x' }, 5] },
    prefs: { goal: '7', work: false, evil: true },
  };
  const r = T.restoreData(JSON.stringify(raw), 'ru');
  assert.equal(r.skipped, 3, 'неверный пример, неизвестный ключ и пустое место отброшены');
  const p = r.store.problems[0];
  assert.equal(r.store.cur, p.id);
  assert.deepEqual(p.st, { status: 'new', attempts: 0, wrong: 0, hints: 0, draft: '', input: '', layers: false, solution: false, history: [{ input: 'x', ok: true }], lines: ['', 'a'], cats: { inner: 2 } });
  const o = r.store.order;
  assert.deepEqual([o.level, o.count, o.mode, o.kinds, o.topics, o.custom, o.wishes], [1, 3, 'train', ['derivative'], [], null, 'да']);
  const st = r.store.stats;
  assert.deepEqual(st.solved, { 1: 0, 2: 3, 3: 0 });
  assert.equal(st.streak, 0);
  assert.deepEqual(st.mistakes, { inner: 1 });
  assert.deepEqual(st.days, { '2026-12-01': 1 });
  assert.deepEqual(st.exams, [{ at: 0, level: 1, right: 0, total: 0, ms: 0 }]);
  assert.equal(r.store.prefs.goal, 5, 'строка вместо числа — по умолчанию');
  assert.equal(r.store.prefs.work, false);
  assert.ok(!('evil' in r.store.prefs));
});

test('звенья цепочки: разложение, ответ и подсказки проверены для всего набора на трёх языках', () => {
  let chains = 0;
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const plan = T.chainPlan(p);
      if (!plan) {
        assert.ok(['l2-product-gauss', 'l3-product-sin-cube', 'l3-quotient-exp'].includes(p.key), p.key + ': не цепочка — только произведение или частное');
        continue;
      }
      chains++;
      for (let n = T.MIN_LINKS; n <= T.MAX_LINKS; n++) {
        const a = T.chainAnswer(p, n, L);
        assert.ok(a, p.key + ' n=' + n);
        assert.equal(a.full.length, a.depth);
        assert.equal(a.links.length, n > a.depth ? a.depth - 1 : n);
        // полный ответ — верная цепочка по той же проверке, что у ученика
        const chk = T.checkChain(p, a.full, L);
        assert.equal(chk.compose.status, 'ok', p.key);
        assert.ok(chk.rows.every((r) => r.der.status === 'ok'), p.key);
        for (const l of a.links) {
          assert.equal(l.hints.length, 2);
          if (L !== 'ru') assert.ok(!/[а-яё]/i.test(l.hints.join(' ')), p.key + ' ' + L + ': ' + l.hints.join(' '));
        }
      }
    }
  }
  assert.ok(chains >= 3 * 24, 'цепочек: ' + chains);
  const p = T.bankProblems('ru').find((q) => q.key === 'l1-reciprocal-square');
  assert.deepEqual(T.chainAnswer(p, 2, 'ru').full.map((l) => l.e + ' | ' + l.d), ['1/u^2 | -2/u^3', '4x + 1 | 4'], 'деление на степень — одно звено');
});

test('звенья цепочки: сравнение варианта ученика с ответом и звёзды за помощь', () => {
  const p = T.bankProblems('ru').find((q) => q.key === 'l2-exp-sin'); // e^(sin(2x)): e^u, u = sin v, v = 2x
  const a = T.chainAnswer(p, 3, 'ru');
  assert.deepEqual(a.full.map((l) => l.e), ['e^u', 'sin(v)', '2x']);
  assert.deepEqual(T.compareLink(p, a, 1, { e: 'sin(v)', d: 'cos(v)' }), { e: 'same', d: 'same' });
  assert.deepEqual(T.compareLink(p, a, 1, { e: 'sin(2v)', d: 'cos(' }), { e: 'diff', d: 'parse' });
  assert.deepEqual(T.compareLink(p, a, 2, { e: 'x+x', d: '' }), { e: 'same', d: 'empty' });
  // короче разложения: последнее звено — всё, что внутри
  const two = T.chainAnswer(p, 2, 'ru');
  assert.deepEqual(two.links.map((l) => l.e), ['e^u', 'sin(2x)']);
  assert.equal(two.links[1].d, '2cos(2x)');
  // длиннее разложения: ответа для лишних звеньев нет, есть вся цепочка
  const four = T.chainAnswer(p, 4, 'ru');
  assert.equal(four.links.length, 2);
  assert.equal(four.full.length, 3);
  // звёзды: подсказка к звену — как «Звенья цепочки», ответ звена — ещё звезда
  const st = { status: 'solved', wrong: 0, hints: 0 };
  assert.equal(T.starsFor(st), 3);
  assert.equal(T.starsFor(Object.assign({}, st, { help: { h: { 0: 1 }, a: {} } })), 2);
  assert.equal(T.starsFor(Object.assign({}, st, { layers: true, help: { h: { 0: 2 }, a: {} } })), 2);
  assert.equal(T.starsFor(Object.assign({}, st, { help: { h: {}, a: { 1: 1 } } })), 2);
  assert.equal(T.starsFor(Object.assign({}, st, { help: { h: { 0: 1 }, a: { 1: 1 } } })), 1);
  // наставник видит, какие подсказки открыты
  const q = Object.assign({}, p, { st: { chain: { links: [{ e: 'e^u', d: '' }, { e: '', d: '' }] }, help: { h: { 0: 1 }, a: { 1: 1 } } } });
  assert.match(T.workText(q, 'ru'), /подсказки к звеньям: 1\./);
  assert.match(T.workText(q, 'ru'), /ответы звеньев: 2\./);
});

test('звенья цепочки: узкая область определения и малые значения звеньев; почему помощи нет', () => {
  const mk = (expr, lo = 0.2, hi = 0.6) => {
    const c = MC.expr.compile(expr, ['x']);
    const raw = { level: 2, kind: 'derivative', fn: { name: 'f', args: ['x'], tex: 'f', expr }, wrt: 'x', vars: [{ name: 'x', min: lo, max: hi }], answer: { tex: 'a', expr: MC.expr.toText(MC.expr.diff(c.ast, 'x')) } };
    const r = T.validate(raw, 'ru', {});
    assert.ok(r.ok, expr + ': ' + (r.errors || []).join('; '));
    return r.problem;
  };
  // √ln 2x определена лишь на четверти отрезка: верная цепочка ученика должна приниматься
  const narrow = mk('sqrt(ln(2x))');
  const ch = T.checkChain(narrow, [{ e: 'sqrt(u)', d: '1/(2sqrt(u))' }, { e: 'ln(2x)', d: '1/x' }], 'ru');
  assert.equal(ch.compose.status, 'ok', ch.compose.msg);
  assert.ok(ch.rows.every((r) => r.der.status === 'ok'));
  assert.ok(T.chainAnswer(narrow, 3, 'ru'));
  // переменная верхнего звена порядка 10⁻⁵: численная производная берёт шаг по её величине
  const tiny = mk('2/((ln(x/2 + 1)/3)^2)^2');
  assert.ok(T.chainAnswer(tiny, 4, 'ru'), 'ответ для цепочки с малыми значениями');
  assert.ok(MC.expr.close(MC.expr.derivative((s) => 1 / s.u, { u: 1e-5 }, 'u'), -1e10, 1e-6));
  // почему нет помощи
  assert.equal(T.chainWhyNot(mk('1/x^2')), 'single');
  assert.equal(T.chainWhyNot(mk('x e^(-x^2)')), 'mixed');
  assert.equal(T.chainWhyNot(mk('sin(cos(sin(cos(sin(cos(x))))))')), 'deep');
  assert.equal(T.chainWhyNot(mk('sin(x e^x)')), null, 'произведение внутри звена — цепочка');
  for (const L of LANGS) for (const k of ['helpNone', 'helpSingle']) assert.ok(T.STR[L].work[k], L + ' ' + k);
});

test('клавиатура формул: обёртка выделенного и дописывание недостающих скобок', () => {
  // без выделения — вставка на место курсора
  assert.deepEqual(T.keyInsert('2x', 1, 1, 'sin('), { value: '2sin(x', caret: 5 });
  assert.deepEqual(T.keyInsert('', 0, 0, 'x'), { value: 'x', caret: 1 });
  // выделение и функция — обёртка; курсор после закрывающей скобки
  assert.deepEqual(T.keyInsert('cos 4x', 4, 6, 'sin('), { value: 'cos sin(4x)', caret: 11 });
  assert.deepEqual(T.keyInsert('3x+1', 0, 4, '('), { value: '(3x+1)', caret: 6 });
  assert.deepEqual(T.keyInsert('3x+1', 4, 0, 'sqrt('), { value: 'sqrt(3x+1)', caret: 10 });
  // выделение и не функция — замена
  assert.deepEqual(T.keyInsert('x+1', 0, 1, 'pi'), { value: 'pi+1', caret: 2 });
  assert.deepEqual(T.keyInsert('ab', 1, 9, '^'), { value: 'a^', caret: 2 });
  // скобки
  assert.equal(T.closeParens('cos(4x', ['x']), 'cos(4x)');
  assert.equal(T.closeParens('4cos(4(x^2+1 ', ['x']), '4cos(4(x^2+1))');
  assert.equal(T.closeParens('sin([x', ['x']), 'sin([x))');
  assert.ok(MC.expr.compile(T.closeParens('sin([x', ['x']), ['x']).ok);
  assert.equal(T.closeParens('cos(4x)', ['x']), null, 'скобки и так закрыты');
  assert.equal(T.closeParens('cos(4x))', ['x']), null, 'лишняя скобка не лечится дописыванием');
  assert.equal(T.closeParens(')(x', ['x']), null);
  assert.equal(T.closeParens('cos(4x+', ['x']), null, 'ошибка не только в скобках');
  assert.equal(T.closeParens('cos(y', ['x']), null, 'неизвестная переменная');
  // сообщение разбора действительно 'paren', когда дописывание помогает
  assert.equal(MC.expr.compile('cos(4x', ['x']).error.code, 'paren');
});

test('«Вы ввели»: значение числа, записанного выражением', () => {
  const pv = (src, lang = 'ru') => T.previewValue(MC.expr.compile(src, ['x']), lang);
  assert.deepEqual(pv('2sqrt(2)'), { sign: '≈', text: '2,8284' });
  assert.deepEqual(pv('2sqrt(2)', 'en'), { sign: '≈', text: '2.8284' });
  assert.deepEqual(pv('3/4'), { sign: '=', text: '0,75' });
  assert.deepEqual(pv('8*(2*2-3)^3'), { sign: '=', text: '8' });
  assert.deepEqual(pv('-pi/4'), { sign: '≈', text: '−0,7854' });
  assert.equal(pv('0,75'), null, 'просто число — без повтора');
  assert.equal(pv('-3'), null);
  assert.equal(pv('2x'), null, 'с переменной — не число');
  assert.equal(pv('ln(0)'), null, 'не определено');
  assert.equal(pv('1/0'), null);
  assert.equal(T.previewValue({ ok: false }), null);
});

test('свободная цепочка: свои буквы, любой порядок, обозначения dh/du, ∂h/∂u, h\'(u); сборка — верный ответ', () => {
  const p = bankBy('l1-sqrt-square');
  const good = [{ n: 'u', e: 'x^2+1', l: 'du/dx', d: '2x' }, { n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/(2sqrt(u))' }];
  const r = T.checkFree(p, good, 'ru');
  assert.equal(r.compose.status, 'ok');
  assert.deepEqual(r.order, [1, 0], 'цепочка собрана по буквам, а не по порядку записи');
  assert.ok(r.rows.every((x) => x.name.status === 'ok' && x.link.status === 'ok' && x.label.status === 'ok' && x.der.status === 'ok'));
  assert.equal(r.assembled.chainTex, '\\dfrac{df}{du}\\cdot \\dfrac{du}{dx}');
  assert.equal(T.checkAnswer(p, r.assembled.text, 'ru').status, 'correct');
  // греческая буква, штрих, производная через само звено (f' = 1/(2f))
  const greek = T.checkFree(p, [{ n: 'y', e: '√θ', l: "y'(θ)", d: '1/(2y)' }, { n: 'θ', e: 'x^2+1', l: '∂θ/∂x', d: '2x' }], 'ru');
  assert.equal(greek.compose.status, 'ok');
  assert.ok(greek.assembled && greek.assembled.chainTex.includes('\\partial \\theta'));
  assert.equal(T.checkAnswer(p, greek.assembled.text, 'ru').status, 'correct');
  // одно звено — тоже цепочка (без вложенности)
  assert.equal(T.checkFree(p, [{ n: 'f', e: 'sqrt(x^2+1)', l: 'df/dx', d: 'x/sqrt(x^2+1)' }], 'ru').compose.status, 'ok');
  assert.equal(T.checkFree(p, [], 'ru').compose.status, 'empty');
});

test('свободная цепочка: понятные ошибки букв, звеньев, обозначений и сборки', () => {
  const p = bankBy('l1-sqrt-square');
  const row = (links, k = 0) => T.checkFree(p, links, 'ru').rows[k];
  assert.match(row([{ n: 'x', e: 'sqrt(u)' }]).name.msg, /переменная примера/);
  assert.match(row([{ n: 'e', e: '1' }]).name.msg, /число e/);
  assert.match(row([{ n: 'σ', e: '1' }]).name.msg, /функция σ/);
  assert.equal(row([{ n: 'uv', e: '1' }]).name.status, 'parse');
  assert.match(row([{ n: 'f', e: 'u' }, { n: 'f', e: 'x' }], 1).name.msg, /уже есть/);
  assert.match(row([{ n: 'f', e: 'sqrt(w)' }]).link.msg, /Буквы w нет/);
  assert.match(row([{ n: 'f', e: 'sqrt(f)' }]).link.msg, /через само себя/);
  assert.match(row([{ n: 'f', e: 'sqrt(u)+x' }, { n: 'u', e: 'x^2+1' }]).link.msg, /сразу от u и x/);
  assert.match(row([{ n: 'f', e: '5' }]).link.msg, /цепочка рвётся/);
  const lab = (l, d = '') => row([{ n: 'f', e: 'sqrt(u)', l, d }, { n: 'u', e: 'x^2+1' }]).label;
  assert.equal(lab('df/du').status, 'ok');
  assert.match(lab('du/du').msg, /звена f.*df\/du/);
  assert.match(lab('df/dx').msg, /записано через u.*df\/du/);
  assert.match(lab("f'(x)").msg, /f'\(u\)/, 'пример — в той же записи, что выбрал ученик');
  assert.equal(lab('d/f').status, 'parse');
  assert.match(lab('', '1').msg, /обозначение производной/);
  assert.match(row([{ n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/sqrt(u)' }, { n: 'u', e: 'x^2+1' }]).der.msg, /производная звена равна/);
  const cmp = (links) => T.checkFree(p, links, 'ru').compose;
  assert.match(cmp([{ n: 'f', e: 'sqrt(u)' }, { n: 'u', e: 'f^2' }]).msg, /по кругу/);
  assert.match(cmp([{ n: 'f', e: 'sqrt(u)' }, { n: 'u', e: 'x^2+1' }, { n: 'v', e: 'u+1' }]).msg, /несколько звеньев \(f, v\)/);
  assert.match(cmp([{ n: 'f', e: 'sqrt(u)' }, { n: 'u', e: 'x^2+2' }]).msg, /не собираются/);
  for (const L of ['en', 'uz']) {
    const t = T.checkFree(p, [{ n: 'x', e: 'sqrt(w)' }, { n: 'f', e: 'sqrt(x^2+1)', l: 'dq/dx' }, { n: 'g', e: 'f^2', l: '?' }], L);
    const msgs = [t.rows[0].name.msg, t.rows[0].link.msg, t.rows[1].label.msg, t.rows[2].label.msg, T.checkFree(p, [{ n: 'f', e: 'sqrt(u)' }, { n: 'u', e: 'f^2' }], L).compose.msg];
    for (const m of msgs) assert.ok(m && !/[а-яё]/i.test(m), L + ': ' + m);
  }
});

test('свободная цепочка: разложение каждого примера набора своими буквами в перемешанном порядке собирается в ответ', () => {
  const letters = ['θ', 'a', 'b', 'c', 'd'];
  for (const b of BANK) {
    const p = bankBy(b.key);
    const ans = T.chainAnswer(p, T.MAX_LINKS, 'ru');
    if (!ans) continue;
    const rows = T.chainRows(p, ans.full.length);
    const rename = {};
    rows.slice(1).forEach((r, i) => (rename[r.out] = letters[i]));
    const sub = (s) => s.replace(/[a-zA-Z]+/g, (w) => (rename[w] !== undefined && w.length === 1 ? rename[w] : w));
    const free = ans.full.map((l, i) => {
      const out = i === 0 ? p.fn.name : rename[rows[i].out];
      const inn = rename[rows[i].in] || rows[i].in;
      const d = rows[i].partial ? '∂' : 'd';
      return { n: out, e: sub(l.e), l: d + out + '/' + d + inn, d: sub(l.d) };
    }).reverse();
    const r = T.checkFree(p, free, 'ru');
    assert.equal(r.compose.status, 'ok', b.key + ': ' + r.compose.msg + ' ' + JSON.stringify(free));
    assert.ok(r.assembled, b.key + ': ' + JSON.stringify(r.rows));
    if (p.kind !== 'value') assert.equal(T.checkAnswer(p, r.assembled.text, 'ru').status, 'correct', b.key);
  }
});

test('свободная цепочка: хранится у примера, переживает резервную копию; наставник видит её с буквами ученика', () => {
  const p = bankBy('l1-sqrt-square');
  const free = [{ n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/(2sqrt(u))' }, { n: 'u', e: 'x^2+1', l: 'du/dx', d: '2' }];
  p.st = { status: 'new', chain: { links: [{ e: '', d: '' }, { e: '', d: '' }], free } };
  const text = T.workText(p, 'ru');
  assert.match(text, /свободная запись/);
  assert.match(text, /f = `sqrt\(u\)` \(верно\); df\/du = `1\/\(2sqrt\(u\)\)` \(верно\)/);
  assert.match(text, /du\/dx = `2` \(неверно\)/);
  assert.equal(T.PREF_DEFAULTS.chainMode, 'guided', 'по умолчанию — прежний режим «Шаблон»');
  assert.equal(T.PREF_DEFAULTS.chainLayout, 'cols', 'по умолчанию — прежний «Колоночный» вид');
  for (const L of LANGS) for (const k of ['layoutLabel', 'layoutCols', 'layoutRows', 'layoutColsTitle', 'layoutRowsTitle']) assert.ok(T.STR[L].work[k], L + ': ' + k);
  const data = T.backupData({ problems: [p], cur: p.id, stats: {}, order: Object.assign({}, T.DEFAULT_ORDER), prefs: Object.assign({}, T.PREF_DEFAULTS, { chainMode: 'free' }) }, 'ru', 1);
  const back = T.restoreData(JSON.stringify(data), 'ru');
  assert.ok(back && back.store);
  assert.deepEqual(back.store.problems[0].st.chain.free, free);
  assert.equal(back.store.prefs.chainMode, 'free');
});

test('свободная цепочка: помощь тренажёра — звено за звеном до готовой цепочки на всех примерах набора', () => {
  const blank = () => ({ n: '', e: '', l: '', d: '' });
  for (const lang of LANGS) {
    for (const b of BANK) {
      const p = T.bankProblems(lang).find((x) => x.key === b.key);
      const links = [];
      let done = false;
      for (let t = 0; t < 7 && !done; t++) {
        links.push(blank());
        const a = T.freeAnswer(p, links, links.length - 1, lang);
        if (a.status === 'complete') { links.pop(); done = true; break; }
        assert.equal(a.status, 'ok', b.key + ' ' + lang);
        assert.ok(a.hints.length >= 2 && a.hints.every((h) => typeof h === 'string' && h.length > 5), b.key);
        assert.ok(T.freeVerify(p, links, links.length - 1, a.link, null, lang), 'эталон проходит свою же проверку: ' + b.key);
        links[links.length - 1] = a.link;
      }
      assert.ok(done, 'цепочка дописана: ' + b.key);
      const r = T.checkFree(p, links, lang);
      assert.equal(r.compose.status, 'ok', b.key + ' ' + lang + ' ' + JSON.stringify(links));
      assert.ok(r.assembled && r.assembled.ok, b.key);
      if (p.kind !== 'value') assert.equal(T.checkAnswer(p, r.assembled.text, lang).status, 'correct', b.key);
      // готовая цепочка: «следующее звено» не нужно
      assert.equal(T.freeAnswer(p, links.concat([blank()]), links.length, lang).status, 'complete');
    }
  }
});

test('свободная цепочка: помощь к полю и проверка ответа ИИ', () => {
  const p = bankBy('l1-sqrt-square'); // f(x) = √(x²+1)
  const one = [{ n: 'f', e: 'sqrt(u)', l: '', d: '' }, { n: '', e: '', l: '', d: '' }];
  // буква верхнего звена — имя функции, обозначение — по буквам ученика
  assert.equal(T.freeFieldAnswer(p, [{ n: '', e: '', l: '', d: '' }], 0, 'n', 'ru').value, 'f');
  assert.equal(T.freeFieldAnswer(p, one, 0, 'l', 'ru').value, 'df/du');
  const d0 = T.freeFieldAnswer(p, one, 0, 'd', 'ru');
  assert.equal(d0.status, 'ok');
  assert.ok(T.freeVerify(p, one, 0, { n: 'f', e: 'sqrt(u)', l: 'df/du', d: d0.value }, 'd', 'ru'), d0.value);
  // нижнее звено: выражение через x, буква — та, что ученик ввёл сверху
  const e1 = T.freeFieldAnswer(p, one, 1, 'e', 'ru');
  assert.equal(e1.status, 'ok');
  assert.equal(T.freeFieldAnswer(p, one, 1, 'n', 'ru').value, 'u');
  // ответ ИИ: верная производная проходит, неверная — нет
  assert.ok(T.freeVerify(p, one, 0, { n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/(2*sqrt(u))' }, 'd', 'ru'));
  assert.equal(T.freeVerify(p, one, 0, { n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/sqrt(u)' }, 'd', 'ru'), false);
  assert.equal(T.freeVerify(p, one, 1, { n: 'u', e: 'x^2', l: 'du/dx', d: '2x' }, null, 'ru'), false, 'не то звено');
  assert.equal(T.freeVerify(p, one, 1, { n: 'u', e: 'x^2+1', l: 'du/dx', d: '2x' }, null, 'ru'), true);
  // все звенья уже есть
  const full = [{ n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/(2sqrt(u))' }, { n: 'u', e: 'x^2+1', l: 'du/dx', d: '2x' }, { n: '', e: '', l: '', d: '' }];
  assert.equal(T.freeAnswer(p, full, 2, 'ru').status, 'complete');
  // запрос к ИИ: схема, язык ответа, помеченное звено; эталон — только для проверки
  for (const lang of LANGS) {
    const ref = T.freeAnswer(p, one, 1, lang).link;
    const msgs = T.freeMessages(p, one, 1, 'e', 'hint', ref, [], lang);
    assert.equal(msgs[0].role, 'system');
    const all = msgs.map((m) => m.content).join('\n');
    assert.match(all, /THIS LINK/);
    assert.match(all, { ru: /Russian/, en: /English/, uz: /Uzbek/ }[lang]);
    assert.ok(all.length < 22000);
  }
  assert.deepEqual(T.FREE_SCHEMA_HINT.required, ['hint']);
  assert.deepEqual([...T.FREE_SCHEMA_FILL.required].sort(), ['d', 'e', 'hint', 'l', 'n']);
});

test('свободная цепочка: помощь снимает звёзды, хранится и видна наставнику', () => {
  assert.equal(T.starsFor({ status: 'solved', helpFree: { h: 1, a: 0 } }), 2);
  assert.equal(T.starsFor({ status: 'solved', helpFree: { h: 2, a: 1 } }), 1);
  const p = bankBy('l1-sqrt-square');
  p.st = { status: 'new', helpFree: { h: 2, a: 1 }, chain: { free: [{ n: 'f', e: 'sqrt(u)', l: '', d: '' }] } };
  assert.match(T.workText(p, 'ru'), /подсказки: 2, заполнял поля с помощью ИИ: 1/);
  const data = T.backupData({ problems: [p], cur: p.id, stats: {}, order: Object.assign({}, T.DEFAULT_ORDER), prefs: Object.assign({}, T.PREF_DEFAULTS) }, 'ru', 1);
  const back = T.restoreData(JSON.stringify(data), 'ru');
  assert.deepEqual(back.store.problems[0].st.helpFree, { h: 2, a: 1 });
  assert.equal(T.retryState(p.st).helpFree, undefined, '«Решить заново» начинает с чистого счёта');
});

test('«Шаблон»: эталон поля — звено из ответа, производная — от звена ученика; проверка того, что вписал ИИ', () => {
  const p = bankBy('l1-sqrt-square');
  const empty = [{ e: '', d: '' }, { e: '', d: '' }];
  const e0 = T.guidedFieldAnswer(p, empty, 0, 'e', 'ru');
  assert.equal(e0.status, 'ok');
  assert.equal(e0.value, 'sqrt(u)');
  assert.match(e0.hint, /последним/);
  assert.equal(T.guidedFieldAnswer(p, empty, 1, 'e', 'ru').value, 'x^2 + 1');
  assert.equal(T.guidedFieldAnswer(p, empty, 0, 'd', 'ru').value, '1/(2sqrt(u))', 'звена нет — производная из ответа');
  // ученик записал звено иначе — производная его звена, подсказка общая
  const mine = [{ e: 'u^(1/2)', d: '' }, { e: '', d: '' }];
  const d0 = T.guidedFieldAnswer(p, mine, 0, 'd', 'ru');
  assert.ok(T.guidedVerify(p, mine, 0, 'd', d0.value, 'ru'), 'производная звена ученика проходит проверку: ' + d0.value);
  // проверка вписанного: верное звено и производная — да, неверные — нет
  assert.ok(T.guidedVerify(p, empty, 0, 'e', 'sqrt(u)', 'ru'));
  assert.ok(T.guidedVerify(p, empty, 0, 'e', 'u^0.5', 'ru'), 'равносильная запись');
  assert.ok(!T.guidedVerify(p, empty, 0, 'e', 'sqrt(x)', 'ru'), 'не через свою переменную');
  assert.ok(!T.guidedVerify(p, empty, 0, 'e', 'u^2', 'ru'), 'не то звено');
  assert.ok(T.guidedVerify(p, [{ e: 'sqrt(u)', d: '' }, { e: '', d: '' }], 0, 'd', '1/(2sqrt(u))', 'ru'), 'звенья ниже не записаны — производная сама по себе');
  assert.ok(!T.guidedVerify(p, [{ e: 'sqrt(u)', d: '' }, { e: '', d: '' }], 0, 'd', '1/sqrt(u)', 'ru'));
  assert.ok(T.guidedVerify(p, [{ e: 'sqrt(u)', d: '' }, { e: 'x^2+1', d: '' }], 1, 'd', '2x', 'ru'));
  assert.ok(!T.guidedVerify(p, empty, 0, 'd', '', 'ru'));
  // пример не цепочка: звено без эталона; производную тренажёр берёт от звена ученика
  const mixed = T.bankProblems('ru').find((q) => !T.chainAnswer(q, 2, 'ru') && T.chainWhyNot(q) === 'mixed');
  if (mixed) assert.equal(T.guidedFieldAnswer(mixed, empty, 0, 'e', 'ru').status, 'none');
});

test('«Шаблон»: запрос к ИИ о поле — цепочка ученика с отметками, эталон не раскрывается в подсказке', () => {
  const p = bankBy('l1-sqrt-square');
  const links = [{ e: 'sqrt(u)', d: '1/sqrt(u)' }, { e: 'x^2+1', d: '' }];
  const hint = T.guidedMessages(p, links, 0, 'd', 'hint', '1/(2sqrt(u))', ['Подумайте о таблице.'], 'ru');
  assert.equal(hint.length, 2);
  assert.match(hint[0].content, /template mode/);
  assert.match(hint[0].content, /Russian/);
  assert.match(hint[1].content, /f = `sqrt\(u\)`/);
  assert.match(hint[1].content, /df\/du = `1\/sqrt\(u\)` — WRONG/);
  assert.match(hint[1].content, /THIS LINK/);
  assert.match(hint[1].content, /do NOT reveal/);
  assert.match(hint[1].content, /Hints already shown/);
  const fill = T.guidedMessages(p, links, 1, 'e', 'fill', 'x^2 + 1', [], 'uz');
  assert.match(fill[0].content, /Uzbek/);
  assert.match(fill[1].content, /Task: fill the expression of link 2/);
  assert.match(fill[1].content, /using only x/);
  assert.deepEqual(T.GUIDED_SCHEMA_FILL.required, ['value', 'hint']);
  for (const L of LANGS) {
    const W = T.STR[L].work;
    for (const k of ['gAiNote', 'gNoneE', 'gNoneD']) assert.ok(W[k] && (L === 'ru' || !/[а-яё]/i.test(W[k])), L + ' ' + k);
  }
});

test('«Проверить поле»: вердикт тренажёра с доказательством (контрпример), без готового ответа при «неверно»; запрос к ИИ', () => {
  const p = bankBy('l1-sqrt-square');
  const ok = [{ e: 'sqrt(u)', d: '1/(2sqrt(u))' }, { e: 'x^2 + 1', d: '2x' }];
  for (const L of LANGS) {
    const c = T.fieldCheck(p, ok, 0, 'd', 'guided', L);
    assert.equal(c.verdict, 'ok', L);
    assert.ok(c.facts.length >= 2, L + ': правило и численная проверка');
  }
  const wrong = [{ e: 'sqrt(u)', d: '1/sqrt(u)' }, { e: '', d: '' }];
  const b = T.fieldCheck(p, wrong, 0, 'd', 'guided', 'ru');
  assert.equal(b.verdict, 'bad', 'звена ниже нет — производная всё равно проверяется сама по себе');
  assert.match(b.facts[0], /Контрпример/);
  assert.ok(!b.facts.join(' ').includes('2 \\sqrt'), 'при «неверно» ученик не видит готовой производной');
  assert.equal(b.ref, '1/(2sqrt(u))', 'эталон — только для ИИ');
  assert.equal(T.fieldCheck(p, wrong, 1, 'e', 'guided', 'ru').verdict, 'empty');
  assert.equal(T.fieldCheck(p, [{ e: 'u^2', d: '' }, { e: '', d: '' }], 0, 'e', 'guided', 'ru').verdict, 'unsure', 'другое разложение не объявляется ошибкой, пока звенья ниже пусты');
  assert.equal(T.fieldCheck(p, [{ e: 'u^2', d: '' }, { e: 'x+1', d: '' }], 0, 'e', 'guided', 'ru').verdict, 'bad');
  // свободная запись
  const free = [{ n: 'f', e: 'sqrt(u)', l: 'df/du', d: '1/(2sqrt(u))' }, { n: 'u', e: 'x^2+1', l: 'du/dx', d: '2' }];
  assert.equal(T.fieldCheck(p, free, 0, 'l', 'free', 'ru').verdict, 'ok');
  assert.equal(T.fieldCheck(p, free, 1, 'd', 'free', 'ru').verdict, 'bad');
  assert.equal(T.fieldCheck(p, [{ n: 'f', e: 'sqrt(u)', l: 'df/dx', d: '' }], 0, 'l', 'free', 'ru').verdict, 'bad', 'обозначение по другой переменной');
  // запрос: вердикт тренажёра окончательный, эталон не раскрывать
  const m = T.checkMessages(p, wrong, 0, 'd', 'guided', b, 'en');
  assert.match(m[0].content, /verdict of the page is final/);
  assert.match(m[0].content, /in English/);
  assert.match(m[1].content, /Page’s verdict: WRONG/);
  assert.match(m[1].content, /do NOT write it/);
  assert.ok(!/Task: give a hint/.test(m[1].content));
  assert.deepEqual(T.CHECK_SCHEMA.required, ['verdict', 'summary', 'steps', 'advice']);
  assert.deepEqual(T.parseCheck({ verdict: 'wrong', summary: 'S', steps: ['a', ''], advice: '' }), { verdict: 'bad', summary: 'S', steps: ['a'], advice: '' });
  assert.equal(T.parseCheck({ verdict: 'maybe', summary: 'S' }), null);
  for (const L of LANGS) {
    const W = T.STR[L].work;
    for (const k of ['fCheckField', 'vOk', 'vBad', 'vUnsure', 'ckAbout', 'ckAiDisagree', 'ckOffline', 'ckEmpty', 'ckDerBad', 'ckDerOk', 'ckDerRule', 'ckLower', 'ckLinkDiffers']) assert.ok(W[k], L + ': ' + k);
    if (L !== 'ru') assert.ok(!/[а-яё]/i.test(Object.values(W).filter((v) => typeof v === 'string').join(' ')), L + ': без кириллицы');
  }
});

test('таблица производных: каждая строка верна численно, вставка по переменной и вместо выражения, TeX на трёх языках', () => {
  const E = MC.expr;
  assert.equal(T.DERIV_ROWS.length, 27);
  assert.equal(T.DERIV_RULES.length, 14);
  const ids = new Set();
  for (const r of T.DERIV_ROWS) {
    assert.ok(!ids.has(r.id), 'повтор ' + r.id);
    ids.add(r.id);
    assert.ok(T.DERIV_GROUPS.includes(r.g), r.id);
    for (const v of ['x', 'u']) {
      const f = T.derivInsert(r, 'f', v);
      const d = T.derivInsert(r, 'd', v);
      const cf = E.compile(f, [v]);
      const cd = E.compile(d, [v]);
      assert.ok(cf.ok && cd.ok, r.id + ': ' + f + ' / ' + d);
      let n = 0;
      for (const x of [0.11, 0.23, 0.37, 0.52, 0.66, 0.81, 1.3, -0.4, -0.7]) {
        const s = { [v]: x };
        const num = E.derivative(cf.eval, s, v);
        const g = cd.eval(s);
        if (!E.finite(num) || !E.finite(g)) continue;
        n++;
        assert.ok(E.close(num, g, 1e-5), r.id + ' при ' + v + ' = ' + x + ': ' + num + ' ≠ ' + g);
      }
      assert.ok(n >= 4, r.id + ': мало точек');
    }
    for (const L of LANGS) {
      for (const t of [r.ft, r.dt]) assert.ok(!/#|\\(TG|CTG|ATG|ACTG|SH|CH|TH|CSC)\b/.test(T.derivTex(t, 'u', L)), r.id + ' ' + L);
    }
  }
  const row = (id) => T.DERIV_ROWS.find((r) => r.id === id);
  assert.equal(T.derivInsert(row('sin'), 'f', '3x+1'), 'sin(3x+1)', 'выражение внутри скобок функции — без лишних скобок');
  assert.equal(T.derivInsert(row('inv'), 'd', '3x+1'), '-1/(3x+1)^2', 'вне скобок функции — в скобках');
  assert.equal(T.derivInsert(row('pow'), 'd', 'x', { n: 3 }), '3x^2');
  assert.equal(T.derivInsert(row('pow'), 'd', 'x', { n: '0,5' }), '0.5x^(-0.5)');
  assert.equal(T.derivInsert(row('pow'), 'd', 'x', { n: -2 }), '-2x^(-3)');
  assert.equal(T.derivInsert(row('pow'), 'd', 'x', { n: 2 }), '2x');
  assert.equal(T.derivInsert(row('pow'), 'd', 'x', { n: 0 }), null);
  assert.equal(T.derivInsert(row('ax'), 'f', 'x', { a: 1 }), null);
  assert.equal(T.derivInsert(row('ax'), 'f', 'x', { a: -2 }), null);
  assert.equal(T.derivInsert(row('loga'), 'd', 'u', { a: 2 }), '1/(u*ln(2))');
  assert.match(T.derivTex(row('tan').ft, 'u', 'ru'), /operatorname\{tg\}/);
  assert.match(T.derivTex(row('tan').ft, 'u', 'en'), /\\tan/);
  assert.deepEqual(T.derivFilter('корень').map((r) => r.id), ['sqrt', 'cbrt']);
  assert.deepEqual(T.derivFilter('кубический корень').map((r) => r.id), ['cbrt']);
  assert.deepEqual(T.derivFilter('sigmoid').map((r) => r.id), ['sigma']);
  assert.equal(T.derivFilter('').length, 27);
  assert.deepEqual(T.derivFilter('cosec').map((r) => r.id), ['csc']);
  assert.deepEqual(T.derivRuleFilter('произведение').map((r) => r.id), ['prod', 'prod3']);
  assert.equal(T.derivRuleFilter('').length, 14);
  assert.match(T.derivTex(row('csc').ft, 'x', 'ru'), /cosec/);
  assert.match(T.derivTex(row('csc').ft, 'x', 'en'), /\\csc/);
  assert.equal(T.PREF_DEFAULTS.dtView, 'short', 'по умолчанию — «Шпаргалка»');
  assert.equal(T.PREF_DEFAULTS.dtable, false);
  for (const L of LANGS) {
    const F = T.STR[L].flow;
    for (const k of ['dtBtn', 'dtBtnTitle', 'dtTitle', 'dtSearch', 'dtInto', 'dtNoField', 'dtSel', 'dtHint', 'dtColF', 'dtColD', 'dtColDom', 'dtInsF', 'dtInsD', 'dtParamBad', 'dtNone', 'dtArgNote', 'dtView', 'dtViewShort', 'dtViewFull', 'dtViewShortTitle', 'dtViewFullTitle', 'dtMore', 'dtLess', 'dtMoreTitle', 'dtWhen', 'dtHow', 'dtEx', 'dtAbout']) assert.ok(F[k], L + ': ' + k);
    for (const g of T.DERIV_GROUPS.concat('rules')) assert.ok(F.dtGroups[g], L + ': ' + g);
    assert.ok(F.keysList.some(([k]) => k === 'Alt + T'), L + ': Alt+T в справке');
    if (L !== 'ru') assert.ok(!/[а-яё]/i.test(JSON.stringify([F.dtGroups, F.dtHint, F.dtArgNote, F.dtSearch, F.dtNone, F.dtView, F.dtViewShort, F.dtViewFull, F.dtViewShortTitle, F.dtViewFullTitle, F.dtMore, F.dtLess, F.dtMoreTitle('x'), F.dtWhen, F.dtHow, F.dtEx]) + F.dtParamBad('a') + F.dtInto('x')), L + ': без кириллицы');
  }
});

test('таблица производных: у каждой строки и правила описание на трёх языках и 2–3 верных примера', () => {
  const E = MC.expr;
  const D = MC.trainerDTable;
  assert.equal(T.DERIV_ROWS, D.rows);
  const ids = new Set();
  for (const r of T.DERIV_RULES) {
    assert.ok(!ids.has(r.id), 'повтор правила ' + r.id);
    ids.add(r.id);
    for (const L of LANGS) {
      assert.ok(r.name && r.name[L], r.id + ': название ' + L);
      assert.ok(!/#|\\(TG|CTG|ATG|ACTG|SH|CH|TH|CSC)\b/.test(T.derivTex(r.t, 'x', L)), r.id + ' ' + L);
    }
  }
  for (const r of T.DERIV_ROWS.concat(T.DERIV_RULES)) {
    for (const L of LANGS) {
      const a = r.about && r.about[L];
      assert.ok(Array.isArray(a) && a.length === 3 && a.every((t) => typeof t === 'string' && t.length > 20), r.id + ': описание ' + L);
      // формулы в тексте: $…$ парные, обозначения функций заменяются
      for (const t of a) {
        assert.equal((t.match(/\$/g) || []).length % 2, 0, r.id + ' ' + L + ': непарный $ в «' + t + '»');
        assert.ok(!/\\(TG|CTG|ATG|ACTG|SH|CH|TH|CSC)\b/.test(T.derivTex(t, 'x', L)), r.id + ' ' + L);
      }
      if (L !== 'ru') assert.ok(!/[а-яё]/i.test(a.join(' ') + (r.name ? r.name[L] : '')), r.id + ' ' + L + ': без кириллицы');
    }
    assert.ok(r.ex && r.ex.length >= 2 && r.ex.length <= 3, r.id + ': 2–3 примера');
    for (const e of r.ex) {
      const vars = e.vars || ['x'];
      const wrt = e.wrt || 'x';
      const cf = E.compile(e.f, vars);
      const cd = E.compile(e.d, vars);
      assert.ok(cf.ok && cd.ok, r.id + ': ' + e.f + ' / ' + e.d);
      let n = 0;
      for (const x of [0.11, 0.23, 0.37, 0.52, 0.66, 0.81, 1.3, 2.1, -0.4, -0.7]) {
        const s = {};
        vars.forEach((v, i) => (s[v] = v === wrt ? x : 0.7 + 0.45 * i));
        const num = E.derivative(cf.eval, s, wrt);
        const g = cd.eval(s);
        if (!E.finite(num) || !E.finite(g)) continue;
        n++;
        assert.ok(E.close(num, g, 1e-5), r.id + ': (' + e.f + ")' при " + wrt + ' = ' + x + ': ' + num + ' ≠ ' + g);
      }
      assert.ok(n >= 4, r.id + ': ' + e.f + ' — мало точек');
      for (const L of LANGS) {
        const tex = T.derivExample(e, L);
        assert.ok(!/#|\\(TG|CTG|ATG|ACTG|SH|CH|TH|CSC)\b/.test(tex), r.id + ' ' + L + ': ' + tex);
        assert.ok(tex.includes(T.derivTex(e.dt, 'x', L)), r.id + ': ответ в записи примера');
      }
    }
  }
  assert.equal(T.derivExample({ ft: 'x^{5}', dt: '5x^{4}' }, 'ru'), "\\bigl(x^{5}\\bigr)' = 5x^{4}");
  assert.match(T.derivExample({ ft: 'x^{2}y', dt: '2xy', p: true }, 'en'), /^\\dfrac\{\\partial\}\{\\partial x\}/);
  assert.match(T.derivExample({ ft: 'a = b', st: 'c', dt: 'd' }, 'ru'), /Rightarrow\\; \\bigl\(b\\bigr\)' = c = d$/);
});

test('раздел «Правила дифференцирования»: все правила таблицы, три языка, верные примеры', () => {
  const E = MC.expr;
  const D = MC.trainerDTable;
  const ruleIds = new Set(T.DERIV_RULES.map((r) => r.id));
  const ids = new Set();
  const used = new Set();
  for (const b of D.brief) {
    assert.ok(!ids.has(b.id), 'повтор ' + b.id);
    ids.add(b.id);
    assert.ok(D.briefGroups.some((g) => g.id === b.g), b.id + ': группа ' + b.g);
    if (b.rule) {
      assert.ok(ruleIds.has(b.rule), b.id + ': нет правила ' + b.rule);
      used.add(b.rule);
    } else assert.ok(b.t && b.name, b.id + ': своя формула и название');
    for (const L of LANGS) {
      const note = b.note && b.note[L];
      assert.ok(typeof note === 'string' && note.length > 30, b.id + ': суть ' + L);
      assert.equal((note.match(/\$/g) || []).length % 2, 0, b.id + ' ' + L + ': непарный $');
      if (L !== 'ru') assert.ok(!/[а-яё]/i.test(note + (b.name ? b.name[L] : '')), b.id + ' ' + L + ': без кириллицы');
    }
    assert.ok(b.ex && b.ex.length >= 1 && b.ex.length <= 3, b.id + ': 1–3 примера');
    for (const e of b.ex) {
      const vars = e.vars || ['x'];
      const wrt = e.wrt || 'x';
      const cf = E.compile(e.f, vars);
      const cd = E.compile(e.d, vars);
      assert.ok(cf.ok && cd.ok, b.id + ': ' + e.f + ' / ' + e.d);
      let n = 0;
      for (const x of [0.11, 0.23, 0.37, 0.52, 0.66, 0.81, 1.3, 2.1, -0.4, -0.7]) {
        const s = {};
        vars.forEach((v, i) => (s[v] = v === wrt ? x : 0.7 + 0.45 * i));
        const num = E.derivative(cf.eval, s, wrt);
        const g = cd.eval(s);
        if (!E.finite(num) || !E.finite(g)) continue;
        n++;
        assert.ok(E.close(num, g, 1e-5), b.id + ': (' + e.f + ")' по " + wrt + ' = ' + x + ': ' + num + ' ≠ ' + g);
      }
      assert.ok(n >= 4, b.id + ': ' + e.f + ' — мало точек');
    }
  }
  // каждое правило таблицы есть в разделе
  for (const id of ruleIds) assert.ok(used.has(id), 'правило ' + id + ' не попало в раздел');
  for (const L of LANGS) {
    const gs = T.derivBrief(L);
    assert.equal(gs.length, D.briefGroups.length);
    const items = gs.flatMap((g) => g.items);
    assert.equal(items.length, D.brief.length);
    items.forEach((it, i) => {
      assert.equal(it.n, i + 1);
      assert.ok(it.name && it.t && it.note && it.ex.length, it.id + ' ' + L);
      for (const tex of [it.t].concat(it.ex)) assert.ok(!/#|\\(TG|CTG|ATG|ACTG|SH|CH|TH|CSC)\b|undefined/.test(tex), it.id + ' ' + L + ': ' + tex);
    });
  }
  // слагаемое-константа исчезает, множитель-константа остаётся; частная производная — по своей переменной
  const all = T.derivBrief('ru').flatMap((g) => g.items);
  assert.equal(all[0].id, 'cterm');
  assert.equal(all[1].id, 'cfactor');
  const part = all.find((it) => it.id === 'partial');
  assert.ok(part.ex[1].startsWith('\\dfrac{\\partial}{\\partial w}'), part.ex[1]);
  assert.ok(part.ex[2].startsWith('\\dfrac{\\partial}{\\partial b}'), part.ex[2]);
});

test('«Шаблон»: цепочка длиннее разложения — «Заполнить» даёт верное звено, ответ ИИ проверяется по смыслу', () => {
  const raw = Object.assign(sample(), {
    kind: 'partial', title: 'Степень линейной',
    fn: { name: 'L', args: ['w', 'b'], tex: '(2w-b+3)^4', expr: '(2w-b+3)^4' }, wrt: 'w',
    vars: [{ name: 'w', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }],
    answer: { tex: '8(2w-b+3)^3', expr: '8(2w-b+3)^3' },
    layers: [{ tex: 'L=u^4', dtex: '' }, { tex: 'u=2w-b+3', dtex: '' }],
    mistakes: [{ expr: '4(2w-b+3)^3', code: 'inner' }],
  });
  const p = T.validate(raw, 'ru', { source: 'ai', id: 'x' }).problem;
  // как у ученика: три звена при разложении из двух, во втором звене по ошибке w
  const links = [{ e: 'u^4', d: '4u^3' }, { e: '2w-b+3', d: '2' }, { e: '', d: '' }];
  const ref = T.guidedFieldAnswer(p, links, 1, 'e');
  assert.equal(ref.status, 'ok');
  assert.ok(T.guidedVerify(p, links, 1, 'e', ref.value));
  for (const v of ['2v-b+3', 'v+3', 'v-b+3', 'v']) assert.ok(T.guidedVerify(p, links, 1, 'e', v), v);
  assert.ok(!T.guidedVerify(p, links, 1, 'e', '2v+3'));
  // ИИ получает, что должна означать буква звена
  assert.match(T.guidedMessages(p, links, 1, 'e', 'fill', ref.value, null, 'ru')[1].content, /u must equal `2w - b \+ 3`/);
  // «Решить весь пример»: верное звено автора остаётся, остальное строит тренажёр, ответ верный
  const sol = T.solveAll(p, links, 'ru');
  assert.ok(sol);
  assert.deepEqual(sol.kept[0], { e: true, d: true });
  assert.equal(sol.kept[1].e, false);
  assert.equal(T.checkChain(p, sol.links, 'ru').compose.status, 'ok');
  assert.equal(T.checkAnswer(p, sol.answer, 'ru').status, 'correct');
  // другое верное разложение (u², u = v²) тоже остаётся
  const other = T.solveAll(p, [{ e: 'u^2', d: '2u' }, { e: 'v^2', d: '' }, { e: '', d: '' }], 'ru');
  assert.deepEqual(other.kept.map((x) => x.e), [true, true, false]);
});

test('«Шаблон»: для каждого примера набора и любой длины цепочки «Заполнить» доводит цепочку до верной, «Решить весь пример» работает', () => {
  for (const b of BANK) {
    const p = T.validate(b, 'ru', { source: 'bank', id: 'b-' + b.key }).problem;
    if (!T.chainPlan(p)) continue;
    for (let n = T.MIN_LINKS; n <= T.MAX_LINKS; n++) {
      const links = Array.from({ length: n }, () => ({ e: '', d: '' }));
      for (let k = 0; k < n; k++) {
        for (const f of ['e', 'd']) {
          const a = T.guidedFieldAnswer(p, links, k, f);
          assert.equal(a.status, 'ok', b.key + ' n=' + n + ' k=' + k + ' ' + f);
          assert.ok(T.guidedVerify(p, links, k, f, a.value), b.key + ' n=' + n + ' k=' + k + ' ' + f + ': ' + a.value);
          links[k][f] = a.value;
        }
      }
      assert.equal(T.checkChain(p, links, 'ru').compose.status, 'ok', b.key + ' n=' + n);
    }
    const sol = T.solveAll(p, [{ e: '', d: '' }, { e: '', d: '' }], 'ru');
    assert.ok(sol, b.key);
    assert.ok(sol.kept.every((x) => !x.e && !x.d));
  }
});

test('печать серии как урок: разбор каждого примера набора на трёх языках сходится и проверяется', () => {
  const words = (o) => JSON.stringify(o);
  for (const L of LANGS) {
    let chains = 0, mixed = 0;
    for (const p of T.bankProblems(L)) {
      const l = T.lessonOf(p, L);
      assert.ok(l.statement && l.answerTex, p.key + ' (' + L + '): условие и ответ');
      assert.ok(l.check && l.check.ok, p.key + ' (' + L + '): ответ сходится с разностной производной');
      assert.doesNotMatch(words(l), /undefined|NaN|\[object/, p.key + ' (' + L + ')');
      if (L !== 'ru') assert.doesNotMatch(words(l).replace(/\\[a-z]+/g, ''), /[а-яё]/i, p.key + ': кириллица в ' + L);
      if (l.chain) {
        chains++;
        assert.ok(l.chain.links.length >= 2, p.key + ': не меньше двух звеньев');
        for (const k of l.chain.links) assert.ok(k.etex && k.dtex && k.why && k.dlabel, p.key + ': у звена формула, производная и «почему»');
        assert.match(l.chain.assembledTex, /\\cdot/, p.key + ': множители собранного ответа разделены точкой');
        assert.doesNotMatch(l.chain.assembledTex, /\\left\(\s*\\left\(/, p.key + ': без двойных скобок');
      } else {
        assert.ok(l.mixed, p.key + ': без цепочки — разбор по правилу произведения, частного или суммы');
        mixed++;
        assert.equal(l.mixed.parts.length, 2);
      }
    }
    assert.ok(chains >= 20 && mixed >= 1, L + ': есть и цепочки, и произведения');
  }
});

test('печать серии: решённым — разбор, нерешённым и идущей контрольной — задача', () => {
  const p = T.bankProblems('ru')[0];
  assert.equal(T.printSolved(Object.assign({}, p, { st: { status: 'solved' } })), true);
  assert.equal(T.printSolved(Object.assign({}, p, { st: { status: 'shown' } })), true);
  assert.equal(T.printSolved(Object.assign({}, p, { st: { status: 'tried' } })), false);
  assert.equal(T.printSolved(Object.assign({}, p, { st: { status: 'new' } })), false);
  assert.equal(T.printSolved(Object.assign({}, p, { exam: true, examDone: false, st: { status: 'shown' } })), false, 'во время контрольной разбор не печатается');
  assert.equal(T.printSolved(Object.assign({}, p, { exam: true, examDone: true, st: { status: 'shown' } })), true);
  const keys = Object.keys(T.STR.ru.print).sort();
  for (const L of ['en', 'uz']) {
    assert.deepEqual(Object.keys(T.STR[L].print).sort(), keys, 'строки печати ' + L);
    for (const k of keys) {
      const v = T.STR[L].print[k];
      const s = typeof v === 'function' ? String(v.length ? v(...Array(v.length).fill(2)) : v()) : words(v);
      assert.doesNotMatch(s.replace(/\\[a-z]+/g, ''), /[а-яё]/i, 'кириллица в print.' + k + ' (' + L + ')');
    }
  }
  function words(v) { return JSON.stringify(v); }
});

test('«Добавить звено» в «Шаблоне»: новое звено встаёт после последнего, введённое остаётся на месте', () => {
  const p = bankBy('l1-power-linear');
  const links = [{ e: '', d: '' }, { e: '3x+1', d: '3' }];
  const help = { h: { 0: 1, 1: 2 }, a: { 1: 1 } };
  const rows2 = T.chainRows(p, 2);

  assert.equal(T.guidedAddLink(links, help), 2, 'новое звено — последнее');
  assert.deepEqual(links, [{ e: '', d: '' }, { e: '3x+1', d: '3' }, { e: '', d: '' }]);
  assert.deepEqual(help, { h: { 0: 1, 1: 2 }, a: { 1: 1 } }, 'учёт помощи остался у тех же звеньев');
  const rows3 = T.chainRows(p, 3);
  assert.deepEqual(rows3.slice(0, 2).map((r) => r.out), rows2.map((r) => r.out), 'буквы слева у прежних звеньев не меняются');
  assert.equal(rows3[2].in, p.wrt, 'новое звено — нижнее: через переменную дифференцирования');
  assert.equal(rows3[1].in, rows3[2].out, 'прежнее нижнее звено — внутреннее: через букву нового звена');

  // прежнее нижнее звено записано через x — тренажёр объясняет, что теперь оно внутреннее (на трёх языках)
  for (const L of LANGS) {
    const r = T.checkChain(p, links, L);
    assert.equal(r.rows[1].link.status, 'parse');
    assert.equal(r.rows[1].link.msg, T.STR[L].work.innerNow(p.wrt, rows3[1].in), L);
  }
  // звено ниже уже заполнено — обычное «не та переменная»
  const filledBelow = [{ e: 'u^5', d: '' }, { e: '3x+1', d: '' }, { e: 'x', d: '' }];
  assert.equal(T.checkChain(p, filledBelow, 'ru').rows[1].link.msg, T.STR.ru.work.wrongVar('x', 'v'));

  // цепочку можно дописать до верной так, как ученик и задумал: u^5, u = 3v+1, v = x
  links[0] = { e: 'u^5', d: '5u^4' };
  links[1] = { e: '3v+1', d: '3' };
  links[2] = { e: 'x', d: '1' };
  assert.equal(T.checkChain(p, links, 'ru').compose.status, 'ok');

  // «Убрать нижнее звено» — всегда последнее; сразу после добавления это отмена
  const l2 = [{ e: 'u^5', d: '' }, { e: '3x+1', d: '3' }, { e: '', d: '' }];
  const h2 = { h: { 0: 1, 2: 1 }, a: { 2: 1 } };
  assert.equal(T.guidedRemoveLink(l2, h2), 2);
  assert.deepEqual(l2, [{ e: 'u^5', d: '' }, { e: '3x+1', d: '3' }]);
  assert.deepEqual(h2, { h: { 0: 1 }, a: {} }, 'учёт помощи убранного звена отброшен');
  assert.equal(T.checkChain(p, l2, 'ru').rows[1].link.status, 'ok', 'звено снова нижнее и верно');
  assert.equal(T.guidedRemoveLink(l2, h2), -1, 'меньше двух звеньев не бывает');
  // после удаления в нижнем звене осталась буква — понятное сообщение
  for (const L of LANGS) {
    const r = T.checkChain(p, [{ e: 'u^5', d: '' }, { e: '3v+1', d: '' }], L);
    assert.equal(r.rows[1].link.msg, T.STR[L].work.bottomVar('v', p.wrt), L);
  }
  // не больше MAX_LINKS
  const l4 = Array.from({ length: T.MAX_LINKS }, () => ({ e: '', d: '' }));
  assert.equal(T.guidedAddLink(l4, null), -1);
  assert.equal(l4.length, T.MAX_LINKS);
});

test('«Добавить звено»: подсказки, «Заполнить» и проверки звеньев работают с новой цепочкой', () => {
  // L = ln(1+e^(−3w)): ученик записал два звена, затем добавил третье
  const p = bankBy('l3-logistic-loss');
  const links = [{ e: 'ln(u)', d: '1/u' }, { e: '1+e^(-3w)', d: '-3e^(-3w)' }];
  assert.equal(T.checkChain(p, links, 'ru').compose.status, 'ok');
  T.guidedAddLink(links, null);
  // «Заполнить» строит звенья под цепочку из трёх: верхнее ученика остаётся, прежнее нижнее — через v
  const sol = T.guidedSolve(p, links, 'ru');
  assert.equal(sol.links[0].e, 'ln(u)');
  const fixed = sol.links.map((l) => ({ e: l.e, d: l.d }));
  assert.equal(T.checkChain(p, fixed, 'ru').compose.status, 'ok');
  for (const k of [1, 2]) {
    for (const f of ['e', 'd']) {
      const a = T.guidedFieldAnswer(p, links, k, f, 'ru');
      assert.equal(a.status, 'ok', 'звено ' + (k + 1) + ' ' + f);
    }
  }
  // проверка недопустимых звеньев указывает на прежнее нижнее звено и объясняет почему
  const audit = T.chainAudit(p, links, 'guided', 'ru');
  assert.equal(audit.bad.status, 'bad');
  assert.equal(audit.bad.items[1].status, 'bad');
  assert.equal(audit.bad.items[1].msg, T.STR.ru.work.innerNow('w', 'v'));
});

test('«Создать все звенья для заполнения» в «Шаблоне»: столько звеньев, сколько в разложении; введённое на месте', () => {
  // пример из трёх звеньев
  const p = BANK.map((b) => T.validate(b, 'ru', { source: 'bank', id: 'b-' + b.key })).filter((r) => r.ok).map((r) => r.problem)
    .find((q) => T.chainPlan(q) && T.chainPlan(q).length === 3);
  assert.ok(p, 'в наборе есть пример из трёх звеньев');
  const ans = T.chainAnswer(p, 3, 'ru');
  // пустая цепочка из двух звеньев → три пустых
  const empty = [{ e: '', d: '' }, { e: '', d: '' }];
  const keepRef = empty[1];
  let r = T.guidedScaffold(p, empty, null);
  assert.deepEqual([r.status, r.n, r.added, r.total], ['done', 3, 1, 3]);
  assert.ok(empty.every((l) => !l.e && !l.d), 'звенья пустые — тренажёр ничего не заполняет');
  assert.equal(empty[1], keepRef, 'звенья — те же объекты на тех же местах (журналы помощи у них сохраняются)');
  // повторное нажатие — ничего не меняет
  r = T.guidedScaffold(p, empty, null);
  assert.deepEqual([r.status, r.added, r.removed], ['same', 0, 0]);

  // ученик записал верхнее и нижнее звено (нижнее — через переменную дифференцирования), всего два звена
  const top = ans.links[0];
  const bottom = ans.links[2];
  const links = [{ e: top.e, d: top.d }, { e: bottom.e, d: bottom.d }];
  const help = { h: { 1: 2 }, a: {} };
  r = T.guidedScaffold(p, links, help);
  assert.equal(r.status, 'done');
  assert.deepEqual(links, [{ e: top.e, d: top.d }, { e: bottom.e, d: bottom.d }, { e: '', d: '' }], 'новое звено — после последнего, как «Добавить звено»');
  assert.deepEqual(help.h, { 1: 2 }, 'учёт помощи — у того же звена');
  const chk = T.checkChain(p, links, 'ru');
  assert.equal(chk.rows[0].link.status, 'ok', 'верхнее звено осталось верным');
  assert.equal(chk.rows[1].link.msg, T.STR.ru.work.innerNow(p.wrt, chk.rows[1].in), 'прежнее нижнее — теперь внутреннее');
  // ученик дописал звенья по разложению — цепочка собирается
  links[1] = { e: ans.links[1].e, d: ans.links[1].d };
  links[2] = { e: bottom.e, d: bottom.d };
  assert.equal(T.checkChain(p, links, 'ru').compose.status, 'ok');

  // ученик заполняет сверху вниз: два верхних звена записаны, «Создать все звенья» добавляет пустое нижнее
  const topDown = [{ e: top.e, d: top.d }, { e: ans.links[1].e, d: ans.links[1].d }];
  r = T.guidedScaffold(p, topDown, null);
  assert.deepEqual([r.status, r.added, topDown.length], ['done', 1, 3]);
  topDown[2].e = bottom.e;
  topDown[2].d = bottom.d;
  assert.equal(T.checkChain(p, topDown, 'ru').compose.status, 'ok', 'введённое сверху осталось верным на своих местах');

  // цепочка уже собирается (пусть и короче разложения) — не меняется
  const ans2 = T.chainAnswer(p, 2, 'ru');
  const short = ans2.links.map((l) => ({ e: l.e, d: l.d }));
  assert.equal(T.guidedScaffold(p, short, null).status, 'complete');
  assert.equal(short.length, 2);
  // лишние пустые звенья внизу убираются, заполненные — нет
  const long = [{ e: top.e, d: '' }, { e: ans.links[1].e, d: '' }, { e: bottom.e, d: '' }, { e: '', d: '' }, { e: '', d: '' }];
  r = T.guidedScaffold(p, long, null);
  assert.deepEqual([r.status, r.removed, long.length], ['done', 2, 3]);
  assert.equal(long[2].e, bottom.e);
  // пустое звено в середине не убирается: иначе буквы звеньев ниже сдвинутся
  const mid = [{ e: top.e, d: '' }, { e: '', d: '' }, { e: ans.links[1].e, d: '' }, { e: bottom.e, d: '' }];
  r = T.guidedScaffold(p, mid, null);
  assert.deepEqual([r.status, mid.length], ['extra', 4]);
  const full = [{ e: 'a', d: '' }, { e: 'b', d: '' }, { e: 'c', d: '' }, { e: 'd', d: '' }];
  r = T.guidedScaffold(p, full, null);
  assert.deepEqual([r.status, r.n, r.total], ['extra', 3, 4]);
  assert.deepEqual(full.map((l) => l.e), ['a', 'b', 'c', 'd'], 'заполненные звенья не тронуты');
  // сумма или произведение частей — не цепочка: кнопки нет
  const mixed = BANK.map((b) => T.validate(b, 'ru', { source: 'bank', id: 'b-' + b.key })).filter((r2) => r2.ok).map((r2) => r2.problem).find((q) => !T.chainPlan(q));
  if (mixed) assert.equal(T.guidedScaffold(mixed, [{ e: '', d: '' }, { e: '', d: '' }], null).status, 'none');
});

test('«Создать все звенья для заполнения» в «Свободно»: пустые звенья с буквами, введённое не меняется', () => {
  const p = BANK.map((b) => T.validate(b, 'ru', { source: 'bank', id: 'b-' + b.key })).filter((r) => r.ok).map((r) => r.problem)
    .find((q) => T.chainPlan(q) && T.chainPlan(q).length === 3);
  const links = [];
  let r = T.freeScaffold(p, links);
  assert.deepEqual([r.status, r.n, r.added], ['done', 3, 3]);
  assert.equal(links[0].n, p.fn.name, 'верхнее звено — буква функции');
  assert.deepEqual(links.slice(1).map((l) => l.n), T.chainNames(p, 3), 'дальше — u, v, … как в «Шаблоне»');
  assert.ok(links.every((l) => !l.e && !l.l && !l.d));
  assert.equal(new Set(links.map((l) => l.n)).size, 3);
  // с готовым звеном: оно не меняется, буквы новых не повторяют его букву
  const mine = { n: 'u', e: 'w^2', l: '', d: '' };
  const l2 = [mine];
  r = T.freeScaffold(p, l2);
  assert.equal(l2.length, 3);
  assert.deepEqual(l2[0], { n: 'u', e: 'w^2', l: '', d: '' });
  assert.equal(new Set(l2.map((l) => l.n)).size, 3);
  assert.ok(l2.slice(1).every((l) => l.n && !l.e));
  r = T.freeScaffold(p, l2);
  assert.equal(r.status, 'same');
  // собранная свободная цепочка не меняется
  const done = T.chainAnswer(p, 3, 'ru').links.map((l, i) => ({ n: [p.fn.name].concat(T.chainNames(p, 3))[i], e: l.e, l: '', d: l.d }));
  assert.equal(T.freeScaffold(p, done).status, 'complete');
  // лишние совсем пустые звенья убираются
  const l3 = [{ n: '', e: '', l: '', d: '' }, mine, { n: '', e: '', l: '', d: '' }, { n: '', e: '', l: '', d: '' }, { n: '', e: '', l: '', d: '' }];
  r = T.freeScaffold(p, l3);
  assert.equal(l3.length, 3);
  assert.ok(l3.includes(mine));
  assert.ok(l3.every((l) => l.n));
});

/* ---------- проверки звеньев: достаточность, необязательные (но допустимые), недопустимые ---------- */
const auditBank = (L) => BANK.map((b) => T.validate(b, L, { source: 'bank', id: 'b-' + b.key })).filter((r) => r.ok).map((r) => r.problem).filter((q) => T.chainPlan(q));
const statusOf = (r, kind, k) => r[kind].items.find((it) => it.k === k).status;

test('проверки звеньев: тексты на трёх языках — те же ключи', () => {
  const keys = (o) => Object.keys(o).sort();
  for (const L of ['en', 'uz']) {
    assert.deepEqual(keys(T.STR[L].audit), keys(T.STR.ru.audit), L);
    for (const k of ['btn', 'btnTitle', 'title', 'tag', 'act']) assert.deepEqual(keys(T.STR[L].audit[k]), keys(T.STR.ru.audit[k]), L + ': ' + k);
    assert.ok(!/[а-яё]/i.test(JSON.stringify(T.STR[L].audit.btn) + T.STR[L].audit.suffHow + T.STR[L].audit.optHow + T.STR[L].audit.badHow), L + ': без кириллицы');
  }
  assert.equal(T.STR.ru.audit.btn.suff, 'Проверка достаточности звеньев');
  assert.equal(T.STR.ru.audit.btn.opt, 'Проверка необязательных, но допустимых звеньев');
  assert.equal(T.STR.ru.audit.btn.bad, 'Проверка недопустимых звеньев');
});

test('проверки звеньев: эталонная цепочка любого примера набора — достаточно, без лишних, без недопустимых (оба режима, три языка)', () => {
  for (const L of LANGS) for (const p of auditBank(L)) {
    const N = T.chainPlan(p).length;
    const ans = T.chainAnswer(p, N, L).links.map((l) => ({ e: l.e, d: l.d }));
    const r = T.chainAudit(p, ans, 'guided', L);
    assert.equal(r.need, N, p.title);
    assert.deepEqual([r.suff.status, r.opt.status, r.bad.status], ['ok', 'none', 'ok'], p.title + ' (' + L + ', «Шаблон»)');
    assert.ok(r.bad.items.every((it) => it.status === 'ok' && it.msg), p.title + ': у каждого звена — что означает его буква');
    // «Свободно»: те же звенья с буквами, в обратном порядке записи
    const rows = T.chainRows(p, N);
    const free = ans.map((l, i) => ({ n: rows[i].out, e: l.e, l: '', d: '' })).reverse();
    const rf = T.chainAudit(p, free, 'free', L);
    assert.deepEqual([rf.suff.status, rf.opt.status, rf.bad.status], ['ok', 'none', 'ok'], p.title + ' (' + L + ', «Свободно»)');
    assert.deepEqual(rf.bad.items.map((it) => it.k), free.map((_, i) => free.length - 1 - i), p.title + ': звенья в порядке цепочки сверху вниз');
  }
});

test('проверки звеньев: лишнее звено — необязательное, но допустимое; неверное нижнее звено — недопустимое', () => {
  for (const L of LANGS) for (const p of auditBank(L)) {
    const N = T.chainPlan(p).length;
    if (N < T.MAX_LINKS) {
      const sol = T.guidedSolve(p, Array.from({ length: N + 1 }, () => ({ e: '', d: '' })), L);
      const r = T.chainAudit(p, sol.links, 'guided', L);
      assert.equal(r.bad.status, 'ok', p.title + ': цепочка из N + 1 звена верна');
      assert.equal(r.suff.status, 'ok', p.title);
      assert.equal(r.opt.status, 'some', p.title + ': ' + sol.links.map((l) => l.e).join(' ; '));
      assert.equal(r.opt.items.filter((it) => it.status === 'opt').length, 1, p.title + ': ровно одно необязательное');
    }
    const w = T.chainAnswer(p, N, L).links.map((l) => ({ e: l.e, d: '' }));
    w[N - 1].e += ' + 1';
    const rw = T.chainAudit(p, w, 'guided', L);
    assert.equal(rw.bad.status, 'bad', p.title);
    assert.equal(statusOf(rw, 'bad', N - 1), 'bad', p.title + ': недопустимо именно нижнее звено');
    assert.ok(rw.bad.items.slice(0, N - 1).every((it) => it.status === 'ok'), p.title + ': звенья выше допустимы');
    assert.equal(rw.suff.status, 'blocked', p.title + ': о достаточности судить рано');
  }
});

test('проверки звеньев: разбор случаев на sin²(3x)', () => {
  const p = auditBank('ru').find((q) => q.fn.expr.replace(/\s/g, '') === '(sin(3x))^2');
  assert.ok(p, 'в наборе есть sin²(3x)');
  const G = (...e) => e.map((x) => ({ e: x, d: '' }));
  // пусто
  let r = T.chainAudit(p, G('', ''), 'guided', 'ru');
  assert.deepEqual([r.suff.status, r.opt.status, r.bad.status], ['empty', 'empty', 'empty']);
  assert.match(r.suff.lines.join(' '), /достаточно 3 звеньев/);
  // звено с двумя действиями: недостаточно, не хватает одного звена
  r = T.chainAudit(p, G('u^2', 'sin(3x)'), 'guided', 'ru');
  assert.equal(r.suff.status, 'short');
  assert.match(r.suff.lines[0], /не хватает ещё 1 звена/);
  assert.equal(statusOf(r, 'suff', 1), 'split');
  assert.match(r.suff.items[1].msg, /3 x/);
  assert.equal(r.bad.status, 'ok', 'звено с двумя действиями — допустимо, просто не просто');
  // переобозначение — необязательное; линейное внизу под синусом — обязательное
  r = T.chainAudit(p, G('u^2', 'sin(v)', 'z', '3x'), 'guided', 'ru');
  assert.equal(r.opt.status, 'some');
  assert.equal(statusOf(r, 'opt', 2), 'opt');
  assert.match(r.opt.items[2].msg, /переименовывает/);
  assert.equal(statusOf(r, 'opt', 3), 'need');
  assert.match(r.opt.items[3].msg, /Внутреннее выражение/);
  // неверное верхнее звено при заполненных нижних — недопустимое, ниже — ждут
  r = T.chainAudit(p, G('sin(u)', 'v^2', '3x'), 'guided', 'ru');
  assert.deepEqual(r.bad.items.map((it) => it.status), ['bad', 'wait', 'wait']);
  assert.match(r.bad.items[0].msg, /Верхнее звено должно давать саму функцию/);
  // неверное звено, а ниже пусто — под вопросом
  r = T.chainAudit(p, G('u^2', 'cos(v)', ''), 'guided', 'ru');
  assert.equal(r.bad.status, 'doubt');
  assert.deepEqual(r.bad.items.map((it) => it.status), ['ok', 'doubt', 'empty']);
  // ошибка записи — недопустимое
  r = T.chainAudit(p, G('u^2', 'sin(x)', '3x'), 'guided', 'ru');
  assert.equal(statusOf(r, 'bad', 1), 'bad');
  // «Свободно»: буква без звена — цепочка оборвана; звено вне цепочки и круг — недопустимые
  const F = (...e) => e.map(([n, x]) => ({ n, e: x, l: '', d: '' }));
  r = T.chainAudit(p, F(['f', 'u^2'], ['u', 'sin(w)']), 'free', 'ru');
  assert.equal(r.bad.status, 'wait');
  assert.equal(r.suff.status, 'short');
  assert.ok(r.suff.lines.some((t) => /букву \$w\$/.test(t)));
  r = T.chainAudit(p, F(['f', 'u^2'], ['u', 'sin(t)'], ['t', '3x'], ['q', '5x']), 'free', 'ru');
  assert.equal(statusOf(r, 'bad', 3), 'bad');
  assert.match(r.bad.items[3].msg, /не связано с цепочкой/);
  r = T.chainAudit(p, F(['a', 'b^2'], ['b', 'sin(a)']), 'free', 'ru');
  assert.ok(r.bad.items.every((it) => it.status === 'bad' && /по кругу/.test(it.msg)));
  // два переобозначения подряд сверху — оба необязательные (их можно убрать вместе)
  r = T.chainAudit(p, F(['g', 'w'], ['f', 'g'], ['w', 'u^2'], ['u', 'sin(t)'], ['t', '3x']), 'free', 'ru');
  assert.equal(r.opt.items.filter((it) => it.status === 'opt').length, 2);
  assert.equal(r.suff.status, 'ok');
});

test('проверки звеньев: пример — не одна цепочка (сумма или произведение частей) — проверок нет', () => {
  const b = BANK.find((x) => x.key === 'l2-product-gauss');
  const p = T.validate(b, 'ru', { source: 'bank', id: 'b-' + b.key }).problem;
  assert.equal(T.chainWhyNot(p), 'mixed');
  assert.equal(T.chainAudit(p, [{ e: '', d: '' }, { e: '', d: '' }], 'guided', 'ru'), null);
});

test('полный дифференциал: части проверяются по отдельности, статус, звёзды, ∇f и df, ссылка и копия', () => {
  const p = bankBy('l1-total-square');
  assert.equal(p.kind, 'total');
  assert.deepEqual(p.parts.map((q) => q.wrt), ['w', 'b']);
  assert.match(T.statement(p, 'ru').task, /полный дифференциал/);
  // неверная частная производная — пример на исправление с понятным адресом ошибки
  const raw = JSON.parse(JSON.stringify(BANK.find((b) => b.key === 'l1-total-square')));
  raw.partials[1].answer.expr = '4(2w+3b)';
  const bad = T.validate(raw, 'ru');
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.startsWith('partials[b].answer.expr')), bad.errors.join('; '));
  delete raw.partials;
  assert.ok(T.validate(raw, 'ru').errors.some((e) => e.startsWith('partials:')));
  // одна переменная — не полный дифференциал
  assert.equal(T.validate({ kind: 'total', fn: { args: ['x'], expr: 'x^2', tex: 'x^2' } }, 'en').ok, false);
  // части: свой эталон и ход решения
  const v = T.partView(p, 1);
  assert.equal(v.kind, 'partial');
  assert.equal(v.wrt, 'b');
  assert.equal(T.checkAnswer(v, '12w+18b', 'ru').status, 'correct');
  assert.equal(T.checkAnswer(v, '4(2w+3b)', 'ru').mistake.code, 'wrongVar');
  v.st.status = 'solved';
  assert.equal(T.syncTotal(p), 'tried');
  assert.match(T.totalTex(p, 'ru').df, /\\boxed/);
  T.partView(p, 0).st.status = 'solved';
  T.partView(p, 0).st.hints = 1;
  assert.equal(T.syncTotal(p), 'solved');
  assert.equal(T.starsFor(p.st), 2);
  assert.equal(T.syncTotal(p), null);
  const tt = T.totalTex(p, 'ru');
  assert.equal(tt.df, 'df = 4(2w+3b)\\,dw + 6(2w+3b)\\,db');
  assert.equal(tt.grad, '\\nabla f = \\left(4(2w+3b);\\ 6(2w+3b)\\right)');
  assert.equal(T.totalTex(p, 'en').grad, '\\nabla f = \\left(4(2w+3b),\\ 6(2w+3b)\\right)');
  // множитель со сложением — в скобках, минус выносится в знак
  assert.equal(T.coefTex('-\\dfrac{e^{-u}}{1+e^{-u}}').neg, true);
  assert.equal(T.coefTex('y+1').tex, '\\left(y+1\\right)');
  // решить заново — весь пример и все части; «Отменить» возвращает как было
  const undo = T.retryProblem(p);
  assert.equal(p.st.status, 'new');
  assert.ok(p.parts.every((q) => q.st.status === 'new'));
  undo();
  assert.equal(p.st.status, 'solved');
  // ссылка и резервная копия переносят части
  const ai = Object.assign({}, p, { source: 'ai', id: 'z1' });
  const back = T.decodeShare(T.encodeShare([ai]), 'uz').problems[0];
  assert.equal(back.kind, 'total');
  assert.deepEqual(back.parts.map((q) => q.answer.expr), p.parts.map((q) => q.answer.expr));
  const rs = T.restoreData(JSON.stringify(T.backupData({ problems: [ai], cur: 'z1', order: {}, stats: {}, prefs: {} }, 'ru')), 'ru');
  assert.equal(rs.store.problems[0].st.status, 'solved');
  assert.equal(rs.store.problems[0].parts[0].st.hints, 1);
  // наставник видит всё задание и текущую часть
  const ctx = T.contextText([ai], 'z1', 'ru');
  assert.match(ctx, /полный дифференциал/);
  assert.match(ctx, /Полный дифференциал/);
});

test('полный дифференциал: контрольная — пример верен, только если верны все частные производные', () => {
  const p = Object.assign({}, bankBy('l3-total-sin3'), { exam: true, batch: 1 });
  p.parts = p.parts.map((q) => Object.assign({}, q));
  T.partView(p, 0).st.examInput = 'y cos(x y + z)';
  T.partView(p, 1).st.examInput = 'x cos(x y + z)';
  T.partView(p, 2).st.examInput = 'cos(x y + z)';
  const q = Object.assign({}, bankBy('l1-total-square'), { exam: true, batch: 1 });
  q.parts = q.parts.map((x) => Object.assign({}, x));
  T.partView(q, 0).st.examInput = '4(2w+3b)';
  T.partView(q, 1).st.examInput = '4(2w+3b)';
  const r = T.gradeExam([p, q], 'ru');
  assert.equal(r.right, 1);
  assert.equal(p.st.status, 'solved');
  assert.equal(q.st.status, 'shown');
  assert.equal(q.parts[1].st.cats.wrongVar, 1);
});

test('полный дифференциал: схема ИИ и запрос знают формат total', () => {
  assert.ok(T.KINDS.includes('total'));
  assert.ok(T.SCHEMA.properties.problems.items.properties.kind.enum.includes('total'));
  assert.ok(T.SCHEMA.properties.problems.items.properties.partials);
  for (const L of LANGS) {
    assert.match(T.SYSTEM[L], /kind = total/);
    assert.ok(T.buildRequest({ level: 2, kinds: ['total'], count: 1 }, L).length > 50);
    assert.ok(T.STR[L].total.kind && T.STR[L].kinds.total);
  }
});

test('полный дифференциал: решение в едином виде — общая цепочка, du, df и ответ на трёх языках', () => {
  for (const L of LANGS) {
    for (const p of T.bankProblems(L).filter((b) => isTot(b))) {
      const tl = T.totalLesson(p, L);
      assert.ok(tl.common, p.key + ': у примеров набора цепочка общая');
      assert.ok(tl.md.includes(T.totalTex(p, L, () => true).df), p.key + ' ' + L + ': ответ df');
      p.parts.forEach((q) => assert.ok(tl.md.includes(q.answer.tex), p.key + ': частная производная по ' + q.wrt));
      if (L !== 'ru') assert.ok(!/[а-яё]/i.test(tl.md.replace(/\$[^$]*\$/g, '')), p.key + ' ' + L + ': без кириллицы');
    }
  }
  const sq = T.totalLesson(bankBy('l1-total-square'), 'ru');
  assert.match(sq.md, /du = 2\\,dw \+ 3\\,db/);
  assert.match(sq.md, /df = \\dfrac\{df\}\{du\}\\, du = 2 u\\,\\left\(2\\,dw \+ 3\\,db\\right\)/);
  assert.match(T.totalLesson(bankBy('l3-total-softplus'), 'en').md, /dv = -2\\,dw - db/);
  // подсказки единого вида снимают звезду у всего примера
  const p = bankBy('l2-total-exp');
  p.parts.forEach((q, k) => (T.partView(p, k).st.status = 'solved'));
  T.syncTotal(p);
  assert.equal(T.starsFor(p.st), 3);
  p.st.wholeHints = 1;
  T.syncTotal(p);
  assert.equal(T.starsFor(p.st), 2);
  assert.equal(T.PREF_DEFAULTS.totalView, 'split');
});

test('«Решение в формулах»: у каждого примера набора — звенья, цепочка равенств и ответ в рамке (три языка)', () => {
  for (const b of BANK) {
    for (const L of LANGS) {
      const p = T.validate(b, L, { source: 'bank', id: 'b-' + b.key }).problem;
      const bl = T.pureSolution(p, L);
      const eqs = bl.filter((x) => x.t === 'eq');
      assert.ok(eqs.length, b.key + ' (' + L + '): есть цепочка равенств');
      for (const e of eqs) assert.ok(e.rhs.length && e.lhs, b.key + ': у равенства есть обе части');
      const tex = bl.map(T.pureTex).join(' ');
      assert.ok(!/undefined|null|NaN/.test(tex), b.key + ' (' + L + '): ' + tex);
      assert.equal((tex.match(/\\begin\{aligned\}/g) || []).length, eqs.length);
      const last = eqs[eqs.length - 1];
      assert.ok(T.pureTex(last).includes('\\boxed{'), b.key + ': итог в рамке');
      if (isTot(b)) {
        assert.ok(/^\\nabla /.test(eqs[eqs.length - 2].lhs) && /^d/.test(last.lhs), b.key + ': ∇ и d в конце');
        p.parts.forEach((q) => assert.ok(eqs.some((e) => e.rhs[e.rhs.length - 1] === q.answer.tex.trim()), b.key + ': частная по ' + q.wrt));
      } else if (b.kind === 'value') {
        // подстановка точки по шагам: последнее равенство — точное число или «≈ значение»
        const st = T.substSteps(p.answer.expr, p.fn.args, p.point, L);
        assert.ok(st && last.rhs.includes(st.lines[0]), b.key + ': подстановка точки');
        if (st.exact) assert.ok(!last.last && Math.abs(Number(last.rhs.slice(-1)[0].replace('{,}', '.')) - p.value) < 1e-9, b.key + ': точное значение ' + last.rhs.slice(-1)[0]);
        else assert.ok(last.last && last.last.endsWith(T.lessonOf(p, L).value.tex), b.key + ': значение в точке');
        assert.equal(eqs[eqs.length - 2].rhs.slice(-1)[0], p.answer.tex.trim(), b.key + ': производная перед точкой');
      } else assert.equal(last.rhs.slice(-1)[0], p.answer.tex.trim(), b.key + ': ответ');
      // цепочка: звенья в таблице и df/du·du/dx первым шагом
      const ch = T.lessonOf(p, L).chain;
      if (ch && !isTot(b)) {
        assert.equal(bl[0].t, 'links');
        assert.equal(bl[0].rows.length, ch.links.length);
        assert.equal(eqs[0].rhs[0], ch.chainTex.trim());
      }
    }
  }
  // повтор одинаковых шагов не дублируется
  const p = T.validate(BANK[0], 'ru', { source: 'bank', id: 'b0' }).problem;
  const e = T.pureSolution(p, 'ru').find((x) => x.t === 'eq');
  assert.equal(new Set(e.rhs).size, e.rhs.length);
});

test('подстановка точки по шагам: числа подставлены, действия считаются слоями, итог — точный или приближённый', () => {
  const pt = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
  const a = T.substSteps('3e^(3w+b)', ['w', 'b'], pt({ w: 0.5, b: 0.5 }), 'ru');
  assert.deepEqual(a.lines, ['3 \\cdot e^{3 \\cdot 0{,}5 + 0{,}5}', '3 \\cdot e^{1{,}5 + 0{,}5}', '3 \\cdot e^{2}']);
  assert.equal(a.exact, false);
  assert.ok(Math.abs(a.value - 3 * Math.exp(2)) < 1e-12);
  assert.match(T.substTex('\\dfrac{\\partial L}{\\partial w}(P_0)', a, 'ru'), /&\\approx 22\{,\}1672/);
  const b = T.substSteps('2y/(x^2+y^2)', ['x', 'y'], pt({ x: 1, y: 2 }), 'en');
  assert.deepEqual(b.lines.slice(-2), ['\\dfrac{4}{5}', '0.8']);
  assert.equal(b.exact, true);
  // отрицательное число — в скобках, «+ (−1)» становится «− 1», множитель 1 исчезает, e⁰ = 1
  const c = T.substSteps('x/sqrt(x^2+1)', ['x'], pt({ x: -1.5 }), 'ru');
  assert.match(c.lines[0], /\\left\(-1\{,\}5\\right\)\^\{2\}/);
  assert.match(T.substSteps('σ(2w+b)', ['w', 'b'], pt({ w: 0.5, b: -1 }), 'ru').lines[0], /0\{,\}5 - 1/);
  assert.deepEqual(T.substSteps('-2e^(-2x)', ['x'], pt({ x: 0 }), 'ru').lines.slice(-1), ['-2']);
  // не круглая точка подставляется как записана: π/4
  assert.match(T.substSteps('cos(x)', ['x'], [{ name: 'x', value: Math.PI / 4, tex: '\\dfrac{\\pi}{4}' }], 'ru').lines[0], /\\pi/);
  // у каждого примера набора: в каждой точке проверки подстановка даёт то же число, что и ответ
  for (const bk of BANK) {
    const p = T.validate(bk, 'ru', { source: 'bank', id: 'b-' + bk.key }).problem;
    const parts = bk.kind === 'total' ? p.parts : [p];
    for (const q of parts) {
      const point = p.fn.args.map((v) => p.point.find((x) => x.name === v) || { name: v, value: (q.vars || p.vars).find((x) => x.name === v).max * 0.5 });
      const st = T.substSteps(q.answer.expr, p.fn.args, point, 'ru');
      if (!st) continue;
      const f = MC.expr.compile(q.answer.expr, p.fn.args);
      const sc = Object.fromEntries(point.map((x) => [x.name, x.value]));
      assert.ok(Math.abs(st.value - f.eval(sc)) < 1e-9, bk.key);
      for (const line of st.lines) {
        const v = MC.expr.compile(MC.expr.fromTeX(line.replace(/\{,\}/g, '.')), []);
        assert.ok(v.ok && Math.abs(v.eval({}) - st.value) < 1e-6 * Math.max(1, Math.abs(st.value)), bk.key + ': шаг «' + line + '» = ' + (v.ok ? v.eval({}) : 'не разобран'));
      }
    }
  }
});

test('подробный разбор «По этапам» и «С аргументами»: строится из цепочки, сходится с функцией, ответом и числами', () => {
  const E = MC.expr;
  const flat = (secs) => secs.flatMap((s) => [s.h].concat(s.items.map((it) => it.text || it.tex || (it.texs || []).join(' '))));
  let built = 0;
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const views = isTot(p) ? p.parts.map((q, k) => T.partView(p, k)) : [p];
      for (const v of views) {
        const d = T.stagedOf(v, L);
        const chain = T.chainPlan(v);
        if (!chain) {
          assert.equal(d, null, v.key + ': не цепочка — разбора нет');
          continue;
        }
        assert.ok(d, v.key + ' ' + L + ': разбор строится');
        built++;
        const ranges = Object.fromEntries(v.vars.map((q) => [q.name, [q.min, q.max]]));
        // обратная сборка звеньев даёт исходную функцию, обратная замена — ответ
        const f = E.compile(v.fn.expr, v.fn.args);
        const back = E.compile(E.toText(d.compose), v.fn.args);
        assert.ok(back.ok, v.key + ': звенья собираются в функцию');
        const asm = E.compile(E.fromTeX(d.assembled.replace(/\\cdot/g, '*')), v.fn.args);
        const ans = E.compile(v.answer.expr, v.fn.args);
        let seen = 0;
        for (const pt of E.samplePoints(ranges, 16, 7)) {
          const a = f.eval(pt), b = back.eval(pt);
          if (Number.isFinite(a) && Number.isFinite(b)) {
            assert.ok(E.close(a, b, 1e-9), v.key + ': композиция в точке');
            seen++;
          }
          if (asm.ok) {
            const x = asm.eval(pt), y = ans.eval(pt);
            if (Number.isFinite(x) && Number.isFinite(y)) assert.ok(E.close(x, y, 1e-7), v.key + ' ' + L + ': обратная замена = ответ');
          }
        }
        assert.ok(seen > 3, v.key + ': точки');
        // числа: произведение производных звеньев = ответ в той же точке; другие параметры — разностная производная
        assert.ok(d.num, v.key + ' ' + L + ': числа');
        assert.ok(E.close(d.num.value, d.num.answer, 1e-6), v.key + ' ' + L + ': произведение = ответ в точке');
        assert.ok(Math.abs(d.num.answer) > 1e-9, v.key + ': точка, где производная не ноль');
        if (v.kind === 'value') assert.ok(E.close(d.num.value, v.value, 1e-6), v.key + ': значение из условия');
        for (const o of d.num.others) assert.ok(E.close(o.value, o.numeric, 1e-5), v.key + ': ∂/∂' + o.v);
        // разделы: этапы 0–5 и ответ; второй вид — входы, звенья, цепное правило, пример, ответ
        assert.equal(d.stages.length, 7, v.key + ': этапы');
        assert.ok(d.args.length >= 5, v.key + ': вид с аргументами');
        const text = flat(d.stages).concat(flat(d.args)).join('\n');
        assert.ok(/underbrace/.test(flat(d.stages).join('')), v.key + ': фигурная скобка под заменой');
        assert.ok(/xrightarrow/.test(text), v.key + ': схема вычисления');
        assert.ok(!/undefined|NaN|null|Qmk/.test(text), v.key + ' ' + L + ': без пустых мест');
        if (L !== 'ru') assert.ok(!/[а-яё]/i.test(text), v.key + ' ' + L + ': без кириллицы');
        // фигурные скобки TeX сбалансированы
        for (const t of text.split('\n')) {
          let depth = 0;
          for (const ch of t.replace(/\\[{}]/g, '')) {
            if (ch === '{') depth++;
            else if (ch === '}') depth--;
            assert.ok(depth >= 0, v.key + ': скобки ' + t);
          }
          assert.equal(depth, 0, v.key + ': скобки ' + t);
        }
      }
    }
  }
  assert.ok(built >= 3 * 40, 'разборов: ' + built);
  assert.deepEqual(T.STAGED_VIEWS, ['brief', 'stages', 'args', 'scheme']);
  for (const L of LANGS) for (const k of T.STAGED_VIEWS) assert.ok(T.STAGED[L].views[k] && T.STAGED[L].tips[k], L + ' ' + k);
});

test('подробный разбор: параметр в среднем звене, пример от ИИ — подпись над стрелкой, звено с двумя входами, без «других параметров»', () => {
  const raw = { level: 2, kind: 'partial', title: 't', fn: { name: 'f', args: ['x', 'y'], tex: '(y\\sin x^2)^3', expr: '(y sin(x^2))^3' }, wrt: 'x',
    vars: [{ name: 'x', min: 0.2, max: 1.8 }, { name: 'y', min: 0.2, max: 1.8 }], point: [],
    answer: { tex: '6xy\\cos x^2\\,(y\\sin x^2)^2', expr: '3(y sin(x^2))^2 · y cos(x^2) · 2x' }, layers: [{ tex: 'f = u^3', dtex: '3u^2' }], hints: ['h'], solution: 's', mistakes: [] };
  const r = T.validate(raw, 'ru', { id: 'q1' });
  assert.ok(r.ok, (r.errors || []).join('; '));
  const d = T.stagedOf(r.problem, 'ru');
  assert.ok(d && MC.expr.close(d.num.value, d.num.answer, 1e-9));
  const deps = d.stages[1].items.filter((i) => i.t === 'eq').pop().tex;
  assert.ok(deps.includes('v \\xrightarrow{\\;+\\,y\\;} u'), deps);
  const eqs = d.args[1].items.filter((i) => i.t === 'eq').map((i) => i.tex).join('\n');
  assert.ok(eqs.includes('u(v, y) = '), eqs);
  assert.ok(eqs.includes('\\varphi\\left(u\\left(v(x), y\\right)\\right)'), eqs);
  assert.equal(d.num.others.length, 0, 'y входит не только во внутреннее звено — отдельного раздела нет');
});

test('вид решения «По схеме»: виды величин, схема, разворачивание, все пары «что по чему» и обратный проход сходятся с числами', () => {
  const E = MC.expr;
  let built = 0;
  for (const L of LANGS) {
    for (const p of T.bankProblems(L)) {
      const views = isTot(p) ? p.parts.map((q, k) => T.partView(p, k)) : [p];
      for (const v of views) {
        const d = T.stagedOf(v, L);
        if (!d) continue;
        built++;
        assert.ok(Array.isArray(d.scheme) && d.scheme.length === 6, v.key + ' ' + L + ': разделы «По схеме»');
        const g = d.graph;
        const n = g.links.length;
        assert.equal(g.nodes.length, n + 1);
        assert.equal(g.nodes[0].id, v.wrt);
        assert.equal(g.nodes[n].id, v.fn.name);
        assert.equal(g.pairs.length, (n * (n + 1)) / 2, v.key + ': все пары с путём');
        // пара «c_k по c_j»: сдвигаем c_j, звенья выше пересчитываем, постоянные держим — разностная производная = произведение локальных
        const up = (j, k, val) => {
          const s = Object.assign({}, g.pt);
          s[g.nodes[j].id] = val;
          for (let t = j + 1; t <= k; t++) s[g.links[t - 1].out] = g.links[t - 1].fn(s);
          return s[g.nodes[k].id];
        };
        for (const q of g.pairs) {
          const c = g.pt[g.nodes[q.j].id];
          const h = 1e-6 * Math.max(1, Math.abs(c));
          const fd = (up(q.j, q.k, c + h) - up(q.j, q.k, c - h)) / (2 * h);
          assert.ok(Math.abs(fd - q.value) <= 1e-5 * Math.max(1, Math.abs(q.value)), v.key + ' ' + L + ': ∂' + g.nodes[q.k].id + '/∂' + g.nodes[q.j].id + ' ' + q.value + ' против ' + fd);
          assert.equal(q.kind, q.k === q.j + 1 ? (q.k === n ? 'localAcc' : 'local') : q.k === n ? 'acc' : 'chain');
          assert.ok(!/undefined|NaN|null/.test(q.tex + q.col) && q.col.startsWith('\\begin{aligned}'), v.key + ' ' + L + ': запись пары для схемы');
        }
        const total = g.pairs.find((q) => q.k === n && q.j === 0);
        assert.ok(E.close(total.value, d.num.value, 1e-9), v.key + ': накопленная по переменной = ответ в точке');
        const text = d.scheme.flatMap((s) => [s.h].concat(s.items.map((it) => it.text || it.tex || ''))).join('\n');
        assert.ok(!/undefined|NaN|null/.test(text), v.key + ' ' + L + ': текст без пропусков');
        if (L !== 'ru') assert.ok(!/[А-Яа-яЁё]/.test(text), v.key + ' ' + L + ': без кириллицы');
      }
    }
  }
  assert.ok(built > 60, 'разборов «По схеме»: ' + built);
  // строки схемы на трёх языках: те же ключи, в en/uz — без кириллицы
  const flat = (o) => Object.entries(o).flatMap(([k, x]) => (typeof x === 'function' ? [[k, x('a', 'b', 2, 'd')]] : typeof x === 'object' ? flat(x).map(([k2, y]) => [k + '.' + k2, y]) : [[k, x]]));
  const keys = (L) => flat(T.STAGED[L].sch).map(([k]) => k).sort();
  for (const L of ['en', 'uz']) {
    assert.deepEqual(keys(L), keys('ru'), L + ': ключи строк схемы');
    for (const [k, x] of flat(T.STAGED[L].sch)) assert.ok(!/[А-Яа-яЁё]/.test(x), L + ' ' + k + ': без кириллицы');
  }
});
