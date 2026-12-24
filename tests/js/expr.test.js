// Тесты MC.expr: разбор формул ученика, TeX, численная производная и сравнение выражений.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

require(path.resolve(__dirname, '..', '..', 'assets', 'js', 'expr.js'));
const E = globalThis.MC.expr;
const val = (src, scope = {}, vars = Object.keys(scope)) => {
  const c = E.compile(src, vars);
  assert.ok(c.ok, src + ': ' + JSON.stringify(c.error));
  return c.eval(scope);
};
const near = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), a + ' ≠ ' + b);

test('разбор: неявное умножение, степени, приоритеты, унарный минус', () => {
  near(val('2x', { x: 3 }), 6);
  near(val('3(x+1)', { x: 2 }), 9);
  near(val('x sin x', { x: 1 }), Math.sin(1));
  near(val('-x^2', { x: 3 }), -9);
  near(val('2^3^2'), 512);
  near(val('e^(-2x)', { x: 1 }), Math.exp(-2));
  near(val('1/2x', { x: 4 }), 2); // как на калькуляторе: (1/2)·x
  near(val('(3x+1)^4', { x: 1 }), 256);
});

test('разбор: функции, их степени, синонимы, модуль, константы', () => {
  near(val('sin^2(x)', { x: 0.7 }), Math.sin(0.7) ** 2);
  near(val('sin 2x', { x: 0.3 }), Math.sin(0.6));
  near(val('tg(x)', { x: 0.4 }), Math.tan(0.4));
  near(val('ctg(x)', { x: 0.4 }), 1 / Math.tan(0.4));
  near(val('arctg(x)', { x: 2 }), Math.atan(2));
  near(val('log(x)', { x: 5 }), Math.log(5));
  near(val('lg(x)', { x: 100 }), 2);
  near(val('sigma(0)'), 0.5);
  near(val('σ(x)', { x: 1 }), 1 / (1 + Math.exp(-1)));
  near(val('softplus(x)', { x: 0 }), Math.log(2));
  near(val('|x-3|', { x: 1 }), 2);
  near(val('pi/4'), Math.PI / 4);
  near(val('√x', { x: 9 }), 3);
});

test('разбор: десятичная запятая, типографские знаки ·, −, ², ³', () => {
  near(val('0,5x', { x: 4 }), 2);
  near(val('3·x²', { x: 2 }), 12);
  near(val('x³ − 1', { x: 2 }), 7);
});

test('разбор: надстрочная степень кончается на своём знаке — cos²5x это cos²(5x)', () => {
  const at = (s) => E.compile(s, ['x']).eval({ x: 0.3 });
  for (const [a, b] of [['cos²5x', 'cos(5x)^2'], ['sin³2x', 'sin(2x)^3'], ['x²3', '3x^2'], ['e⁻²', 'e^(-2)'], ['x⁴', 'x^4'], ['2x¹⁰', '2x^10'], ['½x', 'x/2'], ['(x+1)²(x−1)', '(x+1)^2*(x-1)']]) assert.ok(Math.abs(at(a) - at(b)) < 1e-12, a);
  assert.equal(E.compile('3½', ['x']).ok, false, 'смешанное число неоднозначно');
});

test('ошибки разбора — с кодом и позицией', () => {
  const codes = {
    '': 'empty', '2x +': 'end', '(x+1': 'paren', 'x+1)': 'extraParen', 'foo(x)': 'unknown',
    'y+1': 'unknown', '2 # 3': 'char', '|x': 'abs', 'x**+': 'operator',
  };
  for (const [src, code] of Object.entries(codes)) {
    const c = E.compile(src, ['x']);
    assert.equal(c.ok, false, src);
    assert.ok(c.error && typeof c.error.code === 'string', src);
    if (code !== 'operator') assert.equal(c.error.code, code, src + ' → ' + c.error.code);
  }
});

test('TeX: десятичный разделитель языка и функции', () => {
  const c = E.compile('0.5sin(3x)', ['x']);
  assert.ok(c.ok);
  assert.match(c.tex(','), /0\{,\}5/);
  assert.match(c.tex('.'), /0\.5/);
  assert.match(c.tex(','), /\\sin/);
  assert.match(E.compile('sqrt(x^2+1)', ['x']).tex(','), /\\sqrt\{/);
});

test('численная производная и проверка производной', () => {
  const f = E.compile('sin(x^2)', ['x']);
  const g = E.compile('2x cos(x^2)', ['x']);
  near(E.derivative(f.eval, { x: 1.3 }, 'x'), 2 * 1.3 * Math.cos(1.69), 1e-8);
  assert.equal(E.checkDerivative(f.eval, g.eval, 'x', { x: [-2, 2] }).ok, true);
  const bad = E.compile('cos(x^2)', ['x']);
  const r = E.checkDerivative(f.eval, bad.eval, 'x', { x: [-2, 2] });
  assert.equal(r.ok, false);
  assert.ok(r.at && r.at.point);
});

test('равносильность: разные записи одного выражения; область определения', () => {
  const a = E.compile('15(3x+1)^4', ['x']);
  const b = E.compile('5*3*(1+3x)^4', ['x']);
  const c = E.compile('15(3x+1)^5', ['x']);
  assert.equal(E.equivalent(a.eval, b.eval, { x: [-2, 2] }).ok, true);
  assert.equal(E.equivalent(a.eval, c.eval, { x: [-2, 2] }).ok, false);
  const l1 = E.compile('2/x', ['x']);
  const l2 = E.compile('(ln(x^2))*0+2/x', ['x']);
  assert.equal(E.equivalent(l1.eval, l2.eval, { x: [0.5, 3] }).ok, true);
});

test('ГПСЧ и точки детерминированы', () => {
  assert.deepEqual(E.samplePoints({ x: [0, 1] }, 5, 7), E.samplePoints({ x: [0, 1] }, 5, 7));
  assert.equal(E.seedOf('abc'), E.seedOf('abc'));
  assert.notEqual(E.seedOf('abc'), E.seedOf('abd'));
});

test('toText: выражение обратно в строку, которую понимает compile', () => {
  const cases = ['5(3x+1)^4*3', '-(x+1)', 'e^(-2x)', '(sin(3x))^2', '1/(4x+1)^2', 'x/(2x)', '2^3^2', '(2^3)^2', 'x - -x', 'e^x/(1+e^(2x))', '|x-1|', 'sqrt(sin(x))', '-3x', 'x^(1/2)'];
  for (const src of cases) {
    const a = E.compile(src, ['x']);
    const text = E.toText(a.ast);
    const b = E.compile(text, ['x']);
    assert.ok(b.ok, src + ' → ' + text);
    assert.ok(E.equivalent(a.eval, b.eval, { x: [0.3, 2] }).ok, src + ' → ' + text);
  }
  assert.equal(E.toText(E.compile('5(3x+1)^4*3', ['x']).ast), '5(3x + 1)^4 · 3');
});

test('substitute: подстановка выражения вместо переменной — в скобках, где нужно', () => {
  const outer = E.compile('5u^4', ['u']).ast;
  const inner = E.compile('3x+1', ['x']).ast;
  const s = E.substitute(outer, { u: inner });
  assert.equal(E.toText(s), '5(3x + 1)^4');
  const c = E.compile(E.toText(s), ['x']);
  near(c.eval({ x: 1 }), 5 * 256);
});

test('запись TeX (скопированная из ответа наставника) понимается как обычная формула', () => {
  const same = (tex, plain, vars = ['x']) => {
    const a = E.compile(tex, vars);
    const b = E.compile(plain, vars);
    assert.ok(a.ok, tex + ': ' + (a.error && a.error.code));
    assert.ok(E.equivalent(a.eval, b.eval, { x: [0.2, 3] }).ok, tex + ' = ' + plain);
  };
  same('\\frac{2x}{x^2+1}', '2x/(x^2+1)');
  same('\\dfrac{1}{x}', '1/x');
  same('\\frac{\\frac{1}{x}}{2}', '1/(2x)');
  same('\\sqrt{x+1}', 'sqrt(x+1)');
  same('\\sqrt[3]{x}', 'x^(1/3)');
  same('3e^{\\sin 3x}\\cos 3x', '3 e^(sin(3x)) cos(3x)');
  same('\\left(x+1\\right)^{2}', '(x+1)^2');
  same('2x\\cdot\\cos x^2', '2x cos(x^2)');
  same('\\sin^2 x', 'sin(x)^2');
  same('\\operatorname{tg} x', 'tan(x)');
  same('\\pi x', 'pi*x');
  same('\\ln|x|', 'ln(abs(x))');
  same('ln|x| + 1', 'ln(abs(x)) + 1');
  assert.equal(E.fromTeX('2x+1'), '2x+1', 'без TeX — без изменений');
});

test('diff: символьная производная совпадает с численной и записана коротко', () => {
  const cases = [
    ['sin(u)', 'u', 'cos(u)'], ['u^5', 'u', '5u^4'], ['3x+1', 'x', '3'], ['-x^2', 'x', '-2x'], ['e^u', 'u', 'e^u'],
    ['5/u', 'u', '-5/u^2'], ['1/u^2', 'u', '-2/u^3'], ['ln(u)', 'u', '1/u'], ['sqrt(u)', 'u', '1/(2sqrt(u))'],
    ['sin(4x)', 'x', '4cos(4x)'], ['ln(cos(x))', 'x', '-sin(x)/cos(x)'], ['-3cos(u)', 'u', '3sin(u)'], ['arctan(u)', 'u', '1/(1 + u^2)'],
  ];
  for (const [src, v, want] of cases) {
    const c = E.compile(src, [v]);
    const d = E.diff(c.ast, v);
    assert.equal(E.toText(d), want, src);
  }
  // все функции таблицы и правила — численно, в том числе с другой переменной как постоянной
  const all = ['tan(u)', 'cot(u)', 'sec(u)', 'csc(u)', 'arcsin(u/3)', 'arccos(u/3)', 'arccot(u)', 'sinh(u)', 'cosh(u)', 'tanh(u)', 'exp(2u)', 'lg(u)', 'log2(u)', 'cbrt(u)', 'abs(u)', 'sigma(u)', 'softplus(u)', '2^u', 'u^u', 'u y', 'sin(u y) / (1 + u^2)', '(u^2+1)^(1/2)'];
  for (const src of all) {
    const c = E.compile(src, ['u', 'y']);
    const d = E.diff(c.ast, 'u');
    assert.ok(d, src);
    const g = E.compile(E.toText(d), ['u', 'y']);
    assert.ok(g.ok, src + ' → ' + E.toText(d));
    assert.ok(E.checkDerivative(c.eval, g.eval, 'u', { u: [0.3, 1.2], y: [0.5, 1.5] }).ok, src + ' → ' + E.toText(d));
  }
  assert.equal(E.toText(E.simplify(E.compile('0·x + 1·(x) - (-2)', ['x']).ast)), 'x + 2');
});
