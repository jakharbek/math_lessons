/* =====================================================================================
 * Тренажёр «Токенизатор» (trainers/tokenizer): экземпляр ядра тренажёров с шестью форматами.
 *
 *   MC.tokenizerTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у тренажёров «Обратное распространение»,
 *   «Нейронная сеть», «Свёрточная сеть», «Рекуррентная сеть» и «Трансформер»; форматы — MC.nnArch.bpe, bpeenc, wptrain,
 *   wpenc, unigram, utf8 (tok.js, движок — engine.js, тексты — help.js и texts.js). Здесь — схема ответа ИИ, системная
 *   инструкция и запрос. Данные любой задачи модель присылает в одном поле tok: лишние для формата поля пустые.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.tokTexts;
  const L = MC.tok.LIM;
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const int = { type: 'integer' };
  const bool = { type: 'boolean' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: MC.tok.KINDS }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
      tok: obj({
        // формат задаёт, какие поля нужны; words в кодировании — слова с n = 1
        words: arr(obj({ w: str, n: int })), K: int, end: bool, base: arr(str), merges: arr(arr(str)), vocab: arr(str), toks: arr(obj({ t: str, n: int })), word: str, em: bool, text: str,
      }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = X.split({ s: [
    [
      'Ты составляешь задачи для тренажёра «Токенизатор» курса «Математика по косточкам». Ученик решает их вручную: считает пары, выбирает слияния, разбивает слова, записывает символы байтами. Ответ — только JSON по схеме, без пояснений.',
      'Данные задачи — в объекте tok. Заполняй только поля своего формата, остальные оставь пустыми: [], "", 0, false.',
      'kind = bpe — обучение BPE: tok.words — от 2 до ' + L.words + ' разных слов {w, n} (до ' + L.len + ' букв, без пробелов, n — частота), tok.K — число слияний 1–' + L.K + ', tok.end — добавлять ли знак конца слова «_». Разных начальных пар — не больше ' + L.pairs + '. При равных частотах берётся пара, встреченная первой при чтении слов слева направо.',
      'kind = bpeenc — кодирование: tok.base — алфавит (символы по одному, до ' + L.base + '), tok.merges — пары токенов по порядку (до ' + L.merges + '), каждый токен пары уже есть в словаре; tok.words — одно или два слова {w, n: 1} только из букв алфавита; tok.end — есть ли «_» (тогда он входит в алфавит). На каждом шаге сливается пара с наименьшим номером.',
      'kind = wptrain — обучение WordPiece: tok.words как в bpe, tok.K — 1 или 2; продолжения слова — с ##, оценка пары f(ab)/(f(a)·f(b)). Начальных пар — не больше ' + L.wpPairs + '.',
      'kind = wpenc — кодирование WordPiece: tok.vocab — до ' + L.vocab + ' токенов, первый [UNK], продолжения с ##; tok.words — одно или два слова {w, n: 1}. Берётся самый длинный кусок; если куска нет, всё слово — [UNK].',
      'kind = unigram — tok.toks — от 2 до ' + L.toks + ' токенов {t, n} с целыми частотами, среди них каждая буква слова; tok.word — слово из 2–' + L.uniLen + ' букв; tok.em — нужен ли шаг EM. Подходящих к слову токенов — не больше ' + L.fit + ', лучший ответ должен быть один.',
      'kind = utf8 — tok.text: от 1 до ' + L.chars + ' символов без пробелов (разные алфавиты, знаки, эмодзи).',
      'Уровень 1 — короткие слова, одно-два слияния, один-два байта. Уровень 2 — три слияния, равные частоты, знак конца слова, [UNK], символы из трёх байтов. Уровень 3 — четыре слияния, повторы пары внутри слова, два слияния WordPiece, em = true, эмодзи.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом. bpe: out — длина текста в токенах после K слияний, grad — длины после каждого слияния. bpeenc и wpenc: out — число токенов, grad — номера токенов (с нуля; слитый токен BPE — размер алфавита плюс номер слияния). wptrain: out — наибольшая оценка первого слияния, grad — наибольшие оценки всех слияний. unigram: out — логарифм (натуральный) вероятности лучшего разбиения, grad — лучшие суммы b₁…b_L. utf8: out — всего байтов, grad — все байты по порядку в десятичной записи.',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста, idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    [
      'You write problems for the “Tokenizer” practice page of the course “Math, bone by bone”. The student solves them by hand: counts pairs, chooses merges, splits words, writes characters as bytes. Reply with JSON per the schema only, no explanations.',
      'The data of a problem are in the object tok. Fill only the fields of the chosen format and leave the others empty: [], "", 0, false.',
      'kind = bpe — training BPE: tok.words — 2 to ' + L.words + ' different words {w, n} (up to ' + L.len + ' letters, no spaces, n is the frequency), tok.K — the number of merges 1–' + L.K + ', tok.end — whether to add the end-of-word mark “_”. At most ' + L.pairs + ' different initial pairs. On equal counts the pair met first when reading the words from left to right is taken.',
      'kind = bpeenc — encoding: tok.base — the alphabet (single symbols, up to ' + L.base + '), tok.merges — token pairs in order (up to ' + L.merges + '), both tokens of a pair are already in the vocabulary; tok.words — one or two words {w, n: 1} made of the alphabet only; tok.end — whether “_” is used (then it belongs to the alphabet). Every step merges the pair with the smallest number.',
      'kind = wptrain — training WordPiece: tok.words as in bpe, tok.K — 1 or 2; word continuations start with ##, the pair score is f(ab)/(f(a)·f(b)). At most ' + L.wpPairs + ' initial pairs.',
      'kind = wpenc — encoding with WordPiece: tok.vocab — up to ' + L.vocab + ' tokens, the first is [UNK], continuations with ##; tok.words — one or two words {w, n: 1}. The longest piece is taken; if there is none, the whole word is [UNK].',
      'kind = unigram — tok.toks — 2 to ' + L.toks + ' tokens {t, n} with integer counts, including every letter of the word; tok.word — a word of 2–' + L.uniLen + ' letters; tok.em — whether an EM step is needed. At most ' + L.fit + ' tokens match the word, and the best answer must be unique.',
      'kind = utf8 — tok.text: 1 to ' + L.chars + ' characters without spaces (different alphabets, signs, emoji).',
      'Level 1 — short words, one or two merges, one or two bytes. Level 2 — three merges, equal counts, the end-of-word mark, [UNK], characters of three bytes. Level 3 — four merges, a pair repeated inside a word, two WordPiece merges, em = true, emoji.',
      'answers are your own answers; the trainer checks them against its computation. bpe: out — the text length in tokens after K merges, grad — the lengths after every merge. bpeenc and wpenc: out — the number of tokens, grad — the token ids (from zero; a merged BPE token is the alphabet size plus the merge number). wptrain: out — the largest score of the first merge, grad — the largest scores of all merges. unigram: out — the natural logarithm of the probability of the best segmentation, grad — the best sums b₁…b_L. utf8: out — the total number of bytes, grad — all bytes in order in decimal.',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context, idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    [
      'Sen «Matematika: mayda detallarigacha» kursining «Tokenizator» mashqi uchun masalalar tuzasan. O‘quvchi ularni qo‘lda yechadi: juftliklarni sanaydi, birlashtirishlarni tanlaydi, so‘zlarni bo‘ladi, belgilarni baytlar bilan yozadi. Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'Masala ma’lumotlari — tok obyektida. Faqat o‘z formatingning maydonlarini to‘ldir, qolganlarini bo‘sh qoldir: [], "", 0, false.',
      'kind = bpe — BPE ni o‘qitish: tok.words — 2 dan ' + L.words + ' gacha turli so‘z {w, n} (' + L.len + ' harfgacha, bo‘sh joysiz, n — chastota), tok.K — birlashtirishlar soni 1–' + L.K + ', tok.end — so‘z oxiri belgisi «_» qo‘shiladimi. Turli boshlang‘ich juftliklar ' + L.pairs + ' tadan oshmasin. Chastotalar teng bo‘lsa, so‘zlarni chapdan o‘ngga o‘qiganda birinchi uchragan juftlik olinadi.',
      'kind = bpeenc — kodlash: tok.base — alifbo (bittadan belgilar, ' + L.base + ' tagacha), tok.merges — tartib bilan token juftliklari (' + L.merges + ' tagacha), juftlikning ikkala tokeni lug‘atda bor; tok.words — faqat alifbo harflaridan bir yoki ikki so‘z {w, n: 1}; tok.end — «_» bormi (bo‘lsa, u alifboga kiradi). Har qadamda raqami eng kichik juftlik birlashadi.',
      'kind = wptrain — WordPiece ni o‘qitish: tok.words bpe dagidek, tok.K — 1 yoki 2; so‘z davomlari ## bilan, juftlik bahosi f(ab)/(f(a)·f(b)). Boshlang‘ich juftliklar ' + L.wpPairs + ' tadan oshmasin.',
      'kind = wpenc — WordPiece bilan kodlash: tok.vocab — ' + L.vocab + ' tagacha token, birinchisi [UNK], davomlar ## bilan; tok.words — bir yoki ikki so‘z {w, n: 1}. Eng uzun bo‘lak olinadi; bo‘lak bo‘lmasa, butun so‘z — [UNK].',
      'kind = unigram — tok.toks — butun chastotali 2 dan ' + L.toks + ' gacha token {t, n}, ular orasida so‘zning har bir harfi; tok.word — 2–' + L.uniLen + ' harfli so‘z; tok.em — EM qadami kerakmi. So‘zga mos tokenlar ' + L.fit + ' tadan oshmasin, eng yaxshi javob yagona bo‘lsin.',
      'kind = utf8 — tok.text: bo‘sh joysiz 1 dan ' + L.chars + ' gacha belgi (turli alifbolar, belgilar, emoji).',
      '1-daraja — qisqa so‘zlar, bir-ikki birlashtirish, bir-ikki bayt. 2-daraja — uchta birlashtirish, teng chastotalar, so‘z oxiri belgisi, [UNK], uch baytli belgilar. 3-daraja — to‘rtta birlashtirish, so‘z ichida takrorlangan juftlik, ikki WordPiece birlashtirishi, em = true, emoji.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi. bpe: out — K birlashtirishdan keyin matnning tokenlardagi uzunligi, grad — har birlashtirishdan keyingi uzunliklar. bpeenc va wpenc: out — tokenlar soni, grad — token raqamlari (noldan; birlashtirilgan BPE tokeni — alifbo hajmi plyus birlashtirish raqami). wptrain: out — birinchi birlashtirishning eng katta bahosi, grad — barcha birlashtirishlarning eng katta baholari. unigram: out — eng yaxshi bo‘linish ehtimolligining natural logarifmi, grad — eng yaxshi yig‘indilar b₁…b_L. utf8: out — jami baytlar, grad — barcha baytlar tartib bilan, o‘nli yozuvda.',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst, idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  ] });
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Токенизатор».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу того же устройства, что эта, но с другими словами и числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Tokenizer” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem with the same structure as this one, but with other words and numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Tokenizator» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masala tuzilishidagi, lekin boshqa so‘z va sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  const arch = {};
  MC.tok.KINDS.forEach((k) => { arch[k] = MC.nnArch[k]; });

  const pure = MC.bpTrainer.make({
    id: 'tokenizer', kinds: MC.tok.KINDS, arch, tables: X.tables, cats: X.CATS, schema: SCHEMA, system: { ru: SYSTEM.ru.s, en: SYSTEM.en.s, uz: SYSTEM.uz.s }, req: REQ,
    defaultOrder: { level: 1, kinds: ['bpe', 'bpeenc'], count: 3, wishes: '', custom: null },
    bank: () => MC.tokenizerBank || [],
    shareTag: 'tokenizer', relTol: 0, backupFormat: 'mc-tokenizer-trainer-backup',
  });
  MC.tokenizerTrainer = MC.tokenizerTrainer || {};
  MC.tokenizerTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
