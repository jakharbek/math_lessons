/* =====================================================================================
 * Тренажёр «Трансформер» (trainers/transformer): экземпляр ядра тренажёров с архитектурой Transformer.
 *
 *   MC.transformerTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у тренажёров «Обратное распространение»,
 *   «Нейронная сеть», «Свёрточная сеть» и «Рекуррентная сеть»; формат один — kind = transformer (MC.nnArch.transformer:
 *   tf.js — движок и лента, help.js и texts.js — тексты, sheet.js — расшифровка). Здесь — схема ответа ИИ, системная
 *   инструкция и запрос.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = MC.nnArch.transformer;
  const ARCHS = ['transformer'];

  const str = { type: 'string' };
  const nm = { type: 'number' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: ARCHS }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
      transformer: A.schema({ str, nm, arr, obj }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = {
    ru: [
      'Ты составляешь задачи для тренажёра «Трансформер» курса «Математика по косточкам» (часть VIII «Обратное распространение ошибки», урок 8.3). Ответ — только JSON по схеме, без пояснений.',
      'Формат kind = transformer — один блок трансформера, строки матриц — позиции: Q = X W^Q, K = X W^K, V = X W^V, S = QKᵀ/√d_k, α = softmax(S) по строкам, H = αV; дальше по желанию W^O, остаточная связь, нормализация, FFN; выход o = r W^U + b^U.',
      'transformer.x — T строк (2–4 токена) по d чисел (d до 4). transformer.pos — векторы позиций того же размера или пустой массив. transformer.mem — пустой массив (самовнимание) или 1–4 строки памяти кодировщика (перекрёстное внимание: ключи и значения считаются от неё).',
      'transformer.mask — none или causal (позиция видит себя и прошлое; с mem — только none). transformer.heads — 1 или 2 головы, у каждой Q, K, V размера d × d_k, d_k до 3 (в перекрёстном внимании K и V — ширина mem × d_k). transformer.O — матрица (головы·d_k) × D или пустой массив.',
      'transformer.res — остаточные связи (нужно, чтобы ширина выхода внимания равнялась d). transformer.norm — none, ln (LayerNorm, не меньше 3 чисел в строке) или rms (RMSNorm, не меньше 2); без γ, β и ε. transformer.place — post (после суммы) или pre (перед подслоем).',
      'transformer.ffn — W1 (D × f), b1 (f), W2 (f × D), b2 (D), act: relu, gelu (по формуле z·σ(1,702z)) или silu; f до 3. Без FFN — пустые массивы и act = relu.',
      'transformer.U — матрица D × n_out (n_out до 3), transformer.bU — n_out чисел. Пары выхода и потерь: id и mse (½Σ(ŷ − y)²), sig и bce (0 ≤ y ≤ 1), softmax и ce (n_out ≥ 2, y — одна единица и нули).',
      'transformer.read — last (ответ с последней позиции), mean (со среднего по позициям) — тогда y одна строка; all (ответ на каждой позиции) — y из T строк, потери складываются. transformer.eta — шаг спуска, transformer.steps — 0, 1 или 2. transformer.labels.x, y, m — необязательные подписи токенов, выходов и строк памяти; без подписей — пустые массивы.',
      'Всего параметров не больше 60. Числа удобные для ручного счёта: с одним-двумя знаками после запятой, по модулю не больше 2; оценки s по модулю не больше 3. Уровень 1 — одна голова, T = 2–3, d_k = 1–2, last, id или sig; уровень 2 — две головы с O, causal и all, позиции, остаточная связь, перекрёстное внимание; уровень 3 — целый блок с нормализацией и FFN, softmax, steps = 2.',
      'Суммы z перед ReLU не должны быть ровно 0, а числа строки перед нормализацией — одинаковыми. Шаг η подбирай так, чтобы потери после шага уменьшились.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: out — потери L до шага, grad — градиенты по сдвигам выхода ∂L/∂b^U (n_out чисел).',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста (что за токены), idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    en: [
      'You write problems for the “Transformer” practice page of the course “Math, bone by bone” (part VIII “Backpropagation”, lesson 8.3). Reply with JSON per the schema only, no explanations.',
      'Format kind = transformer — one transformer block, the rows of the matrices are positions: Q = X W^Q, K = X W^K, V = X W^V, S = QKᵀ/√d_k, α = softmax(S) over rows, H = αV; then optionally W^O, a residual connection, normalization, an FFN; the output is o = r W^U + b^U.',
      'transformer.x — T rows (2–4 tokens) of d numbers (d up to 4). transformer.pos — position vectors of the same size or an empty array. transformer.mem — an empty array (self-attention) or 1–4 rows of the encoder memory (cross-attention: keys and values are computed from it).',
      'transformer.mask — none or causal (a position sees itself and the past; with mem only none). transformer.heads — 1 or 2 heads, each with Q, K, V of size d × d_k, d_k up to 3 (in cross-attention K and V are width of mem × d_k). transformer.O — a (heads·d_k) × D matrix or an empty array.',
      'transformer.res — residual connections (the width of the attention output must equal d). transformer.norm — none, ln (LayerNorm, at least 3 numbers in a row) or rms (RMSNorm, at least 2); without γ, β and ε. transformer.place — post (after the sum) or pre (before the sublayer).',
      'transformer.ffn — W1 (D × f), b1 (f), W2 (f × D), b2 (D), act: relu, gelu (by the formula z·σ(1.702z)) or silu; f up to 3. Without an FFN — empty arrays and act = relu.',
      'transformer.U — a D × n_out matrix (n_out up to 3), transformer.bU — n_out numbers. Pairs of output and loss: id and mse (½Σ(ŷ − y)²), sig and bce (0 ≤ y ≤ 1), softmax and ce (n_out ≥ 2, y is a single one and zeros).',
      'transformer.read — last (the answer from the last position), mean (from the mean over positions) — then y is one row; all (an answer at every position) — y has T rows, the losses add up. transformer.eta — the descent step, transformer.steps — 0, 1 or 2. transformer.labels.x, y, m — optional labels of the tokens, outputs and memory rows; without labels — empty arrays.',
      'At most 60 parameters in total. Numbers easy to compute by hand: one or two decimals, at most 2 in absolute value; scores s at most 3 in absolute value. Level 1 — one head, T = 2–3, d_k = 1–2, last, id or sig; level 2 — two heads with O, causal and all, positions, a residual connection, cross-attention; level 3 — a whole block with normalization and an FFN, softmax, steps = 2.',
      'The sums z before ReLU must not be exactly 0, and the numbers of a row before the normalization must not be all equal. Choose η so that the loss goes down after the step.',
      'answers are your own answers; the trainer checks them against its computation: out — the loss L before the step, grad — the gradients of the output biases ∂L/∂b^U (n_out numbers).',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context (what the tokens are), idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    uz: [
      'Sen «Matematika: mayda detallarigacha» kursining «Transformer» mashqi uchun masalalar tuzasan (VIII qism «Xatoni teskari tarqatish», 8.3-dars). Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'kind = transformer formati — bitta transformer bloki, matritsalar satrlari — pozitsiyalar: Q = X W^Q, K = X W^K, V = X W^V, S = QKᵀ/√d_k, α = softmax(S) satrlar bo‘yicha, H = αV; keyin ixtiyoriy W^O, qoldiq bog‘lanish, normallash, FFN; chiqish o = r W^U + b^U.',
      'transformer.x — d tadan (d 4 gacha) sonli T satr (2–4 token). transformer.pos — shu o‘lchamdagi pozitsiya vektorlari yoki bo‘sh massiv. transformer.mem — bo‘sh massiv (o‘ziga diqqat) yoki kodlovchi xotirasining 1–4 satri (kesishgan diqqat: kalitlar va qiymatlar undan hisoblanadi).',
      'transformer.mask — none yoki causal (pozitsiya o‘zini va o‘tmishni ko‘radi; mem bilan faqat none). transformer.heads — 1 yoki 2 bosh, har birida d × d_k o‘lchamli Q, K, V, d_k 3 gacha (kesishgan diqqatda K va V — mem kengligi × d_k). transformer.O — (boshlar·d_k) × D matritsa yoki bo‘sh massiv.',
      'transformer.res — qoldiq bog‘lanishlar (diqqat chiqishi kengligi d ga teng bo‘lishi kerak). transformer.norm — none, ln (LayerNorm, satrda kamida 3 son) yoki rms (RMSNorm, kamida 2); γ, β va ε siz. transformer.place — post (yig‘indidan keyin) yoki pre (qatlamcha oldidan).',
      'transformer.ffn — W1 (D × f), b1 (f), W2 (f × D), b2 (D), act: relu, gelu (z·σ(1,702z) formula bo‘yicha) yoki silu; f 3 gacha. FFN siz — bo‘sh massivlar va act = relu.',
      'transformer.U — D × n_out matritsa (n_out 3 gacha), transformer.bU — n_out ta son. Chiqish va yo‘qotish juftlari: id va mse (½Σ(ŷ − y)²), sig va bce (0 ≤ y ≤ 1), softmax va ce (n_out ≥ 2, y — bitta bir va nollar).',
      'transformer.read — last (javob oxirgi pozitsiyadan), mean (pozitsiyalar o‘rtachasidan) — bunda y bitta satr; all (har pozitsiyada javob) — y T satrdan, yo‘qotishlar qo‘shiladi. transformer.eta — tushish qadami, transformer.steps — 0, 1 yoki 2. transformer.labels.x, y, m — tokenlar, chiqishlar va xotira satrlarining ixtiyoriy yozuvlari; yozuvsiz — bo‘sh massivlar.',
      'Parametrlar jami 60 tadan oshmasin. Qo‘lda hisoblashga qulay sonlar: verguldan keyin bir-ikki raqamli, moduli 2 dan oshmasin; s baholar moduli 3 dan oshmasin. 1-daraja — bitta bosh, T = 2–3, d_k = 1–2, last, id yoki sig; 2-daraja — O li ikki bosh, causal va all, pozitsiyalar, qoldiq bog‘lanish, kesishgan diqqat; 3-daraja — normallash va FFN li butun blok, softmax, steps = 2.',
      'ReLU oldidagi z yig‘indilar aynan 0, normallash oldidagi satr sonlari esa bir xil bo‘lmasin. η ni qadamdan keyin yo‘qotish kamayadigan qilib tanla.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: out — qadamdan oldingi L yo‘qotish, grad — chiqish siljishlari bo‘yicha gradiyentlar ∂L/∂b^U (n_out ta son).',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst (qanday tokenlar), idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  };
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Трансформер».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Архитектуры: ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Transformer” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Architectures: ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Transformer» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Arxitekturalar: ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  const T = A.T;
  const tables = { STR: {} };
  ['ru', 'en', 'uz'].forEach((lg) => (tables.STR[lg] = { title: T[lg].title, summary: T[lg].summary, levels: T[lg].levels, modesHint: T[lg].modesHint }));

  const pure = MC.bpTrainer.make({
    id: 'transformer', kinds: ARCHS, arch: { transformer: A }, tables, schema: SCHEMA, system: SYSTEM, req: REQ,
    defaultOrder: { level: 1, kinds: ['transformer'], count: 3, wishes: '', custom: null },
    bank: () => MC.transformerBank || [],
    shareTag: 'transformer', relTol: 0, backupFormat: 'mc-transformer-trainer-backup',
  });
  pure.ARCHS = ARCHS;
  MC.transformerTrainer = MC.transformerTrainer || {};
  MC.transformerTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
