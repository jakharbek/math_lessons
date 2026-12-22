/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Разбор элемента сети» (MC.nnInspect): чистые данные без DOM, работают в Node.
 *
 * Щелчок по рисунку сети выбирает элемент sel, details(p, t, sel, lang, K) отдаёт всё о нём на шаге обучения t:
 *   {type: 'input'}            — входной слой: вектор x, масштаб входов, чувствительность потерь ∂L/∂x = (W^{[1]})ᵀδ^{[1]};
 *   {type: 'layer', l}         — скрытый (l < L) или выходной (l = L) слой: форма и число параметров, прямой проход
 *                                матрицами, состояние нейронов, обратный проход (δ, ∂L/∂W = δ aᵀ, нормы), обновление;
 *                                у выходного — ещё сравнение ŷ с y и смысл выхода (регрессия, вероятность, классы);
 *   {type: 'neuron', l, i}     — нейрон: сумма z по слагаемым и их доли, активация, φ′, состояние (активен, «мёртв»,
 *                                насыщен), ошибка δ (у скрытого — по всем выходящим связям), градиенты и новые веса;
 *   {type: 'loss'}             — функция потерь: формула, значение по слагаемым, ∂L/∂ŷ, почему δ^{[L]} = ŷ − y,
 *                                потери после шага и предсказание первого порядка ΔL ≈ −η‖∇L‖²;
 *   {type: 'act', l}           — функция активации слоя: φ и φ′, свойства, график с точками нейронов, таблица;
 *   {type: 'edge', l, i, j}    — связь w_{ij}: что соединяет, вклад в z, градиент, обновление.
 * Ответ: {kicker, title, chips: [[подпись, TeX]], sections: [{id, h, steps: [ключи шагов ленты], lines}]}; строка lines —
 * {tex} (выключная формула), {text} (текст со вставками $…$), {table: {head, rows}} (ячейки — текст со вставками $…$), {plot} (график
 * активации) или {note} (вывод-предупреждение). Раздел со steps показывается, когда эти шаги решены (иначе — закрыт).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});

  const TXT = {
    ru: {
      kind: { input: 'Входной слой', hidden: 'Скрытый слой', output: 'Выходной слой', neuron: 'Нейрон', loss: 'Функция потерь', act: 'Функция активации', edge: 'Связь (вес)' },
      layerN: (l) => 'слой ' + l, neuronN: (l, i) => 'слой ' + l + ', нейрон ' + i, edgeN: (l, i, j) => 'слой ' + l + ': вход ' + j + ' → нейрон ' + i,
      chip: { dim: 'размер', params: 'параметров', act: 'активация', value: 'значение', loss: 'потери', step: 'шаг обучения', inputs: 'входов', outputs: 'выходов' },
      sec: {
        what: 'Что это', shape: 'Устройство', scale: 'Масштаб входов', sens: 'Чувствительность потерь к входам', fw: 'Прямой проход',
        state: 'Состояние нейронов', contrib: 'Из чего складывается $z$', out: 'Выход сети против ответа', bw: 'Обратный проход',
        grad: 'Градиенты', up: 'Обновление', def: 'Определение', value: 'Значение потерь', dloss: 'Производная потерь по выходу',
        why: 'Почему $\\boldsymbol\\delta^{[L]}$ так прост', after: 'После шага обучения', plot: 'График', table: 'В нейронах этого слоя',
        props: 'Свойства', role: 'Роль в обратном проходе',
      },
      inputWhat: (n) => 'Входной слой ничего не вычисляет: он передаёт числа примера дальше, $\\mathbf a^{[0]} = \\mathbf x \\in \\mathbb R^{' + n + '}$. У него нет весов и активации, и обучение его не меняет.',
      inputCols: 'Каждый вход $x_j$ умножается на столбец $j$ матрицы $W^{[1]}$: вход $j$ влияет на все нейроны первого слоя.',
      scaleBig: (m) => 'Входы не нормированы: $\\max|x_j| = ' + m + '$. Градиенты весов первого слоя пропорциональны входам ($\\partial L/\\partial w_{ij} = \\delta_i x_j$), поэтому они огромны и шаг $\\eta$ приходится брать крошечным. Обычно входы приводят к масштабу 1: $x\' = (x - \\mu)/\\sigma$.',
      scaleOk: 'Входы порядка единицы — градиенты весов первого слоя не раздуваются из-за масштаба.',
      sensText: 'Тот же обратный проход даёт и производную потерь по входам (веса не меняются, но так видно, какой вход сильнее влияет на ошибку):',
      layerWhat: (l, n, m, hidden) => (hidden ? 'Скрытый слой ' : 'Выходной слой ') + l + ': ' + n + ' нейрон(а/ов), каждый получает все ' + m + ' выход(а/ов) слоя ниже. Матрица весов $W^{[' + l + ']}$ размера $' + n + '\\times' + m + '$: строка $i$ — веса нейрона $i$, столбец $j$ — связи от входа $j$.',
      params: (n, m) => 'Параметров: $' + n + '\\cdot' + m + ' + ' + n + ' = ' + (n * m + n) + '$ (веса и сдвиги).',
      st: { linear: 'линейный', active: 'активен', dead: 'не пропускает ($z \\le 0$)', sat: 'насыщен', ok: 'в рабочей области', prob: 'вероятность' },
      stHead: ['нейрон', '$z$', '$a$', "$\\varphi'(z)$", 'состояние'],
      deadNote: (k) => 'Нейронов, которые на этом примере не пропускают сигнал: ' + k + '. У ReLU при $z \\le 0$ производная $0$: градиент через такой нейрон не идёт, его входящие веса на этом шаге не меняются.',
      satNote: (k) => 'Насыщенных нейронов: ' + k + ' — там $\\varphi\'(z)$ почти 0, и ошибка, проходя назад, почти гаснет.',
      gradNorm: 'Норма градиента (Фробениуса) — насколько сильно потери меняются от весов слоя:',
      relStep: 'Относительный шаг — какую долю весов меняет обновление (обычно около $10^{-3}$; много больше — шаг слишком смел):',
      outReg: 'Линейный выход — регрессия: сеть предсказывает число, ошибка $\\hat y - y$ в тех же единицах.',
      outSig: 'Сигмоида на выходе — вероятность класса 1: $\\hat y \\in (0;\\ 1)$.',
      outSoft: (k) => 'Softmax — распределение вероятностей по классам: все $\\hat y_k > 0$, сумма $= 1$. Сеть выбирает класс ' + k + ' (наибольшая вероятность).',
      outHead: ['выход', '$\\hat y$', '$y$', '$\\hat y - y$'],
      contribHead: ['вход $j$', '$w_{ij}$', '$a_j$', '$w_{ij}a_j$', 'доля'],
      contribText: 'Доля — модуль слагаемого от суммы модулей всех слагаемых (со сдвигом).',
      neuronWhat: (l, i, m, out) => 'Нейрон ' + i + ' ' + (out ? 'выходного' : 'скрытого') + ' слоя ' + l + ': берёт ' + m + ' чисел слоя ниже, складывает их с весами строки ' + i + ' матрицы $W^{[' + l + ']}$, прибавляет сдвиг и пропускает через активацию.',
      dHidden: 'Ошибка скрытого нейрона собирается со всех нейронов слоя выше, с которыми он связан, — через старые веса:',
      dOut: 'Ошибка выходного нейрона:',
      lossDef: { mse: 'Квадратичные потери: половина суммы квадратов ошибок. Половина — чтобы производная была ровно $\\hat y - y$.', bce: 'Бинарная перекрёстная энтропия: штраф $-\\ln \\hat y$, если ответ 1, и $-\\ln(1 - \\hat y)$, если 0. Уверенная ошибка стоит очень дорого.', ce: 'Перекрёстная энтропия: $-\\ln$ вероятности, которую сеть дала правильному классу. Чем увереннее верный ответ, тем ближе потери к 0.' },
      termsHead: ['выход', 'слагаемое потерь'],
      whyMse: 'Линейный выход и квадратичные потери: $\\partial L/\\partial \\hat y = \\hat y - y$, а $\\varphi\' = 1$.',
      whyBce: 'Сигмоида и бинарная перекрёстная энтропия: $\\frac{\\partial L}{\\partial \\hat y}\\,\\sigma\'(z) = \\frac{\\hat y - y}{\\hat y(1 - \\hat y)}\\cdot\\hat y(1 - \\hat y) = \\hat y - y$ — дробь сокращается.',
      whyCe: 'Softmax и перекрёстная энтропия: $\\frac{\\partial L}{\\partial z_k} = \\sum_i \\frac{\\partial L}{\\partial \\hat y_i}\\frac{\\partial \\hat y_i}{\\partial z_k} = \\hat y_k - y_k$ (якобиан softmax: $\\hat y_i(\\delta_{ik} - \\hat y_k)$).',
      whyGen: 'Общий случай: $\\boldsymbol\\delta^{[L]} = \\frac{\\partial L}{\\partial \\hat{\\mathbf y}} \\odot \\varphi\'(\\mathbf z^{[L]})$ — производные не сокращаются.',
      afterText: 'Тот же пример, новые веса (без округления):',
      predText: 'Предсказание первого порядка (касательная): $\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2$, где $\\|\\nabla L\\|^2$ — сумма квадратов всех градиентов.',
      down: (k) => 'Потери уменьшились в ' + k + ' раза.', up: 'Потери выросли: шаг $\\eta$ слишком велик.',
      far: 'Настоящее изменение заметно отличается от предсказания: шаг выходит за область, где работает касательная, — $\\eta$ велик.',
      near: 'Настоящее изменение близко к предсказанию: шаг в области, где потери почти линейны.',
      actDef: { id: 'Линейная (тождественная): $\\varphi(z) = z$, $\\varphi\'(z) = 1$. Ничего не меняет; слои с ней складываются в один линейный.', relu: 'ReLU: $\\varphi(z) = \\max(0, z)$, $\\varphi\'(z) = [z > 0]$. Пропускает положительное, гасит отрицательное; не насыщается справа.', sig: 'Сигмоида: $\\sigma(z) = \\frac{1}{1 + e^{-z}}$, $\\sigma\'(z) = \\sigma(z)(1 - \\sigma(z))$. Значения в $(0;\\ 1)$, производная не больше $0{,}25$.', tanh: 'Гиперболический тангенс: $\\tanh z$, $\\varphi\'(z) = 1 - \\tanh^2 z$. Значения в $(-1;\\ 1)$, центрирована в нуле, производная не больше 1.', softmax: 'Softmax: $\\hat y_k = \\frac{e^{z_k}}{\\sum_i e^{z_i}}$. Превращает числа в вероятности; производная — матрица $\\partial \\hat y_i/\\partial z_k = \\hat y_i(\\delta_{ik} - \\hat y_k)$.' },
      actRole: 'При обратном проходе ошибка слоя умножается на $\\varphi\'(z)$ поэлементно: где $\\varphi\'$ мала, градиент гаснет.',
      actHead: ['нейрон', '$z$', '$\\varphi(z)$', "$\\varphi'(z)$"],
      softHead: ['класс', '$z_k$', '$\\hat y_k$', '$\\hat y_k(1 - \\hat y_k)$'],
      plotLeg: ['$\\varphi(z)$', "$\\varphi'(z)$", 'нейроны слоя'],
      edgeWhat: (l, i, j) => 'Вес $w^{[' + l + ']}_{' + i + j + '}$ — связь от выхода ' + j + ' слоя ' + (l - 1) + ' к нейрону ' + i + ' слоя ' + l + ': элемент строки ' + i + ', столбца ' + j + ' матрицы $W^{[' + l + ']}$.',
      share: (s) => 'доля в $z$: ' + s,
    },
    en: {
      kind: { input: 'Input layer', hidden: 'Hidden layer', output: 'Output layer', neuron: 'Neuron', loss: 'Loss function', act: 'Activation function', edge: 'Connection (weight)' },
      layerN: (l) => 'layer ' + l, neuronN: (l, i) => 'layer ' + l + ', neuron ' + i, edgeN: (l, i, j) => 'layer ' + l + ': input ' + j + ' → neuron ' + i,
      chip: { dim: 'size', params: 'parameters', act: 'activation', value: 'value', loss: 'loss', step: 'training step', inputs: 'inputs', outputs: 'outputs' },
      sec: {
        what: 'What it is', shape: 'Structure', scale: 'Scale of the inputs', sens: 'Sensitivity of the loss to the inputs', fw: 'Forward pass',
        state: 'State of the neurons', contrib: 'What $z$ is made of', out: 'Network output against the answer', bw: 'Backward pass',
        grad: 'Gradients', up: 'Update', def: 'Definition', value: 'Value of the loss', dloss: 'Derivative of the loss with respect to the output',
        why: 'Why $\\boldsymbol\\delta^{[L]}$ is so simple', after: 'After the training step', plot: 'Graph', table: 'In the neurons of this layer',
        props: 'Properties', role: 'Role in the backward pass',
      },
      inputWhat: (n) => 'The input layer computes nothing: it passes the numbers of the example on, $\\mathbf a^{[0]} = \\mathbf x \\in \\mathbb R^{' + n + '}$. It has no weights and no activation, and training does not change it.',
      inputCols: 'Each input $x_j$ is multiplied by column $j$ of the matrix $W^{[1]}$: input $j$ affects every neuron of the first layer.',
      scaleBig: (m) => 'The inputs are not normalized: $\\max|x_j| = ' + m + '$. The gradients of the first-layer weights are proportional to the inputs ($\\partial L/\\partial w_{ij} = \\delta_i x_j$), so they are huge and the step $\\eta$ has to be tiny. Inputs are usually brought to scale 1: $x\' = (x - \\mu)/\\sigma$.',
      scaleOk: 'The inputs are of order one — the gradients of the first-layer weights are not blown up by scale.',
      sensText: 'The same backward pass also gives the derivative of the loss with respect to the inputs (they are not trained, but it shows which input affects the error more):',
      layerWhat: (l, n, m, hidden) => (hidden ? 'Hidden layer ' : 'Output layer ') + l + ': ' + n + ' neuron(s), each receives all ' + m + ' output(s) of the layer below. The weight matrix $W^{[' + l + ']}$ is $' + n + '\\times' + m + '$: row $i$ holds the weights of neuron $i$, column $j$ the connections from input $j$.',
      params: (n, m) => 'Parameters: $' + n + '\\cdot' + m + ' + ' + n + ' = ' + (n * m + n) + '$ (weights and biases).',
      st: { linear: 'linear', active: 'active', dead: 'blocks the signal ($z \\le 0$)', sat: 'saturated', ok: 'in the working range', prob: 'probability' },
      stHead: ['neuron', '$z$', '$a$', "$\\varphi'(z)$", 'state'],
      deadNote: (k) => 'Neurons that block the signal on this example: ' + k + '. For ReLU with $z \\le 0$ the derivative is $0$: no gradient passes through such a neuron, and its incoming weights do not change at this step.',
      satNote: (k) => 'Saturated neurons: ' + k + ' — there $\\varphi\'(z)$ is almost 0, and the error nearly vanishes on its way back.',
      gradNorm: 'The (Frobenius) norm of the gradient — how strongly the loss depends on the weights of the layer:',
      relStep: 'Relative step — what fraction of the weights the update changes (usually about $10^{-3}$; much larger means the step is too bold):',
      outReg: 'A linear output is regression: the network predicts a number, and the error $\\hat y - y$ is in the same units.',
      outSig: 'A sigmoid at the output is the probability of class 1: $\\hat y \\in (0,\\ 1)$.',
      outSoft: (k) => 'Softmax is a probability distribution over the classes: all $\\hat y_k > 0$, the sum $= 1$. The network picks class ' + k + ' (the largest probability).',
      outHead: ['output', '$\\hat y$', '$y$', '$\\hat y - y$'],
      contribHead: ['input $j$', '$w_{ij}$', '$a_j$', '$w_{ij}a_j$', 'share'],
      contribText: 'Share — the absolute value of a term divided by the sum of the absolute values of all terms (with the bias).',
      neuronWhat: (l, i, m, out) => 'Neuron ' + i + ' of ' + (out ? 'output' : 'hidden') + ' layer ' + l + ': takes ' + m + ' numbers from the layer below, adds them up with the weights of row ' + i + ' of $W^{[' + l + ']}$, adds the bias and passes the result through the activation.',
      dHidden: 'The error of a hidden neuron is collected from all the neurons of the layer above it is connected to — through the old weights:',
      dOut: 'The error of the output neuron:',
      lossDef: { mse: 'Squared loss: half the sum of the squared errors. The half makes the derivative exactly $\\hat y - y$.', bce: 'Binary cross-entropy: the penalty is $-\\ln \\hat y$ if the answer is 1 and $-\\ln(1 - \\hat y)$ if it is 0. A confident mistake costs a lot.', ce: 'Cross-entropy: $-\\ln$ of the probability the network gave to the correct class. The more confident the right answer, the closer the loss is to 0.' },
      termsHead: ['output', 'term of the loss'],
      whyMse: 'A linear output and the squared loss: $\\partial L/\\partial \\hat y = \\hat y - y$, and $\\varphi\' = 1$.',
      whyBce: 'Sigmoid and binary cross-entropy: $\\frac{\\partial L}{\\partial \\hat y}\\,\\sigma\'(z) = \\frac{\\hat y - y}{\\hat y(1 - \\hat y)}\\cdot\\hat y(1 - \\hat y) = \\hat y - y$ — the fraction cancels.',
      whyCe: 'Softmax and cross-entropy: $\\frac{\\partial L}{\\partial z_k} = \\sum_i \\frac{\\partial L}{\\partial \\hat y_i}\\frac{\\partial \\hat y_i}{\\partial z_k} = \\hat y_k - y_k$ (the Jacobian of softmax: $\\hat y_i(\\delta_{ik} - \\hat y_k)$).',
      whyGen: 'The general case: $\\boldsymbol\\delta^{[L]} = \\frac{\\partial L}{\\partial \\hat{\\mathbf y}} \\odot \\varphi\'(\\mathbf z^{[L]})$ — the derivatives do not cancel.',
      afterText: 'The same example, the new weights (unrounded):',
      predText: 'First-order prediction (the tangent): $\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2$, where $\\|\\nabla L\\|^2$ is the sum of the squares of all gradients.',
      down: (k) => 'The loss became ' + k + ' times smaller.', up: 'The loss went up: the step $\\eta$ is too big.',
      far: 'The real change differs noticeably from the prediction: the step leaves the region where the tangent works — $\\eta$ is large.',
      near: 'The real change is close to the prediction: the step stays where the loss is almost linear.',
      actDef: { id: 'Linear (identity): $\\varphi(z) = z$, $\\varphi\'(z) = 1$. Changes nothing; layers with it merge into one linear layer.', relu: 'ReLU: $\\varphi(z) = \\max(0, z)$, $\\varphi\'(z) = [z > 0]$. Passes positives, cuts negatives; does not saturate on the right.', sig: 'Sigmoid: $\\sigma(z) = \\frac{1}{1 + e^{-z}}$, $\\sigma\'(z) = \\sigma(z)(1 - \\sigma(z))$. Values in $(0,\\ 1)$, the derivative is at most $0.25$.', tanh: 'Hyperbolic tangent: $\\tanh z$, $\\varphi\'(z) = 1 - \\tanh^2 z$. Values in $(-1,\\ 1)$, centred at zero, the derivative is at most 1.', softmax: 'Softmax: $\\hat y_k = \\frac{e^{z_k}}{\\sum_i e^{z_i}}$. Turns numbers into probabilities; its derivative is the matrix $\\partial \\hat y_i/\\partial z_k = \\hat y_i(\\delta_{ik} - \\hat y_k)$.' },
      actRole: 'In the backward pass the error of the layer is multiplied by $\\varphi\'(z)$ elementwise: where $\\varphi\'$ is small, the gradient fades.',
      actHead: ['neuron', '$z$', '$\\varphi(z)$', "$\\varphi'(z)$"],
      softHead: ['class', '$z_k$', '$\\hat y_k$', '$\\hat y_k(1 - \\hat y_k)$'],
      plotLeg: ['$\\varphi(z)$', "$\\varphi'(z)$", 'neurons of the layer'],
      edgeWhat: (l, i, j) => 'The weight $w^{[' + l + ']}_{' + i + j + '}$ is the connection from output ' + j + ' of layer ' + (l - 1) + ' to neuron ' + i + ' of layer ' + l + ': the entry in row ' + i + ', column ' + j + ' of $W^{[' + l + ']}$.',
      share: (s) => 'share in $z$: ' + s,
    },
    uz: {
      kind: { input: 'Kirish qatlami', hidden: 'Yashirin qatlam', output: 'Chiqish qatlami', neuron: 'Neyron', loss: 'Yo‘qotish funksiyasi', act: 'Aktivatsiya funksiyasi', edge: 'Bog‘lanish (vazn)' },
      layerN: (l) => l + '-qatlam', neuronN: (l, i) => l + '-qatlam, ' + i + '-neyron', edgeN: (l, i, j) => l + '-qatlam: ' + j + '-kirish → ' + i + '-neyron',
      chip: { dim: 'o‘lcham', params: 'parametrlar', act: 'aktivatsiya', value: 'qiymat', loss: 'yo‘qotish', step: 'o‘qitish qadami', inputs: 'kirishlar', outputs: 'chiqishlar' },
      sec: {
        what: 'Bu nima', shape: 'Tuzilishi', scale: 'Kirishlar masshtabi', sens: 'Yo‘qotishning kirishlarga sezgirligi', fw: 'To‘g‘ri o‘tish',
        state: 'Neyronlar holati', contrib: '$z$ nimadan tashkil topgan', out: 'Tarmoq chiqishi va javob', bw: 'Teskari o‘tish',
        grad: 'Gradiyentlar', up: 'Yangilash', def: 'Ta’rif', value: 'Yo‘qotish qiymati', dloss: 'Yo‘qotishning chiqish bo‘yicha hosilasi',
        why: 'Nega $\\boldsymbol\\delta^{[L]}$ shunchalik sodda', after: 'O‘qitish qadamidan keyin', plot: 'Grafik', table: 'Shu qatlam neyronlarida',
        props: 'Xossalari', role: 'Teskari o‘tishdagi roli',
      },
      inputWhat: (n) => 'Kirish qatlami hech narsa hisoblamaydi: u namuna sonlarini uzatadi, $\\mathbf a^{[0]} = \\mathbf x \\in \\mathbb R^{' + n + '}$. Unda vaznlar va aktivatsiya yo‘q, o‘qitish uni o‘zgartirmaydi.',
      inputCols: 'Har bir $x_j$ kirish $W^{[1]}$ matritsaning $j$-ustuniga ko‘paytiriladi: $j$-kirish birinchi qatlamning barcha neyronlariga ta’sir qiladi.',
      scaleBig: (m) => 'Kirishlar normallashtirilmagan: $\\max|x_j| = ' + m + '$. Birinchi qatlam vaznlari gradiyentlari kirishlarga proporsional ($\\partial L/\\partial w_{ij} = \\delta_i x_j$), shuning uchun ular ulkan va $\\eta$ qadamni juda kichik olish kerak. Odatda kirishlar 1 masshtabga keltiriladi: $x\' = (x - \\mu)/\\sigma$.',
      scaleOk: 'Kirishlar birlik tartibida — birinchi qatlam vaznlari gradiyentlari masshtab tufayli kattalashmaydi.',
      sensText: 'Xuddi shu teskari o‘tish yo‘qotishning kirishlar bo‘yicha hosilasini ham beradi (ular o‘qitilmaydi, lekin qaysi kirish xatoga kuchliroq ta’sir qilishi ko‘rinadi):',
      layerWhat: (l, n, m, hidden) => l + (hidden ? '-yashirin qatlam: ' : '-chiqish qatlami: ') + n + ' ta neyron, har biri pastki qatlamning barcha ' + m + ' ta chiqishini oladi. $W^{[' + l + ']}$ vaznlar matritsasi $' + n + '\\times' + m + '$ o‘lchamli: $i$-satr — $i$-neyron vaznlari, $j$-ustun — $j$-kirishdan bog‘lanishlar.',
      params: (n, m) => 'Parametrlar: $' + n + '\\cdot' + m + ' + ' + n + ' = ' + (n * m + n) + '$ (vaznlar va siljishlar).',
      st: { linear: 'chiziqli', active: 'faol', dead: 'signalni o‘tkazmaydi ($z \\le 0$)', sat: 'to‘yingan', ok: 'ishchi sohada', prob: 'ehtimollik' },
      stHead: ['neyron', '$z$', '$a$', "$\\varphi'(z)$", 'holat'],
      deadNote: (k) => 'Shu namunada signalni o‘tkazmaydigan neyronlar: ' + k + '. ReLU da $z \\le 0$ bo‘lsa hosila $0$: bunday neyron orqali gradiyent o‘tmaydi, uning kiruvchi vaznlari bu qadamda o‘zgarmaydi.',
      satNote: (k) => 'To‘yingan neyronlar: ' + k + ' — u yerda $\\varphi\'(z)$ deyarli 0, xato orqaga o‘tishda deyarli so‘nadi.',
      gradNorm: 'Gradiyent normasi (Frobenius) — yo‘qotish qatlam vaznlariga qanchalik kuchli bog‘liq:',
      relStep: 'Nisbiy qadam — yangilash vaznlarning qancha qismini o‘zgartiradi (odatda $10^{-3}$ atrofida; ancha katta bo‘lsa — qadam juda dadil):',
      outReg: 'Chiziqli chiqish — regressiya: tarmoq son bashorat qiladi, $\\hat y - y$ xato o‘sha birliklarda.',
      outSig: 'Chiqishdagi sigmoida — 1-sinf ehtimolligi: $\\hat y \\in (0;\\ 1)$.',
      outSoft: (k) => 'Softmax — sinflar bo‘yicha ehtimolliklar taqsimoti: barcha $\\hat y_k > 0$, yig‘indi $= 1$. Tarmoq ' + k + '-sinfni tanlaydi (eng katta ehtimollik).',
      outHead: ['chiqish', '$\\hat y$', '$y$', '$\\hat y - y$'],
      contribHead: ['$j$-kirish', '$w_{ij}$', '$a_j$', '$w_{ij}a_j$', 'ulush'],
      contribText: 'Ulush — qo‘shiluvchi modulining barcha qo‘shiluvchilar (siljish bilan) modullari yig‘indisiga nisbati.',
      neuronWhat: (l, i, m, out) => l + (out ? '-chiqish' : '-yashirin') + ' qatlamning ' + i + '-neyroni: pastki qatlamdan ' + m + ' ta sonni oladi, ularni $W^{[' + l + ']}$ ning ' + i + '-satri vaznlari bilan qo‘shadi, siljishni qo‘shadi va aktivatsiyadan o‘tkazadi.',
      dHidden: 'Yashirin neyron xatosi u bog‘langan yuqori qatlamning barcha neyronlaridan — eski vaznlar orqali — yig‘iladi:',
      dOut: 'Chiqish neyroni xatosi:',
      lossDef: { mse: 'Kvadratik yo‘qotish: xatolar kvadratlari yig‘indisining yarmi. Yarmi — hosila aynan $\\hat y - y$ bo‘lishi uchun.', bce: 'Binar kross-entropiya: javob 1 bo‘lsa jarima $-\\ln \\hat y$, 0 bo‘lsa $-\\ln(1 - \\hat y)$. Ishonchli xato juda qimmat turadi.', ce: 'Kross-entropiya: tarmoq to‘g‘ri sinfga bergan ehtimollikning $-\\ln$ i. To‘g‘ri javob qanchalik ishonchli bo‘lsa, yo‘qotish 0 ga shunchalik yaqin.' },
      termsHead: ['chiqish', 'yo‘qotish qo‘shiluvchisi'],
      whyMse: 'Chiziqli chiqish va kvadratik yo‘qotish: $\\partial L/\\partial \\hat y = \\hat y - y$, $\\varphi\' = 1$ esa.',
      whyBce: 'Sigmoida va binar kross-entropiya: $\\frac{\\partial L}{\\partial \\hat y}\\,\\sigma\'(z) = \\frac{\\hat y - y}{\\hat y(1 - \\hat y)}\\cdot\\hat y(1 - \\hat y) = \\hat y - y$ — kasr qisqaradi.',
      whyCe: 'Softmax va kross-entropiya: $\\frac{\\partial L}{\\partial z_k} = \\sum_i \\frac{\\partial L}{\\partial \\hat y_i}\\frac{\\partial \\hat y_i}{\\partial z_k} = \\hat y_k - y_k$ (softmax yakobiani: $\\hat y_i(\\delta_{ik} - \\hat y_k)$).',
      whyGen: 'Umumiy holat: $\\boldsymbol\\delta^{[L]} = \\frac{\\partial L}{\\partial \\hat{\\mathbf y}} \\odot \\varphi\'(\\mathbf z^{[L]})$ — hosilalar qisqarmaydi.',
      afterText: 'Xuddi shu namuna, yangi vaznlar (yaxlitlanmagan):',
      predText: 'Birinchi tartibli bashorat (urinma): $\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2$, bunda $\\|\\nabla L\\|^2$ — barcha gradiyentlar kvadratlari yig‘indisi.',
      down: (k) => 'Yo‘qotish ' + k + ' marta kamaydi.', up: 'Yo‘qotish oshdi: $\\eta$ qadam juda katta.',
      far: 'Haqiqiy o‘zgarish bashoratdan sezilarli farq qiladi: qadam urinma ishlaydigan sohadan chiqadi — $\\eta$ katta.',
      near: 'Haqiqiy o‘zgarish bashoratga yaqin: qadam yo‘qotish deyarli chiziqli bo‘lgan sohada.',
      actDef: { id: 'Chiziqli (ayniy): $\\varphi(z) = z$, $\\varphi\'(z) = 1$. Hech narsani o‘zgartirmaydi; u bilan qatlamlar bitta chiziqli qatlamga birlashadi.', relu: 'ReLU: $\\varphi(z) = \\max(0, z)$, $\\varphi\'(z) = [z > 0]$. Musbatni o‘tkazadi, manfiyni so‘ndiradi; o‘ngda to‘yinmaydi.', sig: 'Sigmoida: $\\sigma(z) = \\frac{1}{1 + e^{-z}}$, $\\sigma\'(z) = \\sigma(z)(1 - \\sigma(z))$. Qiymatlar $(0;\\ 1)$ da, hosila $0{,}25$ dan oshmaydi.', tanh: 'Giperbolik tangens: $\\tanh z$, $\\varphi\'(z) = 1 - \\tanh^2 z$. Qiymatlar $(-1;\\ 1)$ da, nolda markazlashgan, hosila 1 dan oshmaydi.', softmax: 'Softmax: $\\hat y_k = \\frac{e^{z_k}}{\\sum_i e^{z_i}}$. Sonlarni ehtimolliklarga aylantiradi; hosilasi — $\\partial \\hat y_i/\\partial z_k = \\hat y_i(\\delta_{ik} - \\hat y_k)$ matritsa.' },
      actRole: 'Teskari o‘tishda qatlam xatosi $\\varphi\'(z)$ ga elementlab ko‘paytiriladi: $\\varphi\'$ kichik joyda gradiyent so‘nadi.',
      actHead: ['neyron', '$z$', '$\\varphi(z)$', "$\\varphi'(z)$"],
      softHead: ['sinf', '$z_k$', '$\\hat y_k$', '$\\hat y_k(1 - \\hat y_k)$'],
      plotLeg: ['$\\varphi(z)$', "$\\varphi'(z)$", 'qatlam neyronlari'],
      edgeWhat: (l, i, j) => '$w^{[' + l + ']}_{' + i + j + '}$ vazn — ' + (l - 1) + '-qatlamning ' + j + '-chiqishidan ' + l + '-qatlamning ' + i + '-neyroniga bog‘lanish: $W^{[' + l + ']}$ ning ' + i + '-satr, ' + j + '-ustundagi elementi.',
      share: (s) => '$z$ dagi ulush: ' + s,
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;
  const ACTF = { id: (z) => z, relu: (z) => Math.max(0, z), sig: (z) => 1 / (1 + Math.exp(-z)), tanh: Math.tanh };
  const ACTD = { id: () => 1, relu: (z) => (z > 0 ? 1 : 0), sig: (z) => { const s = 1 / (1 + Math.exp(-z)); return s * (1 - s); }, tanh: (z) => 1 - Math.tanh(z) ** 2 };
  const ACT_AT = { id: (v) => v, relu: (v) => '\\max(0,\\ ' + v + ')', sig: (v) => '\\sigma(' + v + ')', tanh: (v) => '\\tanh(' + v + ')' };
  const ACT_TEX = { id: 'z', relu: '\\max(0,\\ z)', sig: '\\sigma(z)', tanh: '\\tanh z', softmax: '\\mathrm{softmax}' };

  /** Ключи шагов ленты итерации t. */
  const keys = (Ln, t) => ({
    f: (l) => 'f' + l + '_' + t, loss: 'loss_' + t, d: (l) => (l === Ln ? 'o_' + t : 'd' + l + '_' + t), g: (l) => 'g' + l + '_' + t,
    u: (l) => 'u' + l + '_' + t, re: (l) => 'f' + l + '_' + (t + 1), reLoss: 'loss_' + (t + 1),
  });

  function details(p, t, sel, lang, K) {
    const A = MC.nnArch.dense;
    const s = p.dense;
    const X = TX(lang);
    const Ln = s.sizes.length - 1;
    const it = A.runOf(s, t + 1);
    const r = it[t];
    const r2 = it[t + 1];
    const k = keys(Ln, t);
    const dg = (x, d) => (x && Math.abs(x) < 0.01 ? Math.max(d, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : d);
    const n = (v, d = 4) => K.ntex(v, lang, dg(v, d));
    const pn = (v, d = 4) => (v < 0 ? '(' + n(v, d) + ')' : n(v, d));
    const vec = (v, d = 4) => '\\begin{bmatrix}' + v.map((a) => n(a, d)).join(' \\\\ ') + '\\end{bmatrix}';
    const mat = (M, d = 4) => '\\begin{bmatrix}' + M.map((row) => row.map((a) => n(a, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    const row = (v, d = 4) => '\\begin{bmatrix}' + v.map((a) => n(a, d)).join(' & ') + '\\end{bmatrix}';
    const pct = (v) => K.num(Math.round(v * 1000) / 10, lang, 1) + '\u202f%';
    const fro = (M) => Math.sqrt(M.reduce((a, rw) => a + rw.reduce((b, v) => b + v * v, 0), 0));
    const ls = (l) => '^{[' + l + ']}';
    const aV = (l) => (l === 0 ? '\\mathbf x' : l === Ln ? '\\hat{\\mathbf y}' : '\\mathbf a' + ls(l));
    const aS = (l, i) => (l === 0 ? 'x_{' + i + '}' : l === Ln ? '\\hat y_{' + i + '}' : 'a' + ls(l) + '_{' + i + '}');
    const actOf = (l) => s.acts[l - 1];
    const actName = (a) => '\\text{' + ((A.ACT_NAME[lang] || A.ACT_NAME.ru)[a] || a) + '}';
    const sec = (id, steps, lines) => ({ id, h: X.sec[id], steps: steps.filter(Boolean), lines });
    const m = (x) => '$' + x + '$';
    const tex = (x) => ({ tex: x });
    const txt = (x) => ({ text: x });
    const out = { kicker: '', title: '', chips: [], sections: [] };
    const chips = (...c) => (out.chips = c.filter(Boolean));
    const lbx = (i) => (s.labels && s.labels.x && s.labels.x[i] ? ' (' + s.labels.x[i] + ')' : '');
    const lby = (i) => (s.labels && s.labels.y && s.labels.y[i] ? ' (' + s.labels.y[i] + ')' : '');
    const status = (l, i) => {
      const a = actOf(l);
      const z = r.fw.z[l][i];
      if (a === 'softmax') return X.st.prob;
      if (a === 'id') return X.st.linear;
      if (a === 'relu') return z > 0 ? X.st.active : X.st.dead;
      return r.bw.phi[l][i] < 0.05 ? X.st.sat : X.st.ok;
    };
    /** Поэлементные выкладки для «Подробнее» (MC.nnBase.steps; без модуля — строки без раскрытия). */
    const XP = MC.nnBase && MC.nnBase.steps ? MC.nnBase.steps(n, pn, lang) : null;
    const mo = (line, f) => (XP ? Object.assign(line, { more: f() }) : line);
    /** δ выходного нейрона i с раскрытием. */
    const outDelta = (i) => {
      const yv = r.fw.a[Ln][i];
      const dv = r.bw.delta[Ln][i];
      if (r.bw.simple || s.acts[Ln - 1] === 'id') return { tex: '\\delta^{[' + Ln + ']}_{' + (i + 1) + '} = \\hat y_{' + (i + 1) + '} - y_{' + (i + 1) + '} = ' + n(yv) + ' - ' + pn(s.y[i]) + ' = ' + n(dv), c: ['delta'] };
      return { tex: '\\delta^{[' + Ln + ']}_{' + (i + 1) + '} = \\frac{\\partial L}{\\partial \\hat y_{' + (i + 1) + '}}\\,\\varphi\'(z_{' + (i + 1) + '}) = ' + pn(r.bw.ga[i]) + '\\cdot' + pn(r.bw.phi[Ln][i]) + ' = ' + n(dv), c: ['delta', 'chain'],
        more: [XP.prod(r.bw.ga[i], r.bw.phi[Ln][i])].concat(XP.dact(s.acts[Ln - 1], r.fw.z[Ln][i], yv, r.bw.phi[Ln][i])) };
    };
    const phiOf = (l, i) => (actOf(l) === 'softmax' ? r.fw.a[l][i] * (1 - r.fw.a[l][i]) : r.bw.phi[l][i]);

    if (sel.type === 'input') {
      const n0 = s.sizes[0];
      out.kicker = X.kind.input;
      out.title = '$\\mathbf a^{[0]} = \\mathbf x$';
      chips([X.chip.dim, '\\mathbb R^{' + n0 + '}'], [X.chip.step, 't = ' + t]);
      out.sections.push(sec('what', [], [txt(X.inputWhat(n0)), tex('\\mathbf x = ' + vec(s.x, 4)),
        ...s.x.map((v, i) => txt('$x_{' + (i + 1) + '} = ' + n(v) + '$' + lbx(i))), txt(X.inputCols)]));
      const mx = Math.max(...s.x.map(Math.abs));
      const mean = s.x.reduce((a, v) => a + v, 0) / n0;
      const norm = Math.sqrt(s.x.reduce((a, v) => a + v * v, 0));
      out.sections.push(sec('scale', [], [tex('\\max_j |x_j| = ' + n(mx) + ',\\quad \\bar x = ' + n(mean) + ',\\quad \\|\\mathbf x\\| = ' + n(norm)),
        mx > 10 ? { note: X.scaleBig(n(mx, 2)) } : txt(X.scaleOk)]));
      const d1 = r.bw.delta[1];
      const gx = s.x.map((_, j) => r.net.W[0].reduce((a, rw, i) => a + rw[j] * d1[i], 0));
      out.sections.push(sec('sens', [k.d(1)], [txt(X.sensText),
        tex('\\frac{\\partial L}{\\partial \\mathbf x} = (W^{[1]})^{\\mathsf T}\\boldsymbol\\delta^{[1]} = ' + mat(r.net.W[0].length ? s.x.map((_, j) => r.net.W[0].map((rw) => rw[j])) : [], 4) + vec(d1) + ' = ' + vec(gx)),
        ...gx.map((v, j) => mo(tex('\\frac{\\partial L}{\\partial x_{' + (j + 1) + '}} = ' + r.net.W[0].map((rw, i) => pn(rw[j]) + '\\cdot' + pn(d1[i])).join(' + ') + ' = ' + n(v)),
          () => XP.dot(r.net.W[0].map((rw) => rw[j]), d1, null, (i) => 'w^{[1]}_{' + (i + 1) + (j + 1) + '}\\,\\delta^{[1]}_{' + (i + 1) + '}')))]));
      return out;
    }

    if (sel.type === 'layer') {
      const l = sel.l;
      const hidden = l < Ln;
      const nl = s.sizes[l];
      const nm = s.sizes[l - 1];
      const W = r.net.W[l - 1];
      const b = r.net.b[l - 1];
      const z = r.fw.z[l];
      const a = r.fw.a[l];
      out.kicker = hidden ? X.kind.hidden : X.kind.output;
      out.title = X.layerN(l) + ': $' + aV(l) + ' = \\varphi' + ls(l) + '(W' + ls(l) + aV(l - 1) + ' + \\mathbf b' + ls(l) + ')$';
      chips([X.chip.dim, nl + '\\times' + nm], [X.chip.params, String(nl * nm + nl)], [X.chip.act, actName(actOf(l))], [X.chip.step, 't = ' + t]);
      out.sections.push(sec('shape', [], [txt(X.layerWhat(l, nl, nm, hidden)), txt(X.params(nl, nm)), tex('W' + ls(l) + ' = ' + mat(W) + ',\\qquad \\mathbf b' + ls(l) + ' = ' + vec(b))]));
      out.sections.push(sec('fw', [k.f(l)], [
        mo(tex('\\mathbf z' + ls(l) + ' = W' + ls(l) + aV(l - 1) + ' + \\mathbf b' + ls(l) + ' = ' + mat(W) + vec(r.fw.a[l - 1]) + ' + ' + vec(b) + ' = ' + vec(z)),
          () => z.map((zv, i) => ({ tex: 'z' + ls(l) + '_{' + (i + 1) + '} = ' + W[i].map((w, j) => pn(w) + '\\cdot' + pn(r.fw.a[l - 1][j])).join(' + ') + ' + ' + pn(b[i]) + ' = ' + n(zv), c: ['matvec', 'affine'],
            more: XP.dot(W[i], r.fw.a[l - 1], b[i], (j) => 'w' + ls(l) + '_{' + (i + 1) + (j + 1) + '}\\,' + aS(l - 1, j + 1)) }))),
        mo(tex(aV(l) + ' = \\varphi' + ls(l) + '(\\mathbf z' + ls(l) + ') = ' + vec(a)),
          () => a.map((av, i) => (actOf(l) === 'softmax'
            ? { tex: '\\hat y_{' + (i + 1) + '} = \\frac{e^{z_{' + (i + 1) + '}}}{\\sum_k e^{z_k}} = ' + n(av), c: ['softmax'], more: XP.softmax(z, i) }
            : { tex: aS(l, i + 1) + ' = \\varphi(z' + ls(l) + '_{' + (i + 1) + '}) = ' + n(av), more: XP.act(actOf(l), z[i], av) })))]));
      const dead = actOf(l) === 'relu' ? z.filter((v) => v <= 0).length : 0;
      const sat = (actOf(l) === 'sig' || actOf(l) === 'tanh') ? r.bw.phi[l].filter((v) => v < 0.05).length : 0;
      out.sections.push(sec('state', [k.f(l)], [
        { table: { head: X.stHead, rows: z.map((zv, i) => [String(i + 1), m(n(zv)), m(n(a[i])), m(n(phiOf(l, i))), status(l, i)]) } },
        dead ? { note: X.deadNote(dead) } : null, sat ? { note: X.satNote(sat) } : null].filter(Boolean)));
      if (!hidden) {
        const yh = a;
        const lines = [{ table: { head: X.outHead, rows: yh.map((v, i) => [String(i + 1) + lby(i), m(n(v)), m(n(s.y[i])), m(n(v - s.y[i]))]) } }];
        if (actOf(l) === 'softmax') {
          const kk = yh.indexOf(Math.max(...yh)) + 1;
          lines.push(tex('\\sum_k \\hat y_k = ' + yh.map((v) => n(v)).join(' + ') + ' = ' + n(yh.reduce((x, v) => x + v, 0))), txt(X.outSoft(kk)));
        } else if (actOf(l) === 'sig') lines.push(txt(X.outSig));
        else lines.push(txt(X.outReg));
        out.sections.push(sec('out', [k.f(l), k.loss], lines));
      }
      const d = r.bw.delta[l];
      const bw = [];
      if (hidden) {
        bw.push(mo(tex('\\boldsymbol\\delta' + ls(l) + ' = (W' + ls(l + 1) + ')^{\\mathsf T}\\boldsymbol\\delta' + ls(l + 1) + ' \\odot \\varphi\'(\\mathbf z' + ls(l) + ') = ' + vec(r.bw.back[l]) + ' \\odot ' + vec(r.bw.phi[l]) + ' = ' + vec(d)),
          () => d.map((dv, i) => ({ tex: '\\delta' + ls(l) + '_{' + (i + 1) + '} = ' + pn(r.bw.back[l][i]) + '\\cdot' + pn(r.bw.phi[l][i]) + ' = ' + n(dv), c: ['delta', 'hadamard'],
            more: XP.hidden(r.net.W[l].map((rw) => rw[i]), r.bw.delta[l + 1], r.bw.phi[l][i], r.bw.back[l][i], dv).concat([{ tex: "\\varphi'(z_{" + (i + 1) + '}):', more: XP.dact(actOf(l), z[i], a[i], r.bw.phi[l][i]) }]) }))));
      } else bw.push(mo(tex('\\boldsymbol\\delta' + ls(l) + ' = \\frac{\\partial L}{\\partial \\mathbf z' + ls(l) + '} = ' + vec(d)), () => d.map((dv, i) => outDelta(i))));
      out.sections.push(sec('bw', [k.d(l)], bw));
      const gW = r.bw.dW[l - 1];
      out.sections.push(sec('grad', [k.d(l), k.g(l)], [
        mo(tex('\\frac{\\partial L}{\\partial W' + ls(l) + '} = \\boldsymbol\\delta' + ls(l) + '(' + aV(l - 1) + ')^{\\mathsf T} = ' + vec(d) + row(r.fw.a[l - 1]) + ' = ' + mat(gW)),
          () => gW.flatMap((rw, i) => rw.map((g, j) => Object.assign(XP.prod(d[i], r.fw.a[l - 1][j], '\\frac{\\partial L}{\\partial w' + ls(l) + '_{' + (i + 1) + (j + 1) + '}} = \\delta_{' + (i + 1) + '}\\,' + aS(l - 1, j + 1)), { c: ['outer', 'gradient'] })))),
        tex('\\frac{\\partial L}{\\partial \\mathbf b' + ls(l) + '} = \\boldsymbol\\delta' + ls(l) + ' = ' + vec(d)),
        txt(X.gradNorm), tex('\\Bigl\\|\\frac{\\partial L}{\\partial W' + ls(l) + '}\\Bigr\\|_F = ' + n(fro(gW)))]));
      const W2 = r2.net.W[l - 1];
      const rel = s.eta * fro(gW) / Math.max(1e-12, fro(W));
      out.sections.push(sec('up', [k.u(l)], [
        mo(tex('W' + ls(l) + '_{\\text{new}} = W' + ls(l) + ' + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial W' + ls(l) + '}\\Bigr) = ' + mat(W2, 6)),
          () => W.flatMap((rw, i) => rw.map((w, j) => ({ tex: 'w' + ls(l) + '_{' + (i + 1) + (j + 1) + '} = ' + n(w, 6) + ' + (-' + n(s.eta, 6) + '\\cdot' + pn(gW[i][j], 6) + ') = ' + n(W2[i][j], 6), c: ['gdstep'], more: XP.step(w, s.eta, gW[i][j], W2[i][j]) })))),
        mo(tex('\\mathbf b' + ls(l) + '_{\\text{new}} = \\mathbf b' + ls(l) + ' + (-\\eta\\,\\boldsymbol\\delta' + ls(l) + ') = ' + vec(r2.net.b[l - 1], 6)),
          () => b.map((bv, i) => ({ tex: 'b' + ls(l) + '_{' + (i + 1) + '} = ' + n(bv, 6) + ' + (-' + n(s.eta, 6) + '\\cdot' + pn(d[i], 6) + ') = ' + n(r2.net.b[l - 1][i], 6), c: ['gdstep'], more: XP.step(bv, s.eta, d[i], r2.net.b[l - 1][i]) }))),
        txt(X.relStep), tex('\\frac{\\eta\\,\\|\\partial L/\\partial W' + ls(l) + '\\|_F}{\\|W' + ls(l) + '\\|_F} = ' + n(rel))]));
      return out;
    }

    if (sel.type === 'neuron') {
      const { l, i } = sel;
      const i0 = i - 1;
      const isOut = l === Ln;
      const nm = s.sizes[l - 1];
      const w = r.net.W[l - 1][i0];
      const bi = r.net.b[l - 1][i0];
      const prev = r.fw.a[l - 1];
      const z = r.fw.z[l][i0];
      const a = r.fw.a[l][i0];
      out.kicker = X.kind.neuron + ' · ' + (isOut ? X.kind.output : X.kind.hidden).toLowerCase();
      out.title = X.neuronN(l, i) + ': $' + aS(l, i) + '$';
      chips([X.chip.inputs, String(nm)], [X.chip.act, actName(actOf(l))], [X.chip.step, 't = ' + t]);
      out.sections.push(sec('what', [], [txt(X.neuronWhat(l, i, nm, isOut)), tex('\\mathbf w' + ls(l) + '_{' + i + '} = ' + row(w) + ',\\qquad b' + ls(l) + '_{' + i + '} = ' + n(bi))]));
      const terms = w.map((wj, j) => wj * prev[j]);
      out.sections.push(sec('fw', [k.f(l)], [
        mo(tex('z' + ls(l) + '_{' + i + '} = \\sum_{j=1}^{' + nm + '} w' + ls(l) + '_{' + i + 'j}\\,' + (l === 1 ? 'x_j' : 'a' + ls(l - 1) + '_j') + ' + b' + ls(l) + '_{' + i + '} = ' + w.map((wj, j) => pn(wj) + '\\cdot' + pn(prev[j])).join(' + ') + ' + ' + pn(bi) + ' = ' + n(z)),
          () => XP.dot(w, prev, bi, (j) => 'w' + ls(l) + '_{' + i + (j + 1) + '}\\,' + aS(l - 1, j + 1))),
        actOf(l) === 'softmax' ? mo(tex('\\hat y_{' + i + '} = \\frac{e^{z_{' + i + '}}}{\\sum_k e^{z_k}} = ' + n(a)), () => XP.softmax(r.fw.z[l], i0))
          : mo(tex(aS(l, i) + ' = ' + (actOf(l) === 'id' ? 'z' + ls(l) + '_{' + i + '}' : ACT_AT[actOf(l)](n(z))) + ' = ' + n(a)), () => XP.act(actOf(l), z, a)),
        actOf(l) === 'softmax' ? tex("\\varphi'(z" + ls(l) + '_{' + i + '}) = ' + n(phiOf(l, i0)))
          : mo(tex("\\varphi'(z" + ls(l) + '_{' + i + '}) = ' + n(phiOf(l, i0))), () => XP.dact(actOf(l), z, a, phiOf(l, i0))), txt(status(l, i0))]));
      const tot = terms.reduce((x, v) => x + Math.abs(v), 0) + Math.abs(bi) || 1;
      out.sections.push(sec('contrib', [k.f(l)], [
        { table: { head: X.contribHead, rows: terms.map((v, j) => [String(j + 1), m(n(w[j])), m(n(prev[j])), m(n(v)), pct(Math.abs(v) / tot)]).concat([['b', '', '', m(n(bi)), pct(Math.abs(bi) / tot)]]) } },
        txt(X.contribText)]));
      const di = r.bw.delta[l][i0];
      const bw = [];
      if (isOut) {
        bw.push(txt(X.dOut));
        bw.push(outDelta(i0));
      } else {
        const up = r.net.W[l];
        bw.push(txt(X.dHidden), mo(tex('\\delta' + ls(l) + '_{' + i + '} = \\varphi\'(z' + ls(l) + '_{' + i + '})\\sum_k w' + ls(l + 1) + '_{k' + i + '}\\,\\delta' + ls(l + 1) + '_k = ' + pn(r.bw.phi[l][i0]) + '\\cdot\\bigl(' + up.map((rw, kk) => pn(rw[i0]) + '\\cdot' + pn(r.bw.delta[l + 1][kk])).join(' + ') + '\\bigr) = ' + n(di)),
          () => XP.hidden(up.map((rw) => rw[i0]), r.bw.delta[l + 1], r.bw.phi[l][i0], r.bw.back[l][i0], di).concat([{ tex: "\\varphi'(z" + ls(l) + '_{' + i + '}) = ' + n(r.bw.phi[l][i0]), more: XP.dact(actOf(l), z, a, r.bw.phi[l][i0]) }])));
      }
      out.sections.push(sec('bw', [k.d(l)], bw));
      out.sections.push(sec('grad', [k.g(l)], [
        ...w.map((_, j) => mo(tex('\\frac{\\partial L}{\\partial w' + ls(l) + '_{' + i + (j + 1) + '}} = \\delta' + ls(l) + '_{' + i + '}\\,' + aS(l - 1, j + 1) + ' = ' + pn(di) + '\\cdot' + pn(prev[j]) + ' = ' + n(r.bw.dW[l - 1][i0][j])),
          () => [Object.assign(XP.prod(di, prev[j]), { c: ['partial', 'chain'] })])),
        tex('\\frac{\\partial L}{\\partial b' + ls(l) + '_{' + i + '}} = \\delta' + ls(l) + '_{' + i + '} = ' + n(di))]));
      out.sections.push(sec('up', [k.u(l)], [
        ...w.map((wj, j) => mo(tex('w' + ls(l) + '_{' + i + (j + 1) + '} = ' + n(wj, 6) + ' + (-' + n(s.eta, 6) + '\\cdot' + pn(r.bw.dW[l - 1][i0][j], 6) + ') = ' + n(r2.net.W[l - 1][i0][j], 6)),
          () => XP.step(wj, s.eta, r.bw.dW[l - 1][i0][j], r2.net.W[l - 1][i0][j]))),
        mo(tex('b' + ls(l) + '_{' + i + '} = ' + n(bi, 6) + ' + (-' + n(s.eta, 6) + '\\cdot' + pn(di, 6) + ') = ' + n(r2.net.b[l - 1][i0], 6)), () => XP.step(bi, s.eta, di, r2.net.b[l - 1][i0]))]));
      return out;
    }

    if (sel.type === 'loss') {
      const yh = r.fw.a[Ln];
      out.kicker = X.kind.loss;
      out.title = { mse: '$L = \\tfrac12\\sum_i(\\hat y_i - y_i)^2$', bce: '$L = -\\sum_i\\bigl(y_i\\ln\\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)$', ce: '$L = -\\sum_k y_k\\ln\\hat y_k$' }[s.loss];
      chips([X.chip.outputs, String(s.sizes[Ln])], [X.chip.step, 't = ' + t]);
      out.sections.push(sec('def', [], [txt(X.lossDef[s.loss])]));
      const term = (v, i) => (s.loss === 'mse' ? 0.5 * (v - s.y[i]) ** 2 : s.loss === 'bce' ? -((s.y[i] ? s.y[i] * Math.log(v) : 0) + (1 - s.y[i] ? (1 - s.y[i]) * Math.log(1 - v) : 0)) : (s.y[i] ? -s.y[i] * Math.log(v) : 0));
      /** −ln v по шагам: логарифм, затем знак (у CE — только при y = 1, иначе слагаемое 0). */
      const lnMore = (v, y) => (s.loss === 'ce' && !y ? [{ tex: '0\\cdot\\ln ' + n(v) + ' = 0' }] : [{ tex: '\\ln ' + n(v) + ' = ' + n(Math.log(v)), c: ['ln'] }, { tex: '-(' + n(Math.log(v)) + ') = ' + n(-Math.log(v)), c: [s.loss] }]);
      const ttex = (v, i) => (s.loss === 'mse' ? '\\tfrac12(' + n(v) + ' - ' + pn(s.y[i]) + ')^2' : s.loss === 'bce' ? (s.y[i] === 1 ? '-\\ln ' + n(v) : s.y[i] === 0 ? '-\\ln(1 - ' + n(v) + ')' : '-(' + n(s.y[i]) + '\\ln ' + n(v) + ' + ' + n(1 - s.y[i]) + '\\ln ' + n(1 - v) + ')') : (s.y[i] ? '-\\ln ' + n(v) : '0'));
      out.sections.push(sec('value', [k.loss], [
        { table: { head: X.termsHead, rows: yh.map((v, i) => [String(i + 1) + lby(i), m(ttex(v, i) + ' = ' + n(term(v, i)))]) } },
        mo(yh.length > 1 ? tex('L = ' + yh.map((v, i) => n(term(v, i))).join(' + ') + ' = ' + n(r.L)) : tex('L = ' + n(r.L)),
          () => yh.map((v, i) => ({ tex: ttex(v, i) + ' = ' + n(term(v, i)), c: [s.loss],
            more: s.loss === 'mse' ? XP.mse(v, s.y[i]) : lnMore(s.loss === 'bce' && s.y[i] === 0 ? 1 - v : v, s.y[i]) })).concat(yh.length > 1 ? [{ tex: XP.plus(yh.map((v, i) => term(v, i))) + ' = ' + n(r.L), c: ['sum'] }] : []))]));
      out.sections.push(sec('dloss', [k.d(Ln)], [
        ...yh.map((v, i) => tex('\\frac{\\partial L}{\\partial \\hat y_{' + (i + 1) + '}} = ' + (s.loss === 'mse' ? '\\hat y_{' + (i + 1) + '} - y_{' + (i + 1) + '}' : s.loss === 'bce' ? '\\frac{\\hat y - y}{\\hat y(1 - \\hat y)}' : '-\\frac{y_{' + (i + 1) + '}}{\\hat y_{' + (i + 1) + '}}') + ' = ' + n(r.bw.ga[i])))]));
      const why = s.loss === 'ce' ? X.whyCe : s.loss === 'bce' && s.acts[Ln - 1] === 'sig' ? X.whyBce : s.loss === 'mse' && s.acts[Ln - 1] === 'id' ? X.whyMse : X.whyGen;
      out.sections.push(sec('why', [k.d(Ln)], [txt(why), tex('\\boldsymbol\\delta^{[' + Ln + ']} = ' + vec(r.bw.delta[Ln]))]));
      const g2 = r.bw.dW.reduce((a2, M) => a2 + fro(M) ** 2, 0) + r.bw.db.reduce((a2, v) => a2 + v.reduce((b2, x) => b2 + x * x, 0), 0);
      const pred = -s.eta * g2;
      const real = r2.L - r.L;
      const ratio = r.L / r2.L;
      const steps = [];
      for (let l = 1; l <= Ln; l++) steps.push(k.u(l));
      out.sections.push(sec('after', steps, [txt(X.afterText),
        tex('L^{(' + t + ')} = ' + n(r.L) + ' \\;\\to\\; L^{(' + (t + 1) + ')} = ' + n(r2.L)),
        txt(r2.L < r.L ? X.down(r2.L > 0 ? K.num(ratio, lang, 2) : '∞') : X.up),
        txt(X.predText),
        tex('\\|\\nabla L\\|^2 = ' + n(g2) + ',\\quad -\\eta\\|\\nabla L\\|^2 = ' + n(pred) + ',\\quad \\Delta L = ' + n(real)),
        Math.abs(real - pred) > 0.25 * Math.abs(pred) ? { note: X.far } : txt(X.near)]));
      return out;
    }

    if (sel.type === 'act') {
      const l = sel.l;
      const act = actOf(l);
      const z = r.fw.z[l];
      const a = r.fw.a[l];
      out.kicker = X.kind.act + ' · ' + X.layerN(l);
      out.title = '$\\varphi' + ls(l) + '(z) = ' + ACT_TEX[act] + '$';
      chips([X.chip.act, actName(act)], [X.chip.step, 't = ' + t]);
      out.sections.push(sec('def', [], [txt(X.actDef[act])]));
      if (act !== 'softmax') {
        const zs = z.slice();
        const lo = Math.min(-4, ...zs.map((v) => v - 1));
        const hi = Math.max(4, ...zs.map((v) => v + 1));
        const N = 80;
        const xs = Array.from({ length: N + 1 }, (_, q) => lo + ((hi - lo) * q) / N);
        out.sections.push(sec('plot', [k.f(l)], [{ plot: { act, xs, f: xs.map(ACTF[act]), d: xs.map(ACTD[act]), pts: zs.map((zv, i) => ({ z: zv, a: a[i], d: r.bw.phi[l][i], i: i + 1 })), legend: X.plotLeg } }]));
        out.sections.push(sec('table', [k.f(l)], [{ table: { head: X.actHead, rows: z.map((zv, i) => [String(i + 1), m(n(zv)), m(n(a[i])), m(n(r.bw.phi[l][i]))]) } }]));
      } else {
        out.sections.push(sec('table', [k.f(l)], [
          mo(tex('\\hat{\\mathbf y} = \\mathrm{softmax}(\\mathbf z) = \\frac{1}{' + z.map((zv) => 'e^{' + n(zv) + '}').join(' + ') + '}' + vec(z.map(Math.exp)) + ' = ' + vec(a)),
            () => a.map((av, i) => ({ tex: '\\hat y_{' + (i + 1) + '} = ' + n(av), c: ['softmax'], more: XP.softmax(z, i) }))),
          { table: { head: X.softHead, rows: z.map((zv, i) => [String(i + 1), m(n(zv)), m(n(a[i])), m(n(a[i] * (1 - a[i])))]) } }]));
      }
      out.sections.push(sec('role', [k.d(l)], [txt(X.actRole),
        act === 'softmax' || (l === Ln && r.bw.simple) ? txt(s.loss === 'ce' ? X.whyCe : X.whyBce) : tex('\\boldsymbol\\delta' + ls(l) + ' = ' + (l === Ln ? vec(r.bw.ga) : vec(r.bw.back[l])) + ' \\odot ' + vec(r.bw.phi[l]) + ' = ' + vec(r.bw.delta[l]))]));
      return out;
    }

    if (sel.type === 'edge') {
      const { l, i, j } = sel;
      const w = r.net.W[l - 1][i - 1][j - 1];
      const aj = r.fw.a[l - 1][j - 1];
      const z = r.fw.z[l][i - 1];
      const terms = r.net.W[l - 1][i - 1].map((wj, q) => Math.abs(wj * r.fw.a[l - 1][q]));
      const tot = terms.reduce((x, v) => x + v, 0) + Math.abs(r.net.b[l - 1][i - 1]) || 1;
      const g = r.bw.dW[l - 1][i - 1][j - 1];
      out.kicker = X.kind.edge;
      out.title = X.edgeN(l, i, j) + ': $w' + ls(l) + '_{' + i + j + '} = ' + n(w) + '$';
      chips([X.chip.value, n(w)], [X.chip.step, 't = ' + t]);
      out.sections.push(sec('what', [], [txt(X.edgeWhat(l, i, j))]));
      out.sections.push(sec('fw', [k.f(l)], [
        Object.assign(tex('w' + ls(l) + '_{' + i + j + '}\\,' + aS(l - 1, j) + ' = ' + pn(w) + '\\cdot' + pn(aj) + ' = ' + n(w * aj)), XP ? { more: XP.prod(w, aj).more } : {}),
        txt(X.share(pct(Math.abs(w * aj) / tot))), tex('z' + ls(l) + '_{' + i + '} = ' + n(z))]));
      out.sections.push(sec('grad', [k.g(l)], [Object.assign(tex('\\frac{\\partial L}{\\partial w' + ls(l) + '_{' + i + j + '}} = \\delta' + ls(l) + '_{' + i + '}\\,' + aS(l - 1, j) + ' = ' + pn(r.bw.delta[l][i - 1]) + '\\cdot' + pn(aj) + ' = ' + n(g)), { c: ['partial', 'chain'] }, XP ? { more: XP.prod(r.bw.delta[l][i - 1], aj).more } : {})]));
      out.sections.push(sec('up', [k.u(l)], [mo(tex('w' + ls(l) + '_{' + i + j + '} = ' + n(w, 6) + ' + (-' + n(s.eta, 6) + '\\cdot' + pn(g, 6) + ') = ' + n(r2.net.W[l - 1][i - 1][j - 1], 6)), () => XP.step(w, s.eta, g, r2.net.W[l - 1][i - 1][j - 1]))]));
      return out;
    }
    return null;
  }

  /** Все элементы сети, которые можно выбрать (для тестов и быстрых кнопок). */
  function targets(p) {
    const s = p.dense;
    const Ln = s.sizes.length - 1;
    const list = [{ type: 'input' }];
    for (let l = 1; l <= Ln; l++) {
      list.push({ type: 'layer', l }, { type: 'act', l });
      for (let i = 1; i <= s.sizes[l]; i++) {
        list.push({ type: 'neuron', l, i });
        for (let j = 1; j <= s.sizes[l - 1]; j++) list.push({ type: 'edge', l, i, j });
      }
    }
    list.push({ type: 'loss' });
    return list;
  }

  MC.nnInspect = { details, targets, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
