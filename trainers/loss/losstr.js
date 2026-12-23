/* =====================================================================================
 * Тренажёр «Функции потерь» (trainers/loss): экземпляр ядра тренажёров с восемью форматами.
 *
 *   MC.lossTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у остальных тренажёров; форматы — MC.nnArch.grow, reg,
 *   bin, versus, multi, dist, dice, triplet (loss.js, тексты — help.js, steptext.js и texts.js). Здесь — схема ответа ИИ,
 *   системная инструкция и запрос. Данные любой задачи модель присылает в одном поле spec: лишние для формата поля пустые.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.lossTexts;
  const L = MC.loss.LIM;
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const int = { type: 'integer' };
  const arr = (items) => ({ type: 'array', items });
  const one = (...v) => ({ type: 'string', enum: v });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: MC.loss.KINDS }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
      spec: obj({
        // формат задаёт, какие поля нужны; перевод в данные формата — fromAI в loss.js
        f: one('', ...MC.loss.FORMS), loss: one('', ...new Set(MC.loss.REG.concat(MC.loss.BIN))),
        scale: arr(nm), center: arr(nm), shift: nm, h: nm, x: arr(nm), ys: arr(nm), y: int, w: arr(nm), W: arr(arr(nm)), bias: arr(nm), z: nm,
        kappa: nm, tau: nm, omega: arr(nm), alpha: nm, gamma: nm, eps: nm, p: arr(nm), q: arr(nm),
        anchor: arr(nm), positive: arr(nm), negative: arr(nm), margin: nm, classes: arr(str), labels: arr(str), eta: nm, steps: int,
      }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = X.split({ s: [
    [
      'Ты составляешь задачи для тренажёра «Функции потерь» курса «Математика по косточкам». Ученик решает их вручную: считает потери, градиенты, называет сторону, в которую потери растут, и делает шаг обучения. Ответ — только JSON по схеме, без пояснений.',
      'Данные задачи — в объекте spec. Заполняй только поля своего формата, остальные оставь пустыми: [], "", 0.',
      'Числа — удобные для ручного счёта: одна-две цифры после запятой, по модулю не больше ' + L.num + '. eta — темп обучения (0,05–1), steps — число шагов обучения 0–2 (кроме versus и dist).',
      'kind = grow — f: quad — L = a(w − c)² + d; well — L = a(w² − c)² + d (c > 0); quad2 — сумма двух таких квадратов по w₁ и w₂. scale: [a], center: [c], w: [w] (для quad2 — по два числа), shift: d, h — пробный сдвиг от −1 до 1, не ноль (для quad2 — 0). Чередуй веса слева и справа от минимума.',
      'kind = reg — loss: mse, mae, huber, logcosh или quantile; x и ys: 1–4 точки, w: [w], bias: [b]; kappa — для huber, tau (0–1) — для quantile. Ни одна ошибка не должна быть нулевой, а у huber — равной kappa по модулю. Модель ŷ = wx + b, потери — среднее.',
      'kind = bin — loss: bce, mse, wbce, focal, smooth или hinge; x и w: по 1–2 числа, bias: [b], y: 0 или 1; omega: [вес класса «да»] — для wbce, alpha и gamma (1–5) — для focal, eps (до 0,5) — для smooth. Вероятность держи между 0,02 и 0,98.',
      'kind = versus — z от −6 до 6, y: 0 или 1, eta: один нейрон, сравнение MSE и BCE.',
      'kind = multi — x: 1–2 входа, W: строка на вход, число на класс, bias: по числу на класс (2–4 класса), y — номер верного класса с единицы; eps — сглаживание или omega — веса всех классов (не вместе); classes — названия классов или [].',
      'kind = dist — p и q: по 2–4 положительных числа с суммой ровно 1; labels — названия исходов или [].',
      'kind = dice — x: 2–4 пикселя, ys: маска из 0 и 1 (хотя бы одна единица), w: [w], bias: [b], eps (обычно 1).',
      'kind = triplet — anchor, positive, negative: по 2 координаты, margin > 0; labels — три названия или [].',
      'Уровень 1 — один вес или одна точка, steps 0–1. Уровень 2 — несколько точек, веса классов, отрицательный h, steps 1–2. Уровень 3 — focal, сглаживание, well, quad2, Dice, тройки.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом. versus: out — отношение сигналов BCE и MSE по z, grad — [∂L_MSE/∂z, ∂L_BCE/∂z]. dist: out — KL(p‖q), grad — [H(p), CE(p, q)]. Остальные: out — потери L до обновления, grad — производные по параметрам в порядке: веса w (у multi — W по строкам), затем bias; у triplet — координаты anchor, positive, negative.',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста, idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    [
      'You write problems for the “Loss functions” practice page of the course “Math, bone by bone”. The student solves them by hand: computes losses and gradients, names the side towards which the loss grows and makes a training step. Reply with JSON per the schema only, no explanations.',
      'The data of a problem are in the object spec. Fill only the fields of the chosen format and leave the others empty: [], "", 0.',
      'The numbers must be easy by hand: one or two decimals, at most ' + L.num + ' in absolute value. eta — the learning rate (0.05–1), steps — the number of training steps 0–2 (except versus and dist).',
      'kind = grow — f: quad — L = a(w − c)² + d; well — L = a(w² − c)² + d (c > 0); quad2 — the sum of two such squares in w₁ and w₂. scale: [a], center: [c], w: [w] (two numbers each for quad2), shift: d, h — a trial shift from −1 to 1, not zero (0 for quad2). Alternate weights left and right of the minimum.',
      'kind = reg — loss: mse, mae, huber, logcosh or quantile; x and ys: 1–4 points, w: [w], bias: [b]; kappa for huber, tau (0–1) for quantile. No error may be zero, and for huber none may equal kappa in absolute value. The model is ŷ = wx + b, the loss is a mean.',
      'kind = bin — loss: bce, mse, wbce, focal, smooth or hinge; x and w: 1–2 numbers each, bias: [b], y: 0 or 1; omega: [the weight of the class “yes”] for wbce, alpha and gamma (1–5) for focal, eps (below 0.5) for smooth. Keep the probability between 0.02 and 0.98.',
      'kind = versus — z from −6 to 6, y: 0 or 1, eta: one neuron, MSE against BCE.',
      'kind = multi — x: 1–2 inputs, W: a row per input with a number per class, bias: one number per class (2–4 classes), y — the number of the right class from one; eps — smoothing or omega — the weights of all classes (not both); classes — class names or [].',
      'kind = dist — p and q: 2–4 positive numbers each adding up to exactly 1; labels — names of the outcomes or [].',
      'kind = dice — x: 2–4 pixels, ys: a mask of 0 and 1 (at least one 1), w: [w], bias: [b], eps (usually 1).',
      'kind = triplet — anchor, positive, negative: 2 coordinates each, margin > 0; labels — three names or [].',
      'Level 1 — one weight or one point, steps 0–1. Level 2 — several points, class weights, a negative h, steps 1–2. Level 3 — focal, smoothing, well, quad2, Dice, triplets.',
      'answers are your own answers; the trainer checks them against its computation. versus: out — the ratio of the BCE and MSE signals in z, grad — [∂L_MSE/∂z, ∂L_BCE/∂z]. dist: out — KL(p‖q), grad — [H(p), CE(p, q)]. The others: out — the loss L before the update, grad — the derivatives with respect to the parameters in this order: the weights w (for multi — W by rows), then bias; for triplet — the coordinates of anchor, positive, negative.',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context, idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    [
      'Sen «Matematika: mayda detallarigacha» kursining «Yo‘qotish funksiyalari» mashqi uchun masalalar tuzasan. O‘quvchi ularni qo‘lda yechadi: yo‘qotish va gradiyentlarni hisoblaydi, yo‘qotish qaysi tomonga o‘sishini aytadi va o‘qitish qadamini bajaradi. Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'Masala ma’lumotlari — spec obyektida. Faqat o‘z formatingning maydonlarini to‘ldir, qolganlarini bo‘sh qoldir: [], "", 0.',
      'Sonlar qo‘lda hisoblashga qulay bo‘lsin: verguldan keyin bir-ikki raqam, moduli ' + L.num + ' dan oshmasin. eta — o‘qitish tezligi (0,05–1), steps — o‘qitish qadamlari soni 0–2 (versus va dist dan tashqari).',
      'kind = grow — f: quad — L = a(w − c)² + d; well — L = a(w² − c)² + d (c > 0); quad2 — w₁ va w₂ bo‘yicha shunday ikki kvadrat yig‘indisi. scale: [a], center: [c], w: [w] (quad2 da ikkitadan son), shift: d, h — −1 dan 1 gacha sinov siljishi, nol emas (quad2 da 0). Minimumdan chapdagi va o‘ngdagi og‘irliklarni almashtirib tur.',
      'kind = reg — loss: mse, mae, huber, logcosh yoki quantile; x va ys: 1–4 nuqta, w: [w], bias: [b]; kappa — huber uchun, tau (0–1) — quantile uchun. Birorta xato nol bo‘lmasin, huber da esa moduli kappa ga teng bo‘lmasin. Model ŷ = wx + b, yo‘qotish — o‘rtacha.',
      'kind = bin — loss: bce, mse, wbce, focal, smooth yoki hinge; x va w: 1–2 tadan son, bias: [b], y: 0 yoki 1; omega: [«ha» sinfi vazni] — wbce uchun, alpha va gamma (1–5) — focal uchun, eps (0,5 gacha) — smooth uchun. Ehtimollik 0,02 va 0,98 orasida bo‘lsin.',
      'kind = versus — z −6 dan 6 gacha, y: 0 yoki 1, eta: bitta neyron, MSE va BCE ni solishtirish.',
      'kind = multi — x: 1–2 kirish, W: har kirishga satr, har sinfga son, bias: har sinfga bittadan (2–4 sinf), y — to‘g‘ri sinf raqami birdan; eps — silliqlash yoki omega — barcha sinflar vaznlari (birga emas); classes — sinf nomlari yoki [].',
      'kind = dist — p va q: yig‘indisi aniq 1 bo‘lgan 2–4 tadan musbat son; labels — natijalar nomlari yoki [].',
      'kind = dice — x: 2–4 piksel, ys: 0 va 1 dan niqob (kamida bitta 1), w: [w], bias: [b], eps (odatda 1).',
      'kind = triplet — anchor, positive, negative: 2 tadan koordinata, margin > 0; labels — uch nom yoki [].',
      '1-daraja — bitta og‘irlik yoki bitta nuqta, steps 0–1. 2-daraja — bir nechta nuqta, sinf vaznlari, manfiy h, steps 1–2. 3-daraja — focal, silliqlash, well, quad2, Dice, uchliklar.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi. versus: out — z bo‘yicha BCE va MSE signallari nisbati, grad — [∂L_MSE/∂z, ∂L_BCE/∂z]. dist: out — KL(p‖q), grad — [H(p), CE(p, q)]. Qolganlari: out — yangilashdan oldingi L yo‘qotish, grad — parametrlar bo‘yicha hosilalar shu tartibda: w og‘irliklar (multi da W satrlar bo‘yicha), keyin bias; triplet da — anchor, positive, negative koordinatalari.',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst, idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  ] });
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Функции потерь».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Loss functions” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Yo‘qotish funksiyalari» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  const arch = {};
  MC.loss.KINDS.forEach((k) => { arch[k] = MC.nnArch[k]; });

  const pure = MC.bpTrainer.make({
    id: 'loss', kinds: MC.loss.KINDS, arch, tables: X.tables, cats: X.CATS, schema: SCHEMA, system: { ru: SYSTEM.ru.s, en: SYSTEM.en.s, uz: SYSTEM.uz.s }, req: REQ,
    defaultOrder: { level: 1, kinds: ['grow', 'reg', 'bin'], count: 3, wishes: '', custom: null },
    bank: () => MC.lossBank || [],
    shareTag: 'loss', relTol: 0, backupFormat: 'mc-loss-trainer-backup',
  });
  MC.lossTrainer = MC.lossTrainer || {};
  MC.lossTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
