// Редактор формулы (assets/js/calc.js): правка клавишами, значение в точке, вставка черновика.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/expr.js', 'assets/js/calc.js']) require(path.join(ROOT, f));
const C = MC.calc._pure;

test('вставка: на место курсора, обёртка выделенного функцией, степень от выделенного', () => {
  assert.deepEqual(C.edit('2x', 1, 1, { ins: 'sin(' }), { value: '2sin(x', caret: 5 });
  assert.deepEqual(C.edit('', 0, 0, { ins: '7' }), { value: '7', caret: 1 });
  assert.deepEqual(C.edit('cos 4x', 4, 6, { ins: 'sin(' }), { value: 'cos sin(4x)', caret: 11 });
  assert.deepEqual(C.edit('3x+1', 4, 0, { ins: 'sqrt(' }), { value: 'sqrt(3x+1)', caret: 10 });
  assert.deepEqual(C.edit('3x+1', 0, 4, { ins: '1/(' }), { value: '1/(3x+1)', caret: 8 });
  // степень: без выделения — к тому, что слева; с выделением — выделенное основание
  assert.deepEqual(C.edit('x', 1, 1, { ins: '^2' }), { value: 'x^2', caret: 3 });
  assert.deepEqual(C.edit('x+1', 0, 3, { ins: '^2' }), { value: '(x+1)^2', caret: 7 });
  assert.deepEqual(C.edit('x', 0, 1, { ins: '^2' }), { value: 'x^2', caret: 3 });
  assert.deepEqual(C.edit('x', 1, 1, { ins: '^(' }), { value: 'x^()', caret: 3 }, 'курсор — в показателе');
  assert.deepEqual(C.edit('2x', 0, 2, { ins: '^(' }), { value: '2x^()', caret: 4 });
  // выделение и не функция — замена
  assert.deepEqual(C.edit('x+1', 0, 1, { ins: 'pi' }), { value: 'pi+1', caret: 2 });
  // позиции за пределами текста не ломают правку
  assert.deepEqual(C.edit('ab', 5, 9, { ins: 'c' }), { value: 'abc', caret: 3 });
  assert.deepEqual(C.edit(null, 0, 0, { ins: 'x' }), { value: 'x', caret: 1 });
});

test('⌫, Del, курсор, очистка', () => {
  assert.deepEqual(C.edit('12', 2, 2, 'back'), { value: '1', caret: 1 });
  assert.deepEqual(C.edit('12', 0, 0, 'back'), { value: '12', caret: 0 });
  assert.deepEqual(C.edit('1234', 1, 3, 'back'), { value: '14', caret: 1 }, 'выделение стирается целиком');
  // имя функции со скобкой — целиком; пустая пара скобок — целиком
  assert.deepEqual(C.edit('2sin(', 5, 5, 'back'), { value: '2', caret: 1 });
  assert.deepEqual(C.edit('2sin()', 5, 5, 'back'), { value: '2', caret: 1 });
  assert.deepEqual(C.edit('arctan(x', 7, 7, 'back'), { value: 'x', caret: 0 });
  assert.deepEqual(C.edit('sin(x)', 4, 4, 'back'), { value: 'x)', caret: 0 }, 'непустой аргумент остаётся');
  assert.deepEqual(C.edit('(x)', 2, 2, 'back'), { value: '()', caret: 1 });
  assert.deepEqual(C.edit('2()', 2, 2, 'back'), { value: '2', caret: 1 });
  assert.deepEqual(C.edit('abc(', 4, 4, 'back'), { value: 'abc', caret: 3 }, 'не функция — одна скобка');
  assert.deepEqual(C.edit('12', 0, 0, 'del'), { value: '2', caret: 0 });
  assert.deepEqual(C.edit('12', 1, 1, 'left'), { value: '12', caret: 0 });
  assert.deepEqual(C.edit('12', 0, 0, 'left'), { value: '12', caret: 0 });
  assert.deepEqual(C.edit('12', 1, 1, 'right'), { value: '12', caret: 2 });
  assert.deepEqual(C.edit('12', 2, 2, 'right'), { value: '12', caret: 2 });
  assert.deepEqual(C.edit('1234', 1, 3, 'left'), { value: '1234', caret: 1 }, 'с выделением — к его началу');
  assert.deepEqual(C.edit('1234', 1, 3, 'right'), { value: '1234', caret: 3 });
  assert.deepEqual(C.edit('1234', 2, 2, 'home'), { value: '1234', caret: 0 });
  assert.deepEqual(C.edit('1234', 2, 2, 'end'), { value: '1234', caret: 4 });
  assert.deepEqual(C.edit('1234', 2, 2, 'clear'), { value: '', caret: 0 });
});

test('значение в точке: числа, выражения в точке, недостающие переменные, вне области', () => {
  assert.ok(Math.abs(C.pointValue('pi/4') - Math.PI / 4) < 1e-15);
  assert.equal(C.pointValue('0,5'), 0.5);
  assert.equal(C.pointValue('sqrt(4)'), 2);
  assert.ok(Number.isNaN(C.pointValue('')));
  assert.ok(Number.isNaN(C.pointValue('x')));
  assert.ok(Number.isNaN(C.pointValue('ln(0)')));

  assert.deepEqual(C.evaluate('', ['x'], {}), { status: 'empty' });
  assert.equal(C.evaluate('2*(', ['x'], {}).status, 'parse');
  const k = C.evaluate('2sqrt(2)', ['x'], {});
  assert.equal(k.status, 'ok');
  assert.equal(k.constant, true);
  assert.ok(Math.abs(k.value - 2 * Math.SQRT2) < 1e-12);
  const need = C.evaluate('x^2 + y', ['x', 'y'], { x: '3' });
  assert.equal(need.status, 'need');
  assert.deepEqual(need.missing, ['y']);
  assert.deepEqual(need.used, ['x', 'y']);
  const ok = C.evaluate('x^2 + y', ['x', 'y'], { x: '3', y: 'pi' });
  assert.equal(ok.status, 'ok');
  assert.ok(Math.abs(ok.value - (9 + Math.PI)) < 1e-12);
  assert.equal(C.evaluate('4cos(4x)', ['x'], { x: 0 }).value, 4, 'точка числом');
  assert.equal(C.evaluate('ln(x)', ['x'], { x: '-1' }).status, 'undef');
  assert.equal(C.evaluate('1/x', ['x'], { x: '0' }).status, 'undef');
  assert.deepEqual(C.evaluate('u^2', ['u'], {}).missing, ['u'], 'переменные звена — свои');
  assert.equal(C.evaluate('x', ['u'], {}).status, 'parse', 'чужая переменная не разбирается');
});

test('вставка черновика: сумма и минус — в скобках', () => {
  assert.equal(C.wrapForInsert('3x+1', ['x']), '(3x+1)');
  assert.equal(C.wrapForInsert(' 2x - 1 ', ['x']), '(2x - 1)');
  assert.equal(C.wrapForInsert('-x', ['x']), '(-x)');
  assert.equal(C.wrapForInsert('2cos(x)', ['x']), '2cos(x)');
  assert.equal(C.wrapForInsert('x^2', ['x']), 'x^2');
  assert.equal(C.wrapForInsert('(x+1)', ['x']), '(x+1)');
  assert.equal(C.wrapForInsert('', ['x']), '');
  assert.equal(C.wrapForInsert('x+(', ['x']), '(x+()', 'неразобранное с плюсом — тоже в скобках');
  // вставка черновика на место курсора даёт верную формулу
  const r = C.edit('2*', 2, 2, { ins: C.wrapForInsert('3x+1', ['x']) });
  assert.equal(r.value, '2*(3x+1)');
  assert.ok(MC.expr.compile(r.value, ['x']).ok);
});

test('черновики из хранилища: только строки, до 6, до 400 знаков', () => {
  assert.deepEqual(C.cleanDrafts(null), []);
  assert.deepEqual(C.cleanDrafts('x'), []);
  assert.deepEqual(C.cleanDrafts(['a', 1, null, 'b']), ['a', 'b']);
  assert.equal(C.cleanDrafts(Array(10).fill('x')).length, MC.calc.MAX_DRAFTS);
  assert.equal(C.cleanDrafts(['y'.repeat(900)])[0].length, 400);
});

test('тексты редактора на трёх языках: те же ключи, без кириллицы в en и uz', () => {
  const keys = (o) => Object.keys(o).sort().join(',');
  const { ru, en, uz } = C.STR;
  assert.equal(keys(en), keys(ru));
  assert.equal(keys(uz), keys(ru));
  assert.equal(keys(en.k), keys(ru.k));
  assert.equal(keys(uz.k), keys(ru.k));
  const flat = (o) => Object.values(o).map((v) => (typeof v === 'function' ? v('1') : typeof v === 'object' ? flat(v) : v)).join(' ');
  assert.ok(!/[а-яё]/i.test(flat(en)), 'en: кириллица');
  assert.ok(!/[а-яё]/i.test(flat(uz)), 'uz: кириллица');
});

test('клавиатура: функции вставляют то, что разбирает MC.expr; обозначения по языку', () => {
  for (const lang of ['ru', 'en', 'uz']) {
    const K = C.STR[lang].k;
    const keys = C.fnKeys(K, lang).concat(C.numKeys(lang === 'en' ? '.' : ',', K));
    assert.equal(C.fnKeys(K, lang).length, 20);
    assert.equal(C.numKeys(',', K).length, 25);
    for (const [label, act] of keys) {
      if (!act || typeof act !== 'object') continue;
      // вставка с аргументом x и закрытой скобкой должна разбираться
      let src = 'x' + act.ins;
      if (/\($/.test(act.ins)) src += 'x)';
      else if (/^[0-9.,]$/.test(act.ins)) src = act.ins === '.' || act.ins === ',' ? '0' + act.ins + '5' : act.ins;
      else if (/^[+\-*/]$/.test(act.ins)) src = 'x' + act.ins + '2';
      else if (act.ins === '(' || act.ins === ')') src = '(x)';
      else if (act.ins === 'pi' || act.ins === 'e') src = '2' + act.ins;
      assert.ok(MC.expr.compile(src, ['x']).ok, lang + ': ' + label + ' → ' + src);
    }
  }
  const labels = (lang) => C.fnKeys(C.STR[lang].k, lang).map((k) => k[0]);
  assert.ok(labels('ru').includes('tg') && labels('ru').includes('sh'));
  assert.ok(labels('en').includes('tan') && labels('en').includes('sinh') && !labels('en').includes('tg'));
  assert.ok(labels('uz').includes('tg'));
});

test('буквы: все 26 латинских, без повторов, рядами клавиатуры', () => {
  const all = C.LETTER_ROWS.flat();
  assert.equal(all.length, 26);
  assert.equal(new Set(all).size, 26);
  assert.equal(all.slice().sort().join(''), 'abcdefghijklmnopqrstuvwxyz');
  assert.deepEqual(C.LETTER_ROWS.map((r) => r.length), [10, 9, 7]);
  for (const lang of ['ru', 'en', 'uz']) for (const k of ['padAbc', 'shift', 'space']) assert.ok(C.STR[lang][k], lang + ': ' + k);
});

test('греческий алфавит: 24 буквы по порядку, названия на трёх языках, TeX и разбор', () => {
  assert.equal(C.GREEK.join(''), 'αβγδεζηθικλμνξοπρστυφχψω');
  assert.deepEqual(C.GREEK_ROWS.map((r) => r.length), [8, 8, 8]);
  assert.deepEqual(C.GREEK_ROWS.flat(), C.GREEK);
  for (const lang of ['ru', 'en', 'uz']) {
    const names = C.STR[lang].greek;
    assert.equal(Object.keys(names).length, 24, lang);
    for (const l of C.GREEK) assert.ok(names[l] && !/\s/.test(names[l]), lang + ': ' + l);
  }
  assert.equal(C.STR.ru.greek['θ'], 'тета');
  assert.equal(C.STR.ru.greek['α'], 'альфа');
  assert.equal(C.STR.en.greek['ψ'], 'psi');
  assert.equal(C.STR.uz.greek['λ'], 'lyambda');
  // греческая буква-переменная разбирается и выводится командой TeX (и заглавная)
  const vars = C.GREEK.filter((l) => !['π', 'σ'].includes(l)).concat(C.GREEK.map((l) => l.toUpperCase()));
  const c = MC.expr.compile('2θ + Ω^2 - λ*φ', vars);
  assert.ok(c.ok);
  assert.equal(c.tex('.'), '2 \\theta + \\Omega^{2} - \\lambda \\phi');
  assert.equal(c.eval({ θ: 1, Ω: 3, λ: 2, φ: 0.5 }), 10);
  for (const l of vars) assert.ok(MC.expr.compile(l, vars).ok, 'буква ' + l);
  assert.equal(MC.expr.compile('Γ', vars).tex('.'), '\\Gamma');
  assert.equal(MC.expr.compile('Α', vars).tex('.'), 'A', 'заглавная альфа выглядит как A');
  // не объявлена — «неизвестное имя», а не «непонятный символ»
  assert.equal(MC.expr.compile('θ', ['x']).error.code, 'unknown');
  assert.equal(MC.expr.compile('Ω', ['x']).error.code, 'unknown');
  // π и σ — как раньше: константа и логистическая функция
  assert.ok(Math.abs(MC.expr.compile('2π', ['x']).eval({}) - 2 * Math.PI) < 1e-15);
  assert.ok(MC.expr.compile('σ(x)', ['x']).ok);
});

test('черновик — черновая бумага: любые буквы — переменные, e и π — константы, σ — функция', () => {
  const V = C.DRAFT_VARS(['u']);
  assert.ok(V.includes('u') && V.includes('θ') && V.includes('Ω') && V.includes('A') && V.includes('x'));
  assert.ok(!V.includes('e') && !V.includes('π') && !V.includes('σ'));
  assert.equal(new Set(V).size, V.length, 'без повторов');
  const r = C.evaluate('θ^2 + A', V, { θ: '2', A: 'pi' });
  assert.equal(r.status, 'ok');
  assert.ok(Math.abs(r.value - (4 + Math.PI)) < 1e-12);
  assert.deepEqual(C.evaluate('θ^2 + A', V, {}).missing, ['A', 'θ'].filter((v) => V.indexOf(v) >= 0).sort((a, b) => V.indexOf(a) - V.indexOf(b)));
  assert.equal(C.evaluate('e^0 + sin(0)', V, {}).value, 1, 'e — константа, sin — функция');
  assert.ok(Math.abs(C.evaluate('2π', V, {}).value - 2 * Math.PI) < 1e-15);
  assert.equal(C.evaluate('σ(0)', V, {}).value, 0.5);
  assert.equal(MC.expr.compile('θ', ['u']).ok, false, 'в листе «Поле» — только переменные поля');
});

test('пример в редакторе: части выражения от целого к внутренним, без повторов, без букв и чисел', () => {
  const r = C.exampleParts('(3x+1)^5', ['x'], ',');
  assert.deepEqual(r.parts.map((q) => q.text), ['(3x + 1)^5', '3x + 1', '3x']);
  assert.equal(r.parts[1].tex, '3 x + 1');
  // слоями: сначала оба множителя, потом то, что внутри каждого
  assert.deepEqual(C.exampleParts('e^(-x^2)*cos(3x)', ['x'], '.').parts.map((q) => q.text), ['e^(-x^2) · cos(3x)', 'e^(-x^2)', 'cos(3x)', '-x^2', '3x', 'x^2']);
  // одинаковые по записи части — один раз
  assert.deepEqual(C.exampleParts('sin(2x) + cos(2x)', ['x'], '.').parts.map((q) => q.text), ['sin(2x) + cos(2x)', 'sin(2x)', 'cos(2x)', '2x']);
  assert.equal(C.exampleParts('sin(', ['x'], '.'), null, 'запись с ошибкой — частей нет');
  assert.equal(C.exampleParts('x^2*y + sin(x*y)', ['x', 'y'], '.', 3).parts.length, 3, 'не больше max');
  // каждая часть сама — правильная запись для поля
  for (const q of C.exampleParts('sqrt(ln(2x)) / (1 + x^2)', ['x'], '.').parts) assert.ok(MC.expr.compile(q.text, ['x']).ok, q.text);
});

test('пример в редакторе: подсветка части в формуле не меняет скобок вокруг', () => {
  const r = C.exampleParts('(3x+1)^5', ['x'], ',');
  assert.equal(C.markTeX(r.ast, r.parts[1].node, ',', '#3E6AE1', '#666'), '{\\color{#666}{\\left({\\color{#3E6AE1}{3 x + 1}}\\right)^{5}}}');
  const q = C.exampleParts('1/(1+e^(-x))', ['x'], '.');
  assert.equal(C.markTeX(q.ast, q.parts[2].node, '.', ' #6B8DF0 ', 'oklch(1 0 0)'), '{\\color{#888888}{\\dfrac{1}{1 + {\\color{#6B8DF0}{e^{-x}}}}}}', 'цвет не #rrggbb — запасной');
  assert.equal(C.markTeX(q.ast, { t: 'var', n: 'z' }, '.', '#000', '#fff'), MC.expr.toTeX(q.ast, '.'), 'чужой узел — формула без подсветки');
});
