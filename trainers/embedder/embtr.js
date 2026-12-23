/* =====================================================================================
 * Тренажёр «Embedder» (trainers/embedder): экземпляр ядра тренажёров с восемью форматами.
 *
 *   MC.embedderTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у остальных тренажёров; форматы — MC.nnArch.cooc,
 *   lookup, sgns, cbow, glove, pos, sent, contrast (emb.js, тексты — help.js, steptext.js и texts.js). Здесь — схема ответа
 *   ИИ, системная инструкция и запрос. Данные любой задачи модель присылает в одном поле emb: лишние для формата поля пустые.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.embTexts;
  const L = MC.emb.LIM;
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const int = { type: 'integer' };
  const bool = { type: 'boolean' };
  const arr = (items) => ({ type: 'array', items });
  const one = (...v) => ({ type: 'string', enum: v });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const mat = arr(arr(nm));
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: MC.emb.KINDS }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
      emb: obj({
        // формат задаёт, какие поля нужны; перевод в данные формата — fromAI в emb.js
        words: arr(str), classes: arr(str), ctx: arr(str), pairs: arr(str), tokens: arr(str), wa: str, wb: str, m: int,
        E: mat, ids: arr(int), W: mat, bias: arr(nm), y: int, v: arr(nm), U: mat, counts: arr(int), C: mat, biasC: arr(nm), X: arr(nm), xmax: nm,
        mode: one('', 'sin', 'rope'), d: int, base: nm, pos: arr(int), e: arr(nm), q: arr(nm), k: arr(nm),
        texts: arr(arr(int)), pool: one('', 'mean', 'cls', 'max'), sim: one('', 'cos', 'dot'), cut: int,
        A: mat, B: mat, tau: nm, norm: bool, sym: bool, eta: nm, steps: int,
      }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = X.split({ s: [
    [
      'Ты составляешь задачи для тренажёра «Embedder» курса «Математика по косточкам». Ученик решает их вручную: считает соседства, скалярные произведения, softmax, градиенты и новые векторы слов. Ответ — только JSON по схеме, без пояснений.',
      'Данные задачи — в объекте emb. Заполняй только поля своего формата, остальные оставь пустыми: [], "", 0, false.',
      'Числа — удобные для ручного счёта: одна-две цифры после запятой, координаты векторов от −2 до 2. words — подписи слов (короткие, на языке ученика) или [].',
      'kind = cooc — tokens: текст из 4–12 слов без знаков препинания, среди них 3–' + L.vocab + ' разных; m — окно 1 или 2; wa и wb — два слова текста, которые сравнивает ученик. У обоих должна быть хотя бы одна положительная PMI. Логарифм натуральный.',
      'kind = lookup — E: таблица V × d (V 3–' + L.V + ', d 2–3), ids: 2–4 номера строк (с единицы, можно с повтором), W: d × C, bias: C чисел (C 1–3), y: при C = 1 — 0 или 1 (сигмоида), иначе номер верного класса с единицы (softmax); classes — названия классов (при C = 1 — два: для 0 и 1); words — V подписей.',
      'kind = sgns — v: вектор центрального слова (2–3 числа), U: 2–4 выходных вектора, первый — настоящий сосед, остальные — шум; counts: 2–4 частоты для распределения шума или []; words — K + 1 подписей: центральное, сосед, шум.',
      'kind = cbow — C: 2–3 вектора соседей, U: 2–' + L.vocab + ' выходных векторов словаря, y — номер верного слова с единицы; ctx — подписи соседей, words — подписи словаря.',
      'kind = glove — v: вектор слова, bias: [сдвиг слова], C: 1–3 вектора соседей, biasC: их сдвиги, X: числа соседств (≥ 1), xmax; words — слово и его соседи.',
      'kind = pos — mode: sin или rope, d: 2 или 4, base (в учебных задачах 100), pos: две разные позиции 0–50; для sin — e: d чисел, для rope — q и k по d чисел.',
      'kind = sent — E: таблица 2–' + L.V + ' × (2–3), texts: запрос и 2–3 текста — списки номеров строк с единицы (0 — PAD, только в конце), pool: mean, cls или max, sim: cos или dot, cut: 2 (первые две координаты при d = 3) или 0. Лучший текст должен быть один.',
      'kind = contrast — A и B: по 2–3 вектора (всего не больше 6 чисел в таблице), пара строки i — строка i; tau 0,05–5 (удобно 0,5 или 1), norm — нормировать ли, sym — симметричные ли потери; words и pairs — подписи.',
      'eta — темп обучения (0,1–1), steps — число шагов обучения 0–2 (для lookup, sgns, cbow, glove, contrast).',
      'Уровень 1 — векторы из двух чисел, steps = 0. Уровень 2 — steps = 1, повторы токенов, распределение шума, RoPE. Уровень 3 — d = 3 или steps = 2, позиции с d = 4, нормировка и симметричные потери.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом. cooc: out — косинус, grad — суммы соседств N слов в порядке появления. pos: out — произведение позиций (для rope — оценка q′·k′), grad — углы первой позиции, затем второй. sent: out — наибольшее сходство, grad — сходства всех текстов. Остальные: out — потери L до обновления, grad — производные потерь по оценкам (∂L/∂s, ∂L/∂o) по порядку.',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста, idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    [
      'You write problems for the “Embedder” practice page of the course “Math, bone by bone”. The student solves them by hand: counts co-occurrences, computes dot products, softmax, gradients and new word vectors. Reply with JSON per the schema only, no explanations.',
      'The data of a problem are in the object emb. Fill only the fields of the chosen format and leave the others empty: [], "", 0, false.',
      'The numbers must be easy by hand: one or two decimals, vector coordinates from −2 to 2. words are word labels (short, in the student’s language) or [].',
      'kind = cooc — tokens: a text of 4–12 words without punctuation, 3–' + L.vocab + ' of them different; m — the window, 1 or 2; wa and wb — two words of the text the student compares. Both must have at least one positive PMI. The logarithm is natural.',
      'kind = lookup — E: a V × d table (V 3–' + L.V + ', d 2–3), ids: 2–4 row numbers (from one, may repeat), W: d × C, bias: C numbers (C 1–3), y: 0 or 1 for C = 1 (sigmoid), otherwise the number of the right class from one (softmax); classes — class names (two of them for C = 1: for 0 and 1); words — V labels.',
      'kind = sgns — v: the vector of the centre word (2–3 numbers), U: 2–4 output vectors, the first is the real neighbour, the others are noise; counts: 2–4 frequencies for the noise distribution or []; words — K + 1 labels: the centre word, the neighbour, the noise.',
      'kind = cbow — C: 2–3 context vectors, U: 2–' + L.vocab + ' output vectors of the vocabulary, y — the number of the right word from one; ctx — labels of the context, words — labels of the vocabulary.',
      'kind = glove — v: the word vector, bias: [the bias of the word], C: 1–3 context vectors, biasC: their biases, X: co-occurrence counts (≥ 1), xmax; words — the word and its context words.',
      'kind = pos — mode: sin or rope, d: 2 or 4, base (100 in textbook problems), pos: two different positions 0–50; sin needs e with d numbers, rope needs q and k with d numbers each.',
      'kind = sent — E: a table of 2–' + L.V + ' × (2–3), texts: the query and 2–3 texts — lists of row numbers from one (0 is PAD, only at the end), pool: mean, cls or max, sim: cos or dot, cut: 2 (the first two coordinates for d = 3) or 0. The best text must be unique.',
      'kind = contrast — A and B: 2–3 vectors each (at most 6 numbers in a table), the pair of row i is row i; tau 0.05–5 (0.5 or 1 is convenient), norm — whether to normalise, sym — whether the loss is symmetric; words and pairs — labels.',
      'eta — the learning rate (0.1–1), steps — the number of training steps 0–2 (for lookup, sgns, cbow, glove, contrast).',
      'Level 1 — vectors of two numbers, steps = 0. Level 2 — steps = 1, repeated tokens, the noise distribution, RoPE. Level 3 — d = 3 or steps = 2, positions with d = 4, normalisation and a symmetric loss.',
      'answers are your own answers; the trainer checks them against its computation. cooc: out — the cosine, grad — the co-occurrence totals N of the words in order of appearance. pos: out — the product of the positions (for rope — the score q′·k′), grad — the angles of the first position, then of the second. sent: out — the largest similarity, grad — the similarities of all texts. The others: out — the loss L before the update, grad — the derivatives of the loss with respect to the scores (∂L/∂s, ∂L/∂o) in order.',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context, idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    [
      'Sen «Matematika: mayda detallarigacha» kursining «Embedder» mashqi uchun masalalar tuzasan. O‘quvchi ularni qo‘lda yechadi: qo‘shniliklarni sanaydi, skalyar ko‘paytma, softmax, gradiyentlar va yangi so‘z vektorlarini hisoblaydi. Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'Masala ma’lumotlari — emb obyektida. Faqat o‘z formatingning maydonlarini to‘ldir, qolganlarini bo‘sh qoldir: [], "", 0, false.',
      'Sonlar qo‘lda hisoblashga qulay bo‘lsin: verguldan keyin bir-ikki raqam, vektor koordinatalari −2 dan 2 gacha. words — so‘zlar yozuvlari (qisqa, o‘quvchi tilida) yoki [].',
      'kind = cooc — tokens: tinish belgilarisiz 4–12 so‘zli matn, ulardan 3–' + L.vocab + ' tasi turli; m — oyna 1 yoki 2; wa va wb — o‘quvchi solishtiradigan ikki so‘z. Ikkalasida ham kamida bitta musbat PMI bo‘lsin. Logarifm natural.',
      'kind = lookup — E: V × d jadval (V 3–' + L.V + ', d 2–3), ids: 2–4 satr raqami (birdan, takrorlanishi mumkin), W: d × C, bias: C ta son (C 1–3), y: C = 1 da 0 yoki 1 (sigmoida), aks holda to‘g‘ri sinf raqami birdan (softmax); classes — sinf nomlari (C = 1 da ikkita: 0 va 1 uchun); words — V ta yozuv.',
      'kind = sgns — v: markaziy so‘z vektori (2–3 son), U: 2–4 chiqish vektori, birinchisi — haqiqiy qo‘shni, qolganlari — shovqin; counts: shovqin taqsimoti uchun 2–4 chastota yoki []; words — K + 1 yozuv: markaziy so‘z, qo‘shni, shovqin.',
      'kind = cbow — C: 2–3 qo‘shni vektori, U: lug‘atning 2–' + L.vocab + ' chiqish vektori, y — to‘g‘ri so‘z raqami birdan; ctx — qo‘shnilar yozuvlari, words — lug‘at yozuvlari.',
      'kind = glove — v: so‘z vektori, bias: [so‘z siljishi], C: 1–3 qo‘shni vektori, biasC: ularning siljishlari, X: qo‘shniliklar soni (≥ 1), xmax; words — so‘z va qo‘shnilari.',
      'kind = pos — mode: sin yoki rope, d: 2 yoki 4, base (o‘quv masalalarida 100), pos: ikki turli pozitsiya 0–50; sin uchun — d sonli e, rope uchun — d sondan q va k.',
      'kind = sent — E: 2–' + L.V + ' × (2–3) jadval, texts: so‘rov va 2–3 matn — birdan satr raqamlari ro‘yxatlari (0 — PAD, faqat oxirida), pool: mean, cls yoki max, sim: cos yoki dot, cut: 2 (d = 3 da dastlabki ikki koordinata) yoki 0. Eng yaxshi matn yagona bo‘lsin.',
      'kind = contrast — A va B: 2–3 tadan vektor (jadvalda ko‘pi bilan 6 son), i-satr jufti — i-satr; tau 0,05–5 (0,5 yoki 1 qulay), norm — normallash kerakmi, sym — yo‘qotish simmetrikmi; words va pairs — yozuvlar.',
      'eta — o‘qitish tezligi (0,1–1), steps — o‘qitish qadamlari soni 0–2 (lookup, sgns, cbow, glove, contrast uchun).',
      '1-daraja — ikki sonli vektorlar, steps = 0. 2-daraja — steps = 1, token takrorlari, shovqin taqsimoti, RoPE. 3-daraja — d = 3 yoki steps = 2, d = 4 pozitsiyalar, normallash va simmetrik yo‘qotish.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi. cooc: out — kosinus, grad — so‘zlarning N qo‘shniliklar yig‘indilari paydo bo‘lish tartibida. pos: out — pozitsiyalar ko‘paytmasi (rope uchun — q′·k′ baho), grad — birinchi, keyin ikkinchi pozitsiya burchaklari. sent: out — eng katta o‘xshashlik, grad — barcha matnlar o‘xshashliklari. Qolganlari: out — yangilashdan oldingi L yo‘qotish, grad — yo‘qotishning baholar bo‘yicha hosilalari (∂L/∂s, ∂L/∂o) tartib bilan.',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst, idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  ] });
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Embedder».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими словами и числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Embedder” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other words and numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Embedder» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa so‘z va sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  const arch = {};
  MC.emb.KINDS.forEach((k) => { arch[k] = MC.nnArch[k]; });

  const pure = MC.bpTrainer.make({
    id: 'embedder', kinds: MC.emb.KINDS, arch, tables: X.tables, cats: X.CATS, schema: SCHEMA, system: { ru: SYSTEM.ru.s, en: SYSTEM.en.s, uz: SYSTEM.uz.s }, req: REQ,
    defaultOrder: { level: 1, kinds: ['lookup', 'sgns', 'sent'], count: 3, wishes: '', custom: null },
    bank: () => MC.embedderBank || [],
    shareTag: 'embedder', relTol: 0, backupFormat: 'mc-embedder-trainer-backup',
  });
  MC.embedderTrainer = MC.embedderTrainer || {};
  MC.embedderTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
