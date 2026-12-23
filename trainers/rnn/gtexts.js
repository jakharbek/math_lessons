/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: тексты ячеек с вентилями (MC.nnArch.lstm, MC.nnArch.gru) на трёх языках — названия шагов,
 * вводные, подсказки, узнаваемые ошибки, справка полей, условие, памятка, итог, проверка задач, схема ответа ИИ.
 * Числа — только из движка (gated.js). Строки таблиц — тройки [ru, en, uz]. TeX — в String.raw.
 * В текстах записана векторная форма (\mathbf h, W^{f}, \odot); fit(text, s) приводит её к размерам задачи: вектор из одного
 * числа — обычная буква, матрица 1×1 — строчная без транспонирования, \odot между числами — «·».
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const G = MC.gated;
  const R = String.raw;
  const { CELL, KINDS, LIM, dims, names, runOf, archShort, yOf, OUTS, YMODES, readSpec, numErrors } = G;
  const LG = ['ru', 'en', 'uz'];
  const L3 = (lang) => (lang === 'en' || lang === 'uz' ? lang : 'ru');
  const pick3 = (v, k) => (Array.isArray(v) ? v[k] : Object.fromEntries(Object.entries(v).map(([key, q]) => [key, pick3(q, k)])));
  const tr3 = (rows) => Object.fromEntries(LG.map((lg, k) => [lg, pick3(rows, k)]));
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);

  /** Векторная запись текста — под размеры задачи. */
  function fit(text, s) {
    const d = dims(s);
    const thin = (tex) => {
      let t = tex;
      if (d.nO === 1) t = t.replace(/\\mathbf ([bsy])(?=\^\{y\}|_|$|[^\^a-z])/g, (m, q, at, all) => (q === 'b' && !/^\\mathbf b\^\{y\}/.test(all.slice(at)) ? m : q)).replace(/\\boldsymbol\\delta(?=\^\{y\})/g, '\\delta').replace(/\\hat\{\\mathbf y\}/g, '\\hat y');
      if (d.nI === 1) t = t.replace(/\\mathbf x/g, 'x');
      if (d.nH * d.nI === 1) t = t.replace(/(^|[^A-Za-z\\])U(?![A-Za-z])/g, '$1u');
      if (d.nO * d.nH === 1) t = t.replace(/(^|[^A-Za-z\\])V\^\{\\mathsf T\}/g, '$1v').replace(/(^|[^A-Za-z\\])V(?![A-Za-z])/g, '$1v');
      if (d.nH === 1) {
        t = t.replace(/\(W\^\{([a-z])\}\)\^\{\\mathsf T\}/g, 'w^{$1}').replace(/(^|[^A-Za-z\\])W(?![A-Za-z])/g, '$1w')
          .replace(/\\tilde\{\\mathbf ([ch])\}/g, '\\tilde $1').replace(/\\mathbf ([acfhimorz])/g, '$1').replace(/\\mathbf b(?!\^\{y\})/g, 'b')
          .replace(/\\boldsymbol\\delta(?!\^\{y\})/g, '\\delta').replace(/\\odot/g, '\\cdot');
      }
      return t;
    };
    return String(text).replace(/\$([^$]+)\$/g, (_, tex) => '$' + thin(tex) + '$');
  }
  /** Знак препинания после формулы — внутрь неё: иначе он уходит на новую строку. */
  const tight = (text) => text.replace(/\$([^$]+)\$([,.;])/g, (_, f, c) => '$' + f + c + '$');

  const OUT_NAME = tr3({ id: ['линейный', 'linear', 'chiziqli'], sig: ['сигмоида', 'sigmoid', 'sigmoida'], softmax: ['softmax', 'softmax', 'softmax'] });
  const LOSS_NAME = tr3({
    mse: [R`квадратичные $\tfrac12\sum_i(\hat y_i - y_i)^2$`, R`squared $\tfrac12\sum_i(\hat y_i - y_i)^2$`, R`kvadratik $\tfrac12\sum_i(\hat y_i - y_i)^2$`],
    bce: [R`бинарная перекрёстная энтропия $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, R`binary cross-entropy $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, R`binar kross-entropiya $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`],
    ce: [R`перекрёстная энтропия $-\sum_i y_i\ln\hat y_i$`, R`cross-entropy $-\sum_i y_i\ln\hat y_i$`, R`kross-entropiya $-\sum_i y_i\ln\hat y_i$`],
  });
  /** Имена вентилей и кандидата: [именительный, что решает]. */
  const GATE = {
    lstm: tr3({
      f: [['вентиль забывания', 'сколько старой памяти оставить'], ['the forget gate', 'how much of the old memory to keep'], ['unutish ventili', 'eski xotiraning qanchasini qoldirish']],
      i: [['входной вентиль', 'сколько нового записать в память'], ['the input gate', 'how much of the new to write into the memory'], ['kirish ventili', 'xotiraga yangisidan qancha yozish']],
      o: [['выходной вентиль', 'какую часть памяти показать наружу'], ['the output gate', 'what part of the memory to show outside'], ['chiqish ventili', 'xotiraning qaysi qismini tashqariga ko‘rsatish']],
      c: [['кандидат в память', 'что именно предлагается записать'], ['the memory candidate', 'what exactly is offered for writing'], ['xotiraga nomzod', 'aynan nima yozish taklif qilinadi']],
    }),
    gru: tr3({
      z: [['вентиль обновления', 'какая доля состояния станет новой'], ['the update gate', 'what share of the state becomes new'], ['yangilash ventili', 'holatning qancha ulushi yangi bo‘ladi']],
      r: [['вентиль сброса', 'сколько прошлого увидит кандидат'], ['the reset gate', 'how much of the past the candidate sees'], ['tashlash ventili', 'nomzod o‘tmishning qanchasini ko‘radi']],
      h: [['кандидат в состояние', 'каким могло бы стать состояние'], ['the state candidate', 'what the state could become'], ['holatga nomzod', 'holat qanday bo‘lishi mumkinligi']],
    }),
  };
  const GEN_RU = { f: 'вентиля забывания', i: 'входного вентиля', o: 'выходного вентиля', c: 'кандидата', z: 'вентиля обновления', r: 'вентиля сброса', h: 'кандидата' };

  /* =================================================================================
   * Названия шагов
   * ================================================================================= */
  const NB = '\u00a0';
  const it3 = [(n) => (n ? ' (шаг' + NB + (n + 1) + ')' : ''), (n) => (n ? ' (step' + NB + (n + 1) + ')' : ''), (n) => (n ? ' (' + (n + 1) + '-qadam)' : '')];
  const CH = ['Проверка. ', 'Check. ', 'Tekshiruv. '];
  const at3 = [(t) => 'Момент $t = ' + t + '$: ', (t) => 'Time $t = ' + t + '$: ', (t) => '$t = ' + t + '$ vaqt: '];
  const back3 = [(t) => 'Назад во времени, $t = ' + t + '$: ', (t) => 'Back in time, $t = ' + t + '$: ', (t) => 'Vaqt bo‘ylab orqaga, $t = ' + t + '$: '];
  const gname = (kind, k, g) => (k === 0 ? GEN_RU[g] : GATE[kind][LG[k]][g][0]);
  const TT = {
    lstm: {
      gates: [R`вентили $\mathbf f_t$, $\mathbf i_t$, $\mathbf o_t$ и кандидат $\tilde{\mathbf c}_t$`, R`the gates $\mathbf f_t$, $\mathbf i_t$, $\mathbf o_t$ and the candidate $\tilde{\mathbf c}_t$`, R`$\mathbf f_t$, $\mathbf i_t$, $\mathbf o_t$ ventillar va $\tilde{\mathbf c}_t$ nomzod`],
      mem: [R`память $\mathbf c_t$ и состояние $\mathbf h_t$`, R`the memory $\mathbf c_t$ and the state $\mathbf h_t$`, R`$\mathbf c_t$ xotira va $\mathbf h_t$ holat`],
      backH: [R`градиенты состояния $\frac{\partial L}{\partial \mathbf h_t}$ и памяти $\frac{\partial L}{\partial \mathbf c_t}$`, R`the gradients of the state $\frac{\partial L}{\partial \mathbf h_t}$ and of the memory $\frac{\partial L}{\partial \mathbf c_t}$`, R`$\frac{\partial L}{\partial \mathbf h_t}$ holat va $\frac{\partial L}{\partial \mathbf c_t}$ xotira gradiyentlari`],
      backG: [R`ошибки вентилей и кандидата $\boldsymbol\delta^{f}_t$, $\boldsymbol\delta^{i}_t$, $\boldsymbol\delta^{o}_t$, $\boldsymbol\delta^{c}_t$`, R`the errors of the gates and the candidate $\boldsymbol\delta^{f}_t$, $\boldsymbol\delta^{i}_t$, $\boldsymbol\delta^{o}_t$, $\boldsymbol\delta^{c}_t$`, R`ventillar va nomzod xatolari $\boldsymbol\delta^{f}_t$, $\boldsymbol\delta^{i}_t$, $\boldsymbol\delta^{o}_t$, $\boldsymbol\delta^{c}_t$`],
    },
    gru: {
      gates: [R`вентили обновления $\mathbf z_t$ и сброса $\mathbf r_t$`, R`the update gate $\mathbf z_t$ and the reset gate $\mathbf r_t$`, R`$\mathbf z_t$ yangilash va $\mathbf r_t$ tashlash ventillari`],
      cand: [R`кандидат $\tilde{\mathbf h}_t$`, R`the candidate $\tilde{\mathbf h}_t$`, R`$\tilde{\mathbf h}_t$ nomzod`],
      mem: [R`новое состояние $\mathbf h_t$`, R`the new state $\mathbf h_t$`, R`$\mathbf h_t$ yangi holat`],
      backH: [R`градиент состояния $\frac{\partial L}{\partial \mathbf h_t}$`, R`the gradient of the state $\frac{\partial L}{\partial \mathbf h_t}$`, R`$\frac{\partial L}{\partial \mathbf h_t}$ holat gradiyenti`],
      backG: [R`ошибки кандидата и вентилей $\boldsymbol\delta^{h}_t$, $\boldsymbol\delta^{r}_t$, $\boldsymbol\delta^{z}_t$`, R`the errors of the candidate and the gates $\boldsymbol\delta^{h}_t$, $\boldsymbol\delta^{r}_t$, $\boldsymbol\delta^{z}_t$`, R`nomzod va ventillar xatolari $\boldsymbol\delta^{h}_t$, $\boldsymbol\delta^{r}_t$, $\boldsymbol\delta^{z}_t$`],
    },
  };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  /** Названия шагов вида: (n, {t, g, all, s}) → строка. */
  function titles(kind, k) {
    const X = TT[kind];
    const tm = (key, pre, back) => (n, o) => fit((back ? '' : n ? CH[k] : '') + pre[k](o.t) + X[key][k].replace(/_t\b/g, '_{' + o.t + '}') + (back ? it3[k](n) : ''), o.s);
    const all = (a, back) => (n, o) => fit((back || !n ? '' : CH[k]) + (typeof a[k] === 'function' ? a[k](n, o) : a[k]) + (back ? it3[k](n) : ''), o.s);
    const o = {
      gates: tm('gates', at3), mem: tm('mem', at3), backH: tm('backH', back3, true), backG: tm('backG', back3, true),
      out: all([(n, q) => (q.all ? 'Ответы сети на каждом шаге времени' : 'Ответ сети после последнего шага времени'), (n, q) => (q.all ? 'The network’s answers at every time step' : 'The network’s answer after the last time step'), (n, q) => (q.all ? 'Tarmoqning har vaqt qadamidagi javoblari' : 'Tarmoqning oxirgi vaqt qadamidan keyingi javobi')]),
      loss: all(['Ошибка и потери', 'Error and loss', 'Xatolik va yo‘qotish']),
      dout: all([R`Обратный проход: ошибка выхода $\boldsymbol\delta^{y} = \hat{\mathbf y} - \mathbf y$`, R`Backward pass: the output error $\boldsymbol\delta^{y} = \hat{\mathbf y} - \mathbf y$`, R`Teskari o‘tish: chiqish xatosi $\boldsymbol\delta^{y} = \hat{\mathbf y} - \mathbf y$`], true),
      gradV: all([R`Градиенты выходного слоя: $\frac{\partial L}{\partial V}$, $\frac{\partial L}{\partial \mathbf b^{y}}$`, R`Gradients of the output layer: $\frac{\partial L}{\partial V}$, $\frac{\partial L}{\partial \mathbf b^{y}}$`, R`Chiqish qatlami gradiyentlari: $\frac{\partial L}{\partial V}$, $\frac{\partial L}{\partial \mathbf b^{y}}$`], true),
      gradG: (n, q) => fit([(a) => 'Градиенты ' + a + ' — сумма по времени: ', (a) => 'Gradients of ' + a + ' — a sum over time: ', (a) => cap(a) + ' gradiyentlari — vaqt bo‘yicha yig‘indi: '][k](gname(kind, k, q.g)) + ['U', 'W', '\\mathbf b'].map((x) => R`$\frac{\partial L}{\partial ` + x + '^{' + q.g + '}}$').join(', ') + it3[k](n), q.s),
      clip: all([R`Обрезка градиента: норма $\|\nabla L\|$ и множитель $\kappa$`, R`Gradient clipping: the norm $\|\nabla L\|$ and the factor $\kappa$`, R`Gradiyentni qirqish: $\|\nabla L\|$ norma va $\kappa$ ko‘paytuvchi`], true),
      updV: (n) => ['Обновление выходного слоя (шаг' + NB + (n + 1) + ')', 'Update of the output layer (step' + NB + (n + 1) + ')', 'Chiqish qatlamini yangilash (' + (n + 1) + '-qadam)'][k],
      updG: (n, q) => [(a) => 'Обновление ' + a + ' (шаг' + NB + (n + 1) + ')', (a) => 'Update of ' + a + ' (step' + NB + (n + 1) + ')', (a) => cap(a) + 'ni yangilash (' + (n + 1) + '-qadam)'][k](gname(kind, k, q.g)),
    };
    if (X.cand) o.cand = tm('cand', at3);
    return o;
  }

  /* =================================================================================
   * Общие строки видов
   * ================================================================================= */
  const task3 = [
    (n, all, clip) => (n === 0 ? 'Сделайте прямой проход по всей последовательности, посчитайте потери и обратным проходом во времени найдите градиенты всех параметров' + (clip ? ', их норму и множитель обрезки' : '') + '.' : 'Сделайте ' + (n === 1 ? 'один шаг обучения' : n + ' шага обучения') + ': прямой проход через вентили, потери, обратный проход во времени, ' + (clip ? 'обрезка градиента, ' : '') + 'обновление всех параметров и проверка с новыми весами.') + (all ? ' Ответ сеть даёт на каждом шаге времени, потери складываются.' : ' Ответ один — после последнего шага времени.'),
    (n, all, clip) => (n === 0 ? 'Do the forward pass over the whole sequence, compute the loss and find the gradients of all parameters by the backward pass through time' + (clip ? ', their norm and the clipping factor' : '') + '.' : 'Make ' + (n === 1 ? 'one training step' : n + ' training steps') + ': the forward pass through the gates, the loss, the backward pass through time, ' + (clip ? 'gradient clipping, ' : '') + 'the update of all parameters and a check with the new weights.') + (all ? ' The network answers at every time step, the losses add up.' : ' There is one answer — after the last time step.'),
    (n, all, clip) => (n === 0 ? 'Butun ketma-ketlik bo‘ylab to‘g‘ri o‘tishni bajaring, yo‘qotishni hisoblang va vaqt bo‘ylab teskari o‘tish bilan barcha parametrlar gradiyentlarini' + (clip ? ', ularning normasi va qirqish ko‘paytuvchisini' : '') + ' toping.' : n + ' ta o‘qitish qadamini bajaring: ventillar orqali to‘g‘ri o‘tish, yo‘qotish, vaqt bo‘ylab teskari o‘tish, ' + (clip ? 'gradiyentni qirqish, ' : '') + 'barcha parametrlarni yangilash va yangi vaznlar bilan tekshiruv.') + (all ? ' Tarmoq har bir vaqt qadamida javob beradi, yo‘qotishlar qo‘shiladi.' : ' Javob bitta — oxirgi vaqt qadamidan keyin.'),
  ];
  const upN = R` $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ `;
  const more3 = [
    (n) => (n === 0 ? 'По условию — один прямой и обратный проход. Хотите обучать дальше — создайте следующий шаг: ' : 'По условию — ' + (n === 1 ? '1 шаг обучения' : n + ' шага обучения') + '. Хотите ещё — создайте следующий шаг: ') + 'обновление всех параметров' + upN + 'и прямой проход по последовательности после него.',
    (n) => (n === 0 ? 'The problem asks for one forward and backward pass. Want to train further — create the next step: ' : 'The problem asks for ' + (n === 1 ? '1 training step' : n + ' training steps') + '. Want more — create the next step: ') + 'the update of all parameters' + upN + 'and a forward pass over the sequence after it.',
    (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish. Davom ettirmoqchi bo‘lsangiz, keyingi qadamni yarating: ' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami. Davom ettirish uchun keyingi qadamni yarating: ') + 'barcha parametrlarni yangilash' + upN + 'va undan keyin ketma-ketlik bo‘ylab to‘g‘ri o‘tish.',
  ];
  const T = {
    lstm: tr3({
      kind: ['LSTM', 'LSTM', 'LSTM'],
      kindDesc: [R`Ячейка с отдельной памятью $\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t$: вентили решают, что забыть, что записать и что показать. Назад по памяти ошибка идёт почти без потерь — умножается только на $\mathbf f_t$.`, R`A cell with a separate memory $\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t$: the gates decide what to forget, what to write and what to show. Back along the memory the error travels almost without loss — it is multiplied only by $\mathbf f_t$.`, R`Alohida xotirali yacheyka $\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t$: ventillar nimani unutish, nimani yozish va nimani ko‘rsatishni hal qiladi. Xotira bo‘ylab orqaga xato deyarli yo‘qolmay ketadi — faqat $\mathbf f_t$ ga ko‘paytiriladi.`],
      note: [R`Обозначения: $\mathbf a^{f}_t$ — сумма вентиля до сигмоиды, $\mathbf s_t$ — выход до активации, $\mathbf b^{y}$ — сдвиг выхода.`, R`Notation: $\mathbf a^{f}_t$ is the sum of a gate before the sigmoid, $\mathbf s_t$ — the output before the activation, $\mathbf b^{y}$ — the output bias.`, R`Belgilashlar: $\mathbf a^{f}_t$ — ventilning sigmoidagacha yig‘indisi, $\mathbf s_t$ — aktivatsiyagacha chiqish, $\mathbf b^{y}$ — chiqish siljishi.`],
    }),
    gru: tr3({
      kind: ['GRU', 'GRU', 'GRU'],
      kindDesc: [R`Два вентиля и одно состояние: $\mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$. Вентиль сброса $\mathbf r_t$ решает, сколько прошлого увидит кандидат, вентиль обновления $\mathbf z_t$ — какую долю состояния заменить.`, R`Two gates and one state: $\mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$. The reset gate $\mathbf r_t$ decides how much of the past the candidate sees, the update gate $\mathbf z_t$ — what share of the state to replace.`, R`Ikki ventil va bitta holat: $\mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$. $\mathbf r_t$ tashlash ventili nomzod o‘tmishning qanchasini ko‘rishini, $\mathbf z_t$ yangilash ventili holatning qancha ulushini almashtirishni hal qiladi.`],
      note: [R`Здесь $\mathbf z_t$ — доля нового; в PyTorch и части статей $\mathbf z_t$ — доля старого. Обозначения: $\mathbf a^{z}_t$ — сумма вентиля до сигмоиды, $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$, $\mathbf s_t$ — выход до активации, $\mathbf b^{y}$ — сдвиг выхода.`, R`Here $\mathbf z_t$ is the share of the new; in PyTorch and some papers $\mathbf z_t$ is the share of the old. Notation: $\mathbf a^{z}_t$ is the sum of a gate before the sigmoid, $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$, $\mathbf s_t$ — the output before the activation, $\mathbf b^{y}$ — the output bias.`, R`Bu yerda $\mathbf z_t$ — yangining ulushi; PyTorch va ayrim maqolalarda $\mathbf z_t$ — eskining ulushi. Belgilashlar: $\mathbf a^{z}_t$ — ventilning sigmoidagacha yig‘indisi, $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$, $\mathbf s_t$ — aktivatsiyagacha chiqish, $\mathbf b^{y}$ — chiqish siljishi.`],
    }),
  };
  const W = tr3({
    arch: ['Устройство', 'Structure', 'Tuzilishi'], lossL: ['Потери', 'Loss', 'Yo‘qotish'], data: ['Данные', 'Data', 'Ma’lumotlar'], start: ['Начальные параметры', 'Initial parameters', 'Boshlang‘ich parametrlar'], step: ['шаг', 'step', 'qadam'],
    seqL: ['последовательность из', 'a sequence of', 'ketma-ketlik:'], state: ['состояние', 'state', 'holat'], mem: ['память', 'memory', 'xotira'], out: ['выход', 'output', 'chiqish'], last: ['ответ после последнего шага', 'the answer after the last step', 'oxirgi qadamdan keyingi javob'], each: ['ответ на каждом шаге', 'an answer at every step', 'har qadamda javob'],
    sum: ['сумма по шагам времени', 'summed over the time steps', 'vaqt qadamlari bo‘yicha yig‘indi'], clip: ['обрезка градиента по норме, порог', 'gradient clipping by norm, threshold', 'gradiyentni norma bo‘yicha qirqish, chegara'], target: ['правильный ответ', 'correct answer', 'to‘g‘ri javob'], targets: ['правильные ответы', 'correct answers', 'to‘g‘ri javoblar'], outW: ['выходной слой', 'the output layer', 'chiqish qatlami'],
  });
  const stepsL = { ru: (n) => n + (n < 5 ? ' шагов' : ' шагов'), en: (n) => n + ' steps', uz: (n) => n + ' qadam' };

  /* =================================================================================
   * Вводные шага и подсказки
   * ================================================================================= */
  const by = (rows) => tr3(rows);
  const upd = [R`Каждый параметр сдвигается против своего градиента: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$. Все градиенты найдены при старых весах.`, R`Every parameter moves against its gradient: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$. All gradients were found with the old weights.`, R`Har bir parametr o‘z gradiyentiga qarshi siljiydi: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$. Barcha gradiyentlar eski vaznlarda topilgan.`];
  const shared = {
    out: [R`Состояние читает линейный слой: $\mathbf s_t = V\mathbf h_t + \mathbf b^{y}$, затем — активация выхода.`, R`A linear layer reads the state: $\mathbf s_t = V\mathbf h_t + \mathbf b^{y}$, then comes the output activation.`, R`Holatni chiziqli qatlam o‘qiydi: $\mathbf s_t = V\mathbf h_t + \mathbf b^{y}$, keyin — chiqish aktivatsiyasi.`],
    loss: ['Потери измеряют, насколько ответ далёк от правильного. Чем меньше, тем лучше.', 'The loss measures how far the answer is from the correct one. The smaller, the better.', 'Yo‘qotish javob to‘g‘risidan qanchalik uzoqligini o‘lchaydi. Qancha kichik bo‘lsa, shuncha yaxshi.'],
    dout: [R`Активация выхода и потери подобраны друг к другу, поэтому ошибка выхода — просто разность: $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`The output activation and the loss are matched, so the output error is just a difference: $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Chiqish aktivatsiyasi va yo‘qotish bir-biriga moslangan, shuning uchun chiqish xatosi — oddiy ayirma: $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`],
    gradV: [R`Градиент веса — ошибка на его выходе, умноженная на число, которое он умножал. Если ответов несколько, вклады шагов складываются.`, R`The gradient of a weight is the error at its output times the number it multiplied. If there are several answers, the contributions of the steps add up.`, R`Vazn gradiyenti — uning chiqishidagi xato u ko‘paytirgan songa ko‘paytirilgani. Javoblar bir nechta bo‘lsa, qadamlar hissalari qo‘shiladi.`],
    gradG: [R`Веса вентиля одни и те же на всех шагах времени, поэтому их градиент — сумма вкладов всех шагов.`, R`The weights of a gate are the same at all time steps, so their gradient is the sum of the contributions of all steps.`, R`Ventil vaznlari barcha vaqt qadamlarida bir xil, shuning uchun ularning gradiyenti — barcha qadamlar hissalari yig‘indisi.`],
    clip: [R`Если градиент длиннее порога $\tau$, его укорачивают, не меняя направления: все градиенты умножаются на $\kappa = \min(1, \tau/\|\nabla L\|)$.`, R`If the gradient is longer than the threshold $\tau$, it is shortened without changing its direction: all gradients are multiplied by $\kappa = \min(1, \tau/\|\nabla L\|)$.`, R`Gradiyent $\tau$ chegaradan uzun bo‘lsa, yo‘nalishini o‘zgartirmay qisqartiriladi: barcha gradiyentlar $\kappa = \min(1, \tau/\|\nabla L\|)$ ga ko‘paytiriladi.`],
    updV: upd, updG: upd,
  };
  const INTRO0 = {
    lstm: by(Object.assign({
      gates: [R`Четыре маленьких нейрона смотрят на одно и то же — новый вход $\mathbf x_t$ и прошлое состояние $\mathbf h_{t-1}$, — но с разными весами. Три вентиля через сигмоиду дают доли от 0 до 1, кандидат через tanh — новое содержимое.`, R`Four small neurons look at the same things — the new input $\mathbf x_t$ and the previous state $\mathbf h_{t-1}$ — but with different weights. Three gates give shares from 0 to 1 through the sigmoid, the candidate gives new content through tanh.`, R`To‘rtta kichik neyron bir xil narsaga — yangi kirish $\mathbf x_t$ va oldingi holat $\mathbf h_{t-1}$ ga — har xil vaznlar bilan qaraydi. Uchta ventil sigmoida orqali 0 dan 1 gacha ulush, nomzod esa tanh orqali yangi mazmun beradi.`],
      mem: [R`Память обновляется сложением: оставить долю $\mathbf f_t$ старого и добавить долю $\mathbf i_t$ нового. Наружу выходит только то, что пропустит вентиль $\mathbf o_t$.`, R`The memory is updated by addition: keep the share $\mathbf f_t$ of the old and add the share $\mathbf i_t$ of the new. Only what the gate $\mathbf o_t$ lets through goes outside.`, R`Xotira qo‘shish bilan yangilanadi: eskisidan $\mathbf f_t$ ulush qoladi, yangisidan $\mathbf i_t$ ulush qo‘shiladi. Tashqariga faqat $\mathbf o_t$ ventil o‘tkazgani chiqadi.`],
      backH: [R`У состояния $\mathbf h_t$ пути — в ответ и во все четыре суммы следующего шага. У памяти $\mathbf c_t$ — в $\mathbf h_t$ и прямо в $\mathbf c_{t+1}$, где множитель только $\mathbf f_{t+1}$: это и есть «конвейер», по которому градиент доходит до далёкого прошлого.`, R`The state $\mathbf h_t$ has paths to the answer and to all four sums of the next step. The memory $\mathbf c_t$ — to $\mathbf h_t$ and straight to $\mathbf c_{t+1}$, where the only factor is $\mathbf f_{t+1}$: this is the “conveyor” that carries the gradient to the distant past.`, R`$\mathbf h_t$ holatning yo‘llari — javobga va keyingi qadamning to‘rtala yig‘indisiga. $\mathbf c_t$ xotiraniki — $\mathbf h_t$ ga va to‘g‘ridan to‘g‘ri $\mathbf c_{t+1}$ ga, u yerda ko‘paytuvchi faqat $\mathbf f_{t+1}$: gradiyentni uzoq o‘tmishga yetkazadigan «konveyer» shu.`],
      backG: [R`Градиент каждого вентиля — градиент того, что он умножал, на второй множитель; затем — производная сигмоиды (у кандидата — tanh).`, R`The gradient of each gate is the gradient of its product times the other factor; then comes the derivative of the sigmoid (of tanh for the candidate).`, R`Har bir ventil gradiyenti — u ko‘paytirgan ko‘paytma gradiyenti ikkinchi ko‘paytuvchiga; keyin — sigmoida hosilasi (nomzodda — tanh hosilasi).`],
    }, shared)),
    gru: by(Object.assign({
      gates: [R`Оба вентиля смотрят на вход $\mathbf x_t$ и прошлое состояние $\mathbf h_{t-1}$ и через сигмоиду дают доли от 0 до 1. Они пока ничего не меняют — только решают.`, R`Both gates look at the input $\mathbf x_t$ and the previous state $\mathbf h_{t-1}$ and give shares from 0 to 1 through the sigmoid. They change nothing yet — they only decide.`, R`Ikkala ventil $\mathbf x_t$ kirish va oldingi $\mathbf h_{t-1}$ holatga qaraydi va sigmoida orqali 0 dan 1 gacha ulush beradi. Ular hali hech narsani o‘zgartirmaydi — faqat hal qiladi.`],
      cand: [R`Вентиль сброса сначала приглушает прошлое: $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$. Кандидат строится уже из $\mathbf m_t$, а не из $\mathbf h_{t-1}$.`, R`The reset gate first damps the past: $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$. The candidate is built from $\mathbf m_t$, not from $\mathbf h_{t-1}$.`, R`Tashlash ventili avval o‘tmishni susaytiradi: $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$. Nomzod $\mathbf h_{t-1}$ dan emas, $\mathbf m_t$ dan quriladi.`],
      mem: [R`Новое состояние — смесь старого и кандидата: доля $\mathbf z_t$ нового и доля $1 - \mathbf z_t$ старого. Вместе они дают ровно 1.`, R`The new state is a blend of the old one and the candidate: the share $\mathbf z_t$ of the new and the share $1 - \mathbf z_t$ of the old. Together they make exactly 1.`, R`Yangi holat — eski holat va nomzod aralashmasi: yangisidan $\mathbf z_t$ ulush, eskisidan $1 - \mathbf z_t$ ulush. Birga ular roppa-rosa 1 beradi.`],
      backH: [R`У состояния $\mathbf h_t$ пять путей: в ответ, в суммы $\mathbf a^{z}_{t+1}$ и $\mathbf a^{r}_{t+1}$, через $\mathbf m_{t+1}$ в кандидата и прямо в $\mathbf h_{t+1}$ с долей $1 - \mathbf z_{t+1}$. Прямой путь и спасает градиент от затухания.`, R`The state $\mathbf h_t$ has five paths: to the answer, to the sums $\mathbf a^{z}_{t+1}$ and $\mathbf a^{r}_{t+1}$, through $\mathbf m_{t+1}$ to the candidate and straight to $\mathbf h_{t+1}$ with the share $1 - \mathbf z_{t+1}$. The direct path is what saves the gradient from vanishing.`, R`$\mathbf h_t$ holatning besh yo‘li bor: javobga, $\mathbf a^{z}_{t+1}$ va $\mathbf a^{r}_{t+1}$ yig‘indilarga, $\mathbf m_{t+1}$ orqali nomzodga va $1 - \mathbf z_{t+1}$ ulush bilan to‘g‘ridan to‘g‘ri $\mathbf h_{t+1}$ ga. Gradiyentni so‘nishdan to‘g‘ri yo‘l saqlaydi.`],
      backG: [R`Порядок обратный прямому: сначала кандидат, от него — $\mathbf m_t$ и вентиль сброса, затем вентиль обновления. У $\mathbf z_t$ множитель — разность $\tilde{\mathbf h}_t - \mathbf h_{t-1}$.`, R`The order is the reverse of the forward one: first the candidate, from it — $\mathbf m_t$ and the reset gate, then the update gate. The factor of $\mathbf z_t$ is the difference $\tilde{\mathbf h}_t - \mathbf h_{t-1}$.`, R`Tartib to‘g‘ri o‘tishga teskari: avval nomzod, undan — $\mathbf m_t$ va tashlash ventili, keyin yangilash ventili. $\mathbf z_t$ ning ko‘paytuvchisi — $\tilde{\mathbf h}_t - \mathbf h_{t-1}$ ayirma.`],
    }, shared)),
  };
  const sharedH = {
    out: [R`Вес на состояние, затем сдвиг $\mathbf b^{y}$, затем активация выхода из условия.`, R`The weight times the state, then the bias $\mathbf b^{y}$, then the output activation of the problem.`, R`Vazn holatga, keyin $\mathbf b^{y}$ siljish, keyin shartdagi chiqish aktivatsiyasi.`],
    loss: ['Подставьте ответ сети и правильный ответ в формулу потерь из условия.', 'Put the network’s answer and the correct answer into the loss formula of the problem.', 'Tarmoq javobi va to‘g‘ri javobni shartdagi yo‘qotish formulasiga qo‘ying.'],
    dout: ['Ответ сети минус правильный ответ — именно в этом порядке.', 'The network’s answer minus the correct one — in exactly this order.', 'Tarmoq javobi minus to‘g‘ri javob — aynan shu tartibda.'],
    gradV: [R`Ошибка выхода $\boldsymbol\delta^{y}$ на число состояния, которое умножал вес; у сдвига множитель 1.`, R`The output error $\boldsymbol\delta^{y}$ times the number of the state that the weight multiplied; for a bias the factor is 1.`, R`$\boldsymbol\delta^{y}$ chiqish xatosi vazn ko‘paytirgan holat soniga; siljishda ko‘paytuvchi 1.`],
    clip: ['Сложите квадраты всех градиентов и извлеките корень. Если норма меньше порога, множитель равен 1.', 'Add the squares of all gradients and take the root. If the norm is below the threshold, the factor is 1.', 'Barcha gradiyentlar kvadratlarini qo‘shib, ildiz chiqaring. Norma chegaradan kichik bo‘lsa, ko‘paytuvchi 1.'],
    updV: [R`Старое значение плюс сдвиг $-\eta\,\frac{\partial L}{\partial\theta}$ со своим знаком.`, R`The old value plus the shift $-\eta\,\frac{\partial L}{\partial\theta}$ with its own sign.`, R`Eski qiymat plyus o‘z ishorasi bilan $-\eta\,\frac{\partial L}{\partial\theta}$ siljish.`],
  };
  sharedH.updG = sharedH.updV;
  const HINT0 = {
    lstm: by(Object.assign({
      gates: [R`У каждого вентиля своя тройка $U^{g}$, $W^{g}$, $\mathbf b^{g}$, а вход и прошлое состояние $\mathbf h_{t-1}$ общие. Вентили — через сигмоиду, кандидат — через tanh.`, R`Every gate has its own triple $U^{g}$, $W^{g}$, $\mathbf b^{g}$, while the input and the previous state $\mathbf h_{t-1}$ are shared. The gates go through the sigmoid, the candidate — through tanh.`, R`Har bir ventilning o‘z $U^{g}$, $W^{g}$, $\mathbf b^{g}$ uchligi bor, kirish va oldingi $\mathbf h_{t-1}$ holat esa umumiy. Ventillar — sigmoida orqali, nomzod — tanh orqali.`],
      mem: [R`$\mathbf f_t$ стоит при старой памяти $\mathbf c_{t-1}$, $\mathbf i_t$ — при кандидате. В состояние память идёт через tanh и вентиль $\mathbf o_t$.`, R`$\mathbf f_t$ stands at the old memory $\mathbf c_{t-1}$, $\mathbf i_t$ — at the candidate. The memory goes into the state through tanh and the gate $\mathbf o_t$.`, R`$\mathbf f_t$ eski $\mathbf c_{t-1}$ xotira oldida, $\mathbf i_t$ — nomzod oldida turadi. Xotira holatga tanh va $\mathbf o_t$ ventil orqali o‘tadi.`],
      backH: [R`Сначала $\frac{\partial L}{\partial \mathbf h_t}$: ошибка ответа этого шага и $(W^{g})^{\mathsf T}\boldsymbol\delta^{g}_{t+1}$ от всех четырёх сумм. Затем $\frac{\partial L}{\partial \mathbf c_t}$: вклад через $\mathbf h_t$ и вклад $\frac{\partial L}{\partial \mathbf c_{t+1}} \odot \mathbf f_{t+1}$.`, R`First $\frac{\partial L}{\partial \mathbf h_t}$: the error of this step’s answer and $(W^{g})^{\mathsf T}\boldsymbol\delta^{g}_{t+1}$ from all four sums. Then $\frac{\partial L}{\partial \mathbf c_t}$: the contribution through $\mathbf h_t$ and the contribution $\frac{\partial L}{\partial \mathbf c_{t+1}} \odot \mathbf f_{t+1}$.`, R`Avval $\frac{\partial L}{\partial \mathbf h_t}$: shu qadam javobi xatosi va to‘rtala yig‘indidan $(W^{g})^{\mathsf T}\boldsymbol\delta^{g}_{t+1}$. Keyin $\frac{\partial L}{\partial \mathbf c_t}$: $\mathbf h_t$ orqali hissa va $\frac{\partial L}{\partial \mathbf c_{t+1}} \odot \mathbf f_{t+1}$ hissa.`],
      backG: [R`$\mathbf f_t$ умножал $\mathbf c_{t-1}$, $\mathbf i_t$ — кандидата, $\mathbf o_t$ — $\tanh(\mathbf c_t)$. Производная сигмоиды — $\sigma(1 - \sigma)$, у tanh — $1 - \tanh^{2}$.`, R`$\mathbf f_t$ multiplied $\mathbf c_{t-1}$, $\mathbf i_t$ — the candidate, $\mathbf o_t$ — $\tanh(\mathbf c_t)$. The derivative of the sigmoid is $\sigma(1 - \sigma)$, of tanh — $1 - \tanh^{2}$.`, R`$\mathbf f_t$ $\mathbf c_{t-1}$ ni, $\mathbf i_t$ nomzodni, $\mathbf o_t$ esa $\tanh(\mathbf c_t)$ ni ko‘paytirgan. Sigmoida hosilasi — $\sigma(1 - \sigma)$, tanh niki — $1 - \tanh^{2}$.`],
      gradG: [R`Для каждого шага времени: ошибка вентиля $\boldsymbol\delta^{g}_t$ на вход $\mathbf x_t$ (для $U$), на $\mathbf h_{t-1}$ (для $W$) или на 1 (для сдвига); затем сложите шаги.`, R`For every time step: the gate error $\boldsymbol\delta^{g}_t$ times the input $\mathbf x_t$ (for $U$), times $\mathbf h_{t-1}$ (for $W$) or times 1 (for the bias); then add the steps.`, R`Har vaqt qadami uchun: $\boldsymbol\delta^{g}_t$ ventil xatosi $\mathbf x_t$ kirishga ($U$ uchun), $\mathbf h_{t-1}$ ga ($W$ uchun) yoki 1 ga (siljish uchun); keyin qadamlarni qo‘shing.`],
    }, sharedH)),
    gru: by(Object.assign({
      gates: [R`У каждого вентиля своя тройка $U^{g}$, $W^{g}$, $\mathbf b^{g}$; вход $\mathbf x_t$ и прошлое состояние $\mathbf h_{t-1}$ общие. Затем — сигмоида.`, R`Every gate has its own triple $U^{g}$, $W^{g}$, $\mathbf b^{g}$; the input $\mathbf x_t$ and the previous state $\mathbf h_{t-1}$ are shared. Then — the sigmoid.`, R`Har bir ventilning o‘z $U^{g}$, $W^{g}$, $\mathbf b^{g}$ uchligi bor; $\mathbf x_t$ kirish va oldingi $\mathbf h_{t-1}$ holat umumiy. Keyin — sigmoida.`],
      cand: [R`Сначала умножьте прошлое состояние на вентиль сброса, и только потом — на веса $W^{h}$. Активация кандидата — tanh.`, R`First multiply the previous state by the reset gate, and only then by the weights $W^{h}$. The activation of the candidate is tanh.`, R`Avval oldingi holatni tashlash ventiliga, faqat shundan keyin $W^{h}$ vaznlarga ko‘paytiring. Nomzod aktivatsiyasi — tanh.`],
      mem: [R`При старом состоянии стоит $1 - \mathbf z_t$, при кандидате — $\mathbf z_t$.`, R`$1 - \mathbf z_t$ stands at the old state, $\mathbf z_t$ — at the candidate.`, R`Eski holat oldida $1 - \mathbf z_t$, nomzod oldida $\mathbf z_t$ turadi.`],
      backH: [R`Сложите все пути: ошибка ответа этого шага, $(W^{z})^{\mathsf T}\boldsymbol\delta^{z}_{t+1}$, $(W^{r})^{\mathsf T}\boldsymbol\delta^{r}_{t+1}$, $\frac{\partial L}{\partial \mathbf m_{t+1}} \odot \mathbf r_{t+1}$ и $\frac{\partial L}{\partial \mathbf h_{t+1}} \odot (1 - \mathbf z_{t+1})$.`, R`Add all paths: the error of this step’s answer, $(W^{z})^{\mathsf T}\boldsymbol\delta^{z}_{t+1}$, $(W^{r})^{\mathsf T}\boldsymbol\delta^{r}_{t+1}$, $\frac{\partial L}{\partial \mathbf m_{t+1}} \odot \mathbf r_{t+1}$ and $\frac{\partial L}{\partial \mathbf h_{t+1}} \odot (1 - \mathbf z_{t+1})$.`, R`Barcha yo‘llarni qo‘shing: shu qadam javobi xatosi, $(W^{z})^{\mathsf T}\boldsymbol\delta^{z}_{t+1}$, $(W^{r})^{\mathsf T}\boldsymbol\delta^{r}_{t+1}$, $\frac{\partial L}{\partial \mathbf m_{t+1}} \odot \mathbf r_{t+1}$ va $\frac{\partial L}{\partial \mathbf h_{t+1}} \odot (1 - \mathbf z_{t+1})$.`],
      backG: [R`Кандидат вошёл в $\mathbf h_t$ с долей $\mathbf z_t$; $\mathbf r_t$ умножал $\mathbf h_{t-1}$; $\mathbf z_t$ одновременно поднимает кандидата и опускает старое состояние — поэтому разность.`, R`The candidate entered $\mathbf h_t$ with the share $\mathbf z_t$; $\mathbf r_t$ multiplied $\mathbf h_{t-1}$; $\mathbf z_t$ raises the candidate and lowers the old state at the same time — hence the difference.`, R`Nomzod $\mathbf h_t$ ga $\mathbf z_t$ ulush bilan kirgan; $\mathbf r_t$ $\mathbf h_{t-1}$ ni ko‘paytirgan; $\mathbf z_t$ bir vaqtda nomzodni ko‘taradi va eski holatni tushiradi — ayirma shundan.`],
      gradG: [R`Для каждого шага времени: ошибка $\boldsymbol\delta^{g}_t$ на вход $\mathbf x_t$ (для $U$) и на 1 (для сдвига). Для $W^{z}$ и $W^{r}$ множитель — $\mathbf h_{t-1}$, а для $W^{h}$ — $\mathbf m_t$. Затем сложите шаги.`, R`For every time step: the error $\boldsymbol\delta^{g}_t$ times the input $\mathbf x_t$ (for $U$) and times 1 (for the bias). For $W^{z}$ and $W^{r}$ the factor is $\mathbf h_{t-1}$, for $W^{h}$ — $\mathbf m_t$. Then add the steps.`, R`Har vaqt qadami uchun: $\boldsymbol\delta^{g}_t$ xato $\mathbf x_t$ kirishga ($U$ uchun) va 1 ga (siljish uchun). $W^{z}$ va $W^{r}$ da ko‘paytuvchi — $\mathbf h_{t-1}$, $W^{h}$ da — $\mathbf m_t$. Keyin qadamlarni qo‘shing.`],
    }, sharedH)),
  };

  /* =================================================================================
   * Узнаваемые ошибки
   * ================================================================================= */
  const WRONG = tr3({
    gtNoRec: [R`Забыто прошлое: в сумму входит ещё слагаемое с весами $W$.`, R`The past is missing: the sum also contains the term with the weights $W$.`, R`O‘tmish unutilgan: yig‘indiga $W$ vaznli qo‘shiluvchi ham kiradi.`],
    gtRow: [R`Взят столбец $W$, а вперёд идёт строка: $\sum_j w_{ij}h_{t-1,j}$.`, R`A column of $W$ was taken; the forward pass needs a row: $\sum_j w_{ij}h_{t-1,j}$.`, R`$W$ ustuni olingan, oldinga esa satr ketadi: $\sum_j w_{ij}h_{t-1,j}$.`],
    gtOther: ['Похоже, взяты веса или значение другого вентиля. Буква вверху говорит, чьи числа нужны.', 'It looks like the weights or the value of another gate were taken. The letter at the top tells whose numbers are needed.', 'Boshqa ventil vaznlari yoki qiymati olinganga o‘xshaydi. Yuqoridagi harf kimning sonlari kerakligini aytadi.'],
    gtNoReset: [R`Не учтён вентиль сброса: кандидат видит $m_t = r_t h_{t-1}$, а не само $h_{t-1}$.`, R`The reset gate is missing: the candidate sees $m_t = r_t h_{t-1}$, not $h_{t-1}$ itself.`, R`Tashlash ventili hisobga olinmagan: nomzod $h_{t-1}$ ning o‘zini emas, $m_t = r_t h_{t-1}$ ni ko‘radi.`],
    gtUseC: [R`В сумму вентиля взята память $c_{t-1}$, а вентили LSTM смотрят на состояние $h_{t-1}$.`, R`The gate sum took the memory $c_{t-1}$, but LSTM gates look at the state $h_{t-1}$.`, R`Ventil yig‘indisiga $c_{t-1}$ xotira olingan, LSTM ventillari esa $h_{t-1}$ holatga qaraydi.`],
    gtTanh: ['У вентиля активация — сигмоида (доля от 0 до 1), а не tanh.', 'The activation of a gate is the sigmoid (a share from 0 to 1), not tanh.', 'Ventil aktivatsiyasi tanh emas, sigmoida (0 dan 1 gacha ulush).'],
    gtSig: ['У кандидата активация — tanh (число от −1 до 1), а не сигмоида.', 'The activation of the candidate is tanh (a number from −1 to 1), not the sigmoid.', 'Nomzod aktivatsiyasi sigmoida emas, tanh (−1 dan 1 gacha son).'],
    gtInv: [R`Это $1 - \sigma(a)$. Сам вентиль — $\sigma(a)$.`, R`This is $1 - \sigma(a)$. The gate itself is $\sigma(a)$.`, R`Bu $1 - \sigma(a)$. Ventilning o‘zi — $\sigma(a)$.`],
    gtOnlyR: [R`Это сам вентиль $r_t$. Его ещё нужно умножить на прошлое состояние.`, R`This is the gate $r_t$ itself. It still has to be multiplied by the previous state.`, R`Bu $r_t$ ventilning o‘zi. Uni yana oldingi holatga ko‘paytirish kerak.`],
    gtInvR: [R`Взято $1 - r_t$. Вентиль сброса показывает, сколько прошлого оставить: $m_t = r_t h_{t-1}$.`, R`$1 - r_t$ was taken. The reset gate tells how much of the past to keep: $m_t = r_t h_{t-1}$.`, R`$1 - r_t$ olingan. Tashlash ventili o‘tmishning qanchasi qolishini ko‘rsatadi: $m_t = r_t h_{t-1}$.`],
    gtNoOld: ['Учтено только новое. Старое содержимое тоже остаётся — со своей долей.', 'Only the new part is counted. The old content also stays — with its own share.', 'Faqat yangisi hisobga olingan. Eski mazmun ham o‘z ulushi bilan qoladi.'],
    gtNoNew: ['Учтено только старое. К нему прибавляется доля кандидата.', 'Only the old part is counted. A share of the candidate is added to it.', 'Faqat eskisi hisobga olingan. Unga nomzod ulushi qo‘shiladi.'],
    gtSwapFI: [R`Вентили перепутаны: $f_t$ стоит при старой памяти, $i_t$ — при кандидате.`, R`The gates are swapped: $f_t$ stands at the old memory, $i_t$ — at the candidate.`, R`Ventillar almashgan: $f_t$ eski xotira oldida, $i_t$ — nomzod oldida turadi.`],
    gtNoGates: ['Память и кандидат сложены целиком, без вентилей.', 'The memory and the candidate were added whole, without the gates.', 'Xotira va nomzod ventillarsiz, to‘liq qo‘shilgan.'],
    gtNoI: [R`Кандидат прибавлен целиком, а нужна только доля $i_t$.`, R`The candidate was added whole, but only the share $i_t$ is needed.`, R`Nomzod to‘liq qo‘shilgan, faqat $i_t$ ulush kerak.`],
    gtHforC: [R`При вентиле забывания стоит память $c_{t-1}$, а не состояние $h_{t-1}$.`, R`The forget gate multiplies the memory $c_{t-1}$, not the state $h_{t-1}$.`, R`Unutish ventili $h_{t-1}$ holatni emas, $c_{t-1}$ xotirani ko‘paytiradi.`],
    gtOneMinus: [R`Доля нового взята как $1 - f_t$. Так устроен GRU, а у LSTM для этого отдельный вентиль $i_t$.`, R`The share of the new was taken as $1 - f_t$. This is how a GRU works; an LSTM has a separate gate $i_t$ for it.`, R`Yangining ulushi $1 - f_t$ deb olingan. GRU shunday ishlaydi, LSTM da buning uchun alohida $i_t$ ventil bor.`],
    gtNoTanh: [R`Пропущен tanh: память входит в состояние как $\tanh(c_t)$.`, R`The tanh is missing: the memory enters the state as $\tanh(c_t)$.`, R`tanh tashlab ketilgan: xotira holatga $\tanh(c_t)$ bo‘lib kiradi.`],
    gtNoOut: [R`Не учтён выходной вентиль: $\tanh(c_t)$ ещё умножается на $o_t$.`, R`The output gate is missing: $\tanh(c_t)$ is also multiplied by $o_t$.`, R`Chiqish ventili hisobga olinmagan: $\tanh(c_t)$ yana $o_t$ ga ko‘paytiriladi.`],
    gtCandH: [R`Взят кандидат $\tilde c_t$. Наружу выходит вся память $c_t$, прошедшая через tanh.`, R`The candidate $\tilde c_t$ was taken. What goes outside is the whole memory $c_t$ passed through tanh.`, R`$\tilde c_t$ nomzod olingan. Tashqariga tanh dan o‘tgan butun $c_t$ xotira chiqadi.`],
    gtSwapZ: [R`Доли перепутаны. Здесь $z_t$ — доля нового (при кандидате), а $1 - z_t$ — старого. В PyTorch наоборот.`, R`The shares are swapped. Here $z_t$ is the share of the new (at the candidate) and $1 - z_t$ — of the old. In PyTorch it is the other way round.`, R`Ulushlar almashgan. Bu yerda $z_t$ — yangining ulushi (nomzod oldida), $1 - z_t$ — eskiniki. PyTorch da aksincha.`],
    gtNoKeep: [R`Старое состояние прибавлено целиком, а остаётся только доля $1 - z_t$.`, R`The old state was added whole, but only the share $1 - z_t$ stays.`, R`Eski holat to‘liq qo‘shilgan, faqat $1 - z_t$ ulush qoladi.`],
    gtCandG: [R`Это кандидат $\tilde h_t$. Состояние — его смесь со старым $h_{t-1}$.`, R`This is the candidate $\tilde h_t$. The state is its blend with the old $h_{t-1}$.`, R`Bu $\tilde h_t$ nomzod. Holat — uning eski $h_{t-1}$ bilan aralashmasi.`],
    gtMforH: [R`При $1 - z_t$ стоит само $h_{t-1}$, а не $m_t$: вентиль сброса влияет только на кандидата.`, R`$1 - z_t$ multiplies $h_{t-1}$ itself, not $m_t$: the reset gate affects only the candidate.`, R`$1 - z_t$ $m_t$ ni emas, $h_{t-1}$ ning o‘zini ko‘paytiradi: tashlash ventili faqat nomzodga ta’sir qiladi.`],
    gtOutC: [R`Ответ читается из состояния $h_t$, а не из памяти $c_t$.`, R`The answer is read from the state $h_t$, not from the memory $c_t$.`, R`Javob $c_t$ xotiradan emas, $h_t$ holatdan o‘qiladi.`],
    gtOutK: [R`Ответ читается из состояния $h_t$, а не из кандидата $\tilde h_t$.`, R`The answer is read from the state $h_t$, not from the candidate $\tilde h_t$.`, R`Javob $\tilde h_t$ nomzoddan emas, $h_t$ holatdan o‘qiladi.`],
    gtOneGate: ['Учтён только один вентиль следующего шага. Состояние читали все суммы — сложите вклады каждой.', 'Only one gate of the next step is counted. All the sums read the state — add the contribution of each.', 'Keyingi qadamning faqat bitta ventili hisobga olingan. Holatni barcha yig‘indilar o‘qigan — har birining hissasini qo‘shing.'],
    gtNoDirect: [R`Пропущен прямой путь: $h_t$ входит в $h_{t+1}$ и сам, с долей $1 - z_{t+1}$.`, R`The direct path is missing: $h_t$ also enters $h_{t+1}$ itself, with the share $1 - z_{t+1}$.`, R`To‘g‘ri yo‘l tashlab ketilgan: $h_t$ $h_{t+1}$ ga o‘zi ham, $1 - z_{t+1}$ ulush bilan kiradi.`],
    gtOnlyDirect: [R`Учтён только прямой путь. $h_t$ влияет ещё на оба вентиля и на кандидата следующего шага.`, R`Only the direct path is counted. $h_t$ also affects both gates and the candidate of the next step.`, R`Faqat to‘g‘ri yo‘l hisobga olingan. $h_t$ keyingi qadamning ikkala ventili va nomzodiga ham ta’sir qiladi.`],
    gtNoM: [R`Пропущен путь через кандидата: $\frac{\partial L}{\partial m_{t+1}}\,r_{t+1}$.`, R`The path through the candidate is missing: $\frac{\partial L}{\partial m_{t+1}}\,r_{t+1}$.`, R`Nomzod orqali yo‘l tashlab ketilgan: $\frac{\partial L}{\partial m_{t+1}}\,r_{t+1}$.`],
    gtNoT: [R`Взята строка $W$, а назад идёт столбец: $\sum_i w_{ij}\,\delta_i$.`, R`A row of $W$ was taken, but a column goes back: $\sum_i w_{ij}\,\delta_i$.`, R`$W$ satri olingan, orqaga esa ustun ketadi: $\sum_i w_{ij}\,\delta_i$.`],
    gtCNoFuture: [R`Пропущен путь по памяти: $\frac{\partial L}{\partial c_{t+1}}\,f_{t+1}$ — главный путь LSTM.`, R`The path along the memory is missing: $\frac{\partial L}{\partial c_{t+1}}\,f_{t+1}$ — the main path of the LSTM.`, R`Xotira bo‘ylab yo‘l tashlab ketilgan: $\frac{\partial L}{\partial c_{t+1}}\,f_{t+1}$ — LSTM ning asosiy yo‘li.`],
    gtCNoH: [R`Учтено только будущее памяти. $c_t$ влияет ещё и на $h_t$ этого же шага.`, R`Only the future of the memory is counted. $c_t$ also affects $h_t$ of the same step.`, R`Faqat xotiraning kelajagi hisobga olingan. $c_t$ shu qadamning $h_t$ iga ham ta’sir qiladi.`],
    gtCNoF: [R`Градиент памяти следующего шага прибавлен без множителя $f_{t+1}$.`, R`The gradient of the next step’s memory was added without the factor $f_{t+1}$.`, R`Keyingi qadam xotirasi gradiyenti $f_{t+1}$ ko‘paytuvchisiz qo‘shilgan.`],
    gtFt: [R`Вентиль забывания взят с шага $t$, а память $c_t$ умножал вентиль следующего шага $f_{t+1}$.`, R`The forget gate was taken from step $t$, but $c_t$ was multiplied by the gate of the next step, $f_{t+1}$.`, R`Unutish ventili $t$-qadamdan olingan, $c_t$ xotirani esa keyingi qadam ventili $f_{t+1}$ ko‘paytirgan.`],
    gtNoDtanh: [R`Не учтена производная tanh: $1 - \tanh^{2}(c_t)$.`, R`The derivative of tanh is missing: $1 - \tanh^{2}(c_t)$.`, R`tanh hosilasi hisobga olinmagan: $1 - \tanh^{2}(c_t)$.`],
    gtNoO: [R`В пути через $h_t$ забыт множитель $o_t$.`, R`The factor $o_t$ is missing in the path through $h_t$.`, R`$h_t$ orqali yo‘lda $o_t$ ko‘paytuvchi unutilgan.`],
    gtCt: [R`Вентиль $f_t$ умножал старую память $c_{t-1}$, а не новую $c_t$.`, R`The gate $f_t$ multiplied the old memory $c_{t-1}$, not the new $c_t$.`, R`$f_t$ ventil yangi $c_t$ ni emas, eski $c_{t-1}$ xotirani ko‘paytirgan.`],
    gtNoMul: ['Градиент взят без второго множителя: умножьте на то, что стояло рядом в произведении.', 'The gradient was taken without the second factor: multiply by what stood next to it in the product.', 'Gradiyent ikkinchi ko‘paytuvchisiz olingan: ko‘paytmada yonida turganiga ko‘paytiring.'],
    gtGcGh: [R`Выходной вентиль стоит в формуле $h_t$, поэтому берётся $\frac{\partial L}{\partial h_t}$, а не $\frac{\partial L}{\partial c_t}$.`, R`The output gate stands in the formula of $h_t$, so take $\frac{\partial L}{\partial h_t}$, not $\frac{\partial L}{\partial c_t}$.`, R`Chiqish ventili $h_t$ formulasida turadi, shuning uchun $\frac{\partial L}{\partial c_t}$ emas, $\frac{\partial L}{\partial h_t}$ olinadi.`],
    gtZnew: [R`Учтён только кандидат. $z_t$ ещё и уменьшает долю старого: множитель — разность $\tilde h_t - h_{t-1}$.`, R`Only the candidate is counted. $z_t$ also reduces the share of the old: the factor is the difference $\tilde h_t - h_{t-1}$.`, R`Faqat nomzod hisobga olingan. $z_t$ eskining ulushini ham kamaytiradi: ko‘paytuvchi — $\tilde h_t - h_{t-1}$ ayirma.`],
    gtZsign: [R`Разность в другом порядке: кандидат минус старое состояние, $\tilde h_t - h_{t-1}$.`, R`The difference is in the other order: the candidate minus the old state, $\tilde h_t - h_{t-1}$.`, R`Ayirma boshqa tartibda: nomzod minus eski holat, $\tilde h_t - h_{t-1}$.`],
    gtTanhAsSig: [R`У кандидата активация tanh, её производная — $1 - \tanh^{2}$, а не $\sigma(1 - \sigma)$.`, R`The candidate’s activation is tanh; its derivative is $1 - \tanh^{2}$, not $\sigma(1 - \sigma)$.`, R`Nomzod aktivatsiyasi tanh, uning hosilasi $\sigma(1 - \sigma)$ emas, $1 - \tanh^{2}$.`],
    gtNoSq: [R`Забыт квадрат: производная tanh — $1 - \tanh^{2}$.`, R`The square is missing: the derivative of tanh is $1 - \tanh^{2}$.`, R`Kvadrat unutilgan: tanh hosilasi — $1 - \tanh^{2}$.`],
    gtSigAsTanh: [R`У вентиля сигмоида, её производная — $\sigma(1 - \sigma)$, а не $1 - \tanh^{2}$.`, R`A gate has a sigmoid; its derivative is $\sigma(1 - \sigma)$, not $1 - \tanh^{2}$.`, R`Ventilda sigmoida, uning hosilasi $1 - \tanh^{2}$ emas, $\sigma(1 - \sigma)$.`],
    gtNoResetG: [R`Вес $W^{h}$ умножал $m_t = r_t h_{t-1}$, а не само $h_{t-1}$.`, R`The weight $W^{h}$ multiplied $m_t = r_t h_{t-1}$, not $h_{t-1}$ itself.`, R`$W^{h}$ vazn $h_{t-1}$ ning o‘zini emas, $m_t = r_t h_{t-1}$ ni ko‘paytirgan.`],
  });
  const CAT_OF = {
    gtNoRec: 'local', gtOther: 'local', gtNoReset: 'local', gtUseC: 'local', gtOnlyR: 'local', gtInvR: 'local', gtInv: 'act', gtTanh: 'act', gtSig: 'act', gtRow: 'matrix', gtNoT: 'matrix',
    gtNoOld: 'local', gtNoNew: 'local', gtSwapFI: 'local', gtNoGates: 'local', gtNoI: 'local', gtHforC: 'local', gtOneMinus: 'local', gtNoTanh: 'act', gtNoOut: 'local', gtCandH: 'local', gtSwapZ: 'local', gtNoKeep: 'local', gtCandG: 'local', gtMforH: 'local', gtOutC: 'local', gtOutK: 'local',
    gtOneGate: 'fork', gtNoDirect: 'fork', gtOnlyDirect: 'fork', gtNoM: 'fork', gtCNoFuture: 'fork', gtCNoH: 'fork', gtCNoF: 'fork', gtFt: 'fork', gtNoDtanh: 'act', gtNoO: 'fork',
    gtCt: 'weight', gtNoMul: 'weight', gtGcGh: 'weight', gtZnew: 'fork', gtZsign: 'fork', gtTanhAsSig: 'act', gtNoSq: 'act', gtSigAsTanh: 'act', gtNoResetG: 'weight',
  };

  /* =================================================================================
   * Справка полей
   * ================================================================================= */
  const F = {
    gas: {
      rule: R`a^{f}_t = u^{f}x_t + w^{f}h_{t-1} + b^{f}`, exIn: R`$x_t = 2$, $h_{t-1} = 0{,}5$, $u^{f} = 0{,}5$, $w^{f} = -1$, $b^{f} = 0{,}1$`, ex: [R`a^{f}_t = 0{,}5\cdot 2 + (-1)\cdot 0{,}5 + 0{,}1 = 0{,}6`],
      ru: ['Сумма вентиля до сигмоиды', 'Обычная взвешенная сумма нейрона: вход, прошлое состояние и сдвиг. Формула записана для вентиля забывания; у других — свои веса.', ['Умножьте входы $x_t$ на строку $U$ этого вентиля.', 'Умножьте прошлое состояние $h_{t-1}$ на строку $W$ этого вентиля.', 'Сложите и прибавьте сдвиг.'], 'Берутся веса с буквой именно этого вентиля; прошлое — состояние $h_{t-1}$, а не память.', 'Веса с буквой этого вентиля: вход, прошлое состояние $h_{t-1}$, сдвиг.'],
      en: ['The sum of a gate before the sigmoid', 'The usual weighted sum of a neuron: the input, the previous state and the bias. The formula is written for the forget gate; the others have their own weights.', ['Multiply the inputs $x_t$ by the row of $U$ of this gate.', 'Multiply the previous state $h_{t-1}$ by the row of $W$ of this gate.', 'Add and add the bias.'], 'Take the weights with the letter of this very gate; the past is the state $h_{t-1}$, not the memory.', 'The weights with the letter of this gate: the input, the previous state $h_{t-1}$, the bias.'],
      uz: ['Ventilning sigmoidagacha yig‘indisi', 'Neyronning odatiy vaznli yig‘indisi: kirish, oldingi holat va siljish. Formula unutish ventili uchun yozilgan; boshqalarining o‘z vaznlari bor.', ['$x_t$ kirishlarni shu ventil $U$ satriga ko‘paytiring.', 'Oldingi $h_{t-1}$ holatni shu ventil $W$ satriga ko‘paytiring.', 'Qo‘shing va siljishni qo‘shing.'], 'Aynan shu ventil harfli vaznlar olinadi; o‘tmish — xotira emas, $h_{t-1}$ holat.', 'Shu ventil harfli vaznlar: kirish, oldingi $h_{t-1}$ holat, siljish.'],
    },
    gak: {
      rule: R`a^{c}_t = u^{c}x_t + w^{c}h_{t-1} + b^{c},\qquad a^{h}_t = u^{h}x_t + w^{h}m_t + b^{h}`, exIn: R`$x_t = 1$, $h_{t-1} = 0{,}5$, $u^{c} = 1$, $w^{c} = -0{,}4$, $b^{c} = 0$`, ex: [R`a^{c}_t = 1\cdot 1 + (-0{,}4)\cdot 0{,}5 + 0 = 0{,}8`],
      ru: ['Сумма кандидата до tanh', 'Слева — LSTM: кандидат смотрит на $h_{t-1}$. Справа — GRU: кандидат смотрит на приглушённое прошлое $m_t = r_t h_{t-1}$.', ['Умножьте вход на веса $U$ кандидата.', 'Умножьте прошлое ($h_{t-1}$ в LSTM, $m_t$ в GRU) на веса $W$ кандидата.', 'Прибавьте сдвиг.'], 'В GRU легко забыть про сброс и взять само $h_{t-1}$.', 'Веса кандидата; в GRU прошлое — $m_t$, в LSTM — $h_{t-1}$.'],
      en: ['The sum of the candidate before tanh', 'On the left — LSTM: the candidate looks at $h_{t-1}$. On the right — GRU: the candidate looks at the damped past $m_t = r_t h_{t-1}$.', ['Multiply the input by the weights $U$ of the candidate.', 'Multiply the past ($h_{t-1}$ in an LSTM, $m_t$ in a GRU) by the weights $W$ of the candidate.', 'Add the bias.'], 'In a GRU it is easy to forget the reset and take $h_{t-1}$ itself.', 'The weights of the candidate; the past is $m_t$ in a GRU and $h_{t-1}$ in an LSTM.'],
      uz: ['Nomzodning tanh gacha yig‘indisi', 'Chapda — LSTM: nomzod $h_{t-1}$ ga qaraydi. O‘ngda — GRU: nomzod susaytirilgan $m_t = r_t h_{t-1}$ o‘tmishga qaraydi.', ['Kirishni nomzodning $U$ vaznlariga ko‘paytiring.', 'O‘tmishni (LSTM da $h_{t-1}$, GRU da $m_t$) nomzodning $W$ vaznlariga ko‘paytiring.', 'Siljishni qo‘shing.'], 'GRU da tashlashni unutib, $h_{t-1}$ ning o‘zini olib qo‘yish oson.', 'Nomzod vaznlari; o‘tmish GRU da — $m_t$, LSTM da — $h_{t-1}$.'],
    },
    gg: {
      rule: R`f_t = \sigma(a^{f}_t) = \frac{1}{1 + e^{-a^{f}_t}}`, exIn: R`$a^{f}_t = 0{,}6$`, ex: [R`f_t = \sigma(0{,}6) \approx 0{,}6457`],
      ru: ['Вентиль', 'Доля от 0 до 1: 0 — закрыт, 1 — открыт полностью. Формула записана для $f_t$; $i_t$, $o_t$, $z_t$, $r_t$ считаются так же.', ['Возьмите сумму этого вентиля.', 'Примените сигмоиду (в поле: sigma(af1)).'], 'Вентиль не бывает отрицательным или больше 1 — хорошая проверка.', 'Сигмоида от суммы этого вентиля; ответ между 0 и 1.'],
      en: ['A gate', 'A share from 0 to 1: 0 — closed, 1 — fully open. The formula is written for $f_t$; $i_t$, $o_t$, $z_t$, $r_t$ are computed in the same way.', ['Take the sum of this gate.', 'Apply the sigmoid (in the box: sigma(af1)).'], 'A gate is never negative or greater than 1 — a good check.', 'The sigmoid of the sum of this gate; the answer is between 0 and 1.'],
      uz: ['Ventil', '0 dan 1 gacha ulush: 0 — yopiq, 1 — to‘liq ochiq. Formula $f_t$ uchun yozilgan; $i_t$, $o_t$, $z_t$, $r_t$ ham shunday hisoblanadi.', ['Shu ventil yig‘indisini oling.', 'Sigmoidani qo‘llang (maydonda: sigma(af1)).'], 'Ventil manfiy yoki 1 dan katta bo‘lmaydi — yaxshi tekshiruv.', 'Shu ventil yig‘indisidan sigmoida; javob 0 va 1 orasida.'],
    },
    gk: {
      rule: R`\tilde c_t = \tanh(a^{c}_t)`, exIn: R`$a^{c}_t = 0{,}6$`, ex: [R`\tilde c_t = \tanh(0{,}6) \approx 0{,}537`],
      ru: ['Кандидат', 'Новое содержимое, которое ячейка предлагает записать. Число от −1 до 1. В GRU — то же с буквой $h$.', ['Возьмите сумму кандидата.', 'Примените tanh (в поле: tanh(ac1) или tanh(ah1)).'], 'Кандидат ещё не память: сколько его записать, решит вентиль.', 'tanh от суммы кандидата.'],
      en: ['The candidate', 'The new content the cell offers to write. A number from −1 to 1. In a GRU — the same with the letter $h$.', ['Take the sum of the candidate.', 'Apply tanh (in the box: tanh(ac1) or tanh(ah1)).'], 'The candidate is not the memory yet: a gate decides how much of it to write.', 'tanh of the sum of the candidate.'],
      uz: ['Nomzod', 'Yacheyka yozishni taklif qiladigan yangi mazmun. −1 dan 1 gacha son. GRU da — $h$ harfi bilan xuddi shunday.', ['Nomzod yig‘indisini oling.', 'tanh ni qo‘llang (maydonda: tanh(ac1) yoki tanh(ah1)).'], 'Nomzod hali xotira emas: uning qanchasini yozishni ventil hal qiladi.', 'Nomzod yig‘indisidan tanh.'],
    },
    gc: {
      rule: R`c_t = f_t\,c_{t-1} + i_t\,\tilde c_t`, exIn: R`$f_t = 0{,}8$, $c_{t-1} = 0{,}5$, $i_t = 0{,}25$, $\tilde c_t = -0{,}4$`, ex: [R`c_t = 0{,}8\cdot 0{,}5 + 0{,}25\cdot(-0{,}4) = 0{,}3`],
      ru: ['Память $c_t$', 'Долгая память LSTM: доля старой плюс доля нового.', ['Старую память умножьте на вентиль забывания.', 'Кандидата умножьте на входной вентиль.', 'Сложите.'], 'Доли независимы: $f_t + i_t$ не обязано равняться 1. Память может выйти за пределы от −1 до 1.', '$f_t$ — при старой памяти, $i_t$ — при кандидате.'],
      en: ['The memory $c_t$', 'The long memory of the LSTM: a share of the old plus a share of the new.', ['Multiply the old memory by the forget gate.', 'Multiply the candidate by the input gate.', 'Add.'], 'The shares are independent: $f_t + i_t$ need not be 1. The memory may leave the range from −1 to 1.', '$f_t$ goes with the old memory, $i_t$ — with the candidate.'],
      uz: ['$c_t$ xotira', 'LSTM ning uzoq xotirasi: eskisining ulushi plyus yangisining ulushi.', ['Eski xotirani unutish ventiliga ko‘paytiring.', 'Nomzodni kirish ventiliga ko‘paytiring.', 'Qo‘shing.'], 'Ulushlar mustaqil: $f_t + i_t$ 1 ga teng bo‘lishi shart emas. Xotira −1 dan 1 gacha chegaradan chiqishi mumkin.', '$f_t$ — eski xotira oldida, $i_t$ — nomzod oldida.'],
    },
    gh: {
      rule: R`h_t = o_t\,\tanh(c_t)`, exIn: R`$o_t = 0{,}5$, $c_t = 0{,}3$`, ex: [R`h_t = 0{,}5\cdot\tanh(0{,}3) \approx 0{,}1457`],
      ru: ['Состояние $h_t$ в LSTM', 'Та часть памяти, которую видят ответ и вентили следующего шага.', ['Возьмите tanh памяти этого же шага.', 'Умножьте на выходной вентиль.'], 'Берётся новая память $c_t$, а не старая и не кандидат.', 'Выходной вентиль на $\\tanh(c_t)$.'],
      en: ['The state $h_t$ of an LSTM', 'The part of the memory that the answer and the gates of the next step see.', ['Take tanh of the memory of the same step.', 'Multiply by the output gate.'], 'Take the new memory $c_t$, not the old one and not the candidate.', 'The output gate times $\\tanh(c_t)$.'],
      uz: ['LSTM dagi $h_t$ holat', 'Xotiraning javob va keyingi qadam ventillari ko‘radigan qismi.', ['Shu qadam xotirasidan tanh oling.', 'Chiqish ventiliga ko‘paytiring.'], 'Eski xotira yoki nomzod emas, yangi $c_t$ xotira olinadi.', 'Chiqish ventili $\\tanh(c_t)$ ga.'],
    },
    gm: {
      rule: R`m_t = r_t\,h_{t-1}`, exIn: R`$r_t = 0{,}2$, $h_{t-1} = 0{,}5$`, ex: [R`m_t = 0{,}2\cdot 0{,}5 = 0{,}1`],
      ru: ['Приглушённое прошлое $m_t$', 'Сколько прошлого состояния увидит кандидат. При $r_t = 0$ он строится с чистого листа.', ['Вентиль сброса умножьте на прошлое состояние с тем же номером.'], 'Сброс не трогает само состояние — только то, что видит кандидат.', 'Вентиль сброса на прошлое состояние.'],
      en: ['The damped past $m_t$', 'How much of the previous state the candidate sees. With $r_t = 0$ it is built from scratch.', ['Multiply the reset gate by the previous state with the same number.'], 'The reset does not touch the state itself — only what the candidate sees.', 'The reset gate times the previous state.'],
      uz: ['Susaytirilgan o‘tmish $m_t$', 'Nomzod oldingi holatning qanchasini ko‘radi. $r_t = 0$ da u noldan quriladi.', ['Tashlash ventilini shu raqamli oldingi holatga ko‘paytiring.'], 'Tashlash holatning o‘ziga tegmaydi — faqat nomzod ko‘radiganiga.', 'Tashlash ventili oldingi holatga.'],
    },
    ghg: {
      rule: R`h_t = (1 - z_t)\,h_{t-1} + z_t\,\tilde h_t`, exIn: R`$z_t = 0{,}25$, $h_{t-1} = 0{,}4$, $\tilde h_t = -0{,}6$`, ex: [R`h_t = 0{,}75\cdot 0{,}4 + 0{,}25\cdot(-0{,}6) = 0{,}15`],
      ru: ['Состояние $h_t$ в GRU', 'Взвешенное среднее старого состояния и кандидата: веса дают в сумме 1.', ['Старое состояние умножьте на $1 - z_t$.', 'Кандидата умножьте на $z_t$.', 'Сложите.'], 'Ответ лежит между старым состоянием и кандидатом. В PyTorch роли $z_t$ и $1 - z_t$ обратные.', '$1 - z_t$ — при старом состоянии, $z_t$ — при кандидате.'],
      en: ['The state $h_t$ of a GRU', 'A weighted mean of the old state and the candidate: the weights add up to 1.', ['Multiply the old state by $1 - z_t$.', 'Multiply the candidate by $z_t$.', 'Add.'], 'The answer lies between the old state and the candidate. In PyTorch the roles of $z_t$ and $1 - z_t$ are reversed.', '$1 - z_t$ goes with the old state, $z_t$ — with the candidate.'],
      uz: ['GRU dagi $h_t$ holat', 'Eski holat va nomzodning vaznli o‘rtachasi: vaznlar yig‘indisi 1.', ['Eski holatni $1 - z_t$ ga ko‘paytiring.', 'Nomzodni $z_t$ ga ko‘paytiring.', 'Qo‘shing.'], 'Javob eski holat va nomzod orasida yotadi. PyTorch da $z_t$ va $1 - z_t$ rollari teskari.', '$1 - z_t$ — eski holat oldida, $z_t$ — nomzod oldida.'],
    },
    gs: {
      rule: R`s_t = v\,h_t + b^{y}`, exIn: R`$v = 2$, $h_t = 0{,}15$, $b^{y} = 0{,}1$`, ex: [R`s_t = 2\cdot 0{,}15 + 0{,}1 = 0{,}4`],
      ru: ['Выход до активации', 'Линейный слой читает состояние. При линейном выходе это сразу ответ $\\hat y$.', ['Состояние $h_t$ умножьте на веса $V$.', 'Прибавьте сдвиг $b^{y}$.'], 'Читается состояние $h_t$, а не память и не кандидат.', 'Веса $V$ на состояние плюс сдвиг $b^{y}$.'],
      en: ['The output before the activation', 'A linear layer reads the state. With a linear output this is the answer $\\hat y$ at once.', ['Multiply the state $h_t$ by the weights $V$.', 'Add the bias $b^{y}$.'], 'The state $h_t$ is read, not the memory or the candidate.', 'The weights $V$ times the state plus the bias $b^{y}$.'],
      uz: ['Aktivatsiyagacha chiqish', 'Chiziqli qatlam holatni o‘qiydi. Chiziqli chiqishda bu darrov $\\hat y$ javob.', ['$h_t$ holatni $V$ vaznlarga ko‘paytiring.', '$b^{y}$ siljishni qo‘shing.'], 'Xotira yoki nomzod emas, $h_t$ holat o‘qiladi.', '$V$ vaznlar holatga plyus $b^{y}$ siljish.'],
    },
    gyh: {
      rule: R`\hat y = \sigma(s),\qquad \hat y_i = \frac{e^{s_i}}{\sum_k e^{s_k}}`, exIn: '$s = 0$', ex: [R`\sigma(0) = 0{,}5`],
      ru: [R`Ответ сети $\hat y$`, 'Сигмоида даёт вероятность «да», softmax — вероятности вариантов.', ['Возьмите выход до активации.', 'Примените активацию из условия (в поле: sigma(s2), exp(s2_1)/(exp(s2_1)+exp(s2_2))).'], 'У softmax вероятности дают в сумме 1.', 'Примените активацию выхода к $s$.'],
      en: [R`The network’s answer $\hat y$`, 'The sigmoid gives the probability of “yes”, softmax — the probabilities of the options.', ['Take the output before the activation.', 'Apply the activation of the problem (in the box: sigma(s2), exp(s2_1)/(exp(s2_1)+exp(s2_2))).'], 'With softmax the probabilities add up to 1.', 'Apply the output activation to $s$.'],
      uz: [R`Tarmoq javobi $\hat y$`, 'Sigmoida «ha» ehtimolini, softmax — variantlar ehtimollarini beradi.', ['Aktivatsiyagacha chiqishni oling.', 'Shartdagi aktivatsiyani qo‘llang (maydonda: sigma(s2), exp(s2_1)/(exp(s2_1)+exp(s2_2))).'], 'Softmax da ehtimollar yig‘indisi 1.', 'Chiqish aktivatsiyasini $s$ ga qo‘llang.'],
    },
    gdy: {
      rule: R`\delta^{y}_t = \hat y_t - y_t`, exIn: R`$\hat y_t = 0{,}4$, $y_t = 1$`, ex: [R`\delta^{y}_t = 0{,}4 - 1 = -0{,}6`],
      ru: [R`Ошибка выхода $\delta^{y}_t$`, 'Производная потерь по выходу до активации. Отсюда начинается путь назад.', ['Из ответа сети вычтите правильный ответ.'], 'Порядок важен: ответ сети минус правильный.', 'Ответ сети минус правильный ответ.'],
      en: [R`The output error $\delta^{y}_t$`, 'The derivative of the loss with respect to the output before the activation. The way back starts here.', ['Subtract the correct answer from the network’s answer.'], 'The order matters: the network’s answer minus the correct one.', 'The network’s answer minus the correct answer.'],
      uz: [R`Chiqish xatosi $\delta^{y}_t$`, 'Yo‘qotishning aktivatsiyagacha chiqish bo‘yicha hosilasi. Orqaga yo‘l shu yerdan boshlanadi.', ['Tarmoq javobidan to‘g‘ri javobni ayiring.'], 'Tartib muhim: tarmoq javobi minus to‘g‘risi.', 'Tarmoq javobi minus to‘g‘ri javob.'],
    },
    ggv: {
      rule: R`\frac{\partial L}{\partial v} = \sum_t \delta^{y}_t\,h_t`, exIn: R`$\delta^{y} = -0{,}6$, $h = 0{,}15$`, ex: [R`\frac{\partial L}{\partial v} = -0{,}6\cdot 0{,}15 = -0{,}09`],
      ru: ['Градиент веса выхода', 'Ошибка выхода на число, которое вес умножал, — состояние $h_t$.', ['Ошибку $\\delta^{y}_t$ умножьте на $h_t$.', 'Если ответов несколько, сложите по шагам времени.'], 'В LSTM вес $V$ умножал $h_t$, а не $c_t$.', 'Ошибка выхода на состояние; сумма по ответам.'],
      en: ['The gradient of an output weight', 'The output error times the number the weight multiplied — the state $h_t$.', ['Multiply the error $\\delta^{y}_t$ by $h_t$.', 'If there are several answers, add over the time steps.'], 'In an LSTM the weight $V$ multiplied $h_t$, not $c_t$.', 'The output error times the state; a sum over the answers.'],
      uz: ['Chiqish vazni gradiyenti', 'Chiqish xatosi vazn ko‘paytirgan songa — $h_t$ holatga.', ['$\\delta^{y}_t$ xatoni $h_t$ ga ko‘paytiring.', 'Javoblar bir nechta bo‘lsa, vaqt qadamlari bo‘yicha qo‘shing.'], 'LSTM da $V$ vazn $c_t$ ni emas, $h_t$ ni ko‘paytirgan.', 'Chiqish xatosi holatga; javoblar bo‘yicha yig‘indi.'],
    },
    ggb: {
      rule: R`\frac{\partial L}{\partial b} = \sum_t \delta_t`, exIn: R`$\delta_1 = 0{,}2$, $\delta_2 = -0{,}05$`, ex: [R`\frac{\partial L}{\partial b} = 0{,}2 + (-0{,}05) = 0{,}15`],
      ru: ['Градиент сдвига', 'Сдвиг входит в сумму с множителем 1, поэтому его градиент — сумма ошибок этой суммы.', ['Возьмите ошибки с той же буквой на всех шагах времени.', 'Сложите.'], 'У каждого вентиля свой сдвиг и свои ошибки.', 'Сумма ошибок $\\delta$ с той же буквой по времени.'],
      en: ['The gradient of a bias', 'A bias enters the sum with the factor 1, so its gradient is the sum of the errors of that sum.', ['Take the errors with the same letter at all time steps.', 'Add.'], 'Every gate has its own bias and its own errors.', 'The sum of the errors $\\delta$ with the same letter over time.'],
      uz: ['Siljish gradiyenti', 'Siljish yig‘indiga 1 ko‘paytuvchi bilan kiradi, shuning uchun uning gradiyenti — shu yig‘indi xatolari yig‘indisi.', ['Barcha vaqt qadamlarida shu harfli xatolarni oling.', 'Qo‘shing.'], 'Har bir ventilning o‘z siljishi va o‘z xatolari bor.', 'Shu harfli $\\delta$ xatolarning vaqt bo‘yicha yig‘indisi.'],
    },
    gbh: {
      rule: R`\frac{\partial L}{\partial h_t} = v\,\delta^{y}_t + w^{f}\delta^{f}_{t+1} + w^{i}\delta^{i}_{t+1} + w^{o}\delta^{o}_{t+1} + w^{c}\delta^{c}_{t+1}`, exIn: R`$v = 2$, $\delta^{y}_t = -0{,}6$; $w^{f}\delta^{f} = 0{,}1$, $w^{i}\delta^{i} = 0{,}05$, $w^{o}\delta^{o} = 0$, $w^{c}\delta^{c} = -0{,}02$`, ex: [R`\frac{\partial L}{\partial h_t} = -1{,}2 + 0{,}1 + 0{,}05 + 0 - 0{,}02 = -1{,}07`],
      ru: ['Градиент состояния в LSTM', 'Состояние прочитали ответ этого шага и четыре суммы следующего. Вклады складываются.', ['Если на шаге $t$ есть ответ, возьмите $v\\,\\delta^{y}_t$.', 'От каждой суммы следующего шага: её ошибка на вес $W$, через который состояние в неё вошло.', 'Сложите.'], 'На последнем шаге времени будущего нет — остаётся только ответ.', 'Ответ этого шага плюс четыре вклада следующего шага.'],
      en: ['The gradient of the LSTM state', 'The state was read by the answer of this step and by four sums of the next one. The contributions add up.', ['If there is an answer at step $t$, take $v\\,\\delta^{y}_t$.', 'From every sum of the next step: its error times the weight $W$ through which the state entered it.', 'Add.'], 'There is no future at the last time step — only the answer remains.', 'The answer of this step plus four contributions of the next step.'],
      uz: ['LSTM holati gradiyenti', 'Holatni shu qadam javobi va keyingi qadamning to‘rtta yig‘indisi o‘qigan. Hissalar qo‘shiladi.', ['$t$-qadamda javob bo‘lsa, $v\\,\\delta^{y}_t$ ni oling.', 'Keyingi qadamning har bir yig‘indisidan: uning xatosi holat unga kirgan $W$ vaznga.', 'Qo‘shing.'], 'Oxirgi vaqt qadamida kelajak yo‘q — faqat javob qoladi.', 'Shu qadam javobi plyus keyingi qadamning to‘rtta hissasi.'],
    },
    gbhg: {
      rule: R`\frac{\partial L}{\partial h_t} = v\,\delta^{y}_t + w^{z}\delta^{z}_{t+1} + w^{r}\delta^{r}_{t+1} + \frac{\partial L}{\partial m_{t+1}}r_{t+1} + \frac{\partial L}{\partial h_{t+1}}(1 - z_{t+1})`, exIn: R`$v\,\delta^{y} = -1{,}2$, $w^{z}\delta^{z} = 0{,}1$, $w^{r}\delta^{r} = 0$, $\frac{\partial L}{\partial m} = 0{,}5$, $r = 0{,}2$, $\frac{\partial L}{\partial h_{t+1}} = -0{,}4$, $z = 0{,}25$`, ex: [R`\frac{\partial L}{\partial h_t} = -1{,}2 + 0{,}1 + 0 + 0{,}5\cdot 0{,}2 + (-0{,}4)\cdot 0{,}75 = -1{,}3`],
      ru: ['Градиент состояния в GRU', 'Пять путей: ответ, два вентиля, кандидат (через сброс) и прямой путь в следующее состояние.', ['Вклад ответа, если он есть на этом шаге.', 'Ошибки $\\delta^{z}$ и $\\delta^{r}$ следующего шага — на свои веса $W$.', 'Градиент $m_{t+1}$ — на вентиль сброса.', 'Градиент $h_{t+1}$ — на $1 - z_{t+1}$.'], 'Прямой путь легко забыть, а он самый важный: через него градиент почти не затухает.', 'Пять путей: ответ, $z$, $r$, $m$ и прямой с долей $1 - z_{t+1}$.'],
      en: ['The gradient of the GRU state', 'Five paths: the answer, two gates, the candidate (through the reset) and the direct path to the next state.', ['The contribution of the answer, if there is one at this step.', 'The errors $\\delta^{z}$ and $\\delta^{r}$ of the next step — times their weights $W$.', 'The gradient of $m_{t+1}$ — times the reset gate.', 'The gradient of $h_{t+1}$ — times $1 - z_{t+1}$.'], 'The direct path is easy to forget, yet it is the most important one: the gradient hardly fades along it.', 'Five paths: the answer, $z$, $r$, $m$ and the direct one with the share $1 - z_{t+1}$.'],
      uz: ['GRU holati gradiyenti', 'Besh yo‘l: javob, ikki ventil, nomzod (tashlash orqali) va keyingi holatga to‘g‘ri yo‘l.', ['Shu qadamda javob bo‘lsa, uning hissasi.', 'Keyingi qadamning $\\delta^{z}$ va $\\delta^{r}$ xatolari — o‘z $W$ vaznlariga.', '$m_{t+1}$ gradiyenti — tashlash ventiliga.', '$h_{t+1}$ gradiyenti — $1 - z_{t+1}$ ga.'], 'To‘g‘ri yo‘lni unutish oson, u esa eng muhimi: u orqali gradiyent deyarli so‘nmaydi.', 'Besh yo‘l: javob, $z$, $r$, $m$ va $1 - z_{t+1}$ ulushli to‘g‘ri yo‘l.'],
    },
    gbc: {
      rule: R`\frac{\partial L}{\partial c_t} = \frac{\partial L}{\partial h_t}\,o_t\bigl(1 - \tanh^{2}(c_t)\bigr) + \frac{\partial L}{\partial c_{t+1}}\,f_{t+1}`, exIn: R`$\frac{\partial L}{\partial h_t} = -1$, $o_t = 0{,}5$, $\tanh(c_t) = 0{,}6$, $\frac{\partial L}{\partial c_{t+1}} = 0{,}2$, $f_{t+1} = 0{,}5$`, ex: [R`\frac{\partial L}{\partial c_t} = -1\cdot 0{,}5\cdot 0{,}64 + 0{,}2\cdot 0{,}5 = -0{,}22`],
      ru: ['Градиент памяти', 'Два пути: через состояние этого шага и прямо в память следующего.', [R`Первый путь: $\frac{\partial L}{\partial h_t}$ на $o_t$ и на производную tanh.`, R`Второй путь: $\frac{\partial L}{\partial c_{t+1}}$ на вентиль забывания следующего шага.`, 'Сложите. На последнем шаге второго пути нет.'], 'Вентиль забывания берётся с шага $t + 1$: именно он умножал $c_t$.', R`Путь через $h_t$ плюс $\frac{\partial L}{\partial c_{t+1}}f_{t+1}$.`],
      en: ['The gradient of the memory', 'Two paths: through the state of this step and straight to the memory of the next one.', [R`The first path: $\frac{\partial L}{\partial h_t}$ times $o_t$ and times the derivative of tanh.`, R`The second path: $\frac{\partial L}{\partial c_{t+1}}$ times the forget gate of the next step.`, 'Add. There is no second path at the last step.'], 'The forget gate is taken from step $t + 1$: it is the one that multiplied $c_t$.', R`The path through $h_t$ plus $\frac{\partial L}{\partial c_{t+1}}f_{t+1}$.`],
      uz: ['Xotira gradiyenti', 'Ikki yo‘l: shu qadam holati orqali va to‘g‘ridan to‘g‘ri keyingi qadam xotirasiga.', [R`Birinchi yo‘l: $\frac{\partial L}{\partial h_t}$ $o_t$ ga va tanh hosilasiga.`, R`Ikkinchi yo‘l: $\frac{\partial L}{\partial c_{t+1}}$ keyingi qadam unutish ventiliga.`, 'Qo‘shing. Oxirgi qadamda ikkinchi yo‘l yo‘q.'], 'Unutish ventili $t + 1$-qadamdan olinadi: $c_t$ ni aynan u ko‘paytirgan.', R`$h_t$ orqali yo‘l plyus $\frac{\partial L}{\partial c_{t+1}}f_{t+1}$.`],
    },
    ggg: {
      rule: R`\frac{\partial L}{\partial f_t} = \frac{\partial L}{\partial c_t}c_{t-1},\quad \frac{\partial L}{\partial i_t} = \frac{\partial L}{\partial c_t}\tilde c_t,\quad \frac{\partial L}{\partial o_t} = \frac{\partial L}{\partial h_t}\tanh(c_t),\quad \frac{\partial L}{\partial z_t} = \frac{\partial L}{\partial h_t}(\tilde h_t - h_{t-1})`, exIn: R`$\frac{\partial L}{\partial c_t} = 0{,}5$, $c_{t-1} = -0{,}4$`, ex: [R`\frac{\partial L}{\partial f_t} = 0{,}5\cdot(-0{,}4) = -0{,}2`],
      ru: ['Градиент вентиля или кандидата', 'Производная произведения по одному множителю — это второй множитель.', ['Найдите формулу, в которую вошёл этот вентиль или кандидат.', 'Градиент её результата умножьте на то, что стояло рядом.'], R`У $z_t$ два места в формуле, поэтому множитель — разность $\tilde h_t - h_{t-1}$. У кандидатов множитель — вентиль: $i_t$ или $z_t$.`, 'Градиент результата на второй множитель произведения.'],
      en: ['The gradient of a gate or a candidate', 'The derivative of a product with respect to one factor is the other factor.', ['Find the formula this gate or candidate went into.', 'Multiply the gradient of its result by what stood next to it.'], R`$z_t$ appears in two places of the formula, so the factor is the difference $\tilde h_t - h_{t-1}$. For the candidates the factor is a gate: $i_t$ or $z_t$.`, 'The gradient of the result times the other factor of the product.'],
      uz: ['Ventil yoki nomzod gradiyenti', 'Ko‘paytmaning bir ko‘paytuvchi bo‘yicha hosilasi — ikkinchi ko‘paytuvchi.', ['Shu ventil yoki nomzod kirgan formulani toping.', 'Natija gradiyentini yonida turganiga ko‘paytiring.'], R`$z_t$ formulada ikki joyda turadi, shuning uchun ko‘paytuvchi — $\tilde h_t - h_{t-1}$ ayirma. Nomzodlarda ko‘paytuvchi — ventil: $i_t$ yoki $z_t$.`, 'Natija gradiyenti ko‘paytmaning ikkinchi ko‘paytuvchisiga.'],
    },
    gdg: {
      rule: R`\delta^{f}_t = \frac{\partial L}{\partial f_t}\,f_t(1 - f_t)`, exIn: R`$\frac{\partial L}{\partial f_t} = -0{,}2$, $f_t = 0{,}8$`, ex: [R`\delta^{f}_t = -0{,}2\cdot 0{,}8\cdot 0{,}2 = -0{,}032`],
      ru: ['Ошибка вентиля', 'Градиент потерь по сумме вентиля. Производная сигмоиды выражается через сам вентиль.', ['Возьмите градиент по вентилю.', 'Умножьте на $f_t(1 - f_t)$ — с буквой своего вентиля.'], 'Почти закрытый или почти открытый вентиль учится медленно: множитель близок к нулю.', 'Градиент вентиля на $\\sigma(1 - \\sigma)$.'],
      en: ['The error of a gate', 'The gradient of the loss with respect to the sum of the gate. The derivative of the sigmoid is expressed through the gate itself.', ['Take the gradient with respect to the gate.', 'Multiply by $f_t(1 - f_t)$ — with the letter of your gate.'], 'An almost closed or almost open gate learns slowly: the factor is close to zero.', 'The gradient of the gate times $\\sigma(1 - \\sigma)$.'],
      uz: ['Ventil xatosi', 'Yo‘qotishning ventil yig‘indisi bo‘yicha gradiyenti. Sigmoida hosilasi ventilning o‘zi orqali ifodalanadi.', ['Ventil bo‘yicha gradiyentni oling.', '$f_t(1 - f_t)$ ga ko‘paytiring — o‘z ventilingiz harfi bilan.'], 'Deyarli yopiq yoki deyarli ochiq ventil sekin o‘rganadi: ko‘paytuvchi nolga yaqin.', 'Ventil gradiyenti $\\sigma(1 - \\sigma)$ ga.'],
    },
    gdk: {
      rule: R`\delta^{c}_t = \frac{\partial L}{\partial \tilde c_t}\bigl(1 - \tilde c_t^{\,2}\bigr)`, exIn: R`$\frac{\partial L}{\partial \tilde c_t} = 0{,}5$, $\tilde c_t = 0{,}6$`, ex: [R`\delta^{c}_t = 0{,}5\cdot(1 - 0{,}36) = 0{,}32`],
      ru: ['Ошибка кандидата', 'Градиент потерь по сумме кандидата. Производная tanh — $1 - \\tanh^{2}$. В GRU — то же с буквой $h$.', ['Возьмите градиент по кандидату.', 'Умножьте на единицу минус квадрат кандидата.'], 'У tanh и сигмоиды производные разные — не перепутайте.', 'Градиент кандидата на $1 - \\tanh^{2}$.'],
      en: ['The error of the candidate', 'The gradient of the loss with respect to the sum of the candidate. The derivative of tanh is $1 - \\tanh^{2}$. In a GRU — the same with the letter $h$.', ['Take the gradient with respect to the candidate.', 'Multiply by one minus the square of the candidate.'], 'tanh and the sigmoid have different derivatives — do not mix them up.', 'The gradient of the candidate times $1 - \\tanh^{2}$.'],
      uz: ['Nomzod xatosi', 'Yo‘qotishning nomzod yig‘indisi bo‘yicha gradiyenti. tanh hosilasi — $1 - \\tanh^{2}$. GRU da — $h$ harfi bilan xuddi shunday.', ['Nomzod bo‘yicha gradiyentni oling.', 'Bir minus nomzod kvadratiga ko‘paytiring.'], 'tanh va sigmoida hosilalari har xil — adashtirmang.', 'Nomzod gradiyenti $1 - \\tanh^{2}$ ga.'],
    },
    ggm: {
      rule: R`\frac{\partial L}{\partial m_t} = w^{h}\delta^{h}_t`, exIn: R`$w^{h} = 0{,}5$, $\delta^{h}_t = 0{,}32$`, ex: [R`\frac{\partial L}{\partial m_t} = 0{,}5\cdot 0{,}32 = 0{,}16`],
      ru: [R`Градиент $m_t$`, 'Приглушённое прошлое вошло только в сумму кандидата.', ['Ошибку кандидата умножьте на вес $W^{h}$.', 'Если нейронов два, сложите по столбцу $W^{h}$.'], 'Назад идёт столбец матрицы, а не строка.', 'Ошибка кандидата на столбец $W^{h}$.'],
      en: [R`The gradient of $m_t$`, 'The damped past went only into the sum of the candidate.', ['Multiply the error of the candidate by the weight $W^{h}$.', 'With two neurons add over a column of $W^{h}$.'], 'A column of the matrix goes back, not a row.', 'The error of the candidate times a column of $W^{h}$.'],
      uz: [R`$m_t$ gradiyenti`, 'Susaytirilgan o‘tmish faqat nomzod yig‘indisiga kirgan.', ['Nomzod xatosini $W^{h}$ vaznga ko‘paytiring.', 'Neyron ikkita bo‘lsa, $W^{h}$ ustuni bo‘yicha qo‘shing.'], 'Orqaga matritsa satri emas, ustuni ketadi.', 'Nomzod xatosi $W^{h}$ ustuniga.'],
    },
    ggu: {
      rule: R`\frac{\partial L}{\partial u^{f}} = \sum_t \delta^{f}_t\,x_t`, exIn: R`$\delta^{f}_1 = 0{,}2$, $x_1 = 1$, $\delta^{f}_2 = -0{,}1$, $x_2 = 0{,}5$`, ex: [R`\frac{\partial L}{\partial u^{f}} = 0{,}2\cdot 1 + (-0{,}1)\cdot 0{,}5 = 0{,}15`],
      ru: ['Градиент веса входа', 'Ошибка своего вентиля на вход того же шага, сумма по времени.', ['На каждом шаге: $\\delta_t$ этого вентиля на $x_t$.', 'Сложите все шаги.'], 'Учитывайте все шаги времени, а не только последний.', 'Ошибка вентиля на вход того же шага; сумма по времени.'],
      en: ['The gradient of an input weight', 'The error of its gate times the input of the same step, a sum over time.', ['At every step: $\\delta_t$ of this gate times $x_t$.', 'Add all the steps.'], 'Count all time steps, not only the last one.', 'The error of the gate times the input of the same step; a sum over time.'],
      uz: ['Kirish vazni gradiyenti', 'O‘z ventili xatosi shu qadam kirishiga, vaqt bo‘yicha yig‘indi.', ['Har qadamda: shu ventil $\\delta_t$ si $x_t$ ga.', 'Barcha qadamlarni qo‘shing.'], 'Faqat oxirgisini emas, barcha vaqt qadamlarini hisobga oling.', 'Ventil xatosi shu qadam kirishiga; vaqt bo‘yicha yig‘indi.'],
    },
    ggw: {
      rule: R`\frac{\partial L}{\partial w^{f}} = \sum_t \delta^{f}_t\,h_{t-1}`, exIn: R`$\delta^{f}_1 = 0{,}2$, $h_0 = 0$, $\delta^{f}_2 = -0{,}1$, $h_1 = 0{,}5$`, ex: [R`\frac{\partial L}{\partial w^{f}} = 0{,}2\cdot 0 + (-0{,}1)\cdot 0{,}5 = -0{,}05`],
      ru: ['Градиент веса прошлого состояния', 'Ошибка своего вентиля на состояние предыдущего шага, сумма по времени.', ['На каждом шаге: $\\delta_t$ этого вентиля на $h_{t-1}$.', 'Сложите все шаги.'], 'Множитель — $h_{t-1}$, а не $h_t$: вес умножал прошлое состояние.', 'Ошибка вентиля на $h_{t-1}$; сумма по времени.'],
      en: ['The gradient of a previous-state weight', 'The error of its gate times the state of the previous step, a sum over time.', ['At every step: $\\delta_t$ of this gate times $h_{t-1}$.', 'Add all the steps.'], 'The factor is $h_{t-1}$, not $h_t$: the weight multiplied the previous state.', 'The error of the gate times $h_{t-1}$; a sum over time.'],
      uz: ['Oldingi holat vazni gradiyenti', 'O‘z ventili xatosi oldingi qadam holatiga, vaqt bo‘yicha yig‘indi.', ['Har qadamda: shu ventil $\\delta_t$ si $h_{t-1}$ ga.', 'Barcha qadamlarni qo‘shing.'], 'Ko‘paytuvchi $h_t$ emas, $h_{t-1}$: vazn oldingi holatni ko‘paytirgan.', 'Ventil xatosi $h_{t-1}$ ga; vaqt bo‘yicha yig‘indi.'],
    },
    ggwm: {
      rule: R`\frac{\partial L}{\partial w^{h}} = \sum_t \delta^{h}_t\,m_t`, exIn: R`$\delta^{h}_1 = 0{,}2$, $m_1 = 0$, $\delta^{h}_2 = -0{,}1$, $m_2 = 0{,}3$`, ex: [R`\frac{\partial L}{\partial w^{h}} = 0{,}2\cdot 0 + (-0{,}1)\cdot 0{,}3 = -0{,}03`],
      ru: ['Градиент веса $W^{h}$ кандидата', 'Этот вес умножал приглушённое прошлое $m_t = r_t h_{t-1}$.', ['На каждом шаге: $\\delta^{h}_t$ на $m_t$.', 'Сложите все шаги.'], 'Множитель — $m_t$, а не $h_{t-1}$.', 'Ошибка кандидата на $m_t$; сумма по времени.'],
      en: ['The gradient of the candidate’s weight $W^{h}$', 'This weight multiplied the damped past $m_t = r_t h_{t-1}$.', ['At every step: $\\delta^{h}_t$ times $m_t$.', 'Add all the steps.'], 'The factor is $m_t$, not $h_{t-1}$.', 'The error of the candidate times $m_t$; a sum over time.'],
      uz: ['Nomzodning $W^{h}$ vazni gradiyenti', 'Bu vazn susaytirilgan $m_t = r_t h_{t-1}$ o‘tmishni ko‘paytirgan.', ['Har qadamda: $\\delta^{h}_t$ $m_t$ ga.', 'Barcha qadamlarni qo‘shing.'], 'Ko‘paytuvchi $h_{t-1}$ emas, $m_t$.', 'Nomzod xatosi $m_t$ ga; vaqt bo‘yicha yig‘indi.'],
    },
  };
  const dotEn = (lang, x) => (lang === 'en' ? x.replace(/\{,\}/g, '.').replace(/;\\ /g, ',\\ ') : x);
  const FHELP = { ru: {}, en: {}, uz: {} };
  const NUDGE = { ru: {}, en: {}, uz: {} };
  Object.keys(F).forEach((k) => LG.forEach((lg) => {
    const q = F[k];
    const [t, what, how, err, nudge] = q[lg];
    FHELP[lg]['gt_' + k] = { t, what, rule: dotEn(lg, q.rule), how, exIn: dotEn(lg, q.exIn), ex: q.ex.map((x) => dotEn(lg, x)), err };
    NUDGE[lg]['gt_' + k] = nudge;
  }));

  const VERR = tr3({
    lstm: [
      'LSTM: x — 2–4 строки (шаги времени) по 1–3 числа; у каждого из вентилей f, i, o и кандидата c — U (n_h × n_in), W (n_h × n_h), b (n_h чисел), n_h = 1–2; h0 и c0 — по n_h чисел; V — n_out × n_h, by — n_out чисел (n_out = 1–3); пары out и loss: id + mse, sig + bce, softmax + ce; y — одна строка (last) или T строк (all); не больше 60 параметров',
      'LSTM: x — 2–4 rows (time steps) of 1–3 numbers; every one of the gates f, i, o and the candidate c has U (n_h × n_in), W (n_h × n_h), b (n_h numbers), n_h = 1–2; h0 and c0 — n_h numbers each; V — n_out × n_h, by — n_out numbers (n_out = 1–3); pairs of out and loss: id + mse, sig + bce, softmax + ce; y — one row (last) or T rows (all); at most 60 parameters',
      'LSTM: x — 1–3 sondan 2–4 satr (vaqt qadamlari); f, i, o ventillari va c nomzodning har birida U (n_h × n_in), W (n_h × n_h), b (n_h ta son), n_h = 1–2; h0 va c0 — n_h tadan son; V — n_out × n_h, by — n_out ta son (n_out = 1–3); out va loss juftlari: id + mse, sig + bce, softmax + ce; y — bitta satr (last) yoki T satr (all); ko‘pi bilan 60 parametr',
    ],
    gru: [
      'GRU: x — 2–4 строки (шаги времени) по 1–3 числа; у вентилей z, r и кандидата h — U (n_h × n_in), W (n_h × n_h), b (n_h чисел), n_h = 1–2; h0 — n_h чисел; V — n_out × n_h, by — n_out чисел (n_out = 1–3); пары out и loss: id + mse, sig + bce, softmax + ce; y — одна строка (last) или T строк (all); не больше 60 параметров',
      'GRU: x — 2–4 rows (time steps) of 1–3 numbers; the gates z, r and the candidate h have U (n_h × n_in), W (n_h × n_h), b (n_h numbers), n_h = 1–2; h0 — n_h numbers; V — n_out × n_h, by — n_out numbers (n_out = 1–3); pairs of out and loss: id + mse, sig + bce, softmax + ce; y — one row (last) or T rows (all); at most 60 parameters',
      'GRU: x — 1–3 sondan 2–4 satr (vaqt qadamlari); z, r ventillari va h nomzodda U (n_h × n_in), W (n_h × n_h), b (n_h ta son), n_h = 1–2; h0 — n_h ta son; V — n_out × n_h, by — n_out ta son (n_out = 1–3); out va loss juftlari: id + mse, sig + bce, softmax + ce; y — bitta satr (last) yoki T satr (all); ko‘pi bilan 60 parametr',
    ],
  });
  const VV = tr3({
    blow: ['числа слишком велики или не определены', 'the numbers are too large or undefined', 'sonlar juda katta yoki aniqlanmagan'],
    sat: ['сумма вентиля по модулю больше 12: сигмоида неотличима от 0 или 1', 'the sum of a gate is larger than 12 in absolute value: the sigmoid cannot be told from 0 or 1', 'ventil yig‘indisi moduli 12 dan katta: sigmoidani 0 yoki 1 dan ajratib bo‘lmaydi'],
  });

  /* =================================================================================
   * Условие, разбор шага, памятка, итог
   * ================================================================================= */
  const cells = (M, nt, lang, d = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((a) => nt(a, lang, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
  const matT = (M, nt, lang, d) => (M.length === 1 && M[0].length === 1 ? nt(M[0][0], lang, d) : cells(M, nt, lang, d));
  const colT = (v, nt, lang, d) => matT(v.map((x) => [x]), nt, lang, d);
  /** Формула ячейки одной строкой. */
  function netFormula(kind, s) {
    const t = kind === 'lstm' ? R`$\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t,\qquad \mathbf h_t = \mathbf o_t \odot \tanh(\mathbf c_t)$` : R`$\tilde{\mathbf h}_t = \tanh\bigl(U^{h}\mathbf x_t + W^{h}(\mathbf r_t \odot \mathbf h_{t-1}) + \mathbf b^{h}\bigr),\qquad \mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$`;
    return fit(t, s).slice(1, -1);
  }
  /** Формулы вентилей для условия. */
  function gateFormulas(kind, s) {
    return CELL[kind].gates.map((g) => {
      const cand = g === CELL[kind].cand;
      const lhs = cand ? R`\tilde{\mathbf ` + g + '}_t' : R`\mathbf ` + g + '_t';
      const mem = kind === 'gru' && cand ? R`(\mathbf r_t \odot \mathbf h_{t-1})` : R`\mathbf h_{t-1}`;
      return fit('$' + lhs + ' = ' + (cand ? R`\tanh` : R`\sigma`) + R`\bigl(U^{` + g + R`}\mathbf x_t + W^{` + g + '}' + mem + R` + \mathbf b^{` + g + R`}\bigr)$`, s);
    });
  }
  function statement(p, lang, K) {
    const kind = p.kind;
    const s = p[kind];
    const lg = L3(lang);
    const X = W[lg];
    const d = dims(s);
    const nt = K.ntex;
    const N = names(s);
    const extra = [];
    extra.push(X.arch + ': ' + gateFormulas(kind, s).join(', ') + '. ' + cap(X.seqL) + ' ' + stepsL[lg](d.T) + ', ' + X.state + ' $n_h = ' + d.nH + '$, ' + X.out + ' $n_{out} = ' + d.nO + '$ (' + OUT_NAME[lg][s.out] + '), ' + (d.all ? X.each : X.last) + (s.clip > 0 ? ', ' + X.clip + R` $\tau = ` + nt(s.clip, lang) + '$' : '') + '. ' + X.lossL + ': ' + (d.nO === 1 ? LOSS_NAME[lg][s.loss].replace(R`\sum_i(\hat y_i - y_i)^2`, R`(\hat y - y)^2`) : LOSS_NAME[lg][s.loss]) + (d.all ? ' (' + X.sum + ')' : '') + '.');
    const lab = (k, n) => {
      const l = s.labels && s.labels[k] ? s.labels[k].slice(0, n).filter(Boolean) : [];
      return l.length ? ' (' + l.join(', ') + ')' : '';
    };
    const dat = [s.x.map((x, t) => '${' + N.vec('x', t + 1) + ' = ' + colT(x, nt, lang) + '}$').join(', ') + lab('x', d.T), X.state + ' ${' + N.vec('h', 0) + ' = ' + colT(s.h0, nt, lang) + '}$'];
    if (s.c0) dat.push(X.mem + ' ${' + N.vec('c', 0) + ' = ' + colT(s.c0, nt, lang) + '}$');
    dat.push((d.all ? X.targets : X.target) + ' ' + d.outs.map((t) => '${' + N.vec('y', t) + ' = ' + colT(yOf(s, t), nt, lang) + '}$').join(', ') + lab('y', d.nO), X.step + ' $\\eta = ' + nt(s.eta, lang) + '$');
    extra.push(X.data + ': ' + dat.join('; ') + '.');
    const par = CELL[kind].gates.map((g) => GATE[kind][lg][g][0] + ' — ' + [['U' + g, matT(s.gates[g].U, nt, lang)], ['W' + g, matT(s.gates[g].W, nt, lang)], ['b' + g, colT(s.gates[g].b, nt, lang)]].map(([k, v]) => '${' + N.M(k) + ' = ' + v + '}$').join(', '));
    par.push(X.outW + ' — ${' + N.M('V') + ' = ' + matT(s.V, nt, lang) + '}$, ${' + N.M('by') + ' = ' + colT(s.by, nt, lang) + '}$');
    extra.push(X.start + ': ' + par.join('; ') + '.');
    extra.push(fit(T[kind][lg].note, s));
    return { formula: netFormula(kind, s), short: T[kind].en.kind + ' ' + archShort(s), task: task3[LG.indexOf(lg)](s.steps, d.all, s.clip > 0), extra: extra.map(tight) };
  }
  const EXPL = tr3({
    gate: [(f, i, o) => 'Старой памяти остаётся ' + f + ', нового пишется ' + i + ', наружу пойдёт ' + o + '.', (f, i, o) => 'The old memory keeps ' + f + ', the new is written with ' + i + ', the outside will see ' + o + '.', (f, i, o) => 'Eski xotiradan ' + f + ' qoladi, yangisidan ' + i + ' yoziladi, tashqariga ' + o + ' chiqadi.'],
    gateG: [(z, r) => 'Заменится доля ' + z + ' состояния; кандидат увидит долю ' + r + ' прошлого.', (z, r) => 'The share ' + z + ' of the state will be replaced; the candidate will see the share ' + r + ' of the past.', (z, r) => 'Holatning ' + z + ' ulushi almashadi; nomzod o‘tmishning ' + r + ' ulushini ko‘radi.'],
    cand: ['Кандидат — лишь предложение: сколько его взять, решает вентиль обновления.', 'The candidate is only an offer: the update gate decides how much of it to take.', 'Nomzod — faqat taklif: undan qancha olishni yangilash ventili hal qiladi.'],
    mem: ['Память пойдёт дальше сама по себе, состояние увидят ответ и следующие вентили.', 'The memory goes on by itself, the state will be seen by the answer and the next gates.', 'Xotira o‘zi keyinga ketadi, holatni javob va keyingi ventillar ko‘radi.'],
    memG: ['Новое состояние лежит между старым и кандидатом.', 'The new state lies between the old one and the candidate.', 'Yangi holat eskisi va nomzod orasida yotadi.'],
    out: [(x) => 'Ответ сети: ' + x + '.', (x) => 'The network’s answer: ' + x + '.', (x) => 'Tarmoq javobi: ' + x + '.'],
    loss: [(x, dl) => 'Потери $' + x + '$.' + (dl === null ? '' : dl < 0 ? ' Меньше, чем до шага, — обучение идёт в нужную сторону.' : R` Больше, чем до шага: шаг $\eta$ слишком велик.`), (x, dl) => 'The loss is $' + x + '$.' + (dl === null ? '' : dl < 0 ? ' Smaller than before the step — training goes the right way.' : R` Larger than before the step: the step $\eta$ is too big.`), (x, dl) => 'Yo‘qotish $' + x + '$.' + (dl === null ? '' : dl < 0 ? ' Qadamdan oldingidan kichik — o‘qitish to‘g‘ri tomonga ketyapti.' : R` Qadamdan oldingidan katta: $\eta$ qadam juda katta.`)],
    dout: ['Знак говорит, увеличивать или уменьшать ответ.', 'The sign tells whether to raise or lower the answer.', 'Ishora javobni oshirish yoki kamaytirishni aytadi.'],
    gradV: ['Градиенты выходного слоя — как в обычной сети.', 'The gradients of the output layer — as in an ordinary network.', 'Chiqish qatlami gradiyentlari — oddiy tarmoqdagidek.'],
    backH: [(f) => 'По памяти к шагу раньше уйдёт доля ' + f + ' этого градиента — без умножения на веса и производные активации.', (f) => 'Along the memory the share ' + f + ' of this gradient goes to the earlier step — with no multiplication by weights or activation derivatives.', (f) => 'Xotira bo‘ylab oldingi qadamga bu gradiyentning ' + f + ' ulushi ketadi — vaznlar va aktivatsiya hosilalariga ko‘paytirilmay.'],
    backHG: [(f) => 'Прямым путём к шагу раньше уйдёт доля ' + f + ' этого градиента — без умножения на веса и производные активации.', (f) => 'Along the direct path the share ' + f + ' of this gradient goes to the earlier step — with no multiplication by weights or activation derivatives.', (f) => 'To‘g‘ri yo‘l bilan oldingi qadamga bu gradiyentning ' + f + ' ulushi ketadi — vaznlar va aktivatsiya hosilalariga ko‘paytirilmay.'],
    backG: ['Эти ошибки пойдут в градиенты весов и дальше, к состоянию предыдущего шага.', 'These errors go into the gradients of the weights and further, to the state of the previous step.', 'Bu xatolar vaznlar gradiyentlariga va undan keyin oldingi qadam holatiga ketadi.'],
    gradG: ['Вклады всех шагов времени собраны в одни веса.', 'The contributions of all time steps are collected in the same weights.', 'Barcha vaqt qadamlari hissalari bitta vaznlarga yig‘ildi.'],
    clip: [(k) => (k < 1 ? 'Градиент длиннее порога: все сдвиги уменьшатся во столько же раз.' : 'Градиент короче порога, обрезка ничего не меняет.'), (k) => (k < 1 ? 'The gradient is longer than the threshold: all shifts shrink by the same factor.' : 'The gradient is shorter than the threshold, clipping changes nothing.'), (k) => (k < 1 ? 'Gradiyent chegaradan uzun: barcha siljishlar bir xil marta kichrayadi.' : 'Gradiyent chegaradan qisqa, qirqish hech narsani o‘zgartirmaydi.')],
    updV: ['Выходной слой сдвинут против градиентов.', 'The output layer moved against its gradients.', 'Chiqish qatlami gradiyentlarga qarshi siljidi.'],
    updG: [(a) => 'Обновлены веса: ' + a + '.', (a) => 'Updated: ' + a + '.', (a) => 'Yangilandi: ' + a + '.'],
  });
  function explain(p, st, lang, K) {
    const kind = p.kind;
    const X = EXPL[L3(lang)];
    const type = st.type.replace(kind + '.', '');
    const v = (x, q = 4) => K.ntex(x, lang, q);
    const d = dims(p[kind]);
    const M = runOf(p, st.t)[st.t];
    const t = st.time;
    const show = (r, tt = t) => J(d.nH).map((i) => '$' + v(M.g[r + '.' + tt + '.' + i], 2) + '$').join(lang === 'en' ? ', ' : '; ');
    const lstm = kind === 'lstm';
    if (type === 'gates') return lstm ? X.gate(show('f'), show('i'), show('o')) : X.gateG(show('z'), show('r'));
    if (type === 'mem') return lstm ? X.mem : X.memG;
    if (type === 'backH') return lstm ? X.backH(show('f')) : X.backHG(J(d.nH).map((i) => '$' + v(1 - M.g['z.' + t + '.' + i], 2) + '$').join(lang === 'en' ? ', ' : '; '));
    if (type === 'out') return X.out(M.outs.map((q) => '$' + M.BY[q].tex + ' = ' + v(M.g[q]) + '$').join(', '));
    if (type === 'loss') return X.loss(M.BY.L.tex + ' = ' + v(M.g.L, 5), st.t ? M.g.L - runOf(p, st.t - 1)[st.t - 1].g.L : null);
    if (type === 'clip') return X.clip(M.kap);
    if (type === 'updG') return X.updG(GATE[kind][L3(lang)][st.gate][0]);
    return X[type] || '';
  }
  const HOW = {
    lstm: tr3({ items: [
      [R`Для каждого $t$ по порядку: четыре суммы от $\mathbf x_t$ и $\mathbf h_{t-1}$, сигмоида у вентилей, tanh у кандидата.`, R`Память $\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t$, состояние $\mathbf h_t = \mathbf o_t \odot \tanh(\mathbf c_t)$.`, R`Ответ, потери и ошибка выхода $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Назад от последнего $t$ к первому: $\frac{\partial L}{\partial \mathbf h_t}$, затем $\frac{\partial L}{\partial \mathbf c_t}$ — по памяти приходит $\frac{\partial L}{\partial \mathbf c_{t+1}} \odot \mathbf f_{t+1}$, — затем ошибки вентилей.`, R`Градиент каждой матрицы — сумма по времени; новый параметр $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`],
      [R`For every $t$ in order: four sums of $\mathbf x_t$ and $\mathbf h_{t-1}$, the sigmoid for the gates, tanh for the candidate.`, R`The memory $\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t$, the state $\mathbf h_t = \mathbf o_t \odot \tanh(\mathbf c_t)$.`, R`The answer, the loss and the output error $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Back from the last $t$ to the first: $\frac{\partial L}{\partial \mathbf h_t}$, then $\frac{\partial L}{\partial \mathbf c_t}$ — along the memory comes $\frac{\partial L}{\partial \mathbf c_{t+1}} \odot \mathbf f_{t+1}$ — then the errors of the gates.`, R`The gradient of every matrix is a sum over time; the new parameter is $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`],
      [R`Har bir $t$ uchun tartib bilan: $\mathbf x_t$ va $\mathbf h_{t-1}$ dan to‘rtta yig‘indi, ventillarda sigmoida, nomzodda tanh.`, R`Xotira $\mathbf c_t = \mathbf f_t \odot \mathbf c_{t-1} + \mathbf i_t \odot \tilde{\mathbf c}_t$, holat $\mathbf h_t = \mathbf o_t \odot \tanh(\mathbf c_t)$.`, R`Javob, yo‘qotish va chiqish xatosi $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Oxirgi $t$ dan birinchisigacha orqaga: $\frac{\partial L}{\partial \mathbf h_t}$, keyin $\frac{\partial L}{\partial \mathbf c_t}$ — xotira bo‘ylab $\frac{\partial L}{\partial \mathbf c_{t+1}} \odot \mathbf f_{t+1}$ keladi, — keyin ventillar xatolari.`, R`Har bir matritsa gradiyenti — vaqt bo‘yicha yig‘indi; yangi parametr $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`]] }),
    gru: tr3({ items: [
      [R`Для каждого $t$ по порядку: вентили $\mathbf z_t$ и $\mathbf r_t$ от $\mathbf x_t$ и $\mathbf h_{t-1}$.`, R`Приглушённое прошлое $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$, из него — кандидат $\tilde{\mathbf h}_t$, затем смесь $\mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$.`, R`Ответ, потери и ошибка выхода $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Назад от последнего $t$ к первому: $\frac{\partial L}{\partial \mathbf h_t}$ — сумма пяти путей, среди них прямой $\frac{\partial L}{\partial \mathbf h_{t+1}} \odot (1 - \mathbf z_{t+1})$, — затем кандидат, сброс и обновление.`, R`Градиент каждой матрицы — сумма по времени; новый параметр $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`],
      [R`For every $t$ in order: the gates $\mathbf z_t$ and $\mathbf r_t$ from $\mathbf x_t$ and $\mathbf h_{t-1}$.`, R`The damped past $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$, from it — the candidate $\tilde{\mathbf h}_t$, then the blend $\mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$.`, R`The answer, the loss and the output error $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Back from the last $t$ to the first: $\frac{\partial L}{\partial \mathbf h_t}$ is a sum of five paths, among them the direct one $\frac{\partial L}{\partial \mathbf h_{t+1}} \odot (1 - \mathbf z_{t+1})$, then the candidate, the reset and the update.`, R`The gradient of every matrix is a sum over time; the new parameter is $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`],
      [R`Har bir $t$ uchun tartib bilan: $\mathbf x_t$ va $\mathbf h_{t-1}$ dan $\mathbf z_t$ va $\mathbf r_t$ ventillar.`, R`Susaytirilgan o‘tmish $\mathbf m_t = \mathbf r_t \odot \mathbf h_{t-1}$, undan — $\tilde{\mathbf h}_t$ nomzod, keyin aralashma $\mathbf h_t = (1 - \mathbf z_t) \odot \mathbf h_{t-1} + \mathbf z_t \odot \tilde{\mathbf h}_t$.`, R`Javob, yo‘qotish va chiqish xatosi $\boldsymbol\delta^{y}_t = \hat{\mathbf y}_t - \mathbf y_t$.`, R`Oxirgi $t$ dan birinchisigacha orqaga: $\frac{\partial L}{\partial \mathbf h_t}$ — besh yo‘l yig‘indisi, ular orasida to‘g‘ri yo‘l $\frac{\partial L}{\partial \mathbf h_{t+1}} \odot (1 - \mathbf z_{t+1})$, — keyin nomzod, tashlash va yangilash.`, R`Har bir matritsa gradiyenti — vaqt bo‘yicha yig‘indi; yangi parametr $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`]] }),
  };
  const HOWT = tr3({ title: ['Как решать', 'How to solve', 'Qanday yechish'], link: ['Обратный проход — в уроке', 'The backward pass — in lesson', 'Teskari o‘tish — darsda'], l: ['потери', 'loss', 'yo‘qotish'] });
  function howto(p, lang) {
    const lg = L3(lang);
    return { title: HOWT[lg].title, items: HOW[p.kind][lg].items.map((x) => tight(fit(x, p[p.kind]))), lesson: '8.3', anchor: 'equations', link: HOWT[lg].link + ' 8.3' };
  }
  const more = { max: () => 3, steps: (p) => p[p.kind].steps, can: (p, U) => numErrors(p.kind, p[p.kind], U).length === 0 };
  function summary(p, lang, K) {
    const kind = p.kind;
    const ok = (p.st && p.st.ok) || {};
    const s = p[kind];
    const d = dims(s);
    const N = names(s);
    const sep = lang === 'en' ? ',\\ ' : ';\\ ';
    const show = (v) => (v.length > 1 ? '(' + v.map((x) => K.ntex(x, lang, 4)).join(sep) + ')' : K.ntex(v[0], lang, 4));
    const cols = (kind === 'lstm' ? ['c'] : []).concat('h');
    const rows = [];
    for (let n = 0; n <= s.steps + more.max(); n++) {
      if (!(ok['loss_' + n] === 1 || ok['loss_' + n] === 2)) continue;
      const M = runOf(p, n)[n];
      rows.push(['$' + n + '$'].concat(cols.map((r) => '$' + show(J(d.nH).map((i) => M.g[r + '.' + d.T + '.' + i])) + '$'), '$' + d.outs.map((t) => show(J(d.nO).map((k) => M.g['yh.' + t + '.' + k]))).join(sep) + '$', '$' + K.ntex(M.g.L, lang, 5) + '$'));
    }
    return { head: ['$n$'].concat(cols.map((r) => '$' + N.vec(r, d.T) + '$'), d.nO > 1 ? R`$\hat{\mathbf y}^{(n)}$` : R`$\hat y^{(n)}$`, HOWT[L3(lang)].l + ' $L^{(n)}$'), rows };
  }

  /* =================================================================================
   * Проверка условия, схема ответа ИИ, регистрация
   * ================================================================================= */
  KINDS.forEach((kind) => {
    const A = MC.nnArch[kind];
    const C = CELL[kind];
    /** Вводная и подсказка подгоняются под размеры задачи. */
    const fitted = (tab, intro) => Object.fromEntries(LG.map((lg) => [lg, Object.fromEntries(Object.entries(tab[kind][lg]).map(([k, v]) => [kind + '.' + k, intro ? (a, b, p) => tight(fit(v, p[kind])) : (p) => tight(fit(v, p[kind]))]))]));
    const tables = { STR: {}, INTRO: fitted(INTRO0, true), HINT: fitted(HINT0), NUDGE, WRONG, FHELP, VERR, CAT_OF };
    LG.forEach((lg, k) => (tables.STR[lg] = { kinds: { [kind]: T[kind][lg].kind }, kindsDesc: { [kind]: T[kind][lg].kindDesc }, [kind]: titles(kind, k) }));
    Object.assign(A, {
      T: T[kind], tables, explain, howto, summary, more, fit, tight, matT, colT, tr3, L3, OUT_NAME, LOSS_NAME, GATE: GATE[kind],
      netFormula: (s) => netFormula(kind, s), gateFormulas: (s) => gateFormulas(kind, s), statement,
      validate(r, p, errors, lang) {
        const sp = readSpec(kind, r[kind]);
        if (!sp) {
          errors.push(VERR[L3(lang)][kind]);
          return;
        }
        numErrors(kind, sp, sp.steps + 1).forEach((e) => errors.push(VV[L3(lang)][e]));
        if (!errors.length) p[kind] = sp;
      },
      /** Ответы модели для сверки: потери до шага и градиент сдвигов кандидата. */
      answers: (D) => [['out', D.it[0].g.L], ['grad', D.it[0].nodes.filter((x) => x.key === 'b' + C.cand).map((x) => D.it[0].bar[x.id])]],
      moreNote: (p, lang) => more3[LG.indexOf(L3(lang))](p[kind].steps),
      calcInfo: () => null,
      schema(K) {
        const v = K.arr(K.nm);
        const M = K.arr(v);
        const en = (e) => ({ type: 'string', enum: e });
        const g = K.obj({ U: M, W: M, b: v });
        return K.obj(Object.assign({ x: M, h0: v }, C.mem ? { c0: v } : {}, {
          gates: K.obj(Object.fromEntries(C.gates.map((q) => [q, g]))), V: M, by: v, out: en(OUTS), loss: en(Object.values(G.PAIR)), mode: en(YMODES), y: M, clip: K.nm, eta: K.nm, steps: { type: 'integer' }, labels: K.obj({ x: K.arr(K.str), y: K.arr(K.str) }),
        }));
      },
    });
  });
  Object.assign(G, { fit, tight, matT, colT, tr3, L3, GATE, GEN_RU, TX: T, W, OUT_NAME, LOSS_NAME, netFormula, gateFormulas, LIM });
})(typeof window !== 'undefined' ? window : globalThis);
