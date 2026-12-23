/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Разбор по шагам» для задачи, которую решает ученик (MC.nnWalkP).
 *
 * Тот же формат, что у учебного разбора из 20 шагов (walk.js): виды «По шагам» (Назад / Далее, ← →), «Все шаги»
 * (с вопросами), «Для тетради» (только формулы и итоговая таблица) и «Печать» — но для любой сети Dense задачи:
 * число шагов задаёт сама сеть. Один шаг обучения t (итерация) раскладывается так:
 *   1. условие и обозначения;
 *   2. прямой проход — по шагу на каждый нейрон (z и a; у softmax — ещё шаг «softmax слоя»);
 *   3. ошибка L;
 *   4. δ выхода;
 *   5. от выхода назад: градиенты слоя — по шагу на нейрон, затем δ каждого нейрона слоя ниже (по старым весам);
 *   6. обновление — по шагу на слой (θ + (−η·∂L/∂θ));
 *   7. проверка: прямой проход с новыми весами, новая L, ΔL и прогноз −η‖∇L‖².
 * Для сети 2–2–1 это 14 шагов, для 2–3–2 — 20 и т. д. Числа — движок MC.nnArch.dense (runOf), запись — 4 знака
 * (малые — три значащие цифры, как в «Полной расшифровке»); если счёт по округлённым числам даёт другую последнюю
 * цифру, под шагом заметка «Округление». Шаги, чьи шаги ленты ученик ещё не решил, закрыты: «Показать шаг»
 * помечает их подсмотренными (st.seen, минус звезда) — как лист расшифровки. Настройки — mc:nn-walkp {open, view, qa}.
 * Чистая часть (walkOf, countWord) работает в Node; проверка — tests/js/nnwalk.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;
  const H = (...a) => MC.h(...a);

  /* ================================ слова ================================ */
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const TX = {
    ru: {
      title: 'Разбор по шагам — как в тетради', count: (n) => 'Разбор из ' + n + ' ' + ruSteps(n),
      about: (n, arch) => 'Ваша задача целиком: сеть ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Число шагов задаёт сама сеть: по шагу на каждый нейрон в прямом проходе и в обратном, по шагу на обновление каждого слоя. Шаги, которые вы ещё не решили, закрыты.',
      view: 'Вид', views: { steps: 'По шагам', all: 'Все шаги', book: 'Для тетради' }, iter: 'Шаг обучения',
      prev: 'Назад', next: 'Далее', keys: '← → — соседний шаг, Home / End — первый и последний', of: (k, n) => k + ' / ' + n, dot: (k, t) => 'Шаг ' + k + ': ' + t,
      qa: 'Вопросы к этому шагу', qaAll: 'Раскрыть все вопросы', qaNone: 'Свернуть все вопросы',
      print: 'Печать', ask: 'Спросить наставника о шаге', round: 'Округление',
      askText: (k, n, t) => 'Объясни шаг ' + k + ' из ' + n + ' («' + t + '») разбора моей задачи: откуда каждое число и почему так.',
      phase: { given: 'Условие', fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', check: 'Проверка' },
      closed: (s) => 'Закрыто: откроется, когда вы решите шаг «' + s + '».', openOne: 'Показать шаг', openAll: (n) => 'Раскрыть всё (' + n + ')',
      openWarn: 'Показанный шаг выдаёт ответ шага задачи: он будет отмечен как подсмотренный (минус звезда).',
      bookNote: 'Только формулы — удобно переписывать. Пояснения и вопросы — в видах «По шагам» и «Все шаги».',
      table: 'Итог шага обучения: все параметры', th: ['Параметр', 'Было', '$\\partial L/\\partial \\theta$', 'Стало'],
      lossLine: (a, b) => 'Ошибка: $L = ' + a + ' \\;\\to\\; ' + b + '$',
      printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Нейронная сеть»', name: 'Имя', date: 'Дата',
      layer: (l, Ln) => (l === Ln ? 'выходной слой' : 'скрытый слой ' + l), layerG: (l, Ln) => (l === Ln ? 'выходного слоя' : 'скрытого слоя ' + l),
      actName: { id: 'без активации (линейный)', relu: 'ReLU', sig: 'сигмоида', tanh: 'tanh', softmax: 'softmax' },
      lossName: { mse: 'квадратичная ошибка ½Σ(ŷ − y)²', bce: 'перекрёстная энтропия с сигмоидой', ce: 'перекрёстная энтропия с softmax' },
      rnote: (q, a, b) => 'Если считать по уже округлённым числам этого разбора, $' + q + '$ выйдет $' + a + '$; точное значение — $' + b + '$ (его мы и пишем). В тетради верны оба: расхождение — в последней цифре от округления.',
      // заголовки шагов
      tGiven: 'Условие и обозначения',
      tFw: (l, i, Ln, n) => 'Прямой проход: ' + (l === Ln ? (n > 1 ? 'выход ' + i : 'выход') : 'нейрон ' + i + ' слоя ' + l),
      tSoft: (l) => 'Прямой проход: softmax слоя ' + l, tLoss: 'Считаем ошибку', tOut: 'Ошибка выхода δ',
      tGrad: (l, i, Ln, n) => 'Градиенты ' + (l === Ln ? (n > 1 ? 'выхода ' + i : 'выходного нейрона') : 'нейрона ' + i + ' слоя ' + l),
      tDelta: (l, j) => 'Назад к слою ' + l + ': δ нейрона ' + j, tUp: (l, Ln) => 'Обновление: ' + (l === Ln ? 'выходной слой' : 'слой ' + l), tCheck: 'Проверка: прямой проход с новыми весами',
      // пояснения
      pGiven: (arch, act, loss, eta) => 'Сеть ' + arch + '. Активации: ' + act + '. Ошибка — ' + loss + ', шаг обучения $\\eta = ' + eta + '$. Всё, что ниже, получается из этих чисел.',
      pIdx: 'В $W_{ij}$ первый индекс — номер нейрона-получателя, второй — номер входа: $W_{12}$ стоит на ребре «вход 2 → нейрон 1». Номер слоя — в квадратных скобках сверху.',
      pFw: 'Нейрон умножает каждый вход на вес своего ребра, складывает и прибавляет сдвиг — это сумма $z$.',
      pAct: { sig: 'Затем сигмоида сжимает $z$ в число от 0 до 1 — это выход нейрона $a$.', tanh: 'Затем $\\tanh$ сжимает $z$ в число от −1 до 1 — это выход нейрона $a$.', relu: 'Затем ReLU пропускает положительное $z$ как есть, а отрицательное заменяет нулём — это выход нейрона $a$.', id: 'Активации нет: выход нейрона равен самой сумме $z$.', softmax: 'Выход softmax посчитаем, когда будут готовы суммы всех нейронов слоя.' },
      pKeep: 'Запишите и $z$, и $a$ рядом с нейроном: на обратном проходе понадобятся оба.',
      pSoft: 'Softmax превращает суммы слоя в вероятности: каждое $e^{z_i}$ делим на сумму всех. Вероятности положительны и в сумме дают 1.',
      pLoss: { mse: 'Прямой проход закончен: сравниваем ответ сети с правильным. Половина квадрата нужна, чтобы производная вышла без лишней двойки.', bce: 'Прямой проход закончен. Перекрёстная энтропия наказывает уверенный неверный ответ: чем ближе ŷ к неверному краю, тем больше ошибка.', ce: 'Прямой проход закончен. Перекрёстная энтропия смотрит только на вероятность правильного класса: $L = -\\ln p_{\\text{верн}}$.' },
      pOutS: 'Производная ошибки и производная активации выхода сокращаются: $\\delta = \\partial L/\\partial z = \\hat y - y$ — просто разность ответа и правильного.',
      pOut: 'Цепное правило: как ошибка зависит от выхода ($\\partial L/\\partial \\hat y$), умножить на то, как выход зависит от своей суммы $z$ ($\\varphi\'(z)$). Произведение — $\\delta = \\partial L/\\partial z$.',
      pGrad: 'Вес входит в сумму $z$ множителем при своём входе, поэтому $\\partial L/\\partial W_{ij} = \\delta_i\\, a_j$: δ получателя на вход ребра. Сдвиг входит в $z$ с множителем 1 — его градиент равен самому δ.',
      pDelta: 'Нейрон слоя ниже влияет на ошибку через все нейроны слоя выше: складываем «вес ребра × δ получателя» по всем исходящим рёбрам — со старыми весами, — и умножаем на производную своей активации.',
      pRelu0: 'Здесь $z \\le 0$, и ReLU не пропускает сигнал: $\\varphi\'(z) = 0$, поэтому δ нейрона — ноль, и его входящие веса на этом шаге не меняются.',
      pUp: 'Каждый параметр сдвигаем против градиента: $\\theta_1 = \\theta_0 + (-\\eta\\,\\partial L/\\partial \\theta)$. Все градиенты уже посчитаны со старыми весами, поэтому обновлять можно в любом порядке.',
      pCheck: (down, pred) => 'Тот же прямой проход, но с новыми весами. Ошибка ' + (down ? 'уменьшилась' : 'не уменьшилась — шаг η слишком велик для этой точки') + '. Прогноз по градиенту $\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2 = ' + pred + '$ — ' + (down ? 'близок к настоящему при малом η.' : 'отрицателен, но шаг перескочил минимум.'),
      // вопросы
      q: {
        digits: ['Сколько знаков писать в тетради?', 'Каждое промежуточное число пишем с четырьмя знаками после запятой (очень маленькое — с тремя значащими цифрами), а считаем по точным значениям. Если перемножать уже округлённые числа, последняя цифра иногда выходит на единицу другой — такие места отмечены «Округление».'],
        where: ['Где эти числа в тренажёре?', 'Каждый шаг разбора — это шаги ленты задачи: «Прямой проход слоя», «Ошибка», «δ выхода», «Градиенты слоя», «δ скрытого слоя», «Обновление». Здесь они разложены до одного нейрона.'],
        bias: ['Зачем нужен сдвиг $b$?', 'Без сдвига сумма $z$ при нулевых входах всегда 0. Сдвиг двигает порог нейрона — где активация переходит от «малого» к «большому».'],
        sig: ['Почему $\\sigma\'(z) = a(1 - a)$?', 'Производная $\\sigma(z) = 1/(1 + e^{-z})$ равна $e^{-z}/(1 + e^{-z})^2 = \\sigma(z)\\,(1 - \\sigma(z))$. Поэтому на обратном проходе $e$ считать не нужно — хватает уже записанного $a$.'],
        tanh: ['Почему $\\tanh\'(z) = 1 - a^2$?', '$(\\tanh z)\' = 1/\\cosh^2 z = 1 - \\tanh^2 z$ — производная выражается через сам выход $a$.'],
        relu: ['Чему равна производная ReLU?', '1 при $z > 0$ и 0 при $z < 0$ (в самой точке 0 её берут равной 0). Выключенный нейрон не передаёт градиент назад.'],
        half: ['Зачем ½ в ошибке?', 'Производная $\\tfrac12(\\hat y - y)^2$ по $\\hat y$ равна $\\hat y - y$ — двойка сокращается. На минимум это не влияет, а записи короче.'],
        sign: ['Что значит знак δ?', 'δ < 0: если увеличить $z$, ошибка уменьшится. δ > 0: увеличение $z$ ошибку увеличит. Модуль — насколько сильно.'],
        old: ['Почему δ слоя ниже считаем со старыми весами?', 'Все производные берутся в одной точке — при тех весах, с которыми был прямой проход. Новые веса появятся только на шаге обновления.'],
        sum: ['Почему складываем по всем нейронам слоя выше?', 'Выход нейрона идёт по нескольким рёбрам, и по каждому влияет на ошибку. Влияния складываются — это цепное правило для нескольких путей.'],
        minus: ['Почему шаг против градиента?', 'Градиент показывает направление самого быстрого роста ошибки. Нам нужно, чтобы ошибка падала, — значит, идём в обратную сторону, на долю η.'],
        order: ['Можно обновить сначала выходной слой, а потом скрытый?', 'Да: все градиенты уже посчитаны по старым весам. Порядок записи обновлений ни на что не влияет.'],
        pred: ['Откуда прогноз $\\Delta L \\approx -\\eta\\|\\nabla L\\|^2$?', 'Линейное приближение: $\\Delta L \\approx \\nabla L \\cdot \\Delta\\theta$, а $\\Delta\\theta = -\\eta\\nabla L$. Чем меньше η, тем точнее прогноз.'],
      },
    },
    en: {
      title: 'Step by step — as in a notebook', count: (n) => 'Walkthrough in ' + n + ' steps',
      about: (n, arch) => 'Your whole problem: a ' + arch + ' network, one training step — ' + n + ' steps. The network sets the number of steps: one step per neuron in the forward and backward passes, one per layer update. Steps you have not solved yet are closed.',
      view: 'View', views: { steps: 'Step by step', all: 'All steps', book: 'For the notebook' }, iter: 'Training step',
      prev: 'Back', next: 'Next', keys: '← → — the neighbouring step, Home / End — the first and the last', of: (k, n) => k + ' / ' + n, dot: (k, t) => 'Step ' + k + ': ' + t,
      qa: 'Questions about this step', qaAll: 'Open all questions', qaNone: 'Close all questions',
      print: 'Print', ask: 'Ask the tutor about the step', round: 'Rounding',
      askText: (k, n, t) => 'Explain step ' + k + ' of ' + n + ' (“' + t + '”) of the walkthrough of my problem: where every number comes from and why.',
      phase: { given: 'Given', fw: 'Forward pass', bw: 'Backward pass', up: 'Update', check: 'Check' },
      closed: (s) => 'Closed: it opens when you solve the step “' + s + '”.', openOne: 'Show the step', openAll: (n) => 'Open everything (' + n + ')',
      openWarn: 'A shown step gives away the answer of a problem step: it will be marked as peeked (one star less).',
      bookNote: 'Formulas only — easy to copy. Explanations and questions are in the “Step by step” and “All steps” views.',
      table: 'Result of the training step: all parameters', th: ['Parameter', 'Before', '$\\partial L/\\partial \\theta$', 'After'],
      lossLine: (a, b) => 'Loss: $L = ' + a + ' \\;\\to\\; ' + b + '$',
      printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · the “Neural network” trainer', name: 'Name', date: 'Date',
      layer: (l, Ln) => (l === Ln ? 'the output layer' : 'hidden layer ' + l), layerG: (l, Ln) => (l === Ln ? 'the output layer' : 'hidden layer ' + l),
      actName: { id: 'none (linear)', relu: 'ReLU', sig: 'sigmoid', tanh: 'tanh', softmax: 'softmax' },
      lossName: { mse: 'the squared error ½Σ(ŷ − y)²', bce: 'cross-entropy with a sigmoid', ce: 'cross-entropy with softmax' },
      rnote: (q, a, b) => 'If you compute from the already rounded numbers of this walkthrough, $' + q + '$ comes out as $' + a + '$; the exact value is $' + b + '$ (that is what we write). Both are correct in a notebook: the difference is in the last digit, from rounding.',
      tGiven: 'Given and notation',
      tFw: (l, i, Ln, n) => 'Forward pass: ' + (l === Ln ? (n > 1 ? 'output ' + i : 'the output') : 'neuron ' + i + ' of layer ' + l),
      tSoft: (l) => 'Forward pass: softmax of layer ' + l, tLoss: 'Computing the loss', tOut: 'Output error δ',
      tGrad: (l, i, Ln, n) => 'Gradients of ' + (l === Ln ? (n > 1 ? 'output ' + i : 'the output neuron') : 'neuron ' + i + ' of layer ' + l),
      tDelta: (l, j) => 'Back to layer ' + l + ': δ of neuron ' + j, tUp: (l, Ln) => 'Update: ' + (l === Ln ? 'the output layer' : 'layer ' + l), tCheck: 'Check: a forward pass with the new weights',
      pGiven: (arch, act, loss, eta) => 'A ' + arch + ' network. Activations: ' + act + '. The loss is ' + loss + ', the learning rate is $\\eta = ' + eta + '$. Everything below follows from these numbers.',
      pIdx: 'In $W_{ij}$ the first index is the receiving neuron and the second is the input: $W_{12}$ sits on the edge “input 2 → neuron 1”. The layer number is in square brackets at the top.',
      pFw: 'The neuron multiplies every input by the weight of its edge, adds them up and adds the bias — this is the sum $z$.',
      pAct: { sig: 'Then the sigmoid squeezes $z$ into a number between 0 and 1 — this is the output $a$.', tanh: 'Then $\\tanh$ squeezes $z$ into a number between −1 and 1 — this is the output $a$.', relu: 'Then ReLU passes a positive $z$ as it is and replaces a negative one with zero — this is the output $a$.', id: 'There is no activation: the output equals the sum $z$ itself.', softmax: 'The softmax output comes once the sums of all neurons of the layer are ready.' },
      pKeep: 'Write both $z$ and $a$ next to the neuron: the backward pass needs both.',
      pSoft: 'Softmax turns the sums of the layer into probabilities: each $e^{z_i}$ is divided by the sum of all. The probabilities are positive and add up to 1.',
      pLoss: { mse: 'The forward pass is done: we compare the network’s answer with the correct one. The half is there so that the derivative comes out without an extra two.', bce: 'The forward pass is done. Cross-entropy punishes a confident wrong answer: the closer ŷ is to the wrong end, the larger the loss.', ce: 'The forward pass is done. Cross-entropy looks only at the probability of the correct class: $L = -\\ln p_{\\text{true}}$.' },
      pOutS: 'The derivative of the loss and the derivative of the output activation cancel: $\\delta = \\partial L/\\partial z = \\hat y - y$ — just the difference between the answer and the correct value.',
      pOut: 'The chain rule: how the loss depends on the output ($\\partial L/\\partial \\hat y$) times how the output depends on its sum $z$ ($\\varphi\'(z)$). The product is $\\delta = \\partial L/\\partial z$.',
      pGrad: 'A weight enters the sum $z$ as the factor of its input, so $\\partial L/\\partial W_{ij} = \\delta_i\\, a_j$: δ of the receiver times the input of the edge. The bias enters $z$ with factor 1 — its gradient is δ itself.',
      pDelta: 'A neuron of the lower layer affects the loss through every neuron of the layer above: add up “edge weight × δ of the receiver” over all outgoing edges — with the old weights — and multiply by the derivative of its own activation.',
      pRelu0: 'Here $z \\le 0$ and ReLU does not pass the signal: $\\varphi\'(z) = 0$, so the neuron’s δ is zero and its incoming weights do not change at this step.',
      pUp: 'Every parameter moves against the gradient: $\\theta_1 = \\theta_0 + (-\\eta\\,\\partial L/\\partial \\theta)$. All gradients were computed with the old weights, so the order of the updates does not matter.',
      pCheck: (down, pred) => 'The same forward pass, but with the new weights. The loss ' + (down ? 'went down' : 'did not go down — the step η is too big at this point') + '. The gradient forecast $\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2 = ' + pred + '$ ' + (down ? 'is close to the real change when η is small.' : 'is negative, but the step jumped over the minimum.'),
      q: {
        digits: ['How many digits to write in the notebook?', 'Every intermediate number is written with four digits after the decimal point (a very small one with three significant digits), but we compute with the exact values. Multiplying already rounded numbers sometimes changes the last digit by one — such places are marked “Rounding”.'],
        where: ['Where are these numbers in the trainer?', 'Every step of the walkthrough belongs to a step of the problem: “Forward pass of a layer”, “Loss”, “Output δ”, “Gradients of a layer”, “δ of a hidden layer”, “Update”. Here they are broken down to a single neuron.'],
        bias: ['Why do we need the bias $b$?', 'Without a bias the sum $z$ is always 0 when the inputs are 0. The bias shifts the threshold of the neuron — where the activation turns from “small” to “large”.'],
        sig: ['Why is $\\sigma\'(z) = a(1 - a)$?', 'The derivative of $\\sigma(z) = 1/(1 + e^{-z})$ is $e^{-z}/(1 + e^{-z})^2 = \\sigma(z)\\,(1 - \\sigma(z))$. So the backward pass needs no $e$ — the written $a$ is enough.'],
        tanh: ['Why is $\\tanh\'(z) = 1 - a^2$?', '$(\\tanh z)\' = 1/\\cosh^2 z = 1 - \\tanh^2 z$ — the derivative is expressed through the output $a$ itself.'],
        relu: ['What is the derivative of ReLU?', '1 for $z > 0$ and 0 for $z < 0$ (at 0 itself it is taken as 0). A switched-off neuron passes no gradient back.'],
        half: ['Why the ½ in the loss?', 'The derivative of $\\tfrac12(\\hat y - y)^2$ with respect to $\\hat y$ is $\\hat y - y$ — the two cancels. The minimum does not change, and the notation is shorter.'],
        sign: ['What does the sign of δ mean?', 'δ < 0: increasing $z$ decreases the loss. δ > 0: increasing $z$ increases the loss. The absolute value says how strongly.'],
        old: ['Why is δ of the lower layer computed with the old weights?', 'All derivatives are taken at one point — at the weights of the forward pass. The new weights appear only at the update.'],
        sum: ['Why do we add up over all neurons of the layer above?', 'The output of a neuron goes along several edges and affects the loss along each of them. The effects add up — this is the chain rule for several paths.'],
        minus: ['Why a step against the gradient?', 'The gradient points where the loss grows fastest. We want the loss to fall, so we go the opposite way, by a fraction η.'],
        order: ['May I update the output layer first and the hidden one later?', 'Yes: all gradients are already computed with the old weights. The order in which you write the updates changes nothing.'],
        pred: ['Where does the forecast $\\Delta L \\approx -\\eta\\|\\nabla L\\|^2$ come from?', 'The linear approximation: $\\Delta L \\approx \\nabla L \\cdot \\Delta\\theta$, and $\\Delta\\theta = -\\eta\\nabla L$. The smaller η, the more accurate the forecast.'],
      },
    },
    uz: {
      title: 'Qadamma-qadam tahlil — daftardagidek', count: (n) => n + ' qadamli tahlil',
      about: (n, arch) => 'Masalangiz to‘liq: ' + arch + ' tarmoq, bitta o‘qitish qadami — ' + n + ' qadam. Qadamlar sonini tarmoqning o‘zi belgilaydi: to‘g‘ri va teskari o‘tishda har bir neyronga bir qadam, har bir qatlamni yangilashga bir qadam. Siz hali yechmagan qadamlar yopiq.',
      view: 'Ko‘rinish', views: { steps: 'Qadamma-qadam', all: 'Barcha qadamlar', book: 'Daftar uchun' }, iter: 'O‘qitish qadami',
      prev: 'Orqaga', next: 'Keyingi', keys: '← → — qo‘shni qadam, Home / End — birinchi va oxirgi', of: (k, n) => k + ' / ' + n, dot: (k, t) => k + '-qadam: ' + t,
      qa: 'Bu qadamga savollar', qaAll: 'Barcha savollarni ochish', qaNone: 'Barcha savollarni yopish',
      print: 'Chop etish', ask: 'Qadam haqida ustozdan so‘rash', round: 'Yaxlitlash',
      askText: (k, n, t) => 'Masalam tahlilidagi ' + n + ' tadan ' + k + '-qadamni («' + t + '») tushuntir: har bir son qayerdan va nega shunday.',
      phase: { given: 'Shart', fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', up: 'Yangilash', check: 'Tekshiruv' },
      closed: (s) => 'Yopiq: «' + s + '» qadamini yechsangiz ochiladi.', openOne: 'Qadamni ko‘rsatish', openAll: (n) => 'Hammasini ochish (' + n + ')',
      openWarn: 'Ko‘rsatilgan qadam masala qadamining javobini ochadi: u ko‘rib olingan deb belgilanadi (bitta yulduz kam).',
      bookNote: 'Faqat formulalar — ko‘chirib yozish qulay. Izohlar va savollar «Qadamma-qadam» va «Barcha qadamlar» ko‘rinishlarida.',
      table: 'O‘qitish qadami natijasi: barcha parametrlar', th: ['Parametr', 'Edi', '$\\partial L/\\partial \\theta$', 'Bo‘ldi'],
      lossLine: (a, b) => 'Xato: $L = ' + a + ' \\;\\to\\; ' + b + '$',
      printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Neyron tarmoq» mashqi', name: 'Ism', date: 'Sana',
      layer: (l, Ln) => (l === Ln ? 'chiqish qatlami' : l + '-yashirin qatlam'), layerG: (l, Ln) => (l === Ln ? 'chiqish qatlami' : l + '-yashirin qatlam'),
      actName: { id: 'yo‘q (chiziqli)', relu: 'ReLU', sig: 'sigmoida', tanh: 'tanh', softmax: 'softmax' },
      lossName: { mse: 'kvadratik xato ½Σ(ŷ − y)²', bce: 'sigmoida bilan kross-entropiya', ce: 'softmax bilan kross-entropiya' },
      rnote: (q, a, b) => 'Agar bu tahlilning yaxlitlangan sonlari bilan hisoblasangiz, $' + q + '$ $' + a + '$ chiqadi; aniq qiymat — $' + b + '$ (biz shuni yozamiz). Daftarda ikkalasi ham to‘g‘ri: farq yaxlitlash tufayli oxirgi raqamda.',
      tGiven: 'Shart va belgilashlar',
      tFw: (l, i, Ln, n) => 'To‘g‘ri o‘tish: ' + (l === Ln ? (n > 1 ? i + '-chiqish' : 'chiqish') : l + '-qatlamning ' + i + '-neyroni'),
      tSoft: (l) => 'To‘g‘ri o‘tish: ' + l + '-qatlam softmaxi', tLoss: 'Xatoni hisoblaymiz', tOut: 'Chiqish xatosi δ',
      tGrad: (l, i, Ln, n) => (l === Ln ? (n > 1 ? i + '-chiqish' : 'Chiqish neyroni') : l + '-qatlamning ' + i + '-neyroni') + ' gradiyentlari',
      tDelta: (l, j) => 'Orqaga, ' + l + '-qatlamga: ' + j + '-neyron δ si', tUp: (l, Ln) => 'Yangilash: ' + (l === Ln ? 'chiqish qatlami' : l + '-qatlam'), tCheck: 'Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish',
      pGiven: (arch, act, loss, eta) => arch + ' tarmoq. Aktivatsiyalar: ' + act + '. Xato — ' + loss + ', o‘qitish qadami $\\eta = ' + eta + '$. Quyidagi hamma narsa shu sonlardan chiqadi.',
      pIdx: '$W_{ij}$ da birinchi indeks — qabul qiluvchi neyron raqami, ikkinchisi — kirish raqami: $W_{12}$ «2-kirish → 1-neyron» qirrasida turadi. Qatlam raqami — yuqorida kvadrat qavslarda.',
      pFw: 'Neyron har bir kirishni o‘z qirrasining vazniga ko‘paytiradi, qo‘shadi va siljishni qo‘shadi — bu $z$ yig‘indi.',
      pAct: { sig: 'Keyin sigmoida $z$ ni 0 va 1 orasidagi songa siqadi — bu neyron chiqishi $a$.', tanh: 'Keyin $\\tanh$ $z$ ni −1 va 1 orasidagi songa siqadi — bu neyron chiqishi $a$.', relu: 'Keyin ReLU musbat $z$ ni o‘zgarishsiz o‘tkazadi, manfiyini nol bilan almashtiradi — bu neyron chiqishi $a$.', id: 'Aktivatsiya yo‘q: chiqish $z$ yig‘indining o‘ziga teng.', softmax: 'Softmax chiqishini qatlamning barcha yig‘indilari tayyor bo‘lganda hisoblaymiz.' },
      pKeep: '$z$ ni ham, $a$ ni ham neyron yoniga yozib qo‘ying: teskari o‘tishda ikkalasi kerak.',
      pSoft: 'Softmax qatlam yig‘indilarini ehtimollarga aylantiradi: har bir $e^{z_i}$ ni barchasining yig‘indisiga bo‘lamiz. Ehtimollar musbat va yig‘indisi 1.',
      pLoss: { mse: 'To‘g‘ri o‘tish tugadi: tarmoq javobini to‘g‘ri javob bilan solishtiramiz. Yarim hosila ortiqcha ikkisiz chiqishi uchun kerak.', bce: 'To‘g‘ri o‘tish tugadi. Kross-entropiya ishonchli noto‘g‘ri javobni jazolaydi: ŷ noto‘g‘ri chetga qanchalik yaqin bo‘lsa, xato shuncha katta.', ce: 'To‘g‘ri o‘tish tugadi. Kross-entropiya faqat to‘g‘ri sinf ehtimoliga qaraydi: $L = -\\ln p_{\\text{to‘g‘ri}}$.' },
      pOutS: 'Xato hosilasi va chiqish aktivatsiyasi hosilasi qisqaradi: $\\delta = \\partial L/\\partial z = \\hat y - y$ — javob va to‘g‘ri qiymat ayirmasi.',
      pOut: 'Zanjir qoidasi: xato chiqishga qanday bog‘liq ($\\partial L/\\partial \\hat y$) ko‘paytirilgan chiqish o‘z $z$ yig‘indisiga qanday bog‘liq ($\\varphi\'(z)$). Ko‘paytma — $\\delta = \\partial L/\\partial z$.',
      pGrad: 'Vazn $z$ yig‘indiga o‘z kirishi oldidagi ko‘paytuvchi sifatida kiradi, shuning uchun $\\partial L/\\partial W_{ij} = \\delta_i\\, a_j$: qabul qiluvchining δ si ko‘paytirilgan qirra kirishi. Siljish $z$ ga 1 ko‘paytuvchi bilan kiradi — uning gradiyenti δ ning o‘zi.',
      pDelta: 'Pastki qatlam neyroni xatoga yuqori qatlamning barcha neyronlari orqali ta’sir qiladi: barcha chiquvchi qirralar bo‘yicha «qirra vazni × qabul qiluvchi δ si» ni qo‘shamiz — eski vaznlar bilan — va o‘z aktivatsiyasi hosilasiga ko‘paytiramiz.',
      pRelu0: 'Bu yerda $z \\le 0$ va ReLU signalni o‘tkazmaydi: $\\varphi\'(z) = 0$, shuning uchun neyron δ si nol va uning kiruvchi vaznlari bu qadamda o‘zgarmaydi.',
      pUp: 'Har bir parametrni gradiyentga qarshi siljitamiz: $\\theta_1 = \\theta_0 + (-\\eta\\,\\partial L/\\partial \\theta)$. Barcha gradiyentlar eski vaznlar bilan hisoblangan, shuning uchun yangilash tartibi muhim emas.',
      pCheck: (down, pred) => 'O‘sha to‘g‘ri o‘tish, lekin yangi vaznlar bilan. Xato ' + (down ? 'kamaydi' : 'kamaymadi — bu nuqtada η qadam juda katta') + '. Gradiyent bo‘yicha bashorat $\\Delta L \\approx -\\eta\\,\\|\\nabla L\\|^2 = ' + pred + '$ ' + (down ? '— kichik η da haqiqiy o‘zgarishga yaqin.' : '— manfiy, lekin qadam minimumdan sakrab o‘tdi.'),
      q: {
        digits: ['Daftarga nechta xona yozish kerak?', 'Har bir oraliq sonni verguldan keyin to‘rtta xona bilan yozamiz (juda kichigini — uchta qiymatli raqam bilan), hisoblashni esa aniq qiymatlar bilan qilamiz. Yaxlitlangan sonlarni ko‘paytirsangiz, oxirgi raqam ba’zan birga farq qiladi — bunday joylar «Yaxlitlash» deb belgilangan.'],
        where: ['Bu sonlar mashqda qayerda?', 'Tahlilning har bir qadami masala tasmasining qadamlariga tegishli: «Qatlamning to‘g‘ri o‘tishi», «Xato», «Chiqish δ si», «Qatlam gradiyentlari», «Yashirin qatlam δ si», «Yangilash». Bu yerda ular bitta neyrongacha ochilgan.'],
        bias: ['$b$ siljish nima uchun kerak?', 'Siljishsiz kirishlar nol bo‘lganda $z$ har doim 0. Siljish neyron chegarasini suradi — aktivatsiya «kichik» dan «katta» ga o‘tadigan joyni.'],
        sig: ['Nega $\\sigma\'(z) = a(1 - a)$?', '$\\sigma(z) = 1/(1 + e^{-z})$ ning hosilasi $e^{-z}/(1 + e^{-z})^2 = \\sigma(z)\\,(1 - \\sigma(z))$. Shuning uchun teskari o‘tishda $e$ kerak emas — yozilgan $a$ yetarli.'],
        tanh: ['Nega $\\tanh\'(z) = 1 - a^2$?', '$(\\tanh z)\' = 1/\\cosh^2 z = 1 - \\tanh^2 z$ — hosila chiqish $a$ ning o‘zi orqali ifodalanadi.'],
        relu: ['ReLU hosilasi nimaga teng?', '$z > 0$ da 1, $z < 0$ da 0 (0 nuqtaning o‘zida 0 deb olinadi). O‘chgan neyron gradiyentni orqaga o‘tkazmaydi.'],
        half: ['Xatoda ½ nima uchun?', '$\\tfrac12(\\hat y - y)^2$ ning $\\hat y$ bo‘yicha hosilasi $\\hat y - y$ — ikki qisqaradi. Minimum o‘zgarmaydi, yozuv esa qisqaroq.'],
        sign: ['δ ishorasi nimani bildiradi?', 'δ < 0: $z$ ni oshirsak, xato kamayadi. δ > 0: $z$ ni oshirish xatoni oshiradi. Moduli — qanchalik kuchli.'],
        old: ['Nega pastki qatlam δ sini eski vaznlar bilan hisoblaymiz?', 'Barcha hosilalar bitta nuqtada olinadi — to‘g‘ri o‘tishdagi vaznlarda. Yangi vaznlar faqat yangilashda paydo bo‘ladi.'],
        sum: ['Nega yuqori qatlamning barcha neyronlari bo‘yicha qo‘shamiz?', 'Neyron chiqishi bir nechta qirra bo‘ylab ketadi va har biri orqali xatoga ta’sir qiladi. Ta’sirlar qo‘shiladi — bu bir nechta yo‘l uchun zanjir qoidasi.'],
        minus: ['Nega qadam gradiyentga qarshi?', 'Gradiyent xato eng tez o‘sadigan tomonni ko‘rsatadi. Bizga xato kamayishi kerak — demak, teskari tomonga, η ulushida boramiz.'],
        order: ['Avval chiqish qatlamini, keyin yashirinni yangilasa bo‘ladimi?', 'Ha: barcha gradiyentlar eski vaznlar bilan hisoblangan. Yangilashlarni yozish tartibi hech narsani o‘zgartirmaydi.'],
        pred: ['$\\Delta L \\approx -\\eta\\|\\nabla L\\|^2$ bashorati qayerdan?', 'Chiziqli yaqinlashtirish: $\\Delta L \\approx \\nabla L \\cdot \\Delta\\theta$, $\\Delta\\theta = -\\eta\\nabla L$ esa. η qanchalik kichik bo‘lsa, bashorat shuncha aniq.'],
      },
    },
  };
  const tx = (lang) => TX[lang] || TX.ru;

  /* ================================ разбор задачи ================================ */
  /**
   * Шаги разбора итерации t задачи p (kind dense): [{n, of, id, phase, title, tex[], text[], qa[], round[], keys[], hl, gphase}],
   * а ещё таблица параметров и L до и после шага. K — набор чисел ядра (G.KIT: ntex, pn, plain).
   */
  function walkOf(p, lang, t, K) {
    const A = MC.nnArch.dense;
    const s = p.dense;
    const X = tx(lang);
    const N = A.names(s);
    const { Ln, nL } = N;
    const it = A.runOf(s, t + 1);
    const r = it[t];
    const r2 = it[t + 1];
    const net = r.net;
    const fw = r.fw;
    const bw = r.bw;
    const eta = s.eta;
    // малые числа — три значащие цифры (как в «Полной расшифровке»), остальные — 4 знака
    const dg = (x) => (x && Math.abs(x) < 0.01 ? Math.max(4, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : 4);
    const nt = (x) => K.ntex(x, lang, dg(x));
    const pn = (x) => K.pn(x, lang, dg(x));
    const gv = (x) => K.ntex(x, lang, 8); // данные условия — как заданы
    const gp = (x) => K.pn(x, lang, 8);
    /** Число так, как оно записано в разборе (для счёта «по тетради»). */
    const rv = (x) => (Math.abs(x) >= 1e6 || (x && Math.abs(x) < 1e-4) ? x : Number(x.toFixed(dg(x))));
    const seq = (a) => a.reduce((u, v) => u + v, 0);
    const sumTex = (vals) => vals.map((v, k) => (k === 0 ? nt(v) : v < 0 ? ' - ' + nt(-v) : ' + ' + nt(v))).join('');
    const act = (l) => s.acts[l - 1];
    const tt = t;
    const fk = (l, u) => 'f' + l + '_' + u;
    const steps = [];
    const qa = (...keys) => keys.map((k) => ({ q: X.q[k][0], a: [X.q[k][1]] }));
    /** Заметка «Округление»: точное a и посчитанное по записанным числам b отличаются в записи. */
    const rounds = [];
    const chk = (qTex, exact, fromShown) => {
      if (!Number.isFinite(fromShown) || nt(exact) === nt(fromShown)) return;
      rounds.push(X.rnote(qTex, nt(fromShown), nt(exact)));
    };
    const add = (o) => {
      steps.push(Object.assign({ text: [], qa: [], round: rounds.splice(0), hl: null, gphase: 'fw' }, o));
    };
    const ACTWORD = s.acts.map((a, k) => (k === Ln - 1 ? X.layer(Ln, Ln) : X.layer(k + 1, Ln)) + ' — ' + X.actName[a]).join('; ');

    // ---------- 1. условие
    {
      const tex = [];
      tex.push((N.n0 > 1 ? s.x.map((v, j) => N.xT(j + 1) + ' = ' + gv(v)).join(',\\quad ') : N.xT(1) + ' = ' + gv(s.x[0])) + '\\qquad ' + s.y.map((v, i) => N.yT(i + 1) + ' = ' + gv(v)).join(',\\quad '));
      for (let l = 1; l <= Ln; l++) {
        for (let i = 1; i <= s.sizes[l]; i++) {
          tex.push(net.W[l - 1][i - 1].map((w, j) => N.WT(l, i, j + 1, tt) + ' = ' + (t ? nt(w) : gv(w))).join(',\\ ') + ',\\quad ' + N.bT(l, i, tt) + ' = ' + (t ? nt(net.b[l - 1][i - 1]) : gv(net.b[l - 1][i - 1])));
        }
      }
      tex.push('z' + '^{[l]}_{i} = \\sum_j W^{[l]}_{ij}\\, a^{[l-1]}_{j} + b^{[l]}_{i},\\qquad a^{[l]}_{i} = \\varphi^{[l]}\\bigl(z^{[l]}_{i}\\bigr),\\qquad a^{[0]} = \\mathbf x');
      const LF = { mse: 'L = \\tfrac12\\sum_i (\\hat y_i - y_i)^2', bce: 'L = -\\sum_i \\bigl(y_i \\ln \\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)', ce: 'L = -\\sum_i y_i \\ln \\hat y_i' };
      tex.push(LF[s.loss] + ',\\qquad \\eta = ' + gv(eta));
      const q = qa('digits', 'where');
      if (s.acts.includes('sig')) q.push(...qa('sig'));
      if (s.acts.includes('tanh')) q.push(...qa('tanh'));
      if (s.acts.includes('relu')) q.push(...qa('relu'));
      add({ id: 'given', phase: 'given', title: X.tGiven, tex, text: [X.pGiven(A.archShort(s), ACTWORD, X.lossName[s.loss], gv(eta)), X.pIdx], qa: q, keys: [], hl: null, gphase: 'fw' });
    }

    // ---------- 2. прямой проход: по нейрону
    for (let l = 1; l <= Ln; l++) {
      const Aa = act(l);
      const prev = fw.a[l - 1];
      const n = s.sizes[l];
      for (let i = 1; i <= n; i++) {
        const row = net.W[l - 1][i - 1];
        const b = net.b[l - 1][i - 1];
        const zv = fw.z[l][i - 1];
        const av = fw.a[l][i - 1];
        const prevShown = prev.map((v) => (l === 1 ? v : rv(v)));
        const prods = row.map((w, j) => w * prev[j]);
        const tex = [
          N.zT(l, i, tt) + ' = ' + row.map((_, j) => N.WT(l, i, j + 1, tt) + N.aT(l - 1, j + 1, tt)).join(' + ') + ' + ' + N.bT(l, i, tt),
          '= ' + row.map((w, j) => pn(w) + '\\cdot ' + (l === 1 ? gp(prev[j]) : pn(prev[j]))).join(' + ') + ' + ' + pn(b),
          '= ' + sumTex(prods.concat([b])) + ' = ' + nt(zv),
        ];
        chk(N.zT(l, i, tt), zv, seq(row.map((w, j) => rv(w) * prevShown[j])) + rv(b));
        const ai = N.aT(l, i, tt);
        const zi = N.zT(l, i, tt);
        if (Aa === 'sig') {
          tex.push(ai + ' = \\sigma(' + zi + ') = \\frac{1}{1 + e^{-' + zi + '}} = \\frac{1}{1 + e^{' + nt(-zv) + '}} = \\frac{1}{1 + ' + nt(Math.exp(-zv)) + '} = ' + nt(av));
          chk(ai, av, 1 / (1 + rv(Math.exp(-rv(zv)))));
        } else if (Aa === 'tanh') {
          tex.push(ai + ' = \\tanh ' + zi + ' = \\frac{e^{' + zi + '} - e^{-' + zi + '}}{e^{' + zi + '} + e^{-' + zi + '}} = \\tanh(' + nt(zv) + ') = ' + nt(av));
          chk(ai, av, Math.tanh(rv(zv)));
        } else if (Aa === 'relu') {
          tex.push(ai + ' = \\max(0,\\ ' + zi + ') = \\max(0,\\ ' + nt(zv) + ') = ' + nt(av));
        }
        const text = [X.pFw, X.pAct[Aa]];
        if (Aa !== 'id' && Aa !== 'softmax') text.push(X.pKeep);
        const q = qa('bias');
        if (X.q[Aa]) q.push(...qa(Aa));
        add({ id: 'fw-' + l + '-' + i, phase: 'fw', title: X.tFw(l, i, Ln, n), tex, text, qa: q, keys: [fk(l, tt)], hl: { layer: l, node: i, edges: 'in' }, gphase: 'fw' });
      }
      if (Aa === 'softmax') {
        const z = fw.z[l];
        const ex = z.map(Math.exp);
        const S = seq(ex);
        const zk = 'z' + '^{[' + l + ']' + (tt ? '(' + tt + ')' : '') + '}_{k}';
        const tex = [
          z.map((zz, k) => 'e^{' + N.zT(l, k + 1, tt) + '} = e^{' + nt(zz) + '} = ' + nt(ex[k])).join(',\\quad '),
          '\\sum_k e^{' + zk + '} = ' + ex.map(nt).join(' + ') + ' = ' + nt(S),
        ];
        for (let i = 1; i <= n; i++) tex.push(N.aT(l, i, tt) + ' = \\frac{e^{' + N.zT(l, i, tt) + '}}{\\sum_k e^{' + zk + '}} = \\frac{' + nt(ex[i - 1]) + '}{' + nt(S) + '} = ' + nt(fw.a[l][i - 1]));
        add({ id: 'soft-' + l, phase: 'fw', title: X.tSoft(l), tex, text: [X.pSoft], qa: [], keys: [fk(l, tt)], hl: { layer: l }, gphase: 'fw' });
      }
    }

    // ---------- 3. ошибка
    {
      const yh = fw.a[Ln];
      const tex = [];
      if (s.loss === 'mse') {
        const br = (x) => (nL > 1 ? '\\Bigl(' + x + '\\Bigr)' : x);
        tex.push(N.LT(tt) + ' = \\tfrac12' + br(yh.map((_, i) => '(' + N.yh(i + 1, tt) + ' - ' + N.yT(i + 1) + ')^2').join(' + ')));
        tex.push('= \\tfrac12' + br(yh.map((v, i) => '(' + nt(v) + ' - ' + gp(s.y[i]) + ')^2').join(' + ')));
        tex.push('= \\tfrac12' + (nL > 1 ? '\\Bigl(' + yh.map((v, i) => pn(v - s.y[i]) + '^2').join(' + ') + '\\Bigr)' : '\\cdot ' + pn(yh[0] - s.y[0]) + '^2') + ' = \\tfrac12\\cdot ' + nt(seq(yh.map((v, i) => (v - s.y[i]) ** 2))) + ' = ' + nt(r.L));
        chk(N.LT(tt), r.L, 0.5 * seq(yh.map((v, i) => rv(rv(v) - s.y[i]) ** 2)));
      } else if (s.loss === 'bce') {
        tex.push(N.LT(tt) + ' = -\\sum_i \\bigl(y_i \\ln \\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)');
        tex.push('= ' + yh.map((v, i) => (s.y[i] ? '-' + (s.y[i] === 1 ? '' : gp(s.y[i]) + '\\cdot ') + '\\ln ' + nt(v) : '') + (1 - s.y[i] ? '-' + (1 - s.y[i] === 1 ? '' : gp(1 - s.y[i]) + '\\cdot ') + '\\ln(1 - ' + nt(v) + ')' : '')).join(' ') + ' = ' + nt(r.L));
      } else {
        const k = s.y.findIndex((v) => v === 1);
        tex.push(N.LT(tt) + ' = -\\sum_i y_i \\ln \\hat y_i = -\\ln ' + N.yh(k + 1, tt) + ' = -\\ln ' + nt(yh[k]) + ' = ' + nt(r.L));
      }
      add({ id: 'loss', phase: 'fw', title: X.tLoss, tex, text: [X.pLoss[s.loss]], qa: s.loss === 'mse' ? qa('half') : [], keys: ['loss_' + tt], hl: { layer: Ln }, gphase: 'fw' });
    }

    // ---------- 4. δ выхода
    {
      const yh = fw.a[Ln];
      const tex = [];
      const Ao = act(Ln);
      for (let i = 1; i <= nL; i++) {
        const d = bw.delta[Ln][i - 1];
        const dT = N.dT(Ln, i, tt);
        if (bw.simple) {
          tex.push(dT + ' = \\frac{\\partial ' + N.LT(tt) + '}{\\partial ' + N.zT(Ln, i, tt) + '} = ' + N.yh(i, tt) + ' - ' + N.yT(i) + ' = ' + nt(yh[i - 1]) + ' - ' + gp(s.y[i - 1]) + ' = ' + nt(d));
          chk(dT, d, rv(yh[i - 1]) - s.y[i - 1]);
        } else {
          const ga = bw.ga[i - 1];
          const ph = bw.phi[Ln][i - 1];
          const gaT = s.loss === 'mse' ? N.yh(i, tt) + ' - ' + N.yT(i) + ' = ' + nt(yh[i - 1]) + ' - ' + gp(s.y[i - 1]) : '\\frac{' + N.yh(i, tt) + ' - ' + N.yT(i) + '}{' + N.yh(i, tt) + '(1 - ' + N.yh(i, tt) + ')}';
          tex.push('\\frac{\\partial ' + N.LT(tt) + '}{\\partial ' + N.yh(i, tt) + '} = ' + gaT + ' = ' + nt(ga));
          if (Ao !== 'id') {
            const zi = N.zT(Ln, i, tt);
            const ai = N.yh(i, tt);
            const phT = Ao === 'sig' ? ai + '(1 - ' + ai + ') = ' + nt(yh[i - 1]) + '\\cdot ' + nt(1 - yh[i - 1]) : Ao === 'tanh' ? '1 - \\bigl(' + ai + '\\bigr)^2 = 1 - ' + pn(yh[i - 1]) + '^2' : '[\\,' + zi + ' > 0\\,]';
            tex.push("\\varphi'(" + zi + ') = ' + phT + ' = ' + nt(ph));
            tex.push(dT + ' = \\frac{\\partial ' + N.LT(tt) + '}{\\partial ' + N.yh(i, tt) + "}\\cdot \\varphi'(" + zi + ') = ' + pn(ga) + '\\cdot ' + pn(ph) + ' = ' + nt(d));
            chk(dT, d, rv(ga) * rv(ph));
          } else tex.push(dT + ' = \\frac{\\partial ' + N.LT(tt) + '}{\\partial ' + N.yh(i, tt) + '} = ' + nt(d));
        }
      }
      const simple = bw.simple || (s.loss === 'mse' && Ao === 'id');
      add({ id: 'delta-out', phase: 'bw', title: X.tOut, tex, text: [simple ? X.pOutS : X.pOut], qa: qa('sign'), keys: ['o_' + tt], hl: { layer: Ln }, gphase: 'bw' });
    }

    // ---------- 5. назад: градиенты слоя, затем δ слоя ниже
    for (let l = Ln; l >= 1; l--) {
      const n = s.sizes[l];
      const prev = fw.a[l - 1];
      for (let i = 1; i <= n; i++) {
        const d = bw.delta[l][i - 1];
        const dT = N.dT(l, i, tt);
        const tex = prev.map((av, j) => {
          const g = bw.dW[l - 1][i - 1][j];
          const q = N.dL(N.WT(l, i, j + 1, tt), tt);
          chk(q, g, rv(d) * (l === 1 ? av : rv(av)));
          return q + ' = ' + dT + '\\, ' + N.aT(l - 1, j + 1, tt) + ' = ' + pn(d) + '\\cdot ' + (l === 1 ? gp(av) : pn(av)) + ' = ' + nt(g);
        });
        tex.push(N.dL(N.bT(l, i, tt), tt) + ' = ' + dT + ' = ' + nt(d));
        add({ id: 'grad-' + l + '-' + i, phase: 'bw', title: X.tGrad(l, i, Ln, n), tex, text: [X.pGrad], qa: [], keys: ['g' + l + '_' + tt], hl: { layer: l, node: i, edges: 'in' }, gphase: 'bw' });
      }
      if (l === 1) break;
      const lo = l - 1;
      const Al = act(lo);
      for (let j = 1; j <= s.sizes[lo]; j++) {
        const back = bw.back[lo][j - 1];
        const ph = bw.phi[lo][j - 1];
        const d = bw.delta[lo][j - 1];
        const zj = N.zT(lo, j, tt);
        const aj = N.aT(lo, j, tt);
        const up = net.W[l - 1].map((row, i) => [row[j - 1], bw.delta[l][i]]);
        const bkT = '\\sum_i W' + '^{[' + l + ']' + (tt ? '(' + tt + ')' : '') + '}_{i' + j + '}\\,\\delta' + '^{[' + l + ']' + (tt ? '(' + tt + ')' : '') + '}_{i}';
        const tex = [
          '\\frac{\\partial ' + N.LT(tt) + '}{\\partial ' + aj + '} = ' + bkT + ' = ' + up.map((_, i) => N.WT(l, i + 1, j, tt) + N.dT(l, i + 1, tt)).join(' + '),
          '= ' + up.map(([w, dd]) => pn(w) + '\\cdot ' + pn(dd)).join(' + ') + ' = ' + nt(back),
        ];
        chk('\\partial ' + N.LT(tt) + '/\\partial ' + aj, back, seq(up.map(([w, dd]) => rv(w) * rv(dd))));
        const phT = Al === 'sig' ? aj + '(1 - ' + aj + ') = ' + nt(fw.a[lo][j - 1]) + '\\cdot ' + nt(1 - fw.a[lo][j - 1]) : Al === 'tanh' ? '1 - \\bigl(' + aj + '\\bigr)^2 = 1 - ' + pn(fw.a[lo][j - 1]) + '^2' : Al === 'relu' ? '[\\,' + zj + ' > 0\\,] = [\\,' + nt(fw.z[lo][j - 1]) + ' > 0\\,]' : '1';
        tex.push("\\varphi'(" + zj + ') = ' + phT + (Al === 'id' ? '' : ' = ' + nt(ph)));
        tex.push(N.dT(lo, j, tt) + ' = \\frac{\\partial ' + N.LT(tt) + '}{\\partial ' + aj + "}\\cdot \\varphi'(" + zj + ') = ' + pn(back) + '\\cdot ' + pn(ph) + ' = ' + nt(d));
        chk(N.dT(lo, j, tt), d, rv(back) * rv(ph));
        const text = [X.pDelta];
        if (Al === 'relu' && ph === 0) text.push(X.pRelu0);
        add({ id: 'delta-' + lo + '-' + j, phase: 'bw', title: X.tDelta(lo, j), tex, text, qa: qa('old', 'sum'), keys: ['d' + lo + '_' + tt], hl: { layer: lo, node: j, edges: 'out' }, gphase: 'bw' });
      }
    }

    // ---------- 6. обновление: по слою
    const nextNet = r2.net;
    const ng = { s: 0 };
    for (let l = Ln; l >= 1; l--) {
      const tex = [];
      const t1 = tt + 1;
      net.W[l - 1].forEach((row, i) => row.forEach((w, j) => {
        const g = bw.dW[l - 1][i][j];
        const nw = nextNet.W[l - 1][i][j];
        ng.s += g * g;
        tex.push(N.WT(l, i + 1, j + 1, t1) + ' = ' + (t ? nt(w) : gv(w)) + ' + (-' + gp(eta) + '\\cdot ' + pn(g) + ') = ' + (t ? nt(w) : gv(w)) + ' + ' + pn(-eta * g) + ' = ' + nt(nw));
        chk(N.WT(l, i + 1, j + 1, t1), nw, (t ? rv(w) : w) + rv(-eta * rv(g)));
      }));
      net.b[l - 1].forEach((b, i) => {
        const g = bw.db[l - 1][i];
        const nb = nextNet.b[l - 1][i];
        ng.s += g * g;
        tex.push(N.bT(l, i + 1, t1) + ' = ' + (t ? nt(b) : gv(b)) + ' + (-' + gp(eta) + '\\cdot ' + pn(g) + ') = ' + (t ? nt(b) : gv(b)) + ' + ' + pn(-eta * g) + ' = ' + nt(nb));
        chk(N.bT(l, i + 1, t1), nb, (t ? rv(b) : b) + rv(-eta * rv(g)));
      });
      add({ id: 'up-' + l, phase: 'up', title: X.tUp(l, Ln), tex, text: [X.pUp], qa: l === Ln ? qa('minus', 'order') : [], keys: ['u' + l + '_' + tt], hl: { layer: l, edges: 'in' }, gphase: 'up' });
    }

    // ---------- 7. проверка
    {
      const t1 = tt + 1;
      const tex = [];
      for (let l = 1; l <= Ln; l++) {
        const v = r2.fw.a[l];
        tex.push(v.length === 1 ? N.aT(l, 1, t1) + ' = ' + nt(v[0]) : N.aV(l, t1) + ' = \\begin{bmatrix}' + v.map(nt).join(' \\\\ ') + '\\end{bmatrix}');
      }
      const dL = r2.L - r.L;
      const pred = -eta * ng.s;
      tex.push(N.LT(t1) + ' = ' + nt(r2.L) + ',\\qquad \\Delta L = ' + nt(r2.L) + ' - ' + pn(r.L) + ' = ' + nt(dL));
      tex.push('-\\eta\\,\\|\\nabla L\\|^2 = -' + gp(eta) + '\\cdot ' + nt(ng.s) + ' = ' + nt(pred));
      const keys = [];
      for (let l = 1; l <= Ln; l++) keys.push(fk(l, t1));
      keys.push('loss_' + t1);
      add({ id: 'check', phase: 'check', title: X.tCheck, tex, text: [X.pCheck(dL < 0, nt(pred))], qa: qa('pred'), keys, hl: null, gphase: 're' });
    }

    // таблица параметров: выход сначала, как в учебном разборе
    const table = [];
    for (let l = Ln; l >= 1; l--) {
      net.W[l - 1].forEach((row, i) => row.forEach((w, j) => table.push({ tex: N.WT(l, i + 1, j + 1, tt), was: w, g: bw.dW[l - 1][i][j], now: nextNet.W[l - 1][i][j], key: 'u' + l + '_' + tt })));
      net.b[l - 1].forEach((b, i) => table.push({ tex: N.bT(l, i + 1, tt), was: b, g: bw.db[l - 1][i], now: nextNet.b[l - 1][i], key: 'u' + l + '_' + tt }));
    }
    const of = steps.length;
    steps.forEach((x, k) => { x.n = k + 1; x.of = of; });
    return { t, count: of, steps, table, L0: r.L, L1: r2.L, arch: A.archShort(s), nt, gv };
  }

  /* ================================ вид в карточке задачи ================================ */
  const VIEWS = ['steps', 'all', 'book'];
  /**
   * Другие архитектуры: ADAPT[kind] = {single?, walkOf(p, lang, t, K), views() → рисунок с netSvg, TX: {язык: свои строки}, core() → ядро}.
   * Разбор «Рекуррентной сети» — trainers/rnn/walk.js.
   */
  const ADAPT = {
    dense: { walkOf, views: () => MC.nnViews, TX: {}, core: () => MC.nnTrainer._pure },
  };
  /** o.solo — самостоятельный раздел страницы: разбор открыт целиком, без шагов ленты и звёзд. */
  function mount(p, o = {}) {
    const AD = p && ADAPT[p.kind];
    if (!AD || o.exam || !MC.nnArch || !MC.nnArch[p.kind]) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = Object.assign({}, tx(lang), AD.TX[lang] || AD.TX.ru);
    const G = o.G || AD.core();
    const K = G.KIT;
    const pref = Object.assign({ open: false, view: 'steps', qa: false }, MC.storage.get('nn-walkp', {}) || {});
    if (!VIEWS.includes(pref.view)) pref.view = 'steps';
    const savePref = () => MC.storage.set('nn-walkp', pref);
    const ui = { t: 0, step: 1 };
    const U = () => (AD.single ? 1 : Math.max(1, G.updatesOf(p))); // single — у разбора нет итераций обучения (токенизатор)
    const icon = (n) => MC.ui.icon(n);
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
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), 'data-k': String(k) }, names[k] != null ? names[k] : String(k));
        b.addEventListener('click', () => on(k));
        return b;
      })));

    const el = o.solo ? H('div', { class: 'nn-wkp solo' }) : H('details', { class: 'nn-sheet nn-wkp' });
    if (pref.open || o.solo) el.open = true;
    const badge = H('span', { class: 'nn-wk-count' });
    el.append(H(o.solo ? 'p' : 'summary', { class: o.solo ? 'nn-wk-solo' : 'nn-sheet-sum' }, o.solo ? null : H('span', { class: 'nn-sheet-t' }, X.title), ' ', badge));
    const box = H('div', { class: 'nn-wk nn-wkp-in', tabindex: '-1' });
    const bar = H('div', { class: 'nn-wk-bar' });
    const body = H('div', { class: 'nn-wk-body' });
    box.append(bar, body);
    el.append(box);
    let W = null; // разбор текущей итерации

    const planOf = () => new Map(G.plan(p, o.mode || 'guided', lang).map((x) => [x.key, x]));
    function state() {
      W = AD.walkOf(p, lang, ui.t, K);
      const plan = planOf();
      const st = G.stOf(p);
      const open = (k) => !!o.solo || !plan.has(k) || !!st.ok[k] || !!(st.seen && st.seen[k]);
      // шаг ленты → первый шаг разбора, где его числа появляются
      const first = new Map();
      W.steps.forEach((x) => {
        x.shut = x.keys.filter((k) => !open(k));
        x.stepTitle = x.shut.length ? (plan.get(x.shut[0]) || {}).title || x.shut[0] : '';
        x.keys.forEach((k) => { if (!first.has(k)) first.set(k, x.n); });
      });
      W.open = open;
      W.first = first;
      ui.step = Math.min(Math.max(1, ui.step), W.count);
      badge.replaceChildren(icon('book'), X.count(W.count));
    }
    /** Рисунок шага: фаза шага, известны числа открытых шагов ленты, которые разбор уже прошёл. */
    function fig(x, width) {
      const V = AD.views();
      if (!V) return null;
      const upto = x ? x.n : W.count;
      const known = (k) => !k || (W.open(k) && (!W.first.has(k) || W.first.get(k) <= upto));
      const phase = x ? x.gphase : 'fw';
      const box2 = H('div', { class: 'nn-net-wrap nn-sheet-net nn-wkp-net' });
      box2.append(V.netSvg(p, ui.t, phase, { lang, known, hl: x && x.hl ? Object.assign({ phase }, x.hl) : null, width: Math.min(width, 860) }));
      return box2;
    }
    function reveal(keys) {
      if (o.reveal) o.reveal(keys);
      render();
    }
    function shutBox(x) {
      const b = MC.ui.button(X.openOne, { small: true, icon: 'eye' });
      b.title = X.openWarn;
      b.addEventListener('click', () => reveal(x.shut));
      return H('div', { class: 'nn-item-shut' }, rich('span', null, X.closed(x.stepTitle)), b);
    }
    function qaBlock(x, openAll) {
      if (!x.qa.length) return null;
      return H('div', { class: 'nn-wk-qa' }, H('p', { class: 'nn-wk-qh' }, X.qa), x.qa.map((q) => {
        const d = H('details', { class: 'nn-wk-q' });
        if (openAll) d.open = true;
        d.append(rich('summary', null, q.q), H('div', { class: 'nn-wk-qb' }, q.a.map((a) => rich('p', null, a))));
        return d;
      }));
    }
    function stepCard(x, opts = {}) {
      const out = [H('h3', { class: 'nn-wk-h' }, H('span', { class: 'nn-wk-num' }, X.of(x.n, x.of)), ' · ', H('span', null, x.title),
        opts.badge ? H('span', { class: 'nn-wk-ph ph-' + x.phase }, X.phase[x.phase]) : null)];
      if (x.shut.length) {
        out.push(shutBox(x));
        return out;
      }
      out.push(H('div', { class: 'nn-wk-math' }, x.tex.map(tex)));
      if (!opts.formulasOnly) {
        x.text.forEach((t) => out.push(rich('p', 'nn-wk-p', t)));
        x.round.forEach((t) => out.push(H('div', { class: 'nn-wk-round' }, H('span', { class: 'nn-wk-rh' }, X.round), rich('p', null, t))));
        const q = qaBlock(x, opts.qaOpen);
        if (q) out.push(q);
      } else x.round.forEach((t) => out.push(rich('p', 'nn-wk-rn', X.round + ': ' + t)));
      return out;
    }
    function askBtn(x) {
      if (!o.ask || x.shut.length) return null;
      const b = H('button', { type: 'button', class: 'tr-link nn-wk-ask' }, icon('chat'), X.ask);
      b.addEventListener('click', () => o.ask(X.askText(x.n, x.of, x.title)));
      return b;
    }
    function head() {
      const ctl = [seg(X.view, VIEWS, X.views, pref.view, (k) => { pref.view = k; savePref(); render(); })];
      const n = U();
      if (n > 1) ctl.push(seg(X.iter, Array.from({ length: n }, (_, k) => k), {}, ui.t, (k) => { ui.t = k; ui.step = 1; render(); }));
      const acts = [];
      const shut = [...new Set(W.steps.flatMap((x) => x.shut))];
      if (shut.length) {
        const b = MC.ui.button(X.openAll(W.steps.filter((x) => x.shut.length).length), { small: true, icon: 'eye' });
        b.title = X.openWarn;
        b.addEventListener('click', () => reveal(shut));
        acts.push(b);
      }
      const pr = MC.ui.button(X.print, { small: true, icon: 'download', onclick: printSheet });
      acts.push(pr);
      bar.replaceChildren(H('div', { class: 'nn-wk-top' }, rich('span', 'nn-wk-about', (o.solo && X.aboutSolo ? X.aboutSolo : X.about)(W.count, W.arch))),
        H('div', { class: 'nn-wk-ctls' }, ctl, H('div', { class: 'nn-wk-acts' }, acts)));
    }
    const width = () => box.clientWidth || el.clientWidth || 720;
    function viewSteps() {
      const x = W.steps[ui.step - 1];
      const go = (k) => {
        ui.step = Math.min(Math.max(1, k), W.count);
        render();
        box.focus({ preventScroll: true });
      };
      const prev = MC.ui.button(X.prev, { small: true, icon: 'back', onclick: () => go(ui.step - 1) });
      const next = MC.ui.button(X.next, { small: true, kind: 'primary', onclick: () => go(ui.step + 1) });
      next.append(icon('arrow'));
      prev.disabled = ui.step === 1;
      next.disabled = ui.step === W.count;
      const dots = H('div', { class: 'nn-wk-dots', role: 'group', 'aria-label': X.count(W.count) }, W.steps.map((s) => {
        const b = H('button', { type: 'button', class: 'nn-wk-dot ph-' + s.phase + (s.n === ui.step ? ' cur' : s.n < ui.step ? ' past' : '') + (s.shut.length ? ' shut' : ''), 'aria-label': X.dot(s.n, s.title), 'aria-current': s.n === ui.step ? 'step' : null, title: X.dot(s.n, s.title) });
        b.addEventListener('click', () => go(s.n));
        return b;
      }));
      const nav = H('div', { class: 'nn-wk-nav' }, H('div', { class: 'nn-wk-btns' }, prev, next), dots, H('span', { class: 'nn-wk-ph ph-' + x.phase }, X.phase[x.phase]));
      body.replaceChildren(...[fig(x, width()), nav, H('div', { class: 'nn-wk-step' }, stepCard(x), H('p', { class: 'nn-wk-keys tr-note-small' }, X.keys, ' ', askBtn(x)))].filter(Boolean));
    }
    function viewAll() {
      const allOpen = !!pref.qa;
      const tog = H('button', { type: 'button', class: 'tr-link nn-wk-qtog' }, icon(allOpen ? 'up' : 'down'), allOpen ? X.qaNone : X.qaAll);
      tog.addEventListener('click', () => { pref.qa = !pref.qa; savePref(); render(); });
      const w = Math.min(width(), 760);
      body.replaceChildren(H('div', { class: 'nn-wk-allbar' }, tog), ...W.steps.map((x) => H('article', { class: 'nn-wk-art' }, ...[fig(x, w), ...stepCard(x, { badge: true, qaOpen: allOpen })].filter(Boolean))));
    }
    function summaryTable() {
      const known = W.steps.every((x) => !x.shut.length);
      if (!known || !W.table) return null;
      const head2 = H('tr', null, X.th.map((h) => rich('th', null, h)));
      const rows = W.table.map((r) => H('tr', null, rich('td', null, '$' + r.tex + '$'), rich('td', null, '$' + (ui.t ? W.nt(r.was) : W.gv(r.was)) + '$'), rich('td', null, '$' + W.nt(r.g) + '$'), rich('td', null, '$' + W.nt(r.now) + '$')));
      return H('div', { class: 'nn-wk-sum' }, H('h3', { class: 'nn-wk-h' }, X.table), H('div', { class: 'table-wrap' }, H('table', { class: 'data nn-wk-tbl' }, H('thead', null, head2), H('tbody', null, rows))),
        rich('p', 'nn-wk-p', X.lossLine(W.nt(W.L0), W.nt(W.L1))));
    }
    function viewBook() {
      const w = Math.min(width(), 760);
      body.replaceChildren(...[rich('p', 'nn-wk-note tr-note-small', X.bookNote), fig(W.steps[0], w),
        H('ol', { class: 'nn-wk-book' }, W.steps.map((x) => H('li', { class: 'nn-wk-bi' }, stepCard(x, { formulasOnly: true })))),
        summaryTable()].filter(Boolean));
    }
    function render() {
      if (!el.open) return;
      state();
      head();
      box.dataset.view = pref.view;
      if (pref.view === 'all') viewAll();
      else if (pref.view === 'book') viewBook();
      else viewSteps();
    }
    function printSheet() {
      const old = doc.querySelector('.nn-wk-sheet');
      if (old) old.remove();
      const keepTheme = doc.documentElement.getAttribute('data-theme');
      const book = pref.view === 'book';
      const sheet = H('div', { class: 'nn-wk-sheet', 'aria-hidden': 'true' },
        H('header', { class: 'nn-wk-ph-head' }, H('div', null, H('strong', null, p.title || W.arch), H('span', null, X.printSub(W.count))),
          H('div', { class: 'nn-wk-who' }, H('span', null, X.name + ': ____________________'), H('span', null, X.date + ': ____________'))),
        fig(W.steps[0], 700),
        W.steps.map((x) => H('section', { class: 'nn-wk-pr-step' }, stepCard(x, { badge: true, formulasOnly: book, qaOpen: !book && !!pref.qa }))),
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
      const k = { ArrowLeft: ui.step - 1, ArrowRight: ui.step + 1, Home: 1, End: W.count }[e.key];
      if (k == null) return;
      e.preventDefault();
      const nk = Math.min(Math.max(1, k), W.count);
      if (nk === ui.step) return;
      ui.step = nk;
      render();
      box.focus({ preventScroll: true });
    });
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      savePref();
      render();
    });
    let ro = null;
    // до вставки в страницу ширина неизвестна (берётся 720): первый замер сверяется с ней, иначе телефон получит мелкий рисунок
    let narrow = width() < 520;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const nw = width() < 520;
        if (nw !== narrow) render();
        narrow = nw;
      });
      ro.observe(el);
    }
    // счётчик шагов виден и у закрытого блока
    W = AD.walkOf(p, lang, 0, K);
    badge.replaceChildren(icon('book'), X.count(W.count));
    render();
    return { el, update: () => render(), destroy: () => { if (ro) ro.disconnect(); } };
  }

  MC.nnWalkP = { TX, ADAPT, walkOf, mount };
})(typeof window !== 'undefined' ? window : globalThis);
