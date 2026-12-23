/* =====================================================================================
 * Тренажёр «Embedder»: лаборатория «Тест Embedder» (MC.embedderLab) — раздел #embedder-test, <div id="em-test">.
 *
 * Движок — MC.w2v (w2v.js): настоящий word2vec skip-gram, который учится в браузере на небольшом тексте. Пять частей:
 *   text — «Обучить на тексте»: размер, окно, число шумовых слов, кривая потерь, карта слов, соседи выбранного слова;
 *   near — «Соседи и аналогии»: косинус против скалярного произведения, a − b + c, доля верных аналогий;
 *   find — «Поиск по смыслу»: совпадение слов (TF-IDF) против среднего вектора;
 *   dim  — «Размерность»: качество и память при d от 1 до 32;
 *   pos  — «Позиции»: карта синусоид, произведение как функция сдвига, RoPE с теми же частотами.
 * Выводы (*Report) собираются из посчитанных чисел. Текст ученика не сохраняется и не покидает браузер.
 * cardLink(p, ctx) — кнопка карточки: открывает часть, связанную с задачей, с её данными.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;
  const W = MC.w2v;
  const { ix, split } = MC.embTexts;
  const LG = ['ru', 'en', 'uz'];
  const MAX = 60000; // символов обучающего текста
  const DIMS = [1, 2, 4, 8, 16, 32];
  const NEED = 40; // слов в тексте, чтобы было что учить
  const SEED = 1;

  const TXT = split({
    link: ['Тест Embedder: открыть эту тему', 'Embedder Test: open this topic', 'Embedder testi: shu mavzuni ochish'], tabsL: ['Части лаборатории', 'Parts of the laboratory', 'Laboratoriya qismlari'],
    tText: ['Обучить на тексте', 'Train on a text', 'Matnda o‘qitish'], tNear: ['Соседи и аналогии', 'Neighbours and analogies', 'Qo‘shnilar va analogiyalar'], tFind: ['Поиск по смыслу', 'Search by meaning', 'Ma’no bo‘yicha qidiruv'], tDim: ['Размерность', 'Dimension', 'O‘lcham'], tPos: ['Позиции', 'Positions', 'Pozitsiyalar'],
    text: ['Обучающий текст', 'Training text', 'O‘qitish matni'], textHint: ['Можно вставить свой текст, до ' + MAX + ' символов. Он остаётся в браузере, не сохраняется и никуда не отправляется.', 'You can paste your own text, up to ' + MAX + ' characters. It stays in the browser and is neither saved nor sent anywhere.', 'O‘z matningizni qo‘yishingiz mumkin, ' + MAX + ' tagacha belgi. U brauzerda qoladi, saqlanmaydi va hech qayerga yuborilmaydi.'],
    sample: ['Вернуть учебный текст', 'Restore the sample text', 'O‘quv matnini qaytarish'], d: ['Чисел в векторе', 'Numbers in a vector', 'Vektordagi sonlar'], m: ['Окно', 'Window', 'Oyna'], K: ['Шумовых слов', 'Noise words', 'Shovqin so‘zlar'], ep: ['Проходов', 'Passes', 'O‘tishlar'],
    train: ['Обучить заново', 'Train again', 'Qaytadan o‘qitish'], stop: ['Остановить', 'Stop', 'To‘xtatish'], short: ['Для обучения нужно хотя бы ' + NEED + ' слов.', 'At least ' + NEED + ' words are needed for training.', 'O‘qitish uchun kamida ' + NEED + ' ta so‘z kerak.'],
    roV: ['слов в словаре', 'words in the vocabulary', 'lug‘atdagi so‘zlar'], roT: ['слов в тексте', 'words in the text', 'matndagi so‘zlar'], roE: ['проход', 'pass', 'o‘tish'], roL: ['потери на пару', 'loss per pair', 'juftlikka yo‘qotish'],
    loss: ['Потери по проходам', 'Loss by passes', 'O‘tishlar bo‘yicha yo‘qotish'], lx: ['проход', 'pass', 'o‘tish'], ly: ['потери', 'loss', 'yo‘qotish'], map: ['Карта слов', 'Map of words', 'So‘zlar xaritasi'], mapHint: ['Две главные оси из всех. Нажмите на слово, чтобы увидеть его соседей.', 'Two principal axes out of all. Click a word to see its neighbours.', 'Barcha o‘qlardan ikkita asosiysi. Qo‘shnilarini ko‘rish uchun so‘zni bosing.'],
    lines: ['Соединить пары', 'Connect the pairs', 'Juftlarni birlashtirish'], nb: [(x) => 'Ближайшие к слову ' + x, (x) => 'Closest to ' + x, (x) => x + ' so‘ziga eng yaqinlar'], word: ['Слово', 'Word', 'So‘z'], cos: ['Косинус', 'Cosine', 'Kosinus'], dot: ['Скалярное произведение', 'Dot product', 'Skalyar ko‘paytma'], freq: [(n) => n + ' раз', (n) => n + ' times', (n) => n + ' marta'],
    concl: ['Вывод', 'Conclusion', 'Xulosa'], ask: ['Обсудить с наставником', 'Discuss with the tutor', 'Ustoz bilan muhokama qilish'], wait: [(n) => 'Обучение… ' + n + ' %', (n) => 'Training… ' + n + '%', (n) => 'O‘qitilmoqda… ' + n + ' %'],
    nearIntro: ['Слева соседи по косинусу, справа по скалярному произведению. Векторы — из части «Обучить на тексте».', 'On the left the neighbours by the cosine, on the right by the dot product. The vectors come from the part “Train on a text”.', 'Chapda kosinus bo‘yicha qo‘shnilar, o‘ngda skalyar ko‘paytma bo‘yicha. Vektorlar «Matnda o‘qitish» qismidan.'],
    anaT: ['Арифметика слов', 'Word arithmetic', 'So‘zlar arifmetikasi'], anaIntro: ['Из одного вектора вычитают второй и прибавляют третий. Ответ — ближайшее слово, кроме трёх исходных: так же проверяют и word2vec.', 'One vector minus another plus a third. The answer is the closest word apart from the three given ones: word2vec is tested in the same way.', 'Bitta vektordan ikkinchisi ayirilib, uchinchisi qo‘shiladi. Javob — berilgan uchtadan boshqa eng yaqin so‘z: word2vec ham shunday tekshiriladi.'],
    rank: ['Слово', 'Word', 'So‘z'], noWord: ['Одного из слов нет в словаре.', 'One of the words is not in the vocabulary.', 'So‘zlardan biri lug‘atda yo‘q.'],
    findIntro: ['Каждая строка — отдельный текст. Запрос сравнивается двумя способами: по общим словам и по среднему вектору слов.', 'Every line is a separate text. The query is compared in two ways: by common words and by the mean word vector.', 'Har bir satr — alohida matn. So‘rov ikki usulda solishtiriladi: umumiy so‘zlar bo‘yicha va so‘zlarning o‘rtacha vektori bo‘yicha.'],
    query: ['Запрос', 'Query', 'So‘rov'], docs: ['Тексты', 'Texts', 'Matnlar'], byW: ['По словам', 'By words', 'So‘zlar bo‘yicha'], byM: ['По смыслу', 'By meaning', 'Ma’no bo‘yicha'], docT: ['Текст', 'Text', 'Matn'], tryQ: ['Попробуйте:', 'Try:', 'Sinab ko‘ring:'], unkQ: [(l) => 'Модель не знает слов: ' + l + '.', (l) => 'The model does not know the words: ' + l + '.', (l) => 'Model bu so‘zlarni bilmaydi: ' + l + '.'], noQ: ['Модель не знает ни одного слова запроса.', 'The model knows none of the words of the query.', 'Model so‘rovning birorta so‘zini bilmaydi.'],
    dimIntro: ['Шесть моделей учатся на учебном тексте и отличаются только длиной вектора.', 'Six models are trained on the sample text and differ only in the length of the vector.', 'Oltita model o‘quv matnida o‘qitiladi va faqat vektor uzunligi bilan farq qiladi.'], quality: ['Качество при разном d', 'Quality for different d', 'Turli d da sifat'], pur: ['сосед из той же группы', 'the neighbour is from the same group', 'qo‘shni o‘sha guruhdan'], ana: ['верные аналогии', 'correct analogies', 'to‘g‘ri analogiyalar'], dx: ['d, чисел в векторе', 'd, numbers in a vector', 'd, vektordagi sonlar'], pct: ['доля, %', 'share, %', 'ulush, %'],
    memT: ['Сколько занимает таблица', 'How much the table takes', 'Jadval qancha joy oladi'], V: ['Слов в словаре', 'Words in the vocabulary', 'Lug‘atdagi so‘zlar'], fmt: ['Запись числа', 'Number format', 'Son yozuvi'], th: [['d', 'Чисел V·d', 'Память'], ['d', 'Numbers V·d', 'Memory'], ['d', 'Sonlar V·d', 'Xotira']], mb: ['МБ', 'MB', 'MB'],
    posIntro: ['Строка карты — вектор одного места, столбец — одна координата. Слева координаты меняются быстро, справа медленно.', 'A row of the map is the vector of one place, a column is one coordinate. On the left the coordinates change fast, on the right slowly.', 'Xarita satri — bitta o‘rin vektori, ustuni — bitta koordinata. Chapda koordinatalar tez, o‘ngda sekin o‘zgaradi.'], base: ['Основание', 'Base', 'Asos'], place: ['Место m', 'Place m', 'm o‘rni'], mapP: ['Векторы мест 0…63', 'The vectors of the places 0…63', '0…63 o‘rinlar vektorlari'], prod: ['Произведение векторов мест m и m + r', 'The product of the vectors of the places m and m + r', 'm va m + r o‘rinlar vektorlari ko‘paytmasi'], kx: ['сдвиг r', 'the shift r', 'r siljish'], py: ['произведение', 'the product', 'ko‘paytma'], from0: ['от места 0', 'from the place 0', '0-o‘rindan'], fromM: [(m) => 'от места ' + m, (m) => 'from the place ' + m, (m) => m + '-o‘rindan'], ropeL: ['RoPE: случайные q и k', 'RoPE: random q and k', 'RoPE: tasodifiy q va k'],
    repTrain: [(o) => 'Средние потери за проход снизились с ' + o.a + ' до ' + o.b + ' на пару слов. До обучения, пока все оценки около нуля, они были бы около (K + 1)·ln 2 ≈ ' + o.c + '. ', (o) => 'The mean loss of a pass fell from ' + o.a + ' to ' + o.b + ' per pair of words. Before training, with all the scores near zero, it would be about (K + 1)·ln 2 ≈ ' + o.c + '. ', (o) => 'O‘tishdagi o‘rtacha yo‘qotish so‘zlar juftligiga ' + o.a + ' dan ' + o.b + ' gacha kamaydi. O‘qitishdan oldin, barcha baholar nolga yaqin bo‘lganda, u taxminan (K + 1)·ln 2 ≈ ' + o.c + ' bo‘lardi. '],
    repUp: [(o) => 'Потери не снизились: было ' + o.a + ', стало ' + o.b + '. Тексту не хватает повторов или проходов мало. ', (o) => 'The loss has not fallen: it was ' + o.a + ' and became ' + o.b + '. The text lacks repetitions or there are too few passes. ', (o) => 'Yo‘qotish kamaymadi: ' + o.a + ' edi, ' + o.b + ' bo‘ldi. Matnda takrorlar yetarli emas yoki o‘tishlar kam. '],
    repPur: [(o) => 'У ' + o.ok + ' из ' + o.all + ' слов ближайший сосед — из той же группы (мужчины, женщины, страны, столицы, звери, напитки, транспорт), хотя групп модели никто не называл. ', (o) => 'For ' + o.ok + ' of ' + o.all + ' words the closest neighbour is from the same group (men, women, countries, capitals, animals, drinks, transport), although nobody named the groups to the model. ', (o) => o.all + ' ta so‘zdan ' + o.ok + ' tasining eng yaqin qo‘shnisi o‘sha guruhdan (erkaklar, ayollar, mamlakatlar, poytaxtlar, hayvonlar, ichimliklar, transport), garchi modelga guruhlarni hech kim aytmagan bo‘lsa ham. '],
    repMap: [(s) => 'Карта показывает ' + s + ' % разброса векторов: остальное в две оси не поместилось, поэтому соседей ищут в полном пространстве.', (s) => 'The map shows ' + s + '% of the spread of the vectors: the rest does not fit into two axes, so neighbours are searched in the full space.', (s) => 'Xarita vektorlar tarqoqligining ' + s + ' % ini ko‘rsatadi: qolgani ikki o‘qqa sig‘magan, shuning uchun qo‘shnilar to‘liq fazoda qidiriladi.'], repMap2: ['Вектор состоит из двух чисел, поэтому карта показывает его целиком.', 'The vector has two numbers, so the map shows it entirely.', 'Vektor ikki sondan iborat, shuning uchun xarita uni to‘liq ko‘rsatadi.'], repMap1: ['Вектор состоит из одного числа: слова выстроились в линию.', 'The vector has one number: the words stand in a line.', 'Vektor bitta sondan iborat: so‘zlar bir chiziqqa tizilgan.'],
    repNear: [(o) => 'В первых ' + o.k + ' местах двух списков совпало ' + o.same + '. ' + (o.same === o.k ? 'Длины векторов здесь почти ничего не меняют.' : 'Скалярное произведение учитывает ещё и длину: средняя длина его первых слов — ' + o.ld + ', у списка по косинусу — ' + o.lc + '.'), (o) => 'The first ' + o.k + ' places of the two lists share ' + o.same + '. ' + (o.same === o.k ? 'The lengths of the vectors change almost nothing here.' : 'The dot product also counts the length: the mean length of its first words is ' + o.ld + ', in the list by the cosine it is ' + o.lc + '.'), (o) => 'Ikki ro‘yxatning dastlabki ' + o.k + ' o‘rnida ' + o.same + ' tasi mos keldi. ' + (o.same === o.k ? 'Vektorlar uzunligi bu yerda deyarli hech narsani o‘zgartirmaydi.' : 'Skalyar ko‘paytma uzunlikni ham hisobga oladi: uning birinchi so‘zlari o‘rtacha uzunligi ' + o.ld + ', kosinus ro‘yxatida — ' + o.lc + '.')],
    repAna: [(o) => 'Ответ — «' + o.w + '», косинус ' + o.s + '. ' + (o.self ? 'Если не исключать исходные слова, ближайшим было бы одно из них — «' + o.raw + '». ' : ''), (o) => 'The answer is “' + o.w + '”, the cosine is ' + o.s + '. ' + (o.self ? 'If the given words were not excluded, the closest one would be one of them, “' + o.raw + '”. ' : ''), (o) => 'Javob — «' + o.w + '», kosinus ' + o.s + '. ' + (o.self ? 'Berilgan so‘zlar chiqarib tashlanmasa, eng yaqini ulardan biri — «' + o.raw + '» bo‘lardi. ' : '')],
    repAll: [(o) => 'Всего верных аналогий в учебном тексте: ' + o.ok + ' из ' + o.all + '. Этот текст составлен так, что пары устроены одинаково; на настоящих текстах доля верных ответов заметно ниже.', (o) => 'Correct analogies in the sample text: ' + o.ok + ' of ' + o.all + '. This text is built so that the pairs work in the same way; on real texts the share of correct answers is noticeably lower.', (o) => 'O‘quv matnidagi to‘g‘ri analogiyalar: ' + o.all + ' tadan ' + o.ok + ' ta. Bu matn juftliklar bir xil tuzilgan qilib yozilgan; haqiqiy matnlarda to‘g‘ri javoblar ulushi sezilarli past.'],
    repFind: [(o) => (o.zero ? 'Поиск по словам не нашёл ничего: у запроса нет общих слов ни с одним текстом. ' : 'По словам первым стоит «' + o.a + '». ') + 'По смыслу первым стоит «' + o.b + '». ' + (o.same ? 'Способы согласны.' : 'Средний вектор сравнивает не сами слова, а их соседей по обучающему тексту.'), (o) => (o.zero ? 'The search by words found nothing: the query shares no words with any text. ' : 'By words the first is “' + o.a + '”. ') + 'By meaning the first is “' + o.b + '”. ' + (o.same ? 'The two ways agree.' : 'The mean vector compares not the words themselves but their neighbours in the training text.'), (o) => (o.zero ? 'So‘zlar bo‘yicha qidiruv hech narsa topmadi: so‘rovning birorta matn bilan umumiy so‘zi yo‘q. ' : 'So‘zlar bo‘yicha birinchi — «' + o.a + '». ') + 'Ma’no bo‘yicha birinchi — «' + o.b + '». ' + (o.same ? 'Ikki usul bir fikrda.' : 'O‘rtacha vektor so‘zlarning o‘zini emas, ularning o‘qitish matnidagi qo‘shnilarini solishtiradi.')],
    repDim: [(o) => 'Группы модель различает полностью начиная с d = ' + o.p + ', а аналогии лучше всего при d = ' + o.a + ': ' + o.av + ' %. ' + (o.flat ? 'Дальше рост размера качества не добавил, только память.' : 'Лучший результат — у самого большого вектора.') + ' Вывод верен для этого маленького текста: большим словарям нужны сотни чисел.', (o) => 'The model tells all the groups apart starting from d = ' + o.p + ', and the analogies are best at d = ' + o.a + ': ' + o.av + '%. ' + (o.flat ? 'A larger size added no quality, only memory.' : 'The best result belongs to the longest vector.') + ' This holds for this small text: large vocabularies need hundreds of numbers.', (o) => 'Model guruhlarni d = ' + o.p + ' dan boshlab to‘liq ajratadi, analogiyalar esa d = ' + o.a + ' da eng yaxshi: ' + o.av + ' %. ' + (o.flat ? 'O‘lchamning bundan keyingi o‘sishi sifat emas, faqat xotira qo‘shdi.' : 'Eng yaxshi natija — eng uzun vektorda.') + ' Bu xulosa shu kichik matn uchun to‘g‘ri: katta lug‘atlarga yuzlab son kerak.'],
    repDimN: [(o) => 'Ни один размер не разделил все группы; лучшая доля — ' + o.pv + ' %.', (o) => 'No size separated all the groups; the best share is ' + o.pv + '%.', (o) => 'Hech bir o‘lcham barcha guruhlarni ajratmadi; eng yaxshi ulush — ' + o.pv + ' %.'],
    repPos: [(o) => 'При сдвиге 0 произведение равно d/2 = ' + o.g0 + ', при сдвиге 1 — ' + o.g1 + ', при сдвиге 10 — ' + o.g10 + '. Кривые от места 0 и от места ' + o.m + ' расходятся не больше чем на ' + o.gap + ' — это ошибка округления. Значит, произведение зависит только от сдвига, и с RoPE то же самое при любых q и k.', (o) => 'At the shift 0 the product is d/2 = ' + o.g0 + ', at the shift 1 it is ' + o.g1 + ', at the shift 10 it is ' + o.g10 + '. The curves from the place 0 and from the place ' + o.m + ' differ by at most ' + o.gap + ', which is a rounding error. So the product depends only on the shift, and with RoPE this holds for any q and k.', (o) => '0 siljishda ko‘paytma d/2 = ' + o.g0 + ', 1 siljishda ' + o.g1 + ', 10 siljishda ' + o.g10 + '. 0-o‘rin va ' + o.m + '-o‘rindan chizilgan egri chiziqlar farqi ko‘pi bilan ' + o.gap + ' — bu yaxlitlash xatosi. Demak, ko‘paytma faqat siljishga bog‘liq, RoPE da esa bu har qanday q va k uchun to‘g‘ri.'],
  });
  const TX = (l) => { const X = TXT[LG[ix(l)]]; X.tabs = { text: X.tText, near: X.tNear, find: X.tFind, dim: X.tDim, pos: X.tPos }; return X; };
  /** Тексты для поиска: [тексты], [запросы: [запрос, номер текста, подходящего по смыслу]]. */
  const FIND = [
    { docs: ['Кофе подают горячим', 'Волк бежит по траве', 'Трамвай опоздал на час', 'Рим это столица', 'Бабушка: у неё огород', 'Актёр: у него роль'], q: [['чай и сок', 0], ['пёс', 1], ['поезд', 2], ['париж', 3], ['театр', 5]] },
    { docs: ['Coffee is served hot', 'The wolf runs on the grass', 'The tram was late', 'Rome is a capital', 'Grandmother loves her garden', 'The actor loves his role'], q: [['tea or juice', 0], ['dog', 1], ['train', 2], ['paris', 3], ['theatre', 5]] },
    { docs: ['Qahva issiq holda beriladi', 'Bo‘ri maysada chopadi', 'Tramvay bir soat kechikdi', 'Rim poytaxt', 'Buvi: unda tomorqa bor', 'Aktyor: unda rol bor'], q: [['choy sharbat', 0], ['it', 1], ['poyezd', 2], ['parij', 3], ['teatr', 5]] },
  ];
  const nf = (v, lang, d = 2) => { const s = String(+v.toFixed(d)).replace('-', '−'); return lang === 'en' ? s : s.replace('.', ','); };
  const big = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const small = (v, lang) => { if (v < 1e-16) return '0'; const e = Math.floor(Math.log10(v)); return nf(v / 10 ** e, lang, 0) + '·10' + String(e).replace(/./g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] || '⁻'); };

  /* ------------------------------------ расчёт и выводы ------------------------------------ */
  const DEF = { d: 16, m: 5, K: 5, epochs: 30 };
  const corpusOf = (lang) => W.corpus(LG[ix(lang)]);
  const opt = (o) => ({ d: o.d, m: o.m, K: o.K, epochs: o.epochs, seed: SEED });
  const isSample = (text, lang) => text === corpusOf(lang);
  /** Слова для карты: в учебном тексте — слова групп, в своём — самые частые. */
  const mapWords = (M, sample, lang) => (sample ? W.GROUPS(LG[ix(lang)]).flat().filter((x) => M.at.has(x)) : M.vocab.slice(0, 40));
  function trainReport(M, sample, share, lang) {
    const X = TX(lang);
    const [a, b] = [M.loss[0], M.loss[M.loss.length - 1]];
    const o = { a: nf(a, lang), b: nf(b, lang), c: nf((M.K + 1) * Math.LN2, lang) };
    return (b < a ? X.repTrain(o) : X.repUp(o)) + (sample ? X.repPur(W.purity(M, W.GROUPS(LG[ix(lang)]))) : '') + (M.d === 1 ? X.repMap1 : M.d === 2 ? X.repMap2 : X.repMap(Math.round(share * 100)));
  }
  function nearReport(M, word, lang, k = 5) {
    const [c, d] = ['cos', 'dot'].map((by) => W.near(M, M.v(word), { skip: [word], by, k }));
    const mean = (l) => l.reduce((s, q) => s + q.len, 0) / l.length;
    return TX(lang).repNear({ k: c.length, same: c.filter((q) => d.some((z) => z.w === q.w)).length, lc: nf(mean(c), lang), ld: nf(mean(d), lang) });
  }
  function anaReport(M, r, abc, sample, lang) {
    const X = TX(lang);
    return X.repAna({ w: r.list[0].w, s: nf(r.list[0].s, lang), raw: r.raw, self: abc.includes(r.raw) }) + (sample ? X.repAll(W.analogies(M, W.PAIRS(LG[ix(lang)]))) : '');
  }
  function search(M, docs, query) {
    const q = W.words(query);
    const v = W.meanVec(M, q);
    const tf = W.tfidf(docs, query);
    return { unknown: q.filter((x) => !M.at.has(x)), ok: !!v, rows: docs.map((t, i) => { const u = W.meanVec(M, W.words(t)); return { i, t, w: tf[i], m: v && u ? W.cos(v, u) : null }; }) };
  }
  const topOf = (rows, k) => rows.reduce((a, b) => ((b[k] == null ? -2 : b[k]) > (a[k] == null ? -2 : a[k]) ? b : a));
  function findReport(R, lang) {
    const X = TX(lang);
    if (!R.ok) return X.noQ;
    const [a, b] = [topOf(R.rows, 'w'), topOf(R.rows, 'm')];
    return X.repFind({ zero: a.w <= 0, a: a.t, b: b.t, same: a.w > 0 && a.i === b.i }) + (R.unknown.length ? ' ' + X.unkQ(R.unknown.join(', ')) : '');
  }
  const dimRow = (M, lang) => { const [p, a] = [W.purity(M, W.GROUPS(LG[ix(lang)])), W.analogies(M, W.PAIRS(LG[ix(lang)]))]; return { d: M.d, p: (100 * p.ok) / p.all, a: (100 * a.ok) / a.all }; };
  function dimReport(rows, lang) {
    const X = TX(lang);
    const full = rows.find((r) => r.p === 100);
    const best = rows.reduce((x, r) => (r.a > x.a ? r : x));
    if (!full) return X.repDimN({ pv: Math.round(Math.max(...rows.map((r) => r.p))) });
    return X.repDim({ p: full.d, a: best.d, av: Math.round(best.a), flat: best.d < rows[rows.length - 1].d });
  }
  const BYTES = [['float32', 4], ['float16', 2], ['int8', 1]];
  /** Произведения мест m и m + k при k от −R до R, у RoPE — повёрнутых q и k. */
  function shiftRow(m, d, base, R) { const p = W.sinPos(m, d, base); return Array.from({ length: 2 * R + 1 }, (_, i) => [i - R, W.dot(p, W.sinPos(m + i - R, d, base))]); }
  function rotate(v, m, base) { const d = v.length; const o = v.slice(); for (let k = 0; k < d / 2; k++) { const t = m / base ** ((2 * k) / d); const [x, y] = [v[2 * k], v[2 * k + 1]]; o[2 * k] = x * Math.cos(t) - y * Math.sin(t); o[2 * k + 1] = x * Math.sin(t) + y * Math.cos(t); } return o; }
  function posData(m, d, base, R = 32) {
    const [a, b] = [shiftRow(0, d, base, R), shiftRow(m, d, base, R)];
    const r = W.rng(5);
    const [q, k] = [0, 1].map(() => W.unit(Array.from({ length: d }, () => r() - 0.5)));
    const rope = (at) => Array.from({ length: 2 * R + 1 }, (_, i) => [i - R, W.dot(rotate(q, at, base), rotate(k, at + i - R, base))]);
    const [ra, rb] = [rope(0), rope(m)];
    const gap = Math.max(...a.map((z, i) => Math.abs(z[1] - b[i][1])), ...ra.map((z, i) => Math.abs(z[1] - rb[i][1])));
    return { a, b, ra, rb, gap, R };
  }
  function posReport(P, m, d, lang) {
    const at = (k) => nf(P.a[P.R + k][1], lang);
    return TX(lang).repPos({ g0: nf(d / 2, lang), g1: at(1), g10: at(10), m, gap: small(P.gap, lang) });
  }

  /* ------------------------------------ интерфейс ------------------------------------ */
  let task = null;
  const live = [];
  function mount(host, o = {}) {
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const L3 = LG[ix(lang)];
    const X = TX(lang);
    const pref = Object.assign({ tab: 'text', lines: true, V: 50000, fmt: 'float32', pd: 32, base: 10000, pm: 20 }, DEF, MC.storage.get('em-lab', {}) || {});
    const save = () => MC.storage.set('em-lab', pref);
    const PAIRS = W.PAIRS(L3);
    const S = { text: corpusOf(lang), word: PAIRS[0][0][0], abc: [PAIRS[0][0][1], PAIRS[0][0][0], PAIRS[0][1][0]], docs: FIND[ix(lang)].docs.join('\n'), query: FIND[ix(lang)].q[0][0] };
    const btn = (t, icon, fn) => MC.ui.button(t, { small: true, icon, onclick: fn });
    const seg = (label, opts, get, set) => {
      const g = H('div', { class: 'tr-seg ct-seg', role: 'radiogroup', 'aria-label': label });
      const draw = () => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === String(get()))));
      g.append(...opts.map(([v, t]) => { const b = H('button', { type: 'button', role: 'radio', 'data-v': String(v) }, t); b.addEventListener('click', () => { if (get() !== v) { set(v); draw(); } }); return b; }));
      draw();
      return { el: H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, label), g), draw };
    };
    const slide = (label, min, max, step, key, on, fmt) => { const s = MC.fig.slider({ label, min, max, step, value: pref[key], fmt: fmt || String, oninput: (v) => { pref[key] = v; save(); on(); } }); s.el.classList.add('rl-sl'); return s; };
    const concl = (t) => H('div', { class: 'rl-con' }, H('span', { class: 'ct-lbl' }, X.concl), H('p', null, t), MC.assistant ? btn(X.ask, 'chat', () => MC.assistant.ask(X.ask, t)) : null);
    const table = (th, body) => H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, th.map((t) => H('th', null, t)))), H('tbody', null, body)));
    const box = H('div', { class: 'rl em-lab' });
    const uid = MC.util.uid('el');
    const ids = Object.keys(X.tabs);
    if (!ids.includes(pref.tab)) pref.tab = 'text';
    const parts = {};
    const tabs = H('div', { class: 'tr-seg rl-tabs', role: 'tablist', 'aria-label': X.tabsL }, ids.map((k) => {
      const b = H('button', { type: 'button', role: 'tab', id: uid + 't' + k, 'aria-controls': uid + k, 'data-k': k }, X.tabs[k]);
      b.addEventListener('click', () => show(k));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = ids[(ids.indexOf(k) + d + ids.length) % ids.length]; show(n); tabs.querySelector('[data-k="' + n + '"]').focus(); });
      return b;
    }));
    const body = H('div', { class: 'rl-body' });
    box.append(tabs, body);

    /* ---- обучение по кадрам: 12 мс на кадр, скрытая вкладка браузера останавливается сама ---- */
    let model = null;
    let run = 0;
    const waiters = new Set();
    function train(tick) {
      const id = ++run;
      const list = W.sents(S.text);
      const n = list.reduce((s, q) => s + q.length, 0);
      if (n < NEED) { model = null; tick(); return; }
      const M = W.make(list, opt(pref));
      M.sample = isSample(S.text, lang);
      M.sig = sigOf();
      model = M;
      const go = () => {
        if (id !== run || !box.isConnected) return;
        const end = M.step(12);
        tick();
        if (end) { waiters.forEach((f) => f()); waiters.clear(); } else root.requestAnimationFrame(go);
      };
      root.requestAnimationFrame(go);
    }
    const sigOf = () => [S.text.length, S.text.slice(0, 200), pref.d, pref.m, pref.K, pref.epochs].join('|');
    /** Готовая модель части «Обучить на тексте» для других частей. */
    function need(out, fn) {
      if (model && model.done && model.sig === sigOf()) { fn(model); return; }
      const wait = () => { const m = model; out.replaceChildren(H('p', { class: 'tr-msg' }, !m ? X.short : m.done ? '' : X.wait(Math.round((100 * (m.loss.length || 0)) / m.epochs)))); if (m && m.done) fn(m); };
      if (model && !model.done && model.sig === sigOf()) { waiters.add(() => fn(model)); wait(); return; }
      train(wait);
    }

    function lossPlot(cv, M) {
      const w = Math.max(280, Math.min(720, cv.clientWidth || 640));
      const pts = M.loss.map((v, i) => [i + 1, v]);
      const top = Math.max(...M.loss) * 1.12;
      const p = new MC.Plot(cv, { width: w, height: 200, x: [1, Math.max(2, M.epochs)], y: [0, top], label: X.loss });
      p.axes({ xLabel: X.lx, yLabel: X.ly });
      if (pts.length > 1) p.path(pts, 'curve accent');
      p.dot(pts[pts.length - 1][0], pts[pts.length - 1][1], 'accent', 4);
    }
    /** Карта: слова точками с подписями; наложившиеся подписи прячутся, у выбранного слова и его соседей видны всегда. */
    function wordMap(host1, M, onPick) {
      const list = mapWords(M, M.sample, lang);
      const P = M.d === 1 ? { pts: list.map((x) => [M.v(x)[0], 0]), share: 1 } : M.d === 2 ? { pts: list.map((x) => M.v(x)), share: 1 } : W.pca(list.map((x) => W.unit(M.v(x))));
      const width = Math.max(280, Math.min(860, host1.clientWidth || 640));
      const height = Math.round(Math.max(300, Math.min(480, width * 0.62)));
      const xs = P.pts.map((q) => q[0]);
      const ys = P.pts.map((q) => q[1]);
      const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const pad = width < 460 ? 34 : 56;
      const sx = (x) => pad + ((x - a) / (b - a || 1)) * (width - 2 * pad);
      const sy = (y) => (d - c < 1e-9 ? height / 2 : height - 26 - ((y - c) / (d - c)) * (height - 52));
      const svg = MC.svg('svg', { viewBox: '0 0 ' + width + ' ' + height, width, height, class: 'em-map', role: 'group', 'aria-label': X.map });
      const at = new Map(list.map((x, i) => [x, [sx(P.pts[i][0]), sy(P.pts[i][1])]]));
      if (M.sample && pref.lines) PAIRS.forEach((set, k) => set.forEach(([p, q]) => { if (at.has(p) && at.has(q)) { const [u, v] = [at.get(p), at.get(q)]; svg.append(MC.svg('line', { x1: u[0], y1: u[1], x2: v[0], y2: v[1], class: 'pr p' + k })); } }));
      const nb = M.at.has(S.word) ? W.near(M, M.v(S.word), { skip: [S.word], k: 5 }).map((q) => q.w) : [];
      const boxes = [...at.values()].map(([x, y]) => [x - 5, y - 5, x + 5, y + 5]);
      const order = list.slice().sort((p, q) => (q === S.word) - (p === S.word) || nb.includes(q) - nb.includes(p) || M.cnt.get(q) - M.cnt.get(p));
      const els = order.map((x) => {
        const [px, py] = at.get(x);
        const wd = x.length * 7.2 + 4;
        const hot = x === S.word ? ' sel' : nb.includes(x) ? ' nb' : '';
        const spot = [[8, 4, 'start'], [-8, 4, 'end'], [0, -9, 'middle'], [0, 18, 'middle']].map(([dx, dy, an]) => { const l = an === 'start' ? px + dx : an === 'end' ? px + dx - wd : px - wd / 2; return { x: px + dx, y: py + dy, an, r: [l, py + dy - 11, l + wd, py + dy + 3] }; })
          .find((s) => s.r[0] > 1 && s.r[2] < width - 1 && s.r[1] > 0 && s.r[3] < height && !boxes.some((q) => q[0] < s.r[2] && s.r[0] < q[2] && q[1] < s.r[3] && s.r[1] < q[3]));
        if (spot) boxes.push(spot.r);
        const g = MC.svg('g', { class: 'wd' + hot, tabindex: '0', role: 'button', 'aria-label': x, 'data-w': x });
        const t = MC.svg('title', {});
        t.textContent = x;
        g.append(t, MC.svg('circle', { cx: px, cy: py, r: 11, class: 'hit' }), MC.svg('circle', { cx: px, cy: py, r: hot ? 5 : 3.5 }));
        if (spot) { const e = MC.svg('text', { x: spot.x, y: spot.y, 'text-anchor': spot.an }); e.textContent = x; g.append(e); }
        g.addEventListener('click', () => onPick(x));
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(x); } });
        return g;
      });
      svg.append(...els.reverse());
      host1.replaceChildren(svg);
      return P.share;
    }
    const nearList = (M, vec, skip, by, k = 8) => { const l = W.near(M, vec, { skip, by, k }); const mx = Math.max(...l.map((q) => Math.abs(q.s)), 1e-9); return H('ol', { class: 'em-nl' }, l.map((q) => H('li', null, H('b', { translate: 'no' }, q.w), H('span', { class: 'rl-tr' }, H('i', { class: q.s < 0 ? 'neg' : '', style: 'width:' + (100 * Math.abs(q.s)) / (by === 'cos' ? 1 : mx) + '%' })), H('span', { class: 'nu' }, nf(q.s, lang)), H('small', null, X.freq(q.n))))); };
    const pickWord = (label, value, on) => {
      const e = H('select', { class: 'nn-select', 'aria-label': label });
      const fill = (M, v) => { e.replaceChildren(...M.vocab.slice().sort((a, b) => a.localeCompare(b, L3)).map((x) => H('option', { value: x, selected: x === v ? '' : null }, x))); if (!M.at.has(v)) { e.value = M.vocab[0]; on(e.value, true); } };
      e.addEventListener('change', () => on(e.value));
      return { el: e, fill, value };
    };

    const BUILD = {
      text() {
        const ta = H('textarea', { class: 'rl-ta', rows: '5', maxlength: String(MAX), spellcheck: 'false', 'aria-label': X.text });
        ta.value = S.text;
        const out = H('div', { class: 'rl-out' });
        let dirty = true;
        const mark = () => { dirty = true; };
        ta.addEventListener('input', () => { S.text = ta.value.slice(0, MAX); mark(); });
        const bT = btn(X.train, 'play', () => { if (model && !model.done) { run++; model.done = true; model.epochs = Math.max(1, model.loss.length); draw(); return; } go(); });
        const label = () => { const on = model && !model.done; bT.replaceChildren(MC.ui.icon(on ? 'pause' : 'play'), H('span', null, on ? X.stop : X.train)); };
        const sl = [slide(X.d, 1, 32, 1, 'd', mark), slide(X.m, 1, 6, 1, 'm', mark), slide(X.K, 1, 10, 1, 'K', mark), slide(X.ep, 5, 60, 5, 'epochs', mark)];
        function go() { dirty = false; train(draw); label(); }
        let ro = null;
        let r = null;
        let lossEl = null;
        let rest = null;
        function frameUi() {
          ro = H('div', { class: 'readout rl-ro tk-ro' });
          r = MC.fig.readout(ro, [['V', X.roV], ['T', X.roT], ['E', X.roE], ['L', X.roL]].map(([key, lb]) => ({ key, label: lb })));
          lossEl = H('div', { class: 'tk-plot' });
          rest = H('div');
          out.replaceChildren(ro, H('h3', null, X.loss), lossEl, rest);
        }
        function draw() {
          label();
          const M = model;
          if (!M) { ro = null; out.replaceChildren(H('p', { class: 'tr-msg' }, X.short)); return; }
          if (!ro) frameUi();
          r.set('V', String(M.N));
          r.set('T', big(M.tokens));
          r.set('E', M.loss.length + ' / ' + M.epochs);
          r.set('L', M.loss.length ? nf(M.loss[M.loss.length - 1], lang) : '…');
          if (M.loss.length) { lossEl.replaceChildren(); lossPlot(lossEl, M); }
          if (!M.done || !M.loss.length) { rest.replaceChildren(H('p', { class: 'tr-note-small' }, X.wait(Math.round((100 * M.loss.length) / M.epochs)))); return; }
          const mp = H('div', { class: 'em-mapw' });
          const nb = H('div');
          const cc = H('div');
          if (!M.at.has(S.word)) S.word = mapWords(M, M.sample, lang)[0];
          const ln = M.sample ? MC.fig.check(X.lines, pref.lines, (v) => { pref.lines = v; save(); paint(); }) : null;
          rest.replaceChildren(...[H('h3', null, X.map), H('p', { class: 'tr-note-small' }, X.mapHint), ln ? ln.el : null, mp, nb, cc].filter(Boolean));
          const paint = () => {
            const share = wordMap(mp, M, (x) => { S.word = x; paint(); const f = mp.querySelector('[data-w="' + x + '"]'); if (f) f.focus({ preventScroll: true }); });
            nb.replaceChildren(H('h3', null, X.nb(lang === 'en' ? '“' + S.word + '”' : '«' + S.word + '»')), nearList(M, M.v(S.word), [S.word], 'cos', 6));
            cc.replaceChildren(concl(trainReport(M, M.sample, share, lang)));
          };
          paint();
        }
        const el = H('div', { class: 'rl-part' }, H('div', { class: 'rl-set' }, H('label', { class: 'ct-lbl' }, X.text), ta, H('p', { class: 'tr-note-small' }, X.textHint), H('div', { class: 'ct-acts' }, btn(X.sample, 'reset', () => { S.text = ta.value = corpusOf(lang); go(); })), H('div', { class: 'em-sls' }, sl.map((q) => q.el)), H('div', { class: 'ct-acts' }, bT)), out);
        return { el, show() { if (dirty || !model || model.sig !== sigOf()) go(); else draw(); }, sync() { ta.value = S.text; ['d', 'm', 'K', 'epochs'].forEach((k, i) => sl[i].set(pref[k])); dirty = true; ro = null; go(); } };
      },
      near() {
        const out = H('div', { class: 'rl-out' });
        const w1 = pickWord(X.word, S.word, (v) => { S.word = v; draw(); });
        const sel = [0, 1, 2].map((i) => pickWord(X.word, S.abc[i], (v) => { S.abc[i] = v; draw(); }));
        const top = H('div');
        const ana = H('div');
        function draw() {
          const M = model;
          if (!M || !M.done) return;
          top.replaceChildren(H('div', { class: 'em-two' }, H('div', null, H('h3', null, X.cos), nearList(M, M.v(S.word), [S.word], 'cos')), H('div', null, H('h3', null, X.dot), nearList(M, M.v(S.word), [S.word], 'dot'))), concl(nearReport(M, S.word, lang)));
          const r = W.analogy(M, ...S.abc, 5);
          ana.replaceChildren(...(r ? [nearList(M, r.vec, S.abc, 'cos', 5), concl(anaReport(M, r, S.abc, M.sample, lang))] : [H('p', { class: 'tr-msg' }, X.noWord)]));
        }
        const chips = H('div', { class: 'ct-acts' });
        const ui = [H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, X.word), w1.el), top, H('h3', null, X.anaT), H('p', null, X.anaIntro), chips, H('div', { class: 'em-abc' }, sel[0].el, H('b', null, '−'), sel[1].el, H('b', null, '+'), sel[2].el, H('b', null, '≈ ?')), ana];
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.nearIntro), out), show() {
          need(out, (M) => {
            if (!M.at.has(S.word)) S.word = M.vocab[0];
            S.abc = S.abc.map((x, i) => (M.at.has(x) ? x : M.vocab[i]));
            w1.fill(M, S.word);
            sel.forEach((q, i) => q.fill(M, S.abc[i]));
            const pre = M.sample ? [[0, 0, 1], [0, 1, 3], [1, 0, 2], [1, 3, 1]].map(([s, i, j]) => [PAIRS[s][i][1], PAIRS[s][i][0], PAIRS[s][j][0]]) : [];
            chips.replaceChildren(...pre.map((t) => btn(t[0] + ' − ' + t[1] + ' + ' + t[2], null, () => { S.abc = t.slice(); sel.forEach((q, i) => { q.el.value = t[i]; }); draw(); })));
            out.replaceChildren(...ui);
            draw();
          });
        } };
      },
      find() {
        const out = H('div', { class: 'rl-out' });
        const q = H('input', { class: 'rl-in', type: 'text', maxlength: '120', spellcheck: 'false', 'aria-label': X.query });
        q.value = S.query;
        const ta = H('textarea', { class: 'rl-ta', rows: '6', maxlength: '2000', spellcheck: 'false', 'aria-label': X.docs });
        ta.value = S.docs;
        const draw = () => need(out, (M) => {
          const docs = S.docs.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12);
          if (!docs.length || !S.query.trim()) { out.replaceChildren(); return; }
          const R = search(M, docs, S.query);
          const cell = (v, best) => H('td', { class: best ? 'em-best' : null }, H('span', { class: 'rl-tr' }, H('i', { class: v < 0 ? 'neg' : '', style: 'width:' + 100 * Math.min(1, Math.abs(v || 0)) + '%' })), H('span', { class: 'nu' }, v == null ? '–' : nf(v, lang)));
          const [a, b] = [topOf(R.rows, 'w'), topOf(R.rows, 'm')];
          out.replaceChildren(table([X.docT, X.byW, X.byM], R.rows.map((r) => H('tr', { class: 'em-fr' }, H('td', null, r.t), cell(r.w, a.w > 0 && r.i === a.i), cell(r.m, R.ok && r.i === b.i)))), concl(findReport(R, lang)));
        });
        q.addEventListener('input', () => { S.query = q.value; draw(); });
        ta.addEventListener('input', () => { S.docs = ta.value; draw(); });
        const el = H('div', { class: 'rl-part' }, H('p', null, X.findIntro), H('div', { class: 'rl-set' }, H('label', { class: 'ct-lbl' }, X.query), q, H('div', { class: 'ct-acts' }, H('span', { class: 'ct-lbl' }, X.tryQ), FIND[ix(lang)].q.map(([t]) => btn(t, null, () => { S.query = q.value = t; draw(); }))), H('label', { class: 'ct-lbl' }, X.docs), ta), out);
        return { el, show: draw };
      },
      dim() {
        const out = H('div', { class: 'rl-out' });
        const mem = H('div');
        let rows = [];
        let on = 0;
        const drawMem = () => {
          const by = BYTES.find((q) => q[0] === pref.fmt)[1];
          mem.replaceChildren(table(X.th, [64, 256, 768, 1536, 3072].map((d) => H('tr', null, [d, big(pref.V * d), big((pref.V * d * by) / 1e6) + '\u00a0' + X.mb].map((v) => H('td', null, String(v)))))));
        };
        const drawQ = () => {
          const cv = H('div', { class: 'tk-plot' });
          const leg = H('p', { class: 'rl-leg' }, H('span', null, H('i', { class: 'accent' }), X.pur), H('span', null, H('i', { class: 'warm' }), X.ana));
          out.replaceChildren(H('h3', null, X.quality), leg, cv, ...(rows.length < DIMS.length ? [H('p', { class: 'tr-note-small' }, X.wait(Math.round((100 * rows.length) / DIMS.length)))] : [table(['d', X.pur, X.ana], rows.map((r) => H('tr', null, [String(r.d), Math.round(r.p) + (lang === 'en' ? '%' : '\u00a0%'), Math.round(r.a) + (lang === 'en' ? '%' : '\u00a0%')].map((v) => H('td', null, v))))), concl(dimReport(rows, lang))]));
          if (rows.length < 2) return;
          const p = new MC.Plot(cv, { width: Math.max(280, Math.min(720, cv.clientWidth || 640)), height: 230, x: [0, DIMS.length - 1], y: [0, 108], label: X.quality });
          p.axes({ xLabel: X.dx, yLabel: X.pct, xTicks: [] });
          DIMS.forEach((d, i) => p.text(i, 0, String(d), 'tick-label', { dy: 20, anchor: 'middle' }));
          [['p', 'accent'], ['a', 'warm']].forEach(([k, c]) => { p.path(rows.map((r, i) => [i, r[k]]), 'curve ' + c); rows.forEach((r, i) => p.dot(i, r[k], c, 4)); });
        };
        function go() {
          if (rows.length === DIMS.length) { drawQ(); return; }
          const id = ++on;
          const list = W.sents(corpusOf(lang));
          rows = [];
          let M = null;
          drawQ();
          const f = () => {
            if (id !== on || !box.isConnected || pref.tab !== 'dim') return;
            if (!M) M = W.make(list, Object.assign({}, DEF, { d: DIMS[rows.length], seed: SEED }));
            if (M.step(12)) { rows.push(dimRow(M, lang)); M = null; drawQ(); }
            if (rows.length < DIMS.length) root.requestAnimationFrame(f);
          };
          root.requestAnimationFrame(f);
        }
        const sV = slide(X.V, 10000, 250000, 5000, 'V', drawMem, big);
        const sF = seg(X.fmt, BYTES.map((q) => [q[0], q[0]]), () => pref.fmt, (v) => { pref.fmt = v; save(); drawMem(); });
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.dimIntro), out, H('div', { class: 'rl-out' }, H('h3', null, X.memT), sV.el, sF.el, mem)), show() { go(); drawMem(); } };
      },
      pos() {
        const out = H('div', { class: 'rl-out' });
        const cv = doc.createElement('canvas');
        cv.className = 'em-heat';
        cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', X.mapP);
        const plot = H('div', { class: 'tk-plot' });
        const plot2 = H('div', { class: 'tk-plot' });
        const cc = H('div');
        const N = 64;
        const color = (n) => { const e = H('span', { style: 'color:var(--' + n + ')' }); box.append(e); const c = root.getComputedStyle(e).color.match(/[\d.]+/g).map(Number); e.remove(); return c; };
        function heat() {
          const d = pref.pd;
          cv.width = d;
          cv.height = N;
          const g = cv.getContext('2d');
          const im = g.createImageData(d, N);
          const [A, B, C] = ['accent', 'warm', 'bg'].map(color);
          for (let m = 0; m < N; m++) W.sinPos(m, d, pref.base).forEach((v, i) => { const t = v < 0 ? B : A; const k = Math.abs(v); for (let q = 0; q < 3; q++) im.data[4 * (m * d + i) + q] = C[q] + (t[q] - C[q]) * k; im.data[4 * (m * d + i) + 3] = 255; });
          g.putImageData(im, 0, 0);
        }
        function draw() {
          heat();
          const P = posData(pref.pm, pref.pd, pref.base);
          const w = Math.max(280, Math.min(720, plot.clientWidth || 640));
          const line = (el, a, b, label) => {
            el.replaceChildren();
            const ys = a.concat(b).map((q) => q[1]);
            const [lo, hi] = [Math.min(0, ...ys), Math.max(...ys)];
            const p = new MC.Plot(el, { width: w, height: 220, x: [-P.R, P.R], y: [lo - (hi - lo) * 0.08, hi + (hi - lo) * 0.14], label });
            p.axes({ xLabel: X.kx, yLabel: X.py });
            p.path(a, 'curve accent');
            b.filter((_, i) => i % 4 === 0).forEach((q) => p.dot(q[0], q[1], 'warm', 3.5));
          };
          line(plot, P.a, P.b, X.prod);
          line(plot2, P.ra, P.rb, X.ropeL);
          lg.replaceChildren(H('span', null, H('i', { class: 'accent' }), X.from0), H('span', null, H('i', { class: 'em-dt' }), X.fromM(pref.pm)));
          cc.replaceChildren(concl(posReport(P, pref.pm, pref.pd, lang)));
        }
        const lg = H('p', { class: 'rl-leg' });
        const s1 = seg('d', [8, 16, 32, 64].map((v) => [v, String(v)]), () => pref.pd, (v) => { pref.pd = v; save(); draw(); });
        const s2 = seg(X.base, [100, 1000, 10000].map((v) => [v, big(v)]), () => pref.base, (v) => { pref.base = v; save(); draw(); });
        const s3 = slide(X.place, 1, 60, 1, 'pm', () => draw());
        out.append(H('h3', null, X.mapP), cv, H('h3', null, X.prod), lg, plot, H('h3', null, X.ropeL), plot2, cc);
        if (MC.bus) MC.bus.on('themechange', () => { if (pref.tab === 'pos' && box.isConnected) heat(); });
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.posIntro), H('div', { class: 'rl-set' }, s1.el, s2.el, s3.el), out), show() { s1.draw(); s2.draw(); s3.set(pref.pm); draw(); } };
      },
    };
    function show(k) {
      pref.tab = k;
      save();
      tabs.querySelectorAll('button').forEach((b) => { const on = b.dataset.k === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      if (!parts[k]) { parts[k] = BUILD[k](); parts[k].el.id = uid + k; parts[k].el.setAttribute('role', 'tabpanel'); parts[k].el.setAttribute('aria-labelledby', uid + 't' + k); body.append(parts[k].el); }
      ids.forEach((q) => { if (parts[q]) parts[q].el.hidden = q !== k; });
      parts[k].show();
    }
    host.replaceChildren(box);
    const api = { show, useTask() {
      if (!task) return;
      const t = fromTask(task);
      if (t.text) S.text = t.text;
      if (t.tab === 'text' && !t.text) S.text = corpusOf(lang);
      Object.assign(pref, t.pref || {});
      save();
      const first = !parts[t.tab];
      if (t.tab === 'text' && !first) { show('text'); parts.text.sync(); } else show(t.tab);
    } };
    live.push(api);
    // обучение — только когда раздел рядом с экраном: иначе страница считала бы зря
    if (root.IntersectionObserver) { const io = new root.IntersectionObserver((e) => { if (e.some((q) => q.isIntersecting)) { io.disconnect(); if (!Object.keys(parts).length) show(pref.tab); } }, { rootMargin: '300px' }); io.observe(host); } else show(pref.tab);
    return api;
  }
  /** Что открыть из задачи: часть и настройки. */
  function fromTask(p) {
    const d = p[p.kind];
    if (p.kind === 'cooc') return { tab: 'text', text: Array(40).fill(d.tokens.join(' ')).join('. ') + '.', pref: { m: d.m, d: 2 } };
    if (p.kind === 'pos') return { tab: 'pos', pref: { base: [100, 1000, 10000].includes(d.base) ? d.base : 10000, pm: Math.max(1, d.pos[0]), pd: 8 } };
    if (p.kind === 'sent') return { tab: 'find' };
    if (p.kind === 'contrast') return { tab: 'find' };
    const dim = (d.v || d.w || (d.E || d.C)[0]).length;
    return { tab: 'text', pref: Object.assign({ d: dim }, p.kind === 'sgns' ? { K: d.U.length - 1 } : {}) };
  }
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('em-test')) return null;
    const b = MC.ui.button(TX((ctx && ctx.lang) || MC.lang).link, { small: true, icon: 'links', onclick: () => {
      task = p;
      autoMount();
      live.forEach((q) => q.useTask());
      doc.getElementById('em-test').scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('em-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, {});
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);

  MC.embedderLab = { TXT, FIND, DEF, DIMS, SEED, opt, corpusOf, mapWords, trainReport, nearReport, anaReport, search, findReport, dimRow, dimReport, posData, posReport, rotate, fromTask, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);
