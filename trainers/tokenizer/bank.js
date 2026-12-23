/* =====================================================================================
 * Тренажёр «Токенизатор»: встроенный набор задач. Числа проверяет tokenizertrainer.test.js: каждая задача проходит validate
 * на трёх языках, решается эталоном, типичные ошибки действительно неверны. Слова некоторых задач свои у каждого языка (by).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const w = (s) => s.split(' ').map((x) => { const [a, n] = x.split(':'); return { w: a, n: Number(n) }; });
  const c = (s) => s.split(' ').map((x) => { const [t, n] = x.split(':'); return { t, n: Number(n) }; });
  /** Данные задачи по языку страницы: слова — на языке ученика (validate берёт свой язык). */
  const by = (f, ru, en, uz) => ({ ru: f(ru), en: f(en), uz: f(uz) });
  const m = (s) => s.split(', ').map((x) => x.split(' '));

  MC.tokenizerBank = [
    {
      key: 'tk-bpe-first', kind: 'bpe', level: 1, bpe: { words: w('hug:10 pug:5 pun:12'), K: 1, end: false },
      title: t3('Первое слияние', 'The first merge', 'Birinchi birlashtirish'),
      story: t3('В тексте три разных слова. Найдите пару букв, с которой BPE начнёт словарь.', 'The text has three different words. Find the pair of letters BPE starts its vocabulary with.', 'Matnda uchta turli so‘z bor. BPE lug‘atni boshlaydigan harflar juftligini toping.'),
      idea: t3('Частота пары — это сумма частот слов, а не число слов.', 'The count of a pair is a sum of word frequencies, not the number of words.', 'Juftlik chastotasi so‘zlar soni emas, so‘z chastotalari yig‘indisi.'),
    },
    {
      key: 'tk-bpe-hug', kind: 'bpe', level: 2, bpe: { words: w('hug:10 pug:5 pun:12 bun:4 hugs:5'), K: 3, end: false },
      title: t3('Три слияния: hug, pug, pun', 'Three merges: hug, pug, pun', 'Uchta birlashtirish: hug, pug, pun'),
      story: t3('Классический учебный корпус: пять слов с частотами. Обучите словарь из трёх новых токенов.', 'A classic textbook corpus: five words with frequencies. Train a vocabulary of three new tokens.', 'Klassik o‘quv korpusi: chastotali beshta so‘z. Uchta yangi tokenli lug‘atni o‘qiting.'),
      idea: t3('После слияния меняются частоты только соседних пар.', 'After a merge only the neighbouring pairs change their counts.', 'Birlashtirishdan keyin faqat qo‘shni juftliklar chastotasi o‘zgaradi.'),
    },
    {
      key: 'tk-bpe-paper', kind: 'bpe', level: 3, bpe: { words: w('low:5 lower:2 newest:6 widest:3'), K: 4, end: true },
      title: t3('Пример из статьи 2016 года', 'The example from the 2016 paper', '2016-yilgi maqoladagi misol'),
      story: t3('Слова low, lower, newest, widest — корпус из статьи Сеннрих, Хэддоу и Бёрч. Здесь у каждого слова есть знак конца.', 'The words low, lower, newest, widest are the corpus of the paper by Sennrich, Haddow and Birch. Every word has an end mark here.', 'low, lower, newest, widest so‘zlari — Sennrich, Haddow va Birch maqolasidagi korpus. Bu yerda har bir so‘zda oxiri belgisi bor.'),
      idea: t3('Знак конца слова даёт отдельный токен для окончания: est в конце слова.', 'The end mark gives endings their own token: est at the end of a word.', 'So‘z oxiri belgisi qo‘shimchaga alohida token beradi: so‘z oxiridagi est.'),
    },
    {
      key: 'tk-bpe-tie', kind: 'bpe', level: 2, bpe: by((x) => ({ words: w(x), K: 2, end: false }), 'кот:4 рот:4 кит:3', 'cat:4 hat:4 cut:3', 'non:4 son:4 nok:3'),
      title: t3('Равные частоты', 'Equal counts', 'Teng chastotalar'),
      story: t3('На каждом шаге внимательно сравните частоты: возможна ничья.', 'Compare the counts carefully at every step: a tie is possible.', 'Har qadamda chastotalarni diqqat bilan solishtiring: durang bo‘lishi mumkin.'),
      idea: t3('Правило для ничьей нужно заранее: иначе две программы обучат разные словари.', 'The tie rule must be fixed in advance: otherwise two programs train different vocabularies.', 'Durang qoidasi oldindan kerak: aks holda ikki dastur turli lug‘at o‘rganadi.'),
    },
    {
      key: 'tk-bpe-banana', kind: 'bpe', level: 3, bpe: by((x) => ({ words: w(x), K: 2, end: false }), 'банан:5 панама:3', 'banana:5 panama:3', 'banan:5 panama:3'),
      title: t3('Повтор внутри слова', 'A repetition inside a word', 'So‘z ichida takror'),
      story: t3('Одна и та же пара встречается в слове дважды.', 'The same pair occurs in a word twice.', 'Bitta juftlik so‘zda ikki marta uchraydi.'),
      idea: t3('Каждое вхождение пары в слово считается отдельно и отдельно заменяется.', 'Every occurrence of a pair in a word is counted and replaced separately.', 'Juftlikning so‘zdagi har bir uchrashi alohida sanaladi va alohida almashtiriladi.'),
    },
    {
      key: 'tk-bpe-uzbek', kind: 'bpe', level: 2, bpe: { words: w('kitob:6 kitoblar:4 maktab:5'), K: 3, end: false },
      title: t3('Узбекские слова: kitob, kitoblar', 'Uzbek words: kitob, kitoblar', 'kitob, kitoblar, maktab'),
      story: t3('В узбекском окончания присоединяются к основе: kitob — книга, kitoblar — книги, maktab — школа.', 'Uzbek attaches endings to the stem: kitob — a book, kitoblar — books, maktab — a school.', 'O‘zbek tilida qo‘shimchalar o‘zakka ulanadi: kitob, kitoblar, maktab.'),
      idea: t3('BPE собирает общую основу, хотя ничего не знает о грамматике.', 'BPE collects the common stem although it knows nothing about grammar.', 'BPE grammatikani bilmasa ham, umumiy o‘zakni yig‘adi.'),
    },
    {
      key: 'tk-enc-hugs', kind: 'bpeenc', level: 1, bpeenc: { base: 'b g h n p s u'.split(' '), merges: m('u g, u n, h ug'), words: ['hugs', 'bug'], end: false },
      title: t3('Закодируйте hugs и bug', 'Encode hugs and bug', 'hugs va bug ni kodlang'),
      story: t3('Словарь обучен на других словах. Слова bug в них не было.', 'The vocabulary was trained on other words. The word bug was not among them.', 'Lug‘at boshqa so‘zlarda o‘qitilgan. bug so‘zi ular orasida yo‘q edi.'),
      idea: t3('Незнакомое слово собирается из знакомых кусков.', 'An unknown word is built from known pieces.', 'Notanish so‘z tanish bo‘laklardan yig‘iladi.'),
    },
    {
      key: 'tk-enc-order', kind: 'bpeenc', level: 2, bpeenc: { base: 'e l n o r s t w _'.split(' '), merges: m('e s, es t, est _, l o, lo w, e r'), words: ['lowest'], end: true },
      title: t3('Слово, которого не было: lowest', 'A word never seen: lowest', 'Uchramagan so‘z: lowest'),
      story: t3('Словарь обучен на low, lower, newest, widest. Закодируйте новое слово.', 'The vocabulary was trained on low, lower, newest, widest. Encode a new word.', 'Lug‘at low, lower, newest, widest so‘zlarida o‘qitilgan. Yangi so‘zni kodlang.'),
      idea: t3('Правила применяются в порядке обучения, а не слева направо.', 'Rules are applied in the order of training, not from left to right.', 'Qoidalar chapdan o‘ngga emas, o‘qitish tartibida qo‘llanadi.'),
    },
    {
      key: 'tk-enc-trap', kind: 'bpeenc', level: 3, bpeenc: by(([base, mm, ww]) => ({ base: base.split(' '), merges: m(mm), words: ww.split(' '), end: false }),
        ['а в д о р с', 'в о, д а, с в, во д, а р, вод а, во р', 'свода двор'], ['e h o r s t', 't h, h e, e r, th er, s he, o th', 'other she'], ['a h r s', 's h, h a, a r, sh a, h ar, s a', 'shahar sahar']),
      title: t3('Соперники: св и во', 'Rivals: th and he', 'Raqiblar: ha va ar'),
      story: t3('Буква в может уйти и к левому соседу, и к правому. Решает порядок правил.', 'The letter h can join either its left or its right neighbour. The order of the rules decides.', 'a harfi chap qo‘shnisiga ham, o‘ngiga ham ketishi mumkin. Buni qoidalar tartibi hal qiladi.'),
      idea: t3('Раннее правило забирает букву, и позднее уже не срабатывает.', 'An earlier rule takes the letter, and the later one no longer applies.', 'Oldingi qoida harfni olib qo‘yadi, keyingisi endi ishlamaydi.'),
    },
    {
      key: 'tk-wp-first', kind: 'wptrain', level: 2, wptrain: { words: w('hug:10 pug:5 pun:12 bun:4 hugs:5'), K: 1 },
      title: t3('WordPiece против BPE', 'WordPiece versus BPE', 'WordPiece va BPE'),
      story: t3('Тот же корпус, что в задаче BPE. Но слияние выбирают по оценке, а не по частоте.', 'The same corpus as in the BPE problem. But the merge is chosen by the score, not by the count.', 'BPE masalasidagi korpusning o‘zi. Lekin birlashtirish chastota emas, baho bo‘yicha tanlanadi.'),
      idea: t3('Оценка предпочитает редкие токены, которые почти всегда стоят вместе.', 'The score prefers rare tokens that nearly always stand together.', 'Baho deyarli doim birga turadigan kam uchraydigan tokenlarni afzal ko‘radi.'),
    },
    {
      key: 'tk-wp-two', kind: 'wptrain', level: 3, wptrain: by((x) => ({ words: w(x), K: 2 }), 'дом:8 домик:3 том:6', 'cat:8 cats:3 hat:6', 'non:8 nonvoy:3 son:6'),
      title: t3('Два слияния WordPiece', 'Two WordPiece merges', 'Ikki WordPiece birlashtirishi'),
      story: t3('Слова дом, домик, том. После первого слияния частоты токенов меняются.', 'The words cat, cats, hat. After the first merge the token counts change.', 'non, nonvoy, son so‘zlari. Birinchi birlashtirishdan keyin token chastotalari o‘zgaradi.'),
      idea: t3('После слияния пересчитывают не только пары, но и знаменатели.', 'After a merge not only the pairs but also the denominators are recounted.', 'Birlashtirishdan keyin faqat juftliklar emas, maxrajlar ham qayta sanaladi.'),
    },
    {
      key: 'tk-wpe-hugs', kind: 'wpenc', level: 1, wpenc: { vocab: '[UNK] b h p ##g ##n ##s ##u ##gs hu hug'.split(' '), words: ['hugs', 'bugs'] },
      title: t3('Самый длинный кусок: hugs и bugs', 'The longest piece: hugs and bugs', 'Eng uzun bo‘lak: hugs va bugs'),
      story: t3('Словарь WordPiece уже готов. Разбейте два похожих слова.', 'The WordPiece vocabulary is ready. Split two similar words.', 'WordPiece lug‘ati tayyor. Ikkita o‘xshash so‘zni bo‘ling.'),
      idea: t3('Жадный поиск берёт самое длинное совпадение слева, и похожие слова разбиваются по-разному.', 'The greedy search takes the longest match from the left, so similar words split differently.', 'Ochko‘z qidiruv chapdan eng uzun moslikni oladi, o‘xshash so‘zlar turlicha bo‘linadi.'),
    },
    {
      key: 'tk-wpe-unk', kind: 'wpenc', level: 2, wpenc: by(([v, ww]) => ({ vocab: v.split(' '), words: ww.split(' ') }),
        ['[UNK] мо море ##р ##ре ##я ##ск ##ой ##к', 'морской моряна'], ['[UNK] se sea ##a ##s ##si ##side ##de ##w', 'seaside seaweed'], ['[UNK] deng dengiz ##iz ##c ##ch ##chi ##g', 'dengizchi dengizga']),
      title: t3('Когда появляется [UNK]', 'When [UNK] appears', '[UNK] qachon paydo bo‘ladi'),
      story: t3('Два слова с общим началом. Проверьте каждое место до конца слова.', 'Two words with a common beginning. Check every place to the end of the word.', 'Boshi umumiy ikki so‘z. Har bir joyni so‘z oxirigacha tekshiring.'),
      idea: t3('Одна незнакомая буква превращает всё слово в [UNK].', 'One unknown letter turns the whole word into [UNK].', 'Bitta notanish harf butun so‘zni [UNK] ga aylantiradi.'),
    },
    {
      key: 'tk-uni-hug', kind: 'unigram', level: 1, unigram: { toks: c('h:15 u:36 g:20 hu:15 ug:20 hug:15'), word: 'hug', em: false },
      title: t3('Витерби на слове hug', 'Viterbi on the word hug', 'hug so‘zida Viterbi'),
      story: t3('Словарь из шести токенов с частотами. Слово можно записать четырьмя способами.', 'A vocabulary of six tokens with counts. The word can be written in four ways.', 'Chastotali olti tokenli lug‘at. So‘zni to‘rt usulda yozish mumkin.'),
      idea: t3('Короткое разбиение обычно выигрывает: в сумме меньше отрицательных слагаемых.', 'A short segmentation usually wins: the sum has fewer negative terms.', 'Qisqa bo‘linish odatda yutadi: yig‘indida manfiy qo‘shiluvchilar kamroq.'),
    },
    {
      key: 'tk-uni-tradeoff', kind: 'unigram', level: 2, unigram: by(([x, word]) => ({ toks: c(x), word, em: false }),
        ['н:20 о:60 с:30 к:35 но:14 со:18 ок:12 нос:3 сок:5', 'носок'], ['c:20 a:50 r:40 p:18 e:60 t:45 car:9 pet:6 et:14 carp:1', 'carpet'], ['k:30 i:55 t:35 o:50 b:25 ki:12 ob:9 kit:3 tob:5', 'kitob']),
      title: t3('Редкий длинный токен', 'A rare long token', 'Kam uchraydigan uzun token'),
      story: t3('В словаре есть и длинный, но редкий токен, и частые короткие.', 'The vocabulary has a long but rare token as well as frequent short ones.', 'Lug‘atda uzun, lekin kam uchraydigan token ham, ko‘p uchraydigan qisqalari ham bor.'),
      idea: t3('Длинный токен выигрывает, только если он не слишком редкий.', 'A long token wins only if it is not too rare.', 'Uzun token juda kam uchramasagina yutadi.'),
    },
    {
      key: 'tk-uni-em', kind: 'unigram', level: 3, unigram: { toks: c('a:4 b:2 ab:3 ba:1'), word: 'aba', em: true },
      title: t3('Один шаг обучения EM', 'One EM training step', 'Bitta EM o‘qitish qadami'),
      story: t3('Слово aba записывается тремя способами. Обновите вероятности токенов.', 'The word aba is written in three ways. Update the token probabilities.', 'aba so‘zi uch usulda yoziladi. Token ehtimolliklarini yangilang.'),
      idea: t3('EM раздаёт каждое слово токенам пропорционально вероятности разбиений.', 'EM shares every word among tokens in proportion to the probabilities of the segmentations.', 'EM har bir so‘zni bo‘linishlar ehtimolligiga mutanosib tarzda tokenlarga bo‘lib beradi.'),
    },
    {
      key: 'tk-u8-two', kind: 'utf8', level: 1, utf8: { text: 'Aé' },
      title: t3('Один байт и два байта', 'One byte and two bytes', 'Bir bayt va ikki bayt'),
      story: t3('Буква A и буква é с надстрочным знаком.', 'The letter A and the accented letter é.', 'A harfi va ustki belgili é harfi.'),
      idea: t3('Латинская буква занимает байт, буква со знаком — уже два.', 'A Latin letter takes one byte, a letter with an accent already two.', 'Lotin harfi bir bayt, belgili harf esa ikki bayt egallaydi.'),
    },
    {
      key: 'tk-u8-cyr', kind: 'utf8', level: 2, utf8: { text: 'Я‘€' },
      title: t3('Кириллица, апостроф и евро', 'Cyrillic, an apostrophe and the euro', 'Kirill harfi, apostrof va yevro'),
      story: t3('Русская буква Я, узбекский знак ‘ из букв o‘ и g‘ и знак евро.', 'A Cyrillic capital letter, the Uzbek mark ‘ from the letters o‘ and g‘, and the euro sign.', 'Kirill bosh harfi, o‘ va g‘ harflaridagi ‘ belgisi va yevro belgisi.'),
      idea: t3('Знак в букве o‘ стоит три байта — больше, чем сама буква.', 'The mark in the letter o‘ costs three bytes — more than the letter itself.', 'o‘ harfidagi belgi uch bayt turadi — harfning o‘zidan ko‘p.'),
    },
    {
      key: 'tk-u8-emoji', kind: 'utf8', level: 3, utf8: { text: '🐱' },
      title: t3('Эмодзи из четырёх байтов', 'An emoji of four bytes', 'To‘rt baytli emoji'),
      story: t3('Один значок — кошка. Сколько байтов увидит токенизатор?', 'One little picture — a cat. How many bytes will the tokenizer see?', 'Bitta belgi — mushuk. Tokenizator nechta bayt ko‘radi?'),
      idea: t3('Один символ может стать четырьмя токенами.', 'One character may become four tokens.', 'Bitta belgi to‘rtta tokenga aylanishi mumkin.'),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
