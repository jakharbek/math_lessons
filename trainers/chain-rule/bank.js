/* =====================================================================================
 * Встроенный набор тренажёра «Цепное правило»: примеры на случай, когда ИИ-сервер не запущен.
 *
 * Формат — тот же, что у примеров от ИИ (см. trainer.js → SCHEMA), но тексты не нужны на трёх языках:
 * title — {ru, en, uz}; подсказки и решение тренажёр собирает из звеньев (layers) по шаблону;
 * у типичной ошибки вместо текста — code (тексты — MISTAKES в trainer.js).
 * Примеры разделов «Градиент» (kind = gradient) и «Дифференциал и приращение» (kind = differential) — как total,
 * плюс точка point, направление dir или шаг step (см. gradient.js).
 * Каждый пример проверяется тестом tests/js/trainer.test.js: производная answer.expr совпадает
 * с численной производной fn.expr, ошибки неверны, точки и отрезки — в области определения.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t = (ru, en, uz) => ({ ru, en, uz });
  const X = (min, max) => [{ name: 'x', min, max }];

  MC.trainerBank = MC.trainerBank || {};
  MC.trainerBank['chain-rule'] = [
    /* ------------------------------ уровень 1: простой ------------------------------ */
    {
      key: 'l1-power-linear', level: 1, kind: 'derivative',
      title: t('Степень от линейной функции', 'A power of a linear function', 'Chiziqli funksiyaning darajasi'),
      fn: { name: 'f', args: ['x'], tex: '(3x+1)^5', expr: '(3x+1)^5' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '15(3x+1)^4', expr: '15(3x+1)^4' },
      layers: [{ tex: 'y = u^5', dtex: '\\dfrac{dy}{du} = 5u^4' }, { tex: 'u = 3x+1', dtex: '\\dfrac{du}{dx} = 3' }],
      mistakes: [{ expr: '5(3x+1)^4', code: 'inner' }, { expr: '15(3x+1)^5', code: 'power' }],
    },
    {
      key: 'l1-sin-linear', level: 1, kind: 'derivative',
      title: t('Синус от линейной функции', 'Sine of a linear function', 'Chiziqli funksiyaning sinusi'),
      fn: { name: 'f', args: ['x'], tex: '\\sin 4x', expr: 'sin(4x)' }, wrt: 'x', vars: X(-3, 3), point: [],
      answer: { tex: '4\\cos 4x', expr: '4cos(4x)' },
      layers: [{ tex: 'y = \\sin u', dtex: '\\dfrac{dy}{du} = \\cos u' }, { tex: 'u = 4x', dtex: '\\dfrac{du}{dx} = 4' }],
      mistakes: [{ expr: 'cos(4x)', code: 'inner' }, { expr: '-4cos(4x)', code: 'sign' }],
    },
    {
      key: 'l1-exp-linear', level: 1, kind: 'derivative',
      title: t('Экспонента с минусом в показателе', 'An exponential with a minus in the exponent', 'Daraja ko‘rsatkichida minus bo‘lgan eksponenta'),
      fn: { name: 'f', args: ['x'], tex: 'e^{-2x}', expr: 'e^(-2x)' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '-2e^{-2x}', expr: '-2e^(-2x)' },
      layers: [{ tex: 'y = e^u', dtex: '\\dfrac{dy}{du} = e^u' }, { tex: 'u = -2x', dtex: '\\dfrac{du}{dx} = -2' }],
      mistakes: [{ expr: 'e^(-2x)', code: 'inner' }, { expr: '2e^(-2x)', code: 'sign' }, { expr: '-2x e^(-2x-1)', code: 'expPower' }],
    },
    {
      key: 'l1-ln-linear', level: 1, kind: 'derivative',
      title: t('Логарифм от линейной функции', 'The logarithm of a linear function', 'Chiziqli funksiyaning logarifmi'),
      fn: { name: 'f', args: ['x'], tex: '\\ln(5x-1)', expr: 'ln(5x-1)' }, wrt: 'x', vars: X(0.4, 3), point: [],
      answer: { tex: '\\dfrac{5}{5x-1}', expr: '5/(5x-1)' },
      layers: [{ tex: 'y = \\ln u', dtex: '\\dfrac{dy}{du} = \\dfrac{1}{u}' }, { tex: 'u = 5x-1', dtex: '\\dfrac{du}{dx} = 5' }],
      mistakes: [{ expr: '1/(5x-1)', code: 'inner' }],
    },
    {
      key: 'l1-sqrt-square', level: 1, kind: 'derivative',
      title: t('Корень из квадратичной функции', 'The root of a quadratic', 'Kvadratik funksiyadan ildiz'),
      fn: { name: 'f', args: ['x'], tex: '\\sqrt{x^2+1}', expr: 'sqrt(x^2+1)' }, wrt: 'x', vars: X(-3, 3), point: [],
      answer: { tex: '\\dfrac{x}{\\sqrt{x^2+1}}', expr: 'x/sqrt(x^2+1)' },
      layers: [{ tex: 'y = \\sqrt{u}', dtex: '\\dfrac{dy}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+1', dtex: '\\dfrac{du}{dx} = 2x' }],
      mistakes: [{ expr: '1/(2sqrt(x^2+1))', code: 'inner' }],
    },
    {
      key: 'l1-cos-square', level: 1, kind: 'derivative',
      title: t('Косинус от квадрата', 'Cosine of a square', 'Kvadratning kosinusi'),
      fn: { name: 'f', args: ['x'], tex: '\\cos(x^2)', expr: 'cos(x^2)' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '-2x\\sin(x^2)', expr: '-2x sin(x^2)' },
      layers: [{ tex: 'y = \\cos u', dtex: '\\dfrac{dy}{du} = -\\sin u' }, { tex: 'u = x^2', dtex: '\\dfrac{du}{dx} = 2x' }],
      mistakes: [{ expr: '-sin(x^2)', code: 'inner' }, { expr: '2x sin(x^2)', code: 'sign' }, { expr: '-2x sin(x)', code: 'argument' }],
    },
    {
      key: 'l1-reciprocal-square', level: 1, kind: 'derivative',
      title: t('Дробь как отрицательная степень', 'A fraction as a negative power', 'Kasr — manfiy daraja'),
      fn: { name: 'f', args: ['x'], tex: '\\dfrac{1}{(4x+1)^2}', expr: '1/(4x+1)^2' }, wrt: 'x', vars: X(0, 2), point: [],
      answer: { tex: '-\\dfrac{8}{(4x+1)^3}', expr: '-8/(4x+1)^3' },
      layers: [{ tex: 'y = u^{-2}', dtex: '\\dfrac{dy}{du} = -2u^{-3}' }, { tex: 'u = 4x+1', dtex: '\\dfrac{du}{dx} = 4' }],
      mistakes: [{ expr: '-2/(4x+1)^3', code: 'inner' }, { expr: '-8/(4x+1)', code: 'power' }],
    },
    {
      key: 'l1-value-power', level: 1, kind: 'value',
      title: t('Производная в точке', 'The derivative at a point', 'Nuqtadagi hosila'),
      fn: { name: 'f', args: ['x'], tex: '(2x-3)^4', expr: '(2x-3)^4' }, wrt: 'x', vars: X(-1, 4), point: [{ name: 'x', value: 2, tex: '2' }],
      answer: { tex: '8(2x-3)^3', expr: '8(2x-3)^3' },
      layers: [{ tex: 'y = u^4', dtex: '\\dfrac{dy}{du} = 4u^3' }, { tex: 'u = 2x-3', dtex: '\\dfrac{du}{dx} = 2' }],
      mistakes: [{ expr: '4(2x-3)^3', code: 'inner' }],
    },
    {
      key: 'l1-value-exp', level: 1, kind: 'value',
      title: t('Экспонента в нуле', 'An exponential at zero', 'Nolda eksponenta'),
      fn: { name: 'f', args: ['x'], tex: 'e^{3x}', expr: 'e^(3x)' }, wrt: 'x', vars: X(-1, 1), point: [{ name: 'x', value: 0, tex: '0' }],
      answer: { tex: '3e^{3x}', expr: '3e^(3x)' },
      layers: [{ tex: 'y = e^u', dtex: '\\dfrac{dy}{du} = e^u' }, { tex: 'u = 3x', dtex: '\\dfrac{du}{dx} = 3' }],
      mistakes: [{ expr: 'e^(3x)', code: 'inner' }],
    },

    /* ------------------------------ уровень 2: средний ------------------------------ */
    {
      key: 'l2-sin-squared', level: 2, kind: 'derivative',
      title: t('Квадрат синуса: три звена', 'Sine squared: three links', 'Sinus kvadrati: uchta bo‘g‘in'),
      fn: { name: 'f', args: ['x'], tex: '\\sin^2 3x', expr: '(sin(3x))^2' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '6\\sin 3x\\cos 3x', expr: '6sin(3x)cos(3x)' },
      layers: [
        { tex: 'y = v^2', dtex: '\\dfrac{dy}{dv} = 2v' },
        { tex: 'v = \\sin u', dtex: '\\dfrac{dv}{du} = \\cos u' },
        { tex: 'u = 3x', dtex: '\\dfrac{du}{dx} = 3' },
      ],
      mistakes: [{ expr: '2sin(3x)cos(3x)', code: 'inner' }, { expr: '2sin(3x)', code: 'stop' }],
    },
    {
      key: 'l2-ln-cos', level: 2, kind: 'derivative',
      title: t('Логарифм косинуса', 'The logarithm of a cosine', 'Kosinusning logarifmi'),
      fn: { name: 'f', args: ['x'], tex: '\\ln(\\cos x)', expr: 'ln(cos(x))' }, wrt: 'x', vars: X(-1.2, 1.2), point: [],
      answer: { tex: '-\\tan x', expr: '-tan(x)' },
      layers: [{ tex: 'y = \\ln u', dtex: '\\dfrac{dy}{du} = \\dfrac{1}{u}' }, { tex: 'u = \\cos x', dtex: '\\dfrac{du}{dx} = -\\sin x' }],
      mistakes: [{ expr: '1/cos(x)', code: 'inner' }, { expr: 'tan(x)', code: 'sign' }],
    },
    {
      key: 'l2-exp-quadratic', level: 2, kind: 'derivative',
      title: t('Экспонента от многочлена', 'An exponential of a polynomial', 'Ko‘phadning eksponentasi'),
      fn: { name: 'f', args: ['x'], tex: 'e^{x^2-x}', expr: 'e^(x^2-x)' }, wrt: 'x', vars: X(-1.5, 2), point: [],
      answer: { tex: '(2x-1)\\,e^{x^2-x}', expr: '(2x-1)e^(x^2-x)' },
      layers: [{ tex: 'y = e^u', dtex: '\\dfrac{dy}{du} = e^u' }, { tex: 'u = x^2-x', dtex: '\\dfrac{du}{dx} = 2x-1' }],
      mistakes: [{ expr: 'e^(x^2-x)', code: 'inner' }, { expr: '(x^2-x)e^(x^2-x-1)', code: 'expPower' }],
    },
    {
      key: 'l2-product-gauss', level: 2, kind: 'derivative',
      title: t('Произведение и цепное правило', 'The product rule meets the chain rule', 'Ko‘paytma va zanjir qoidasi'),
      fn: { name: 'f', args: ['x'], tex: 'x\\,e^{-x^2}', expr: 'x e^(-x^2)' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '(1-2x^2)\\,e^{-x^2}', expr: '(1-2x^2)e^(-x^2)' },
      layers: [{ tex: 'y = e^u', dtex: '\\dfrac{dy}{du} = e^u' }, { tex: 'u = -x^2', dtex: '\\dfrac{du}{dx} = -2x' }],
      mistakes: [{ expr: '-2x^2 e^(-x^2)', code: 'product' }, { expr: '(1+2x^2)e^(-x^2)', code: 'sign' }, { expr: '(1-x)e^(-x^2)', code: 'inner' }],
    },
    {
      key: 'l2-sqrt-sin', level: 2, kind: 'derivative',
      title: t('Корень из синуса', 'The root of a sine', 'Sinusdan ildiz'),
      fn: { name: 'f', args: ['x'], tex: '\\sqrt{\\sin x}', expr: 'sqrt(sin(x))' }, wrt: 'x', vars: X(0.2, 2.9), point: [],
      answer: { tex: '\\dfrac{\\cos x}{2\\sqrt{\\sin x}}', expr: 'cos(x)/(2sqrt(sin(x)))' },
      layers: [{ tex: 'y = \\sqrt{u}', dtex: '\\dfrac{dy}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = \\sin x', dtex: '\\dfrac{du}{dx} = \\cos x' }],
      mistakes: [{ expr: '1/(2sqrt(sin(x)))', code: 'inner' }],
    },
    {
      key: 'l2-arctan-square', level: 2, kind: 'derivative',
      title: t('Арктангенс от квадрата', 'The arctangent of a square', 'Kvadratning arktangensi'),
      fn: { name: 'f', args: ['x'], tex: '\\arctan(x^2)', expr: 'arctan(x^2)' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '\\dfrac{2x}{1+x^4}', expr: '2x/(1+x^4)' },
      layers: [{ tex: 'y = \\arctan u', dtex: '\\dfrac{dy}{du} = \\dfrac{1}{1+u^2}' }, { tex: 'u = x^2', dtex: '\\dfrac{du}{dx} = 2x' }],
      mistakes: [{ expr: '1/(1+x^4)', code: 'inner' }, { expr: '2x/(1+x^2)', code: 'argument' }],
    },
    {
      key: 'l2-exp-sin', level: 2, kind: 'derivative',
      title: t('Экспонента от синуса', 'An exponential of a sine', 'Sinusning eksponentasi'),
      fn: { name: 'f', args: ['x'], tex: 'e^{\\sin 2x}', expr: 'e^(sin(2x))' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '2\\cos 2x\\; e^{\\sin 2x}', expr: '2cos(2x)e^(sin(2x))' },
      layers: [
        { tex: 'y = e^v', dtex: '\\dfrac{dy}{dv} = e^v' },
        { tex: 'v = \\sin u', dtex: '\\dfrac{dv}{du} = \\cos u' },
        { tex: 'u = 2x', dtex: '\\dfrac{du}{dx} = 2' },
      ],
      mistakes: [{ expr: 'cos(2x)e^(sin(2x))', code: 'inner' }, { expr: 'e^(sin(2x))', code: 'inner' }],
    },
    {
      key: 'l2-value-sin-cube', level: 2, kind: 'value',
      title: t('Куб синуса в точке', 'A sine cubed at a point', 'Nuqtada sinus kubi'),
      fn: { name: 'f', args: ['x'], tex: '\\sin^3 x', expr: '(sin(x))^3' }, wrt: 'x', vars: X(-1.5, 1.5), point: [{ name: 'x', value: 'pi/4', tex: '\\dfrac{\\pi}{4}' }],
      answer: { tex: '3\\sin^2 x\\cos x', expr: '3(sin(x))^2 cos(x)' },
      layers: [{ tex: 'y = u^3', dtex: '\\dfrac{dy}{du} = 3u^2' }, { tex: 'u = \\sin x', dtex: '\\dfrac{du}{dx} = \\cos x' }],
      mistakes: [{ expr: '3(sin(x))^2', code: 'inner' }],
    },
    {
      key: 'l2-value-softplus', level: 2, kind: 'value',
      title: t('Логарифм суммы с экспонентой', 'The logarithm of a sum with an exponential', 'Eksponentali yig‘indining logarifmi'),
      fn: { name: 'f', args: ['x'], tex: '\\ln\\left(1+e^{2x}\\right)', expr: 'ln(1+e^(2x))' }, wrt: 'x', vars: X(-2, 2), point: [{ name: 'x', value: 0, tex: '0' }],
      answer: { tex: '\\dfrac{2e^{2x}}{1+e^{2x}}', expr: '2e^(2x)/(1+e^(2x))' },
      layers: [{ tex: 'y = \\ln v', dtex: '\\dfrac{dy}{dv} = \\dfrac{1}{v}' }, { tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' }, { tex: 'u = 2x', dtex: '\\dfrac{du}{dx} = 2' }],
      mistakes: [{ expr: 'e^(2x)/(1+e^(2x))', code: 'inner' }, { expr: '1/(1+e^(2x))', code: 'stop' }],
    },

    /* ------------------------------ уровень 3: сложный ------------------------------ */
    {
      key: 'l3-sqrt-sin-exp', level: 3, kind: 'derivative',
      title: t('Четыре звена: корень, синус, экспонента', 'Four links: root, sine, exponential', 'To‘rtta bo‘g‘in: ildiz, sinus, eksponenta'),
      fn: { name: 'f', args: ['x'], tex: '\\sqrt{\\sin\\left(e^{2x}\\right)}', expr: 'sqrt(sin(e^(2x)))' }, wrt: 'x', vars: X(-2, 0.5), point: [],
      answer: { tex: '\\dfrac{e^{2x}\\cos\\left(e^{2x}\\right)}{\\sqrt{\\sin\\left(e^{2x}\\right)}}', expr: 'e^(2x)cos(e^(2x))/sqrt(sin(e^(2x)))' },
      layers: [
        { tex: 'y = \\sqrt{w}', dtex: '\\dfrac{dy}{dw} = \\dfrac{1}{2\\sqrt{w}}' },
        { tex: 'w = \\sin v', dtex: '\\dfrac{dw}{dv} = \\cos v' },
        { tex: 'v = e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' },
        { tex: 'u = 2x', dtex: '\\dfrac{du}{dx} = 2' },
      ],
      mistakes: [{ expr: 'e^(2x)cos(e^(2x))/(2sqrt(sin(e^(2x))))', code: 'inner' }, { expr: 'cos(e^(2x))/(2sqrt(sin(e^(2x))))', code: 'inner' }],
    },
    {
      key: 'l3-neuron-loss', level: 3, kind: 'partial',
      title: t('Потеря нейрона по весу', 'A neuron’s loss with respect to the weight', 'Neyron yo‘qotishining vazn bo‘yicha hosilasi'),
      note: t('Здесь $\\sigma(z) = \\dfrac{1}{1+e^{-z}}$ — сигмоида; полезно: $\\sigma\'(z) = \\sigma(z)\\,(1-\\sigma(z))$.',
        'Here $\\sigma(z) = \\dfrac{1}{1+e^{-z}}$ is the sigmoid; useful: $\\sigma\'(z) = \\sigma(z)\\,(1-\\sigma(z))$.',
        'Bu yerda $\\sigma(z) = \\dfrac{1}{1+e^{-z}}$ — sigmoida; foydali: $\\sigma\'(z) = \\sigma(z)\\,(1-\\sigma(z))$.'),
      fn: { name: 'L', args: ['w', 'b'], tex: '\\left(\\sigma(2w+b)-1\\right)^2', expr: '(sigma(2w+b)-1)^2' }, wrt: 'w',
      vars: [{ name: 'w', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], point: [],
      answer: { tex: '4\\left(\\sigma(2w+b)-1\\right)\\sigma(2w+b)\\left(1-\\sigma(2w+b)\\right)', expr: '4(sigma(2w+b)-1)sigma(2w+b)(1-sigma(2w+b))' },
      layers: [
        { tex: 'L = (a-1)^2', dtex: '\\dfrac{\\partial L}{\\partial a} = 2(a-1)' },
        { tex: 'a = \\sigma(z)', dtex: '\\dfrac{da}{dz} = \\sigma(z)\\,(1-\\sigma(z))' },
        { tex: 'z = 2w+b', dtex: '\\dfrac{\\partial z}{\\partial w} = 2' },
      ],
      mistakes: [{ expr: '2(sigma(2w+b)-1)sigma(2w+b)(1-sigma(2w+b))', code: 'inner' }, { expr: '2(sigma(2w+b)-1)', code: 'stop' }],
    },
    {
      key: 'l3-partial-sin', level: 3, kind: 'partial',
      title: t('Частная производная синуса', 'A partial derivative of a sine', 'Sinusning xususiy hosilasi'),
      fn: { name: 'f', args: ['x', 'y'], tex: '\\sin(x^2 y)', expr: 'sin(x^2 y)' }, wrt: 'x',
      vars: [{ name: 'x', min: -1.5, max: 1.5 }, { name: 'y', min: -1.5, max: 1.5 }], point: [],
      answer: { tex: '2xy\\cos(x^2 y)', expr: '2x y cos(x^2 y)' },
      layers: [{ tex: 'f = \\sin u', dtex: '\\dfrac{df}{du} = \\cos u' }, { tex: 'u = x^2 y', dtex: '\\dfrac{\\partial u}{\\partial x} = 2xy' }],
      mistakes: [{ expr: 'cos(x^2 y)', code: 'inner' }, { expr: 'x^2 cos(x^2 y)', code: 'wrongVar' }],
    },
    {
      key: 'l3-product-sin-cube', level: 3, kind: 'derivative',
      title: t('Произведение с кубом синуса', 'A product with a sine cubed', 'Sinus kubi bilan ko‘paytma'),
      fn: { name: 'f', args: ['x'], tex: 'x^2\\sin^3 2x', expr: 'x^2 (sin(2x))^3' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '2x\\sin^3 2x + 6x^2\\sin^2 2x\\cos 2x', expr: '2x (sin(2x))^3 + 6x^2 (sin(2x))^2 cos(2x)' },
      layers: [
        { tex: 'y = v^3', dtex: '\\dfrac{dy}{dv} = 3v^2' },
        { tex: 'v = \\sin u', dtex: '\\dfrac{dv}{du} = \\cos u' },
        { tex: 'u = 2x', dtex: '\\dfrac{du}{dx} = 2' },
      ],
      mistakes: [{ expr: '2x (sin(2x))^3 + 3x^2 (sin(2x))^2 cos(2x)', code: 'inner' }, { expr: '12x (sin(2x))^2 cos(2x)', code: 'product' }],
    },
    {
      key: 'l3-quotient-exp', level: 3, kind: 'derivative',
      title: t('Частное с экспонентами', 'A quotient of exponentials', 'Eksponentalar nisbati'),
      fn: { name: 'f', args: ['x'], tex: '\\dfrac{e^{x}}{1+e^{2x}}', expr: 'e^x/(1+e^(2x))' }, wrt: 'x', vars: X(-2, 2), point: [],
      answer: { tex: '\\dfrac{e^{x}\\left(1-e^{2x}\\right)}{\\left(1+e^{2x}\\right)^2}', expr: 'e^x(1-e^(2x))/(1+e^(2x))^2' },
      layers: [{ tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' }, { tex: 'u = 2x', dtex: '\\dfrac{du}{dx} = 2' }],
      mistakes: [{ expr: 'e^x/(1+e^(2x))^2', code: 'inner' }],
    },
    {
      key: 'l3-value-ln-partial', level: 3, kind: 'value',
      title: t('Частная производная в точке', 'A partial derivative at a point', 'Nuqtadagi xususiy hosila'),
      fn: { name: 'f', args: ['x', 'y'], tex: '\\ln\\left(x^2+y^2\\right)', expr: 'ln(x^2+y^2)' }, wrt: 'y',
      vars: [{ name: 'x', min: 0.5, max: 2 }, { name: 'y', min: 0.5, max: 2 }], point: [{ name: 'x', value: 1, tex: '1' }, { name: 'y', value: 2, tex: '2' }],
      answer: { tex: '\\dfrac{2y}{x^2+y^2}', expr: '2y/(x^2+y^2)' },
      layers: [{ tex: 'f = \\ln u', dtex: '\\dfrac{df}{du} = \\dfrac{1}{u}' }, { tex: 'u = x^2+y^2', dtex: '\\dfrac{\\partial u}{\\partial y} = 2y' }],
      mistakes: [{ expr: '1/(x^2+y^2)', code: 'inner' }, { expr: '2x/(x^2+y^2)', code: 'wrongVar' }],
    },
    {
      key: 'l3-tanh', level: 3, kind: 'derivative',
      title: t('Гиперболический тангенс', 'The hyperbolic tangent', 'Giperbolik tangens'),
      note: t('Полезно: $(\\operatorname{th} u)\' = 1 - \\operatorname{th}^2 u$. Вводится как tanh.', 'Useful: $(\\tanh u)\' = 1 - \\tanh^2 u$.', 'Foydali: $(\\operatorname{th} u)\' = 1 - \\operatorname{th}^2 u$. tanh deb kiritiladi.'),
      fn: { name: 'f', args: ['x'], tex: '\\tanh(3x^2+1)', expr: 'tanh(3x^2+1)' }, wrt: 'x', vars: X(-1, 1), point: [],
      answer: { tex: '6x\\left(1-\\tanh^2(3x^2+1)\\right)', expr: '6x(1-(tanh(3x^2+1))^2)' },
      layers: [{ tex: 'y = \\tanh u', dtex: '\\dfrac{dy}{du} = 1-\\tanh^2 u' }, { tex: 'u = 3x^2+1', dtex: '\\dfrac{du}{dx} = 6x' }],
      mistakes: [{ expr: '1-(tanh(3x^2+1))^2', code: 'inner' }],
    },
    {
      key: 'l3-power-root', level: 3, kind: 'derivative',
      title: t('Степень суммы с корнем', 'A power of a sum with a root', 'Ildizli yig‘indining darajasi'),
      fn: { name: 'f', args: ['x'], tex: '\\left(1+\\sqrt{x}\\right)^{10}', expr: '(1+sqrt(x))^10' }, wrt: 'x', vars: X(0.2, 3), point: [],
      answer: { tex: '\\dfrac{5\\left(1+\\sqrt{x}\\right)^{9}}{\\sqrt{x}}', expr: '5(1+sqrt(x))^9/sqrt(x)' },
      layers: [{ tex: 'y = u^{10}', dtex: '\\dfrac{dy}{du} = 10u^9' }, { tex: 'u = 1+\\sqrt{x}', dtex: '\\dfrac{du}{dx} = \\dfrac{1}{2\\sqrt{x}}' }],
      mistakes: [{ expr: '10(1+sqrt(x))^9', code: 'inner' }],
    },
    {
      key: 'l3-cos-ln', level: 3, kind: 'derivative',
      title: t('Три звена: косинус, логарифм, многочлен', 'Three links: cosine, logarithm, polynomial', 'Uchta bo‘g‘in: kosinus, logarifm, ko‘phad'),
      fn: { name: 'f', args: ['x'], tex: '\\cos\\left(\\ln(x^2+1)\\right)', expr: 'cos(ln(x^2+1))' }, wrt: 'x', vars: X(-3, 3), point: [],
      answer: { tex: '-\\dfrac{2x\\sin\\left(\\ln(x^2+1)\\right)}{x^2+1}', expr: '-2x sin(ln(x^2+1))/(x^2+1)' },
      layers: [
        { tex: 'y = \\cos v', dtex: '\\dfrac{dy}{dv} = -\\sin v' },
        { tex: 'v = \\ln u', dtex: '\\dfrac{dv}{du} = \\dfrac{1}{u}' },
        { tex: 'u = x^2+1', dtex: '\\dfrac{du}{dx} = 2x' },
      ],
      mistakes: [{ expr: '-sin(ln(x^2+1))/(x^2+1)', code: 'inner' }, { expr: '2x sin(ln(x^2+1))/(x^2+1)', code: 'sign' }],
    },
    {
      key: 'l3-logistic-loss', level: 3, kind: 'derivative',
      title: t('Логистическая потеря', 'The logistic loss', 'Logistik yo‘qotish'),
      note: t('Так выглядит потеря логистической регрессии для объекта класса 1 с признаком 3: $\\ln(1+e^{-z})$ при $z = 3w$.',
        'This is the logistic-regression loss for a class-1 example with feature 3: $\\ln(1+e^{-z})$ with $z = 3w$.',
        'Bu — 1-sinf obyekti uchun belgisi 3 bo‘lgan logistik regressiya yo‘qotishi: $z = 3w$ da $\\ln(1+e^{-z})$.'),
      fn: { name: 'L', args: ['w'], tex: '\\ln\\left(1+e^{-3w}\\right)', expr: 'ln(1+e^(-3w))' }, wrt: 'w', vars: [{ name: 'w', min: -2, max: 2 }], point: [],
      answer: { tex: '-\\dfrac{3e^{-3w}}{1+e^{-3w}}', expr: '-3e^(-3w)/(1+e^(-3w))' },
      layers: [
        { tex: 'L = \\ln v', dtex: '\\dfrac{dL}{dv} = \\dfrac{1}{v}' },
        { tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' },
        { tex: 'u = -3w', dtex: '\\dfrac{du}{dw} = -3' },
      ],
      mistakes: [{ expr: 'e^(-3w)/(1+e^(-3w))', code: 'inner' }, { expr: '3e^(-3w)/(1+e^(-3w))', code: 'sign' }, { expr: '1/(1+e^(-3w))', code: 'stop' }],
    },
    /* -------------------- полный дифференциал: все частные производные, ∇f и df -------------------- */
    {
      key: 'l1-total-square', level: 1, kind: 'total',
      title: t('Квадрат линейной комбинации', 'The square of a linear combination', 'Chiziqli kombinatsiyaning kvadrati'),
      fn: { name: 'f', args: ['w', 'b'], tex: '(2w+3b)^2', expr: '(2w+3b)^2' },
      vars: [{ name: 'w', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], point: [],
      partials: [
        {
          wrt: 'w', answer: { tex: '4(2w+3b)', expr: '4(2w+3b)' },
          layers: [{ tex: 'f = u^2', dtex: '\\dfrac{df}{du} = 2u' }, { tex: 'u = 2w+3b', dtex: '\\dfrac{\\partial u}{\\partial w} = 2' }],
          mistakes: [{ expr: '2(2w+3b)', code: 'inner' }, { expr: '6(2w+3b)', code: 'wrongVar' }],
        },
        {
          wrt: 'b', answer: { tex: '6(2w+3b)', expr: '6(2w+3b)' },
          layers: [{ tex: 'f = u^2', dtex: '\\dfrac{df}{du} = 2u' }, { tex: 'u = 2w+3b', dtex: '\\dfrac{\\partial u}{\\partial b} = 3' }],
          mistakes: [{ expr: '2(2w+3b)', code: 'inner' }, { expr: '4(2w+3b)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l2-total-exp', level: 2, kind: 'total',
      title: t('Экспонента от произведения', 'An exponential of a product', 'Ko‘paytmaning eksponentasi'),
      fn: { name: 'f', args: ['x', 'y'], tex: 'e^{xy}', expr: 'e^(x y)' },
      vars: [{ name: 'x', min: -1.5, max: 1.5 }, { name: 'y', min: -1.5, max: 1.5 }], point: [],
      partials: [
        {
          wrt: 'x', answer: { tex: 'y\\,e^{xy}', expr: 'y e^(x y)' },
          layers: [{ tex: 'f = e^u', dtex: '\\dfrac{df}{du} = e^u' }, { tex: 'u = xy', dtex: '\\dfrac{\\partial u}{\\partial x} = y' }],
          mistakes: [{ expr: 'e^(x y)', code: 'inner' }, { expr: 'x e^(x y)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: 'x\\,e^{xy}', expr: 'x e^(x y)' },
          layers: [{ tex: 'f = e^u', dtex: '\\dfrac{df}{du} = e^u' }, { tex: 'u = xy', dtex: '\\dfrac{\\partial u}{\\partial y} = x' }],
          mistakes: [{ expr: 'e^(x y)', code: 'inner' }, { expr: 'y e^(x y)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l2-total-ln', level: 2, kind: 'total',
      title: t('Логарифм суммы квадратов', 'The logarithm of a sum of squares', 'Kvadratlar yig‘indisining logarifmi'),
      fn: { name: 'f', args: ['x', 'y'], tex: '\\ln(x^2+y^2)', expr: 'ln(x^2+y^2)' },
      vars: [{ name: 'x', min: 0.5, max: 2 }, { name: 'y', min: 0.5, max: 2 }], point: [],
      partials: [
        {
          wrt: 'x', answer: { tex: '\\dfrac{2x}{x^2+y^2}', expr: '2x/(x^2+y^2)' },
          layers: [{ tex: 'f = \\ln u', dtex: '\\dfrac{df}{du} = \\dfrac{1}{u}' }, { tex: 'u = x^2+y^2', dtex: '\\dfrac{\\partial u}{\\partial x} = 2x' }],
          mistakes: [{ expr: '1/(x^2+y^2)', code: 'inner' }, { expr: '2y/(x^2+y^2)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: '\\dfrac{2y}{x^2+y^2}', expr: '2y/(x^2+y^2)' },
          layers: [{ tex: 'f = \\ln u', dtex: '\\dfrac{df}{du} = \\dfrac{1}{u}' }, { tex: 'u = x^2+y^2', dtex: '\\dfrac{\\partial u}{\\partial y} = 2y' }],
          mistakes: [{ expr: '1/(x^2+y^2)', code: 'inner' }, { expr: '2x/(x^2+y^2)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l3-total-sin3', level: 3, kind: 'total',
      title: t('Синус от функции трёх переменных', 'The sine of a function of three variables', 'Uch o‘zgaruvchili funksiyaning sinusi'),
      fn: { name: 'f', args: ['x', 'y', 'z'], tex: '\\sin(xy+z)', expr: 'sin(x y+z)' },
      vars: [{ name: 'x', min: -1.5, max: 1.5 }, { name: 'y', min: -1.5, max: 1.5 }, { name: 'z', min: -1.5, max: 1.5 }], point: [],
      partials: [
        {
          wrt: 'x', answer: { tex: 'y\\cos(xy+z)', expr: 'y cos(x y+z)' },
          layers: [{ tex: 'f = \\sin u', dtex: '\\dfrac{df}{du} = \\cos u' }, { tex: 'u = xy+z', dtex: '\\dfrac{\\partial u}{\\partial x} = y' }],
          mistakes: [{ expr: 'cos(x y+z)', code: 'inner' }, { expr: 'x cos(x y+z)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: 'x\\cos(xy+z)', expr: 'x cos(x y+z)' },
          layers: [{ tex: 'f = \\sin u', dtex: '\\dfrac{df}{du} = \\cos u' }, { tex: 'u = xy+z', dtex: '\\dfrac{\\partial u}{\\partial y} = x' }],
          mistakes: [{ expr: 'cos(x y+z)', code: 'inner' }, { expr: 'y cos(x y+z)', code: 'wrongVar' }],
        },
        {
          wrt: 'z', answer: { tex: '\\cos(xy+z)', expr: 'cos(x y+z)' },
          layers: [{ tex: 'f = \\sin u', dtex: '\\dfrac{df}{du} = \\cos u' }, { tex: 'u = xy+z', dtex: '\\dfrac{\\partial u}{\\partial z} = 1' }],
          mistakes: [{ expr: '-cos(x y+z)', code: 'sign' }, { expr: 'y cos(x y+z)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l3-total-softplus', level: 3, kind: 'total',
      title: t('Логистическая потеря по весу и сдвигу', 'The logistic loss in the weight and the bias', 'Vazn va siljish bo‘yicha logistik yo‘qotish'),
      note: t('Потеря логистической регрессии для объекта класса 1 с признаком 2: $L = \\ln(1+e^{-z})$, $z = 2w+b$. Градиент $\\nabla L$ — то, по чему шагает градиентный спуск.',
        'The logistic-regression loss for a class-1 example with feature 2: $L = \\ln(1+e^{-z})$, $z = 2w+b$. The gradient $\\nabla L$ is what gradient descent steps along.',
        '1-sinf obyekti uchun belgisi 2 bo‘lgan logistik regressiya yo‘qotishi: $L = \\ln(1+e^{-z})$, $z = 2w+b$. $\\nabla L$ gradiyent — gradiyent tushish shu bo‘yicha qadam tashlaydi.'),
      fn: { name: 'L', args: ['w', 'b'], tex: '\\ln\\left(1+e^{-(2w+b)}\\right)', expr: 'ln(1+e^(-(2w+b)))' },
      vars: [{ name: 'w', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], point: [],
      partials: [
        {
          wrt: 'w', answer: { tex: '-\\dfrac{2e^{-(2w+b)}}{1+e^{-(2w+b)}}', expr: '-2e^(-(2w+b))/(1+e^(-(2w+b)))' },
          layers: [
            { tex: 'L = \\ln v', dtex: '\\dfrac{dL}{dv} = \\dfrac{1}{v}' },
            { tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' },
            { tex: 'u = -(2w+b)', dtex: '\\dfrac{\\partial u}{\\partial w} = -2' },
          ],
          mistakes: [{ expr: '1/(1+e^(-(2w+b)))', code: 'stop' }, { expr: '-e^(-(2w+b))/(1+e^(-(2w+b)))', code: 'wrongVar' }],
        },
        {
          wrt: 'b', answer: { tex: '-\\dfrac{e^{-(2w+b)}}{1+e^{-(2w+b)}}', expr: '-e^(-(2w+b))/(1+e^(-(2w+b)))' },
          layers: [
            { tex: 'L = \\ln v', dtex: '\\dfrac{dL}{dv} = \\dfrac{1}{v}' },
            { tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' },
            { tex: 'u = -(2w+b)', dtex: '\\dfrac{\\partial u}{\\partial b} = -1' },
          ],
          mistakes: [{ expr: 'e^(-(2w+b))/(1+e^(-(2w+b)))', code: 'sign' }, { expr: '-2e^(-(2w+b))/(1+e^(-(2w+b)))', code: 'wrongVar' }],
        },
      ],
    },
    /* ------- градиент в точке: ∇f(P₀), длина, направление наискорейшего роста, производная по направлению ------- */
    {
      key: 'l1-grad-exp', level: 1, kind: 'gradient',
      title: t('Градиент экспоненты от линейной функции', 'The gradient of an exponential of a linear function', 'Chiziqli funksiya eksponentasining gradiyenti'),
      fn: { name: 'f', args: ['x', 'y'], tex: 'e^{3x+4y}', expr: 'e^(3x+4y)' },
      vars: [{ name: 'x', min: -1, max: 1 }, { name: 'y', min: -1, max: 1 }], point: [{ name: 'x', value: 0 }, { name: 'y', value: 0 }],
      partials: [
        {
          wrt: 'x', answer: { tex: '3e^{3x+4y}', expr: '3e^(3x+4y)' },
          layers: [{ tex: 'f = e^u', dtex: '\\dfrac{df}{du} = e^u' }, { tex: 'u = 3x+4y', dtex: '\\dfrac{\\partial u}{\\partial x} = 3' }],
          mistakes: [{ expr: 'e^(3x+4y)', code: 'inner' }, { expr: '4e^(3x+4y)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: '4e^{3x+4y}', expr: '4e^(3x+4y)' },
          layers: [{ tex: 'f = e^u', dtex: '\\dfrac{df}{du} = e^u' }, { tex: 'u = 3x+4y', dtex: '\\dfrac{\\partial u}{\\partial y} = 4' }],
          mistakes: [{ expr: 'e^(3x+4y)', code: 'inner' }, { expr: '3e^(3x+4y)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l2-grad-sqrt-dir', level: 2, kind: 'gradient',
      title: t('Градиент корня и производная по направлению', 'The gradient of a root and a directional derivative', 'Ildiz gradiyenti va yo‘nalish bo‘yicha hosila'),
      fn: { name: 'f', args: ['x', 'y'], tex: '\\sqrt{x^2+y^2+4}', expr: 'sqrt(x^2+y^2+4)' },
      vars: [{ name: 'x', min: -3, max: 3 }, { name: 'y', min: -3, max: 3 }], point: [{ name: 'x', value: 1 }, { name: 'y', value: 2 }], dir: [1, 1],
      partials: [
        {
          wrt: 'x', answer: { tex: '\\dfrac{x}{\\sqrt{x^2+y^2+4}}', expr: 'x/sqrt(x^2+y^2+4)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+y^2+4', dtex: '\\dfrac{\\partial u}{\\partial x} = 2x' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+y^2+4))', code: 'inner' }, { expr: 'y/sqrt(x^2+y^2+4)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: '\\dfrac{y}{\\sqrt{x^2+y^2+4}}', expr: 'y/sqrt(x^2+y^2+4)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+y^2+4', dtex: '\\dfrac{\\partial u}{\\partial y} = 2y' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+y^2+4))', code: 'inner' }, { expr: 'x/sqrt(x^2+y^2+4)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l3-grad-norm3', level: 3, kind: 'gradient',
      title: t('Градиент функции трёх переменных', 'The gradient of a function of three variables', 'Uch o‘zgaruvchili funksiyaning gradiyenti'),
      fn: { name: 'f', args: ['x', 'y', 'z'], tex: '\\sqrt{x^2+2y^2+3z^2}', expr: 'sqrt(x^2+2y^2+3z^2)' },
      vars: [{ name: 'x', min: 0.5, max: 2 }, { name: 'y', min: 0.5, max: 2 }, { name: 'z', min: 0.5, max: 2 }],
      point: [{ name: 'x', value: 1 }, { name: 'y', value: 1 }, { name: 'z', value: 1 }], dir: [2, -1, 2],
      partials: [
        {
          wrt: 'x', answer: { tex: '\\dfrac{x}{\\sqrt{x^2+2y^2+3z^2}}', expr: 'x/sqrt(x^2+2y^2+3z^2)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+2y^2+3z^2', dtex: '\\dfrac{\\partial u}{\\partial x} = 2x' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+2y^2+3z^2))', code: 'inner' }, { expr: '2y/sqrt(x^2+2y^2+3z^2)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: '\\dfrac{2y}{\\sqrt{x^2+2y^2+3z^2}}', expr: '2y/sqrt(x^2+2y^2+3z^2)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+2y^2+3z^2', dtex: '\\dfrac{\\partial u}{\\partial y} = 4y' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+2y^2+3z^2))', code: 'inner' }, { expr: 'x/sqrt(x^2+2y^2+3z^2)', code: 'wrongVar' }],
        },
        {
          wrt: 'z', answer: { tex: '\\dfrac{3z}{\\sqrt{x^2+2y^2+3z^2}}', expr: '3z/sqrt(x^2+2y^2+3z^2)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+2y^2+3z^2', dtex: '\\dfrac{\\partial u}{\\partial z} = 6z' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+2y^2+3z^2))', code: 'inner' }, { expr: '2y/sqrt(x^2+2y^2+3z^2)', code: 'wrongVar' }],
        },
      ],
    },
    /* ------------- дифференциал и приращение: df («чек» по градиенту-«ценнику») против точного Δf ------------- */
    {
      key: 'l1-diff-mse', level: 1, kind: 'differential',
      title: t('Квадратичная ошибка: dL против ΔL', 'Squared error: dL versus ΔL', 'Kvadratik xato: dL va ΔL'),
      note: t('Квадратичная ошибка модели $\\hat y = 3w + b$ на объекте с ответом $y = 2$: $L = (\\hat y - y)^2$.',
        'The squared error of the model $\\hat y = 3w + b$ on an example with the answer $y = 2$: $L = (\\hat y - y)^2$.',
        '$\\hat y = 3w + b$ modelning javobi $y = 2$ bo‘lgan obyektdagi kvadratik xatosi: $L = (\\hat y - y)^2$.'),
      fn: { name: 'L', args: ['w', 'b'], tex: '(3w+b-2)^2', expr: '(3w+b-2)^2' },
      vars: [{ name: 'w', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], point: [{ name: 'w', value: 1 }, { name: 'b', value: 1 }],
      step: { d: [-0.72, 0.51] },
      partials: [
        {
          wrt: 'w', answer: { tex: '6(3w+b-2)', expr: '6(3w+b-2)' },
          layers: [{ tex: 'L = u^2', dtex: '\\dfrac{dL}{du} = 2u' }, { tex: 'u = 3w+b-2', dtex: '\\dfrac{\\partial u}{\\partial w} = 3' }],
          mistakes: [{ expr: '2(3w+b-2)', code: 'inner' }, { expr: '3(3w+b-2)^2', code: 'power' }],
        },
        {
          wrt: 'b', answer: { tex: '2(3w+b-2)', expr: '2(3w+b-2)' },
          layers: [{ tex: 'L = u^2', dtex: '\\dfrac{dL}{du} = 2u' }, { tex: 'u = 3w+b-2', dtex: '\\dfrac{\\partial u}{\\partial b} = 1' }],
          mistakes: [{ expr: '6(3w+b-2)', code: 'wrongVar' }, { expr: '(3w+b-2)^2', code: 'power' }],
        },
      ],
    },
    {
      key: 'l2-diff-dist', level: 2, kind: 'differential',
      title: t('Расстояние до начала координат: df и Δf', 'The distance to the origin: df and Δf', 'Koordinata boshigacha masofa: df va Δf'),
      fn: { name: 'f', args: ['x', 'y'], tex: '\\sqrt{x^2+y^2}', expr: 'sqrt(x^2+y^2)' },
      vars: [{ name: 'x', min: 1, max: 5 }, { name: 'y', min: 1, max: 5 }], point: [{ name: 'x', value: 3 }, { name: 'y', value: 4 }],
      step: { d: [0.3, -0.4] },
      partials: [
        {
          wrt: 'x', answer: { tex: '\\dfrac{x}{\\sqrt{x^2+y^2}}', expr: 'x/sqrt(x^2+y^2)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+y^2', dtex: '\\dfrac{\\partial u}{\\partial x} = 2x' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+y^2))', code: 'inner' }, { expr: 'y/sqrt(x^2+y^2)', code: 'wrongVar' }],
        },
        {
          wrt: 'y', answer: { tex: '\\dfrac{y}{\\sqrt{x^2+y^2}}', expr: 'y/sqrt(x^2+y^2)' },
          layers: [{ tex: 'f = \\sqrt{u}', dtex: '\\dfrac{df}{du} = \\dfrac{1}{2\\sqrt{u}}' }, { tex: 'u = x^2+y^2', dtex: '\\dfrac{\\partial u}{\\partial y} = 2y' }],
          mistakes: [{ expr: '1/(2sqrt(x^2+y^2))', code: 'inner' }, { expr: 'x/sqrt(x^2+y^2)', code: 'wrongVar' }],
        },
      ],
    },
    {
      key: 'l3-diff-logloss-gd', level: 3, kind: 'differential',
      title: t('Шаг градиентного спуска по логистической потере', 'A gradient-descent step on the logistic loss', 'Logistik yo‘qotish bo‘yicha gradiyent tushish qadami'),
      note: t('Потеря логистической регрессии для объекта класса 1 с признаком 1 и вторым признаком 2: $L = \\ln(1+e^{-z})$, $z = w + 2b$. Шаг градиентного спуска — против градиента.',
        'The logistic-regression loss for a class-1 example: $L = \\ln(1+e^{-z})$, $z = w + 2b$. A gradient-descent step goes against the gradient.',
        '1-sinf obyekti uchun logistik regressiya yo‘qotishi: $L = \\ln(1+e^{-z})$, $z = w + 2b$. Gradiyent tushish qadami — gradiyentga qarshi.'),
      fn: { name: 'L', args: ['w', 'b'], tex: '\\ln\\left(1+e^{-(w+2b)}\\right)', expr: 'ln(1+e^(-(w+2b)))' },
      vars: [{ name: 'w', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], point: [{ name: 'w', value: 0 }, { name: 'b', value: 0 }],
      step: { eta: 0.5 },
      partials: [
        {
          wrt: 'w', answer: { tex: '-\\dfrac{e^{-(w+2b)}}{1+e^{-(w+2b)}}', expr: '-e^(-(w+2b))/(1+e^(-(w+2b)))' },
          layers: [
            { tex: 'L = \\ln v', dtex: '\\dfrac{dL}{dv} = \\dfrac{1}{v}' },
            { tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' },
            { tex: 'u = -(w+2b)', dtex: '\\dfrac{\\partial u}{\\partial w} = -1' },
          ],
          mistakes: [{ expr: 'e^(-(w+2b))/(1+e^(-(w+2b)))', code: 'sign' }, { expr: '-2e^(-(w+2b))/(1+e^(-(w+2b)))', code: 'wrongVar' }],
        },
        {
          wrt: 'b', answer: { tex: '-\\dfrac{2e^{-(w+2b)}}{1+e^{-(w+2b)}}', expr: '-2e^(-(w+2b))/(1+e^(-(w+2b)))' },
          layers: [
            { tex: 'L = \\ln v', dtex: '\\dfrac{dL}{dv} = \\dfrac{1}{v}' },
            { tex: 'v = 1+e^{u}', dtex: '\\dfrac{dv}{du} = e^{u}' },
            { tex: 'u = -(w+2b)', dtex: '\\dfrac{\\partial u}{\\partial b} = -2' },
          ],
          mistakes: [{ expr: '1/(1+e^(-(w+2b)))', code: 'stop' }, { expr: '-e^(-(w+2b))/(1+e^(-(w+2b)))', code: 'wrongVar' }],
        },
      ],
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
