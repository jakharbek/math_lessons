/* =====================================================================================
 * Тренажёр «Свёрточная сеть» (trainers/cnn): экземпляр ядра тренажёров с архитектурой CNN.
 *
 *   MC.cnnTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у тренажёров «Обратное распространение» и
 *   «Нейронная сеть» (лента величин, проверка, выражения через имена, подсказки, контрольная, ссылка, печать,
 *   копия); формат один — kind = cnn (MC.nnArch.cnn, trainers/cnn/cnn.js). Здесь — тексты экземпляра, схема
 *   ответа ИИ, системная инструкция и запрос.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = MC.nnArch.cnn;
  const ARCHS = ['cnn'];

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
      cnn: A.schema(K0),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = {
    ru: [
      'Ты составляешь задачи для тренажёра «Свёрточная сеть» курса «Математика по косточкам» (часть VIII «Обратное распространение ошибки», урок 8.3). Ответ — только JSON по схеме, без пояснений.',
      'Формат kind = cnn — свёрточная сеть: вход → свёрточный слой → активация → пулинг (или нет) → выпрямление → выходной слой → потери.',
      'cnn.x — вход: список каналов (1 или 2), канал — матрица H×W, 3 ≤ H, W ≤ 6. cnn.K — ядра: список фильтров (1 или 2), фильтр — список ядер по каналам (столько же, сколько каналов), ядро — квадратная матрица k×k, k = 2 или 3. cnn.b — сдвиг каждого фильтра.',
      'cnn.stride — шаг свёртки 1 или 2, cnn.pad — нулевой отступ 0 или 1. Свёртка — взаимная корреляция, как в библиотеках: z_{ij} = Σ_c Σ_{u,v} k_{c,uv}·x_{c, s(i−1)+u−p, s(j−1)+v−p} + b, ядро не переворачивают. Размер карты: (H + 2p − k)/s + 1 (с округлением вниз).',
      'cnn.act — активация свёрточного слоя: relu, sig (сигмоида), tanh. cnn.pool — none, max или avg (окно 2×2), cnn.pstride — шаг пулинга 1 или 2. Всего клеток карт Z (фильтры × высота × ширина) не больше 16, весов ядер не больше 18; при пулинге карта не меньше 2×2.',
      'Выпрямление — по строкам, карта за картой: длина h не больше 8. cnn.W — матрица выходного слоя: n_out строк (1–3) по длине h чисел; cnn.c — n_out сдвигов. cnn.out — id (линейный), sig или softmax; cnn.loss: mse — L = ½Σ(ŷ − y)² (выход id или sig); bce — только выход sig, 0 ≤ y ≤ 1; ce — только softmax, n_out ≥ 2, y — одна единица и нули. cnn.y — n_out чисел.',
      'cnn.eta — шаг спуска; cnn.steps — 0 (только прямой и обратный проход), 1 или 2; cnn.gx — нужен ли градиент по входу ∂L/∂X (только если клеток входа не больше 16). cnn.labels.y — необязательные подписи выходов (до 24 символов, например «вертикаль», «крестик»); без подписей — пустой массив.',
      'Числа подбирай так, чтобы считать вручную: входы — 0, 1, 2 (картинка: полоса, угол, крестик), ядра — −1, 0, 1, 0,5 (детекторы краёв, диагоналей). Уровень 1 — один канал, один фильтр 2×2, шаг 1, ReLU, без пулинга или max, выход id и mse; уровень 2 — ядро 3×3 или шаг 2, отступ, avg-пулинг, сигмоида, bce, два фильтра; уровень 3 — два канала или два фильтра с max-пулингом, softmax и ce, gx = true, steps = 2.',
      'Входы ReLU не должны быть ровно 0, в окне max-пулинга не должно быть двух одинаковых максимумов. Шаг η подбирай так, чтобы потери после шага уменьшились.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: out — потери L до шага, grad — градиенты по сдвигам фильтров ∂L/∂b_f (по числу фильтров).',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста (что за картинка, что ищет фильтр), idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    en: [
      'You write problems for the “Convolutional network” practice page of the course “Math, bone by bone” (part VIII “Backpropagation”, lesson 8.3). Reply with JSON per the schema only, no explanations.',
      'Format kind = cnn — a convolutional network: input → convolutional layer → activation → pooling (or none) → flattening → output layer → loss.',
      'cnn.x — the input: a list of channels (1 or 2), a channel is an H×W matrix, 3 ≤ H, W ≤ 6. cnn.K — the kernels: a list of filters (1 or 2), a filter is a list of kernels per channel (as many as channels), a kernel is a square k×k matrix, k = 2 or 3. cnn.b — the bias of each filter.',
      'cnn.stride — the convolution stride 1 or 2, cnn.pad — zero padding 0 or 1. The convolution is cross-correlation, as in libraries: z_{ij} = Σ_c Σ_{u,v} k_{c,uv}·x_{c, s(i−1)+u−p, s(j−1)+v−p} + b, the kernel is not flipped. Map size: (H + 2p − k)/s + 1 (rounded down).',
      'cnn.act — the activation of the convolutional layer: relu, sig (sigmoid), tanh. cnn.pool — none, max or avg (a 2×2 window), cnn.pstride — the pooling stride 1 or 2. In total at most 16 cells of the maps Z (filters × height × width) and at most 18 kernel weights; with pooling the map is at least 2×2.',
      'Flattening goes row by row, map after map: the length of h is at most 8. cnn.W — the output layer matrix: n_out rows (1–3) of len(h) numbers; cnn.c — n_out biases. cnn.out — id (linear), sig or softmax; cnn.loss: mse — L = ½Σ(ŷ − y)² (id or sig output); bce — only a sig output, 0 ≤ y ≤ 1; ce — only softmax, n_out ≥ 2, y is a single one and zeros. cnn.y — n_out numbers.',
      'cnn.eta — the descent step; cnn.steps — 0 (only the forward and backward pass), 1 or 2; cnn.gx — whether the input gradient ∂L/∂X is asked (only if the input has at most 16 cells). cnn.labels.y — optional labels of the outputs (up to 24 characters, e.g. “vertical”, “cross”); without labels — an empty array.',
      'Choose numbers that can be computed by hand: inputs 0, 1, 2 (a picture: a stripe, a corner, a cross), kernels −1, 0, 1, 0.5 (edge or diagonal detectors). Level 1 — one channel, one 2×2 filter, stride 1, ReLU, no pooling or max, id output and mse; level 2 — a 3×3 kernel or stride 2, padding, avg pooling, sigmoid, bce, two filters; level 3 — two channels or two filters with max pooling, softmax and ce, gx = true, steps = 2.',
      'ReLU inputs must not be exactly 0, and a max-pooling window must not have two equal maxima. Choose η so that the loss goes down after the step.',
      'answers are your own answers; the trainer checks them against its computation: out — the loss L before the step, grad — the gradients with respect to the filter biases ∂L/∂b_f (one per filter).',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context (what the picture is, what the filter looks for), idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    uz: [
      'Sen «Matematika: mayda detallarigacha» kursining «Svyortkali tarmoq» mashqi uchun masalalar tuzasan (VIII qism «Xatoni teskari tarqatish», 8.3-dars). Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'kind = cnn formati — svyortkali tarmoq: kirish → svyortka qatlami → aktivatsiya → puling (yoki yo‘q) → tekislash → chiqish qatlami → yo‘qotish.',
      'cnn.x — kirish: kanallar ro‘yxati (1 yoki 2), kanal — H×W matritsa, 3 ≤ H, W ≤ 6. cnn.K — yadrolar: filtrlar ro‘yxati (1 yoki 2), filtr — kanallar bo‘yicha yadrolar ro‘yxati (kanallar soncha), yadro — k×k kvadrat matritsa, k = 2 yoki 3. cnn.b — har filtr siljishi.',
      'cnn.stride — svyortka qadami 1 yoki 2, cnn.pad — nol bilan chekka to‘ldirish 0 yoki 1. Svyortka — kutubxonalardagidek o‘zaro korrelyatsiya: z_{ij} = Σ_c Σ_{u,v} k_{c,uv}·x_{c, s(i−1)+u−p, s(j−1)+v−p} + b, yadro aylantirilmaydi. Xarita o‘lchami: (H + 2p − k)/s + 1 (pastga yaxlitlab).',
      'cnn.act — svyortka qatlami aktivatsiyasi: relu, sig (sigmoida), tanh. cnn.pool — none, max yoki avg (2×2 oyna), cnn.pstride — puling qadami 1 yoki 2. Z xaritalar kataklari (filtrlar × balandlik × kenglik) jami 16 tadan, yadro vaznlari 18 tadan oshmasin; pulingda xarita kamida 2×2.',
      'Tekislash — satrma-satr, xarita ketidan xarita: h uzunligi 8 dan oshmaydi. cnn.W — chiqish qatlami matritsasi: n_out satr (1–3), har birida len(h) ta son; cnn.c — n_out siljish. cnn.out — id (chiziqli), sig yoki softmax; cnn.loss: mse — L = ½Σ(ŷ − y)² (id yoki sig chiqish); bce — faqat sig chiqish, 0 ≤ y ≤ 1; ce — faqat softmax, n_out ≥ 2, y — bitta bir va nollar. cnn.y — n_out ta son.',
      'cnn.eta — tushish qadami; cnn.steps — 0 (faqat to‘g‘ri va teskari o‘tish), 1 yoki 2; cnn.gx — kirish bo‘yicha gradiyent ∂L/∂X kerakmi (faqat kirish kataklari 16 tadan oshmasa). cnn.labels.y — chiqishlarning ixtiyoriy yozuvlari (24 belgigacha, masalan «vertikal», «xoch»); yozuvsiz — bo‘sh massiv.',
      'Sonlarni qo‘lda hisoblasa bo‘ladigan qilib tanla: kirishlar — 0, 1, 2 (rasm: chiziq, burchak, xoch), yadrolar — −1, 0, 1, 0,5 (chegara, diagonal detektorlari). 1-daraja — bitta kanal, bitta 2×2 filtr, qadam 1, ReLU, pulingsiz yoki max, id chiqish va mse; 2-daraja — 3×3 yadro yoki qadam 2, chekka to‘ldirish, avg-puling, sigmoida, bce, ikki filtr; 3-daraja — ikki kanal yoki max-pulingli ikki filtr, softmax va ce, gx = true, steps = 2.',
      'ReLU kirishlari aynan 0 bo‘lmasin, max-puling oynasida ikkita teng maksimum bo‘lmasin. η ni qadamdan keyin yo‘qotish kamayadigan qilib tanla.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: out — qadamdan oldingi L yo‘qotish, grad — filtr siljishlari bo‘yicha gradiyentlar ∂L/∂b_f (filtrlar soncha).',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst (qanday rasm, filtr nimani qidiradi), idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  };
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Свёрточная сеть».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Архитектуры: ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Convolutional network” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Architectures: ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Svyortkali tarmoq» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Arxitekturalar: ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };

  const T = A.T;
  const MODES_HINT = {
    ru: { guided: 'каждое промежуточное число: элементы вектора $\\mathbf h$, разность $\\hat y - y$, производные активации $\\varphi\'(z)$ в каждой клетке', free: 'только главные числа: карты $Z$, $A$, $P$, выход, потери, $\\delta$, градиенты и новые параметры' },
    en: { guided: 'every intermediate number: the entries of $\\mathbf h$, the difference $\\hat y - y$, the activation derivatives $\\varphi\'(z)$ in every cell', free: 'only the main numbers: the maps $Z$, $A$, $P$, the output, the loss, $\\delta$, gradients and new parameters' },
    uz: { guided: 'har bir oraliq son: $\\mathbf h$ elementlari, $\\hat y - y$ ayirma, har katakdagi aktivatsiya hosilalari $\\varphi\'(z)$', free: 'faqat asosiy sonlar: $Z$, $A$, $P$ xaritalar, chiqish, yo‘qotish, $\\delta$, gradiyentlar va yangi parametrlar' },
  };
  const tables = { STR: {} };
  ['ru', 'en', 'uz'].forEach((lg) => {
    tables.STR[lg] = { title: T[lg].title, summary: T[lg].summary, levels: T[lg].levels, modesHint: MODES_HINT[lg] };
  });

  const pure = MC.bpTrainer.make({
    id: 'cnn',
    kinds: ARCHS,
    arch: { cnn: A },
    tables,
    schema: SCHEMA,
    system: SYSTEM,
    req: REQ,
    defaultOrder: { level: 1, kinds: ['cnn'], count: 3, wishes: '', custom: null },
    bank: () => MC.cnnBank || [],
    shareTag: 'cnn', relTol: 0,
    backupFormat: 'mc-cnn-trainer-backup',
  });
  pure.ARCHS = ARCHS;
  MC.cnnTrainer = MC.cnnTrainer || {};
  MC.cnnTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
