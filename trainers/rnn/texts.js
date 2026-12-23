/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: тексты плагина MC.nnArch.rnn на трёх языках — названия шагов, вводные, подсказки,
 * узнаваемые ошибки, справка полей, условие, памятка, итог, проверка задач, схема ответа ИИ. Числа — только из движка
 * (rnn.js). Подключается сразу после rnn.js. TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = MC.nnArch.rnn;
  const R = String.raw;
  const { dims, names, runOf, readSpec, numErrors, archShort, yOf, OUTS, LOSSES, ACTS, YMODES } = A;
  const L3 = (lang) => (lang === 'en' || lang === 'uz' ? lang : 'ru');

  /* Обозначения в текстах — под размеры задачи, как в формулах: вектор полужирный, при размере 1 — обычная буква;
   * матрица 1×1 — строчная буква без транспонирования, ⊙ между числами — «·»; при линейном выходе o — это ŷ.
   * Величины с номером элемента (h_j, v_{ij}, δ_{t,i}) и φ'(z) не меняются. */
  const TOKEN = /\\(?:operatorname|text|mathsf|mathrm)\{[^}]*\}|\\varphi'\(z\)|(\\hat y|\\delta\^\{\\circ\}|\\delta(?![a-z])|\\odot)|\\[A-Za-z]+|([UWVxhzobcy])|_(?:\{[^}]*\}|[A-Za-z0-9])/g;
  const TAIL = /^(\^\{\\mathsf T\})?(_(?:\{[^}]*\}|[A-Za-z0-9]))?(\^\{\\mathsf T\})?/;
  function vecTex(tex, s) {
    const d = dims(s);
    const len = { x: d.nI, h: d.nH, z: d.nH, b: d.nH, '\\delta': d.nH, o: d.nO, y: d.nO, c: d.nO, '\\hat y': d.nO, '\\delta^{\\circ}': d.nO };
    const cells = { U: d.nH * d.nI, W: d.nH, V: d.nO * d.nH };
    const src = tex.replace(/\\hat\{\\mathbf y\}/g, '\\hat y').replace(/\\mathbf ([a-z])/g, '$1').replace(/\\boldsymbol\\delta/g, '\\delta');
    let out = '';
    let at = 0;
    TOKEN.lastIndex = 0;
    for (let m = TOKEN.exec(src); m; m = TOKEN.exec(src)) {
      out += src.slice(at, m.index);
      at = TOKEN.lastIndex;
      let q = m[1] || m[2];
      if (!q) out += m[0];
      else if (q === '\\odot') out += d.nH > 1 ? q : '\\cdot';
      else {
        const [all, t1 = '', sub = '', t2 = ''] = TAIL.exec(src.slice(at));
        at += all.length;
        TOKEN.lastIndex = at;
        const elem = /,|^_\{?[ijk]/.test(sub);
        if (q === 'o' && s.out === 'id') q = '\\hat y';
        if (cells[q]) out += cells[q] === 1 ? q.toLowerCase() + sub : q + t1 + sub + t2;
        else if (elem || len[q] === 1) out += q + sub;
        else out += (q === '\\hat y' ? '\\hat{\\mathbf y}' : q.startsWith('\\delta') ? '\\boldsymbol' + q : '\\mathbf ' + q) + sub + t1 + t2;
      }
    }
    return out + src.slice(at);
  }
  const vecText = (t, s) => String(t).replace(/\$([^$]+)\$/g, (_, tex) => '$' + vecTex(tex, s) + '$');
  /** То же для таблицы текстов: строки, списки и функции, которые возвращают строки. */
  function vecAll(x, s) {
    if (typeof x === 'string') return vecText(x, s);
    if (typeof x === 'function') return (...a) => vecAll(x(...a), s);
    if (Array.isArray(x)) return x.map((q) => vecAll(q, s));
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, vecAll(v, s)]));
    return x;
  }

  const ACT_NAME = {
    ru: { relu: 'ReLU', sig: 'сигмоида', tanh: 'tanh', id: 'линейный', softmax: 'softmax' },
    en: { relu: 'ReLU', sig: 'sigmoid', tanh: 'tanh', id: 'linear', softmax: 'softmax' },
    uz: { relu: 'ReLU', sig: 'sigmoida', tanh: 'tanh', id: 'chiziqli', softmax: 'softmax' },
  };
  const LOSS_NAME = {
    ru: { mse: R`квадратичные $\tfrac12\sum_i(\hat y_i - y_i)^2$`, bce: R`бинарная перекрёстная энтропия $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, ce: R`перекрёстная энтропия $-\sum_i y_i\ln\hat y_i$` },
    en: { mse: R`squared $\tfrac12\sum_i(\hat y_i - y_i)^2$`, bce: R`binary cross-entropy $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, ce: R`cross-entropy $-\sum_i y_i\ln\hat y_i$` },
    uz: { mse: R`kvadratik $\tfrac12\sum_i(\hat y_i - y_i)^2$`, bce: R`binar kross-entropiya $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, ce: R`kross-entropiya $-\sum_i y_i\ln\hat y_i$` },
  };
  const itRu = (n) => (n ? ' (шаг\u00a0' + (n + 1) + ')' : '');
  const itEn = (n) => (n ? ' (step\u00a0' + (n + 1) + ')' : '');
  const itUz = (n) => (n ? ' (' + (n + 1) + '-qadam)' : '');
  const T = {
    ru: {
      title: 'Рекуррентная сеть',
      summary: 'Тренажёр: рекуррентная сеть (RNN) по косточкам — ячейка на каждом шаге последовательности, скрытое состояние, выход и потери, обратное распространение во времени (BPTT), обрезка градиента и шаг обучения; каждое число расшифровано.',
      kind: 'Простая ячейка (RNN)',
      kindDesc: R`Ячейка $h_t = \varphi(U x_t + W h_{t-1} + b)$ с одними и теми же весами на каждом шаге, выход $o_t = V h_t + c$; обратный проход идёт назад во времени: $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$.`,
      levels: [
        { name: 'Простой', desc: 'Одно число в скрытом состоянии, 2–3 шага времени, один ответ в конце и квадратичные потери; первые LSTM и GRU.' },
        { name: 'Средний', desc: 'Состояние из двух чисел или ответ на каждом шаге, сигмоида и перекрёстная энтропия, ненулевые начальные состояние и память.' },
        { name: 'Сложный', desc: 'Входы «one-hot», softmax на каждом шаге, 4 шага времени, обрезка градиента по норме, два шага обучения.' },
      ],
      task: (n, all, clip) => (n === 0 ? 'Сделайте прямой проход по всей последовательности, посчитайте потери и обратным проходом во времени найдите градиенты всех параметров' + (clip ? ', их норму и множитель обрезки' : '') + '.' : 'Сделайте ' + (n === 1 ? 'один шаг обучения' : n + ' шага обучения') + ': прямой проход по последовательности, потери, обратный проход во времени, ' + (clip ? 'обрезка градиента, ' : '') + 'обновление всех параметров и проверка с новыми весами.') + (all ? ' Ответ сеть даёт на каждом шаге времени, потери складываются.' : ' Ответ один — после последнего шага времени.'),
      arch: 'Устройство', lossL: 'Потери', data: 'Данные', start: 'Начальные параметры', step: 'шаг', seqL: 'последовательность из', stepsL: (n) => n + ' шагов', state: 'состояние', out: 'выход', last: 'ответ после последнего шага', each: 'ответ на каждом шаге', sum: 'сумма по шагам времени', clip: 'обрезка градиента по норме, порог', target: 'правильный ответ', targets: 'правильные ответы',
      cell: (t, n) => (n ? 'Проверка: ' : '') + (n ? 'ячейка' : 'Ячейка') + ' в момент $t = ' + t + '$: $z_{' + t + '}$ и $h_{' + t + '}$',
      outS: (n, all) => (n ? 'Проверка: ' : '') + (n ? 'ответ' : 'Ответ') + (all ? 'ы сети на каждом шаге' : ' сети после последнего шага'),
      loss: (n) => (n ? 'Проверка: потери после шага ' + n : 'Ошибка и потери'),
      dout: (n) => R`Обратный проход: ошибка выхода $\delta^{\circ} = \frac{\partial L}{\partial o}$` + itRu(n),
      gv: (n) => R`Градиенты выходного слоя: $\frac{\partial L}{\partial V}$, $\frac{\partial L}{\partial c}$` + itRu(n),
      bptt: (t, TT, n) => 'Назад во времени, $t = ' + t + '$: $\\frac{\\partial L}{\\partial h_{' + t + '}}$ и $\\delta_{' + t + '}$' + itRu(n),
      gu: (n) => R`Градиенты общих весов — сумма по времени: $\frac{\partial L}{\partial U}$, $\frac{\partial L}{\partial W}$, $\frac{\partial L}{\partial b}$` + itRu(n),
      clipS: (n) => R`Обрезка градиента: норма $\|\nabla L\|$ и множитель $\kappa$` + itRu(n),
      upv: (n) => 'Обновление выходного слоя (шаг\u00a0' + (n + 1) + ')',
      uph: (n) => 'Обновление ячейки (шаг\u00a0' + (n + 1) + ')',
      moreNote: (n) => (n === 0 ? 'По условию — один прямой и обратный проход. Хотите обучать дальше — создайте следующий шаг: ' : 'По условию — ' + (n === 1 ? '1 шаг обучения' : n + ' шага обучения') + '. Хотите ещё — создайте следующий шаг: ') + R`обновление всех параметров $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ и прямой проход по последовательности после него.`,
    },
    en: {
      title: 'Recurrent network',
      summary: 'Practice: a recurrent network (RNN) bone by bone — the cell at every step of a sequence, the hidden state, the output and the loss, backpropagation through time (BPTT), gradient clipping and a training step; every number decoded.',
      kind: 'Simple cell (RNN)',
      kindDesc: R`The cell $h_t = \varphi(U x_t + W h_{t-1} + b)$ with the same weights at every step, the output $o_t = V h_t + c$; the backward pass goes back in time: $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$.`,
      levels: [
        { name: 'Easy', desc: 'One number in the hidden state, 2–3 time steps, a single answer at the end and squared loss; the first LSTM and GRU.' },
        { name: 'Medium', desc: 'A state of two numbers or an answer at every step, sigmoid and cross-entropy, a non-zero initial state and memory.' },
        { name: 'Hard', desc: 'One-hot inputs, softmax at every step, 4 time steps, gradient clipping by norm, two training steps.' },
      ],
      task: (n, all, clip) => (n === 0 ? 'Do the forward pass over the whole sequence, compute the loss and find the gradients of all parameters by the backward pass through time' + (clip ? ', their norm and the clipping factor' : '') + '.' : 'Make ' + (n === 1 ? 'one training step' : n + ' training steps') + ': the forward pass over the sequence, the loss, the backward pass through time, ' + (clip ? 'gradient clipping, ' : '') + 'the update of all parameters and a check with the new weights.') + (all ? ' The network answers at every time step, the losses add up.' : ' There is one answer — after the last time step.'),
      arch: 'Structure', lossL: 'Loss', data: 'Data', start: 'Initial parameters', step: 'step', seqL: 'a sequence of', stepsL: (n) => n + ' steps', state: 'state', out: 'output', last: 'the answer after the last step', each: 'an answer at every step', sum: 'summed over the time steps', clip: 'gradient clipping by norm, threshold', target: 'correct answer', targets: 'correct answers',
      cell: (t, n) => (n ? 'Check: the' : 'The') + ' cell at time $t = ' + t + '$: $z_{' + t + '}$ and $h_{' + t + '}$',
      outS: (n, all) => (n ? 'Check: the' : 'The') + ' network’s answer' + (all ? 's at every step' : ' after the last step'),
      loss: (n) => (n ? 'Check: loss after step ' + n : 'Error and loss'),
      dout: (n) => R`Backward pass: the output error $\delta^{\circ} = \frac{\partial L}{\partial o}$` + itEn(n),
      gv: (n) => R`Gradients of the output layer: $\frac{\partial L}{\partial V}$, $\frac{\partial L}{\partial c}$` + itEn(n),
      bptt: (t, TT, n) => 'Back in time, $t = ' + t + '$: $\\frac{\\partial L}{\\partial h_{' + t + '}}$ and $\\delta_{' + t + '}$' + itEn(n),
      gu: (n) => R`Gradients of the shared weights — a sum over time: $\frac{\partial L}{\partial U}$, $\frac{\partial L}{\partial W}$, $\frac{\partial L}{\partial b}$` + itEn(n),
      clipS: (n) => R`Gradient clipping: the norm $\|\nabla L\|$ and the factor $\kappa$` + itEn(n),
      upv: (n) => 'Update of the output layer (step\u00a0' + (n + 1) + ')',
      uph: (n) => 'Update of the cell (step\u00a0' + (n + 1) + ')',
      moreNote: (n) => (n === 0 ? 'The problem asks for one forward and backward pass. Want to train further — create the next step: ' : 'The problem asks for ' + (n === 1 ? '1 training step' : n + ' training steps') + '. Want more — create the next step: ') + R`the update of all parameters $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ and a forward pass over the sequence after it.`,
    },
    uz: {
      title: 'Rekurrent tarmoq',
      summary: 'Mashq: rekurrent tarmoq (RNN) mayda detallarigacha — ketma-ketlikning har bir qadamidagi yacheyka, yashirin holat, chiqish va yo‘qotish, vaqt bo‘ylab teskari tarqalish (BPTT), gradiyentni qirqish va o‘qitish qadami; har bir son ochib beriladi.',
      kind: 'Oddiy yacheyka (RNN)',
      kindDesc: R`Har bir qadamda bir xil vaznli yacheyka $h_t = \varphi(U x_t + W h_{t-1} + b)$, chiqish $o_t = V h_t + c$; teskari o‘tish vaqt bo‘ylab orqaga ketadi: $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$.`,
      levels: [
        { name: 'Oson', desc: 'Yashirin holatda bitta son, 2–3 vaqt qadami, oxirida bitta javob va kvadratik yo‘qotish; birinchi LSTM va GRU.' },
        { name: 'O‘rta', desc: 'Ikki sonli holat yoki har qadamda javob, sigmoida va kross-entropiya, noldan farqli boshlang‘ich holat va xotira.' },
        { name: 'Qiyin', desc: 'One-hot kirishlar, har qadamda softmax, 4 vaqt qadami, gradiyentni norma bo‘yicha qirqish, ikki o‘qitish qadami.' },
      ],
      task: (n, all, clip) => (n === 0 ? 'Butun ketma-ketlik bo‘ylab to‘g‘ri o‘tishni bajaring, yo‘qotishni hisoblang va vaqt bo‘ylab teskari o‘tish bilan barcha parametrlar gradiyentlarini' + (clip ? ', ularning normasi va qirqish ko‘paytuvchisini' : '') + ' toping.' : n + ' ta o‘qitish qadamini bajaring: ketma-ketlik bo‘ylab to‘g‘ri o‘tish, yo‘qotish, vaqt bo‘ylab teskari o‘tish, ' + (clip ? 'gradiyentni qirqish, ' : '') + 'barcha parametrlarni yangilash va yangi vaznlar bilan tekshiruv.') + (all ? ' Tarmoq har bir vaqt qadamida javob beradi, yo‘qotishlar qo‘shiladi.' : ' Javob bitta — oxirgi vaqt qadamidan keyin.'),
      arch: 'Tuzilishi', lossL: 'Yo‘qotish', data: 'Ma’lumotlar', start: 'Boshlang‘ich parametrlar', step: 'qadam', seqL: 'ketma-ketlik:', stepsL: (n) => n + ' qadam', state: 'holat', out: 'chiqish', last: 'oxirgi qadamdan keyingi javob', each: 'har qadamda javob', sum: 'vaqt qadamlari bo‘yicha yig‘indi', clip: 'gradiyentni norma bo‘yicha qirqish, chegara', target: 'to‘g‘ri javob', targets: 'to‘g‘ri javoblar',
      cell: (t, n) => (n ? 'Tekshiruv: ' : '') + '$t = ' + t + '$ vaqtdagi yacheyka: $z_{' + t + '}$ va $h_{' + t + '}$',
      outS: (n, all) => (n ? 'Tekshiruv: tarmoqning ' : 'Tarmoqning ') + (all ? 'har qadamdagi javoblari' : 'oxirgi qadamdan keyingi javobi'),
      loss: (n) => (n ? 'Tekshiruv: ' + n + '-qadamdan keyingi yo‘qotish' : 'Xatolik va yo‘qotish'),
      dout: (n) => R`Teskari o‘tish: chiqish xatosi $\delta^{\circ} = \frac{\partial L}{\partial o}$` + itUz(n),
      gv: (n) => R`Chiqish qatlami gradiyentlari: $\frac{\partial L}{\partial V}$, $\frac{\partial L}{\partial c}$` + itUz(n),
      bptt: (t, TT, n) => 'Vaqt bo‘ylab orqaga, $t = ' + t + '$: $\\frac{\\partial L}{\\partial h_{' + t + '}}$ va $\\delta_{' + t + '}$' + itUz(n),
      gu: (n) => R`Umumiy vaznlar gradiyentlari — vaqt bo‘yicha yig‘indi: $\frac{\partial L}{\partial U}$, $\frac{\partial L}{\partial W}$, $\frac{\partial L}{\partial b}$` + itUz(n),
      clipS: (n) => R`Gradiyentni qirqish: $\|\nabla L\|$ norma va $\kappa$ ko‘paytuvchi` + itUz(n),
      upv: (n) => 'Chiqish qatlamini yangilash (' + (n + 1) + '-qadam)',
      uph: (n) => 'Yacheykani yangilash (' + (n + 1) + '-qadam)',
      moreNote: (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish. Davom ettirmoqchi bo‘lsangiz, keyingi qadamni yarating: ' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami. Davom ettirish uchun keyingi qadamni yarating: ') + R`barcha parametrlarni yangilash $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ va undan keyin ketma-ketlik bo‘ylab to‘g‘ri o‘tish.`,
    },
  };
  const TL = (lang) => T[L3(lang)];
  const rnOf = (X) => ({ cell: X.cell, out: X.outS, loss: X.loss, dout: X.dout, gv: X.gv, bptt: X.bptt, gu: X.gu, clip: X.clipS, upv: X.upv, uph: X.uph });

  const phiHint = {
    ru: { relu: R`$\operatorname{ReLU}'(z) = [z > 0]$ — 1 при $z > 0$, иначе 0.`, sig: R`$\sigma'(z) = h(1 - h)$ — через уже найденное $h$.`, tanh: R`$\tanh'(z) = 1 - h^2$ — через уже найденное $h$.` },
    en: { relu: R`$\operatorname{ReLU}'(z) = [z > 0]$ — 1 for $z > 0$, otherwise 0.`, sig: R`$\sigma'(z) = h(1 - h)$ — from the $h$ you already have.`, tanh: R`$\tanh'(z) = 1 - h^2$ — from the $h$ you already have.` },
    uz: { relu: R`$\operatorname{ReLU}'(z) = [z > 0]$ — $z > 0$ da 1, aks holda 0.`, sig: R`$\sigma'(z) = h(1 - h)$ — topilgan $h$ orqali.`, tanh: R`$\tanh'(z) = 1 - h^2$ — topilgan $h$ orqali.` },
  };
  const outHint = {
    ru: (s) => (s.out === 'id' ? R`Выход линейный, потери квадратичные: ошибка выхода — разность $\delta^{\circ} = \hat y - y$.` : s.out === 'sig' && s.loss === 'mse' ? R`Сигмоида с квадратичными потерями: $\delta^{\circ} = (\hat y - y)\,\hat y(1 - \hat y)$ — разность умножается на производную сигмоиды.` : R`Ошибка выхода — производная потерь по $o$ (до активации выхода). Для этой пары «выход + потери» всё сокращается: $\delta^{\circ} = \hat y - y$.`),
    en: (s) => (s.out === 'id' ? R`The output is linear and the loss is squared: the output error is the difference $\delta^{\circ} = \hat y - y$.` : s.out === 'sig' && s.loss === 'mse' ? R`A sigmoid with squared loss: $\delta^{\circ} = (\hat y - y)\,\hat y(1 - \hat y)$ — the difference is multiplied by the sigmoid’s derivative.` : R`The output error is the derivative of the loss with respect to $o$ (before the output activation). For this “output + loss” pair everything cancels: $\delta^{\circ} = \hat y - y$.`),
    uz: (s) => (s.out === 'id' ? R`Chiqish chiziqli, yo‘qotish kvadratik: chiqish xatosi — ayirma $\delta^{\circ} = \hat y - y$.` : s.out === 'sig' && s.loss === 'mse' ? R`Kvadratik yo‘qotishli sigmoida: $\delta^{\circ} = (\hat y - y)\,\hat y(1 - \hat y)$ — ayirma sigmoida hosilasiga ko‘paytiriladi.` : R`Chiqish xatosi — yo‘qotishning $o$ bo‘yicha hosilasi (chiqish aktivatsiyasigacha). Bu «chiqish + yo‘qotish» juftida hammasi qisqaradi: $\delta^{\circ} = \hat y - y$.`),
  };

  const oneCell = (p) => p.rnn.h0.length === 1 && p.rnn.x[0].length === 1;
  const oneOut = (p) => p.rnn.h0.length === 1 && p.rnn.V.length === 1;

  const tables = {
    STR: {},
    INTRO: {
      ru: {
        'rnn.cell': (_, __, p) => R`Ячейка смешивает новый вход и память: $z_t = U x_t + W h_{t-1} + b$, затем $h_t = \varphi(z_t)$. ` + (oneCell(p) ? 'Веса' : 'Матрицы') + R` $U$, $W$ и сдвиг $b$ — те же, что на всех других шагах.`,
        'rnn.out': (_, __, p) => R`Ответ читается из состояния: $o_t = V h_t + c$` + (p.rnn.out === 'id' ? ' — выход линейный, активации нет.' : ', затем активация выхода.'),
        'rnn.loss': R`Сравните ответ с правильным $y$. Если ответов несколько, потери шагов времени складываются: $L = \sum_t L_t$.`,
        'rnn.dout': R`Обратный проход начинается с выходов: $\delta^{\circ}_t = \frac{\partial L}{\partial o_t}$.`,
        'rnn.gv': R`Слой выхода общий для всех шагов с ответом, поэтому его градиент — сумма: $\frac{\partial L}{\partial V} = \sum_t \delta^{\circ}_t h_t^{\mathsf T}$, $\frac{\partial L}{\partial c} = \sum_t \delta^{\circ}_t$.`,
        'rnn.bptt': R`Состояние $h_t$ влияет на потери двумя путями: через ответ этого шага и через следующее состояние. Оба вклада складываются: $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$, затем $\delta_t = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)$.`,
        'rnn.gu': R`Одни и те же $U$, $W$, $b$ работали на каждом шаге — их градиент собирает вклад каждого шага: $\frac{\partial L}{\partial U} = \sum_t\delta_t x_t^{\mathsf T}$, $\frac{\partial L}{\partial W} = \sum_t\delta_t h_{t-1}^{\mathsf T}$, $\frac{\partial L}{\partial b} = \sum_t\delta_t$.`,
        'rnn.clip': R`Градиент рекуррентной сети может «взорваться». Все градиенты вместе — один вектор; если его длина больше порога $\tau$, вектор укорачивают до $\tau$, не меняя направления: $\kappa = \min\bigl(1, \tfrac{\tau}{\|\nabla L\|}\bigr)$.`,
        'rnn.upv': R`Каждый вес выхода сдвигается против своего градиента: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial \theta}\bigr)$ (с обрезкой градиент сначала умножают на $\kappa$).`,
        'rnn.uph': R`Общие параметры ячейки обновляются один раз — суммой по времени: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial \theta}\bigr)$ (с обрезкой — с множителем $\kappa$).`,
      },
      en: {
        'rnn.cell': (_, __, p) => R`The cell mixes the new input with the memory: $z_t = U x_t + W h_{t-1} + b$, then $h_t = \varphi(z_t)$. The ` + (oneCell(p) ? 'weights' : 'matrices') + R` $U$, $W$ and the bias $b$ are the same as at all the other steps.`,
        'rnn.out': (_, __, p) => R`The answer is read from the state: $o_t = V h_t + c$` + (p.rnn.out === 'id' ? ' — the output is linear, there is no activation.' : ', then the output activation.'),
        'rnn.loss': R`Compare the answer with the correct $y$. If there are several answers, the losses of the time steps add up: $L = \sum_t L_t$.`,
        'rnn.dout': R`The backward pass starts at the outputs: $\delta^{\circ}_t = \frac{\partial L}{\partial o_t}$.`,
        'rnn.gv': R`The output layer is shared by all steps with an answer, so its gradient is a sum: $\frac{\partial L}{\partial V} = \sum_t \delta^{\circ}_t h_t^{\mathsf T}$, $\frac{\partial L}{\partial c} = \sum_t \delta^{\circ}_t$.`,
        'rnn.bptt': R`The state $h_t$ affects the loss along two paths: through the answer of this step and through the next state. Both contributions add up: $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$, then $\delta_t = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)$.`,
        'rnn.gu': R`The same $U$, $W$, $b$ worked at every step — their gradient collects the contribution of each step: $\frac{\partial L}{\partial U} = \sum_t\delta_t x_t^{\mathsf T}$, $\frac{\partial L}{\partial W} = \sum_t\delta_t h_{t-1}^{\mathsf T}$, $\frac{\partial L}{\partial b} = \sum_t\delta_t$.`,
        'rnn.clip': R`The gradient of a recurrent network can “explode”. All gradients together are one vector; if it is longer than the threshold $\tau$, it is shortened to $\tau$ without changing its direction: $\kappa = \min\bigl(1, \tfrac{\tau}{\|\nabla L\|}\bigr)$.`,
        'rnn.upv': R`Every output weight moves against its gradient: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial \theta}\bigr)$ (with clipping the gradient is first multiplied by $\kappa$).`,
        'rnn.uph': R`The shared parameters of the cell are updated once — by the sum over time: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial \theta}\bigr)$ (with clipping — with the factor $\kappa$).`,
      },
      uz: {
        'rnn.cell': (_, __, p) => R`Yacheyka yangi kirish va xotirani aralashtiradi: $z_t = U x_t + W h_{t-1} + b$, keyin $h_t = \varphi(z_t)$. $U$, $W$ ` + (oneCell(p) ? 'vaznlar' : 'matritsalar') + R` va $b$ siljish boshqa barcha qadamlardagi bilan bir xil.`,
        'rnn.out': (_, __, p) => R`Javob holatdan o‘qiladi: $o_t = V h_t + c$` + (p.rnn.out === 'id' ? ' — chiqish chiziqli, aktivatsiya yo‘q.' : ', keyin chiqish aktivatsiyasi.'),
        'rnn.loss': R`Javobni to‘g‘ri $y$ bilan solishtiring. Javoblar bir nechta bo‘lsa, vaqt qadamlari yo‘qotishlari qo‘shiladi: $L = \sum_t L_t$.`,
        'rnn.dout': R`Teskari o‘tish chiqishlardan boshlanadi: $\delta^{\circ}_t = \frac{\partial L}{\partial o_t}$.`,
        'rnn.gv': R`Chiqish qatlami javobli barcha qadamlar uchun umumiy, shuning uchun uning gradiyenti — yig‘indi: $\frac{\partial L}{\partial V} = \sum_t \delta^{\circ}_t h_t^{\mathsf T}$, $\frac{\partial L}{\partial c} = \sum_t \delta^{\circ}_t$.`,
        'rnn.bptt': R`$h_t$ holat yo‘qotishga ikki yo‘l bilan ta’sir qiladi: shu qadam javobi orqali va keyingi holat orqali. Ikkala hissa qo‘shiladi: $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$, keyin $\delta_t = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)$.`,
        'rnn.gu': R`Bir xil $U$, $W$, $b$ har qadamda ishlagan — ularning gradiyenti har qadam hissasini yig‘adi: $\frac{\partial L}{\partial U} = \sum_t\delta_t x_t^{\mathsf T}$, $\frac{\partial L}{\partial W} = \sum_t\delta_t h_{t-1}^{\mathsf T}$, $\frac{\partial L}{\partial b} = \sum_t\delta_t$.`,
        'rnn.clip': R`Rekurrent tarmoq gradiyenti «portlashi» mumkin. Barcha gradiyentlar birga — bitta vektor; uning uzunligi $\tau$ chegaradan katta bo‘lsa, yo‘nalishi o‘zgarmasdan $\tau$ gacha qisqartiriladi: $\kappa = \min\bigl(1, \tfrac{\tau}{\|\nabla L\|}\bigr)$.`,
        'rnn.upv': R`Chiqishning har bir vazni o‘z gradiyentiga qarshi siljiydi: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial \theta}\bigr)$ (qirqishda gradiyent avval $\kappa$ ga ko‘paytiriladi).`,
        'rnn.uph': R`Yacheykaning umumiy parametrlari bir marta — vaqt bo‘yicha yig‘indi bilan yangilanadi: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial \theta}\bigr)$ (qirqishda — $\kappa$ ko‘paytuvchi bilan).`,
      },
    },
    HINT: {
      ru: {
        'rnn.cell': (p, st) => (st && /^s1_/.test(st.key) ? R`Первый шаг: предыдущего состояния нет, его место занимает начальное $h_0$ из условия. ` : R`Возьмите состояние $h_{t-1}$ с предыдущего шага — после активации, не $z_{t-1}$. `) + (oneCell(p) ? R`$U$ на вход, $W$ на прошлое состояние, плюс $b$; затем активация.` : R`Строка $U$ на вход, строка $W$ на прошлое состояние, плюс $b$; затем активация.`),
        'rnn.out': (p) => (oneOut(p) ? R`$V$ на состояние $h_t$, плюс $c$` : R`Строка $V$ на состояние $h_t$, плюс $c$`) + (p.rnn.out === 'id' ? '; выход линейный — это уже ответ.' : '; затем активация выхода.'),
        'rnn.loss': R`Разность $\hat y - y$ (ответ сети минус правильный), затем формула потерь; несколько шагов времени — сложите, не усредняйте.`,
        'rnn.dout': (p) => outHint.ru(p.rnn),
        'rnn.gv': (p) => (oneOut(p) ? R`Вес $V$ умножает $h_t$: вклад шага времени — $\delta^{\circ}_t h_t$. Если ответ на каждом шаге — сложите вклады всех шагов.` : R`Вес $v_{ij}$ умножает $h_j$ и попадает в выход $i$: вклад шага времени — $\delta^{\circ}_{t,i}h_{t,j}$. Если ответ на каждом шаге — сложите вклады всех шагов.`),
        'rnn.bptt': (p) => R`Идите от конца к началу. У последнего шага будущего нет — остаётся $V^{\mathsf T}\delta^{\circ}$. У остальных прибавьте $W^{\mathsf T}\delta_{t+1}$` + (p.rnn.h0.length > 1 ? R` — столбец $W$, не строку. ` : '. '),
        'rnn.gu': R`Для каждого шага времени умножьте $\delta_t$ на то, что умножал этот вес: для $U$ — на $x_t$, для $W$ — на $h_{t-1}$ (прошлое состояние), для $b$ — на 1. Затем сложите по времени.`,
        'rnn.clip': R`Норма — корень из суммы квадратов всех градиентов ($U$, $W$, $b$, $V$, $c$). Если она больше порога — $\kappa = \tau/\|\nabla L\|$, иначе $\kappa = 1$.`,
        'rnn.upv': (p) => 'Новое значение = старое + $(-\\eta' + (p.rnn.clip > 0 ? '\\,\\kappa' : '') + ')\\cdot$ градиент.',
        'rnn.uph': (p) => 'Новое значение = старое + $(-\\eta' + (p.rnn.clip > 0 ? '\\,\\kappa' : '') + ')\\cdot$ градиент — один раз для всей последовательности.',
      },
      en: {
        'rnn.cell': (p, st) => (st && /^s1_/.test(st.key) ? R`The first step: there is no previous state, the initial $h_0$ from the problem takes its place. ` : R`Take the state $h_{t-1}$ of the previous step — after the activation, not $z_{t-1}$. `) + (oneCell(p) ? R`$U$ times the input, $W$ times the previous state, plus $b$; then the activation.` : R`A row of $U$ times the input, a row of $W$ times the previous state, plus $b$; then the activation.`),
        'rnn.out': (p) => (oneOut(p) ? R`$V$ times the state $h_t$, plus $c$` : R`A row of $V$ times the state $h_t$, plus $c$`) + (p.rnn.out === 'id' ? '; the output is linear — this is already the answer.' : '; then the output activation.'),
        'rnn.loss': R`The difference $\hat y - y$ (the network’s answer minus the correct one), then the loss formula; for several time steps add them up, do not average.`,
        'rnn.dout': (p) => outHint.en(p.rnn),
        'rnn.gv': (p) => (oneOut(p) ? R`The weight $V$ multiplies $h_t$: the contribution of a time step is $\delta^{\circ}_t h_t$. If there is an answer at every step, add the contributions of all steps.` : R`The weight $v_{ij}$ multiplies $h_j$ and goes into output $i$: the contribution of a time step is $\delta^{\circ}_{t,i}h_{t,j}$. If there is an answer at every step, add the contributions of all steps.`),
        'rnn.bptt': (p) => R`Go from the end to the beginning. The last step has no future — only $V^{\mathsf T}\delta^{\circ}$ remains. For the others add $W^{\mathsf T}\delta_{t+1}$` + (p.rnn.h0.length > 1 ? R` — a column of $W$, not a row. ` : '. '),
        'rnn.gu': R`For every time step multiply $\delta_t$ by what this weight multiplied: for $U$ — by $x_t$, for $W$ — by $h_{t-1}$ (the previous state), for $b$ — by 1. Then add over time.`,
        'rnn.clip': R`The norm is the square root of the sum of squares of all gradients ($U$, $W$, $b$, $V$, $c$). If it exceeds the threshold, $\kappa = \tau/\|\nabla L\|$, otherwise $\kappa = 1$.`,
        'rnn.upv': (p) => 'New value = old value + $(-\\eta' + (p.rnn.clip > 0 ? '\\,\\kappa' : '') + ')\\cdot$ gradient.',
        'rnn.uph': (p) => 'New value = old value + $(-\\eta' + (p.rnn.clip > 0 ? '\\,\\kappa' : '') + ')\\cdot$ gradient — once for the whole sequence.',
      },
      uz: {
        'rnn.cell': (p, st) => (st && /^s1_/.test(st.key) ? R`Birinchi qadam: oldingi holat yo‘q, uning o‘rnida shartdagi boshlang‘ich $h_0$ turadi. ` : R`Oldingi qadamning $h_{t-1}$ holatini oling — aktivatsiyadan keyingisini, $z_{t-1}$ ni emas. `) + (oneCell(p) ? R`$U$ kirishga, $W$ oldingi holatga, plyus $b$; keyin aktivatsiya.` : R`$U$ satri kirishga, $W$ satri oldingi holatga, plyus $b$; keyin aktivatsiya.`),
        'rnn.out': (p) => (oneOut(p) ? R`$V$ $h_t$ holatga, plyus $c$` : R`$V$ satri $h_t$ holatga, plyus $c$`) + (p.rnn.out === 'id' ? '; chiqish chiziqli — bu tayyor javob.' : '; keyin chiqish aktivatsiyasi.'),
        'rnn.loss': R`$\hat y - y$ ayirma (tarmoq javobi minus to‘g‘risi), keyin yo‘qotish formulasi; bir nechta vaqt qadamini qo‘shing, o‘rtachasini olmang.`,
        'rnn.dout': (p) => outHint.uz(p.rnn),
        'rnn.gv': (p) => (oneOut(p) ? R`$V$ vazn $h_t$ ni ko‘paytiradi: vaqt qadamining hissasi — $\delta^{\circ}_t h_t$. Javob har qadamda bo‘lsa, barcha qadamlar hissasini qo‘shing.` : R`$v_{ij}$ vazn $h_j$ ni ko‘paytiradi va $i$-chiqishga tushadi: vaqt qadamining hissasi — $\delta^{\circ}_{t,i}h_{t,j}$. Javob har qadamda bo‘lsa, barcha qadamlar hissasini qo‘shing.`),
        'rnn.bptt': (p) => R`Oxiridan boshiga yuring. Oxirgi qadamning kelajagi yo‘q — faqat $V^{\mathsf T}\delta^{\circ}$ qoladi. Qolganlariga $W^{\mathsf T}\delta_{t+1}$ ni qo‘shing` + (p.rnn.h0.length > 1 ? R` — $W$ ning satri emas, ustuni. ` : '. '),
        'rnn.gu': R`Har bir vaqt qadami uchun $\delta_t$ ni shu vazn ko‘paytirgan songa ko‘paytiring: $U$ uchun — $x_t$ ga, $W$ uchun — $h_{t-1}$ ga (oldingi holat), $b$ uchun — 1 ga. Keyin vaqt bo‘yicha qo‘shing.`,
        'rnn.clip': R`Norma — barcha gradiyentlar ($U$, $W$, $b$, $V$, $c$) kvadratlari yig‘indisining ildizi. U chegaradan katta bo‘lsa — $\kappa = \tau/\|\nabla L\|$, aks holda $\kappa = 1$.`,
        'rnn.upv': (p) => 'Yangi qiymat = eskisi + $(-\\eta' + (p.rnn.clip > 0 ? '\\,\\kappa' : '') + ')\\cdot$ gradiyent.',
        'rnn.uph': (p) => 'Yangi qiymat = eskisi + $(-\\eta' + (p.rnn.clip > 0 ? '\\,\\kappa' : '') + ')\\cdot$ gradiyent — butun ketma-ketlik uchun bir marta.',
      },
    },
    NUDGE: {
      ru: {
        rz: R`Три части: вход через $U$, прошлое состояние $h_{t-1}$ через $W$ и сдвиг $b$.`, rh: 'Активация от $z$ этого же нейрона и этого же шага времени.', ro: R`Каждый вес строки $V$ — на своё число состояния, плюс сдвиг $c$.`, ryh: 'Примените активацию выхода к $o$.', err: 'Ответ сети минус правильный ответ.',
        rlt: 'Подставьте ответ и правильный ответ этого шага времени в формулу потерь.', rloss: 'Проверьте формулу потерь из условия; потери шагов времени складываются.', rphi: 'Производная активации в том же $z$ того же шага времени.', rdo: R`Ошибка выхода — $\frac{\partial L}{\partial o}$; смотрите, какая пара «выход + потери» в задаче.`,
        rgv: R`Ошибка выхода на число состояния, которое умножает вес; ответов несколько — сумма по шагам.`, rgc: 'Градиент сдвига выхода — сумма ошибок выхода по шагам времени.', rgh: R`Два источника: ответ этого шага ($V^{\mathsf T}\delta^{\circ}_t$) и будущее ($W^{\mathsf T}\delta_{t+1}$).`, rdz: R`Градиент по $h$ на $\varphi'(z)$ этого же нейрона.`,
        rgu: R`Сумма по времени: $\delta_t$ на вход $x_t$ того же шага.`, rgw: R`Сумма по времени: $\delta_t$ на прошлое состояние $h_{t-1}$.`, rgb: R`Сумма всех $\delta_t$ по времени.`, rgn: 'Корень из суммы квадратов всех градиентов сети.', rkc: 'Сравните норму с порогом: больше — порог делите на норму, иначе 1.', newAll: R`Прибавьте к старому значению $-\eta\cdot$ градиент (с обрезкой — ещё и множитель $\kappa$).`,
      },
      en: {
        rz: R`Three parts: the input through $U$, the previous state $h_{t-1}$ through $W$ and the bias $b$.`, rh: 'The activation of $z$ of the same neuron at the same time step.', ro: R`Every weight of the row of $V$ times its number of the state, plus the bias $c$.`, ryh: 'Apply the output activation to $o$.', err: 'The network’s answer minus the correct one.',
        rlt: 'Put the answer and the correct answer of this time step into the loss formula.', rloss: 'Check the loss formula of the problem; the losses of the time steps add up.', rphi: 'The derivative of the activation at the same $z$ of the same time step.', rdo: R`The output error is $\frac{\partial L}{\partial o}$; see which “output + loss” pair the problem has.`,
        rgv: 'The output error times the number of the state this weight multiplies; several answers — a sum over the steps.', rgc: 'The gradient of the output bias is the sum of the output errors over the time steps.', rgh: R`Two sources: the answer of this step ($V^{\mathsf T}\delta^{\circ}_t$) and the future ($W^{\mathsf T}\delta_{t+1}$).`, rdz: R`The gradient with respect to $h$ times $\varphi'(z)$ of the same neuron.`,
        rgu: R`A sum over time: $\delta_t$ times the input $x_t$ of the same step.`, rgw: R`A sum over time: $\delta_t$ times the previous state $h_{t-1}$.`, rgb: R`The sum of all $\delta_t$ over time.`, rgn: 'The square root of the sum of squares of all gradients of the network.', rkc: 'Compare the norm with the threshold: larger — divide the threshold by the norm, otherwise 1.', newAll: R`Add $-\eta\cdot$ gradient to the old value (with clipping — also the factor $\kappa$).`,
      },
      uz: {
        rz: R`Uch qism: kirish $U$ orqali, oldingi $h_{t-1}$ holat $W$ orqali va $b$ siljish.`, rh: 'Shu neyron va shu vaqt qadamidagi $z$ ning aktivatsiyasi.', ro: R`$V$ satrining har bir vazni holatning o‘z soniga, plyus $c$ siljish.`, ryh: 'Chiqish aktivatsiyasini $o$ ga qo‘llang.', err: 'Tarmoq javobi minus to‘g‘ri javob.',
        rlt: 'Shu vaqt qadamining javobi va to‘g‘ri javobini yo‘qotish formulasiga qo‘ying.', rloss: 'Shartdagi yo‘qotish formulasini tekshiring; vaqt qadamlari yo‘qotishlari qo‘shiladi.', rphi: 'Aktivatsiyaning shu vaqt qadamidagi shu $z$ da hosilasi.', rdo: R`Chiqish xatosi — $\frac{\partial L}{\partial o}$; masalada qaysi «chiqish + yo‘qotish» jufti ekaniga qarang.`,
        rgv: 'Chiqish xatosi vazn ko‘paytiradigan holat soniga; javoblar bir nechta bo‘lsa — qadamlar bo‘yicha yig‘indi.', rgc: 'Chiqish siljishi gradiyenti — vaqt qadamlari bo‘yicha chiqish xatolari yig‘indisi.', rgh: R`Ikki manba: shu qadam javobi ($V^{\mathsf T}\delta^{\circ}_t$) va kelajak ($W^{\mathsf T}\delta_{t+1}$).`, rdz: R`$h$ bo‘yicha gradiyent shu neyronning $\varphi'(z)$ iga.`,
        rgu: R`Vaqt bo‘yicha yig‘indi: $\delta_t$ shu qadamning $x_t$ kirishiga.`, rgw: R`Vaqt bo‘yicha yig‘indi: $\delta_t$ oldingi $h_{t-1}$ holatga.`, rgb: R`Vaqt bo‘yicha barcha $\delta_t$ lar yig‘indisi.`, rgn: 'Tarmoqning barcha gradiyentlari kvadratlari yig‘indisining ildizi.', rkc: 'Normani chegara bilan solishtiring: katta bo‘lsa — chegarani normaga bo‘ling, aks holda 1.', newAll: R`Eski qiymatga $-\eta\cdot$ gradiyentni qo‘shing (qirqishda — yana $\kappa$ ko‘paytuvchi).`,
      },
    },
    WRONG: {
      ru: {
        rnNoRec: R`Забыта память: в $z_t$ входит ещё $W h_{t-1}$ — состояние с предыдущего шага.`, rnZprev: R`В память взято $z_{t-1}$ (до активации), а дальше передаётся состояние $h_{t-1} = \varphi(z_{t-1})$.`, rnWrow: R`Взят столбец $W$, а в прямом проходе нужна строка: $\sum_j w_{ij}h_{t-1,j}$.`, rnH0: R`Взято начальное состояние $h_0$, а нужно состояние предыдущего шага $h_{t-1}$.`, rnXprev: 'Взят вход предыдущего шага: на шаге $t$ в ячейку входит $x_t$.',
        rnZout: R`Ответ читается из состояния $h_t$ (после активации), а не из $z_t$.`, rnLmean: 'Это среднее по шагам времени, а по условию потери складываются.', rnLlast: 'Это потери только последнего шага; $L$ — сумма по всем шагам.',
        rnLastOnly: 'Учтён только последний шаг времени. Веса общие для всех шагов — сложите вклады каждого.', rnMean: 'Это среднее по шагам времени, а градиент общего веса — сумма вкладов.', rnNoFuture: R`Учтён только ответ этого шага. $h_t$ влияет ещё и на все будущие состояния: прибавьте $W^{\mathsf T}\delta_{t+1}$.`, rnNoOut: R`Учтено только будущее. На этом шаге есть и свой ответ: прибавьте $V^{\mathsf T}\delta^{\circ}_t$.`,
        rnNoT: R`Взята строка $W$, а назад идёт столбец: $\bigl(W^{\mathsf T}\delta_{t+1}\bigr)_j = \sum_i w_{ij}\delta_{t+1,i}$.`, rnGhNext: R`Через $W^{\mathsf T}$ идёт $\delta_{t+1}$ (уже умноженная на $\varphi'(z_{t+1})$), а не $\frac{\partial L}{\partial h_{t+1}}$.`, rnPhiT: 'Производная взята на соседнем шаге времени: нужен $z_t$ этого шага.', rnHt: R`Умножено на $h_t$, а вес $W$ умножал прошлое состояние: $\delta_t h_{t-1}^{\mathsf T}$.`,
        rnNoSqrt: 'Это сумма квадратов — извлеките корень.', rnAbsSum: 'Это сумма модулей, а длина вектора — корень из суммы квадратов.', rnKapInv: 'Дробь перевёрнута: множитель — порог, делённый на норму.', rnKapOne: 'Норма больше порога, значит градиент надо укоротить: $\\kappa < 1$.', rnKapUp: 'Норма уже не больше порога — обрезка ничего не меняет: $\\kappa = 1$. Растягивать градиент нельзя.', rnKapTau: 'Это сам порог; множитель — порог, делённый на норму.', rnNoClip: 'Забыта обрезка: градиент сначала умножают на $\\kappa$.',
        gwNoX: R`Это сумма ошибок $\delta$ (градиент сдвига); градиент веса — ещё умножить каждую $\delta$ на число, которое умножал вес.`, transpose: R`Индексы перепутаны: строка градиента — по ошибке $\delta_i$, столбец — по состоянию $h_j$.`,
      },
      en: {
        rnNoRec: R`The memory is missing: $z_t$ also contains $W h_{t-1}$ — the state of the previous step.`, rnZprev: R`The memory took $z_{t-1}$ (before the activation), but the state $h_{t-1} = \varphi(z_{t-1})$ is passed on.`, rnWrow: R`A column of $W$ was taken; the forward pass needs a row: $\sum_j w_{ij}h_{t-1,j}$.`, rnH0: R`The initial state $h_0$ was taken, but the state of the previous step $h_{t-1}$ is needed.`, rnXprev: 'The input of the previous step was taken: at step $t$ the cell receives $x_t$.',
        rnZout: R`The answer is read from the state $h_t$ (after the activation), not from $z_t$.`, rnLmean: 'This is the mean over the time steps, but in the problem the losses add up.', rnLlast: 'This is the loss of the last step only; $L$ is the sum over all steps.',
        rnLastOnly: 'Only the last time step is counted. The weights are shared by all steps — add the contribution of each.', rnMean: 'This is the mean over the time steps, but the gradient of a shared weight is the sum of the contributions.', rnNoFuture: R`Only the answer of this step is counted. $h_t$ also affects all future states: add $W^{\mathsf T}\delta_{t+1}$.`, rnNoOut: R`Only the future is counted. This step has its own answer too: add $V^{\mathsf T}\delta^{\circ}_t$.`,
        rnNoT: R`A row of $W$ was taken, but a column goes back: $\bigl(W^{\mathsf T}\delta_{t+1}\bigr)_j = \sum_i w_{ij}\delta_{t+1,i}$.`, rnGhNext: R`What goes through $W^{\mathsf T}$ is $\delta_{t+1}$ (already multiplied by $\varphi'(z_{t+1})$), not $\frac{\partial L}{\partial h_{t+1}}$.`, rnPhiT: 'The derivative was taken at a neighbouring time step: $z_t$ of this step is needed.', rnHt: R`Multiplied by $h_t$, but the weight $W$ multiplied the previous state: $\delta_t h_{t-1}^{\mathsf T}$.`,
        rnNoSqrt: 'This is the sum of squares — take the square root.', rnAbsSum: 'This is the sum of absolute values; the length of a vector is the square root of the sum of squares.', rnKapInv: 'The fraction is upside down: the factor is the threshold divided by the norm.', rnKapOne: 'The norm exceeds the threshold, so the gradient has to be shortened: $\\kappa < 1$.', rnKapUp: 'The norm does not exceed the threshold — clipping changes nothing: $\\kappa = 1$. The gradient must not be stretched.', rnKapTau: 'This is the threshold itself; the factor is the threshold divided by the norm.', rnNoClip: 'The clipping is missing: the gradient is first multiplied by $\\kappa$.',
        gwNoX: R`This is the sum of the errors $\delta$ (the gradient of the bias); for a weight multiply every $\delta$ by the number the weight multiplied.`, transpose: R`The indices are swapped: the row of the gradient goes with the error $\delta_i$, the column with the state $h_j$.`,
      },
      uz: {
        rnNoRec: R`Xotira unutilgan: $z_t$ ga yana $W h_{t-1}$ — oldingi qadam holati kiradi.`, rnZprev: R`Xotiraga $z_{t-1}$ (aktivatsiyagacha) olingan, keyinga esa $h_{t-1} = \varphi(z_{t-1})$ holat uzatiladi.`, rnWrow: R`$W$ ning ustuni olingan, to‘g‘ri o‘tishda esa satr kerak: $\sum_j w_{ij}h_{t-1,j}$.`, rnH0: R`$h_0$ boshlang‘ich holat olingan, oldingi qadamning $h_{t-1}$ holati kerak.`, rnXprev: 'Oldingi qadam kirishi olingan: $t$ qadamda yacheykaga $x_t$ kiradi.',
        rnZout: R`Javob $z_t$ dan emas, $h_t$ holatdan (aktivatsiyadan keyin) o‘qiladi.`, rnLmean: 'Bu vaqt qadamlari bo‘yicha o‘rtacha, shartda esa yo‘qotishlar qo‘shiladi.', rnLlast: 'Bu faqat oxirgi qadam yo‘qotishi; $L$ — barcha qadamlar yig‘indisi.',
        rnLastOnly: 'Faqat oxirgi vaqt qadami hisobga olingan. Vaznlar barcha qadamlar uchun umumiy — har birining hissasini qo‘shing.', rnMean: 'Bu vaqt qadamlari bo‘yicha o‘rtacha, umumiy vazn gradiyenti esa hissalar yig‘indisi.', rnNoFuture: R`Faqat shu qadam javobi hisobga olingan. $h_t$ barcha kelgusi holatlarga ham ta’sir qiladi: $W^{\mathsf T}\delta_{t+1}$ ni qo‘shing.`, rnNoOut: R`Faqat kelajak hisobga olingan. Bu qadamning o‘z javobi ham bor: $V^{\mathsf T}\delta^{\circ}_t$ ni qo‘shing.`,
        rnNoT: R`$W$ ning satri olingan, orqaga esa ustun ketadi: $\bigl(W^{\mathsf T}\delta_{t+1}\bigr)_j = \sum_i w_{ij}\delta_{t+1,i}$.`, rnGhNext: R`$W^{\mathsf T}$ orqali $\frac{\partial L}{\partial h_{t+1}}$ emas, $\delta_{t+1}$ ($\varphi'(z_{t+1})$ ga ko‘paytirilgan) o‘tadi.`, rnPhiT: 'Hosila qo‘shni vaqt qadamida olingan: shu qadamning $z_t$ si kerak.', rnHt: R`$h_t$ ga ko‘paytirilgan, $W$ vazn esa oldingi holatni ko‘paytirgan: $\delta_t h_{t-1}^{\mathsf T}$.`,
        rnNoSqrt: 'Bu kvadratlar yig‘indisi — ildiz chiqaring.', rnAbsSum: 'Bu modullar yig‘indisi, vektor uzunligi esa kvadratlar yig‘indisining ildizi.', rnKapInv: 'Kasr teskari: ko‘paytuvchi — chegaraning normaga nisbati.', rnKapOne: 'Norma chegaradan katta, demak gradiyentni qisqartirish kerak: $\\kappa < 1$.', rnKapUp: 'Norma chegaradan oshmaydi — qirqish hech narsani o‘zgartirmaydi: $\\kappa = 1$. Gradiyentni cho‘zib bo‘lmaydi.', rnKapTau: 'Bu chegaraning o‘zi; ko‘paytuvchi — chegaraning normaga nisbati.', rnNoClip: 'Qirqish unutilgan: gradiyent avval $\\kappa$ ga ko‘paytiriladi.',
        gwNoX: R`Bu $\delta$ xatolar yig‘indisi (siljish gradiyenti); vazn gradiyenti uchun har bir $\delta$ ni vazn ko‘paytirgan songa ko‘paytiring.`, transpose: R`Indekslar almashgan: gradiyent satri — $\delta_i$ xato bo‘yicha, ustuni — $h_j$ holat bo‘yicha.`,
      },
    },
    FHELP: { ru: {}, en: {}, uz: {} },
    VERR: {
      ru: { rnn: 'рекуррентная сеть: x — 2–4 шага времени по 1–3 числа; W — квадратная матрица n×n (n = 1–3), U — n строк по числу входов, b и h0 — по n чисел; V — 1–3 строки по n чисел, c — по числу строк V; act tanh | sig | relu; out id | sig | softmax; loss mse (id или sig), bce (sig), ce (softmax, хотя бы 2 выхода); mode last (одна строка y) или all (строка y на каждый шаг времени); clip ≥ 0; 0 < eta ≤ 10; steps 0–2; всего параметров не больше 24' },
      en: { rnn: 'recurrent network: x — 2–4 time steps of 1–3 numbers; W — a square n×n matrix (n = 1–3), U — n rows of as many numbers as inputs, b and h0 — n numbers each; V — 1–3 rows of n numbers, c — one per row of V; act tanh | sig | relu; out id | sig | softmax; loss mse (id or sig), bce (sig), ce (softmax, at least 2 outputs); mode last (one row of y) or all (a row of y per time step); clip ≥ 0; 0 < eta ≤ 10; steps 0–2; at most 24 parameters in total' },
      uz: { rnn: 'rekurrent tarmoq: x — 1–3 sondan 2–4 vaqt qadami; W — n×n kvadrat matritsa (n = 1–3), U — kirishlar soncha sonli n satr, b va h0 — n tadan son; V — n sondan 1–3 satr, c — V satrlari soncha; act tanh | sig | relu; out id | sig | softmax; loss mse (id yoki sig), bce (sig), ce (softmax, kamida 2 chiqish); mode last (y ning bitta satri) yoki all (har vaqt qadamiga y satri); clip ≥ 0; 0 < eta ≤ 10; steps 0–2; parametrlar jami 24 tadan oshmasin' },
    },
    CAT_OF: {
      rnNoRec: 'local', rnZprev: 'local', rnH0: 'local', rnXprev: 'local', rnZout: 'local', rnPhiT: 'act', rnWrow: 'matrix', rnNoT: 'matrix', rnHt: 'weight', rnGhNext: 'act',
      rnLastOnly: 'fork', rnMean: 'fork', rnNoFuture: 'fork', rnNoOut: 'fork', rnLmean: 'loss', rnLlast: 'loss',
      rnNoSqrt: 'step', rnAbsSum: 'step', rnKapInv: 'step', rnKapOne: 'step', rnKapUp: 'step', rnKapTau: 'step', rnNoClip: 'step',
    },
    CAT_TEXT: {
      ru: {
        fork: ['пути через время: будущее и все шаги', R`Больше задач, где у состояния два пути (ответ и будущее), а градиент общего веса — сумма по 3–4 шагам времени.`],
        local: ['память ячейки: что передаётся дальше', 'Больше задач на прямой проход: ненулевое начальное состояние, 3–4 шага времени.'],
        matrix: ['матрицы: строка вперёд, столбец назад', 'Больше задач с состоянием из двух-трёх чисел и несимметричной матрицей W.'],
        weight: ['градиент веса: на что умножать δ', 'Больше задач на градиенты U, W и V.'],
        act: ['производная активации', 'Больше задач, где градиент проходит через tanh, сигмоиду или ReLU на каждом шаге.'],
        step: ['шаг и обрезка градиента', 'Больше задач с обрезкой градиента по норме (clip > 0) и двумя шагами обучения.'],
        softmax: ['softmax и перекрёстная энтропия', 'Больше сетей с softmax на каждом шаге: δ = ŷ − y.'],
      },
      en: {
        fork: ['paths through time: the future and all steps', 'More problems where a state has two paths (the answer and the future) and the gradient of a shared weight is a sum over 3–4 time steps.'],
        local: ['the cell’s memory: what is passed on', 'More forward-pass problems: a non-zero initial state, 3–4 time steps.'],
        matrix: ['matrices: a row forward, a column back', 'More problems with a state of two or three numbers and a non-symmetric matrix W.'],
        weight: ['weight gradient: what to multiply δ by', 'More problems on the gradients of U, W and V.'],
        act: ['the derivative of the activation', 'More problems where the gradient passes through tanh, the sigmoid or ReLU at every step.'],
        step: ['the step and gradient clipping', 'More problems with gradient clipping by norm (clip > 0) and two training steps.'],
        softmax: ['softmax and cross-entropy', 'More networks with softmax at every step: δ = ŷ − y.'],
      },
      uz: {
        fork: ['vaqt bo‘ylab yo‘llar: kelajak va barcha qadamlar', 'Holatning ikki yo‘li (javob va kelajak) bor, umumiy vazn gradiyenti 3–4 vaqt qadami bo‘yicha yig‘indi bo‘lgan masalalar ko‘proq.'],
        local: ['yacheyka xotirasi: keyinga nima uzatiladi', 'To‘g‘ri o‘tishga masalalar ko‘proq: noldan farqli boshlang‘ich holat, 3–4 vaqt qadami.'],
        matrix: ['matritsalar: oldinga satr, orqaga ustun', 'Ikki-uch sonli holat va simmetrik bo‘lmagan W matritsali masalalar ko‘proq.'],
        weight: ['vazn gradiyenti: δ ni nimaga ko‘paytirish', 'U, W va V gradiyentlariga masalalar ko‘proq.'],
        act: ['aktivatsiya hosilasi', 'Gradiyent har qadamda tanh, sigmoida yoki ReLU orqali o‘tadigan masalalar ko‘proq.'],
        step: ['qadam va gradiyentni qirqish', 'Gradiyentni norma bo‘yicha qirqish (clip > 0) va ikki o‘qitish qadamli masalalar ko‘proq.'],
        softmax: ['softmax va kross-entropiya', 'Har qadamda softmax li tarmoqlar ko‘proq: δ = ŷ − y.'],
      },
    },
  };
  // вводные и подсказки — в обозначениях задачи (φ' поэлементно: phiHint остаётся с обычными буквами)
  const asFn = (v) => (typeof v === 'function' ? v : () => v);
  ['ru', 'en', 'uz'].forEach((lg) => {
    const I = tables.INTRO[lg];
    const Q = tables.HINT[lg];
    Object.keys(I).forEach((k) => {
      const f = asFn(I[k]);
      I[k] = (node, users, p) => vecText(f(node, users, p), p.rnn);
    });
    Object.keys(Q).forEach((k) => {
      const f = asFn(Q[k]);
      Q[k] = (p, st) => vecText(f(p, st), p.rnn);
    });
    Q['rnn.bptt'] = ((f) => (p, st) => f(p, st) + phiHint[lg][p.rnn.act])(Q['rnn.bptt']);
  });
  ['ru', 'en', 'uz'].forEach((lg) => (tables.STR[lg] = { kinds: { rnn: T[lg].kind }, kindsDesc: { rnn: T[lg].kindDesc }, rn: rnOf(T[lg]) }));

  /* ------------------------- справка поля (значок «?»): [название, что это, как считать[], условие примера, ошибка] ------------------------- */
  const F = {
    rz: {
      rule: R`z_{t,i} = \sum_j u_{ij}x_{t,j} + \sum_j w_{ij}h_{t-1,j} + b_i`, exIn: R`$u = 1$, $w = 0{,}5$, $b = 0{,}1$, $x_t = 0{,}4$, $h_{t-1} = -0{,}2$`, ex: [R`z_t = 1\cdot 0{,}4 + 0{,}5\cdot(-0{,}2) + 0{,}1 = 0{,}4`],
      ru: ['Сумма ячейки $z_t$', 'Новый вход и память, сложенные с весами, — до активации.', ['Умножьте вход $x_t$ на строку $U$.', R`Умножьте прошлое состояние $h_{t-1}$ на строку $W$ (на первом шаге это $h_0$).`, 'Сложите всё и прибавьте $b$.'], R`Память — это $h_{t-1}$, уже после активации, а не $z_{t-1}$.`],
      en: ['The sum of the cell $z_t$', 'The new input and the memory, added with weights — before the activation.', ['Multiply the input $x_t$ by the row of $U$.', R`Multiply the previous state $h_{t-1}$ by the row of $W$ (at the first step it is $h_0$).`, 'Add everything and add $b$.'], R`The memory is $h_{t-1}$, already after the activation, not $z_{t-1}$.`],
      uz: ['Yacheyka yig‘indisi $z_t$', 'Vaznlar bilan qo‘shilgan yangi kirish va xotira — aktivatsiyagacha.', ['$x_t$ kirishni $U$ satriga ko‘paytiring.', R`Oldingi $h_{t-1}$ holatni $W$ satriga ko‘paytiring (birinchi qadamda bu $h_0$).`, 'Hammasini qo‘shing va $b$ ni qo‘shing.'], R`Xotira — aktivatsiyadan keyingi $h_{t-1}$, $z_{t-1}$ emas.`],
    },
    rh: {
      rule: R`h_t = \varphi(z_t)`, exIn: R`$z_t = 0{,}4$, tanh`, ex: [R`h_t = \tanh(0{,}4) \approx 0{,}3799`],
      ru: ['Скрытое состояние $h_t$', 'Память сети после шага $t$: из неё читается ответ, и она же уходит в следующий шаг.', ['Возьмите $z_t$.', 'Примените активацию (в поле можно писать tanh(z1), sigma(z1)).'], 'Не путайте $z_t$ и $h_t$: дальше идёт число после активации.'],
      en: ['The hidden state $h_t$', 'The memory of the network after step $t$: the answer is read from it, and it goes into the next step.', ['Take $z_t$.', 'Apply the activation (in the box you may write tanh(z1), sigma(z1)).'], 'Do not mix up $z_t$ and $h_t$: the number after the activation goes on.'],
      uz: ['Yashirin holat $h_t$', 'Tarmoqning $t$ qadamdan keyingi xotirasi: javob undan o‘qiladi va u keyingi qadamga ketadi.', ['$z_t$ ni oling.', 'Aktivatsiyani qo‘llang (maydonda tanh(z1), sigma(z1) yozish mumkin).'], '$z_t$ va $h_t$ ni adashtirmang: keyinga aktivatsiyadan keyingi son ketadi.'],
    },
    ro: {
      rule: R`o_{t,i} = \sum_j v_{ij}h_{t,j} + c_i`, exIn: R`$v = 2$, $h_t = 0{,}38$, $c = -0{,}1$`, ex: [R`o_t = 2\cdot 0{,}38 + (-0{,}1) = 0{,}66`],
      ru: ['Выход до активации $o_t$', 'Обычный полносвязный слой, который читает состояние.', ['Умножьте каждый вес строки $V$ на своё число состояния.', 'Сложите и прибавьте $c_i$.'], 'Берите $h_t$, а не $z_t$.'],
      en: ['The output before the activation $o_t$', 'An ordinary fully connected layer that reads the state.', ['Multiply every weight of the row of $V$ by its number of the state.', 'Add up and add $c_i$.'], 'Take $h_t$, not $z_t$.'],
      uz: ['Aktivatsiyagacha chiqish $o_t$', 'Holatni o‘qiydigan oddiy to‘liq bog‘langan qatlam.', ['$V$ satrining har bir vaznini holatning o‘z soniga ko‘paytiring.', 'Qo‘shing va $c_i$ ni qo‘shing.'], '$z_t$ ni emas, $h_t$ ni oling.'],
    },
    ryh: {
      rule: R`\hat y = \sigma(o) = \frac{1}{1 + e^{-o}},\qquad \hat y_i = \frac{e^{o_i}}{\sum_k e^{o_k}}`, exIn: '$o = 0$', ex: [R`\sigma(0) = 0{,}5`],
      ru: [R`Ответ сети $\hat y$`, 'Активация выхода: сигмоида — вероятность «да», softmax — вероятности классов.', ['Возьмите $o$.', 'Примените активацию выхода (в поле: sigma(o), exp(o_1)/(exp(o_1)+exp(o_2))).'], 'У softmax в знаменателе — все выходы того же шага времени.'],
      en: [R`The network’s answer $\hat y$`, 'The output activation: a sigmoid gives the probability of “yes”, softmax gives the class probabilities.', ['Take $o$.', 'Apply the output activation (in the box: sigma(o), exp(o_1)/(exp(o_1)+exp(o_2))).'], 'The denominator of softmax holds all outputs of the same time step.'],
      uz: [R`Tarmoq javobi $\hat y$`, 'Chiqish aktivatsiyasi: sigmoida — «ha» ehtimoli, softmax — sinflar ehtimollari.', ['$o$ ni oling.', 'Chiqish aktivatsiyasini qo‘llang (maydonda: sigma(o), exp(o_1)/(exp(o_1)+exp(o_2))).'], 'Softmax maxrajida — shu vaqt qadamining barcha chiqishlari.'],
    },
    err: {
      rule: R`e = \hat y - y`, exIn: R`$\hat y = 0{,}8$, $y = 1$`, ex: [R`\hat y - y = -0{,}2`],
      ru: [R`Ошибка ответа $\hat y - y$`, 'Насколько ответ отличается от правильного; знак — завышен или занижен.', ['Из ответа сети вычтите правильный ответ.'], R`Порядок важен: $\hat y - y$, а не $y - \hat y$.`],
      en: [R`The error of the answer $\hat y - y$`, 'How far the answer is from the correct one; the sign tells too high or too low.', ['Subtract the correct answer from the network’s answer.'], R`The order matters: $\hat y - y$, not $y - \hat y$.`],
      uz: [R`Javob xatosi $\hat y - y$`, 'Javob to‘g‘risidan qanchalik farq qiladi; ishora — ortiqmi yoki kammi.', ['Tarmoq javobidan to‘g‘ri javobni ayiring.'], R`Tartib muhim: $\hat y - y$, $y - \hat y$ emas.`],
    },
    rlt: {
      rule: R`L_t = \ell(\hat y_t, y_t)`, exIn: R`$\hat y_t = 0{,}8$, $y_t = 1$`, ex: [R`L_t = \tfrac12(-0{,}2)^2 = 0{,}02`],
      ru: ['Потери шага $L_t$', 'Ошибка ответа в один момент времени.', ['Возьмите ответ и правильный ответ шага $t$.', 'Подставьте в формулу потерь из условия.'], R`Не забудьте $\tfrac12$ у квадратичных потерь и минус у перекрёстной энтропии.`],
      en: ['The loss of a step $L_t$', 'The error of the answer at one moment of time.', ['Take the answer and the correct answer of step $t$.', 'Put them into the loss formula of the problem.'], R`Do not forget $\tfrac12$ in the squared loss and the minus in the cross-entropy.`],
      uz: ['Qadam yo‘qotishi $L_t$', 'Bitta vaqt lahzasidagi javob xatosi.', ['$t$ qadamning javobi va to‘g‘ri javobini oling.', 'Shartdagi yo‘qotish formulasiga qo‘ying.'], R`Kvadratik yo‘qotishda $\tfrac12$ ni, kross-entropiyada minusni unutmang.`],
    },
    rloss: {
      rule: R`L = \sum_t L_t,\qquad L_t = \tfrac12\sum_i(\hat y_i - y_i)^2\ \text{/}\ {-}\sum_i y_i\ln\hat y_i`, exIn: R`$L_1 = 0{,}02$, $L_2 = 0{,}18$`, ex: [R`L = 0{,}02 + 0{,}18 = 0{,}2`],
      ru: ['Потери $L$', 'Одно число на всю последовательность. Обучение его уменьшает.', ['Посчитайте потери каждого шага с ответом.', 'Сложите (если ответ один — это и есть $L$).'], 'Складывать, а не усреднять: так задано в условии.'],
      en: ['The loss $L$', 'One number for the whole sequence. Training makes it smaller.', ['Compute the loss of every step with an answer.', 'Add them up (with one answer this is $L$ itself).'], 'Add, do not average: this is how the problem defines it.'],
      uz: ['Yo‘qotish $L$', 'Butun ketma-ketlikka bitta son. O‘qitish uni kamaytiradi.', ['Javobli har bir qadam yo‘qotishini hisoblang.', 'Qo‘shing (javob bitta bo‘lsa, shuning o‘zi $L$).'], 'O‘rtacha emas, yig‘indi: shart shunday berilgan.'],
    },
    rphi: {
      rule: R`\tanh'(z) = 1 - h^2,\quad \sigma'(z) = h(1 - h),\quad \operatorname{ReLU}'(z) = [z > 0]`, exIn: R`$h = 0{,}6$, tanh`, ex: [R`\tanh'(z) = 1 - 0{,}6^2 = 0{,}64`],
      ru: [R`Производная активации $\varphi'(z)$`, 'Какую долю сигнала активация пропускает назад. Для tanh и сигмоиды она меньше 1 — отсюда затухание градиента.', ['Возьмите $h$ того же шага и нейрона.', 'Подставьте в производную.'], 'Это производная в $z$, а не в $h$.'],
      en: [R`The activation derivative $\varphi'(z)$`, 'What share of the signal the activation lets back through. For tanh and the sigmoid it is below 1 — this is where vanishing gradients come from.', ['Take $h$ of the same step and neuron.', 'Put it into the derivative.'], 'This is the derivative at $z$, not at $h$.'],
      uz: [R`Aktivatsiya hosilasi $\varphi'(z)$`, 'Aktivatsiya signalning qancha qismini orqaga o‘tkazadi. tanh va sigmoida uchun u 1 dan kichik — gradiyent so‘nishi shundan.', ['Shu qadam va neyronning $h$ ini oling.', 'Hosilaga qo‘ying.'], 'Bu $h$ da emas, $z$ da olingan hosila.'],
    },
    rdo: {
      rule: R`\delta^{\circ}_t = \frac{\partial L}{\partial o_t}`, exIn: R`$\hat y = 0{,}8$, $y = 1$`, ex: [R`\delta^{\circ} = 0{,}8 - 1 = -0{,}2`],
      ru: [R`Ошибка выхода $\delta^{\circ}_t$`, 'Производная потерь по выходу до активации — отсюда начинается обратный проход.', [R`Линейный выход + квадратичные потери, сигмоида + бинарная, softmax + обычная перекрёстная энтропия: $\hat y - y$.`, R`Сигмоида + квадратичные потери: ещё умножить на $\hat y(1 - \hat y)$.`], 'У каждого шага времени — своя ошибка.'],
      en: [R`The output error $\delta^{\circ}_t$`, 'The derivative of the loss with respect to the output before the activation — the backward pass starts here.', [R`Linear output + squared loss, sigmoid + binary, softmax + ordinary cross-entropy: $\hat y - y$.`, R`Sigmoid + squared loss: also multiply by $\hat y(1 - \hat y)$.`], 'Every time step has its own error.'],
      uz: [R`Chiqish xatosi $\delta^{\circ}_t$`, 'Yo‘qotishning aktivatsiyagacha chiqish bo‘yicha hosilasi — teskari o‘tish shundan boshlanadi.', [R`Chiziqli chiqish + kvadratik yo‘qotish, sigmoida + binar, softmax + oddiy kross-entropiya: $\hat y - y$.`, R`Sigmoida + kvadratik yo‘qotish: yana $\hat y(1 - \hat y)$ ga ko‘paytiriladi.`], 'Har bir vaqt qadamining o‘z xatosi bor.'],
    },
    rgv: {
      rule: R`\frac{\partial L}{\partial v_{ij}} = \sum_t \delta^{\circ}_{t,i}\,h_{t,j}`, exIn: R`$\delta^{\circ}_1 = 0{,}5$, $\delta^{\circ}_2 = -0{,}2$, $h_1 = 0{,}4$, $h_2 = 0{,}6$`, ex: [R`\frac{\partial L}{\partial v} = 0{,}5\cdot 0{,}4 + (-0{,}2)\cdot 0{,}6 = 0{,}08`],
      ru: [R`Градиент веса выхода $\frac{\partial L}{\partial v_{ij}}$`, 'Вес $v_{ij}$ умножает число состояния $h_j$ и попадает в выход $i$ — на каждом шаге с ответом.', [R`Для каждого шага с ответом: $\delta^{\circ}_{t,i}\cdot h_{t,j}$.`, 'Сложите по шагам (если ответ один — одно слагаемое).'], 'Сумма, а не среднее и не только последний шаг.'],
      en: [R`The gradient of an output weight $\frac{\partial L}{\partial v_{ij}}$`, 'The weight $v_{ij}$ multiplies the number $h_j$ of the state and goes into output $i$ — at every step with an answer.', [R`For every step with an answer: $\delta^{\circ}_{t,i}\cdot h_{t,j}$.`, 'Add over the steps (with one answer there is one term).'], 'A sum, not a mean and not only the last step.'],
      uz: [R`Chiqish vazni gradiyenti $\frac{\partial L}{\partial v_{ij}}$`, '$v_{ij}$ vazn holatning $h_j$ sonini ko‘paytiradi va $i$-chiqishga tushadi — javobli har qadamda.', [R`Javobli har qadam uchun: $\delta^{\circ}_{t,i}\cdot h_{t,j}$.`, 'Qadamlar bo‘yicha qo‘shing (javob bitta bo‘lsa — bitta qo‘shiluvchi).'], 'O‘rtacha ham, faqat oxirgi qadam ham emas — yig‘indi.'],
    },
    rgc: {
      rule: R`\frac{\partial L}{\partial c_i} = \sum_t \delta^{\circ}_{t,i}`, exIn: R`$\delta^{\circ}_1 = 0{,}5$, $\delta^{\circ}_2 = -0{,}2$`, ex: [R`\frac{\partial L}{\partial c} = 0{,}5 - 0{,}2 = 0{,}3`],
      ru: [R`Градиент сдвига выхода $\frac{\partial L}{\partial c_i}$`, 'Сдвиг входит в каждый ответ с множителем 1.', ['Сложите ошибки выхода по всем шагам с ответом.'], 'Ни на что не умножайте.'],
      en: [R`The gradient of the output bias $\frac{\partial L}{\partial c_i}$`, 'The bias enters every answer with factor 1.', ['Add the output errors over all steps with an answer.'], 'Do not multiply by anything.'],
      uz: [R`Chiqish siljishi gradiyenti $\frac{\partial L}{\partial c_i}$`, 'Siljish har bir javobga 1 ko‘paytuvchi bilan kiradi.', ['Javobli barcha qadamlar bo‘yicha chiqish xatolarini qo‘shing.'], 'Hech narsaga ko‘paytirmang.'],
    },
    rgh: {
      rule: R`\frac{\partial L}{\partial h_{t,j}} = \sum_i v_{ij}\,\delta^{\circ}_{t,i} + \sum_i w_{ij}\,\delta_{t+1,i}`, exIn: R`$v = 2$, $\delta^{\circ}_t = -0{,}2$, $w = 0{,}5$, $\delta_{t+1} = 0{,}6$`, ex: [R`\frac{\partial L}{\partial h_t} = 2\cdot(-0{,}2) + 0{,}5\cdot 0{,}6 = -0{,}1`],
      ru: [R`Градиент по состоянию $\frac{\partial L}{\partial h_t}$`, 'У состояния два читателя: ответ этого шага и ячейка следующего шага. На развилке вклады складываются.', [R`Если на шаге $t$ есть ответ — столбец $V$ на $\delta^{\circ}_t$.`, R`Если есть следующий шаг — столбец $W$ на $\delta_{t+1}$.`, 'Сложите.'], 'Назад идут столбцы матриц (транспонирование), а не строки.'],
      en: [R`The gradient of the state $\frac{\partial L}{\partial h_t}$`, 'The state has two readers: the answer of this step and the cell of the next step. At a fork the contributions add up.', [R`If step $t$ has an answer — a column of $V$ times $\delta^{\circ}_t$.`, R`If there is a next step — a column of $W$ times $\delta_{t+1}$.`, 'Add up.'], 'Columns of the matrices go back (the transpose), not rows.'],
      uz: [R`Holat bo‘yicha gradiyent $\frac{\partial L}{\partial h_t}$`, 'Holatning ikki o‘quvchisi bor: shu qadam javobi va keyingi qadam yacheykasi. Ayrilishda hissalar qo‘shiladi.', [R`$t$ qadamda javob bo‘lsa — $V$ ustuni $\delta^{\circ}_t$ ga.`, R`Keyingi qadam bo‘lsa — $W$ ustuni $\delta_{t+1}$ ga.`, 'Qo‘shing.'], 'Orqaga matritsalarning satrlari emas, ustunlari ketadi (transponirlash).'],
    },
    rdz: {
      rule: R`\delta_t = \frac{\partial L}{\partial z_t} = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)`, exIn: R`$\frac{\partial L}{\partial h_t} = -0{,}1$, $\varphi'(z_t) = 0{,}64$`, ex: [R`\delta_t = -0{,}1\cdot 0{,}64 = -0{,}064`],
      ru: [R`Ошибка ячейки $\delta_t$`, 'Производная потерь по сумме $z_t$ — до активации. Из неё получаются градиенты всех весов и ошибка предыдущего шага.', [R`Возьмите $\frac{\partial L}{\partial h_t}$.`, R`Умножьте на $\varphi'(z_t)$ того же нейрона.`], R`Каждый шаг назад во времени умножает ошибку на $W^{\mathsf T}$ и на $\varphi' \le 1$.`],
      en: [R`The error of the cell $\delta_t$`, 'The derivative of the loss with respect to the sum $z_t$ — before the activation. It gives the gradients of all weights and the error of the previous step.', [R`Take $\frac{\partial L}{\partial h_t}$.`, R`Multiply by $\varphi'(z_t)$ of the same neuron.`], R`Every step back in time multiplies the error by $W^{\mathsf T}$ and by $\varphi' \le 1$.`],
      uz: [R`Yacheyka xatosi $\delta_t$`, 'Yo‘qotishning $z_t$ yig‘indi bo‘yicha hosilasi — aktivatsiyagacha. Undan barcha vaznlar gradiyentlari va oldingi qadam xatosi olinadi.', [R`$\frac{\partial L}{\partial h_t}$ ni oling.`, R`Shu neyronning $\varphi'(z_t)$ iga ko‘paytiring.`], R`Vaqt bo‘ylab orqaga har bir qadam xatoni $W^{\mathsf T}$ ga va $\varphi' \le 1$ ga ko‘paytiradi.`],
    },
    rgu: {
      rule: R`\frac{\partial L}{\partial u_{ij}} = \sum_{t}\delta_{t,i}\,x_{t,j}`, exIn: R`$\delta = (0{,}1;\ -0{,}3)$, $x = (1;\ 2)$`, ex: [R`\frac{\partial L}{\partial u} = 0{,}1\cdot 1 + (-0{,}3)\cdot 2 = -0{,}5`],
      ru: [R`Градиент веса входа $\frac{\partial L}{\partial u_{ij}}$`, 'Один и тот же вес умножал вход на каждом шаге времени — вклады шагов складываются.', [R`Для каждого $t$: $\delta_{t,i}\cdot x_{t,j}$.`, 'Сложите по всем шагам времени.'], 'Не останавливайтесь на последнем шаге: градиент — сумма.'],
      en: [R`The gradient of an input weight $\frac{\partial L}{\partial u_{ij}}$`, 'The same weight multiplied the input at every time step — the contributions of the steps add up.', [R`For every $t$: $\delta_{t,i}\cdot x_{t,j}$.`, 'Add over all time steps.'], 'Do not stop at the last step: the gradient is a sum.'],
      uz: [R`Kirish vazni gradiyenti $\frac{\partial L}{\partial u_{ij}}$`, 'Bitta vazn har vaqt qadamida kirishni ko‘paytirgan — qadamlar hissalari qo‘shiladi.', [R`Har bir $t$ uchun: $\delta_{t,i}\cdot x_{t,j}$.`, 'Barcha vaqt qadamlari bo‘yicha qo‘shing.'], 'Oxirgi qadamda to‘xtamang: gradiyent — yig‘indi.'],
    },
    rgw: {
      rule: R`\frac{\partial L}{\partial w_{ij}} = \sum_{t}\delta_{t,i}\,h_{t-1,j}`, exIn: R`$\delta = (0{,}1;\ -0{,}3)$, $h_0 = 0$, $h_1 = 0{,}4$`, ex: [R`\frac{\partial L}{\partial w} = 0{,}1\cdot 0 + (-0{,}3)\cdot 0{,}4 = -0{,}12`],
      ru: [R`Градиент веса памяти $\frac{\partial L}{\partial w_{ij}}$`, 'Вес памяти на шаге $t$ умножал прошлое состояние $h_{t-1}$.', [R`Для каждого $t$: $\delta_{t,i}\cdot h_{t-1,j}$ (на первом шаге — $h_0$).`, 'Сложите по времени.'], R`Берите $h_{t-1}$, а не $h_t$.`],
      en: [R`The gradient of a memory weight $\frac{\partial L}{\partial w_{ij}}$`, 'At step $t$ the memory weight multiplied the previous state $h_{t-1}$.', [R`For every $t$: $\delta_{t,i}\cdot h_{t-1,j}$ (at the first step — $h_0$).`, 'Add over time.'], R`Take $h_{t-1}$, not $h_t$.`],
      uz: [R`Xotira vazni gradiyenti $\frac{\partial L}{\partial w_{ij}}$`, '$t$ qadamda xotira vazni oldingi $h_{t-1}$ holatni ko‘paytirgan.', [R`Har bir $t$ uchun: $\delta_{t,i}\cdot h_{t-1,j}$ (birinchi qadamda — $h_0$).`, 'Vaqt bo‘yicha qo‘shing.'], R`$h_t$ ni emas, $h_{t-1}$ ni oling.`],
    },
    rgb: {
      rule: R`\frac{\partial L}{\partial b_i} = \sum_{t}\delta_{t,i}`, exIn: R`$\delta = (0{,}1;\ -0{,}3)$`, ex: [R`\frac{\partial L}{\partial b} = 0{,}1 - 0{,}3 = -0{,}2`],
      ru: [R`Градиент сдвига ячейки $\frac{\partial L}{\partial b_i}$`, 'Сдвиг прибавлялся на каждом шаге времени.', [R`Сложите $\delta_{t,i}$ по всем шагам.`], 'Сумма, а не среднее.'],
      en: [R`The gradient of the cell’s bias $\frac{\partial L}{\partial b_i}$`, 'The bias was added at every time step.', [R`Add $\delta_{t,i}$ over all steps.`], 'A sum, not a mean.'],
      uz: [R`Yacheyka siljishi gradiyenti $\frac{\partial L}{\partial b_i}$`, 'Siljish har vaqt qadamida qo‘shilgan.', [R`$\delta_{t,i}$ larni barcha qadamlar bo‘yicha qo‘shing.`], 'O‘rtacha emas, yig‘indi.'],
    },
    rgn: {
      rule: R`\|\nabla L\| = \sqrt{\textstyle\sum_{\theta}\bigl(\frac{\partial L}{\partial\theta}\bigr)^2}`, exIn: R`градиенты $3$ и $-4$`, exInEn: 'gradients $3$ and $-4$', exInUz: 'gradiyentlar $3$ va $-4$', ex: [R`\|\nabla L\| = \sqrt{3^2 + (-4)^2} = 5`],
      ru: [R`Норма градиента $\|\nabla L\|$`, 'Длина вектора, в который сложены градиенты всех параметров сети.', ['Возведите в квадрат каждый градиент ($U$, $W$, $b$, $V$, $c$).', 'Сложите и извлеките корень (в поле: sqrt(…)).'], 'Норма одна на все параметры, а не своя у каждой матрицы.'],
      en: [R`The gradient norm $\|\nabla L\|$`, 'The length of the vector made of the gradients of all parameters of the network.', ['Square every gradient ($U$, $W$, $b$, $V$, $c$).', 'Add them and take the square root (in the box: sqrt(…)).'], 'There is one norm for all parameters, not one per matrix.'],
      uz: [R`Gradiyent normasi $\|\nabla L\|$`, 'Tarmoqning barcha parametrlari gradiyentlaridan tuzilgan vektor uzunligi.', ['Har bir gradiyentni kvadratga ko‘taring ($U$, $W$, $b$, $V$, $c$).', 'Qo‘shing va ildiz chiqaring (maydonda: sqrt(…)).'], 'Norma har matritsaga alohida emas, barcha parametrlarga bitta.'],
    },
    rkc: {
      rule: R`\kappa = \min\Bigl(1,\ \frac{\tau}{\|\nabla L\|}\Bigr)`, exIn: R`$\|\nabla L\| = 5$, $\tau = 1$`, ex: [R`\kappa = \tfrac{1}{5} = 0{,}2`],
      ru: [R`Множитель обрезки $\kappa$`, 'Во сколько раз укоротить градиент, чтобы его длина не превышала порог.', [R`Сравните норму с порогом $\tau$.`, R`Норма больше — $\kappa = \tau/\|\nabla L\|$; иначе $\kappa = 1$.`], 'Все градиенты умножают на одно и то же число — направление шага не меняется.'],
      en: [R`The clipping factor $\kappa$`, 'How much to shorten the gradient so that its length does not exceed the threshold.', [R`Compare the norm with the threshold $\tau$.`, R`If the norm is larger, $\kappa = \tau/\|\nabla L\|$; otherwise $\kappa = 1$.`], 'All gradients are multiplied by the same number — the direction of the step does not change.'],
      uz: [R`Qirqish ko‘paytuvchisi $\kappa$`, 'Gradiyent uzunligi chegaradan oshmasligi uchun uni necha marta qisqartirish kerak.', [R`Normani $\tau$ chegara bilan solishtiring.`, R`Norma katta bo‘lsa — $\kappa = \tau/\|\nabla L\|$; aks holda $\kappa = 1$.`], 'Barcha gradiyentlar bitta songa ko‘paytiriladi — qadam yo‘nalishi o‘zgarmaydi.'],
    },
    newAll: {
      rule: R`\theta^{(n+1)} = \theta^{(n)} + \Bigl(-\eta\,\kappa\,\frac{\partial L}{\partial \theta}\Bigr)`, exIn: R`$w = 0{,}5$, $\frac{\partial L}{\partial w} = -0{,}12$, $\eta = 0{,}5$, $\kappa = 1$`, ex: [R`w^{(1)} = 0{,}5 + (-0{,}5\cdot(-0{,}12)) = 0{,}56`],
      ru: ['Новое значение параметра', 'Шаг градиентного спуска: параметр сдвигается против своего градиента. Один сдвиг на всю последовательность.', [R`Умножьте градиент на $-\eta$ (и на $\kappa$, если в условии есть обрезка).`, 'Прибавьте к старому значению.'], 'Все параметры обновляются одновременно, по градиентам, найденным со старыми весами.'],
      en: ['The new value of a parameter', 'A gradient descent step: the parameter moves against its gradient. One shift for the whole sequence.', [R`Multiply the gradient by $-\eta$ (and by $\kappa$ if the problem has clipping).`, 'Add to the old value.'], 'All parameters are updated at the same time, by the gradients found with the old weights.'],
      uz: ['Parametrning yangi qiymati', 'Gradiyent tushish qadami: parametr o‘z gradiyentiga qarshi siljiydi. Butun ketma-ketlikka bitta siljish.', [R`Gradiyentni $-\eta$ ga ko‘paytiring (shartda qirqish bo‘lsa — $\kappa$ ga ham).`, 'Eski qiymatga qo‘shing.'], 'Barcha parametrlar eski vaznlarda topilgan gradiyentlar bo‘yicha bir vaqtda yangilanadi.'],
    },
  };
  const dotEn = (lang, x) => (lang === 'en' ? x.replace(/\{,\}/g, '.').replace(/;\\ /g, ',\\ ') : x);
  Object.keys(F).forEach((k) => ['ru', 'en', 'uz'].forEach((lg) => {
    const q = F[k];
    const [t, what, how, err] = q[lg];
    const exIn = lg === 'en' && q.exInEn ? q.exInEn : lg === 'uz' && q.exInUz ? q.exInUz : q.exIn;
    tables.FHELP[lg][k] = { t, what, rule: q.rule, how, exIn: dotEn(lg, exIn), ex: q.ex.map((x) => dotEn(lg, x)), err };
  }));

  /* =================================================================================
   * Условие, разбор шага, памятка, итог
   * ================================================================================= */
  const vecT = (v, nt, lang, d = 4) => (v.length === 1 ? nt(v[0], lang, d) : '\\begin{bmatrix}' + v.map((a) => nt(a, lang, d)).join(' \\\\ ') + '\\end{bmatrix}');
  const matT = (M, nt, lang, d = 4) => (M.length === 1 && M[0].length === 1 ? nt(M[0][0], lang, d) : '\\begin{bmatrix}' + M.map((r) => r.map((a) => nt(a, lang, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}');
  // знак препинания после формулы — внутрь неё: иначе запятая может уйти в начало следующей строки
  const tight = (text) => text.replace(/\$([^$]+)\$([,.;])/g, (_, f, c) => '$' + f + c + '$');
  function statement(p, lang, K) {
    const s = p.rnn;
    const lg = L3(lang);
    const X = T[lg];
    const N = names(s);
    const d = N.dm;
    const nt = K.ntex;
    const f = vecTex(R`z_t = U x_t + W h_{t-1} + b,\quad h_t = \varphi(z_t),\quad ` + (d.all ? R`o_t = V h_t + c,\quad L = \sum_{t} L_t` : 'o = V h_{' + d.T + '} + c'), s);
    const extra = [];
    extra.push(X.arch + ': ' + X.seqL + ' ' + X.stepsL(d.T) + ', ' + d.nI + ' → ' + X.state + ' ' + d.nH + ' ($\\varphi$ — ' + ACT_NAME[lg][s.act] + ') → ' + X.out + ' ' + d.nO + (s.out !== 'id' ? ' (' + ACT_NAME[lg][s.out] + ')' : '') + ', ' + (d.all ? X.each : X.last) + '. ' + X.lossL + ': ' + (d.nO === 1 ? LOSS_NAME[lg][s.loss].replace(R`\sum_i(\hat y_i - y_i)^2`, R`(\hat y - y)^2`) : LOSS_NAME[lg][s.loss]) + (d.all ? ', ' + X.sum : '') + '.');
    const lx = (t) => (s.labels && s.labels.x && s.labels.x[t - 1] ? ' (' + s.labels.x[t - 1] + ')' : '');
    const xs = d.outs.length ? Array.from({ length: d.T }, (_, k) => '${' + N.xV(k + 1) + ' = ' + vecT(s.x[k], nt, lang) + '}$' + lx(k + 1)).join(', ') : '';
    const lys = s.labels && s.labels.y && s.labels.y.some(Boolean) ? ' (' + s.labels.y.filter(Boolean).join(', ') + ')' : '';
    const ys = d.outs.map((t) => '${' + N.yV(t) + ' = ' + vecT(yOf(s, t), nt, lang) + '}$').join(', ');
    extra.push(X.data + ': ' + xs + ', ${' + N.hV(0, 0) + ' = ' + vecT(s.h0, nt, lang) + '}$; ' + (d.all ? X.targets : X.target) + ' ' + ys + lys + '; ' + X.step + ' $\\eta = ' + nt(s.eta, lang) + '$' + (s.clip > 0 ? '; ' + X.clip + ' $\\tau = ' + nt(s.clip, lang) + '$' : '') + '.');
    // каждая величина — в скобках {…}: строка не переносится между буквой и её вектором
    const par = [[N.UM(0), matT(s.U, nt, lang)], [N.WM(0), matT(s.W, nt, lang)], [N.bV(0), vecT(s.b, nt, lang)], [N.VM(0), matT(s.V, nt, lang)], [N.cV(0), vecT(s.c, nt, lang)]];
    extra.push(X.start + ': ' + par.map(([a, b]) => '${' + a + ' = ' + b + '}$').join(', ') + '.');
    return { formula: f, short: 'RNN ' + archShort(s), task: X.task(s.steps, d.all, s.clip > 0), extra: extra.map(tight) };
  }
  const EXPL = {
    ru: {
      cell: (list, t, T0) => 'Состояние после шага $' + t + '$: ' + list + '. ' + (t < T0 ? 'Оно уйдёт в следующий шаг — это память сети.' : 'Это итог всей последовательности: в нём след каждого входа.'),
      out: (list) => 'Ответ сети: ' + list + '.', loss: (L, dl) => 'Потери $' + L + '$.' + (dl === null ? '' : dl < 0 ? ' Меньше, чем до шага, — обучение идёт в нужную сторону.' : ' Больше, чем до шага: шаг $\\eta$ слишком велик.'),
      dout: 'Ошибка выхода: знак говорит, увеличивать или уменьшать ответ.', gv: 'Градиенты выходного слоя готовы — как в полносвязной сети, но с суммой по шагам с ответом.',
      bptt: (r, t, T0) => (t === T0 ? 'Последний шаг: будущего нет, ошибка пришла только через ответ.' : 'Ошибка прошла на шаг назад: длина $\\delta_{' + t + '}$ составляет ' + r + ' от длины $\\delta_{' + (t + 1) + '}$.') + (t === 1 && T0 > 1 ? ' Дошли до начала последовательности.' : ''),
      gu: 'Одни и те же веса собрали вклад каждого момента времени — это и есть обучение на всей последовательности.', clip: (cut) => (cut ? 'Градиент длиннее порога: все его части умножаются на один множитель, направление прежнее.' : 'Градиент не длиннее порога — обрезка его не меняет.'),
      upv: 'Веса выхода сдвинуты против градиентов.', uph: 'Ячейка обновлена один раз — и сразу для всех шагов времени.',
    },
    en: {
      cell: (list, t, T0) => 'The state after step $' + t + '$: ' + list + '. ' + (t < T0 ? 'It goes into the next step — this is the memory of the network.' : 'This is the summary of the whole sequence: it carries a trace of every input.'),
      out: (list) => 'The network’s answer: ' + list + '.', loss: (L, dl) => 'The loss is $' + L + '$.' + (dl === null ? '' : dl < 0 ? ' Smaller than before the step — training goes the right way.' : ' Larger than before the step: the step $\\eta$ is too big.'),
      dout: 'The output error: the sign tells whether to raise or lower the answer.', gv: 'The gradients of the output layer are ready — as in a fully connected network, but summed over the steps with an answer.',
      bptt: (r, t, T0) => (t === T0 ? 'The last step: there is no future, the error came only through the answer.' : 'The error moved one step back: the length of $\\delta_{' + t + '}$ is ' + r + ' of the length of $\\delta_{' + (t + 1) + '}$.') + (t === 1 && T0 > 1 ? ' We have reached the beginning of the sequence.' : ''),
      gu: 'The same weights collected the contribution of every moment of time — this is training on the whole sequence.', clip: (cut) => (cut ? 'The gradient is longer than the threshold: all its parts are multiplied by one factor, the direction stays.' : 'The gradient is not longer than the threshold — clipping does not change it.'),
      upv: 'The output weights moved against their gradients.', uph: 'The cell was updated once — and at once for all time steps.',
    },
    uz: {
      cell: (list, t, T0) => '$' + t + '$-qadamdan keyingi holat: ' + list + '. ' + (t < T0 ? 'U keyingi qadamga ketadi — bu tarmoq xotirasi.' : 'Bu butun ketma-ketlik yakuni: unda har bir kirishning izi bor.'),
      out: (list) => 'Tarmoq javobi: ' + list + '.', loss: (L, dl) => 'Yo‘qotish $' + L + '$.' + (dl === null ? '' : dl < 0 ? ' Qadamdan oldingidan kichik — o‘qitish to‘g‘ri tomonga ketyapti.' : ' Qadamdan oldingidan katta: $\\eta$ qadam juda katta.'),
      dout: 'Chiqish xatosi: ishora javobni oshirish yoki kamaytirishni aytadi.', gv: 'Chiqish qatlami gradiyentlari tayyor — to‘liq bog‘langan tarmoqdagidek, lekin javobli qadamlar bo‘yicha yig‘indi bilan.',
      bptt: (r, t, T0) => (t === T0 ? 'Oxirgi qadam: kelajak yo‘q, xato faqat javob orqali keldi.' : 'Xato bir qadam orqaga o‘tdi: $\\delta_{' + t + '}$ uzunligi $\\delta_{' + (t + 1) + '}$ uzunligining ' + r + ' qismi.') + (t === 1 && T0 > 1 ? ' Ketma-ketlik boshiga yetdik.' : ''),
      gu: 'Bir xil vaznlar har bir vaqt lahzasining hissasini yig‘di — butun ketma-ketlikda o‘qitish shu.', clip: (cut) => (cut ? 'Gradiyent chegaradan uzun: barcha qismlari bitta ko‘paytuvchiga ko‘paytiriladi, yo‘nalish o‘zgarmaydi.' : 'Gradiyent chegaradan uzun emas — qirqish uni o‘zgartirmaydi.'),
      upv: 'Chiqish vaznlari gradiyentlarga qarshi siljidi.', uph: 'Yacheyka bir marta yangilandi — va birdaniga barcha vaqt qadamlari uchun.',
    },
  };
  const len = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0));
  function explain(p, s, lang, K) {
    const X = EXPL[L3(lang)];
    const v = (f) => K.ntex(f.value, lang, 4);
    const spec = p.rnn;
    const d = dims(spec);
    const it = runOf(spec, s.t + 1);
    const list = (fs) => fs.slice(0, 9).map((f) => '$' + f.lhs + ' = ' + v(f) + '$').join(', ');
    const tm = +(/^[a-z]+(\d+)_/.exec(s.key) || [])[1] || 0;
    switch (s.type) {
      case 'rnn.cell': return X.cell(list(s.fields.filter((f) => f.role === 'ca')), tm, d.T);
      case 'rnn.out': return X.out(list(s.fields.filter((f) => f.role !== 'fo' || spec.out === 'id')));
      case 'rnn.loss': return X.loss(names(spec).LT(s.t) + ' = ' + K.ntex(it[s.t].L, lang, 5), s.t ? it[s.t].L - it[s.t - 1].L : null);
      case 'rnn.bptt': {
        const b = it[s.t].bw;
        const r = tm < d.T && len(b.dz[tm + 1]) > 0 ? '$' + K.ntex((100 * len(b.dz[tm])) / len(b.dz[tm + 1]), lang, 1) + '\\,\\%$' : '$0\\,\\%$';
        return vecText(X.bptt(r, tm, d.T), spec);
      }
      case 'rnn.clip': return X.clip(it[s.t].bw.kap < 1);
      default: return X[s.type.replace('rnn.', '')] || '';
    }
  }
  const HOWTO = {
    ru: { title: 'Как решать', link: 'Обратный проход — в уроке', items: [R`A. Прямой проход слева направо: на каждом шаге $z_t = U x_t + W h_{t-1} + b$, $h_t = \varphi(z_t)$; ответ $o = V h + c$ — там, где он спрашивается.`, R`B. Ошибка $\hat y - y$ и потери; ответы на каждом шаге — потери складываются.`, R`C. Назад справа налево: $\delta^{\circ}$, затем $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$ и $\delta_t = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)$; градиенты общих весов — суммы по времени: $\sum_t\delta_t x_t^{\mathsf T}$, $\sum_t\delta_t h_{t-1}^{\mathsf T}$, $\sum_t\delta_t$.`, R`D. Обновление: $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$; с обрезкой — множитель $\kappa = \min(1, \tau/\|\nabla L\|)$.`, 'E. Проверка: прямой проход с новыми весами — потери должны уменьшиться.'] },
    en: { title: 'How to solve', link: 'The backward pass — in lesson', items: [R`A. The forward pass from left to right: at every step $z_t = U x_t + W h_{t-1} + b$, $h_t = \varphi(z_t)$; the answer $o = V h + c$ — where it is asked for.`, R`B. The error $\hat y - y$ and the loss; with answers at every step the losses add up.`, R`C. Backwards from right to left: $\delta^{\circ}$, then $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$ and $\delta_t = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)$; the gradients of the shared weights are sums over time: $\sum_t\delta_t x_t^{\mathsf T}$, $\sum_t\delta_t h_{t-1}^{\mathsf T}$, $\sum_t\delta_t$.`, R`D. Update: $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$; with clipping — the factor $\kappa = \min(1, \tau/\|\nabla L\|)$.`, 'E. Check: a forward pass with the new weights — the loss should go down.'] },
    uz: { title: 'Qanday yechish', link: 'Teskari o‘tish — darsda', items: [R`A. Chapdan o‘ngga to‘g‘ri o‘tish: har qadamda $z_t = U x_t + W h_{t-1} + b$, $h_t = \varphi(z_t)$; javob $o = V h + c$ — so‘ralgan joyda.`, R`B. $\hat y - y$ xatolik va yo‘qotish; javob har qadamda bo‘lsa, yo‘qotishlar qo‘shiladi.`, R`C. O‘ngdan chapga orqaga: $\delta^{\circ}$, keyin $\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}$ va $\delta_t = \frac{\partial L}{\partial h_t}\odot\varphi'(z_t)$; umumiy vaznlar gradiyentlari — vaqt bo‘yicha yig‘indilar: $\sum_t\delta_t x_t^{\mathsf T}$, $\sum_t\delta_t h_{t-1}^{\mathsf T}$, $\sum_t\delta_t$.`, R`D. Yangilash: $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$; qirqishda — $\kappa = \min(1, \tau/\|\nabla L\|)$ ko‘paytuvchi.`, 'E. Tekshiruv: yangi vaznlar bilan to‘g‘ri o‘tish — yo‘qotish kamayishi kerak.'] },
  };
  function howto(p, lang) {
    const H = HOWTO[L3(lang)];
    return { title: H.title, items: vecAll(H.items, p.rnn).map(tight), lesson: '8.3', anchor: 'equations', link: H.link + ' 8.3' };
  }
  const SUMT = { ru: 'потери', en: 'loss', uz: 'yo‘qotish' };
  function summary(p, lang, K) {
    const ok = (p.st && p.st.ok) || {};
    const s = p.rnn;
    const it = runOf(s, s.steps + 3);
    const d = dims(s);
    const rows = [];
    const sep = lang === 'en' ? ',\\ ' : ';\\ ';
    const show = (v) => (v.length > 1 ? '(' + v.map((x) => K.ntex(x, lang, 4)).join(sep) + ')' : K.ntex(v[0], lang, 4));
    for (let n = 0; n < it.length; n++) {
      if (!(ok['loss_' + n] === 1 || ok['loss_' + n] === 2)) continue;
      rows.push(['$' + n + '$', '$' + show(it[n].fw.h[d.T]) + '$', '$' + d.outs.map((t) => show(it[n].fw.yh[t])).join(sep) + '$', '$' + K.ntex(it[n].L, lang, 5) + '$']);
    }
    return { head: ['$n$', '$' + (d.nH > 1 ? '\\mathbf h' : 'h') + '_{' + d.T + '}^{(n)}$', d.nO > 1 ? R`$\hat{\mathbf y}^{(n)}$` : R`$\hat y^{(n)}$`, SUMT[L3(lang)] + ' $L^{(n)}$'], rows };
  }

  /* =================================================================================
   * Проверка условия и схема ответа ИИ
   * ================================================================================= */
  const VV = {
    ru: { kink: 'входы ReLU не должны попадать в излом: z = 0', blow: 'числа слишком велики или не определены' },
    en: { kink: 'ReLU inputs must not hit the kink: z = 0', blow: 'the numbers are too large or undefined' },
    uz: { kink: 'ReLU kirishlari sinish nuqtasiga tushmasligi kerak: z = 0', blow: 'sonlar juda katta yoki aniqlanmagan' },
  };
  function validate(r, p, errors, lang) {
    const spec = readSpec(r.rnn);
    if (!spec) {
      errors.push(tables.VERR[L3(lang)].rnn);
      return;
    }
    numErrors(spec, spec.steps + 1).forEach((e) => errors.push(VV[L3(lang)][e]));
    if (!errors.length) p.rnn = spec;
  }
  /** Ответы модели для сверки: потери до шага и градиент сдвига ячейки. */
  const answers = (D) => [['out', D.it[0].L], ['grad', D.it[0].bw.gb]];
  const more = { max: () => 3, steps: (p) => p.rnn.steps, can: (p, U) => numErrors(p.rnn, U).length === 0 };
  const moreNote = (p, lang) => TL(lang).moreNote(p.rnn.steps);
  const calcInfo = () => null;
  const schema = (K) => K.obj({
    x: K.arr(K.arr(K.nm)), h0: K.arr(K.nm), U: K.arr(K.arr(K.nm)), W: K.arr(K.arr(K.nm)), b: K.arr(K.nm), V: K.arr(K.arr(K.nm)), c: K.arr(K.nm),
    act: { type: 'string', enum: ACTS }, out: { type: 'string', enum: OUTS }, loss: { type: 'string', enum: LOSSES }, mode: { type: 'string', enum: YMODES },
    y: K.arr(K.arr(K.nm)), clip: K.nm, eta: K.nm, steps: { type: 'integer' }, labels: K.obj({ x: K.arr(K.str), y: K.arr(K.str) }),
  });

  Object.assign(A, { vecTex, vecText, vecAll, tight, ACT_NAME, LOSS_NAME, T, tables, statement, explain, howto, summary, validate, answers, more, moreNote, calcInfo, schema });
})(typeof window !== 'undefined' ? window : globalThis);
