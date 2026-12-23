/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» (trainers/rnn): экземпляр ядра тренажёров с тремя ячейками.
 *
 *   MC.rnnTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у тренажёров «Обратное распространение»,
 *   «Нейронная сеть» и «Свёрточная сеть»; форматы: rnn — простая ячейка (rnn.js, texts.js, sheet.js), lstm и gru —
 *   ячейки с вентилями (gated.js, gtexts.js, gsheet.js). Здесь — схема ответа ИИ, системная инструкция и запрос.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = MC.nnArch.rnn;
  const ARCHS = ['rnn', 'lstm', 'gru'];

  const str = { type: 'string' };
  const nm = { type: 'number' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  /** Условие — под ключом с именем формата: у каждой ячейки своя схема. */
  const problem = (k) => obj({
    kind: { type: 'string', enum: [k] }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
    [k]: MC.nnArch[k].schema({ str, nm, arr, obj }),
    answers: obj({ out: nm, grad: arr(nm) }),
  });
  const SCHEMA = obj({ problems: arr({ anyOf: ARCHS.map(problem) }) });

  const SYSTEM = {
    ru: [
      'Ты составляешь задачи для тренажёра «Рекуррентная сеть» курса «Математика по косточкам» (часть VIII «Обратное распространение ошибки», урок 8.3). Ответ — только JSON по схеме, без пояснений.',
      'Формат kind = rnn — рекуррентная сеть Элмана: z_t = U x_t + W h_{t−1} + b, h_t = φ(z_t), o_t = V h_t + c. Одни и те же U, W, b, V, c на каждом шаге времени.',
      'rnn.x — последовательность: T строк (2–4 шага времени) по n_in чисел (1–3). rnn.h0 — начальное состояние, n_h чисел (1–3), обычно нули. rnn.U — матрица n_h × n_in, rnn.W — n_h × n_h, rnn.b — n_h чисел, rnn.V — n_out × n_h (n_out = 1–3), rnn.c — n_out чисел. Всего параметров (U, W, b, V, c) не больше 24.',
      'rnn.act — активация состояния: tanh, sig (сигмоида) или relu. rnn.out — id (линейный), sig или softmax; rnn.loss: mse — ½Σ(ŷ − y)² (выход id или sig); bce — только sig, 0 ≤ y ≤ 1; ce — только softmax, n_out ≥ 2, y — одна единица и нули.',
      'rnn.mode — last (ответ один, после последнего шага; rnn.y — одна строка из n_out чисел) или all (ответ на каждом шаге; rnn.y — T строк, потери шагов складываются).',
      'rnn.clip — порог обрезки градиента по общей норме, 0 — без обрезки. rnn.eta — шаг спуска, rnn.steps — 0 (только прямой и обратный проход), 1 или 2. rnn.labels.x — необязательные подписи шагов времени (слова, дни), rnn.labels.y — подписи выходов; без подписей — пустые массивы.',
      'Числа подбирай удобные для ручного счёта: входы и веса — с одним-двумя знаками после запятой, по модулю не больше 2; |z| не больше 3, чтобы tanh и сигмоида не насыщались. Уровень 1 — n_h = 1, T = 2–3, tanh или relu, last, id и mse; уровень 2 — n_h = 2 или all, bce, ненулевое h0; уровень 3 — one-hot входы, softmax и ce, T = 4 или n_h = 3, clip > 0, steps = 2.',
      'Входы ReLU не должны быть ровно 0. Шаг η подбирай так, чтобы потери после шага уменьшились.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: out — потери L до шага, grad — градиенты по сдвигам ячейки ∂L/∂b (n_h чисел, до обрезки).',
      'Кроме простой ячейки есть форматы kind = lstm и kind = gru; условие задачи — в поле с именем формата (rnn, lstm или gru). Общие поля: x, h0, V (n_out × n_h), by — сдвиг выхода, y, out, loss, mode, clip, eta, steps, labels — как у rnn, но пары только id + mse, sig + bce, softmax + ce; n_h = 1–2, параметров не больше 60.',
      'lstm.gates — f (забывание), i (вход), o (выход), c (кандидат), у каждого U (n_h × n_in), W (n_h × n_h), b (n_h чисел); есть ещё lstm.c0 — начальная память. f, i, o = σ(U x_t + W h_{t−1} + b), c̃ = tanh(…), c_t = f⊙c_{t−1} + i⊙c̃, h_t = o⊙tanh(c_t).',
      'gru.gates — z (обновление), r (сброс), h (кандидат). z, r = σ(U x_t + W h_{t−1} + b), h̃ = tanh(U x_t + W (r⊙h_{t−1}) + b), h_t = (1 − z)⊙h_{t−1} + z⊙h̃: здесь z — доля нового.',
      'Уровни lstm и gru: 1 — n_in = n_h = 1, T = 2–3, last, id и mse; 2 — sig и bce, all или ненулевое начальное состояние, либо n_h = 2 при steps = 0; 3 — softmax и ce, clip > 0, T = 4 или steps = 2. Суммы вентилей по модулю не больше 5. Сдвиг вентиля забывания обычно 1.',
      'answers.grad у lstm и gru — градиенты по сдвигам кандидата: ∂L/∂b вентиля c у lstm и h у gru.',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста (что за последовательность), idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    en: [
      'You write problems for the “Recurrent network” practice page of the course “Math, bone by bone” (part VIII “Backpropagation”, lesson 8.3). Reply with JSON per the schema only, no explanations.',
      'Format kind = rnn — an Elman recurrent network: z_t = U x_t + W h_{t−1} + b, h_t = φ(z_t), o_t = V h_t + c. The same U, W, b, V, c at every time step.',
      'rnn.x — the sequence: T rows (2–4 time steps) of n_in numbers (1–3). rnn.h0 — the initial state, n_h numbers (1–3), usually zeros. rnn.U — an n_h × n_in matrix, rnn.W — n_h × n_h, rnn.b — n_h numbers, rnn.V — n_out × n_h (n_out = 1–3), rnn.c — n_out numbers. At most 24 parameters (U, W, b, V, c) in total.',
      'rnn.act — the activation of the state: tanh, sig (sigmoid) or relu. rnn.out — id (linear), sig or softmax; rnn.loss: mse — ½Σ(ŷ − y)² (id or sig output); bce — only sig, 0 ≤ y ≤ 1; ce — only softmax, n_out ≥ 2, y is a single one and zeros.',
      'rnn.mode — last (one answer after the last step; rnn.y is one row of n_out numbers) or all (an answer at every step; rnn.y has T rows, the losses of the steps add up).',
      'rnn.clip — the threshold of gradient clipping by the global norm, 0 — no clipping. rnn.eta — the descent step, rnn.steps — 0 (only the forward and backward pass), 1 or 2. rnn.labels.x — optional labels of the time steps (words, days), rnn.labels.y — labels of the outputs; without labels — empty arrays.',
      'Choose numbers that are easy to compute by hand: inputs and weights with one or two decimals, at most 2 in absolute value; |z| at most 3 so that tanh and the sigmoid do not saturate. Level 1 — n_h = 1, T = 2–3, tanh or relu, last, id and mse; level 2 — n_h = 2 or all, bce, a non-zero h0; level 3 — one-hot inputs, softmax and ce, T = 4 or n_h = 3, clip > 0, steps = 2.',
      'ReLU inputs must not be exactly 0. Choose η so that the loss goes down after the step.',
      'answers are your own answers; the trainer checks them against its computation: out — the loss L before the step, grad — the gradients of the cell biases ∂L/∂b (n_h numbers, before clipping).',
      'Besides the simple cell there are the formats kind = lstm and kind = gru; the data of a problem go into the field named after the format (rnn, lstm or gru). Shared fields: x, h0, V (n_out × n_h), by — the output bias, y, out, loss, mode, clip, eta, steps, labels — as in rnn, but the pairs are only id + mse, sig + bce, softmax + ce; n_h = 1–2, at most 60 parameters.',
      'lstm.gates — f (forget), i (input), o (output), c (candidate), each with U (n_h × n_in), W (n_h × n_h), b (n_h numbers); there is also lstm.c0 — the initial memory. f, i, o = σ(U x_t + W h_{t−1} + b), c̃ = tanh(…), c_t = f⊙c_{t−1} + i⊙c̃, h_t = o⊙tanh(c_t).',
      'gru.gates — z (update), r (reset), h (candidate). z, r = σ(U x_t + W h_{t−1} + b), h̃ = tanh(U x_t + W (r⊙h_{t−1}) + b), h_t = (1 − z)⊙h_{t−1} + z⊙h̃: here z is the share of the new.',
      'Levels of lstm and gru: 1 — n_in = n_h = 1, T = 2–3, last, id and mse; 2 — sig and bce, all or a non-zero initial state, or n_h = 2 with steps = 0; 3 — softmax and ce, clip > 0, T = 4 or steps = 2. The sums of the gates are at most 5 in absolute value. The bias of the forget gate is usually 1.',
      'answers.grad for lstm and gru — the gradients of the candidate’s biases: ∂L/∂b of c in lstm and of h in gru.',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context (what the sequence is), idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    uz: [
      'Sen «Matematika: mayda detallarigacha» kursining «Rekurrent tarmoq» mashqi uchun masalalar tuzasan (VIII qism «Xatoni teskari tarqatish», 8.3-dars). Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'kind = rnn formati — Elman rekurrent tarmog‘i: z_t = U x_t + W h_{t−1} + b, h_t = φ(z_t), o_t = V h_t + c. Har vaqt qadamida bir xil U, W, b, V, c.',
      'rnn.x — ketma-ketlik: n_in tadan (1–3) sonli T satr (2–4 vaqt qadami). rnn.h0 — boshlang‘ich holat, n_h ta son (1–3), odatda nollar. rnn.U — n_h × n_in matritsa, rnn.W — n_h × n_h, rnn.b — n_h ta son, rnn.V — n_out × n_h (n_out = 1–3), rnn.c — n_out ta son. Parametrlar (U, W, b, V, c) jami 24 tadan oshmasin.',
      'rnn.act — holat aktivatsiyasi: tanh, sig (sigmoida) yoki relu. rnn.out — id (chiziqli), sig yoki softmax; rnn.loss: mse — ½Σ(ŷ − y)² (id yoki sig chiqish); bce — faqat sig, 0 ≤ y ≤ 1; ce — faqat softmax, n_out ≥ 2, y — bitta bir va nollar.',
      'rnn.mode — last (oxirgi qadamdan keyin bitta javob; rnn.y — n_out sondan bitta satr) yoki all (har qadamda javob; rnn.y — T satr, qadamlar yo‘qotishlari qo‘shiladi).',
      'rnn.clip — gradiyentni umumiy norma bo‘yicha qirqish chegarasi, 0 — qirqishsiz. rnn.eta — tushish qadami, rnn.steps — 0 (faqat to‘g‘ri va teskari o‘tish), 1 yoki 2. rnn.labels.x — vaqt qadamlarining ixtiyoriy yozuvlari (so‘zlar, kunlar), rnn.labels.y — chiqishlar yozuvlari; yozuvsiz — bo‘sh massivlar.',
      'Qo‘lda hisoblashga qulay sonlar tanla: kirishlar va vaznlar — verguldan keyin bir-ikki raqamli, moduli 2 dan oshmasin; tanh va sigmoida to‘yinmasligi uchun |z| 3 dan oshmasin. 1-daraja — n_h = 1, T = 2–3, tanh yoki relu, last, id va mse; 2-daraja — n_h = 2 yoki all, bce, noldan farqli h0; 3-daraja — one-hot kirishlar, softmax va ce, T = 4 yoki n_h = 3, clip > 0, steps = 2.',
      'ReLU kirishlari aynan 0 bo‘lmasin. η ni qadamdan keyin yo‘qotish kamayadigan qilib tanla.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: out — qadamdan oldingi L yo‘qotish, grad — yacheyka siljishlari bo‘yicha gradiyentlar ∂L/∂b (n_h ta son, qirqishgacha).',
      'Oddiy yacheykadan tashqari kind = lstm va kind = gru formatlari bor; masala sharti format nomli maydonda (rnn, lstm yoki gru). Umumiy maydonlar: x, h0, V (n_out × n_h), by — chiqish siljishi, y, out, loss, mode, clip, eta, steps, labels — rnn dagidek, lekin juftlar faqat id + mse, sig + bce, softmax + ce; n_h = 1–2, parametrlar 60 tadan oshmasin.',
      'lstm.gates — f (unutish), i (kirish), o (chiqish), c (nomzod), har birida U (n_h × n_in), W (n_h × n_h), b (n_h ta son); yana lstm.c0 — boshlang‘ich xotira. f, i, o = σ(U x_t + W h_{t−1} + b), c̃ = tanh(…), c_t = f⊙c_{t−1} + i⊙c̃, h_t = o⊙tanh(c_t).',
      'gru.gates — z (yangilash), r (tashlash), h (nomzod). z, r = σ(U x_t + W h_{t−1} + b), h̃ = tanh(U x_t + W (r⊙h_{t−1}) + b), h_t = (1 − z)⊙h_{t−1} + z⊙h̃: bu yerda z — yangining ulushi.',
      'lstm va gru darajalari: 1 — n_in = n_h = 1, T = 2–3, last, id va mse; 2 — sig va bce, all yoki noldan farqli boshlang‘ich holat, yoxud steps = 0 da n_h = 2; 3 — softmax va ce, clip > 0, T = 4 yoki steps = 2. Ventil yig‘indilari moduli 5 dan oshmasin. Unutish ventilining siljishi odatda 1.',
      'lstm va gru da answers.grad — nomzod siljishlari bo‘yicha gradiyentlar: lstm da c, gru da h ning ∂L/∂b si.',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst (qanday ketma-ketlik), idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  };
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Рекуррентная сеть».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Архитектуры: ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Recurrent network” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Architectures: ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Rekurrent tarmoq» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Arxitekturalar: ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  /** Название, описание и уровни страницы — общие для трёх ячеек. */
  const T = {
    ru: { title: A.T.ru.title, summary: 'Тренажёр: рекуррентные сети по косточкам — простая ячейка, LSTM и GRU: вентили, память, скрытое состояние, выход и потери, обратное распространение во времени (BPTT), обрезка градиента и шаг обучения; каждое число расшифровано.' },
    en: { title: A.T.en.title, summary: 'Practice: recurrent networks bone by bone — the simple cell, LSTM and GRU: gates, memory, the hidden state, the output and the loss, backpropagation through time (BPTT), gradient clipping and a training step; every number decoded.' },
    uz: { title: A.T.uz.title, summary: 'Mashq: rekurrent tarmoqlar mayda detallarigacha — oddiy yacheyka, LSTM va GRU: ventillar, xotira, yashirin holat, chiqish va yo‘qotish, vaqt bo‘ylab teskari tarqalish (BPTT), gradiyentni qirqish va o‘qitish qadami; har bir son ochib beriladi.' },
  };
  const MODES_HINT = {
    ru: { guided: 'каждое промежуточное число: сумма $z_t$, разность $\\hat y - y$, градиент по состоянию $\\frac{\\partial L}{\\partial h_t}$, производная $\\varphi\'(z_t)$; у LSTM и GRU — суммы вентилей $a_t$ и градиенты самих вентилей', free: 'только главные числа: вентили, память, состояния $h_t$, ответы, потери, $\\delta_t$, градиенты и новые параметры' },
    en: { guided: 'every intermediate number: the sum $z_t$, the difference $\\hat y - y$, the gradient of the state $\\frac{\\partial L}{\\partial h_t}$, the derivative $\\varphi\'(z_t)$; for LSTM and GRU — the sums of the gates $a_t$ and the gradients of the gates themselves', free: 'only the main numbers: the gates, the memory, the states $h_t$, the answers, the loss, $\\delta_t$, gradients and new parameters' },
    uz: { guided: 'har bir oraliq son: $z_t$ yig‘indi, $\\hat y - y$ ayirma, holat bo‘yicha gradiyent $\\frac{\\partial L}{\\partial h_t}$, $\\varphi\'(z_t)$ hosila; LSTM va GRU da — ventillarning $a_t$ yig‘indilari va ventillarning o‘z gradiyentlari', free: 'faqat asosiy sonlar: ventillar, xotira, $h_t$ holatlar, javoblar, yo‘qotish, $\\delta_t$, gradiyentlar va yangi parametrlar' },
  };
  const tables = { STR: {} };
  ['ru', 'en', 'uz'].forEach((lg) => (tables.STR[lg] = { title: T[lg].title, summary: T[lg].summary, levels: A.T[lg].levels, modesHint: MODES_HINT[lg] }));

  const pure = MC.bpTrainer.make({
    id: 'rnn', kinds: ARCHS, arch: Object.fromEntries(ARCHS.map((k) => [k, MC.nnArch[k]])), tables, schema: SCHEMA, system: SYSTEM, req: REQ,
    defaultOrder: { level: 1, kinds: ['rnn'], count: 3, wishes: '', custom: null },
    bank: () => MC.rnnBank || [],
    shareTag: 'rnn', relTol: 0, backupFormat: 'mc-rnn-trainer-backup',
  });
  pure.ARCHS = ARCHS;
  MC.rnnTrainer = MC.rnnTrainer || {};
  MC.rnnTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
