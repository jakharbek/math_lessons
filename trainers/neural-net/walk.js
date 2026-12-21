/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Разбор вручную» (MC.nnWalk): один шаг обучения сети 2–2–1 по шагам, как в тетради.
 *
 *   VARIANTS        — разборы шага обучения разной подробности: «Разбор из 20 шагов» (s20, сеть NET221) — каждое
 *                     звено цепочки отдельным шагом; «Разбор из 10 шагов» (s10, сеть NET10, self: true) — «сначала
 *                     сам»: у шага задание буквами (task), решение с числами закрыто до «Показать решение», а схема
 *                     не показывает числа закрытого шага. Следующий вариант добавляется ещё одной записью
 *                     {id, count, net, bank, steps}: вид, печать, переключатель вариантов и тест подхватят его сами.
 *   model(net)      — все числа разбора из условия сети (x, y, веса, η): прямой проход, δ, градиенты, новые веса,
 *                     проверка; ничего не набрано руками — тест сверяет их с движком Dense (MC.nnArch.dense.run).
 *   build(id, lang) — шаги варианта на языке: {n, id, phase, title, given[], task[], tex[], text[], qa[], net}; формулы — TeX,
 *                     в тексте — $…$; числа ru/uz с запятой, en — с точкой.
 *   netSvg(st, o)   — схема сети на шаге: что уже посчитано, что выделено (рёбра и нейроны шага), градиенты ∇ и новые
 *                     веса на рёбрах; уже 520 px — слои сверху вниз.
 *   mount(host)     — вид на странице: «По шагам» (Назад / Далее, точки шагов, ← →), «Все шаги» (весь разбор
 *                     подряд, вопросы к шагам раскрываются) и «Для тетради» (только формулы и итоговая таблица —
 *                     переписывать); «Печать» — лист A4 в светлой теме. Настройки — mc:nn-walk {v, view, step, qa, open}
 *                     (open — какие решения варианта «сначала сам» уже открыты).
 *
 * Числа: в тетради пишем 4 знака после запятой, а считаем по точным значениям. Там, где произведение округлённых
 * чисел даёт другой последний знак, у шага есть пометка «Округление» (тест проверяет каждую такую пару).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;
  const H = (...a) => MC.h(...a);

  /* ================================ числа ================================ */
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  /** Округление «как в тетради»: ровно половина — от нуля (0,73055 → 0,7306), без шума двоичной записи. */
  const r4h = (v) => Math.sign(v) * Math.round(+(Math.abs(v) * 1e4).toFixed(6)) / 1e4;
  /** Сеть 2–2–1: сигмоида в обоих слоях, L = ½(ŷ − y)². */
  const NET221 = { x1: 1, x2: 0.5, y: 1, w11: 0.5, w12: -0.2, b1: 0.1, w21: 0.3, w22: 0.8, b2: -0.1, v1: 0.7, v2: -0.4, b3: 0.2, eta: 0.5 };
  /** Сеть «Разбора из 10 шагов»: та же архитектура, свои числа (x₂ = 2, отрицательные w₂₁, b₂, v₂). */
  const NET10 = { x1: 1, x2: 2, y: 1, w11: 0.1, w12: 0.2, b1: 0.1, w21: -0.1, w22: 0.3, b2: -0.2, v1: 0.4, v2: -0.5, b3: 0.2, eta: 0.5 };
  const PARAMS = ['w11', 'w12', 'b1', 'w21', 'w22', 'b2', 'v1', 'v2', 'b3'];

  function forward(n, P) {
    const z1 = P.w11 * n.x1 + P.w12 * n.x2 + P.b1;
    const a1 = sig(z1);
    const z2 = P.w21 * n.x1 + P.w22 * n.x2 + P.b2;
    const a2 = sig(z2);
    const z3 = P.v1 * a1 + P.v2 * a2 + P.b3;
    const a3 = sig(z3);
    return { z1, a1, z2, a2, z3, a3, L: 0.5 * (a3 - n.y) ** 2 };
  }
  function model(n = NET221) {
    const P = {};
    PARAMS.forEach((k) => (P[k] = n[k]));
    const F = forward(n, P);
    const { z1, a1, z2, a2, z3, a3, L } = F;
    const u = a3 - n.y;
    const s3 = a3 * (1 - a3);
    const s1 = a1 * (1 - a1);
    const s2 = a2 * (1 - a2);
    const d3 = u * s3;
    const d1 = d3 * n.v1 * s1;
    const d2 = d3 * n.v2 * s2;
    const g = { w11: d1 * n.x1, w12: d1 * n.x2, b1: d1, w21: d2 * n.x1, w22: d2 * n.x2, b2: d2, v1: d3 * a1, v2: d3 * a2, b3: d3 };
    const NW = {};
    const step = {};
    PARAMS.forEach((k) => {
      step[k] = -n.eta * g[k];
      NW[k] = n[k] + step[k];
    });
    const F2 = forward(n, NW);
    const h = 0.001;
    const Lz = (zz1, zz2, zz3) => {
      const A1 = zz1 == null ? a1 : sig(zz1);
      const A2 = zz2 == null ? a2 : sig(zz2);
      const Z3 = zz3 == null ? n.v1 * A1 + n.v2 * A2 + n.b3 : zz3;
      return 0.5 * (sig(Z3) - n.y) ** 2;
    };
    const e3 = Math.exp(-z3);
    const gn2 = PARAMS.reduce((s, k) => s + g[k] * g[k], 0);
    // числа, которые в тетради получаются из уже округлённых (4 знака) — их и пишем в выкладках
    const R = (k) => r4(F[k]);
    return {
      n, P, F, g, NW, step, F2, h,
      z1, a1, z2, a2, z3, a3, L, u, s1, s2, s3, d1, d2, d3,
      om1: 1 - a1, om2: 1 - a2, om3: 1 - a3, u2: u * u,
      e1: Math.exp(-z1), e2: Math.exp(-z2), e3, q: 1 + e3, q2: (1 + e3) ** 2, iq2: -1 / (1 + e3) ** 2, twoU: 2 * u,
      t11: n.w11 * n.x1, t12: n.w12 * n.x2, t21: n.w21 * n.x1, t22: n.w22 * n.x2,
      p31: n.v1 * R('a1'), p32: n.v2 * R('a2'), ga1: d3 * n.v1, ga2: d3 * n.v2,
      // проверка сдвигом: z₃ + h, z₂ + h, v₁ + h
      Lz3: Lz(null, null, z3 + h), Lz2: Lz(null, z2 + h, null), z3v: (n.v1 + h) * R('a1'),
      gn2, Ln: F2.L, dLn: F2.L - L, dLpred: -n.eta * gn2, un2: (F2.a3 - n.y) ** 2,
      p31n: NW.v1 * r4(F2.a1), p32n: NW.v2 * r4(F2.a2),
    };
  }

  /* ================================ запись чисел ================================ */
  const trim = (s) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
  /** Число для TeX: d знаков (или коротко, d = null), ru/uz — запятая; sign — «+» у положительных. */
  function numTex(v, d, lang, sign) {
    let s = d == null ? trim(String(+v.toFixed(10))) : Math.abs(v).toFixed(d);
    if (d == null) s = s.replace('-', '');
    const neg = v < 0 && Number(s) !== 0;
    if (lang !== 'en') s = s.replace('.', '{,}');
    return (neg ? '-' : sign && v > 0 ? '+' : '') + s;
  }
  /** Число для подписи на схеме (не TeX): настоящий минус, запятая. */
  function numTxt(v, d, lang) {
    let s = d == null ? trim(String(+v.toFixed(10))) : Math.abs(v).toFixed(d);
    if (d == null) s = s.replace('-', '');
    const neg = v < 0 && Number(s) !== 0;
    if (lang !== 'en') s = s.replace('.', ',');
    return (neg ? '−' : '') + s;
  }
  /** Набор записей чисел шага на языке: N.a1 = '0{,}6225', N.w12 = '-0{,}2', P(v), F(v, d). */
  function notes(M, lang) {
    const F = (v, d = 4, sg) => numTex(v, d, lang, sg);
    const P = (v) => numTex(v, null, lang);
    const N = { F, P };
    for (const k of Object.keys(M.n)) N[k] = P(M.n[k]);
    for (const k of ['z3', 'a1', 'a2', 'a3', 'L', 'u', 's1', 's2', 's3', 'd1', 'd2', 'd3', 'om1', 'om2', 'om3', 'u2', 'e1', 'e2', 'e3', 'q', 'q2', 'iq2', 'twoU', 'ga1', 'ga2', 'Ln', 'un2']) N[k] = F(M[k]);
    N.z1 = P(M.z1);
    N.z2 = P(M.z2);
    for (const k of PARAMS) {
      N['g' + k] = F(M.g[k]);
      N['n' + k] = F(M.NW[k]);
      N['s' + k] = F(-M.step[k]); // η·∂L/∂p — сколько вычитаем
    }
    for (const k of ['z1', 'a1', 'z2', 'a2', 'z3', 'a3']) N[k + 'n'] = F(M.F2[k]);
    N.h = P(M.h);
    return N;
  }

  /* ================================ слова ================================ */
  const L3 = (ru, en, uz) => ({ ru, en, uz });
  const UI = {
    ru: {
      own: ['Такой же разбор для задачи, которую вы решаете, — в карточке задачи: блок «Разбор по шагам — как в тетради». Число шагов там задаёт сеть задачи.', 'Перейти к задаче'],
      kicker: 'Разбор вручную', title: 'Один шаг обучения сети 2–2–1 — как в тетради',
      variant: 'Вариант разбора', count: (n) => 'Разбор из ' + n + ' шагов', of: (k, n) => k + ' / ' + n,
      view: 'Вид', views: { steps: 'По шагам', all: 'Все шаги', book: 'Для тетради' },
      prev: 'Назад', next: 'Далее', first: 'К началу', keys: '← → — соседний шаг, Home / End — первый и последний',
      dot: (k, t) => 'Шаг ' + k + ': ' + t,
      qa: 'Вопросы к этому шагу', qaAll: 'Раскрыть все вопросы', qaNone: 'Свернуть все вопросы', withQa: 'С ответами на вопросы',
      print: 'Печать', solve: 'Решать эту сеть в тренажёре', ask: 'Спросить наставника о шаге',
      askText: (k, n, t) => 'Объясни шаг ' + k + ' из ' + n + ' («' + t + '») разбора шага обучения сети 2–2–1: откуда каждое число и почему так.',
      phase: { given: 'Условие', fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', check: 'Проверка' },
      round: 'Округление', step: (k) => 'Шаг ' + k,
      bookNote: 'Только формулы — удобно переписывать. Пояснения и вопросы — в видах «По шагам» и «Все шаги».',
      table: 'Итог шага обучения: все девять параметров', th: ['Параметр', 'Было', '$\\partial L/\\partial p$', 'Стало'],
      lossLine: (a, b) => 'Ошибка: $L = ' + a + ' \\;\\to\\; ' + b + '$',
      netGiven: 'Схема сети: условие', netDone: 'Схема сети после шага обучения',
      printTitle: 'Один шаг обучения сети 2–2–1', printSub: (n) => 'Разбор из ' + n + ' шагов · Математика по косточкам · тренажёр «Нейронная сеть»',
      name: 'Имя', date: 'Дата',
      show: 'Показать решение', hide: 'Скрыть решение', showAll: 'Показать все решения', hideAll: 'Скрыть все решения',
      self: 'Сначала посчитайте шаг в тетради, потом откройте решение и сверьте. Пока решение закрыто, схема не показывает числа этого шага.',
      taskH: 'Задание', solH: 'Решение',
      svg: { in: (i) => 'вход x' + i, hid: (i) => 'скрытый h' + i, out: 'выход ŷ', aria: (k, t) => 'Схема сети на шаге ' + k + ': ' + t },
    },
    en: {
      own: ['The same walkthrough for the problem you are solving is in the problem card: the “Step by step — as in a notebook” block. There the network of the problem sets the number of steps.', 'Go to the problem'],
      kicker: 'Worked by hand', title: 'One training step of a 2–2–1 network — as in a notebook',
      variant: 'Walkthrough variant', count: (n) => 'Walkthrough in ' + n + ' steps', of: (k, n) => k + ' / ' + n,
      view: 'View', views: { steps: 'Step by step', all: 'All steps', book: 'For the notebook' },
      prev: 'Back', next: 'Next', first: 'To the start', keys: '← → — the neighbouring step, Home / End — the first and the last',
      dot: (k, t) => 'Step ' + k + ': ' + t,
      qa: 'Questions about this step', qaAll: 'Open all questions', qaNone: 'Close all questions', withQa: 'With answers to the questions',
      print: 'Print', solve: 'Solve this network in the trainer', ask: 'Ask the tutor about the step',
      askText: (k, n, t) => 'Explain step ' + k + ' of ' + n + ' (“' + t + '”) of the walkthrough of one training step of the 2–2–1 network: where every number comes from and why.',
      phase: { given: 'Given', fw: 'Forward pass', bw: 'Backward pass', up: 'Update', check: 'Check' },
      round: 'Rounding', step: (k) => 'Step ' + k,
      bookNote: 'Formulas only — easy to copy. Explanations and questions are in the “Step by step” and “All steps” views.',
      table: 'Result of the training step: all nine parameters', th: ['Parameter', 'Before', '$\\partial L/\\partial p$', 'After'],
      lossLine: (a, b) => 'Loss: $L = ' + a + ' \\;\\to\\; ' + b + '$',
      netGiven: 'The network: given', netDone: 'The network after the training step',
      printTitle: 'One training step of a 2–2–1 network', printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · the “Neural network” trainer',
      name: 'Name', date: 'Date',
      show: 'Show the solution', hide: 'Hide the solution', showAll: 'Show all solutions', hideAll: 'Hide all solutions',
      self: 'First work the step out in your notebook, then open the solution and compare. While the solution is closed, the diagram does not show the numbers of this step.',
      taskH: 'Task', solH: 'Solution',
      svg: { in: (i) => 'input x' + i, hid: (i) => 'hidden h' + i, out: 'output ŷ', aria: (k, t) => 'The network at step ' + k + ': ' + t },
    },
    uz: {
      own: ['Siz yechayotgan masala uchun xuddi shunday tahlil masala kartasida: «Qadamma-qadam tahlil — daftardagidek» bloki. U yerda qadamlar sonini masala tarmog‘i belgilaydi.', 'Masalaga o‘tish'],
      kicker: 'Qo‘lda tahlil', title: '2–2–1 tarmoqning bitta o‘qitish qadami — daftardagidek',
      variant: 'Tahlil varianti', count: (n) => n + ' qadamli tahlil', of: (k, n) => k + ' / ' + n,
      view: 'Ko‘rinish', views: { steps: 'Qadamma-qadam', all: 'Barcha qadamlar', book: 'Daftar uchun' },
      prev: 'Orqaga', next: 'Keyingi', first: 'Boshiga', keys: '← → — qo‘shni qadam, Home / End — birinchi va oxirgi',
      dot: (k, t) => k + '-qadam: ' + t,
      qa: 'Bu qadamga savollar', qaAll: 'Barcha savollarni ochish', qaNone: 'Barcha savollarni yopish', withQa: 'Savollarga javoblar bilan',
      print: 'Chop etish', solve: 'Bu tarmoqni mashqda yechish', ask: 'Qadam haqida ustozdan so‘rash',
      askText: (k, n, t) => '2–2–1 tarmoqning bitta o‘qitish qadami tahlilidagi ' + n + ' tadan ' + k + '-qadamni («' + t + '») tushuntir: har bir son qayerdan va nega shunday.',
      phase: { given: 'Shart', fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', up: 'Yangilash', check: 'Tekshiruv' },
      round: 'Yaxlitlash', step: (k) => k + '-qadam',
      bookNote: 'Faqat formulalar — ko‘chirib yozish qulay. Izohlar va savollar «Qadamma-qadam» va «Barcha qadamlar» ko‘rinishlarida.',
      table: 'O‘qitish qadami natijasi: barcha to‘qqizta parametr', th: ['Parametr', 'Edi', '$\\partial L/\\partial p$', 'Bo‘ldi'],
      lossLine: (a, b) => 'Xato: $L = ' + a + ' \\;\\to\\; ' + b + '$',
      netGiven: 'Tarmoq sxemasi: shart', netDone: 'O‘qitish qadamidan keyingi tarmoq sxemasi',
      printTitle: '2–2–1 tarmoqning bitta o‘qitish qadami', printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Neyron tarmoq» mashqi',
      name: 'Ism', date: 'Sana',
      show: 'Yechimni ko‘rsatish', hide: 'Yechimni yashirish', showAll: 'Barcha yechimlarni ko‘rsatish', hideAll: 'Barcha yechimlarni yashirish',
      self: 'Avval qadamni daftarda o‘zingiz hisoblang, keyin yechimni ochib solishtiring. Yechim yopiq turganda sxema shu qadamning sonlarini ko‘rsatmaydi.',
      taskH: 'Topshiriq', solH: 'Yechim',
      svg: { in: (i) => 'kirish x' + i, hid: (i) => 'yashirin h' + i, out: 'chiqish ŷ', aria: (k, t) => k + '-qadamdagi tarmoq sxemasi: ' + t },
    },
  };
  /** Слова внутри формул (\text{…}). */
  const W = {
    ru: { input: 'вход', answer: 'правильный ответ', wsum: 'взвешенная сумма нейрона', ex: 'пример', act: 'выход нейрона (активация)', out: 'ответ сети', loss: 'ошибка', eta: 'шаг обучения', neuron: 'нейрон', weights: 'веса и сдвиг',
      change: 'изменение ошибки', shift: 'малый сдвиг параметра', given: 'задаём сами', computed: 'вычисляются', goal: 'цель', yconst: '$y$ — константа', perNeuron: 'одно число на каждый нейрон',
      notDelta: '— это уже не', check: 'проверка сдвигом', rule: 'правило', unchanged: 'не изменилось', by: 'по', newer: 'новые веса', each: 'для каждого из девяти параметров' },
    en: { input: 'input', answer: 'correct answer', wsum: 'weighted sum of neuron', ex: 'example', act: 'neuron output (activation)', out: 'network output', loss: 'loss', eta: 'learning rate', neuron: 'neuron', weights: 'weights and bias',
      change: 'change of the loss', shift: 'small shift of the parameter', given: 'we set', computed: 'computed', goal: 'goal', yconst: '$y$ is a constant', perNeuron: 'one number per neuron',
      notDelta: '— this is no longer', check: 'shift check', rule: 'rule', unchanged: 'did not change', by: 'with respect to', newer: 'new weights', each: 'for each of the nine parameters' },
    uz: { input: 'kirish', answer: 'to‘g‘ri javob', wsum: 'neyronning vaznli yig‘indisi', ex: 'misol', act: 'neyron chiqishi (aktivatsiya)', out: 'tarmoq javobi', loss: 'xato', eta: 'o‘qitish qadami', neuron: 'neyron', weights: 'vaznlar va siljish',
      change: 'xatoning o‘zgarishi', shift: 'parametrning kichik siljishi', given: 'o‘zimiz beramiz', computed: 'hisoblanadi', goal: 'maqsad', yconst: '$y$ — o‘zgarmas', perNeuron: 'har bir neyronga bitta son',
      notDelta: '— bu endi', check: 'siljitib tekshirish', rule: 'qoida', unchanged: 'o‘zgarmadi', by: 'bo‘yicha', newer: 'yangi vaznlar', each: 'to‘qqizta parametrning har biri uchun' },
  };
  const tx = (s) => '\\text{' + s + '}';

  /* ================================ разбор из 20 шагов ================================ */
  // net: a — у каких нейронов уже есть выход a, d — ошибка δ, g — у каких параметров на схеме градиент ∇,
  // n — новые значения, L — 1 ошибка посчитана, re — проверка с новыми весами; hl — что выделить и цветом какой фазы.
  const ALLW = ['w11', 'w12', 'w21', 'w22'];
  const HID = ['h1', 'h2'];
  const ALLN = ['h1', 'h2', 'o'];
  const S20 = [
    {
      id: 'given', phase: 'given', net: { a: [], hl: { e: ['w11', 'w12'], n: ['h1'], c: 'given' } },
      tex: (N, w) => [
        tx(w.input + ': ') + 'x_1 = ' + N.x1 + ',\\; x_2 = ' + N.x2 + ' \\qquad ' + tx(w.answer + ': ') + 'y = ' + N.y,
        '\\begin{aligned} &h_1: && w_{11} = ' + N.w11 + ',\\; w_{12} = ' + N.w12 + ',\\; b_1 = ' + N.b1 + '\\\\ &h_2: && w_{21} = ' + N.w21 + ',\\; w_{22} = ' + N.w22 + ',\\; b_2 = ' + N.b2 + '\\\\ &\\hat y: && v_1 = ' + N.v1 + ',\\; v_2 = ' + N.v2 + ',\\; b_3 = ' + N.b3 + '\\end{aligned}',
        tx(w.wsum + ' ') + 'j:\\quad z_j = \\sum_i w_{ji}\\,x_i + b_j = w_{j1}x_1 + w_{j2}x_2 + b_j',
        '\\quad ' + tx(w.ex + ': ') + 'z_1 = w_{11}x_1 + w_{12}x_2 + b_1 = ' + N.w11 + '\\cdot ' + N.x1 + ' + (' + N.w12 + ')\\cdot ' + N.x2 + ' + ' + N.b1 + ' = ' + N.z1,
        tx(w.act + ': ') + '\\;a_j = \\sigma(z_j) = \\dfrac{1}{1 + e^{-z_j}}',
        '\\quad ' + tx(w.ex + ': ') + 'a_1 = \\sigma(' + N.z1 + ') = \\dfrac{1}{1 + e^{-' + N.z1 + '}} = \\dfrac{1}{1 + ' + N.e1 + '} = ' + N.a1,
        tx(w.out + ': ') + '\\hat y = a_3 \\qquad ' + tx(w.loss + ': ') + 'L = \\tfrac12\\,(\\hat y - y)^2 \\qquad ' + tx(w.eta + ': ') + '\\eta = ' + N.eta,
      ],
      ru: (N) => ({
        title: 'Условие и обозначения',
        text: ['Нейрон делает два действия. Первое: умножает каждый вход на вес своего ребра, складывает и прибавляет сдвиг — получается сумма $z$. Второе: пропускает $z$ через сигмоиду $\\sigma$ — получается выход $a$.',
          'В записи $w$ с двумя индексами первый — номер нейрона-получателя, второй — номер входа: $w_{21}$ стоит на ребре $x_1 \\to h_2$. Веса на схеме стоят на рёбрах, сдвиги $b$ — под нейронами. Веса выходного нейрона обозначены $v_1$ и $v_2$.'],
        qa: [
          ['Как читать значки ∂, δ, ∇, ≡, ⇒', ['$\\partial$ — «дэ», знак частной производной, всегда стоит в дроби. $\\delta$ — «дельта», имя одного конкретного числа (появится на шаге 8). $\\nabla$ на схеме — сокращение «производная $L$ по этому параметру». $\\equiv$ — «по определению равно». $\\Rightarrow$ — «следовательно». $\\sigma$ — «сигма». $\\hat y$ — «игрек с крышкой».',
            { tex: '\\dfrac{\\partial L}{\\partial w}\\ \\text{— дэ эль по дэ дубль-вэ}\\qquad \\delta_3 \\equiv \\dfrac{\\partial L}{\\partial z_3}\\qquad \\nabla v_1\\ \\text{на схеме} = \\dfrac{\\partial L}{\\partial v_1}' }]],
          ['Сколько знаков писать в тетради', ['Все промежуточные числа записываем с четырьмя знаками после запятой, а считаем по точным значениям — калькулятор держит их в памяти. Если перемножать уже округлённые числа, последний знак иногда выходит на единицу другим. Такие места в разборе отмечены пометкой «Округление»: в тетради верны оба варианта.']],
          ['Как эта сеть записана в задачах тренажёра', ['В задачах тренажёра у величин есть номер слоя в квадратных скобках. Скрытый слой — слой 1, выходной — слой 2:',
            { tex: 'w_{ij} = w^{[1]}_{ij},\\quad b_1 = b^{[1]}_1,\\quad v_1 = w^{[2]}_{11},\\quad v_2 = w^{[2]}_{12},\\quad b_3 = b^{[2]}_1,\\quad z_3 = z^{[2]}_1,\\quad a_3 = \\hat y,\\quad \\delta_3 = \\delta^{[2]}_1' },
            'Кнопка «Решать эту сеть в тренажёре» над разбором добавляет ту же сеть задачей: там каждое число проверяет тренажёр.']],
        ],
      }),
      en: (N) => ({
        title: 'Given and notation',
        text: ['A neuron does two things. First, it multiplies every input by the weight of its edge, adds them up and adds the bias — this is the sum $z$. Second, it passes $z$ through the sigmoid $\\sigma$ — this is the output $a$.',
          'In $w$ with two indices the first one is the number of the receiving neuron and the second one is the number of the input: $w_{21}$ sits on the edge $x_1 \\to h_2$. The weights are on the edges of the diagram, the biases $b$ are under the neurons. The weights of the output neuron are called $v_1$ and $v_2$.'],
        qa: [
          ['How to read the signs ∂, δ, ∇, ≡, ⇒', ['$\\partial$ — “del”, the partial derivative sign, it always sits in a fraction. $\\delta$ — “delta”, the name of one particular number (it appears in step 8). $\\nabla$ on the diagram is short for “the derivative of $L$ with respect to this parameter”. $\\equiv$ — “equals by definition”. $\\Rightarrow$ — “therefore”. $\\sigma$ — “sigma”. $\\hat y$ — “y hat”.',
            { tex: '\\dfrac{\\partial L}{\\partial w}\\ \\text{— “del L by del w”}\\qquad \\delta_3 \\equiv \\dfrac{\\partial L}{\\partial z_3}\\qquad \\nabla v_1\\ \\text{on the diagram} = \\dfrac{\\partial L}{\\partial v_1}' }]],
          ['How many digits to write in the notebook', ['We write every intermediate number with four digits after the decimal point but compute with the exact values — the calculator keeps them in memory. If you multiply numbers that are already rounded, the last digit sometimes comes out one unit different. Such places are marked “Rounding” in the walkthrough: both versions are correct in the notebook.']],
          ['How this network is written in the trainer’s problems', ['In the trainer’s problems the quantities carry the layer number in square brackets. The hidden layer is layer 1, the output layer is layer 2:',
            { tex: 'w_{ij} = w^{[1]}_{ij},\\quad b_1 = b^{[1]}_1,\\quad v_1 = w^{[2]}_{11},\\quad v_2 = w^{[2]}_{12},\\quad b_3 = b^{[2]}_1,\\quad z_3 = z^{[2]}_1,\\quad a_3 = \\hat y,\\quad \\delta_3 = \\delta^{[2]}_1' },
            'The button “Solve this network in the trainer” above the walkthrough adds the same network as a problem: there the trainer checks every number.']],
        ],
      }),
      uz: (N) => ({
        title: 'Shart va belgilar',
        text: ['Neyron ikki ish qiladi. Birinchisi: har bir kirishni o‘z qirrasining vazniga ko‘paytiradi, qo‘shadi va siljishni qo‘shadi — $z$ yig‘indi hosil bo‘ladi. Ikkinchisi: $z$ ni $\\sigma$ sigmoidadan o‘tkazadi — $a$ chiqish hosil bo‘ladi.',
          'Ikki indeksli $w$ yozuvida birinchisi — qabul qiluvchi neyron raqami, ikkinchisi — kirish raqami: $w_{21}$ $x_1 \\to h_2$ qirrasida turadi. Sxemada vaznlar qirralarda, $b$ siljishlar — neyronlar ostida. Chiqish neyronining vaznlari $v_1$ va $v_2$ deb belgilangan.'],
        qa: [
          ['∂, δ, ∇, ≡, ⇒ belgilarini qanday o‘qish kerak', ['$\\partial$ — «de», xususiy hosila belgisi, doim kasrda turadi. $\\delta$ — «delta», bitta aniq sonning nomi (8-qadamda paydo bo‘ladi). Sxemadagi $\\nabla$ — «$L$ ning shu parametr bo‘yicha hosilasi» qisqartmasi. $\\equiv$ — «ta’rifga ko‘ra teng». $\\Rightarrow$ — «demak». $\\sigma$ — «sigma». $\\hat y$ — «qalpoqli igrek».',
            { tex: '\\dfrac{\\partial L}{\\partial w}\\ \\text{— de el de ve bo‘yicha}\\qquad \\delta_3 \\equiv \\dfrac{\\partial L}{\\partial z_3}\\qquad \\nabla v_1\\ \\text{sxemada} = \\dfrac{\\partial L}{\\partial v_1}' }]],
          ['Daftarga nechta raqam yozish kerak', ['Barcha oraliq sonlarni verguldan keyin to‘rtta raqam bilan yozamiz, hisoblashni esa aniq qiymatlar bilan qilamiz — kalkulyator ularni xotirada saqlaydi. Allaqachon yaxlitlangan sonlarni ko‘paytirsangiz, oxirgi raqam ba’zan bir birlikka farq qiladi. Tahlilda bunday joylar «Yaxlitlash» belgisi bilan ko‘rsatilgan: daftarda ikkala variant ham to‘g‘ri.']],
          ['Bu tarmoq mashq masalalarida qanday yozilgan', ['Mashq masalalarida kattaliklarda kvadrat qavs ichida qatlam raqami bor. Yashirin qatlam — 1-qatlam, chiqish qatlami — 2-qatlam:',
            { tex: 'w_{ij} = w^{[1]}_{ij},\\quad b_1 = b^{[1]}_1,\\quad v_1 = w^{[2]}_{11},\\quad v_2 = w^{[2]}_{12},\\quad b_3 = b^{[2]}_1,\\quad z_3 = z^{[2]}_1,\\quad a_3 = \\hat y,\\quad \\delta_3 = \\delta^{[2]}_1' },
            'Tahlil ustidagi «Bu tarmoqni mashqda yechish» tugmasi xuddi shu tarmoqni masala sifatida qo‘shadi: u yerda har bir sonni mashq tekshiradi.']],
        ],
      }),
    },
    {
      id: 'fw-h1', phase: 'fw', net: { a: ['h1'], hl: { e: ['w11', 'w12'], n: ['h1'], c: 'fw' } },
      tex: (N) => [
        '\\begin{aligned} z_1 &= w_{11}\\,x_1 + w_{12}\\,x_2 + b_1\\\\ &= ' + N.w11 + '\\cdot ' + N.x1 + ' + (' + N.w12 + ')\\cdot ' + N.x2 + ' + ' + N.b1 + '\\\\ &= ' + N.P(0.5) + ' - ' + N.P(0.1) + ' + ' + N.b1 + ' = ' + N.z1 + '\\end{aligned}',
        'a_1 = \\sigma(z_1) = \\dfrac{1}{1 + e^{-' + N.z1 + '}} = \\dfrac{1}{1 + ' + N.e1 + '} = ' + N.a1,
      ],
      ru: () => ({ title: 'Прямой проход: нейрон h₁', text: ['Сначала сумма $z_1$, потом активация $a_1$. Оба числа запишите рядом с нейроном: на обратном пути понадобится $a_1$.'], qa: [] }),
      en: () => ({ title: 'Forward pass: neuron h₁', text: ['First the sum $z_1$, then the activation $a_1$. Write both numbers next to the neuron: the backward pass will need $a_1$.'], qa: [] }),
      uz: () => ({ title: 'To‘g‘ri o‘tish: h₁ neyron', text: ['Avval $z_1$ yig‘indi, keyin $a_1$ aktivatsiya. Ikkala sonni neyron yoniga yozib qo‘ying: orqaga yo‘lda $a_1$ kerak bo‘ladi.'], qa: [] }),
    },
    {
      id: 'fw-h2', phase: 'fw', net: { a: ['h1', 'h2'], hl: { e: ['w21', 'w22'], n: ['h2'], c: 'fw' } },
      tex: (N) => [
        '\\begin{aligned} z_2 &= w_{21}\\,x_1 + w_{22}\\,x_2 + b_2\\\\ &= ' + N.w21 + '\\cdot ' + N.x1 + ' + ' + N.w22 + '\\cdot ' + N.x2 + ' + (' + N.b2 + ')\\\\ &= ' + N.P(0.3) + ' + ' + N.P(0.4) + ' - ' + N.P(0.1) + ' = ' + N.z2 + '\\end{aligned}',
        'a_2 = \\sigma(z_2) = \\dfrac{1}{1 + e^{-' + N.z2 + '}} = \\dfrac{1}{1 + ' + N.e2 + '} = ' + N.a2,
      ],
      ru: () => ({ title: 'Прямой проход: нейрон h₂', text: ['Тот же расчёт для второго скрытого нейрона: его веса $w_{21}$ и $w_{22}$ стоят на рёбрах, которые входят в $h_2$.'], qa: [] }),
      en: () => ({ title: 'Forward pass: neuron h₂', text: ['The same computation for the second hidden neuron: its weights $w_{21}$ and $w_{22}$ sit on the edges that come into $h_2$.'], qa: [] }),
      uz: () => ({ title: 'To‘g‘ri o‘tish: h₂ neyron', text: ['Ikkinchi yashirin neyron uchun xuddi shu hisob: uning $w_{21}$ va $w_{22}$ vaznlari $h_2$ ga kiruvchi qirralarda turadi.'], qa: [] }),
    },
    {
      id: 'fw-out', phase: 'fw', net: { a: ALLN, hl: { e: ['v1', 'v2'], n: ['o'], c: 'fw' } },
      tex: (N, w, M) => [
        '\\begin{aligned} z_3 &= v_1\\,a_1 + v_2\\,a_2 + b_3\\\\ &= ' + N.v1 + '\\cdot ' + N.a1 + ' + (' + N.v2 + ')\\cdot ' + N.a2 + ' + ' + N.b3 + '\\\\ &= ' + N.F(M.p31, 5) + ' - ' + N.F(-M.p32, 5) + ' + ' + N.b3 + ' = ' + N.F(M.p31 + M.p32 + M.n.b3, 5) + ' \\approx ' + N.z3 + '\\end{aligned}',
        '\\hat y = a_3 = \\sigma(z_3) = \\dfrac{1}{1 + e^{-' + N.z3 + '}} = \\dfrac{1}{1 + ' + N.e3 + '} = ' + N.a3,
      ],
      ru: () => ({ title: 'Прямой проход: выходной нейрон', text: ['Та же формула взвешенной суммы, но входы выходного нейрона — это выходы $a_1$ и $a_2$ скрытого слоя, а веса — $v_1$ и $v_2$.', 'Произведения записаны полностью, а сумма округлена в конце: так последний знак $z_3$ не «уплывает».'], qa: [] }),
      en: () => ({ title: 'Forward pass: the output neuron', text: ['The same weighted sum formula, but the inputs of the output neuron are the outputs $a_1$ and $a_2$ of the hidden layer, and the weights are $v_1$ and $v_2$.', 'The products are written in full and the sum is rounded at the end: this way the last digit of $z_3$ does not “drift”.'], qa: [] }),
      uz: () => ({ title: 'To‘g‘ri o‘tish: chiqish neyroni', text: ['Vaznli yig‘indining o‘sha formulasi, lekin chiqish neyronining kirishlari — yashirin qatlamning $a_1$ va $a_2$ chiqishlari, vaznlar esa $v_1$ va $v_2$.', 'Ko‘paytmalar to‘liq yozilgan, yig‘indi esa oxirida yaxlitlangan: shunda $z_3$ ning oxirgi raqami «suzib ketmaydi».'], qa: [] }),
    },
    {
      id: 'loss', phase: 'fw', net: { a: ALLN, L: 1, hl: { n: ['o', 'L'], c: 'fw' } },
      tex: (N) => ['\\begin{aligned} L &= \\tfrac12\\,(\\hat y - y)^2\\\\ &= \\tfrac12\\,(' + N.a3 + ' - ' + N.y + ')^2\\\\ &= \\tfrac12\\,(' + N.u + ')^2\\\\ &= \\tfrac12\\cdot ' + N.u2 + ' = ' + N.L + '\\end{aligned}'],
      ru: (N) => ({
        title: 'Считаем ошибку',
        text: ['Прямой проход закончен: сеть ответила $' + N.a3 + '$ вместо $' + N.y + '$, ошибка $' + N.L + '$. Дальше выясняем, как каждый из девяти параметров повлиял на $L$.'],
        qa: [['Почему разность возводят в квадрат', ['Квадрат делает ошибку неотрицательной: промах вверх и промах вниз одинаково плохи. Кроме того, у квадрата есть простая производная $2u$, и большой промах штрафуется сильнее маленького: промах $0{,}4$ стоит в четыре раза больше, чем $0{,}2$.']]],
      }),
      en: (N) => ({
        title: 'Computing the loss',
        text: ['The forward pass is over: the network answered $' + N.a3 + '$ instead of $' + N.y + '$, the loss is $' + N.L + '$. Next we find out how each of the nine parameters influenced $L$.'],
        qa: [['Why the difference is squared', ['The square makes the loss non-negative: missing upwards and missing downwards are equally bad. Besides, the square has a simple derivative $2u$, and a big miss is penalised more than a small one: a miss of $0.4$ costs four times as much as $0.2$.']]],
      }),
      uz: (N) => ({
        title: 'Xatoni hisoblaymiz',
        text: ['To‘g‘ri o‘tish tugadi: tarmoq $' + N.y + '$ o‘rniga $' + N.a3 + '$ deb javob berdi, xato $' + N.L + '$. Endi to‘qqizta parametrning har biri $L$ ga qanday ta’sir qilganini aniqlaymiz.'],
        qa: [['Nega ayirma kvadratga ko‘tariladi', ['Kvadrat xatoni manfiy bo‘lmaydigan qiladi: yuqoriga va pastga adashish bir xil yomon. Bundan tashqari, kvadratning hosilasi oddiy — $2u$, katta adashish kichigidan kuchliroq jazolanadi: $0{,}4$ ga adashish $0{,}2$ ga adashishdan to‘rt baravar qimmat.']]],
      }),
    },
    {
      id: 'what', phase: 'bw', net: { a: ALLN, L: 1 },
      tex: (N, w) => [
        '\\dfrac{\\partial L}{\\partial p} \\approx \\dfrac{\\Delta L}{\\Delta p} = \\dfrac{' + tx(w.change) + '}{' + tx(w.shift) + '\\ p}',
        '\\begin{aligned} &' + tx(w.given + ':') + ' && x_1, x_2,\\;\\; w_{11}, w_{12}, b_1,\\;\\; w_{21}, w_{22}, b_2,\\;\\; v_1, v_2, b_3\\\\ &' + tx(w.computed + ':') + ' && z_1, a_1,\\;\\; z_2, a_2,\\;\\; z_3, a_3,\\;\\; L\\end{aligned}',
        tx(w.goal + ':') + '\\quad \\dfrac{\\partial L}{\\partial v_1},\\ \\dfrac{\\partial L}{\\partial v_2},\\ \\dfrac{\\partial L}{\\partial b_3},\\ \\dfrac{\\partial L}{\\partial w_{11}},\\ \\dots,\\ \\dfrac{\\partial L}{\\partial b_2}',
      ],
      ru: (N) => ({
        title: 'Что мы ищем: производная L по параметру',
        text: ['Запись $\\partial L/\\partial p$ читается «производная $L$ по $p$». Сверху стоит то, что меняется в ответ (ошибка), снизу — то, что мы двигаем. Двигаем только одну величину, все остальные заданные величины стоят на месте.', 'Знак производной показывает направление: если она отрицательная, параметр надо увеличивать, чтобы ошибка упала. Модуль показывает силу влияния.'],
        qa: [['Откуда узнать, что величина — константа', ['Величина зависит только от того, что стоит левее неё на схеме. Проверка: есть ли в её формуле, прямо или через промежуточные шаги, переменная, по которой дифференцируем. Если нет, она ведёт себя как обычное число, и её производная равна нулю.',
          { tex: 'a_1 = \\sigma(w_{11}x_1 + w_{12}x_2 + b_1)\\quad\\Rightarrow\\quad \\dfrac{\\partial a_1}{\\partial v_1} = 0,\\qquad \\dfrac{\\partial a_1}{\\partial w_{11}} \\ne 0' },
          'В формуле $a_1$ нет $v_1$, поэтому относительно $v_1$ это просто число $' + N.a1 + '$. А от $w_{11}$ оно зависит, и там понадобится цепочка. «Константа» всегда означает «константа относительно той переменной, по которой дифференцируем».']]],
      }),
      en: (N) => ({
        title: 'What we are looking for: the derivative of L with respect to a parameter',
        text: ['$\\partial L/\\partial p$ reads “the derivative of $L$ with respect to $p$”. On top is what changes in response (the loss), at the bottom is what we move. We move only one quantity; all the other given quantities stay in place.', 'The sign of the derivative shows the direction: if it is negative, the parameter must be increased to lower the loss. The absolute value shows the strength of the influence.'],
        qa: [['How to tell that a quantity is a constant', ['A quantity depends only on what stands to the left of it on the diagram. The test: does its formula contain, directly or through intermediate steps, the variable we differentiate by? If not, it behaves like an ordinary number and its derivative is zero.',
          { tex: 'a_1 = \\sigma(w_{11}x_1 + w_{12}x_2 + b_1)\\quad\\Rightarrow\\quad \\dfrac{\\partial a_1}{\\partial v_1} = 0,\\qquad \\dfrac{\\partial a_1}{\\partial w_{11}} \\ne 0' },
          'The formula of $a_1$ has no $v_1$, so with respect to $v_1$ it is just the number $' + N.a1 + '$. But it does depend on $w_{11}$, and there a chain will be needed. “Constant” always means “constant with respect to the variable we differentiate by”.']]],
      }),
      uz: (N) => ({
        title: 'Nimani qidiramiz: L ning parametr bo‘yicha hosilasi',
        text: ['$\\partial L/\\partial p$ yozuvi «$L$ ning $p$ bo‘yicha hosilasi» deb o‘qiladi. Yuqorida javoban o‘zgaradigan narsa (xato), pastda — biz siljitadigan narsa. Faqat bitta kattalikni siljitamiz, qolgan barcha berilgan kattaliklar joyida turadi.', 'Hosila ishorasi yo‘nalishni ko‘rsatadi: agar u manfiy bo‘lsa, xato kamayishi uchun parametrni oshirish kerak. Moduli ta’sir kuchini ko‘rsatadi.'],
        qa: [['Kattalik o‘zgarmas ekanini qanday bilish mumkin', ['Kattalik faqat sxemada undan chapda turgan narsalarga bog‘liq. Tekshiruv: uning formulasida, to‘g‘ridan-to‘g‘ri yoki oraliq qadamlar orqali, biz differensiallayotgan o‘zgaruvchi bormi. Agar yo‘q bo‘lsa, u oddiy sondek o‘zini tutadi va hosilasi nolga teng.',
          { tex: 'a_1 = \\sigma(w_{11}x_1 + w_{12}x_2 + b_1)\\quad\\Rightarrow\\quad \\dfrac{\\partial a_1}{\\partial v_1} = 0,\\qquad \\dfrac{\\partial a_1}{\\partial w_{11}} \\ne 0' },
          '$a_1$ formulasida $v_1$ yo‘q, shuning uchun $v_1$ ga nisbatan bu shunchaki $' + N.a1 + '$ soni. $w_{11}$ ga esa bog‘liq, u yerda zanjir kerak bo‘ladi. «O‘zgarmas» doim «biz differensiallayotgan o‘zgaruvchiga nisbatan o‘zgarmas» degani.']]],
      }),
    },
    {
      id: 'chain', phase: 'bw', net: { a: ALLN, L: 1, hl: { n: ['o', 'L'], c: 'bw' } },
      tex: () => [
        'z_3 \\xrightarrow{\\ \\sigma\\ } a_3 \\xrightarrow{\\ \\frac12(\\,\\cdot\\, - y)^2\\ } L',
        '\\Delta a_3 \\approx \\dfrac{\\partial a_3}{\\partial z_3}\\cdot\\Delta z_3 \\qquad \\Delta L \\approx \\dfrac{\\partial L}{\\partial a_3}\\cdot\\Delta a_3',
        '\\Rightarrow\\quad \\Delta L \\approx \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\cdot\\Delta z_3',
        '\\dfrac{\\partial L}{\\partial z_3} = \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}',
      ],
      qaTex: {
        chain: '\\begin{aligned} &' + '\\text{по } z_3: && \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\\\ &\\text{по } v_1: && \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial v_1}\\\\ &\\text{по } w_{11}: && \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial a_1}\\cdot\\dfrac{\\partial a_1}{\\partial z_1}\\cdot\\dfrac{\\partial z_1}{\\partial w_{11}}\\end{aligned}',
      },
      ru: (N, M) => ({
        title: 'Цепное правило: производная через посредника',
        text: ['В формуле ошибки буквы $z_3$ нет: $L$ зависит от $z_3$ через посредника $a_3$. Сдвиг $z_3$ сначала сдвигает $a_3$, а сдвиг $a_3$ сдвигает $L$. Поэтому два коэффициента перемножаются.', 'Три проверки любой цепочки: первое звено начинается с $\\partial L$ сверху; низ каждой дроби совпадает с верхом следующей; последнее звено заканчивается внизу переменной, по которой дифференцируем. На ней цепочка останавливается.'],
        qa: [
          ['Почему цепочка останавливается и не идёт дальше', ['Цепочка идёт внутрь функции слой за слоем, пока не встретит переменную, по которой берётся производная. Производная переменной по самой себе равна $1$, дальше писать нечего. Чем глубже в сети сидит переменная, тем длиннее цепочка:',
            { tex: chainRows('ru') }, 'Каждая следующая строка начинается с предыдущей и добавляет звенья справа.']],
          ['Сколько должно быть звеньев: мелкие и крупные', ['Число звеньев равно числу промежуточных величин, которым дали имена, плюс один. Крупное звено — это несколько мелких, уже перемноженных. Результат от разбиения не зависит, как $2\\cdot3\\cdot4\\cdot5 = (2\\cdot3)\\cdot(4\\cdot5) = 6\\cdot20 = 120$.',
            { tex: smallLinks(N, M) },
            'Семь мелких звеньев — это семь арифметических операций на пути от $z_3$ до $L$: смена знака, экспонента, прибавление единицы, деление, вычитание $y$, квадрат, деление пополам. В тетради удобнее два крупных, потому что для них есть готовые формулы. Библиотеки вроде PyTorch считают мелкими.']],
          ['Откуда в мелких звеньях берутся 1, −1 и 0,5', ['Локальная производная — это отношение изменения выхода операции к изменению её входа. Для простейших операций:', { tex: LOCAL_OPS },
            'Пример для $-1$: операция $u = -z_3$. Было $z_3 = ' + N.z3 + '$ и $u = -' + N.z3 + '$, стало $z_3 = ' + N.F(r4(M.z3) + 0.001) + '$ и $u = -' + N.F(r4(M.z3) + 0.001) + '$. Вход вырос на $0{,}001$, выход упал на $0{,}001$, отношение равно $-1$. Пример для $0{,}5$: $L = \\tfrac12 s$, при росте $s$ на $0{,}001$ ошибка растёт на $0{,}0005$.']],
        ],
      }),
      en: (N, M) => ({
        title: 'The chain rule: a derivative through an intermediary',
        text: ['The loss formula has no letter $z_3$: $L$ depends on $z_3$ through the intermediary $a_3$. A shift of $z_3$ first shifts $a_3$, and a shift of $a_3$ shifts $L$. That is why the two coefficients are multiplied.', 'Three checks of any chain: the first link starts with $\\partial L$ on top; the bottom of every fraction matches the top of the next one; the last link ends at the bottom with the variable we differentiate by. The chain stops there.'],
        qa: [
          ['Why the chain stops and does not go further', ['The chain goes into the function layer by layer until it meets the variable the derivative is taken by. The derivative of a variable with respect to itself is $1$, there is nothing more to write. The deeper the variable sits in the network, the longer the chain:',
            { tex: chainRows('en') }, 'Each next row starts with the previous one and adds links on the right.']],
          ['How many links there should be: small and large', ['The number of links equals the number of named intermediate quantities plus one. A large link is several small ones already multiplied together. The result does not depend on the split, just as $2\\cdot3\\cdot4\\cdot5 = (2\\cdot3)\\cdot(4\\cdot5) = 6\\cdot20 = 120$.',
            { tex: smallLinks(N, M) },
            'The seven small links are the seven arithmetic operations on the way from $z_3$ to $L$: a change of sign, the exponential, adding one, division, subtracting $y$, squaring, halving. In the notebook two large links are handier because there are ready formulas for them. Libraries like PyTorch compute with small ones.']],
          ['Where 1, −1 and 0.5 in the small links come from', ['A local derivative is the ratio of the change of an operation’s output to the change of its input. For the simplest operations:', { tex: LOCAL_OPS },
            'An example for $-1$: the operation $u = -z_3$. It was $z_3 = ' + N.z3 + '$ and $u = -' + N.z3 + '$, it became $z_3 = ' + N.F(r4(M.z3) + 0.001) + '$ and $u = -' + N.F(r4(M.z3) + 0.001) + '$. The input grew by $0.001$, the output fell by $0.001$, the ratio is $-1$. An example for $0.5$: $L = \\tfrac12 s$; when $s$ grows by $0.001$, the loss grows by $0.0005$.']],
        ],
      }),
      uz: (N, M) => ({
        title: 'Zanjir qoidasi: vositachi orqali hosila',
        text: ['Xato formulasida $z_3$ harfi yo‘q: $L$ $z_3$ ga $a_3$ vositachi orqali bog‘liq. $z_3$ ning siljishi avval $a_3$ ni siljitadi, $a_3$ ning siljishi esa $L$ ni siljitadi. Shuning uchun ikki koeffitsiyent ko‘paytiriladi.', 'Har qanday zanjirning uchta tekshiruvi: birinchi bo‘g‘in yuqorida $\\partial L$ bilan boshlanadi; har bir kasrning pasti keyingisining yuqorisi bilan mos keladi; oxirgi bo‘g‘in pastda biz differensiallayotgan o‘zgaruvchi bilan tugaydi. Zanjir shu yerda to‘xtaydi.'],
        qa: [
          ['Nega zanjir to‘xtaydi va davom etmaydi', ['Zanjir funksiya ichiga qatlamma-qatlam kiradi, toki hosila olinayotgan o‘zgaruvchiga duch kelmaguncha. O‘zgaruvchining o‘zi bo‘yicha hosilasi $1$ ga teng, boshqa yozadigan narsa yo‘q. O‘zgaruvchi tarmoqda qanchalik chuqur bo‘lsa, zanjir shunchalik uzun:',
            { tex: chainRows('uz') }, 'Har bir keyingi qator oldingisidan boshlanadi va o‘ngdan bo‘g‘inlar qo‘shadi.']],
          ['Bo‘g‘inlar nechta bo‘lishi kerak: mayda va yirik', ['Bo‘g‘inlar soni nom berilgan oraliq kattaliklar soniga plyus bir teng. Yirik bo‘g‘in — allaqachon ko‘paytirilgan bir nechta mayda bo‘g‘in. Natija bo‘linishga bog‘liq emas, xuddi $2\\cdot3\\cdot4\\cdot5 = (2\\cdot3)\\cdot(4\\cdot5) = 6\\cdot20 = 120$ kabi.',
            { tex: smallLinks(N, M) },
            'Yettita mayda bo‘g‘in — $z_3$ dan $L$ gacha yo‘ldagi yettita arifmetik amal: ishorani almashtirish, eksponenta, birni qo‘shish, bo‘lish, $y$ ni ayirish, kvadrat, ikkiga bo‘lish. Daftarda ikkita yirik bo‘g‘in qulayroq, chunki ular uchun tayyor formulalar bor. PyTorch kabi kutubxonalar mayda bo‘g‘inlar bilan hisoblaydi.']],
          ['Mayda bo‘g‘inlardagi 1, −1 va 0,5 qayerdan', ['Lokal hosila — amal chiqishi o‘zgarishining uning kirishi o‘zgarishiga nisbati. Eng oddiy amallar uchun:', { tex: LOCAL_OPS },
            '$-1$ uchun misol: $u = -z_3$ amali. $z_3 = ' + N.z3 + '$ va $u = -' + N.z3 + '$ edi, $z_3 = ' + N.F(r4(M.z3) + 0.001) + '$ va $u = -' + N.F(r4(M.z3) + 0.001) + '$ bo‘ldi. Kirish $0{,}001$ ga o‘sdi, chiqish $0{,}001$ ga kamaydi, nisbat $-1$ ga teng. $0{,}5$ uchun misol: $L = \\tfrac12 s$, $s$ $0{,}001$ ga o‘sganda xato $0{,}0005$ ga o‘sadi.']],
        ],
      }),
    },
    {
      id: 'plan', phase: 'bw', net: { a: ALLN, L: 1 },
      tex: (N, w) => [
        '\\delta_j \\equiv \\dfrac{\\partial L}{\\partial z_j} \\qquad ' + tx(w.perNeuron),
        '\\delta_3 \\;\\longrightarrow\\; \\dfrac{\\partial L}{\\partial v_1},\\ \\dfrac{\\partial L}{\\partial v_2},\\ \\dfrac{\\partial L}{\\partial b_3} \\;\\longrightarrow\\; \\delta_1,\\ \\delta_2 \\;\\longrightarrow\\; \\dfrac{\\partial L}{\\partial w_{11}},\\ \\dots,\\ \\dfrac{\\partial L}{\\partial b_2}',
      ],
      ru: (N, M) => ({
        title: 'План обратного прохода и определение δ',
        text: ['Вот с чего начинать расчёт в тетради. Для каждого нейрона делаем остановку на его сумме $z$ и запоминаем накопленную производную: это $\\delta$. От неё градиенты параметров нейрона получаются одним умножением.', 'Идём справа налево: $\\delta$ выходного нейрона, из неё градиенты его параметров, затем $\\delta$ скрытых нейронов и градиенты их параметров.'],
        qa: [
          ['δ и ∂ — в чём разница', ['$\\partial$ — знак операции «частная производная», он всегда стоит в дроби. $\\delta$ — имя, которое мы дали одному конкретному числу: производной ошибки по сумме нейрона. $\\delta$ есть только у нейронов, а $\\partial$ встречается в любой производной.',
            { tex: '\\delta_3 = \\dfrac{\\partial L}{\\partial z_3} = ' + N.d3 + '\\qquad \\dfrac{\\partial L}{\\partial v_1} = \\delta_3\\,a_1 = ' + N.gv1 + '\\ \\text{— это уже не } \\delta' }]],
          ['Почему z называют суммой и что значит «по сумме»', ['$z$ — это число, которое нейрон получает, сложив входы, умноженные на веса, и прибавив сдвиг. Слово «по» относится к дифференцированию: «$L$ по $z_3$» значит, что двигаем $z_3$ и смотрим на $L$. В этот момент $z_3$ — одна переменная, внутрь неё не заглядываем.',
            { tex: 'z_3 = \\underbrace{v_1a_1}_{' + N.F(M.p31, 5) + '} + \\underbrace{v_2a_2}_{' + N.F(M.p32, 5) + '} + \\underbrace{b_3}_{' + N.b3 + '} \\approx ' + N.z3 },
            'Порядок слов важен: «$L$ по $z_3$» — это $\\partial L/\\partial z_3$, что дифференцируем, называется первым и пишется сверху. Обратная запись «$z_3$ по $L$» означала бы $\\partial z_3/\\partial L$, в алгоритме она не используется.']],
          ['Зачем δ, если нужны только градиенты весов', ['Путь от любого параметра нейрона до ошибки проходит через сумму $z$ этого нейрона, и участок от $z$ до $L$ у всех параметров общий. Считаем общий участок один раз, называем его $\\delta$, а для каждого параметра дописываем одно умножение. Без этой остановки весь путь от $L$ пришлось бы проходить заново для каждого веса.']],
        ],
      }),
      en: (N, M) => ({
        title: 'Plan of the backward pass and the definition of δ',
        text: ['This is where the computation in the notebook starts. For every neuron we stop at its sum $z$ and remember the accumulated derivative: this is $\\delta$. From it the gradients of the neuron’s parameters come out with one multiplication.', 'We go from right to left: $\\delta$ of the output neuron, from it the gradients of its parameters, then $\\delta$ of the hidden neurons and the gradients of their parameters.'],
        qa: [
          ['δ and ∂ — what is the difference', ['$\\partial$ is the sign of the operation “partial derivative”; it always sits in a fraction. $\\delta$ is the name we gave to one particular number: the derivative of the loss with respect to the sum of a neuron. Only neurons have $\\delta$, while $\\partial$ appears in any derivative.',
            { tex: '\\delta_3 = \\dfrac{\\partial L}{\\partial z_3} = ' + N.d3 + '\\qquad \\dfrac{\\partial L}{\\partial v_1} = \\delta_3\\,a_1 = ' + N.gv1 + '\\ \\text{— this is no longer } \\delta' }]],
          ['Why z is called the sum and what “with respect to the sum” means', ['$z$ is the number a neuron gets by adding up the inputs multiplied by the weights and adding the bias. “With respect to” is about differentiation: “$L$ with respect to $z_3$” means we move $z_3$ and watch $L$. At that moment $z_3$ is one variable; we do not look inside it.',
            { tex: 'z_3 = \\underbrace{v_1a_1}_{' + N.F(M.p31, 5) + '} + \\underbrace{v_2a_2}_{' + N.F(M.p32, 5) + '} + \\underbrace{b_3}_{' + N.b3 + '} \\approx ' + N.z3 },
            'The order matters: “$L$ with respect to $z_3$” is $\\partial L/\\partial z_3$ — what we differentiate is named first and written on top. The reverse, “$z_3$ with respect to $L$”, would mean $\\partial z_3/\\partial L$; the algorithm does not use it.']],
          ['Why δ, if only the weight gradients are needed', ['The path from any parameter of a neuron to the loss goes through the sum $z$ of that neuron, and the stretch from $z$ to $L$ is common to all its parameters. We compute the common stretch once, call it $\\delta$, and for each parameter add one multiplication. Without this stop the whole path from $L$ would have to be walked again for every weight.']],
        ],
      }),
      uz: (N, M) => ({
        title: 'Teskari o‘tish rejasi va δ ning ta’rifi',
        text: ['Daftardagi hisob shundan boshlanadi. Har bir neyron uchun uning $z$ yig‘indisida to‘xtaymiz va yig‘ilgan hosilani eslab qolamiz: bu $\\delta$. Undan neyron parametrlarining gradiyentlari bitta ko‘paytirish bilan hosil bo‘ladi.', 'O‘ngdan chapga yuramiz: chiqish neyronining $\\delta$ si, undan uning parametrlari gradiyentlari, keyin yashirin neyronlarning $\\delta$ lari va ularning parametrlari gradiyentlari.'],
        qa: [
          ['δ va ∂ — farqi nimada', ['$\\partial$ — «xususiy hosila» amalining belgisi, u doim kasrda turadi. $\\delta$ — bitta aniq songa biz bergan nom: xatoning neyron yig‘indisi bo‘yicha hosilasi. $\\delta$ faqat neyronlarda bor, $\\partial$ esa har qanday hosilada uchraydi.',
            { tex: '\\delta_3 = \\dfrac{\\partial L}{\\partial z_3} = ' + N.d3 + '\\qquad \\dfrac{\\partial L}{\\partial v_1} = \\delta_3\\,a_1 = ' + N.gv1 + '\\ \\text{— bu endi } \\delta\\ \\text{emas}' }]],
          ['Nega z yig‘indi deyiladi va «yig‘indi bo‘yicha» nima degani', ['$z$ — neyron vaznlarga ko‘paytirilgan kirishlarni qo‘shib, siljishni qo‘shganda oladigan son. «Bo‘yicha» so‘zi differensiallashga tegishli: «$L$ ning $z_3$ bo‘yicha» — $z_3$ ni siljitib, $L$ ga qaraymiz degani. Bu paytda $z_3$ — bitta o‘zgaruvchi, uning ichiga qaramaymiz.',
            { tex: 'z_3 = \\underbrace{v_1a_1}_{' + N.F(M.p31, 5) + '} + \\underbrace{v_2a_2}_{' + N.F(M.p32, 5) + '} + \\underbrace{b_3}_{' + N.b3 + '} \\approx ' + N.z3 },
            'So‘zlar tartibi muhim: «$L$ ning $z_3$ bo‘yicha» — bu $\\partial L/\\partial z_3$, differensiallanadigan narsa birinchi aytiladi va yuqorida yoziladi. Teskari yozuv «$z_3$ ning $L$ bo‘yicha» $\\partial z_3/\\partial L$ ni bildirardi, algoritmda u ishlatilmaydi.']],
          ['Faqat vazn gradiyentlari kerak bo‘lsa, δ nima uchun', ['Neyronning istalgan parametridan xatogacha yo‘l shu neyronning $z$ yig‘indisi orqali o‘tadi, $z$ dan $L$ gacha bo‘lgan qism esa barcha parametrlar uchun umumiy. Umumiy qismni bir marta hisoblaymiz, uni $\\delta$ deb ataymiz, har bir parametr uchun esa bitta ko‘paytirish qo‘shamiz. Bu to‘xtashsiz har bir vazn uchun $L$ dan butun yo‘lni qaytadan bosib o‘tish kerak bo‘lardi.']],
        ],
      }),
    },
    {
      id: 'link1', phase: 'bw', net: { a: ALLN, L: 1, hl: { n: ['o', 'L'], c: 'bw' } },
      tex: (N, w) => [
        'L = \\tfrac12\\,u^2, \\qquad u = a_3 - y \\qquad (' + tx(w.yconst) + ')',
        '\\begin{aligned} \\dfrac{\\partial L}{\\partial a_3} &= \\dfrac{dL}{du}\\cdot\\dfrac{\\partial u}{\\partial a_3}\\\\ \\dfrac{dL}{du} &= \\tfrac12\\cdot 2u = u \\qquad \\dfrac{\\partial u}{\\partial a_3} = 1 - 0 = 1\\\\ \\dfrac{\\partial L}{\\partial a_3} &= u\\cdot 1 = a_3 - y = ' + N.a3 + ' - ' + N.y + ' = ' + N.u + '\\end{aligned}',
      ],
      ru: (N) => ({ title: 'Звено 1: как ошибка зависит от ответа сети', text: ['Минус означает: если $a_3$ увеличить, ошибка уменьшится. Это логично, сеть ответила $' + N.a3 + '$, а нужно $' + N.y + '$. Модуль $' + N.u.replace('-', '') + '$ — расстояние до правильного ответа: чем сильнее промах, тем больше производная.'],
        qa: [['Зачем в ошибке множитель ½', ['Только для удобства: двойка от квадрата сокращается с $\\tfrac12$, и производная получается чистой, $a_3 - y$ вместо $2(a_3 - y)$.']]] }),
      en: (N) => ({ title: 'Link 1: how the loss depends on the network’s answer', text: ['The minus means: if $a_3$ is increased, the loss decreases. That makes sense: the network answered $' + N.a3 + '$, while $' + N.y + '$ is needed. The absolute value $' + N.u.replace('-', '') + '$ is the distance to the correct answer: the bigger the miss, the bigger the derivative.'],
        qa: [['Why the loss has the factor ½', ['Only for convenience: the two from the square cancels with $\\tfrac12$, and the derivative comes out clean, $a_3 - y$ instead of $2(a_3 - y)$.']]] }),
      uz: (N) => ({ title: '1-bo‘g‘in: xato tarmoq javobiga qanday bog‘liq', text: ['Minus shuni bildiradi: $a_3$ oshirilsa, xato kamayadi. Bu mantiqiy: tarmoq $' + N.a3 + '$ deb javob berdi, $' + N.y + '$ esa kerak. $' + N.u.replace('-', '') + '$ moduli — to‘g‘ri javobgacha masofa: adashish qancha kuchli bo‘lsa, hosila shuncha katta.'],
        qa: [['Xatoda ½ ko‘paytuvchi nima uchun', ['Faqat qulaylik uchun: kvadratdan chiqqan ikki $\\tfrac12$ bilan qisqaradi va hosila toza chiqadi: $2(a_3 - y)$ o‘rniga $a_3 - y$.']]] }),
    },
    {
      id: 'link2', phase: 'bw', net: { a: ALLN, L: 1, hl: { n: ['o'], c: 'bw' } },
      tex: (N) => [
        'a_3 = (1 + e^{-z_3})^{-1}',
        '\\begin{aligned} \\dfrac{\\partial a_3}{\\partial z_3} &= -(1 + e^{-z_3})^{-2}\\cdot(-e^{-z_3}) = \\dfrac{e^{-z_3}}{(1 + e^{-z_3})^2}\\\\ &= \\underbrace{\\dfrac{1}{1 + e^{-z_3}}}_{a_3}\\cdot\\underbrace{\\dfrac{e^{-z_3}}{1 + e^{-z_3}}}_{1 - a_3} = a_3\\,(1 - a_3)\\\\ &= ' + N.a3 + '\\cdot(1 - ' + N.a3 + ') = ' + N.a3 + '\\cdot ' + N.om3 + ' = ' + N.s3 + '\\end{aligned}',
      ],
      qaTex: (N) => ({
        om: '1 - a_3 = \\dfrac{1 + e^{-z_3}}{1 + e^{-z_3}} - \\dfrac{1}{1 + e^{-z_3}} = \\dfrac{e^{-z_3}}{1 + e^{-z_3}}',
        small: '\\dfrac{\\partial a_3}{\\partial z_3} = \\underbrace{\\Bigl(-\\dfrac{1}{q^2}\\Bigr)}_{' + N.iq2 + '}\\cdot\\underbrace{1}_{\\partial q/\\partial p}\\cdot\\underbrace{e^{u}}_{' + N.e3 + '}\\cdot\\underbrace{(-1)}_{\\partial u/\\partial z_3} = ' + N.s3,
      }),
      ru: (N, M, Q) => ({ title: 'Звено 2: как выход нейрона зависит от его суммы',
        text: ['Это производная сигмоиды, записанная через её же значение. Число $a_3$ уже посчитано на прямом проходе, поэтому экспоненту второй раз вычислять не нужно.', 'Смысл числа $' + N.s3 + '$: при сдвиге $z_3$ на $0{,}01$ выход $a_3$ сдвинется примерно на $' + N.F(M.s3 * 0.01) + '$. Цепочка дошла до $-z_3$ в показателе экспоненты и остановилась, потому что дифференцируем по $z_3$.'],
        qa: [['Почему вторая дробь равна 1 − a₃', [{ tex: Q.om }]],
          ['Осторожно: число ' + N.u.replace('-', '').replace('{,}', ',') + ' встречается дважды', ['В звене 1 получилось $a_3 - y = ' + N.u + '$, а здесь $1 - a_3 = +' + N.om3 + '$. Это разные величины. Они совпали по модулю только потому, что в задаче $y = 1$. При $y = 0$ звено 1 было бы равно $+' + N.a3 + '$, а $1 - a_3$ осталось бы $' + N.om3 + '$.']],
          ['То же мелкими звеньями, с числами', ['Сигмоида — это четыре операции подряд: $u = -z_3$, $p = e^u$, $q = 1 + p$, $a_3 = 1/q$. Значения: $p = ' + N.e3 + '$, $q = ' + N.q + '$, $q^2 = ' + N.q2 + '$.', { tex: Q.small }]]] }),
      en: (N, M, Q) => ({ title: 'Link 2: how a neuron’s output depends on its sum',
        text: ['This is the derivative of the sigmoid written through its own value. The number $a_3$ was already computed in the forward pass, so the exponential does not have to be computed a second time.', 'The meaning of $' + N.s3 + '$: when $z_3$ is shifted by $0.01$, the output $a_3$ shifts by about $' + N.F(M.s3 * 0.01) + '$. The chain reached $-z_3$ in the exponent and stopped, because we differentiate with respect to $z_3$.'],
        qa: [['Why the second fraction equals 1 − a₃', [{ tex: Q.om }]],
          ['Careful: the number ' + N.u.replace('-', '') + ' appears twice', ['Link 1 gave $a_3 - y = ' + N.u + '$, and here $1 - a_3 = +' + N.om3 + '$. These are different quantities. They have the same absolute value only because $y = 1$ in this problem. With $y = 0$ link 1 would be $+' + N.a3 + '$, while $1 - a_3$ would stay $' + N.om3 + '$.']],
          ['The same with small links, with numbers', ['The sigmoid is four operations in a row: $u = -z_3$, $p = e^u$, $q = 1 + p$, $a_3 = 1/q$. The values: $p = ' + N.e3 + '$, $q = ' + N.q + '$, $q^2 = ' + N.q2 + '$.', { tex: Q.small }]]] }),
      uz: (N, M, Q) => ({ title: '2-bo‘g‘in: neyron chiqishi uning yig‘indisiga qanday bog‘liq',
        text: ['Bu sigmoida hosilasi, uning o‘z qiymati orqali yozilgan. $a_3$ soni to‘g‘ri o‘tishda allaqachon hisoblangan, shuning uchun eksponentani ikkinchi marta hisoblash shart emas.', '$' + N.s3 + '$ sonining ma’nosi: $z_3$ $0{,}01$ ga siljiganda $a_3$ chiqish taxminan $' + N.F(M.s3 * 0.01) + '$ ga siljiydi. Zanjir eksponenta darajasidagi $-z_3$ gacha yetib bordi va to‘xtadi, chunki $z_3$ bo‘yicha differensiallaymiz.'],
        qa: [['Nega ikkinchi kasr 1 − a₃ ga teng', [{ tex: Q.om }]],
          ['Ehtiyot bo‘ling: ' + N.u.replace('-', '').replace('{,}', ',') + ' soni ikki marta uchraydi', ['1-bo‘g‘inda $a_3 - y = ' + N.u + '$ chiqdi, bu yerda esa $1 - a_3 = +' + N.om3 + '$. Bular turli kattaliklar. Ular modul bo‘yicha faqat masalada $y = 1$ bo‘lgani uchun mos keldi. $y = 0$ bo‘lganda 1-bo‘g‘in $+' + N.a3 + '$ ga teng bo‘lardi, $1 - a_3$ esa $' + N.om3 + '$ bo‘lib qolardi.']],
          ['Xuddi shu mayda bo‘g‘inlar bilan, sonlarda', ['Sigmoida — ketma-ket to‘rtta amal: $u = -z_3$, $p = e^u$, $q = 1 + p$, $a_3 = 1/q$. Qiymatlar: $p = ' + N.e3 + '$, $q = ' + N.q + '$, $q^2 = ' + N.q2 + '$.', { tex: Q.small }]]] }),
    },
    {
      id: 'delta3', phase: 'bw', net: { a: ALLN, d: ['o'], L: 1, hl: { n: ['o'], c: 'bw' } },
      tex: (N, w, M) => [
        '\\begin{aligned} \\delta_3 = \\dfrac{\\partial L}{\\partial z_3} &= \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3} = (a_3 - y)\\cdot a_3\\,(1 - a_3)\\\\ &= ' + N.u + '\\cdot ' + N.s3 + ' = ' + N.d3 + '\\end{aligned}',
        '\\begin{aligned} &' + tx(w.check + ':') + '\\quad z_3:\\ ' + N.F(M.z3, 5) + ' \\to ' + N.F(M.z3 + M.h, 5) + ' \\;\\Rightarrow\\; L:\\ ' + N.F(M.L, 7) + ' \\to ' + N.F(M.Lz3, 7) + '\\\\ &\\dfrac{\\Delta L}{\\Delta z_3} = \\dfrac{' + N.F(M.Lz3 - M.L, 7) + '}{' + N.h + '} = ' + N.F((M.Lz3 - M.L) / M.h) + '\\end{aligned}',
      ],
      qaTex: (N) => ({
        subst: '\\begin{aligned} \\dfrac{\\partial L}{\\partial z_3} &= \\dfrac{\\partial}{\\partial a_3}\\Bigl[\\tfrac12(a_3 - y)^2\\Bigr]\\cdot\\dfrac{\\partial}{\\partial z_3}\\Bigl[\\dfrac{1}{1 + e^{-z_3}}\\Bigr]\\\\ &= \\Bigl(\\dfrac{1}{1 + e^{-z_3}} - y\\Bigr)\\cdot\\dfrac{e^{-z_3}}{(1 + e^{-z_3})^2}\\\\ &= \\Bigl(\\dfrac{1}{' + N.q + '} - ' + N.y + '\\Bigr)\\cdot\\dfrac{' + N.e3 + '}{' + N.q2 + '} = ' + N.u + '\\cdot ' + N.s3 + ' = ' + N.d3 + '\\end{aligned}',
      }),
      ru: (N, M, Q) => ({ title: 'δ выходного нейрона: перемножаем звенья',
        text: ['Читается «дельта три равна дэ эль по дэ зет три». Смысл: увеличение $z_3$ уменьшает ошибку, на каждую единицу $z_3$ примерно на $' + N.d3.replace('-', '') + '$. Значит, сети выгодно сделать $z_3$ больше.', 'Проверка прямым пересчётом ошибки при сдвинутом $z_3$ даёт то же число без единой производной. Для неё нужны 7 знаков: изменение ошибки маленькое.'],
        qa: [['Подставить сами функции вместо букв', [{ tex: Q.subst }, 'За буквами стоят две обычные производные: параболы и сигмоиды. Короткая запись удобнее тем, что использует уже посчитанное $a_3$ вместо новой экспоненты.']],
          ['Что здесь общее, а что зависит от выбора', ['Структура «звено ошибки $\\times$ звено активации» верна для любой сети. Формулы звеньев зависят от выбора: $a - y$ получилось из квадратичной ошибки, $a(1 - a)$ — из сигмоиды. Для активации ReLU второе звено равно $1$ при $z > 0$ и $0$ при $z < 0$.']]] }),
      en: (N, M, Q) => ({ title: 'δ of the output neuron: multiplying the links',
        text: ['It reads “delta three equals del L by del z three”. Meaning: increasing $z_3$ lowers the loss, by about $' + N.d3.replace('-', '') + '$ per unit of $z_3$. So the network gains from making $z_3$ bigger.', 'A check by recomputing the loss with a shifted $z_3$ gives the same number without a single derivative. It needs 7 digits: the change of the loss is small.'],
        qa: [['Substituting the functions themselves for the letters', [{ tex: Q.subst }, 'Behind the letters are two ordinary derivatives: of a parabola and of the sigmoid. The short form is handier because it uses the already computed $a_3$ instead of a new exponential.']],
          ['What is general here and what depends on the choice', ['The structure “loss link $\\times$ activation link” holds for any network. The formulas of the links depend on the choice: $a - y$ came from the squared loss, $a(1 - a)$ — from the sigmoid. For the ReLU activation the second link equals $1$ when $z > 0$ and $0$ when $z < 0$.']]] }),
      uz: (N, M, Q) => ({ title: 'Chiqish neyronining δ si: bo‘g‘inlarni ko‘paytiramiz',
        text: ['«Delta uch teng de el de zet uch bo‘yicha» deb o‘qiladi. Ma’nosi: $z_3$ ni oshirish xatoni kamaytiradi, $z_3$ ning har bir birligiga taxminan $' + N.d3.replace('-', '') + '$ ga. Demak, tarmoqqa $z_3$ ni kattaroq qilish foydali.', 'Siljitilgan $z_3$ bilan xatoni to‘g‘ridan-to‘g‘ri qayta hisoblash birorta ham hosilasiz o‘sha sonni beradi. Buning uchun 7 ta raqam kerak: xatoning o‘zgarishi kichik.'],
        qa: [['Harflar o‘rniga funksiyalarning o‘zini qo‘yish', [{ tex: Q.subst }, 'Harflar ortida ikkita oddiy hosila turibdi: parabola va sigmoida hosilalari. Qisqa yozuv qulay, chunki yangi eksponenta o‘rniga allaqachon hisoblangan $a_3$ dan foydalanadi.']],
          ['Bu yerda nima umumiy, nima tanlovga bog‘liq', ['«Xato bo‘g‘ini $\\times$ aktivatsiya bo‘g‘ini» tuzilishi har qanday tarmoq uchun to‘g‘ri. Bo‘g‘inlar formulalari tanlovga bog‘liq: $a - y$ kvadratik xatodan, $a(1 - a)$ — sigmoidadan chiqdi. ReLU aktivatsiyasi uchun ikkinchi bo‘g‘in $z > 0$ da $1$ ga, $z < 0$ da $0$ ga teng.']]] }),
    },
    {
      id: 'spread', phase: 'bw', net: { a: ALLN, d: ['o'], L: 1, hl: { e: ['v1', 'v2'], n: ['o'], c: 'bw' } },
      tex: (N) => [
        'z_3 = v_1\\,a_1 + v_2\\,a_2 + b_3',
        '\\begin{aligned} \\dfrac{\\partial z_3}{\\partial v_1} &= a_1 + 0 + 0 = a_1 = ' + N.a1 + '\\\\ \\dfrac{\\partial z_3}{\\partial v_2} &= 0 + a_2 + 0 = a_2 = ' + N.a2 + '\\\\ \\dfrac{\\partial z_3}{\\partial b_3} &= 0 + 0 + 1 = 1\\end{aligned}',
        '\\dfrac{\\partial z_3}{\\partial a_1} = v_1 = ' + N.v1 + ' \\qquad \\dfrac{\\partial z_3}{\\partial a_2} = v_2 = ' + N.v2,
      ],
      qaTex: (N, w, M) => ({
        shift: '\\begin{aligned} a_1 &= \\sigma(' + N.w11 + '\\cdot ' + N.x1 + ' - ' + N.P(0.2) + '\\cdot ' + N.x2 + ' + ' + N.b1 + ') = ' + N.a1 + ' \\qquad ' + tx(w.unchanged) + '\\\\ z_3&:\\quad ' + N.F(M.p31 + M.p32 + M.n.b3, 5) + ' \\;\\to\\; ' + N.P(M.n.v1 + M.h) + '\\cdot ' + N.a1 + ' - ' + N.F(-M.p32, 5) + ' + ' + N.b3 + ' = ' + N.F(M.z3v + M.p32 + M.n.b3, 5) + '\\\\ \\dfrac{\\Delta z_3}{\\Delta v_1} &= \\dfrac{' + N.F(M.z3v - M.p31, 7) + '}{' + N.h + '} = ' + N.a1 + ' = a_1\\end{aligned}',
        who: '\\delta_3 \\to v_1,\\ v_2,\\ b_3 \\qquad \\delta_1 \\to w_{11},\\ w_{12},\\ b_1 \\qquad \\delta_2 \\to w_{21},\\ w_{22},\\ b_2',
      }),
      ru: (N, M, Q) => ({ title: 'Раздаём δ₃: что входит в сумму z₃',
        text: ['В формуле $z_3$ пять величин. Три из них — параметры выходного нейрона ($v_1, v_2, b_3$): для них получатся готовые градиенты. Две — сигналы от скрытых нейронов ($a_1, a_2$): через них $\\delta$ пойдёт дальше назад.', 'Дифференцируем сумму по каждой величине отдельно. Слагаемые, в которых этой величины нет, дают $0$. У сдвига получается $1$, потому что он входит в сумму без множителя.'],
        qa: [['Почему a₁ считается константой при дифференцировании по v₁', ['Вес $v_1$ стоит на ребре после нейрона $h_1$. К моменту, когда сигнал доходит до этого ребра, $a_1$ уже посчитано, и в его формуле $v_1$ нет. Проверка: меняем $v_1$ с $' + N.v1 + '$ на $' + N.P(M.n.v1 + M.h) + '$ и пересчитываем обе величины.', { tex: Q.shift }, 'Число $a_1$ повело себя как обычный постоянный коэффициент перед $v_1$, так же как производная $5x$ по $x$ равна $5$.']],
          ['Почему именно v₁, v₂ и b₃, а не другие веса', ['Параметры нейрона — это веса на рёбрах, которые в него входят, и его сдвиг. В выходной нейрон входят два ребра с весами $v_1$ и $v_2$, под ним стоит $b_3$. Остальные шесть параметров сидят глубже, внутри $a_1$ и $a_2$. Одной $\\delta_3$ до них не дотянуться: сначала нужны $\\delta_1$ и $\\delta_2$.', { tex: Q.who }, 'Три нейрона, у каждого по три параметра. Каждый параметр принадлежит ровно одному нейрону, поэтому ни один не пропущен и не посчитан дважды.']]] }),
      en: (N, M, Q) => ({ title: 'Handing out δ₃: what goes into the sum z₃',
        text: ['The formula of $z_3$ has five quantities. Three of them are the parameters of the output neuron ($v_1, v_2, b_3$): ready gradients will come out for them. Two are signals from the hidden neurons ($a_1, a_2$): $\\delta$ will go further back through them.', 'We differentiate the sum with respect to each quantity separately. Terms without that quantity give $0$. The bias gives $1$ because it enters the sum without a factor.'],
        qa: [['Why a₁ counts as a constant when differentiating by v₁', ['The weight $v_1$ sits on the edge after the neuron $h_1$. By the time the signal reaches this edge, $a_1$ is already computed, and its formula has no $v_1$. A check: change $v_1$ from $' + N.v1 + '$ to $' + N.P(M.n.v1 + M.h) + '$ and recompute both quantities.', { tex: Q.shift }, 'The number $a_1$ behaved like an ordinary constant coefficient in front of $v_1$, just as the derivative of $5x$ with respect to $x$ is $5$.']],
          ['Why exactly v₁, v₂ and b₃ and not other weights', ['The parameters of a neuron are the weights on the edges that come into it and its bias. Two edges with the weights $v_1$ and $v_2$ come into the output neuron, and $b_3$ stands under it. The other six parameters sit deeper, inside $a_1$ and $a_2$. One $\\delta_3$ cannot reach them: first $\\delta_1$ and $\\delta_2$ are needed.', { tex: Q.who }, 'Three neurons, three parameters each. Every parameter belongs to exactly one neuron, so none is missed and none is counted twice.']]] }),
      uz: (N, M, Q) => ({ title: 'δ₃ ni tarqatamiz: z₃ yig‘indisiga nima kiradi',
        text: ['$z_3$ formulasida beshta kattalik bor. Ulardan uchtasi — chiqish neyronining parametrlari ($v_1, v_2, b_3$): ular uchun tayyor gradiyentlar chiqadi. Ikkitasi — yashirin neyronlardan kelgan signallar ($a_1, a_2$): ular orqali $\\delta$ yana orqaga ketadi.', 'Yig‘indini har bir kattalik bo‘yicha alohida differensiallaymiz. Bu kattalik yo‘q qo‘shiluvchilar $0$ beradi. Siljishda $1$ chiqadi, chunki u yig‘indiga ko‘paytuvchisiz kiradi.'],
        qa: [['Nega v₁ bo‘yicha differensiallashda a₁ o‘zgarmas hisoblanadi', ['$v_1$ vazn $h_1$ neyrondan keyingi qirrada turadi. Signal bu qirraga yetib kelganda $a_1$ allaqachon hisoblangan, uning formulasida esa $v_1$ yo‘q. Tekshiruv: $v_1$ ni $' + N.v1 + '$ dan $' + N.P(M.n.v1 + M.h) + '$ ga o‘zgartiramiz va ikkala kattalikni qayta hisoblaymiz.', { tex: Q.shift }, '$a_1$ soni $v_1$ oldidagi oddiy o‘zgarmas koeffitsiyent kabi o‘zini tutdi, xuddi $5x$ ning $x$ bo‘yicha hosilasi $5$ ga teng bo‘lgani kabi.']],
          ['Nega aynan v₁, v₂ va b₃, boshqa vaznlar emas', ['Neyron parametrlari — unga kiruvchi qirralardagi vaznlar va uning siljishi. Chiqish neyroniga $v_1$ va $v_2$ vaznli ikkita qirra kiradi, uning ostida $b_3$ turadi. Qolgan oltita parametr chuqurroqda, $a_1$ va $a_2$ ichida. Bitta $\\delta_3$ ular gacha yetmaydi: avval $\\delta_1$ va $\\delta_2$ kerak.', { tex: Q.who }, 'Uchta neyron, har birida uchtadan parametr. Har bir parametr aynan bitta neyronga tegishli, shuning uchun birortasi ham tushib qolmaydi va ikki marta hisoblanmaydi.']]] }),
    },
    {
      id: 'grad-out', phase: 'bw', net: { a: ALLN, d: ['o'], g: ['v1', 'v2', 'b3'], L: 1, hl: { e: ['v1', 'v2'], n: ['o'], c: 'bw' } },
      tex: (N) => [
        '\\begin{aligned} \\dfrac{\\partial L}{\\partial v_1} &= \\underbrace{\\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}}_{\\delta_3}\\cdot\\dfrac{\\partial z_3}{\\partial v_1} = \\delta_3\\,a_1 = ' + N.d3 + '\\cdot ' + N.a1 + ' = ' + N.gv1 + '\\\\ \\dfrac{\\partial L}{\\partial v_2} &= \\delta_3\\cdot\\dfrac{\\partial z_3}{\\partial v_2} = \\delta_3\\,a_2 = ' + N.d3 + '\\cdot ' + N.a2 + ' = ' + N.gv2 + '\\\\ \\dfrac{\\partial L}{\\partial b_3} &= \\delta_3\\cdot\\dfrac{\\partial z_3}{\\partial b_3} = \\delta_3\\cdot 1 = ' + N.gb3 + '\\end{aligned}',
      ],
      round: ['gv2'],
      qaTex: (N, w, M) => ({
        rows: '\\begin{aligned} v_1&:\\quad \\Delta z_3 = ' + N.h + '\\cdot a_1 = ' + N.F(M.h * M.a1, 7) + ' && \\Delta L = \\delta_3\\cdot\\Delta z_3 = ' + N.F(M.h * M.g.v1, 7) + '\\\\ v_2&:\\quad \\Delta z_3 = ' + N.h + '\\cdot a_2 = ' + N.F(M.h * M.a2, 7) + ' && \\Delta L = \\delta_3\\cdot\\Delta z_3 = ' + N.F(M.h * M.g.v2, 7) + '\\\\ b_3&:\\quad \\Delta z_3 = ' + N.h + '\\cdot 1 = ' + N.h + ' && \\Delta L = \\delta_3\\cdot\\Delta z_3 = ' + N.F(M.h * M.g.b3, 7) + '\\end{aligned}',
        sum: '\\dfrac{\\partial L}{\\partial v_1} = \\dfrac{\\partial}{\\partial a_3}\\Bigl[\\tfrac12(a_3 - y)^2\\Bigr]\\cdot\\dfrac{\\partial}{\\partial z_3}\\Bigl[\\dfrac{1}{1 + e^{-z_3}}\\Bigr]\\cdot\\dfrac{\\partial}{\\partial v_1}\\bigl[v_1a_1 + v_2a_2 + b_3\\bigr]',
      }),
      ru: (N, M, Q) => ({ title: 'Градиенты параметров выходного нейрона',
        text: ['Правило: градиент веса = $\\delta$ нейрона, в который вес входит, умножить на сигнал нейрона, из которого он выходит. Для сдвига множитель равен $1$.', 'Все три градиента отрицательные, значит все три параметра при обновлении вырастут. Это согласуется со смыслом: сети нужно увеличить $z_3$, а сигналы $a_1$ и $a_2$ положительны.'],
        qa: [['Чем δ₃ отличается от градиента веса', ['$\\delta_3$ отвечает на вопрос «что будет с ошибкой, если сдвинуть сумму $z_3$». Но ручки с надписью $z_3$ у сети нет: $z_3$ вычисляется. Градиент отвечает на тот же вопрос про настоящую ручку, то есть параметр. Каждый параметр двигает $z_3$ со своей силой, поэтому числа разные. Сдвинем каждый на $' + N.h + '$:', { tex: Q.rows }, 'Делим каждое $\\Delta L$ на $' + N.h + '$ и получаем три градиента. У сдвига градиент совпал с $\\delta_3$ только потому, что его множитель равен $1$.']],
          ['Где в цепном правиле сама сумма', ['Она спрятана за буквой $z_3$: в звене $\\partial a_3/\\partial z_3$ стоит внизу, в звене $\\partial z_3/\\partial v_1$ — вверху. Если подставить формулы, сумма видна явно в третьей скобке:', { tex: Q.sum }, 'Ошибка — это три вложенные функции: квадрат снаружи, сигмоида в середине, сумма внутри. Производная суммы стоит в цепочке последней. В числах: $' + N.u + '\\cdot ' + N.s3 + '\\cdot ' + N.a1 + ' = ' + N.gv1 + '$.']],
          ['Что, если сигнал a₁ равен нулю', ['Тогда градиент $v_1$ равен $\\delta_3\\cdot 0 = 0$. Вес, через который не шёл сигнал, на ответ не повлиял, и менять его незачем.']]] }),
      en: (N, M, Q) => ({ title: 'Gradients of the output neuron’s parameters',
        text: ['The rule: the gradient of a weight = $\\delta$ of the neuron the weight goes into times the signal of the neuron it comes out of. For a bias the factor is $1$.', 'All three gradients are negative, so all three parameters will grow in the update. This agrees with the meaning: the network needs to increase $z_3$, and the signals $a_1$ and $a_2$ are positive.'],
        qa: [['How δ₃ differs from a weight gradient', ['$\\delta_3$ answers the question “what happens to the loss if the sum $z_3$ is shifted”. But the network has no knob labelled $z_3$: $z_3$ is computed. A gradient answers the same question about a real knob, that is, a parameter. Each parameter moves $z_3$ with its own strength, so the numbers differ. Shift each one by $' + N.h + '$:', { tex: Q.rows }, 'Divide each $\\Delta L$ by $' + N.h + '$ and you get the three gradients. The bias’s gradient matched $\\delta_3$ only because its factor is $1$.']],
          ['Where the sum itself is in the chain rule', ['It hides behind the letter $z_3$: in the link $\\partial a_3/\\partial z_3$ it is at the bottom, in the link $\\partial z_3/\\partial v_1$ — on top. Substitute the formulas and the sum is visible explicitly in the third bracket:', { tex: Q.sum }, 'The loss is three nested functions: the square outside, the sigmoid in the middle, the sum inside. The derivative of the sum comes last in the chain. In numbers: $' + N.u + '\\cdot ' + N.s3 + '\\cdot ' + N.a1 + ' = ' + N.gv1 + '$.']],
          ['What if the signal a₁ is zero', ['Then the gradient of $v_1$ is $\\delta_3\\cdot 0 = 0$. A weight no signal went through did not influence the answer, and there is no reason to change it.']]] }),
      uz: (N, M, Q) => ({ title: 'Chiqish neyroni parametrlarining gradiyentlari',
        text: ['Qoida: vazn gradiyenti = vazn kiradigan neyronning $\\delta$ si, u chiqadigan neyron signaliga ko‘paytirilgan. Siljish uchun ko‘paytuvchi $1$ ga teng.', 'Uchala gradiyent ham manfiy, demak uchala parametr yangilashda o‘sadi. Bu ma’noga mos: tarmoqqa $z_3$ ni oshirish kerak, $a_1$ va $a_2$ signallari esa musbat.'],
        qa: [['δ₃ vazn gradiyentidan nimasi bilan farq qiladi', ['$\\delta_3$ «$z_3$ yig‘indini siljitsak, xato bilan nima bo‘ladi» degan savolga javob beradi. Lekin tarmoqda $z_3$ yozuvli dasta yo‘q: $z_3$ hisoblanadi. Gradiyent xuddi shu savolga haqiqiy dasta, ya’ni parametr haqida javob beradi. Har bir parametr $z_3$ ni o‘z kuchi bilan siljitadi, shuning uchun sonlar har xil. Har birini $' + N.h + '$ ga siljitamiz:', { tex: Q.rows }, 'Har bir $\\Delta L$ ni $' + N.h + '$ ga bo‘lamiz va uchta gradiyentni olamiz. Siljishning gradiyenti $\\delta_3$ bilan faqat ko‘paytuvchisi $1$ bo‘lgani uchun mos keldi.']],
          ['Zanjir qoidasida yig‘indining o‘zi qayerda', ['U $z_3$ harfi ortida yashiringan: $\\partial a_3/\\partial z_3$ bo‘g‘inida pastda, $\\partial z_3/\\partial v_1$ bo‘g‘inida — yuqorida turadi. Formulalarni qo‘ysak, yig‘indi uchinchi qavsda ochiq ko‘rinadi:', { tex: Q.sum }, 'Xato — uchta ichma-ich funksiya: tashqarida kvadrat, o‘rtada sigmoida, ichkarida yig‘indi. Yig‘indining hosilasi zanjirda oxirgi turadi. Sonlarda: $' + N.u + '\\cdot ' + N.s3 + '\\cdot ' + N.a1 + ' = ' + N.gv1 + '$.']],
          ['a₁ signal nolga teng bo‘lsa-chi', ['Unda $v_1$ gradiyenti $\\delta_3\\cdot 0 = 0$ ga teng. Signal o‘tmagan vazn javobga ta’sir qilmagan va uni o‘zgartirishga hojat yo‘q.']]] }),
    },
    {
      id: 'delta1', phase: 'bw', net: { a: ALLN, d: ['o', 'h1'], g: ['v1', 'v2', 'b3'], L: 1, hl: { e: ['v1'], n: ['h1', 'o'], c: 'bw' } },
      tex: (N) => [
        '\\begin{aligned} \\delta_1 = \\dfrac{\\partial L}{\\partial z_1} &= \\dfrac{\\partial L}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial a_1}\\cdot\\dfrac{\\partial a_1}{\\partial z_1}\\\\ \\dfrac{\\partial L}{\\partial z_3} &= \\delta_3 = ' + N.d3 + '\\\\ \\dfrac{\\partial z_3}{\\partial a_1} &= v_1 = ' + N.v1 + '\\\\ \\dfrac{\\partial a_1}{\\partial z_1} &= a_1\\,(1 - a_1) = ' + N.a1 + '\\cdot ' + N.om1 + ' = ' + N.s1 + '\\\\ \\delta_1 &= ' + N.d3 + '\\cdot ' + N.v1 + '\\cdot ' + N.s1 + ' = ' + N.d1 + '\\end{aligned}',
      ],
      qaTex: { gen: '\\delta_j = \\Bigl(\\sum_k w_{kj}\\,\\delta_k\\Bigr)\\cdot a_j\\,(1 - a_j)' },
      ru: (N) => ({ title: 'δ скрытого нейрона h₁',
        text: ['$z_1$ влияет на $L$ по цепочке $z_1 \\to a_1 \\to z_3 \\to L$. Первое звено уже есть, это $\\delta_3$. Второе звено — вес ребра, по которому сигнал шёл вперёд. Третье — производная сигмоиды нейрона $h_1$.', 'Используется старое значение $v_1 = ' + N.v1 + '$: веса обновляются только после того, как посчитаны все градиенты.'],
        qa: [['Общая формула для скрытого нейрона', ['Если нейрон $j$ посылает сигнал в несколько нейронов следующего слоя, вклады складываются. В нашей сети следующий нейрон один, поэтому в сумме одно слагаемое.', { tex: '\\delta_j = \\Bigl(\\sum_k w_{kj}\\,\\delta_k\\Bigr)\\cdot a_j\\,(1 - a_j)' }]]] }),
      en: (N) => ({ title: 'δ of the hidden neuron h₁',
        text: ['$z_1$ influences $L$ along the chain $z_1 \\to a_1 \\to z_3 \\to L$. The first link is already there: $\\delta_3$. The second link is the weight of the edge the signal went forward along. The third is the derivative of the sigmoid of neuron $h_1$.', 'The old value $v_1 = ' + N.v1 + '$ is used: weights are updated only after all the gradients are computed.'],
        qa: [['The general formula for a hidden neuron', ['If neuron $j$ sends its signal to several neurons of the next layer, the contributions add up. Our network has one next neuron, so the sum has one term.', { tex: '\\delta_j = \\Bigl(\\sum_k w_{kj}\\,\\delta_k\\Bigr)\\cdot a_j\\,(1 - a_j)' }]]] }),
      uz: (N) => ({ title: 'h₁ yashirin neyronning δ si',
        text: ['$z_1$ $L$ ga $z_1 \\to a_1 \\to z_3 \\to L$ zanjiri bo‘yicha ta’sir qiladi. Birinchi bo‘g‘in allaqachon bor, bu $\\delta_3$. Ikkinchi bo‘g‘in — signal oldinga o‘tgan qirraning vazni. Uchinchisi — $h_1$ neyron sigmoidasining hosilasi.', '$v_1 = ' + N.v1 + '$ eski qiymati ishlatiladi: vaznlar barcha gradiyentlar hisoblangandan keyingina yangilanadi.'],
        qa: [['Yashirin neyron uchun umumiy formula', ['Agar $j$ neyron signalni keyingi qatlamning bir nechta neyroniga yuborsa, hissalar qo‘shiladi. Bizning tarmoqda keyingi neyron bitta, shuning uchun yig‘indida bitta qo‘shiluvchi.', { tex: '\\delta_j = \\Bigl(\\sum_k w_{kj}\\,\\delta_k\\Bigr)\\cdot a_j\\,(1 - a_j)' }]]] }),
    },
    {
      id: 'delta2', phase: 'bw', net: { a: ALLN, d: ALLN, g: ['v1', 'v2', 'b3'], L: 1, hl: { e: ['v2'], n: ['h2', 'o'], c: 'bw' } },
      tex: (N, w, M) => [
        '\\begin{aligned} \\delta_2 = \\dfrac{\\partial L}{\\partial z_2} &= \\dfrac{\\partial L}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial a_2}\\cdot\\dfrac{\\partial a_2}{\\partial z_2}\\\\ \\dfrac{\\partial L}{\\partial z_3} &= \\delta_3 = ' + N.d3 + '\\\\ \\dfrac{\\partial z_3}{\\partial a_2} &= v_2 = ' + N.v2 + '\\\\ \\dfrac{\\partial a_2}{\\partial z_2} &= a_2\\,(1 - a_2) = ' + N.a2 + '\\cdot ' + N.om2 + ' = ' + N.s2 + '\\\\ \\delta_2 &= ' + N.d3 + '\\cdot(' + N.v2 + ')\\cdot ' + N.s2 + ' = ' + N.F(M.d2, 4, true) + '\\end{aligned}',
      ],
      qaTex: (N, w, M) => ({ shift: '\\begin{aligned} &' + tx(w.check + ':') + '\\quad z_2:\\ ' + N.z2 + ' \\to ' + N.P(M.z2 + M.h) + ' \\;\\Rightarrow\\; L:\\ ' + N.F(M.L, 7) + ' \\to ' + N.F(M.Lz2, 7) + '\\\\ &\\dfrac{\\Delta L}{\\Delta z_2} = \\dfrac{' + N.F(M.Lz2 - M.L, 7, true) + '}{' + N.h + '} = ' + N.F((M.Lz2 - M.L) / M.h, 4, true) + ' \\approx \\delta_2\\end{aligned}' }),
      ru: (N, M, Q) => ({ title: 'δ скрытого нейрона h₂',
        text: ['Та же цепочка через второй нейрон. Знак положительный, потому что вес $v_2$ отрицателен: увеличение $z_2$ через отрицательный вес уменьшает $z_3$ и тем самым увеличивает ошибку.'],
        qa: [['Проверка сдвигом: двигаем z₂', ['Сдвигаем сумму второго нейрона и честно пересчитываем всё, что от неё зависит: $a_2$, $z_3$, $a_3$ и $L$.', { tex: Q.shift }, 'Ошибка выросла — значит, $\\delta_2$ положительна, как и вышло по цепочке.']]] }),
      en: (N, M, Q) => ({ title: 'δ of the hidden neuron h₂',
        text: ['The same chain through the second neuron. The sign is positive because the weight $v_2$ is negative: increasing $z_2$ through a negative weight decreases $z_3$ and thereby increases the loss.'],
        qa: [['A shift check: moving z₂', ['We shift the sum of the second neuron and honestly recompute everything that depends on it: $a_2$, $z_3$, $a_3$ and $L$.', { tex: Q.shift }, 'The loss grew — so $\\delta_2$ is positive, just as the chain gave.']]] }),
      uz: (N, M, Q) => ({ title: 'h₂ yashirin neyronning δ si',
        text: ['Ikkinchi neyron orqali xuddi shu zanjir. Ishora musbat, chunki $v_2$ vazn manfiy: $z_2$ ni manfiy vazn orqali oshirish $z_3$ ni kamaytiradi va shu bilan xatoni oshiradi.'],
        qa: [['Siljitib tekshirish: z₂ ni siljitamiz', ['Ikkinchi neyron yig‘indisini siljitamiz va unga bog‘liq hamma narsani halol qayta hisoblaymiz: $a_2$, $z_3$, $a_3$ va $L$.', { tex: Q.shift }, 'Xato o‘sdi — demak, $\\delta_2$ musbat, zanjirda chiqqani kabi.']]] }),
    },
    {
      id: 'grad-hid', phase: 'bw', net: { a: ALLN, d: ALLN, g: PARAMS, L: 1, hl: { e: ALLW, n: HID, c: 'bw' } },
      tex: (N) => [
        'z_1 = w_{11}x_1 + w_{12}x_2 + b_1 \\;\\Rightarrow\\; \\dfrac{\\partial z_1}{\\partial w_{11}} = x_1,\\quad \\dfrac{\\partial z_1}{\\partial w_{12}} = x_2,\\quad \\dfrac{\\partial z_1}{\\partial b_1} = 1',
        '\\begin{aligned} \\dfrac{\\partial L}{\\partial w_{11}} &= \\delta_1\\,x_1 = ' + N.d1 + '\\cdot ' + N.x1 + ' = ' + N.gw11 + '\\\\ \\dfrac{\\partial L}{\\partial w_{12}} &= \\delta_1\\,x_2 = ' + N.d1 + '\\cdot ' + N.x2 + ' = ' + N.gw12 + '\\\\ \\dfrac{\\partial L}{\\partial b_1} &= \\delta_1\\cdot 1 = ' + N.gb1 + '\\\\ \\dfrac{\\partial L}{\\partial w_{21}} &= \\delta_2\\,x_1 = ' + N.d2 + '\\cdot ' + N.x1 + ' = ' + N.gw21 + '\\\\ \\dfrac{\\partial L}{\\partial w_{22}} &= \\delta_2\\,x_2 = ' + N.d2 + '\\cdot ' + N.x2 + ' = ' + N.gw22 + '\\\\ \\dfrac{\\partial L}{\\partial b_2} &= \\delta_2\\cdot 1 = ' + N.gb2 + '\\end{aligned}',
      ],
      ru: (N) => ({ title: 'Градиенты параметров скрытого слоя',
        text: ['То же правило, что и для выходного нейрона: $\\delta$ получателя на сигнал источника. Источник здесь — сами входы $x_1$ и $x_2$. Все девять градиентов найдены.'],
        qa: [['Почему градиент w₁₂ вдвое меньше градиента w₁₁', ['У обоих весов одна и та же $\\delta_1$, а множители — их входы: $x_1 = ' + N.x1 + '$ и $x_2 = ' + N.x2 + '$. Вес на входе, который вдвое слабее, вдвое слабее и сдвигает сумму $z_1$. Если бы вход был равен нулю, градиент веса тоже был бы нулём.']]] }),
      en: (N) => ({ title: 'Gradients of the hidden layer’s parameters',
        text: ['The same rule as for the output neuron: $\\delta$ of the receiver times the signal of the source. Here the source is the inputs $x_1$ and $x_2$ themselves. All nine gradients are found.'],
        qa: [['Why the gradient of w₁₂ is half the gradient of w₁₁', ['Both weights share the same $\\delta_1$, and the factors are their inputs: $x_1 = ' + N.x1 + '$ and $x_2 = ' + N.x2 + '$. A weight on an input that is half as strong also moves the sum $z_1$ half as much. If the input were zero, the weight’s gradient would be zero too.']]] }),
      uz: (N) => ({ title: 'Yashirin qatlam parametrlarining gradiyentlari',
        text: ['Chiqish neyronidagi qoidaning o‘zi: qabul qiluvchining $\\delta$ si manba signaliga ko‘paytiriladi. Bu yerda manba — $x_1$ va $x_2$ kirishlarning o‘zi. To‘qqizta gradiyentning hammasi topildi.'],
        qa: [['Nega w₁₂ gradiyenti w₁₁ gradiyentidan ikki baravar kichik', ['Ikkala vaznda bir xil $\\delta_1$, ko‘paytuvchilar esa ularning kirishlari: $x_1 = ' + N.x1 + '$ va $x_2 = ' + N.x2 + '$. Ikki baravar kuchsiz kirishdagi vazn $z_1$ yig‘indini ham ikki baravar kam siljitadi. Kirish nolga teng bo‘lganda vazn gradiyenti ham nol bo‘lardi.']]] }),
    },
    {
      id: 'summary', phase: 'bw', net: { a: ALLN, d: ALLN, g: PARAMS, L: 1 },
      tex: (N, w, M) => [
        '\\begin{array}{lll} \\dfrac{\\partial L}{\\partial a_3} = ' + N.u + ' & \\dfrac{\\partial L}{\\partial z_3} = \\delta_3 = ' + N.d3 + ' & \\\\[8pt] \\dfrac{\\partial L}{\\partial v_1} = ' + N.gv1 + ' & \\dfrac{\\partial L}{\\partial v_2} = ' + N.gv2 + ' & \\dfrac{\\partial L}{\\partial b_3} = ' + N.gb3 + ' \\\\[8pt] \\dfrac{\\partial L}{\\partial a_1} = \\delta_3\\,v_1 = ' + N.ga1 + ' & \\dfrac{\\partial L}{\\partial a_2} = \\delta_3\\,v_2 = ' + N.F(M.ga2, 4, true) + ' & \\\\[8pt] \\dfrac{\\partial L}{\\partial z_1} = \\delta_1 = ' + N.d1 + ' & \\dfrac{\\partial L}{\\partial z_2} = \\delta_2 = ' + N.F(M.d2, 4, true) + ' & \\\\[8pt] \\dfrac{\\partial L}{\\partial w_{11}} = ' + N.gw11 + ' & \\dfrac{\\partial L}{\\partial w_{12}} = ' + N.gw12 + ' & \\dfrac{\\partial L}{\\partial b_1} = ' + N.gb1 + ' \\\\[8pt] \\dfrac{\\partial L}{\\partial w_{21}} = ' + N.F(M.g.w21, 4, true) + ' & \\dfrac{\\partial L}{\\partial w_{22}} = ' + N.F(M.g.w22, 4, true) + ' & \\dfrac{\\partial L}{\\partial b_2} = ' + N.F(M.g.b2, 4, true) + '\\end{array}',
      ],
      round: ['ga2'],
      qaTex: (N) => ({ line: 'L \\xrightarrow{\\times(a_3 - y)} a_3 \\xrightarrow{\\times a_3(1 - a_3)} z_3 \\xrightarrow{\\times v_1} a_1 \\xrightarrow{\\times a_1(1 - a_1)} z_1 \\xrightarrow{\\times x_1} w_{11}', nums: '1 \\;\\to\\; ' + N.u + ' \\;\\to\\; \\underbrace{' + N.d3 + '}_{\\delta_3} \\;\\to\\; ' + N.ga1 + ' \\;\\to\\; \\underbrace{' + N.d1 + '}_{\\delta_1} \\;\\to\\; ' + N.gw11 }),
      ru: (N, M, Q) => ({ title: 'Сводка: производная L по каждой переменной',
        text: ['Весь обратный проход — это производные одной и той же величины $L$ по каждой переменной сети. В числителе всегда $L$, меняется только знаменатель. Каждая строка получена из уже посчитанной умножением на одно локальное звено.', 'Девять производных по параметрам вместе называются градиентом. Производные по $a$ и $z$ — промежуточные мостики: сами по себе не нужны, но без них до параметров не добраться.'],
        qa: [['Вся цепочка одной строкой, с остановками', ['Обратный проход — одна длинная цепочка, на которой делают остановки и записывают накопленное произведение. Пример пути до веса $w_{11}$:', { tex: Q.line }, { tex: Q.nums }]]] }),
      en: (N, M, Q) => ({ title: 'Summary: the derivative of L with respect to every variable',
        text: ['The whole backward pass is the derivatives of one and the same quantity $L$ with respect to every variable of the network. The numerator is always $L$; only the denominator changes. Each row comes from one already computed by multiplying by one local link.', 'The nine derivatives with respect to the parameters together are called the gradient. The derivatives with respect to $a$ and $z$ are intermediate bridges: not needed by themselves, but without them the parameters cannot be reached.'],
        qa: [['The whole chain in one line, with stops', ['The backward pass is one long chain on which we make stops and write down the accumulated product. An example of the path to the weight $w_{11}$:', { tex: Q.line }, { tex: Q.nums }]]] }),
      uz: (N, M, Q) => ({ title: 'Jamlanma: L ning har bir o‘zgaruvchi bo‘yicha hosilasi',
        text: ['Butun teskari o‘tish — aynan bitta $L$ kattalikning tarmoqning har bir o‘zgaruvchisi bo‘yicha hosilalari. Suratda doim $L$, faqat maxraj o‘zgaradi. Har bir qator allaqachon hisoblanganidan bitta lokal bo‘g‘inga ko‘paytirish bilan olingan.', 'Parametrlar bo‘yicha to‘qqizta hosila birgalikda gradiyent deyiladi. $a$ va $z$ bo‘yicha hosilalar — oraliq ko‘prikchalar: o‘zi kerak emas, lekin ularsiz parametrlarga yetib bo‘lmaydi.'],
        qa: [['Butun zanjir bitta qatorda, to‘xtashlar bilan', ['Teskari o‘tish — bitta uzun zanjir, unda to‘xtab, yig‘ilgan ko‘paytmani yozib boriladi. $w_{11}$ vazngacha yo‘l misoli:', { tex: Q.line }, { tex: Q.nums }]]] }),
    },
    {
      id: 'upd-out', phase: 'up', net: { a: ALLN, d: ALLN, g: PARAMS, n: ['v1', 'v2', 'b3'], L: 1, hl: { e: ['v1', 'v2'], n: ['o'], c: 'up' } },
      tex: (N, w) => [
        tx(w.rule + ':') + '\\quad p \\leftarrow p - \\eta\\,\\dfrac{\\partial L}{\\partial p}, \\qquad \\eta = ' + N.eta,
        '\\begin{aligned} v_1 &= ' + N.v1 + ' - ' + N.eta + '\\cdot(' + N.gv1 + ') = ' + N.v1 + ' + ' + N.sv1.replace('-', '') + ' = ' + N.nv1 + '\\\\ v_2 &= ' + N.v2 + ' - ' + N.eta + '\\cdot(' + N.gv2 + ') = ' + N.v2 + ' + ' + N.sv2.replace('-', '') + ' = ' + N.nv2 + '\\\\ b_3 &= ' + N.b3 + ' - ' + N.eta + '\\cdot(' + N.gb3 + ') = ' + N.b3 + ' + ' + N.sb3.replace('-', '') + ' = ' + N.nb3 + '\\end{aligned}',
      ],
      round: ['nv1'],
      ru: (N) => ({ title: 'Обновление: выходной нейрон',
        text: ['Каждый параметр сдвигаем против его градиента: градиент отрицательный — параметр растёт. Шаг $\\eta = ' + N.eta + '$ задаёт, какую долю градиента берём.', 'Минус в правиле стоит один раз и относится ко всему произведению: $-\\eta\\cdot(\\text{отрицательное число})$ — это прибавка.'],
        qa: [['Почему минус: шаг против градиента', ['Градиент показывает, куда ошибка растёт быстрее всего. Нам нужно, чтобы она падала, поэтому идём в обратную сторону. Для $v_1$: производная $' + N.gv1 + '$ отрицательна, значит рост $v_1$ уменьшает ошибку, и правило действительно увеличивает $v_1$.']],
          ['Можно ли обновлять вес сразу, как нашли его градиент', ['Нет: $\\delta_1$ и $\\delta_2$ считались со старыми $v_1$ и $v_2$ (шаги 14–15). Если обновить $v_1$ раньше, обратный проход смешал бы старую и новую сеть. Поэтому сначала все девять градиентов, потом все обновления.']]] }),
      en: (N) => ({ title: 'Update: the output neuron',
        text: ['Each parameter is moved against its gradient: the gradient is negative — the parameter grows. The step $\\eta = ' + N.eta + '$ sets what share of the gradient we take.', 'The minus in the rule appears once and applies to the whole product: $-\\eta\\cdot(\\text{a negative number})$ is an increase.'],
        qa: [['Why a minus: a step against the gradient', ['The gradient shows where the loss grows fastest. We want it to fall, so we go the opposite way. For $v_1$: the derivative $' + N.gv1 + '$ is negative, so growth of $v_1$ lowers the loss, and the rule indeed increases $v_1$.']],
          ['Can a weight be updated as soon as its gradient is found', ['No: $\\delta_1$ and $\\delta_2$ were computed with the old $v_1$ and $v_2$ (steps 14–15). Updating $v_1$ earlier would make the backward pass mix the old and the new network. So first all nine gradients, then all the updates.']]] }),
      uz: (N) => ({ title: 'Yangilash: chiqish neyroni',
        text: ['Har bir parametrni uning gradiyentiga qarshi siljitamiz: gradiyent manfiy — parametr o‘sadi. $\\eta = ' + N.eta + '$ qadam gradiyentning qancha ulushini olishimizni belgilaydi.', 'Qoidadagi minus bir marta turadi va butun ko‘paytmaga tegishli: $-\\eta\\cdot(\\text{manfiy son})$ — bu qo‘shimcha.'],
        qa: [['Nega minus: gradiyentga qarshi qadam', ['Gradiyent xato eng tez qayerga o‘sishini ko‘rsatadi. Bizga u kamayishi kerak, shuning uchun teskari tomonga yuramiz. $v_1$ uchun: $' + N.gv1 + '$ hosila manfiy, demak $v_1$ ning o‘sishi xatoni kamaytiradi va qoida haqiqatan $v_1$ ni oshiradi.']],
          ['Vaznni gradiyenti topilishi bilanoq yangilash mumkinmi', ['Yo‘q: $\\delta_1$ va $\\delta_2$ eski $v_1$ va $v_2$ bilan hisoblangan (14–15-qadamlar). $v_1$ ni oldinroq yangilasak, teskari o‘tish eski va yangi tarmoqni aralashtirib yuborardi. Shuning uchun avval to‘qqizta gradiyentning hammasi, keyin barcha yangilashlar.']]] }),
    },
    {
      id: 'upd-hid', phase: 'up', net: { a: ALLN, d: ALLN, g: PARAMS, n: PARAMS, L: 1, hl: { e: ALLW, n: HID, c: 'up' } },
      tex: (N) => [
        '\\begin{aligned} w_{11} &= ' + N.w11 + ' - ' + N.eta + '\\cdot(' + N.gw11 + ') = ' + N.nw11 + '\\\\ w_{12} &= ' + N.w12 + ' - ' + N.eta + '\\cdot(' + N.gw12 + ') = ' + N.nw12 + '\\\\ b_1 &= ' + N.b1 + ' - ' + N.eta + '\\cdot(' + N.gb1 + ') = ' + N.nb1 + '\\\\ w_{21} &= ' + N.w21 + ' - ' + N.eta + '\\cdot ' + N.gw21 + ' = ' + N.nw21 + '\\\\ w_{22} &= ' + N.w22 + ' - ' + N.eta + '\\cdot ' + N.gw22 + ' = ' + N.nw22 + '\\\\ b_2 &= ' + N.b2 + ' - ' + N.eta + '\\cdot ' + N.gb2 + ' = ' + N.nb2 + '\\end{aligned}',
      ],
      ru: () => ({ title: 'Обновление: скрытый слой', text: ['Параметры нейрона $h_1$ выросли (их градиенты отрицательные), параметры $h_2$ уменьшились (градиенты положительные).'],
        qa: [['Почему скрытые веса сдвинулись так мало', ['Их градиенты в несколько раз меньше, чем у выходного нейрона: по дороге назад ошибка умножилась на вес ($' + '0{,}7' + '$ или $-0{,}4$) и на производную сигмоиды, а она не больше $0{,}25$. Чем глубже слой, тем слабее доходит сигнал ошибки — в глубоких сетях это называют затуханием градиента.']]] }),
      en: () => ({ title: 'Update: the hidden layer', text: ['The parameters of neuron $h_1$ grew (their gradients are negative), the parameters of $h_2$ decreased (their gradients are positive).'],
        qa: [['Why the hidden weights moved so little', ['Their gradients are several times smaller than those of the output neuron: on the way back the error was multiplied by a weight ($0.7$ or $-0.4$) and by the sigmoid’s derivative, which is at most $0.25$. The deeper the layer, the weaker the error signal that reaches it — in deep networks this is called the vanishing gradient.']]] }),
      uz: () => ({ title: 'Yangilash: yashirin qatlam', text: ['$h_1$ neyron parametrlari o‘sdi (ularning gradiyentlari manfiy), $h_2$ parametrlari kamaydi (gradiyentlari musbat).'],
        qa: [['Nega yashirin vaznlar juda kam siljidi', ['Ularning gradiyentlari chiqish neyroninikidan bir necha baravar kichik: orqaga yo‘lda xato vaznga ($0{,}7$ yoki $-0{,}4$) va sigmoida hosilasiga ko‘paytirildi, u esa $0{,}25$ dan katta emas. Qatlam qanchalik chuqur bo‘lsa, xato signali shunchalik zaif yetib boradi — chuqur tarmoqlarda buni gradiyentning so‘nishi deyiladi.']]] }),
    },
    {
      id: 'recheck', phase: 'check', net: { re: true, n: PARAMS, L: 2, hl: { e: ['w11', 'w12', 'w21', 'w22', 'v1', 'v2'], n: ALLN, c: 're' } },
      tex: (N, w, M) => [
        '\\begin{aligned} z_1 &= ' + N.nw11 + '\\cdot ' + N.x1 + ' + (' + N.nw12 + ')\\cdot ' + N.x2 + ' + ' + N.nb1 + ' = ' + N.z1n + ' && a_1 = ' + N.a1n + '\\\\ z_2 &= ' + N.nw21 + '\\cdot ' + N.x1 + ' + ' + N.nw22 + '\\cdot ' + N.x2 + ' + (' + N.nb2 + ') = ' + N.z2n + ' && a_2 = ' + N.a2n + '\\\\ z_3 &= ' + N.nv1 + '\\cdot ' + N.a1n + ' + (' + N.nv2 + ')\\cdot ' + N.a2n + ' + ' + N.nb3 + ' = ' + N.z3n + ' && a_3 = ' + N.a3n + '\\end{aligned}',
        'L = \\tfrac12\\,(' + N.a3n + ' - ' + N.y + ')^2 = \\tfrac12\\cdot ' + N.un2 + ' = ' + N.Ln,
      ],
      qaTex: (N, w, M) => ({ pred: '\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2 = -' + N.eta + '\\cdot ' + N.F(M.gn2, 5) + ' = ' + N.F(M.dLpred) + ' \\qquad ' + '\\Delta L = ' + N.Ln + ' - ' + N.L + ' = ' + N.F(r4(M.Ln) - r4(M.L)) }),
      ru: (N, M, Q) => ({ title: 'Проверка: прямой проход с новыми весами',
        text: ['Ошибка упала с $' + N.L + '$ до $' + N.Ln + '$, ответ сдвинулся с $' + N.a3 + '$ к $' + N.a3n + '$, то есть ближе к $' + N.y + '$. Один шаг обучения выполнен. Обучение сети — это повторение этих 20 шагов много раз.'],
        qa: [['Можно ли предсказать новую ошибку заранее', ['Да, приближённо: если сдвинуть все параметры на $-\\eta\\nabla L$, ошибка изменится примерно на $-\\eta$, умноженное на сумму квадратов всех девяти градиентов.', { tex: Q.pred }, 'Прогноз немного разошёлся с проверкой, потому что формула линейная, а шаг $\\eta = ' + N.eta + '$ не бесконечно мал. Если бы ошибка выросла, это значило бы, что шаг слишком велик.']]] }),
      en: (N, M, Q) => ({ title: 'Check: a forward pass with the new weights',
        text: ['The loss fell from $' + N.L + '$ to $' + N.Ln + '$, the answer moved from $' + N.a3 + '$ to $' + N.a3n + '$, that is, closer to $' + N.y + '$. One training step is done. Training a network is repeating these 20 steps many times.'],
        qa: [['Can the new loss be predicted in advance', ['Yes, approximately: if all the parameters are shifted by $-\\eta\\nabla L$, the loss changes by about $-\\eta$ times the sum of the squares of all nine gradients.', { tex: Q.pred }, 'The forecast differs slightly from the check because the formula is linear and the step $\\eta = ' + N.eta + '$ is not infinitely small. If the loss had grown, it would mean the step was too big.']]] }),
      uz: (N, M, Q) => ({ title: 'Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish',
        text: ['Xato $' + N.L + '$ dan $' + N.Ln + '$ gacha kamaydi, javob $' + N.a3 + '$ dan $' + N.a3n + '$ ga, ya’ni $' + N.y + '$ ga yaqinroq siljidi. Bitta o‘qitish qadami bajarildi. Tarmoqni o‘qitish — shu 20 qadamni ko‘p marta takrorlash.'],
        qa: [['Yangi xatoni oldindan aytish mumkinmi', ['Ha, taxminan: agar barcha parametrlarni $-\\eta\\nabla L$ ga siljitsak, xato taxminan $-\\eta$ ni to‘qqizta gradiyent kvadratlari yig‘indisiga ko‘paytirilganiga o‘zgaradi.', { tex: Q.pred }, 'Bashorat tekshiruvdan biroz farq qildi, chunki formula chiziqli, $\\eta = ' + N.eta + '$ qadam esa cheksiz kichik emas. Agar xato o‘sganda, bu qadam juda katta ekanini bildirardi.']]] }),
    },
  ];

  /** Пометки «Округление»: какое число в тетради может выйти на единицу последнего знака другим и почему. */
  const ROUND = {
    gv2: { from: (M) => r4(M.d3) * r4(M.a2), exact: (M) => M.g.v2, how: { ru: 'произведение округлённых $\\delta_3$ и $a_2$', en: 'the product of the rounded $\\delta_3$ and $a_2$', uz: 'yaxlitlangan $\\delta_3$ va $a_2$ ko‘paytmasi' }, name: '\\partial L/\\partial v_2' },
    ga2: { from: (M) => r4(M.d3) * M.n.v2, exact: (M) => M.ga2, how: { ru: 'произведение округлённой $\\delta_3$ на $v_2$', en: 'the rounded $\\delta_3$ times $v_2$', uz: 'yaxlitlangan $\\delta_3$ ning $v_2$ ga ko‘paytmasi' }, name: '\\partial L/\\partial a_2' },
    nv1: { from: (M) => M.n.v1 - M.n.eta * r4(M.g.v1), exact: (M) => M.NW.v1, how: { ru: 'шаг от округлённого градиента', en: 'the step from the rounded gradient', uz: 'yaxlitlangan gradiyentdan qadam' }, name: 'v_1' },
    nw21: { from: (M) => M.n.w21 - M.n.eta * r4(M.g.w21), exact: (M) => M.NW.w21, how: { ru: 'шаг от округлённого градиента', en: 'the step from the rounded gradient', uz: 'yaxlitlangan gradiyentdan qadam' }, name: 'w_{21}' },
    nw22: { from: (M) => M.n.w22 - M.n.eta * r4(M.g.w22), exact: (M) => M.NW.w22, how: { ru: 'шаг от округлённого градиента', en: 'the step from the rounded gradient', uz: 'yaxlitlangan gradiyentdan qadam' }, name: 'w_{22}' },
    nb2: { from: (M) => M.n.b2 - M.n.eta * r4(M.g.b2), exact: (M) => M.NW.b2, how: { ru: 'шаг от округлённого градиента', en: 'the step from the rounded gradient', uz: 'yaxlitlangan gradiyentdan qadam' }, name: 'b_2' },
    z3: { from: (M) => M.n.v1 * r4(M.a1) + M.n.v2 * r4(M.a2) + M.n.b3, exact: (M) => M.z3, how: { ru: 'сумму с округлёнными $a_1$ и $a_2$', en: 'the sum with the rounded $a_1$ and $a_2$', uz: 'yaxlitlangan $a_1$ va $a_2$ bilan yig‘indi' }, name: 'z_3' },
    gw22: { from: (M) => r4(M.d2) * M.n.x2, exact: (M) => M.g.w22, how: { ru: 'произведение округлённой $\\delta_2$ на $x_2$', en: 'the rounded $\\delta_2$ times $x_2$', uz: 'yaxlitlangan $\\delta_2$ ning $x_2$ ga ko‘paytmasi' }, name: '\\partial L/\\partial w_{22}' },
    z3n: { from: (M) => r4(M.NW.v1) * r4(M.F2.a1) + r4(M.NW.v2) * r4(M.F2.a2) + r4(M.NW.b3), exact: (M) => M.F2.z3, how: { ru: 'сумму с округлёнными новыми весами и выходами', en: 'the sum with the rounded new weights and outputs', uz: 'yaxlitlangan yangi vaznlar va chiqishlar bilan yig‘indi' }, name: "z_3'" },
  };
  function roundNote(key, M, lang) {
    const R = ROUND[key];
    const f = (v, d) => numTex(v, d, lang);
    const a = R.from(M);
    const e = R.exact(M);
    const t = {
      ru: () => 'Если считать $' + R.name + '$ как ' + R.how.ru + ', выйдет $' + f(a, 6) + '$, то есть $' + f(r4h(a), 4) + '$. Точное значение $' + f(e, 6) + '$ округляется до $' + f(e, 4) + '$. В тетради верны оба: разница — в последнем знаке, от округления.',
      en: () => 'If you compute $' + R.name + '$ as ' + R.how.en + ', you get $' + f(a, 6) + '$, that is $' + f(r4h(a), 4) + '$. The exact value $' + f(e, 6) + '$ rounds to $' + f(e, 4) + '$. Both are correct in the notebook: the difference is in the last digit and comes from rounding.',
      uz: () => 'Agar $' + R.name + '$ ni ' + R.how.uz + ' sifatida hisoblasangiz, $' + f(a, 6) + '$, ya’ni $' + f(r4h(a), 4) + '$ chiqadi. Aniq qiymat $' + f(e, 6) + '$ esa $' + f(e, 4) + '$ ga yaxlitlanadi. Daftarda ikkalasi ham to‘g‘ri: farq oxirgi raqamda, yaxlitlashdan.',
    };
    return (t[lang] || t.ru)();
  }
  /** Пометки шага: одна — как есть; несколько — одной заметкой со списком «по округлённым → точно». */
  function roundNotes(keys, M, lang) {
    if (!keys || !keys.length) return [];
    if (keys.length === 1) return [roundNote(keys[0], M, lang)];
    const f = (v) => numTex(v, 4, lang);
    const list = keys.map((k) => {
      const R = ROUND[k];
      const a = f(r4h(R.from(M)));
      const e = f(R.exact(M));
      return { ru: '$' + R.name + ' = ' + a + '$ (точно $' + e + '$)', en: '$' + R.name + ' = ' + a + '$ (exactly $' + e + '$)', uz: '$' + R.name + ' = ' + a + '$ (aniq qiymati $' + e + '$)' }[lang];
    }).join('; ');
    return [{
      ru: 'Несколько чисел этого шага стоят на границе округления. Если считать от уже округлённых до четырёх знаков чисел, выйдет: ' + list + '. В тетради верны оба варианта: разница — в последнем знаке, от округления.',
      en: 'Several numbers of this step sit on a rounding boundary. Computed from numbers already rounded to four digits they come out as: ' + list + '. Both versions are correct in the notebook: the difference is in the last digit and comes from rounding.',
      uz: 'Bu qadamdagi bir nechta son yaxlitlash chegarasida turadi. To‘rt xonagacha yaxlitlangan sonlardan hisoblansa: ' + list + ' chiqadi. Daftarda ikkala variant ham to‘g‘ri: farq oxirgi raqamda, yaxlitlashdan.',
    }[lang]];
  }

  /* ---------- формулы, общие для языков ---------- */
  function chainRows(lang) {
    const by = { ru: 'по', en: 'by', uz: 'bo‘yicha' }[lang];
    const lbl = (v) => (lang === 'uz' ? v + '\\ \\text{' + by + '}' : '\\text{' + by + ' }' + v);
    return '\\begin{aligned} &' + lbl('z_3') + ': && \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\\\ &' + lbl('v_1') + ': && \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial v_1}\\\\ &' + lbl('w_{11}') + ': && \\dfrac{\\partial L}{\\partial a_3}\\cdot\\dfrac{\\partial a_3}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial a_1}\\cdot\\dfrac{\\partial a_1}{\\partial z_1}\\cdot\\dfrac{\\partial z_1}{\\partial w_{11}}\\end{aligned}';
  }
  function smallLinks(N) {
    return '\\begin{aligned} \\dfrac{\\partial L}{\\partial z_3} &= \\underbrace{' + N.P(0.5) + '\\cdot(' + N.twoU + ')\\cdot 1}_{\\partial L/\\partial a_3 \\,=\\, ' + N.u + '}\\cdot\\underbrace{(' + N.iq2 + ')\\cdot 1\\cdot ' + N.e3 + '\\cdot(-1)}_{\\partial a_3/\\partial z_3 \\,=\\, ' + N.s3 + '}\\\\ &= ' + N.u + '\\cdot ' + N.s3 + ' = ' + N.d3 + '\\end{aligned}';
  }
  const LOCAL_OPS = '\\begin{array}{llll} c = a + b: & \\dfrac{\\partial c}{\\partial a} = 1 & \\quad c = -a: & \\dfrac{\\partial c}{\\partial a} = -1\\\\[8pt] c = k\\,a: & \\dfrac{\\partial c}{\\partial a} = k & \\quad c = a\\,b: & \\dfrac{\\partial c}{\\partial a} = b\\\\[8pt] c = a^2: & \\dfrac{\\partial c}{\\partial a} = 2a & \\quad c = e^{a}: & \\dfrac{\\partial c}{\\partial a} = e^{a}\\\\[8pt] c = \\dfrac{1}{a}: & \\dfrac{\\partial c}{\\partial a} = -\\dfrac{1}{a^2} & & \\end{array}';

  /* ================================ разбор из 10 шагов ================================ */
  // «Сначала сам»: у шага есть условие given (видно всегда), задание task (формула буквами) и решение tex с числами —
  // оно закрыто, пока ученик не нажмёт «Показать решение». Сеть — своя (NET10), числа — из model(NET10).
  const TN = { w11: 'w_{11}', w12: 'w_{12}', b1: 'b_1', w21: 'w_{21}', w22: 'w_{22}', b2: 'b_2', v1: 'v_1', v2: 'v_2', b3: 'b_3' };
  const ALLE = ['w11', 'w12', 'w21', 'w22', 'v1', 'v2'];
  const OUTP = ['v1', 'v2', 'b3'];
  /** Отрицательное число в произведении — в скобках. */
  const par = (s) => (/^-/.test(s) ? '(' + s + ')' : s);
  /** Сумма со знаками: [[значение, знаков | null], …] → «0,1 + 0,4 − 0,2». */
  const sumT = (N, terms) => terms.map(([v, d], i) => (i ? (v < 0 ? ' - ' : ' + ') + N.F(Math.abs(v), d) : N.F(v, d))).join('');
  /** z = w·x + w·x + b: буквами, с числами, произведения, итог. */
  const affT = (N, lhs, sym, pairs, b, terms, total) => '\\begin{aligned} ' + lhs + ' &= ' + sym + '\\\\ &= ' + pairs.map(([a, c]) => par(a) + '\\cdot ' + par(c)).join(' + ') + ' + ' + par(b) + '\\\\ &= ' + sumT(N, terms) + ' = ' + total + '\\end{aligned}';
  /** a = σ(z) = 1 / (1 + e^{−z}) с числами: zs — запись z, e — e^{−z}. */
  const expT = (N, z, zv, d, e) => 'e^{-' + z + '} = e^{' + N.F(-zv, d) + '} = ' + N.F(e);
  const sigT = (N, a, z, e, av) => a + ' = \\sigma(' + z + ') = \\dfrac{1}{1 + e^{-' + z + '}} = \\dfrac{1}{1 + ' + N.F(e) + '} = \\dfrac{1}{' + N.F(1 + e) + '} = ' + N.F(av);
  const S10 = [
    {
      id: 'fw-h1', phase: 'fw', net: { a: ['h1'], hl: { e: ['w11', 'w12'], n: ['h1'], c: 'fw' } },
      given: (N, w) => [
        tx(w.input + ': ') + 'x_1 = ' + N.x1 + ',\\; x_2 = ' + N.x2 + ' \\qquad ' + tx(w.answer + ': ') + 'y = ' + N.y + ' \\qquad ' + tx(w.eta + ': ') + '\\eta = ' + N.eta,
        '\\begin{aligned} &h_1: && w_{11} = ' + N.w11 + ',\\; w_{12} = ' + N.w12 + ',\\; b_1 = ' + N.b1 + '\\\\ &h_2: && w_{21} = ' + N.w21 + ',\\; w_{22} = ' + N.w22 + ',\\; b_2 = ' + N.b2 + '\\\\ &\\hat y: && v_1 = ' + N.v1 + ',\\; v_2 = ' + N.v2 + ',\\; b_3 = ' + N.b3 + '\\end{aligned}',
        '\\sigma(z) = \\dfrac{1}{1 + e^{-z}} \\qquad ' + tx(w.loss + ': ') + 'L = \\tfrac12\\,(\\hat y - y)^2',
      ],
      task: () => ['z_1 = w_{11}\\,x_1 + w_{12}\\,x_2 + b_1 \\qquad a_1 = \\sigma(z_1)'],
      tex: (N, w, M) => [
        affT(N, 'z_1', 'w_{11}\\,x_1 + w_{12}\\,x_2 + b_1', [[N.w11, N.x1], [N.w12, N.x2]], N.b1, [[M.t11, null], [M.t12, null], [M.n.b1, null]], N.z1),
        expT(N, 'z_1', M.z1, null, M.e1),
        sigT(N, 'a_1', 'z_1', M.e1, M.a1),
      ],
      ru: () => ({ title: 'Прямой проход: нейрон h₁',
        text: ['Нейрон делает два действия. Первое: умножает каждый вход на вес своего ребра, складывает и прибавляет сдвиг — получается сумма $z_1$. Второе: пропускает её через сигмоиду $\\sigma$ — получается выход $a_1$. На схеме выделены рёбра, по которым входы приходят в $h_1$.'],
        qa: [['Как читать индексы у весов', ['В записи $w_{12}$ первый индекс — номер нейрона-получателя, второй — номер входа: $w_{12}$ стоит на ребре $x_2 \\to h_1$. Веса выходного нейрона обозначены $v_1$ и $v_2$, сдвиги — буквой $b$.']],
          ['Сколько знаков писать в тетради', ['Записываем четыре знака после запятой, а считаем по точным значениям: калькулятор держит их в памяти. Там, где счёт по уже округлённым числам даёт другую последнюю цифру, под шагом стоит пометка «Округление».']]] }),
      en: () => ({ title: 'Forward pass: neuron h₁',
        text: ['A neuron does two things. First, it multiplies every input by the weight of its edge, adds them up and adds the bias — this is the sum $z_1$. Second, it passes the sum through the sigmoid $\\sigma$ — this is the output $a_1$. The diagram highlights the edges that bring the inputs into $h_1$.'],
        qa: [['How to read the indices of the weights', ['In $w_{12}$ the first index is the number of the receiving neuron and the second one is the number of the input: $w_{12}$ sits on the edge $x_2 \\to h_1$. The weights of the output neuron are called $v_1$ and $v_2$, the biases are written $b$.']],
          ['How many digits to write in the notebook', ['We write four digits after the decimal point but compute with the exact values: the calculator keeps them in memory. Where computing from numbers that are already rounded gives a different last digit, the step carries a “Rounding” note.']]] }),
      uz: () => ({ title: 'To‘g‘ri o‘tish: h₁ neyron',
        text: ['Neyron ikki ish qiladi. Birinchisi: har bir kirishni o‘z qirrasining vazniga ko‘paytiradi, qo‘shadi va siljishni qo‘shadi — $z_1$ yig‘indi hosil bo‘ladi. Ikkinchisi: uni $\\sigma$ sigmoidadan o‘tkazadi — $a_1$ chiqish hosil bo‘ladi. Sxemada kirishlar $h_1$ ga keladigan qirralar ajratilgan.'],
        qa: [['Vaznlarning indekslarini qanday o‘qish kerak', ['$w_{12}$ yozuvida birinchi indeks — qabul qiluvchi neyron raqami, ikkinchisi — kirish raqami: $w_{12}$ $x_2 \\to h_1$ qirrasida turadi. Chiqish neyronining vaznlari $v_1$ va $v_2$ deb, siljishlar $b$ harfi bilan belgilangan.']],
          ['Daftarga nechta raqam yozish kerak', ['Verguldan keyin to‘rtta raqam yozamiz, hisoblashni esa aniq qiymatlar bilan qilamiz: kalkulyator ularni xotirada saqlaydi. Allaqachon yaxlitlangan sonlar bilan hisob oxirgi raqamni boshqacha bergan joyda qadam ostida «Yaxlitlash» belgisi turadi.']]] }),
    },
    {
      id: 'fw-h2', phase: 'fw', net: { a: HID, hl: { e: ['w21', 'w22'], n: ['h2'], c: 'fw' } },
      task: () => ['z_2 = w_{21}\\,x_1 + w_{22}\\,x_2 + b_2 \\qquad a_2 = \\sigma(z_2)'],
      tex: (N, w, M) => [
        affT(N, 'z_2', 'w_{21}\\,x_1 + w_{22}\\,x_2 + b_2', [[N.w21, N.x1], [N.w22, N.x2]], N.b2, [[M.t21, null], [M.t22, null], [M.n.b2, null]], N.z2),
        expT(N, 'z_2', M.z2, null, M.e2),
        sigT(N, 'a_2', 'z_2', M.e2, M.a2),
      ],
      ru: () => ({ title: 'Прямой проход: нейрон h₂', text: ['Тот же расчёт для второго скрытого нейрона со своими весами. Следите за знаками: вес $w_{21}$ и сдвиг $b_2$ отрицательные, в подстановке они стоят в скобках.'], qa: [] }),
      en: () => ({ title: 'Forward pass: neuron h₂', text: ['The same computation for the second hidden neuron with its own weights. Watch the signs: the weight $w_{21}$ and the bias $b_2$ are negative, so they are substituted in brackets.'], qa: [] }),
      uz: () => ({ title: 'To‘g‘ri o‘tish: h₂ neyron', text: ['Ikkinchi yashirin neyron uchun o‘z vaznlari bilan xuddi shu hisob. Ishoralarga e’tibor bering: $w_{21}$ vazn va $b_2$ siljish manfiy, o‘rniga qo‘yishda ular qavs ichida turadi.'], qa: [] }),
    },
    {
      id: 'fw-out', phase: 'fw', net: { a: ALLN, hl: { e: ['v1', 'v2'], n: ['o'], c: 'fw' } },
      task: () => ['z_3 = v_1\\,a_1 + v_2\\,a_2 + b_3 \\qquad \\hat y = a_3 = \\sigma(z_3)'],
      tex: (N, w, M) => [
        affT(N, 'z_3', 'v_1\\,a_1 + v_2\\,a_2 + b_3', [[N.v1, N.a1], [N.v2, N.a2]], N.b3, [[M.n.v1 * M.a1, 5], [M.n.v2 * M.a2, 5], [M.n.b3, null]], N.F(M.z3, 5) + ' \\approx ' + N.z3),
        expT(N, 'z_3', M.z3, 4, M.e3),
        sigT(N, '\\hat y', 'z_3', M.e3, M.a3),
      ],
      round: ['z3'],
      ru: () => ({ title: 'Прямой проход: выходной нейрон',
        text: ['Та же формула взвешенной суммы, но входы выходного нейрона — это выходы $a_1$ и $a_2$ скрытого слоя, а веса — $v_1$ и $v_2$. Его выход и есть ответ сети: $\\hat y = a_3$, на схеме он подписан $a_3$.', 'Произведения выписаны с пятью знаками и сложены до округления, поэтому последний знак $z_3$ точный.'], qa: [] }),
      en: () => ({ title: 'Forward pass: the output neuron',
        text: ['The same weighted sum formula, but the inputs of the output neuron are the outputs $a_1$ and $a_2$ of the hidden layer, and the weights are $v_1$ and $v_2$. Its output is the answer of the network: $\\hat y = a_3$, the diagram labels it $a_3$.', 'The products are written with five digits and added before rounding, so the last digit of $z_3$ is exact.'], qa: [] }),
      uz: () => ({ title: 'To‘g‘ri o‘tish: chiqish neyroni',
        text: ['Vaznli yig‘indining o‘sha formulasi, lekin chiqish neyronining kirishlari — yashirin qatlamning $a_1$ va $a_2$ chiqishlari, vaznlar esa $v_1$ va $v_2$. Uning chiqishi — tarmoq javobining o‘zi: $\\hat y = a_3$, sxemada u $a_3$ deb yozilgan.', 'Ko‘paytmalar besh xonali qilib yozilgan va yaxlitlashdan oldin qo‘shilgan, shuning uchun $z_3$ ning oxirgi raqami aniq.'], qa: [] }),
    },
    {
      id: 'loss', phase: 'fw', net: { a: ALLN, L: 1, hl: { n: ['o', 'L'], c: 'fw' } },
      task: () => ['L = \\tfrac12\\,(\\hat y - y)^2'],
      tex: (N) => ['\\begin{aligned} L &= \\tfrac12\\,(\\hat y - y)^2\\\\ &= \\tfrac12\\,(' + N.a3 + ' - ' + N.y + ')^2\\\\ &= \\tfrac12\\cdot(' + N.u + ')^2 = ' + N.L + '\\end{aligned}'],
      ru: (N) => ({ title: 'Считаем ошибку',
        text: ['Сеть ответила $' + N.a3 + '$, а нужно $' + N.y + '$. Ошибка $L$ — одно число, которое обучение должно уменьшить. Прямой проход закончен: дальше идём от ошибки назад и выясняем, как каждый из девяти параметров на неё повлиял.'],
        qa: [['Почему разность возводят в квадрат и зачем множитель ½', ['Квадрат делает ошибку неотрицательной и штрафует большой промах сильнее маленького. Множитель $\\tfrac12$ нужен только для удобства: при дифференцировании двойка от квадрата сокращается с ним.']]] }),
      en: (N) => ({ title: 'Computing the loss',
        text: ['The network answered $' + N.a3 + '$, while $' + N.y + '$ is needed. The loss $L$ is one number that training has to make smaller. The forward pass is over: next we go from the loss backwards and find out how each of the nine parameters influenced it.'],
        qa: [['Why the difference is squared and why the factor ½', ['The square makes the loss non-negative and penalises a big miss more than a small one. The factor $\\tfrac12$ is there only for convenience: when we differentiate, the two from the square cancels with it.']]] }),
      uz: (N) => ({ title: 'Xatoni hisoblaymiz',
        text: ['Tarmoq $' + N.a3 + '$ deb javob berdi, $' + N.y + '$ esa kerak. $L$ xato — o‘qitish kamaytirishi kerak bo‘lgan bitta son. To‘g‘ri o‘tish tugadi: endi xatodan orqaga yurib, to‘qqizta parametrning har biri unga qanday ta’sir qilganini aniqlaymiz.'],
        qa: [['Nega ayirma kvadratga ko‘tariladi va ½ ko‘paytuvchi nima uchun', ['Kvadrat xatoni manfiy bo‘lmaydigan qiladi va katta adashishni kichigidan kuchliroq jazolaydi. $\\tfrac12$ ko‘paytuvchi faqat qulaylik uchun: differensiallashda kvadratdan chiqqan ikki u bilan qisqaradi.']]] }),
    },
    {
      id: 'delta3', phase: 'bw', net: { a: ALLN, d: ['o'], L: 1, hl: { n: ['o', 'L'], c: 'bw' } },
      task: () => ['\\delta_3 = \\dfrac{\\partial L}{\\partial z_3} = \\dfrac{\\partial L}{\\partial \\hat y}\\cdot\\dfrac{\\partial \\hat y}{\\partial z_3} = (\\hat y - y)\\cdot\\hat y\\,(1 - \\hat y)'],
      tex: (N) => ['\\begin{aligned} \\dfrac{\\partial L}{\\partial \\hat y} &= \\hat y - y = ' + N.a3 + ' - ' + N.y + ' = ' + N.u + '\\\\ \\dfrac{\\partial \\hat y}{\\partial z_3} &= \\hat y\\,(1 - \\hat y) = ' + N.a3 + '\\cdot ' + N.om3 + ' = ' + N.s3 + '\\\\ \\delta_3 &= ' + par(N.u) + '\\cdot ' + N.s3 + ' = ' + N.d3 + '\\end{aligned}'],
      qaTex: () => ({
        l1: '\\dfrac{\\partial L}{\\partial \\hat y} = \\dfrac{\\partial}{\\partial \\hat y}\\Bigl[\\tfrac12\\,(\\hat y - y)^2\\Bigr] = \\tfrac12\\cdot 2\\,(\\hat y - y)\\cdot 1 = \\hat y - y',
        l2: '\\dfrac{\\partial \\hat y}{\\partial z_3} = \\dfrac{d}{dz_3}\\Bigl[\\dfrac{1}{1 + e^{-z_3}}\\Bigr] = \\dfrac{e^{-z_3}}{(1 + e^{-z_3})^2} = \\dfrac{1}{1 + e^{-z_3}}\\cdot\\dfrac{e^{-z_3}}{1 + e^{-z_3}} = \\hat y\\,(1 - \\hat y)',
        om: '\\dfrac{e^{-z_3}}{1 + e^{-z_3}} = \\dfrac{1 + e^{-z_3}}{1 + e^{-z_3}} - \\dfrac{1}{1 + e^{-z_3}} = 1 - \\hat y',
      }),
      ru: (N, M, Q) => ({ title: 'Обратный проход: ошибка выходного нейрона δ₃',
        text: ['$\\delta_3$ — это производная ошибки по сумме $z_3$ выходного нейрона: как изменится $L$, если чуть сдвинуть $z_3$. Путь от $z_3$ до $L$ состоит из двух звеньев, $z_3 \\to \\hat y \\to L$, и по цепному правилу их производные перемножаются.', 'Знак минус означает: если $z_3$ увеличить, ошибка уменьшится.'],
        qa: [['Откуда ŷ − y', [{ tex: Q.l1 }, 'Степень 2 сносится вниз и сокращается с $\\tfrac12$. Производная скобки $\\hat y - y$ по $\\hat y$ равна 1, потому что $y$ — константа.']],
          ['Откуда ŷ(1 − ŷ): производная сигмоиды', [{ tex: Q.l2 }, 'Последний переход: вторая дробь равна $1 - \\hat y$.', { tex: Q.om }]],
          ['Зачем это произведение обозначают буквой δ', ['Путь от любого параметра выходного нейрона до ошибки проходит через $z_3$, а участок от $z_3$ до $L$ у всех общий. Его считают один раз, называют $\\delta_3$, и для каждого параметра остаётся одно умножение.']]] }),
      en: (N, M, Q) => ({ title: 'Backward pass: the error of the output neuron δ₃',
        text: ['$\\delta_3$ is the derivative of the loss with respect to the sum $z_3$ of the output neuron: how $L$ changes if $z_3$ is shifted a little. The path from $z_3$ to $L$ has two links, $z_3 \\to \\hat y \\to L$, and by the chain rule their derivatives are multiplied.', 'The minus sign means: if $z_3$ is increased, the loss decreases.'],
        qa: [['Where ŷ − y comes from', [{ tex: Q.l1 }, 'The power 2 comes down and cancels with $\\tfrac12$. The derivative of the bracket $\\hat y - y$ with respect to $\\hat y$ is 1, because $y$ is a constant.']],
          ['Where ŷ(1 − ŷ) comes from: the derivative of the sigmoid', [{ tex: Q.l2 }, 'The last step: the second fraction equals $1 - \\hat y$.', { tex: Q.om }]],
          ['Why this product gets the letter δ', ['The path from any parameter of the output neuron to the loss goes through $z_3$, and the part from $z_3$ to $L$ is common to all of them. It is computed once and called $\\delta_3$, and every parameter then needs one multiplication.']]] }),
      uz: (N, M, Q) => ({ title: 'Teskari o‘tish: chiqish neyronining xatosi δ₃',
        text: ['$\\delta_3$ — xatoning chiqish neyronining $z_3$ yig‘indisi bo‘yicha hosilasi: $z_3$ biroz siljitilsa, $L$ qanday o‘zgaradi. $z_3$ dan $L$ gacha yo‘l ikki bo‘g‘indan iborat, $z_3 \\to \\hat y \\to L$, va zanjir qoidasiga ko‘ra ularning hosilalari ko‘paytiriladi.', 'Minus ishorasi shuni bildiradi: $z_3$ oshirilsa, xato kamayadi.'],
        qa: [['ŷ − y qayerdan chiqadi', [{ tex: Q.l1 }, '2 daraja pastga tushadi va $\\tfrac12$ bilan qisqaradi. $\\hat y - y$ qavsning $\\hat y$ bo‘yicha hosilasi 1 ga teng, chunki $y$ — o‘zgarmas.']],
          ['ŷ(1 − ŷ) qayerdan chiqadi: sigmoida hosilasi', [{ tex: Q.l2 }, 'Oxirgi o‘tish: ikkinchi kasr $1 - \\hat y$ ga teng.', { tex: Q.om }]],
          ['Nega bu ko‘paytma δ harfi bilan belgilanadi', ['Chiqish neyronining istalgan parametridan xatogacha yo‘l $z_3$ orqali o‘tadi, $z_3$ dan $L$ gacha bo‘lgan qism esa hammasi uchun umumiy. U bir marta hisoblanadi, $\\delta_3$ deb ataladi va har bir parametr uchun bitta ko‘paytirish qoladi.']]] }),
    },
    {
      id: 'grad-out', phase: 'bw', net: { a: ALLN, d: ['o'], g: OUTP, L: 1, hl: { e: ['v1', 'v2'], n: ['o'], c: 'bw' } },
      task: () => ['\\dfrac{\\partial L}{\\partial v_1} = \\delta_3\\,a_1 \\qquad \\dfrac{\\partial L}{\\partial v_2} = \\delta_3\\,a_2 \\qquad \\dfrac{\\partial L}{\\partial b_3} = \\delta_3'],
      tex: (N) => ['\\begin{aligned} \\dfrac{\\partial L}{\\partial v_1} &= \\delta_3\\,a_1 = ' + par(N.d3) + '\\cdot ' + N.a1 + ' = ' + N.gv1 + '\\\\ \\dfrac{\\partial L}{\\partial v_2} &= \\delta_3\\,a_2 = ' + par(N.d3) + '\\cdot ' + N.a2 + ' = ' + N.gv2 + '\\\\ \\dfrac{\\partial L}{\\partial b_3} &= \\delta_3\\cdot 1 = ' + N.gb3 + '\\end{aligned}'],
      qaTex: (N) => ({
        path: 'v_1 \\;\\longrightarrow\\; z_3 \\;\\longrightarrow\\; \\hat y \\;\\longrightarrow\\; L',
        full: '\\dfrac{\\partial L}{\\partial v_1} = \\dfrac{\\partial L}{\\partial \\hat y}\\cdot\\dfrac{\\partial \\hat y}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial v_1}',
        l3: '\\dfrac{\\partial z_3}{\\partial v_1} = \\dfrac{\\partial}{\\partial v_1}\\bigl[v_1 a_1 + v_2 a_2 + b_3\\bigr] = a_1 + 0 + 0 = a_1 = ' + N.a1,
        num: '\\dfrac{\\partial L}{\\partial v_1} = (\\hat y - y)\\cdot\\hat y\\,(1 - \\hat y)\\cdot a_1 = ' + par(N.u) + '\\cdot ' + N.s3 + '\\cdot ' + N.a1 + ' = ' + N.gv1,
        short: '\\dfrac{\\partial L}{\\partial v_1} = \\underbrace{\\dfrac{\\partial L}{\\partial \\hat y}\\cdot\\dfrac{\\partial \\hat y}{\\partial z_3}}_{\\delta_3 \\,=\\, ' + N.d3 + '}\\cdot\\underbrace{\\dfrac{\\partial z_3}{\\partial v_1}}_{a_1 \\,=\\, ' + N.a1 + '} = ' + N.gv1,
        other: '\\dfrac{\\partial z_3}{\\partial v_2} = a_2 = ' + N.a2 + ' \\qquad \\dfrac{\\partial z_3}{\\partial b_3} = 1',
        l12: '\\dfrac{\\partial L}{\\partial \\hat y} = \\hat y - y = ' + N.u + ' \\qquad \\dfrac{\\partial \\hat y}{\\partial z_3} = \\hat y\\,(1 - \\hat y) = ' + N.s3,
        num23: '\\begin{aligned} \\dfrac{\\partial L}{\\partial v_2} &= ' + par(N.u) + '\\cdot ' + N.s3 + '\\cdot ' + N.a2 + ' = ' + N.gv2 + '\\\\ \\dfrac{\\partial L}{\\partial b_3} &= ' + par(N.u) + '\\cdot ' + N.s3 + '\\cdot 1 = ' + N.gb3 + '\\end{aligned}',
      }),
      ru: (N, M, Q) => ({ title: 'Градиенты выходного нейрона',
        text: ['Градиент по весу — это $\\delta_3$, умноженная на то, что стоит рядом с этим весом в сумме $z_3$: рядом с $v_1$ стоит $a_1$, рядом с $v_2$ — $a_2$. У сдвига $b_3$ этот множитель равен 1.'],
        qa: [['Без сокращения: все три звена цепного правила', ['Вес $v_1$ влияет на ошибку по цепочке из трёх звеньев:', { tex: Q.path }, 'Это обычная частная производная, по цепному правилу производные звеньев перемножаются:', { tex: Q.full }, 'Первые два звена найдены на шаге 5:', { tex: Q.l12 }, 'Третье звено — производная суммы $z_3$ по $v_1$. Слагаемые $v_2 a_2$ и $b_3$ от $v_1$ не зависят и дают ноль:', { tex: Q.l3 }, 'Перемножаем три звена:', { tex: Q.num }, 'Для $v_2$ и $b_3$ первые два звена те же, меняется только третье ($a_2$ и 1):', { tex: Q.num23 }]],
          ['С сокращением: δ₃ — уже посчитанный общий множитель', ['Первые два звена одинаковы для $v_1$, $v_2$ и $b_3$. Их произведение посчитано на шаге 5 и названо $\\delta_3$, поэтому остаётся одно умножение:', { tex: Q.short }, 'Для $v_2$ и $b_3$ меняется только третье звено:', { tex: Q.other }, 'Значит, $\\delta_3$ — не новая формула, а уже посчитанный общий множитель: первые два звена цепного правила. Остаётся умножить его на то, что стоит рядом с весом в сумме $z_3$.']],
          ['Почему слагаемые v₂a₂ и b₃ дают ноль', ['Дифференцируем по $v_1$, все остальные величины стоят на месте. В слагаемых $v_2 a_2$ и $b_3$ нет $v_1$, поэтому относительно $v_1$ это обычные числа, а производная числа равна нулю. Выход $a_1$ от $v_1$ тоже не зависит: он посчитан раньше, из входов и весов скрытого слоя.']]] }),
      en: (N, M, Q) => ({ title: 'Gradients of the output neuron',
        text: ['The gradient with respect to a weight is $\\delta_3$ times whatever stands next to that weight in the sum $z_3$: next to $v_1$ stands $a_1$, next to $v_2$ stands $a_2$. For the bias $b_3$ this factor is 1.'],
        qa: [['Without the shortcut: all three links of the chain rule', ['The weight $v_1$ influences the loss through a chain of three links:', { tex: Q.path }, 'It is an ordinary partial derivative; by the chain rule the derivatives of the links are multiplied:', { tex: Q.full }, 'The first two links were found in step 5:', { tex: Q.l12 }, 'The third link is the derivative of the sum $z_3$ with respect to $v_1$. The terms $v_2 a_2$ and $b_3$ do not depend on $v_1$ and give zero:', { tex: Q.l3 }, 'We multiply the three links:', { tex: Q.num }, 'For $v_2$ and $b_3$ the first two links are the same; only the third one changes ($a_2$ and 1):', { tex: Q.num23 }]],
          ['With the shortcut: δ₃ is a common factor that is already computed', ['The first two links are the same for $v_1$, $v_2$ and $b_3$. Their product was computed in step 5 and called $\\delta_3$, so one multiplication is left:', { tex: Q.short }, 'For $v_2$ and $b_3$ only the third link changes:', { tex: Q.other }, 'So $\\delta_3$ is not a new formula but a common factor that is already computed: the first two links of the chain rule. What is left is to multiply it by whatever stands next to the weight in the sum $z_3$.']],
          ['Why the terms v₂a₂ and b₃ give zero', ['We differentiate with respect to $v_1$; all the other quantities stay in place. The terms $v_2 a_2$ and $b_3$ contain no $v_1$, so with respect to $v_1$ they are ordinary numbers, and the derivative of a number is zero. The output $a_1$ does not depend on $v_1$ either: it was computed earlier, from the inputs and the weights of the hidden layer.']]] }),
      uz: (N, M, Q) => ({ title: 'Chiqish neyronining gradiyentlari',
        text: ['Vazn bo‘yicha gradiyent — $\\delta_3$ ning $z_3$ yig‘indida shu vazn yonida turgan narsaga ko‘paytmasi: $v_1$ yonida $a_1$, $v_2$ yonida $a_2$ turadi. $b_3$ siljish uchun bu ko‘paytuvchi 1 ga teng.'],
        qa: [['Qisqartirmasdan: zanjir qoidasining uchala bo‘g‘ini', ['$v_1$ vazn xatoga uch bo‘g‘inli zanjir orqali ta’sir qiladi:', { tex: Q.path }, 'Bu oddiy xususiy hosila; zanjir qoidasiga ko‘ra bo‘g‘inlarning hosilalari ko‘paytiriladi:', { tex: Q.full }, 'Birinchi ikki bo‘g‘in 5-qadamda topilgan:', { tex: Q.l12 }, 'Uchinchi bo‘g‘in — $z_3$ yig‘indining $v_1$ bo‘yicha hosilasi. $v_2 a_2$ va $b_3$ qo‘shiluvchilar $v_1$ ga bog‘liq emas va nol beradi:', { tex: Q.l3 }, 'Uch bo‘g‘inni ko‘paytiramiz:', { tex: Q.num }, '$v_2$ va $b_3$ uchun birinchi ikki bo‘g‘in o‘sha, faqat uchinchisi o‘zgaradi ($a_2$ va 1):', { tex: Q.num23 }]],
          ['Qisqartirib: δ₃ — allaqachon hisoblangan umumiy ko‘paytuvchi', ['Birinchi ikki bo‘g‘in $v_1$, $v_2$ va $b_3$ uchun bir xil. Ularning ko‘paytmasi 5-qadamda hisoblangan va $\\delta_3$ deb atalgan, shuning uchun bitta ko‘paytirish qoladi:', { tex: Q.short }, '$v_2$ va $b_3$ uchun faqat uchinchi bo‘g‘in o‘zgaradi:', { tex: Q.other }, 'Demak, $\\delta_3$ — yangi formula emas, balki allaqachon hisoblangan umumiy ko‘paytuvchi: zanjir qoidasining birinchi ikki bo‘g‘ini. Uni $z_3$ yig‘indida vazn yonida turgan narsaga ko‘paytirish qoladi.']],
          ['Nega v₂a₂ va b₃ qo‘shiluvchilar nol beradi', ['$v_1$ bo‘yicha differensiallaymiz, qolgan barcha kattaliklar joyida turadi. $v_2 a_2$ va $b_3$ qo‘shiluvchilarda $v_1$ yo‘q, shuning uchun $v_1$ ga nisbatan ular oddiy sonlar, sonning hosilasi esa nolga teng. $a_1$ chiqish ham $v_1$ ga bog‘liq emas: u oldinroq, kirishlar va yashirin qatlam vaznlaridan hisoblangan.']]] }),
    },
    {
      id: 'delta-hid', phase: 'bw', net: { a: ALLN, d: ALLN, g: OUTP, L: 1, hl: { e: ['v1', 'v2'], n: ALLN, c: 'bw' } },
      task: () => ['\\delta_1 = \\delta_3\\cdot v_1\\cdot a_1\\,(1 - a_1) \\qquad \\delta_2 = \\delta_3\\cdot v_2\\cdot a_2\\,(1 - a_2)'],
      tex: (N, w, M) => ['\\begin{aligned} a_1\\,(1 - a_1) &= ' + N.a1 + '\\cdot ' + N.om1 + ' = ' + N.s1 + '\\\\ \\delta_1 &= ' + par(N.d3) + '\\cdot ' + par(N.v1) + '\\cdot ' + N.s1 + ' = ' + N.d1 + '\\\\ a_2\\,(1 - a_2) &= ' + N.a2 + '\\cdot ' + N.om2 + ' = ' + N.s2 + '\\\\ \\delta_2 &= ' + par(N.d3) + '\\cdot ' + par(N.v2) + '\\cdot ' + N.s2 + ' = ' + N.F(M.d2, 4, true) + '\\end{aligned}'],
      qaTex: (N, w, M) => ({
        second: '\\begin{aligned} \\dfrac{\\partial z_3}{\\partial a_2} &= v_2 = ' + N.v2 + ' \\qquad \\dfrac{\\partial a_2}{\\partial z_2} = a_2\\,(1 - a_2) = ' + N.s2 + '\\\\ \\delta_2 &= \\delta_3\\cdot v_2\\cdot a_2\\,(1 - a_2) = ' + par(N.d3) + '\\cdot ' + par(N.v2) + '\\cdot ' + N.s2 + ' = ' + N.F(M.d2, 4, true) + '\\end{aligned}',
        path: 'z_1 \\;\\longrightarrow\\; a_1 \\;\\longrightarrow\\; z_3 \\;\\longrightarrow\\; \\hat y \\;\\longrightarrow\\; L',
        full: '\\delta_1 = \\dfrac{\\partial L}{\\partial z_1} = \\underbrace{\\dfrac{\\partial L}{\\partial \\hat y}\\cdot\\dfrac{\\partial \\hat y}{\\partial z_3}}_{\\delta_3}\\cdot\\dfrac{\\partial z_3}{\\partial a_1}\\cdot\\dfrac{\\partial a_1}{\\partial z_1}',
        num: '\\delta_1 = ' + par(N.u) + '\\cdot ' + N.s3 + '\\cdot ' + par(N.v1) + '\\cdot ' + N.s1 + ' = ' + N.d1,
        v: '\\dfrac{\\partial z_3}{\\partial a_1} = \\dfrac{\\partial}{\\partial a_1}\\bigl[v_1 a_1 + v_2 a_2 + b_3\\bigr] = v_1 + 0 + 0 = v_1 = ' + N.v1,
        s: '\\dfrac{\\partial a_1}{\\partial z_1} = \\dfrac{d}{dz_1}\\Bigl[\\dfrac{1}{1 + e^{-z_1}}\\Bigr] = a_1\\,(1 - a_1) = ' + N.a1 + '\\cdot ' + N.om1 + ' = ' + N.s1,
      }),
      ru: (N, M, Q) => ({ title: 'Ошибки скрытых нейронов δ₁ и δ₂',
        text: ['$\\delta_1$ и $\\delta_2$ — производные ошибки по суммам $z_1$ и $z_2$ скрытых нейронов. Ошибка выхода $\\delta_3$ возвращается назад по тому же ребру, по которому сигнал шёл вперёд, и умножается на его вес. Затем она проходит назад через сигмоиду скрытого нейрона и умножается на её производную $a\\,(1 - a)$.', 'В формулах стоят старые $v_1$ и $v_2$: прямой проход считался с ними.'],
        qa: [['Что такое δ₁ и зачем она нужна', ['$\\delta_1 = \\partial L/\\partial z_1$ — «ошибка» первого скрытого нейрона: как меняется $L$, если чуть изменить его сумму $z_1$. Она нужна, чтобы на шаге 8 получить градиенты по $w_{11}$, $w_{12}$ и $b_1$. Это то же цепное правило, что на шаге 6, только цепочка на одно звено длиннее.']],
          ['Без сокращения: четыре звена', ['Сумма $z_1$ влияет на ошибку по цепочке:', { tex: Q.path }, { tex: Q.full }, 'Первые два звена — это $\\delta_3$ из шага 5, остаются два новых. Все четыре числа вместе:', { tex: Q.num }]],
          ['Откуда v₁', [{ tex: Q.v }, 'Сравните с шагом 6: там ту же сумму $z_3$ дифференцировали по $v_1$ и получали $a_1$. Здесь дифференцируем по $a_1$, а коэффициент при нём — это $v_1$.']],
          ['Откуда a₁(1 − a₁)', ['Это производная сигмоиды — та же формула, что на шаге 5, только для скрытого нейрона:', { tex: Q.s }]],
          ['Второй нейрон: откуда δ₂ и почему она положительна', ['Всё то же, но путь идёт через $a_2$ и вес $v_2$:', { tex: Q.second }, 'У $\\delta_3$ знак минус, и вес $v_2 = ' + N.v2 + '$ тоже отрицательный: минус на минус даёт плюс. Смысл: если $z_2$ увеличить, выход $a_2$ вырастет, через отрицательный вес это уменьшит $z_3$, и ошибка увеличится.']]] }),
      en: (N, M, Q) => ({ title: 'The errors of the hidden neurons δ₁ and δ₂',
        text: ['$\\delta_1$ and $\\delta_2$ are the derivatives of the loss with respect to the sums $z_1$ and $z_2$ of the hidden neurons. The output error $\\delta_3$ travels back along the same edge the signal went forward on and is multiplied by its weight. Then it goes back through the sigmoid of the hidden neuron and is multiplied by its derivative $a\\,(1 - a)$.', 'The formulas use the old $v_1$ and $v_2$: the forward pass was computed with them.'],
        qa: [['What δ₁ is and why it is needed', ['$\\delta_1 = \\partial L/\\partial z_1$ is the “error” of the first hidden neuron: how $L$ changes if its sum $z_1$ is changed a little. It is needed to get the gradients with respect to $w_{11}$, $w_{12}$ and $b_1$ in step 8. It is the same chain rule as in step 6, only the chain is one link longer.']],
          ['Without the shortcut: four links', ['The sum $z_1$ influences the loss through the chain:', { tex: Q.path }, { tex: Q.full }, 'The first two links are $\\delta_3$ from step 5; two new ones are left. All four numbers together:', { tex: Q.num }]],
          ['Where v₁ comes from', [{ tex: Q.v }, 'Compare with step 6: there the same sum $z_3$ was differentiated with respect to $v_1$ and gave $a_1$. Here we differentiate with respect to $a_1$, and its coefficient is $v_1$.']],
          ['Where a₁(1 − a₁) comes from', ['It is the derivative of the sigmoid — the same formula as in step 5, only for a hidden neuron:', { tex: Q.s }]],
          ['The second neuron: where δ₂ comes from and why it is positive', ['Everything is the same, but the path goes through $a_2$ and the weight $v_2$:', { tex: Q.second }, '$\\delta_3$ has a minus sign, and the weight $v_2 = ' + N.v2 + '$ is negative too: minus times minus gives plus. The meaning: if $z_2$ is increased, the output $a_2$ grows, through the negative weight this lowers $z_3$, and the loss increases.']]] }),
      uz: (N, M, Q) => ({ title: 'Yashirin neyronlarning xatolari δ₁ va δ₂',
        text: ['$\\delta_1$ va $\\delta_2$ — xatoning yashirin neyronlarning $z_1$ va $z_2$ yig‘indilari bo‘yicha hosilalari. Chiqish xatosi $\\delta_3$ signal oldinga yurgan o‘sha qirra bo‘ylab orqaga qaytadi va uning vazniga ko‘paytiriladi. Keyin u yashirin neyronning sigmoidasi orqali orqaga o‘tadi va uning hosilasi $a\\,(1 - a)$ ga ko‘paytiriladi.', 'Formulalarda eski $v_1$ va $v_2$ turadi: to‘g‘ri o‘tish ular bilan hisoblangan.'],
        qa: [['δ₁ nima va u nima uchun kerak', ['$\\delta_1 = \\partial L/\\partial z_1$ — birinchi yashirin neyronning «xatosi»: uning $z_1$ yig‘indisi biroz o‘zgartirilsa, $L$ qanday o‘zgaradi. U 8-qadamda $w_{11}$, $w_{12}$ va $b_1$ bo‘yicha gradiyentlarni olish uchun kerak. Bu 6-qadamdagi o‘sha zanjir qoidasi, faqat zanjir bir bo‘g‘inga uzunroq.']],
          ['Qisqartirmasdan: to‘rt bo‘g‘in', ['$z_1$ yig‘indi xatoga quyidagi zanjir orqali ta’sir qiladi:', { tex: Q.path }, { tex: Q.full }, 'Birinchi ikki bo‘g‘in — 5-qadamdagi $\\delta_3$, ikkita yangisi qoladi. To‘rtala son birga:', { tex: Q.num }]],
          ['v₁ qayerdan chiqadi', [{ tex: Q.v }, '6-qadam bilan solishtiring: u yerda o‘sha $z_3$ yig‘indi $v_1$ bo‘yicha differensiallangan va $a_1$ chiqqan edi. Bu yerda $a_1$ bo‘yicha differensiallaymiz, uning koeffitsiyenti esa $v_1$.']],
          ['a₁(1 − a₁) qayerdan chiqadi', ['Bu sigmoida hosilasi — 5-qadamdagi o‘sha formula, faqat yashirin neyron uchun:', { tex: Q.s }]],
          ['Ikkinchi neyron: δ₂ qayerdan chiqadi va nega u musbat', ['Hammasi o‘sha, lekin yo‘l $a_2$ va $v_2$ vazn orqali o‘tadi:', { tex: Q.second }, '$\\delta_3$ ning ishorasi minus, $v_2 = ' + N.v2 + '$ vazn ham manfiy: minus minusga ko‘paytirilsa plyus chiqadi. Ma’nosi: $z_2$ oshirilsa, $a_2$ chiqish o‘sadi, manfiy vazn orqali bu $z_3$ ni kamaytiradi va xato ortadi.']]] }),
    },
    {
      id: 'grad-hid', phase: 'bw', net: { a: ALLN, d: ALLN, g: PARAMS, L: 1, hl: { e: ALLW, n: HID, c: 'bw' } },
      task: () => ['\\dfrac{\\partial L}{\\partial w_{ij}} = \\delta_i\\,x_j \\qquad \\dfrac{\\partial L}{\\partial b_i} = \\delta_i'],
      tex: (N, w, M) => {
        const d2 = N.F(M.d2, 4);
        return ['\\begin{aligned} \\dfrac{\\partial L}{\\partial w_{11}} &= \\delta_1\\,x_1 = ' + par(N.d1) + '\\cdot ' + N.x1 + ' = ' + N.gw11 + ' & \\dfrac{\\partial L}{\\partial w_{21}} &= \\delta_2\\,x_1 = ' + par(d2) + '\\cdot ' + N.x1 + ' = ' + N.gw21 + '\\\\ \\dfrac{\\partial L}{\\partial w_{12}} &= \\delta_1\\,x_2 = ' + par(N.d1) + '\\cdot ' + N.x2 + ' = ' + N.gw12 + ' & \\dfrac{\\partial L}{\\partial w_{22}} &= \\delta_2\\,x_2 = ' + par(d2) + '\\cdot ' + N.x2 + ' = ' + N.gw22 + '\\\\ \\dfrac{\\partial L}{\\partial b_1} &= \\delta_1 = ' + N.gb1 + ' & \\dfrac{\\partial L}{\\partial b_2} &= \\delta_2 = ' + N.gb2 + '\\end{aligned}'];
      },
      round: ['gw22'],
      qaTex: (N) => ({
        chain: '\\dfrac{\\partial L}{\\partial w_{11}} = \\underbrace{\\dfrac{\\partial L}{\\partial \\hat y}\\cdot\\dfrac{\\partial \\hat y}{\\partial z_3}\\cdot\\dfrac{\\partial z_3}{\\partial a_1}\\cdot\\dfrac{\\partial a_1}{\\partial z_1}}_{\\delta_1}\\cdot\\dfrac{\\partial z_1}{\\partial w_{11}}',
        nums: '\\dfrac{\\partial L}{\\partial w_{11}} = ' + par(N.u) + '\\cdot ' + N.s3 + '\\cdot ' + par(N.v1) + '\\cdot ' + N.s1 + '\\cdot ' + N.x1 + ' = ' + N.gw11,
      }),
      ru: (N, M, Q) => ({ title: 'Градиенты скрытого слоя',
        text: ['Та же логика, что на шаге 6: ошибка нейрона, умноженная на то, что приходит по этому весу. Для скрытого слоя это входы $x_1$ и $x_2$. Теперь известны все девять градиентов.'],
        qa: [['Вся цепочка до w₁₁ одной строкой', ['От веса $w_{11}$ до ошибки пять звеньев. Четыре из них уже собраны в $\\delta_1$, пятое — производная суммы $z_1$ по $w_{11}$, она равна $x_1$:', { tex: Q.chain }, { tex: Q.nums }]]] }),
      en: (N, M, Q) => ({ title: 'Gradients of the hidden layer',
        text: ['The same logic as in step 6: the error of the neuron times whatever arrives along this weight. For the hidden layer these are the inputs $x_1$ and $x_2$. Now all nine gradients are known.'],
        qa: [['The whole chain to w₁₁ in one line', ['There are five links from the weight $w_{11}$ to the loss. Four of them are already collected in $\\delta_1$; the fifth is the derivative of the sum $z_1$ with respect to $w_{11}$, which equals $x_1$:', { tex: Q.chain }, { tex: Q.nums }]]] }),
      uz: (N, M, Q) => ({ title: 'Yashirin qatlam gradiyentlari',
        text: ['6-qadamdagi o‘sha mantiq: neyron xatosining shu vazn bo‘ylab keladigan narsaga ko‘paytmasi. Yashirin qatlam uchun bular $x_1$ va $x_2$ kirishlar. Endi to‘qqizta gradiyentning hammasi ma’lum.'],
        qa: [['w₁₁ gacha butun zanjir bitta qatorda', ['$w_{11}$ vazndan xatogacha besh bo‘g‘in bor. Ularning to‘rttasi allaqachon $\\delta_1$ ga yig‘ilgan, beshinchisi — $z_1$ yig‘indining $w_{11}$ bo‘yicha hosilasi, u $x_1$ ga teng:', { tex: Q.chain }, { tex: Q.nums }]]] }),
    },
    {
      id: 'update', phase: 'up', net: { a: ALLN, d: ALLN, g: PARAMS, n: PARAMS, L: 1, hl: { e: ALLE, n: ALLN, c: 'up' } },
      task: (N, w) => ["\\theta' = \\theta - \\eta\\,\\dfrac{\\partial L}{\\partial \\theta}", tx(w.each)],
      tex: (N, w, M) => ['\\begin{aligned} ' + ['v1', 'v2', 'b3', 'w11', 'w12', 'b1', 'w21', 'w22', 'b2'].map((k) => TN[k] + "' &= " + N[k] + ' - ' + N.eta + '\\cdot ' + par(N['g' + k]) + ' = ' + N[k] + (M.step[k] < 0 ? ' - ' : ' + ') + N.F(Math.abs(M.step[k])) + ' = ' + N['n' + k]).join('\\\\ ') + '\\end{aligned}'],
      round: ['nv1', 'nw21', 'nw22', 'nb2'],
      qaTex: (N, w, M) => {
        const ex = (k) => '\\begin{aligned} \\eta\\,\\dfrac{\\partial L}{\\partial ' + TN[k] + '} &= ' + N.eta + '\\cdot ' + par(N['g' + k]) + ' = ' + N['s' + k] + '\\\\ ' + TN[k] + "' &= " + N[k] + ' - ' + par(N['s' + k]) + (M.step[k] > 0 ? ' = ' + N[k] + ' + ' + N.F(M.step[k]) : '') + ' = ' + N['n' + k] + '\\end{aligned}';
        return {
          set: '\\theta \\in \\{\\,w_{11},\\ w_{12},\\ b_1,\\ w_{21},\\ w_{22},\\ b_2,\\ v_1,\\ v_2,\\ b_3\\,\\}',
          conc: "v_1' = v_1 - \\eta\\,\\dfrac{\\partial L}{\\partial v_1} \\qquad w_{21}' = w_{21} - \\eta\\,\\dfrac{\\partial L}{\\partial w_{21}}",
          ex1: ex('v1'),
          ex2: ex('w21'),
          table: "\\begin{array}{c|rrrr} & \\theta & \\dfrac{\\partial L}{\\partial \\theta} & \\eta\\,\\dfrac{\\partial L}{\\partial \\theta} & \\theta' \\\\[8pt] \\hline " + ['v1', 'v2', 'b3', 'w11', 'w12', 'b1', 'w21', 'w22', 'b2'].map((k) => TN[k] + ' & ' + N[k] + ' & ' + N['g' + k] + ' & ' + N['s' + k] + ' & ' + N['n' + k]).join(' \\\\ ') + '\\end{array}',
        };
      },
      ru: (N, M, Q) => ({ title: 'Обновление: новые значения параметров',
        text: ['$\\theta$ (тета) — не новая величина, а общее имя для любого из девяти параметров: правило одно, и его не пишут девять раз. Штрих означает «после обновления», это не производная.', 'Каждый параметр сдвигается против своего градиента: градиент отрицательный — параметр растёт, положительный — уменьшается.'],
        qa: [['Что такое θ', ['Правило обновления одинаково для всех весов и сдвигов. Чтобы не писать его девять раз, пишут один раз с буквой-заменителем $\\theta$:', { tex: Q.set }, "В правиле $\\theta$ — старое значение параметра, $\\theta'$ — новое, $\\eta$ — шаг обучения, $\\partial L/\\partial\\theta$ — градиент ошибки по этому параметру (он найден на шагах 6 и 8). Подставляя вместо $\\theta$ конкретный параметр, получаем конкретную формулу:", { tex: Q.conc }]],
          ['Два примера: градиент отрицательный и положительный', ['У $v_1$ градиент отрицательный, поэтому вес растёт:', { tex: Q.ex1 }, 'У $w_{21}$ градиент положительный, поэтому вес уменьшается:', { tex: Q.ex2 }]],
          ['Все девять параметров одной таблицей', [{ tex: Q.table }, 'Столбцы: старое значение, градиент, произведение $\\eta\\cdot\\partial L/\\partial\\theta$ и новое значение. Последний столбец равен первому минус третий.']],
          ['Почему в правиле минус', ['Градиент показывает, как меняется ошибка, если параметр чуть увеличить. Если градиент положительный, рост параметра увеличивает ошибку, и параметр надо уменьшать; если отрицательный — наоборот. В обоих случаях идём против знака градиента. Это и есть градиентный спуск.']],
          ['Зачем нужна η', ['Градиент задаёт направление и крутизну, а шаг обучения $\\eta$ — длину шага:', { tex: '\\Delta\\theta = -\\eta\\,\\dfrac{\\partial L}{\\partial \\theta}' }, 'При слишком большой $\\eta$ можно перескочить минимум, при слишком маленькой обучение идёт медленно.']],
          ['Можно ли обновлять вес сразу, как нашли его градиент', ['Нет. $\\delta_1$ и $\\delta_2$ считаются со старыми $v_1$ и $v_2$ (шаг 7). Если обновить $v_1$ раньше, обратный проход смешает старую и новую сеть. Поэтому сначала все девять градиентов, потом все обновления разом.']],
          ['То же одной строкой: вектор параметров', ['Если собрать все параметры в один вектор $\\boldsymbol\\theta$, а все градиенты — в вектор $\\nabla L$, девять строк превращаются в одну:', { tex: "\\boldsymbol\\theta' = \\boldsymbol\\theta - \\eta\\,\\nabla L" }]]] }),
      en: (N, M, Q) => ({ title: 'Update: the new values of the parameters',
        text: ['$\\theta$ (theta) is not a new quantity but a common name for any of the nine parameters: the rule is the same, so it is not written nine times. The prime means “after the update”; it is not a derivative.', 'Every parameter moves against its gradient: a negative gradient makes the parameter grow, a positive one makes it decrease.'],
        qa: [['What θ is', ['The update rule is the same for all the weights and biases. So as not to write it nine times, it is written once with the placeholder letter $\\theta$:', { tex: Q.set }, "In the rule $\\theta$ is the old value of the parameter, $\\theta'$ is the new one, $\\eta$ is the learning rate, and $\\partial L/\\partial\\theta$ is the gradient of the loss with respect to this parameter (found in steps 6 and 8). Putting a particular parameter in place of $\\theta$ gives a particular formula:", { tex: Q.conc }]],
          ['Two examples: a negative and a positive gradient', ['The gradient of $v_1$ is negative, so the weight grows:', { tex: Q.ex1 }, 'The gradient of $w_{21}$ is positive, so the weight decreases:', { tex: Q.ex2 }]],
          ['All nine parameters in one table', [{ tex: Q.table }, 'The columns: the old value, the gradient, the product $\\eta\\cdot\\partial L/\\partial\\theta$ and the new value. The last column equals the first one minus the third.']],
          ['Why the rule has a minus', ['The gradient shows how the loss changes if the parameter is increased a little. If the gradient is positive, growth of the parameter increases the loss, so the parameter has to decrease; if it is negative, the other way round. In both cases we go against the sign of the gradient. This is gradient descent.']],
          ['What η is for', ['The gradient gives the direction and the steepness, and the learning rate $\\eta$ gives the length of the step:', { tex: '\\Delta\\theta = -\\eta\\,\\dfrac{\\partial L}{\\partial \\theta}' }, 'With $\\eta$ too large the minimum can be overshot; with $\\eta$ too small training is slow.']],
          ['Can a weight be updated as soon as its gradient is found', ['No. $\\delta_1$ and $\\delta_2$ are computed with the old $v_1$ and $v_2$ (step 7). Updating $v_1$ earlier would make the backward pass mix the old and the new network. So first all nine gradients, then all the updates at once.']],
          ['The same in one line: the vector of parameters', ['If all the parameters are collected into one vector $\\boldsymbol\\theta$ and all the gradients into the vector $\\nabla L$, the nine lines become one:', { tex: "\\boldsymbol\\theta' = \\boldsymbol\\theta - \\eta\\,\\nabla L" }]]] }),
      uz: (N, M, Q) => ({ title: 'Yangilash: parametrlarning yangi qiymatlari',
        text: ['$\\theta$ (teta) — yangi kattalik emas, balki to‘qqizta parametrning istalganining umumiy nomi: qoida bitta, uni to‘qqiz marta yozishmaydi. Shtrix «yangilashdan keyin» degani, bu hosila emas.', 'Har bir parametr o‘z gradiyentiga qarshi siljiydi: gradiyent manfiy bo‘lsa — parametr o‘sadi, musbat bo‘lsa — kamayadi.'],
        qa: [['θ nima', ['Yangilash qoidasi barcha vaznlar va siljishlar uchun bir xil. Uni to‘qqiz marta yozmaslik uchun $\\theta$ o‘rinbosar harfi bilan bir marta yoziladi:', { tex: Q.set }, "Qoidada $\\theta$ — parametrning eski qiymati, $\\theta'$ — yangisi, $\\eta$ — o‘qitish qadami, $\\partial L/\\partial\\theta$ — xatoning shu parametr bo‘yicha gradiyenti (u 6- va 8-qadamlarda topilgan). $\\theta$ o‘rniga aniq parametrni qo‘ysak, aniq formula chiqadi:", { tex: Q.conc }]],
          ['Ikki misol: gradiyent manfiy va musbat', ['$v_1$ ning gradiyenti manfiy, shuning uchun vazn o‘sadi:', { tex: Q.ex1 }, '$w_{21}$ ning gradiyenti musbat, shuning uchun vazn kamayadi:', { tex: Q.ex2 }]],
          ['Barcha to‘qqizta parametr bitta jadvalda', [{ tex: Q.table }, 'Ustunlar: eski qiymat, gradiyent, $\\eta\\cdot\\partial L/\\partial\\theta$ ko‘paytma va yangi qiymat. Oxirgi ustun birinchisidan uchinchisini ayirganga teng.']],
          ['Nega qoidada minus bor', ['Gradiyent parametr biroz oshirilsa, xato qanday o‘zgarishini ko‘rsatadi. Gradiyent musbat bo‘lsa, parametrning o‘sishi xatoni oshiradi va parametrni kamaytirish kerak; manfiy bo‘lsa — aksincha. Ikkala holda ham gradiyent ishorasiga qarshi yuramiz. Gradiyent tushishi aynan shu.']],
          ['η nima uchun kerak', ['Gradiyent yo‘nalish va tiklikni beradi, $\\eta$ o‘qitish qadami esa qadam uzunligini:', { tex: '\\Delta\\theta = -\\eta\\,\\dfrac{\\partial L}{\\partial \\theta}' }, '$\\eta$ juda katta bo‘lsa, minimumdan sakrab o‘tib ketish mumkin, juda kichik bo‘lsa, o‘qitish sekin boradi.']],
          ['Vaznni gradiyenti topilishi bilanoq yangilash mumkinmi', ['Yo‘q. $\\delta_1$ va $\\delta_2$ eski $v_1$ va $v_2$ bilan hisoblanadi (7-qadam). $v_1$ ni oldinroq yangilasak, teskari o‘tish eski va yangi tarmoqni aralashtirib yuboradi. Shuning uchun avval to‘qqizta gradiyentning hammasi, keyin barcha yangilashlar birdaniga.']],
          ['Xuddi shu bitta qatorda: parametrlar vektori', ['Barcha parametrlarni bitta $\\boldsymbol\\theta$ vektorga, barcha gradiyentlarni esa $\\nabla L$ vektorga yig‘sak, to‘qqiz qator bittaga aylanadi:', { tex: "\\boldsymbol\\theta' = \\boldsymbol\\theta - \\eta\\,\\nabla L" }]]] }),
    },
    {
      id: 'recheck', phase: 'check', net: { re: true, n: PARAMS, L: 2, hl: { e: ALLE, n: ALLN, c: 're' } },
      task: () => ["z_1',\\; a_1',\\; z_2',\\; a_2',\\; z_3',\\; \\hat y',\\; L' \\qquad L' < L\\;?"],
      tex: (N, w, M) => [
        "\\begin{aligned} z_1' &= " + par(N.nw11) + '\\cdot ' + N.x1 + ' + ' + par(N.nw12) + '\\cdot ' + N.x2 + ' + ' + par(N.nb1) + ' = ' + N.z1n + " && a_1' = " + N.a1n + "\\\\ z_2' &= " + par(N.nw21) + '\\cdot ' + N.x1 + ' + ' + par(N.nw22) + '\\cdot ' + N.x2 + ' + ' + par(N.nb2) + ' = ' + N.z2n + " && a_2' = " + N.a2n + "\\\\ z_3' &= " + par(N.nv1) + '\\cdot ' + N.a1n + ' + ' + par(N.nv2) + '\\cdot ' + N.a2n + ' + ' + par(N.nb3) + ' = ' + N.z3n + " && \\hat y' = " + N.a3n + '\\end{aligned}',
        "L' = \\tfrac12\\,(" + N.a3n + ' - ' + N.y + ')^2 = \\tfrac12\\cdot ' + N.un2 + ' = ' + N.Ln,
        "L' = " + N.Ln + ' \\;<\\; L = ' + N.L,
      ],
      round: ['z3n'],
      qaTex: (N, w, M) => ({ pred: '\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2 = -' + N.eta + '\\cdot ' + N.F(M.gn2, 5) + ' = ' + N.F(M.dLpred) + ' \\qquad ' + '\\Delta L = ' + N.Ln + ' - ' + N.L + ' = ' + N.F(r4(M.Ln) - r4(M.L)) }),
      ru: (N, M, Q) => ({ title: 'Проверка: прямой проход с новыми весами',
        text: ['Ошибка упала с $' + N.L + '$ до $' + N.Ln + '$, ответ сети сдвинулся с $' + N.a3 + '$ к $' + N.a3n + '$, то есть ближе к $' + N.y + '$. Один шаг градиентного спуска сработал. Обучение сети — это повторение этих десяти шагов много раз.'],
        qa: [['Можно ли предсказать новую ошибку заранее', ['Да, приближённо: если сдвинуть все параметры на $-\\eta\\nabla L$, ошибка изменится примерно на $-\\eta$, умноженное на сумму квадратов всех девяти градиентов.', { tex: Q.pred }, 'Прогноз немного разошёлся с проверкой, потому что формула линейная, а шаг $\\eta = ' + N.eta + '$ не бесконечно мал. Если бы ошибка выросла, это значило бы, что шаг слишком велик.']]] }),
      en: (N, M, Q) => ({ title: 'Check: a forward pass with the new weights',
        text: ['The loss fell from $' + N.L + '$ to $' + N.Ln + '$, the answer of the network moved from $' + N.a3 + '$ to $' + N.a3n + '$, that is, closer to $' + N.y + '$. One step of gradient descent worked. Training a network is repeating these ten steps many times.'],
        qa: [['Can the new loss be predicted in advance', ['Yes, approximately: if all the parameters are shifted by $-\\eta\\nabla L$, the loss changes by about $-\\eta$ times the sum of the squares of all nine gradients.', { tex: Q.pred }, 'The forecast differs slightly from the check because the formula is linear and the step $\\eta = ' + N.eta + '$ is not infinitely small. If the loss had grown, it would mean the step was too big.']]] }),
      uz: (N, M, Q) => ({ title: 'Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish',
        text: ['Xato $' + N.L + '$ dan $' + N.Ln + '$ gacha kamaydi, tarmoq javobi $' + N.a3 + '$ dan $' + N.a3n + '$ ga, ya’ni $' + N.y + '$ ga yaqinroq siljidi. Gradiyent tushishining bitta qadami ishladi. Tarmoqni o‘qitish — shu o‘n qadamni ko‘p marta takrorlash.'],
        qa: [['Yangi xatoni oldindan aytish mumkinmi', ['Ha, taxminan: agar barcha parametrlarni $-\\eta\\nabla L$ ga siljitsak, xato taxminan $-\\eta$ ni to‘qqizta gradiyent kvadratlari yig‘indisiga ko‘paytirilganiga o‘zgaradi.', { tex: Q.pred }, 'Bashorat tekshiruvdan biroz farq qildi, chunki formula chiziqli, $\\eta = ' + N.eta + '$ qadam esa cheksiz kichik emas. Agar xato o‘sganda, bu qadam juda katta ekanini bildirardi.']]] }),
    },
  ];

  /* ================================ варианты ================================ */
  const VARIANTS = [
    {
      id: 's20', count: 20, net: NET221, bank: 'nn-sig-221-walk', steps: S20,
      about: L3('Подробный: каждое звено цепочки — отдельным шагом, под каждым шагом — ответы на частые вопросы.',
        'Detailed: every link of the chain is a separate step, and under every step there are answers to common questions.',
        'Batafsil: zanjirning har bir bo‘g‘ini — alohida qadam, har bir qadam ostida — ko‘p beriladigan savollarga javoblar.'),
    },
    {
      // skip — строки выкладок, которых в этом варианте нет (тест «как в тетради» их не сверяет)
      id: 's10', count: 10, net: NET10, bank: 'nn-sig-221-notebook', steps: S10, self: true, skip: ['u2'],
      about: L3('Сначала сам: у шага задание буквами, решение с числами открывается кнопкой. Другая сеть: $x = (1;\\ 2)$.',
        'Try first: each step gives the task in letters, the solution with numbers opens by a button. A different network: $x = (1, 2)$.',
        'Avval o‘zingiz: qadamda topshiriq harflar bilan, sonli yechim tugma bilan ochiladi. Boshqa tarmoq: $x = (1;\\ 2)$.'),
    },
  ];
  const variant = (id) => VARIANTS.find((v) => v.id === id) || VARIANTS[0];

  /** Шаги варианта на языке. */
  function build(id, lang = 'ru') {
    const V = variant(id);
    const M = model(V.net);
    const N = notes(M, lang);
    const w = W[lang] || W.ru;
    return V.steps.map((s, k) => {
      const Q = typeof s.qaTex === 'function' ? s.qaTex(N, w, M) : s.qaTex || {};
      const t = (s[lang] || s.ru)(N, M, Q);
      const text = t.text.slice();
      const notesR = roundNotes(s.round, M, lang);
      return { n: k + 1, of: V.steps.length, id: s.id, phase: s.phase, title: t.title, given: s.given ? s.given(N, w, M) : [], task: s.task ? s.task(N, w, M) : [], tex: s.tex(N, w, M), text, round: notesR, qa: t.qa.map(([q, a]) => ({ q, a })), net: s.net };
    });
  }

  /* ================================ схема сети ================================ */
  const NS = 'http://www.w3.org/2000/svg';
  const SV = (tag, attrs, text) => {
    const e = doc.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  };
  const SUB = { 1: '₁', 2: '₂', 3: '₃' };
  const sub = (s) => s.replace(/\d/g, (d) => SUB[d] || d);
  const EDGES = { w11: ['x1', 'h1'], w12: ['x2', 'h1'], w21: ['x1', 'h2'], w22: ['x2', 'h2'], v1: ['h1', 'o'], v2: ['h2', 'o'] };
  const BIAS = { h1: 'b1', h2: 'b2', o: 'b3' };
  const AOF = { h1: ['a1', 'd1', 1], h2: ['a2', 'd2', 2], o: ['a3', 'd3', 3] };
  /** Места на схеме 2–2–1: горизонтально (широко) и сверху вниз (узко). */
  const LAYOUT = {
    wide: {
      W: 700, H: 300, R: 40,
      node: { x1: [110, 95], x2: [110, 230], h1: [370, 95], h2: [370, 230], o: [600, 162] },
      name: { x1: [110, 44, 'middle'], x2: [110, 292, 'middle'], h1: [370, 44, 'middle'], h2: [370, 179, 'middle'], o: [600, 110, 'middle'] },
      bias: { h1: [370, 152, 'middle'], h2: [370, 287, 'middle'], o: [600, 220, 'middle'] },
      loss: [600, 250, 'middle'],
      edge: { w11: [0.5, 0, -10, 'middle'], w22: [0.5, 0, 20, 'middle'], w21: [0.27, 0, 4, 'middle'], w12: [0.27, 0, 4, 'middle'], v1: [0.5, -4, -16, 'middle'], v2: [0.5, -4, 28, 'middle'] },
    },
    tall: {
      W: 400, H: 490, R: 38, short: true,
      node: { x1: [120, 56], x2: [280, 56], h1: [120, 232], h2: [280, 232], o: [200, 402] },
      name: { x1: [74, 62, 'end'], x2: [326, 62, 'start'], h1: [74, 238, 'end'], h2: [326, 238, 'start'], o: [154, 408, 'end'] },
      bias: { h1: [120, 290, 'middle'], h2: [280, 290, 'middle'], o: [200, 462, 'middle'] },
      loss: [246, 408, 'start'],
      edge: { w11: [0.5, -6, 4, 'end'], w22: [0.5, 6, 4, 'start'], w21: [0.66, 6, 2, 'start'], w12: [0.3, 6, 0, 'start'], v1: [0.5, -8, 4, 'end'], v2: [0.5, 8, 4, 'start'] },
    },
  };
  /**
   * Схема на шаге st: {net, n, title}. o: {lang, width, M}. Подписи — уже посчитанное: a и δ у нейронов,
   * на рёбрах вес, градиент ∇ или новый вес; выделенные рёбра и нейроны — цветом фазы шага.
   */
  function netSvg(st, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const U = UI[lang] || UI.ru;
    const M = o.M || model();
    const net = st.net || {};
    const Lw = (o.width || 700) < 520 ? LAYOUT.tall : LAYOUT.wide;
    const has = (list, x) => (list || []).includes(x);
    const hl = net.hl || {};
    const svg = SV('svg', { class: 'nn-wk-net ph-' + (hl.c || 'none') + (Lw.short ? ' tall' : ''), viewBox: '0 0 ' + Lw.W + ' ' + Lw.H, role: 'img', 'aria-label': U.svg.aria(st.n || 1, st.title || '') });
    const t = (v, d = 4) => numTxt(v, d, lang);
    const val = (k) => (net.re || has(net.n, k) ? M.NW[k] : M.n[k]);
    // рёбра
    for (const [k, [a, b]] of Object.entries(EDGES)) {
      const [x1, y1] = Lw.node[a];
      const [x2, y2] = Lw.node[b];
      const on = has(hl.e, k);
      svg.append(SV('line', { class: 'nn-wk-e' + (on ? ' on' : ''), x1, y1, x2, y2 }));
    }
    for (const [k, [a, b]] of Object.entries(EDGES)) {
      const [x1, y1] = Lw.node[a];
      const [x2, y2] = Lw.node[b];
      const [f, dx, dy, anchor] = Lw.edge[k];
      const x = x1 + (x2 - x1) * f + dx;
      const y = y1 + (y2 - y1) * f + dy;
      let label;
      if (net.re || has(net.n, k)) label = sub(k) + ' = ' + t(M.NW[k]);
      else if (has(net.g, k)) label = '∇' + sub(k) + ' = ' + t(M.g[k]);
      else label = sub(k) + ' = ' + t(val(k), null);
      const cls = 'nn-wk-el' + (has(hl.e, k) ? ' on' : '') + (has(net.n, k) || net.re ? ' new' : has(net.g, k) ? ' grad' : '');
      svg.append(SV('text', { class: cls, x: Math.round(x), y: Math.round(y), 'text-anchor': anchor }, label));
    }
    // нейроны
    const R = Lw.R;
    for (const id of ['x1', 'x2', 'h1', 'h2', 'o']) {
      const [x, y] = Lw.node[id];
      const isIn = id[0] === 'x';
      let cls = 'nn-wk-n';
      const lines = [];
      if (isIn) {
        cls += ' in';
        lines.push(t(M.n[id], null));
      } else {
        const [ak, dk, i] = AOF[id];
        const known = net.re || has(net.a, id);
        const dl = !net.re && has(net.d, id);
        if (dl) cls += ' bw';
        else if (known) cls += net.re ? ' re' : ' fw';
        if (known) lines.push('a' + SUB[i] + ' = ' + t(net.re ? M.F2[ak] : M[ak]));
        if (dl) lines.push('δ' + SUB[i] + ' = ' + t(M[dk]));
        if (!lines.length) lines.push(id === 'o' ? 'ŷ' : sub(id));
      }
      if (has(hl.n, id)) cls += ' on';
      svg.append(SV('circle', { class: cls, cx: x, cy: y, r: R }));
      const tt = SV('text', { class: 'nn-wk-nv' + (lines.length > 1 ? ' two' : '') + (isIn ? ' big' : ''), x, y: lines.length > 1 ? y - 3 : y + 5, 'text-anchor': 'middle' });
      lines.forEach((s, j) => tt.append(SV('tspan', { x, dy: j ? 15 : 0 }, s)));
      svg.append(tt);
      const [nx, ny, na] = Lw.name[id];
      svg.append(SV('text', { class: 'nn-wk-name', x: nx, y: ny, 'text-anchor': na }, Lw.short ? (id === 'o' ? 'ŷ' : sub(id)) : isIn ? U.svg.in(SUB[id[1]]) : id === 'o' ? U.svg.out : U.svg.hid(SUB[id[1]])));
      if (BIAS[id]) {
        const bk = BIAS[id];
        const [bx, by, ba] = Lw.bias[id];
        let label;
        if (net.re || has(net.n, bk)) label = sub(bk) + ' = ' + t(M.NW[bk]);
        else if (has(net.g, bk)) label = '∇' + sub(bk) + ' = ' + t(M.g[bk]);
        else label = sub(bk) + ' = ' + t(M.n[bk], null);
        svg.append(SV('text', { class: 'nn-wk-el bias' + (has(net.n, bk) || net.re ? ' new' : has(net.g, bk) ? ' grad' : ''), x: bx, y: by, 'text-anchor': ba }, label));
      }
    }
    if (net.L) {
      const [lx, ly, la] = Lw.loss;
      const s = net.L === 2 ? 'L: ' + t(M.L) + ' → ' + t(M.Ln) : 'L = ' + t(M.L);
      svg.append(SV('text', { class: 'nn-wk-loss' + (has(hl.n, 'L') ? ' on' : ''), x: lx, y: ly, 'text-anchor': la }, s));
    }
    return svg;
  }

  /* ================================ вид на странице ================================ */
  const VIEWS = ['steps', 'all', 'book'];
  function mount(host, o = {}) {
    if (!host) return null;
    const lang = o.lang || MC.lang || 'ru';
    const U = UI[lang] || UI.ru;
    const pref = Object.assign({ v: VARIANTS[0].id, view: 'steps', step: 1, qa: false, open: {} }, MC.storage.get('nn-walk', {}) || {});
    if (!VIEWS.includes(pref.view)) pref.view = 'steps';
    if (!pref.open || typeof pref.open !== 'object' || Array.isArray(pref.open)) pref.open = {};
    const save = () => MC.storage.set('nn-walk', pref);
    let V = variant(pref.v);
    let steps = build(V.id, lang);
    let M = model(V.net);
    pref.step = Math.min(Math.max(1, pref.step | 0), steps.length);
    const icon = (n) => MC.ui.icon(n);
    // «сначала сам»: какие решения варианта открыты; закрытый шаг показывает схему предыдущего шага с выделением своего
    const openList = () => (Array.isArray(pref.open[V.id]) ? pref.open[V.id].filter((k) => Number.isInteger(k) && k >= 1 && k <= steps.length) : []);
    const isOpen = (s) => !V.self || openList().includes(s.n);
    const setOpen = (ns) => {
      pref.open[V.id] = [...new Set(ns)].sort((a, b) => a - b);
      save();
    };
    const figStep = (s) => {
      if (isOpen(s)) return s;
      const prev = s.n > 1 ? Object.assign({}, steps[s.n - 2].net) : { a: [] };
      prev.hl = (s.net || {}).hl;
      return Object.assign({}, s, { net: prev });
    };
    const rich = (tag, cls, text) => {
      const e = H(tag, cls ? { class: cls } : null, text);
      MC.math.render(e);
      return e;
    };
    const tex = (src) => {
      const d = H('div', { class: 'nn-eq nn-wk-eq' });
      MC.math.set(d, src, true);
      return d;
    };
    const seg = (label, keys, names, cur, on) => H('div', { class: 'nn-wk-ctl' }, H('span', { class: 'tr-label' }, label),
      H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': label }, keys.map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), 'data-k': k }, names[k]);
        b.addEventListener('click', () => on(k));
        return b;
      })));
    const box = H('div', { class: 'nn-wk', tabindex: '-1' });
    const bar = H('div', { class: 'nn-wk-bar' });
    const body = H('div', { class: 'nn-wk-body' });
    box.append(bar, body);
    host.replaceChildren(box);
    let width = host.clientWidth || 720;

    function head() {
      const tag = H('span', { class: 'nn-wk-count' }, icon('book'), U.count(V.count));
      const ctl = [];
      if (VARIANTS.length > 1) {
        const names = {};
        VARIANTS.forEach((x) => (names[x.id] = U.count(x.count)));
        ctl.push(seg(U.variant, VARIANTS.map((x) => x.id), names, V.id, (k) => {
          pref.v = k;
          pref.step = 1;
          V = variant(k);
          steps = build(V.id, lang);
          M = model(V.net);
          save();
          render();
        }));
      }
      ctl.push(seg(U.view, VIEWS, U.views, pref.view, (k) => {
        pref.view = k;
        save();
        render();
      }));
      const pr = MC.ui.button(U.print, { small: true, icon: 'download', onclick: printSheet });
      pr.classList.add('nn-wk-print-btn');
      const acts = [pr];
      if (V.self) {
        const all = openList().length === steps.length;
        acts.unshift(MC.ui.button(all ? U.hideAll : U.showAll, { small: true, icon: 'eye', onclick: () => {
          setOpen(all ? [] : steps.map((x) => x.n));
          render();
        } }));
      }
      if (V.bank && o.solve) acts.push(MC.ui.button(U.solve, { small: true, icon: 'arrow', onclick: () => o.solve(V.bank) }));
      const own = H('p', { class: 'nn-wk-own tr-note-small' }, U.own[0], ' ', H('a', { href: '#nn-solve' }, U.own[1]));
      bar.replaceChildren(...[H('div', { class: 'nn-wk-top' }, tag, rich('span', 'nn-wk-about', V.about[lang] || V.about.ru)), V.self ? H('p', { class: 'nn-wk-self tr-note-small' }, U.self) : null, own, H('div', { class: 'nn-wk-ctls' }, ctl, H('div', { class: 'nn-wk-acts' }, acts))].filter(Boolean));
    }

    function qaBlock(s, openAll) {
      if (!s.qa.length) return null;
      return H('div', { class: 'nn-wk-qa' }, H('p', { class: 'nn-wk-qh' }, U.qa), s.qa.map((x) => {
        const d = H('details', { class: 'nn-wk-q' });
        if (openAll) d.open = true;
        d.append(rich('summary', null, x.q), H('div', { class: 'nn-wk-qb' }, x.a.map((it) => (typeof it === 'string' ? rich('p', null, it) : tex(it.tex)))));
        return d;
      }));
    }
    function stepCard(s, opts = {}) {
      const out = [];
      out.push(H('h3', { class: 'nn-wk-h', id: opts.anchor ? 'walk-' + V.id + '-' + s.n : null },
        H('span', { class: 'nn-wk-num' }, U.of(s.n, s.of)), ' · ', H('span', null, s.title),
        opts.badge ? H('span', { class: 'nn-wk-ph ph-' + s.phase }, U.phase[s.phase]) : null));
      if (s.given.length) out.push(H('div', { class: 'nn-wk-math nn-wk-given' }, s.given.map(tex)));
      if (s.task.length && !opts.formulasOnly) out.push(H('div', { class: 'nn-wk-task' }, H('span', { class: 'nn-wk-th' }, U.taskH), H('div', { class: 'nn-wk-math' }, s.task.map(tex))));
      if (V.self && !opts.formulasOnly && !opts.forceOpen) {
        const on = isOpen(s);
        const b = MC.ui.button(on ? U.hide : U.show, { small: true, icon: 'eye', kind: on ? null : 'primary', onclick: () => {
          const cur = openList();
          setOpen(on ? cur.filter((k) => k !== s.n) : cur.concat([s.n]));
          render();
          const nb = box.querySelector('.nn-wk-reveal[data-n="' + s.n + '"]');
          if (nb) nb.focus({ preventScroll: true });
        } });
        b.classList.add('nn-wk-reveal');
        b.dataset.n = String(s.n);
        b.setAttribute('aria-expanded', String(on));
        out.push(H('div', { class: 'nn-wk-revbar' }, b));
        if (!on) return out;
      }
      out.push(H('div', { class: 'nn-wk-math' + (V.self && !opts.formulasOnly ? ' nn-wk-sol' : '') }, s.tex.map(tex)));
      if (!opts.formulasOnly) {
        s.text.forEach((p) => out.push(rich('p', 'nn-wk-p', p)));
        s.round.forEach((p) => out.push(H('div', { class: 'nn-wk-round' }, H('span', { class: 'nn-wk-rh' }, U.round), rich('p', null, p))));
        const q = qaBlock(s, opts.qaOpen);
        if (q) out.push(q);
      } else if (s.round.length && opts.roundInBook) {
        s.round.forEach((p) => out.push(rich('p', 'nn-wk-rn', U.round + ': ' + p)));
      }
      return out;
    }
    function ask(s) {
      if (!MC.assistant || !MC.assistant.ask) return null;
      const b = H('button', { type: 'button', class: 'tr-link nn-wk-ask' }, icon('chat'), U.ask);
      b.addEventListener('click', () => MC.assistant.ask(U.askText(s.n, s.of, s.title), { text: s.title, section: U.count(V.count), context: s.given.concat(s.task, s.tex).join('\n') + '\n' + s.text.join('\n'), kind: 'exercise' }));
      return b;
    }

    function viewSteps() {
      const s = steps[pref.step - 1];
      const go = (k) => {
        pref.step = Math.min(Math.max(1, k), steps.length);
        save();
        render();
        box.focus({ preventScroll: true });
      };
      const prev = MC.ui.button(U.prev, { small: true, icon: 'back', onclick: () => go(pref.step - 1) });
      const next = MC.ui.button(U.next, { small: true, kind: 'primary', onclick: () => go(pref.step + 1) });
      next.append(icon('arrow'));
      prev.disabled = pref.step === 1;
      next.disabled = pref.step === steps.length;
      const dots = H('div', { class: 'nn-wk-dots', role: 'group', 'aria-label': U.count(V.count) }, steps.map((x) => {
        const b = H('button', { type: 'button', class: 'nn-wk-dot ph-' + x.phase + (x.n === pref.step ? ' cur' : x.n < pref.step ? ' past' : ''), 'aria-label': U.dot(x.n, x.title), 'aria-current': x.n === pref.step ? 'step' : null, title: U.dot(x.n, x.title) });
        b.addEventListener('click', () => go(x.n));
        return b;
      }));
      const fig = H('div', { class: 'nn-wk-fig' }, netSvg(figStep(s), { lang, width, M }));
      const nav = H('div', { class: 'nn-wk-nav' }, H('div', { class: 'nn-wk-btns' }, prev, next), dots, H('span', { class: 'nn-wk-ph ph-' + s.phase }, U.phase[s.phase]));
      body.replaceChildren(fig, nav, H('div', { class: 'nn-wk-step' }, stepCard(s), H('p', { class: 'nn-wk-keys tr-note-small' }, U.keys, ' ', ask(s))));
    }
    function viewAll() {
      const allOpen = !!pref.qa;
      const tog = H('button', { type: 'button', class: 'tr-link nn-wk-qtog' }, icon(allOpen ? 'up' : 'down'), allOpen ? U.qaNone : U.qaAll);
      tog.addEventListener('click', () => {
        pref.qa = !pref.qa;
        save();
        render();
      });
      body.replaceChildren(H('div', { class: 'nn-wk-allbar' }, tog), ...steps.map((s) => H('article', { class: 'nn-wk-art' },
        H('div', { class: 'nn-wk-fig small' }, netSvg(figStep(s), { lang, width: Math.min(width, 700), M })), stepCard(s, { badge: true, qaOpen: allOpen, anchor: true }))));
    }
    function summaryTable() {
      const name = { w11: 'w_{11}', w12: 'w_{12}', b1: 'b_1', w21: 'w_{21}', w22: 'w_{22}', b2: 'b_2', v1: 'v_1', v2: 'v_2', b3: 'b_3' };
      const f = (v, d) => numTex(v, d, lang);
      const head = H('tr', null, U.th.map((h) => rich('th', null, h)));
      const rows = ['v1', 'v2', 'b3', 'w11', 'w12', 'b1', 'w21', 'w22', 'b2'].map((k) => H('tr', null,
        rich('td', null, '$' + name[k] + '$'), rich('td', null, '$' + f(M.n[k], null) + '$'), rich('td', null, '$' + f(M.g[k], 4) + '$'), rich('td', null, '$' + f(M.NW[k], 4) + '$')));
      return H('div', { class: 'nn-wk-sum' }, H('h3', { class: 'nn-wk-h' }, U.table), H('div', { class: 'table-wrap' }, H('table', { class: 'data nn-wk-tbl' }, H('thead', null, head), H('tbody', null, rows))),
        rich('p', 'nn-wk-p', U.lossLine(f(M.L, 4), f(M.Ln, 4))));
    }
    function viewBook() {
      const first = { n: 1, title: U.netGiven, net: { a: [] } };
      const last = { n: steps.length, title: U.netDone, net: { re: true, n: PARAMS, L: 2 } };
      body.replaceChildren(rich('p', 'nn-wk-note tr-note-small', U.bookNote),
        H('div', { class: 'nn-wk-fig small' }, netSvg(first, { lang, width: Math.min(width, 700), M })),
        H('ol', { class: 'nn-wk-book' }, steps.map((s) => H('li', { class: 'nn-wk-bi' }, stepCard(s, { formulasOnly: true, roundInBook: true })))),
        summaryTable(),
        H('div', { class: 'nn-wk-fig small' }, netSvg(last, { lang, width: Math.min(width, 700), M })));
    }
    function render() {
      head();
      box.dataset.view = pref.view;
      if (pref.view === 'all') viewAll();
      else if (pref.view === 'book') viewBook();
      else viewSteps();
    }

    /** Печать: лист A4 — шапка, схема условия, все шаги (формулы, пояснения, по выбору — ответы), итоговая таблица. */
    function printSheet() {
      const old = doc.querySelector('.nn-wk-sheet');
      if (old) old.remove();
      const keepTheme = doc.documentElement.getAttribute('data-theme');
      const book = pref.view === 'book';
      const sheet = H('div', { class: 'nn-wk-sheet', 'aria-hidden': 'true' },
        H('header', { class: 'nn-wk-ph-head' }, H('div', null, H('strong', null, U.printTitle), H('span', null, U.printSub(V.count))),
          H('div', { class: 'nn-wk-who' }, H('span', null, U.name + ': ____________________'), H('span', null, U.date + ': ____________'))),
        H('div', { class: 'nn-wk-fig small' }, netSvg({ n: 1, title: U.netGiven, net: { a: [] } }, { lang, width: 700, M })),
        steps.map((s) => H('section', { class: 'nn-wk-pr-step' }, stepCard(s, { badge: true, formulasOnly: book, roundInBook: book, qaOpen: !book && !!pref.qa, forceOpen: true }))),
        summaryTable());
      if (!book && !pref.qa) sheet.querySelectorAll('.nn-wk-qa').forEach((q) => q.remove());
      doc.body.appendChild(sheet);
      doc.documentElement.classList.add('nn-wk-printing');
      doc.documentElement.setAttribute('data-theme', 'light');
      const done = () => {
        doc.documentElement.classList.remove('nn-wk-printing');
        if (keepTheme) doc.documentElement.setAttribute('data-theme', keepTheme);
        else doc.documentElement.removeAttribute('data-theme');
        sheet.remove();
        root.removeEventListener('afterprint', done);
      };
      root.addEventListener('afterprint', done);
      root.print();
    }

    box.addEventListener('keydown', (e) => {
      if (pref.view !== 'steps' || e.altKey || e.ctrlKey || e.metaKey) return;
      const tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      const k = { ArrowLeft: pref.step - 1, ArrowRight: pref.step + 1, Home: 1, End: steps.length }[e.key];
      if (k == null) return;
      e.preventDefault();
      const nk = Math.min(Math.max(1, k), steps.length);
      if (nk === pref.step) return;
      pref.step = nk;
      save();
      render();
      box.focus({ preventScroll: true });
    });
    if (root.ResizeObserver) {
      let last = width < 520;
      new root.ResizeObserver(() => {
        const w = host.clientWidth || width;
        const narrow = w < 520;
        width = w;
        if (narrow !== last) {
          last = narrow;
          render();
        }
      }).observe(host);
    }
    render();
    return { el: box, render, go: (k) => { pref.step = k; render(); } };
  }

  /** Вид на странице тренажёра: раздел с <div id="nn-walk">; «Решать эту сеть» — ссылка #share= с задачей набора. */
  function autoMount() {
    const host = doc && doc.getElementById('nn-walk');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    const lang = MC.lang || 'ru';
    const G = MC.nnTrainer && MC.nnTrainer._pure;
    const solve = G && G.encodeShare ? (key) => {
      const p = G.bankProblems(lang).find((x) => x.key === key);
      if (p) root.location.hash = 'share=' + G.encodeShare([p], 'train');
    } : null;
    mount(host, { lang, solve });
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);

  MC.nnWalk = { VARIANTS, NET221, NET10, PARAMS, ROUND, r4h, UI, W, model, build, variant, netSvg, mount, numTex, numTxt, forward };
})(typeof window !== 'undefined' ? window : globalThis);
