/* =====================================================================================
 * Тренажёр «Нейронная сеть» (trainers/neural-net): экземпляр ядра тренажёров с архитектурами-плагинами.
 *
 *   MC.nnTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у тренажёра «Обратное распространение»
 *   (лента величин, проверка, выражения через имена, подсказки, контрольная, ссылка, печать, копия), только
 *   форматы — архитектуры сетей: пока полносвязная (dense, MC.nnArch.dense). Следующие архитектуры — свои плагины
 *   в MC.nnArch и строка в ARCHS ниже: ядро, интерфейс (app.js) и лист расшифровки (sheet.js) их подхватят.
 *   Здесь — тексты экземпляра, схема ответа ИИ, системная инструкция и запрос.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const ARCHS = ['dense'];
  const arch = {};
  ARCHS.forEach((k) => MC.nnArch && MC.nnArch[k] && (arch[k] = MC.nnArch[k]));
  const D = arch.dense;

  const str = { type: 'string' };
  const nm = { type: 'number' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const K0 = { str, nm, arr, obj };
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: ARCHS },
      level: { type: 'integer', enum: [1, 2, 3] },
      title: str,
      story: str,
      idea: str,
      dense: D.schema(K0),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = {
    ru: [
      'Ты составляешь задачи для тренажёра «Нейронная сеть» курса «Математика по косточкам» (часть VIII «Обратное распространение ошибки», урок 8.3 «Обратное распространение в нейронной сети»). Ответ — только JSON по схеме, без пояснений.',
      'Формат kind = dense — полносвязная сеть. dense.sizes — размеры слоёв [n₀, n₁, …, n_L]: n₀ — число входов, дальше 1–3 слоя по 1–4 нейрона; всего весов не больше 24. dense.acts — по активации на каждый слой (L штук): id (линейная), relu, sig (сигмоида), tanh; у выходного слоя ещё softmax.',
      'dense.loss: mse — L = ½Σ(ŷ − y)² (любой выход, кроме softmax); bce — бинарная перекрёстная энтропия (только выход sig, 0 ≤ y ≤ 1); ce — перекрёстная энтропия (только выход softmax, n_L ≥ 2, y — одна единица и нули).',
      'dense.W — список матриц: W[l] имеет n_{l+1} строк по n_l чисел (строка — нейрон слоя, столбец — вход); dense.b — список векторов по n_{l+1} чисел; dense.x — n₀ чисел, dense.y — n_L чисел; dense.eta — шаг спуска; dense.steps — сколько шагов обучения сделать: 0 (только прямой и обратный проход), 1 или 2.',
      'dense.labels — необязательные подписи входов и выходов (x — по входу, y — по выходу, до 24 символов, например «температура», «8 дек»); без подписей — пустые массивы.',
      'Числа подбирай так, чтобы считать вручную: уровень 1 — сеть 2–2–1 или 1–2–1, линейные или ReLU-слои, целые и простые десятичные (0,5, −1, 2), mse; уровень 2 — сигмоида или tanh в скрытом слое, bce с сигмоидой на выходе, сети 2–3–1, 3–2–1, 2–2–2; уровень 3 — softmax и ce, два скрытых слоя, steps = 2. Входы ReLU не должны быть ровно 0. Шаг η подбирай так, чтобы потери после шага уменьшились.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: out — потери L до шага, grad — градиент по сдвигам первого слоя ∂L/∂b^{[1]} (n₁ чисел).',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста (что за данные, что предсказывает сеть), idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    en: [
      'You write problems for the “Neural network” practice page of the course “Math, bone by bone” (part VIII “Backpropagation”, lesson 8.3 “Backpropagation in a neural network”). Reply with JSON per the schema only, no explanations.',
      'Format kind = dense — a fully connected network. dense.sizes — layer sizes [n₀, n₁, …, n_L]: n₀ is the number of inputs, then 1–3 layers of 1–4 neurons; at most 24 weights in total. dense.acts — one activation per layer (L of them): id (linear), relu, sig (sigmoid), tanh; the output layer may also be softmax.',
      'dense.loss: mse — L = ½Σ(ŷ − y)² (any output except softmax); bce — binary cross-entropy (only a sig output, 0 ≤ y ≤ 1); ce — cross-entropy (only a softmax output, n_L ≥ 2, y is a single one and zeros).',
      'dense.W — a list of matrices: W[l] has n_{l+1} rows of n_l numbers (a row is a neuron of the layer, a column is an input); dense.b — a list of vectors of n_{l+1} numbers; dense.x — n₀ numbers, dense.y — n_L numbers; dense.eta — the descent step; dense.steps — how many training steps: 0 (only the forward and backward pass), 1 or 2.',
      'dense.labels — optional labels of the inputs and outputs (x — one per input, y — one per output, up to 24 characters, e.g. “temperature”, “Dec 8”); without labels — empty arrays.',
      'Choose numbers that can be computed by hand: level 1 — a 2–2–1 or 1–2–1 network, linear or ReLU layers, integers and simple decimals (0.5, −1, 2), mse; level 2 — sigmoid or tanh in the hidden layer, bce with a sigmoid output, 2–3–1, 3–2–1, 2–2–2 networks; level 3 — softmax and ce, two hidden layers, steps = 2. ReLU inputs must not be exactly 0. Choose η so that the loss goes down after the step.',
      'answers are your own answers; the trainer checks them against its computation: out — the loss L before the step, grad — the gradient with respect to the biases of the first layer ∂L/∂b^{[1]} (n₁ numbers).',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context (what the data are, what the network predicts), idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    uz: [
      'Sen «Matematika: mayda detallarigacha» kursining «Neyron tarmoq» mashqi uchun masalalar tuzasan (VIII qism «Xatoni teskari tarqatish», 8.3-dars «Neyron tarmoqda xatoni teskari tarqatish»). Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'kind = dense formati — to‘liq bog‘langan tarmoq. dense.sizes — qatlam o‘lchamlari [n₀, n₁, …, n_L]: n₀ — kirishlar soni, keyin 1–4 neyronli 1–3 qatlam; jami vaznlar 24 tadan oshmasin. dense.acts — har qatlamga bitta aktivatsiya (L ta): id (chiziqli), relu, sig (sigmoida), tanh; chiqish qatlamida softmax ham bo‘lishi mumkin.',
      'dense.loss: mse — L = ½Σ(ŷ − y)² (softmax dan boshqa har qanday chiqish); bce — binar kross-entropiya (faqat sig chiqish, 0 ≤ y ≤ 1); ce — kross-entropiya (faqat softmax chiqish, n_L ≥ 2, y — bitta bir va nollar).',
      'dense.W — matritsalar ro‘yxati: W[l] da n_l tadan n_{l+1} satr (satr — qatlam neyroni, ustun — kirish); dense.b — n_{l+1} tadan sonli vektorlar ro‘yxati; dense.x — n₀ ta son, dense.y — n_L ta son; dense.eta — tushish qadami; dense.steps — nechta o‘qitish qadami: 0 (faqat to‘g‘ri va teskari o‘tish), 1 yoki 2.',
      'dense.labels — kirish va chiqishlarning ixtiyoriy yozuvlari (x — har kirishga, y — har chiqishga, 24 belgigacha, masalan «harorat», «8-dek»); yozuvsiz — bo‘sh massivlar.',
      'Sonlarni qo‘lda hisoblasa bo‘ladigan qilib tanla: 1-daraja — 2–2–1 yoki 1–2–1 tarmoq, chiziqli yoki ReLU qatlamlar, butun va oddiy o‘nli sonlar (0,5, −1, 2), mse; 2-daraja — yashirin qatlamda sigmoida yoki tanh, sigmoida chiqishli bce, 2–3–1, 3–2–1, 2–2–2 tarmoqlar; 3-daraja — softmax va ce, ikkita yashirin qatlam, steps = 2. ReLU kirishlari aynan 0 bo‘lmasin. η ni qadamdan keyin yo‘qotish kamayadigan qilib tanla.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: out — qadamdan oldingi L yo‘qotish, grad — birinchi qatlam siljishlari bo‘yicha gradiyent ∂L/∂b^{[1]} (n₁ ta son).',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst (qanday ma’lumot, tarmoq nimani bashorat qiladi), idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  };
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Нейронная сеть».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Архитектуры: ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Neural network” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Architectures: ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Neyron tarmoq» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Arxitekturalar: ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };

  const T = D.T;
  const MODES_HINT = {
    ru: { guided: 'каждое промежуточное число: разность $\\hat y - y$, производные активации $\\varphi\'(z)$, суммы $(W^{\\mathsf T}\\boldsymbol\\delta)_j$', free: 'только главные числа: $z$, $a$, потери, $\\delta$, градиенты и новые веса' },
    en: { guided: 'every intermediate number: the difference $\\hat y - y$, the activation derivatives $\\varphi\'(z)$, the sums $(W^{\\mathsf T}\\boldsymbol\\delta)_j$', free: 'only the main numbers: $z$, $a$, the loss, $\\delta$, gradients and new weights' },
    uz: { guided: 'har bir oraliq son: $\\hat y - y$ ayirma, aktivatsiya hosilalari $\\varphi\'(z)$, $(W^{\\mathsf T}\\boldsymbol\\delta)_j$ yig‘indilar', free: 'faqat asosiy sonlar: $z$, $a$, yo‘qotish, $\\delta$, gradiyentlar va yangi vaznlar' },
  };
  const tables = { STR: {} };
  ['ru', 'en', 'uz'].forEach((lg) => {
    tables.STR[lg] = { title: T[lg].title, summary: T[lg].summary, levels: T[lg].levels, modesHint: MODES_HINT[lg] };
  });

  const pure = MC.bpTrainer.make({
    id: 'neural-net',
    kinds: ARCHS,
    arch,
    tables,
    schema: SCHEMA,
    system: SYSTEM,
    req: REQ,
    defaultOrder: { level: 1, kinds: ['dense'], count: 3, wishes: '', custom: null },
    bank: () => MC.nnBank || [],
    shareTag: 'nn', relTol: 0,
    backupFormat: 'mc-nn-trainer-backup',
  });
  pure.ARCHS = ARCHS;
  MC.nnTrainer = MC.nnTrainer || {};
  MC.nnTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
