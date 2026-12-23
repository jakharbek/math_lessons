/* =====================================================================================
 * Тренажёр «Токенизатор»: лаборатория «Тест Tokenizer» (MC.tokenizerLab) — раздел #tokenizer-test, <div id="tk-test">.
 *
 * Движок — MC.tokEngine (fit, fitUnigram, encode, decode): те же правила, что в задачах, только на настоящем тексте. Пять частей:
 *   text — «Обучить на тексте»: алгоритм, размер словаря, своя фраза цветными токенами, список слияний, кривая N(V);
 *   cmp  — «Четыре алгоритма»: BPE, BPE по байтам, WordPiece и Unigram с одинаковым словарём на одной фразе, сборка обратно;
 *   lang — «Цена языка»: одно и то же предложение на трёх языках при разной доле языков в обучающем тексте;
 *   edge — «Где ломается»: пробелы, числа, регистр, опечатка, похожие буквы, эмодзи — и что с ними делает словарь;
 *   size — «Размер словаря»: длина текста, параметры таблицы V·d и работа внимания N².
 * Выводы (*Report) собираются из посчитанных чисел. Текст ученика не сохраняется и не покидает браузер.
 * cardLink(p, ctx) — кнопка карточки: переносит в первую часть слова задачи.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;
  const E = MC.tokEngine;
  const ix = MC.tokTexts.ix;
  const MAX = 6000; // символов обучающего текста
  const PH = 300; // символов фразы
  const HOWS = ['bpe', 'byte', 'wp', 'uni'];

  /** Один и тот же рассказ на трёх языках: предложения параллельны. */
  const STORY = [
    'Утром дети пошли в школу. В школе было тепло и светло. Учитель открыл новую книгу и прочитал первую страницу. Дети слушали учителя и смотрели на доску. На доске была нарисована большая карта. Учитель показал на карте реки, горы и города. Дети нашли на карте свой город и свою реку. После урока дети пошли в библиотеку. В библиотеке было много книг о реках и горах. Одна девочка взяла книгу о городах, а мальчик взял книгу о море. Вечером дети читали книги дома. Мама слушала, как девочка читала о городах. Папа слушал, как мальчик читал о море. Утром дети снова пошли в школу и рассказали учителю о своих книгах.',
    'In the morning the children went to school. It was warm and light at school. The teacher opened a new book and read the first page. The children listened to the teacher and looked at the board. A big map was drawn on the board. The teacher showed the rivers, the mountains and the cities on the map. The children found their city and their river on the map. After the lesson the children went to the library. There were many books about rivers and mountains in the library. One girl took a book about cities, and a boy took a book about the sea. In the evening the children read the books at home. Mother listened to the girl reading about the cities. Father listened to the boy reading about the sea. In the morning the children went to school again and told the teacher about their books.',
    'Ertalab bolalar maktabga borishdi. Maktab iliq va yorug‘ edi. O‘qituvchi yangi kitobni ochdi va birinchi sahifani o‘qidi. Bolalar o‘qituvchini tinglashdi va doskaga qarashdi. Doskada katta xarita chizilgan edi. O‘qituvchi xaritada daryolar, tog‘lar va shaharlarni ko‘rsatdi. Bolalar xaritada o‘z shahrini va o‘z daryosini topishdi. Darsdan keyin bolalar kutubxonaga borishdi. Kutubxonada daryolar va tog‘lar haqida ko‘p kitob bor edi. Bir qiz shaharlar haqidagi kitobni oldi, bola esa dengiz haqidagi kitobni oldi. Kechqurun bolalar kitoblarni uyda o‘qishdi. Ona qizning shaharlar haqida o‘qishini tingladi. Ota bolaning dengiz haqida o‘qishini tingladi. Ertalab bolalar yana maktabga borishdi va o‘qituvchiga kitoblari haqida aytib berishdi.',
  ];
  /** Та же мысль на трёх языках: слова — и знакомые, и новые. */
  const SAME = ['Дети читали новую книгу о горах и рисовали карту.', 'The children read a new book about mountains and drew a map.', 'Bolalar tog‘lar haqidagi yangi kitobni o‘qishdi va xarita chizishdi.'];
  const REPEAT = [
    'кот сидел у окна, кот смотрел в окно, кот видел котят, котята сидели у окна. кот и котята смотрели на рыбок, рыбки смотрели на котят.',
    'low lower lowest, new newer newest, wide wider widest, slow slower slowest. the newest is the widest and the lowest is the slowest.',
    'kitob kitoblar kitoblarim, bola bolalar bolalarim, daftar daftarlar daftarlarim, maktab maktablar maktablarim. bolalar maktabda kitoblarni o‘qidi.',
  ];
  const TXT = [
    {
      link: 'Тест Tokenizer: взять слова задачи', tabsL: 'Части лаборатории', tabs: { text: 'Обучить на тексте', cmp: 'Четыре алгоритма', lang: 'Цена языка', edge: 'Где ломается', size: 'Размер словаря' },
      text: 'Обучающий текст', textHint: 'До ' + MAX + ' символов. Текст остаётся в браузере, не сохраняется и никуда не отправляется.', samples: ['Рассказ', 'Повторы'], phrase: 'Что закодировать', phrase0: 'Дети читали книгу о городах и реках.',
      how: 'Алгоритм', hows: { bpe: 'BPE', byte: 'BPE по байтам', wp: 'WordPiece', uni: 'Unigram' }, V: 'Словарь', size: 'Токенов в словаре',
      ro: { n: 'токенов во фразе', c: 'символов на токен', unk: 'неизвестных', back: 'сборка обратно' }, same: 'совпала', lost: 'с потерями', toks: 'Фраза токенами', ids: 'Номера', numbers: 'Показать номера', merges: 'Слияния по порядку', mergesN: (n, m) => 'первые ' + n + ' из ' + m, uniT: 'Самые вероятные длинные токены', curve: 'Как растёт словарь и укорачивается текст', cx: 'словарь V', cy: 'токенов N',
      concl: 'Вывод', ask: 'Обсудить с наставником', short: 'Нужно хотя бы 12 символов обучающего текста.', noPhrase: 'Впишите фразу.',
      cmpK: (k) => 'Выучено токенов сверх алфавита: ' + k + ' у каждого.', cmpIntro: 'Один обучающий текст и поровну выученных токенов. Алфавиты разные: у BPE и Unigram — символы текста, у BPE по байтам — все 256 байтов, у WordPiece — символы с ## и без. Фразу и текст можно изменить в части «Обучить на тексте».', th: ['Алгоритм', 'Алфавит', 'Словарь', 'Токенов', 'Неизвестных', 'Обратно'],
      langIntro: 'Словарь BPE по байтам обучается на рассказе, где доля английского текста задана ползунком, остальное поровну русский и узбекский. Затем одно и то же предложение кодируется на трёх языках.', enShare: 'Доля английского', langs: ['русский', 'английский', 'узбекский'], bytes: (n) => n + ' байт', chars: (n) => n + ' симв.', tokn: 'токенов', ofEn: 'к английскому',
      edgeIntro: 'Каждую строку можно изменить: токены пересчитаются сразу. Словарь — из части «Обучить на тексте».', pairN: (a, b) => a + ' → ' + b,
      cases: [['Начало текста', ' дети', 'дети', 'BPE и Unigram кодируют пробел вместе со словом, поэтому слово после пробела и слово в начале текста — разные строки. WordPiece пробелы отбрасывает.'], ['Пробелы', 'книга книга', 'книга   книга', 'BPE и Unigram сохраняют каждый пробел, для WordPiece пробелы — только границы слов.'], ['Регистр', 'дети', 'ДЕТИ', 'Заглавная и строчная буква для словаря — разные символы.'], ['Опечатка', 'учитель', 'учитлеь', 'Две буквы поменялись местами — и токены, в которые они входили, больше не подходят.'], ['Числа', '1000', '1 000', 'Для словаря число — строка цифр, а не величина; пробел внутри делит его на два слова.'], ['Похожие буквы', 'сор', 'cop', 'Во второй строке латинские c, o, p: на глаз не отличить, а символы другие.'], ['Эмодзи', '🙂', '👩‍🚀', 'Второй значок — три символа Юникода: женщина, невидимый соединитель и ракета.']],
      edge: { same: 'Токены одинаковые: модель не увидит разницы.', unkSame: 'Обе строки стали [UNK]: модель их не различит.', diff: 'Модель получит разные последовательности.', unk: (n) => 'Неизвестных символов — ' + n + ': в обучающем тексте их нет.', unkW: (n) => 'Слов, ставших [UNK], — ' + n + ': для них в словаре не хватило кусков.' },
      reset: 'Вернуть примеры', sizeIntro: 'Словарь обучается один раз до предела, а точки кривой — его начало. Каждому токену нужна строка из d чисел в таблице эмбеддингов, а внимание сравнивает каждый токен с каждым.', d: 'Ширина эмбеддинга d', sth: ['Словарь V', 'Токенов N', 'Таблица V·d', 'Пар внимания N²'],
      rep: {
        text: (o) => 'Словарь из ' + o.V + ' токенов: фраза из ' + o.chars + ' символов заняла ' + o.nT + ', в среднем ' + o.cpt + ' символа на токен.' + (o.unk && o.wp ? ' Слов, ставших [UNK], — ' + o.unk + ': для них в словаре не хватило кусков, и вернуть их обратно нельзя.' : o.unk ? ' Неизвестных: ' + o.unk + ' — таких символов нет в обучающем тексте, и вернуть их обратно нельзя.' : ' Неизвестных токенов нет.') + (o.whole ? ' Целым токеном стали слова: ' + o.whole + '.' : '') + (o.split ? ' Сильнее всего разбито: ' + o.split + '.' : ''),
        cmp: (o) => (o.min === o.max ? 'У всех четырёх поровну — ' + o.min + '.' : 'Короче всего получилось у ' + o.best + ' — ' + o.min + ', длиннее всего у ' + o.worst + ' — ' + o.max + '.') + (o.lost.length ? ' Исходный текст не восстановили: ' + o.lost.join(', ') + '.' : ' Все четыре вернули текст без потерь.') + (o.wpSpace ? ' WordPiece не хранит пробелы, поэтому при сборке они появляются и перед знаками препинания.' : ''),
        lang: (o) => 'Предложение на английском — ' + o.n[1] + ', на русском — ' + o.n[0] + ', на узбекском — ' + o.n[2] + '. ' + (o.worst > 1.05 ? 'Дороже всего ' + o.name + ': в ' + o.worst.toFixed(1).replace('.', ',') + ' раза больше токенов, чем ' + o.low + '. Во столько же раз дороже запрос, если платить за токены, и во столько же раз меньше текста входит в контекст.' : 'Разница невелика: словарь поровну поделён между языками.') + ' Русская буква занимает два байта, поэтому без своих слияний она стоит двух токенов.',
        size: (o) => 'От ' + o.V0 + ' до ' + o.V1 + ' токенов словаря текст сократился с ' + o.N0 + ' до ' + o.N1 + ', число пар внимания — в ' + o.sq + ' раза. Первая половина слияний дала ' + o.first + ' % сокращения, вторая — ' + (100 - o.first) + ' %' + (o.first > 55 ? ': дальше словарь растёт, а пользы всё меньше.' : '. Убывания здесь не видно: ' + (o.wp ? 'WordPiece выбирает пару по оценке, а не по частоте, и частые пары может слить поздно.' : 'в тексте слишком мало повторов.')),
      },
      tokens: (n) => MC.util.plural(n, 'токен', 'токена', 'токенов'),
    },
    {
      link: 'Tokenizer Test: take the words of the problem', tabsL: 'Parts of the laboratory', tabs: { text: 'Train on a text', cmp: 'Four algorithms', lang: 'The price of a language', edge: 'Where it breaks', size: 'Vocabulary size' },
      text: 'Training text', textHint: 'Up to ' + MAX + ' characters. The text stays in the browser; it is neither saved nor sent anywhere.', samples: ['A story', 'Repetitions'], phrase: 'What to encode', phrase0: 'The children read a book about cities and rivers.',
      how: 'Algorithm', hows: { bpe: 'BPE', byte: 'Byte-level BPE', wp: 'WordPiece', uni: 'Unigram' }, V: 'Vocabulary', size: 'Tokens in the vocabulary',
      ro: { n: 'tokens in the phrase', c: 'characters per token', unk: 'unknown', back: 'put back together' }, same: 'identical', lost: 'with losses', toks: 'The phrase in tokens', ids: 'Numbers', numbers: 'Show the numbers', merges: 'Merges in order', mergesN: (n, m) => 'the first ' + n + ' of ' + m, uniT: 'The most probable long tokens', curve: 'How the vocabulary grows and the text shrinks', cx: 'vocabulary V', cy: 'tokens N',
      concl: 'Conclusion', ask: 'Discuss with the tutor', short: 'At least 12 characters of training text are needed.', noPhrase: 'Type a phrase.',
      cmpK: (k) => 'Learned tokens beyond the alphabet: ' + k + ' for each.', cmpIntro: 'One training text and equally many learned tokens. The alphabets differ: BPE and Unigram have the symbols of the text, byte-level BPE all 256 bytes, WordPiece symbols with and without ##. The phrase and the text can be changed in the part “Train on a text”.', th: ['Algorithm', 'Alphabet', 'Vocabulary', 'Tokens', 'Unknown', 'Back'],
      langIntro: 'A byte-level BPE vocabulary is trained on a story in which the slider sets the share of English; the rest is Russian and Uzbek in equal parts. Then the same sentence is encoded in three languages.', enShare: 'Share of English', langs: ['Russian', 'English', 'Uzbek'], bytes: (n) => n + ' bytes', chars: (n) => n + ' chars', tokn: 'tokens', ofEn: 'to English',
      edgeIntro: 'Every line can be edited: the tokens are recomputed at once. The vocabulary comes from the part “Train on a text”.', pairN: (a, b) => a + ' → ' + b,
      cases: [['Start of the text', ' children', 'children', 'BPE and Unigram encode the space together with the word, so a word after a space and a word at the start of a text are different strings. WordPiece throws spaces away.'], ['Spaces', 'book book', 'book   book', 'BPE and Unigram keep every space; for WordPiece spaces are only word boundaries.'], ['Case', 'children', 'CHILDREN', 'For the vocabulary a capital and a small letter are different symbols.'], ['A typo', 'teacher', 'teahcer', 'Two letters changed places, and the tokens they belonged to no longer match.'], ['Numbers', '1000', '1 000', 'For the vocabulary a number is a string of digits, not a quantity; a space inside cuts it into two words.'], ['Look-alike letters', 'cop', 'сор', 'The second line has Cyrillic letters: the eye sees no difference, but the characters differ.'], ['Emoji', '🙂', '👩‍🚀', 'The second sign is three Unicode characters: a woman, an invisible joiner and a rocket.']],
      edge: { same: 'The tokens are the same: the model will not see a difference.', unkSame: 'Both lines became [UNK]: the model cannot tell them apart.', diff: 'The model gets different sequences.', unk: (n) => 'Unknown characters: ' + n + ' — the training text does not have them.', unkW: (n) => 'Words that became [UNK]: ' + n + ' — the vocabulary lacks pieces for them.' },
      reset: 'Restore the examples', sizeIntro: 'The vocabulary is trained once to the limit, and the points of the curve are its beginnings. Every token needs a row of d numbers in the embedding table, and attention compares every token with every other.', d: 'Embedding width d', sth: ['Vocabulary V', 'Tokens N', 'Table V·d', 'Attention pairs N²'],
      rep: {
        text: (o) => 'A vocabulary of ' + o.V + ' tokens: a phrase of ' + o.chars + ' characters took ' + o.nT + ', ' + o.cpt + ' characters per token on average.' + (o.unk && o.wp ? ' Words that became [UNK]: ' + o.unk + ' — the vocabulary lacks pieces for them, and they cannot be restored.' : o.unk ? ' Unknown: ' + o.unk + ' — the training text has no such characters, and they cannot be restored.' : ' There are no unknown tokens.') + (o.whole ? ' Words that became a single token: ' + o.whole + '.' : '') + (o.split ? ' Split the most: ' + o.split + '.' : ''),
        cmp: (o) => (o.min === o.max ? 'All four give the same length — ' + o.min + '.' : 'The shortest record belongs to ' + o.best + ' — ' + o.min + ', the longest to ' + o.worst + ' — ' + o.max + '.') + (o.lost.length ? ' The source text was not restored by: ' + o.lost.join(', ') + '.' : ' All four restored the text without losses.') + (o.wpSpace ? ' WordPiece does not store spaces, so when the text is put back together they also appear before punctuation marks.' : ''),
        lang: (o) => 'The sentence takes ' + o.n[1] + ' in English, ' + o.n[0] + ' in Russian and ' + o.n[2] + ' in Uzbek. ' + (o.worst > 1.05 ? 'The most expensive is ' + o.name + ': ' + o.worst.toFixed(1) + ' times as many tokens as ' + o.low + '. If you pay per token, the request costs that many times more, and that much less text fits into the context.' : 'The difference is small: the vocabulary is shared fairly among the languages.') + ' A Russian letter takes two bytes, so without merges of its own it costs two tokens.',
        size: (o) => 'From ' + o.V0 + ' to ' + o.V1 + ' vocabulary tokens the text shrank from ' + o.N0 + ' to ' + o.N1 + ', and the number of attention pairs fell by a factor of ' + o.sq + '. The first half of the merges gave ' + o.first + '% of the reduction, the second ' + (100 - o.first) + '%' + (o.first > 55 ? ': from there on the vocabulary grows while the gain keeps falling.' : '. No decline is visible here: ' + (o.wp ? 'WordPiece chooses a pair by its score, not by its count, and may merge frequent pairs late.' : 'the text has too few repetitions.')),
      },
      tokens: (n) => n + (n === 1 ? ' token' : ' tokens'),
    },
    {
      link: 'Tokenizer testi: masala so‘zlarini olish', tabsL: 'Laboratoriya qismlari', tabs: { text: 'Matnda o‘qitish', cmp: 'To‘rt algoritm', lang: 'Til narxi', edge: 'Qayerda buziladi', size: 'Lug‘at o‘lchami' },
      text: 'O‘qitish matni', textHint: MAX + ' tagacha belgi. Matn brauzerda qoladi, saqlanmaydi va hech qayerga yuborilmaydi.', samples: ['Hikoya', 'Takrorlar'], phrase: 'Nimani kodlash', phrase0: 'Bolalar shaharlar va daryolar haqida kitob o‘qishdi.',
      how: 'Algoritm', hows: { bpe: 'BPE', byte: 'Baytli BPE', wp: 'WordPiece', uni: 'Unigram' }, V: 'Lug‘at', size: 'Lug‘atdagi tokenlar',
      ro: { n: 'iboradagi tokenlar', c: 'bir tokenga belgi', unk: 'noma’lum', back: 'qayta yig‘ish' }, same: 'aynan', lost: 'yo‘qotish bilan', toks: 'Ibora tokenlarda', ids: 'Raqamlar', numbers: 'Raqamlarni ko‘rsatish', merges: 'Birlashtirishlar tartib bilan', mergesN: (n, m) => m + ' tadan dastlabki ' + n + ' tasi', uniT: 'Eng ehtimoliy uzun tokenlar', curve: 'Lug‘at qanday o‘sadi va matn qanday qisqaradi', cx: 'lug‘at V', cy: 'tokenlar N',
      concl: 'Xulosa', ask: 'Ustoz bilan muhokama qilish', short: 'O‘qitish matnida kamida 12 ta belgi kerak.', noPhrase: 'Ibora yozing.',
      cmpK: (k) => 'Alifbodan tashqari o‘rganilgan tokenlar: har birida ' + k + ' ta.', cmpIntro: 'Bitta o‘qitish matni va teng sonli o‘rganilgan tokenlar. Alifbolar turlicha: BPE va Unigram da — matn belgilari, baytli BPE da — barcha 256 bayt, WordPiece da — ## li va ## siz belgilar. Ibora va matnni «Matnda o‘qitish» qismida o‘zgartirish mumkin.', th: ['Algoritm', 'Alifbo', 'Lug‘at', 'Tokenlar', 'Noma’lum', 'Qayta'],
      langIntro: 'Baytli BPE lug‘ati hikoyada o‘qitiladi: ingliz matni ulushini surgich beradi, qolgani teng rus va o‘zbek tilida. Keyin bitta gap uch tilda kodlanadi.', enShare: 'Ingliz tili ulushi', langs: ['ruscha', 'inglizcha', 'o‘zbekcha'], bytes: (n) => n + ' bayt', chars: (n) => n + ' belgi', tokn: 'token', ofEn: 'inglizchaga nisbatan',
      edgeIntro: 'Har bir satrni o‘zgartirish mumkin: tokenlar darhol qayta hisoblanadi. Lug‘at — «Matnda o‘qitish» qismidan.', pairN: (a, b) => a + ' → ' + b,
      cases: [['Matn boshi', ' bolalar', 'bolalar', 'BPE va Unigram bo‘sh joyni so‘z bilan birga kodlaydi, shuning uchun bo‘sh joydan keyingi so‘z va matn boshidagi so‘z — turli satrlar. WordPiece bo‘sh joylarni tashlab yuboradi.'], ['Bo‘sh joylar', 'kitob kitob', 'kitob   kitob', 'BPE va Unigram har bir bo‘sh joyni saqlaydi, WordPiece uchun ular faqat so‘z chegarasi.'], ['Harf kattaligi', 'bolalar', 'BOLALAR', 'Lug‘at uchun bosh va kichik harf — turli belgilar.'], ['Imlo xatosi', 'kitobni', 'kitboni', 'Ikki harf o‘rin almashdi — ular kirgan tokenlar endi mos kelmaydi.'], ['Sonlar', '1000', '1 000', 'Lug‘at uchun son — kattalik emas, raqamlar satri; ichidagi bo‘sh joy uni ikki so‘zga bo‘ladi.'], ['Tutuq belgisi', 'o‘qidi', 'o\'qidi', 'Birinchi satrda ‘ (U+2018), ikkinchisida oddiy apostrof: o‘qish bir xil, belgilar boshqa.'], ['Emoji', '🙂', '👩‍🚀', 'Ikkinchi belgi — uchta Unicode belgisi: ayol, ko‘rinmas bog‘lovchi va raketa.']],
      edge: { same: 'Tokenlar bir xil: model farqni ko‘rmaydi.', unkSame: 'Ikkala satr ham [UNK] bo‘ldi: model ularni ajrata olmaydi.', diff: 'Model turli ketma-ketliklarni oladi.', unk: (n) => 'Noma’lum belgilar — ' + n + ' ta: o‘qitish matnida ular yo‘q.', unkW: (n) => '[UNK] ga aylangan so‘zlar — ' + n + ' ta: lug‘atda ular uchun bo‘laklar yetmadi.' },
      reset: 'Misollarni qaytarish', sizeIntro: 'Lug‘at bir marta chegaragacha o‘qitiladi, egri chiziq nuqtalari — uning boshi. Har bir tokenga embedding jadvalida d ta sonli satr kerak, diqqat esa har bir tokenni har biri bilan solishtiradi.', d: 'Embedding kengligi d', sth: ['Lug‘at V', 'Tokenlar N', 'Jadval V·d', 'Diqqat juftliklari N²'],
      rep: {
        text: (o) => o.V + ' tokenli lug‘at: ' + o.chars + ' belgili ibora ' + o.nT + ' egalladi, o‘rtacha bir tokenga ' + o.cpt + ' belgi.' + (o.unk && o.wp ? ' [UNK] ga aylangan so‘zlar — ' + o.unk + ' ta: lug‘atda ular uchun bo‘laklar yetmadi, ularni qaytarib bo‘lmaydi.' : o.unk ? ' Noma’lum: ' + o.unk + ' — o‘qitish matnida bunday belgilar yo‘q, ularni qaytarib bo‘lmaydi.' : ' Noma’lum token yo‘q.') + (o.whole ? ' Butun token bo‘lgan so‘zlar: ' + o.whole + '.' : '') + (o.split ? ' Eng ko‘p bo‘lingani: ' + o.split + '.' : ''),
        cmp: (o) => (o.min === o.max ? 'To‘rttalasida ham teng — ' + o.min + '.' : 'Eng qisqa yozuv — ' + o.best + ' da, ' + o.min + ', eng uzuni — ' + o.worst + ' da, ' + o.max + '.') + (o.lost.length ? ' Asl matnni tiklay olmadi: ' + o.lost.join(', ') + '.' : ' To‘rttalasi ham matnni yo‘qotishsiz qaytardi.') + (o.wpSpace ? ' WordPiece bo‘sh joylarni saqlamaydi, shuning uchun yig‘ishda ular tinish belgilari oldida ham paydo bo‘ladi.' : ''),
        lang: (o) => 'Gap inglizchada ' + o.n[1] + ', ruschada ' + o.n[0] + ', o‘zbekchada ' + o.n[2] + '. ' + (o.worst > 1.05 ? 'Eng qimmati ' + o.name + ': ' + o.low + 'dan ' + o.worst.toFixed(1).replace('.', ',') + ' baravar ko‘p token. Token uchun to‘lansa, so‘rov ham shuncha baravar qimmat bo‘ladi va kontekstga kamroq matn sig‘adi.' : 'Farq kichik: lug‘at tillar orasida adolatli bo‘lingan.') + ' Rus harfi ikki bayt egallaydi, shuning uchun o‘z birlashtirishlarisiz u ikki token turadi.',
        size: (o) => 'Lug‘at ' + o.V0 + ' tokendan ' + o.V1 + ' ga o‘sganda matn ' + o.N0 + ' dan ' + o.N1 + ' ga qisqardi, diqqat juftliklari soni ' + o.sq + ' baravar kamaydi. Birlashtirishlarning birinchi yarmi qisqarishning ' + o.first + ' % ini, ikkinchisi ' + (100 - o.first) + ' % ini berdi' + (o.first > 55 ? ': bundan keyin lug‘at o‘sadi, foyda esa kamayib boradi.' : '. Bu yerda kamayish ko‘rinmaydi: ' + (o.wp ? 'WordPiece juftlikni chastota emas, baho bo‘yicha tanlaydi va ko‘p uchraydiganlarini kech birlashtirishi mumkin.' : 'matnda takrorlar juda kam.')),
      },
      tokens: (n) => n + ' ta token',
    },
  ];
  const TX = (l) => TXT[ix(l)];
  const clean = (s, n) => E.chars(String(s || '').normalize('NFC')).slice(0, n).join('');
  const num = (v, lang, d = 2) => { const s = String(+v.toFixed(d)); return lang === 'en' ? s : s.replace('.', ','); };
  const big = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

  /* ------------------------------------ расчёт ------------------------------------ */
  const LIMIT = 600; // слияний сверх алфавита
  const fitOf = (text, how, size) => (how === 'uni' ? E.fitUnigram(text, size) : E.fit(text, size, how));
  const baseOf = (text, how) => (how === 'uni' ? new Set(E.preSplit(text).flatMap(E.chars)).size : E.fit(text, 0, how).base);
  /** Границы ползунка: алфавит и предел, где больше нечего сливать. */
  function rangeOf(text, how) {
    if (how === 'uni') { const b = new Set(E.chars(text)).size; return [b, Math.max(b + 1, Math.min(b + LIMIT, b + Math.round(E.chars(text).length / 3)))]; }
    const m = E.fit(text, 1e9, how);
    const top = m.merges.length > LIMIT ? m.base + LIMIT : m.vocab.length;
    return [m.base, Math.max(m.base + 1, top)];
  }
  const inPhrase = (m, text) => E.encode(m, text);
  /** Сборка обратно: true — посимвольно та же строка. */
  const backOk = (m, text, toks) => E.decode(m, toks) === text;
  const wordsIn = (s) => String(s).match(/ ?[\p{L}\p{M}‘’'ʻʼ]+/gu) || [];
  function textReport(m, phrase, lang) {
    const t = inPhrase(m, phrase);
    const ws = [...new Set(wordsIn(phrase))].map((w) => { const q = E.encode(m, w); return { w: w.trim(), k: q.length, unk: q.some((x) => x.unk) }; });
    const whole = ws.filter((x) => x.k === 1 && !x.unk && E.chars(x.w).length > 1).map((x) => x.w);
    const top = ws.slice().sort((a, b) => b.k - a.k)[0];
    const show = (w) => (lang === 'en' ? '“' + w + '”' : '«' + w + '»');
    const L = E.chars(phrase).length;
    return TX(lang).rep.text({ wp: m.how === 'wp', V: m.vocab.length, chars: L, nT: TX(lang).tokens(t.length), cpt: num(L / t.length, lang, 1), unk: t.filter((x) => x.unk).length, whole: whole.slice(0, 6).map(show).join(', '), split: top && top.k > 2 ? show(top.w) + ' — ' + TX(lang).tokens(top.k) : '' });
  }
  /** Сравнение на равных: у каждого алгоритма свой алфавит и по k выученных токенов (не больше, чем сможет самый бедный). */
  function compare(text, phrase, k) {
    const top = HOWS.map((how) => fitOf(text, how, baseOf(text, how) + k));
    const K = Math.min(...top.map((m) => m.vocab.length - m.base));
    return HOWS.map((how, i) => {
      const m = top[i].vocab.length - top[i].base === K ? top[i] : fitOf(text, how, top[i].base + K);
      const t = inPhrase(m, phrase);
      return { how, m, t, n: t.length, unk: t.filter((x) => x.unk).length, ok: backOk(m, phrase, t) };
    });
  }
  function cmpReport(R, lang) {
    const X = TX(lang);
    const s = R.slice().sort((a, b) => a.n - b.n);
    const wp = R.find((r) => r.how === 'wp');
    return X.rep.cmp({ best: s.filter((r) => r.n === s[0].n).map((r) => X.hows[r.how]).join(', '), min: X.tokens(s[0].n), worst: s.filter((r) => r.n === s[3].n).map((r) => X.hows[r.how]).join(', '), max: X.tokens(s[3].n), lost: R.filter((r) => !r.ok).map((r) => X.hows[r.how]), wpSpace: !wp.ok && !wp.unk });
  }
  /** Обучающий текст с долей английского q: всего около N символов. */
  function mix(q, N = 2100) {
    const take = (s, n) => { let out = ''; while (out.length < n) out += (out ? ' ' : '') + s; return out.slice(0, Math.round(n)); };
    return [q > 0 ? take(STORY[1], N * q) : '', q < 1 ? take(STORY[0], (N * (1 - q)) / 2) : '', q < 1 ? take(STORY[2], (N * (1 - q)) / 2) : ''].filter(Boolean).join(' ');
  }
  function langTax(q, size) {
    const m = E.fit(mix(q), size, 'byte');
    return { m, rows: SAME.map((s, i) => { const t = E.encode(m, s); return { i, s, t, n: t.length, bytes: E.toBytes(s).length, chars: E.chars(s).length }; }) };
  }
  function langReport(R, lang) {
    const n = R.rows.map((r) => r.n);
    const w = n.indexOf(Math.max(...n));
    const b = n.indexOf(Math.min(...n));
    return TX(lang).rep.lang({ n: n.map((x) => TX(lang).tokens(x)), worst: n[w] / n[b], name: TX(lang).langs[w], low: TX(lang).langs[b] });
  }
  function sizeTable(m, d) {
    const H0 = m.hist;
    const k = Math.min(6, H0.length - 1);
    return Array.from({ length: k + 1 }, (_, i) => H0[Math.round((i * (H0.length - 1)) / Math.max(1, k))]).map(([V, N]) => ({ V, N, par: V * d, sq: N * N }));
  }
  function sizeReport(m, lang) {
    const h = m.hist;
    const [V0, N0] = h[0];
    const [V1, N1] = h[h.length - 1];
    const mid = h[Math.floor((h.length - 1) / 2)][1];
    return TX(lang).rep.size({ wp: m.how === 'wp', V0, V1, N0, N1, sq: num((N0 / N1) ** 2, lang, 1), first: Math.round((100 * (N0 - mid)) / Math.max(1, N0 - N1)) });
  }
  /** Что вышло у пары строк «Где ломается»: одинаковы ли токены и сколько неизвестных — по посчитанному, а не по заготовке. */
  function edgeReport(m, a, b, lang) {
    const [x, y] = [a, b].map((s) => E.encode(m, s));
    const G = TX(lang).edge;
    const same = x.length === y.length && x.every((q, i) => q.t === y[i].t);
    const unk = [...x, ...y].filter((q) => q.unk).length;
    if (same) return unk && x.every((q) => q.unk) && a !== b ? G.unkSame : G.same;
    return G.diff + (unk ? ' ' + (m.how === 'wp' ? G.unkW : G.unk)(unk) : '');
  }
  /** Текст и фраза из задачи. */
  function fromTask(p) {
    const d = p[p.kind];
    if (d.words && d.words[0].n) return { how: p.kind === 'bpe' ? 'bpe' : 'wp', text: d.words.map((x) => Array(Math.min(x.n, 60)).fill(x.w).join(' ')).join(' '), phrase: d.words.map((x) => x.w).join(' ') };
    if (p.kind === 'unigram') return { how: 'uni', phrase: d.word };
    if (p.kind === 'utf8') return { how: 'byte', phrase: d.text };
    return { how: p.kind === 'wpenc' ? 'wp' : 'bpe', phrase: d.words.join(' ') };
  }

  /* ------------------------------------ интерфейс ------------------------------------ */
  let task = null;
  const live = [];
  function mount(host, o = {}) {
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const pref = Object.assign({ tab: 'text', how: 'bpe', size: 0.7, share: 0.8, vl: 420, d: 512, ids: false }, MC.storage.get('tk-lab', {}) || {});
    const save = () => MC.storage.set('tk-lab', pref);
    const S = { text: STORY[ix(lang)], phrase: X.phrase0, cases: X.cases.map((c) => [c[1], c[2]]) };
    const btn = (t, icon, fn) => MC.ui.button(t, { small: true, icon, onclick: fn });
    const seg = (label, opts, get, set) => {
      const g = H('div', { class: 'tr-seg ct-seg', role: 'radiogroup', 'aria-label': label });
      const draw = () => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === get())));
      g.append(...opts.map(([v, t]) => { const b = H('button', { type: 'button', role: 'radio', 'data-v': v }, t); b.addEventListener('click', () => { if (get() !== v) { set(v); draw(); } }); return b; }));
      draw();
      const el = H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, label), g);
      return { el, draw };
    };
    const concl = (t) => H('div', { class: 'rl-con' }, H('span', { class: 'ct-lbl' }, X.concl), H('p', null, t), MC.assistant ? btn(X.ask, 'chat', () => MC.assistant.ask(X.ask, t)) : null);
    /** Токены подряд: соседние — разных цветов, неизвестный — рамкой. */
    const toksEl = (m, list, ids) => H('div', { class: 'tk-line', translate: 'no' }, list.map((q, i) => H('span', { class: 'tk-c' + (i % 4) + (q.unk ? ' unk' : ''), title: ids && !q.unk ? '№ ' + E.idOf(m, q) : null }, H('b', null, MC.tokViews.show(q.unk && q.raw ? q.raw : q.s)), ids ? H('small', null, q.unk ? '[UNK]' : String(E.idOf(m, q))) : null)));
    const table = (th, body) => H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, th.map((t) => H('th', null, t)))), H('tbody', null, body)));
    const later = (fn, ms = 180) => { let id = null; return () => { root.clearTimeout(id); id = root.setTimeout(fn, ms); }; };
    const box = H('div', { class: 'rl tk-lab' });
    const uid = MC.util.uid('kl');
    const ids = Object.keys(X.tabs);
    if (!ids.includes(pref.tab)) pref.tab = 'text';
    if (!HOWS.includes(pref.how)) pref.how = 'bpe';
    const parts = {};
    const tabs = H('div', { class: 'tr-seg rl-tabs', role: 'tablist', 'aria-label': X.tabsL }, ids.map((k) => {
      const b = H('button', { type: 'button', role: 'tab', id: uid + 't' + k, 'aria-controls': uid + k, 'data-k': k }, X.tabs[k]);
      b.addEventListener('click', () => show(k));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = ids[(ids.indexOf(k) + d + ids.length) % ids.length]; show(n); tabs.querySelector('[data-k="' + n + '"]').focus(); });
      return b;
    }));
    const body = H('div', { class: 'rl-body' });
    box.append(tabs, body);
    /** Модель первой части: её словарём пользуется и «Где ломается». */
    let model = null;
    let range = [1, 2];
    const sizeV = () => Math.round(range[0] + pref.size * (range[1] - range[0]));
    const train = () => { const t = S.text; if (E.chars(t.trim()).length < 12) { model = null; return; } range = rangeOf(t, pref.how); model = fitOf(t, pref.how, sizeV()); };

    const BUILD = {
      text() {
        const ta = H('textarea', { class: 'rl-ta', rows: '5', maxlength: String(MAX), spellcheck: 'false', 'aria-label': X.text }, S.text);
        ta.value = S.text;
        const ph = H('input', { class: 'rl-in', type: 'text', maxlength: String(PH), spellcheck: 'false', 'aria-label': X.phrase, value: S.phrase });
        const out = H('div', { class: 'rl-out' });
        const range1 = H('div');
        let sl = null;
        const retrain = () => { train(); drawRange(); draw(); };
        const soon = later(retrain, 350);
        const soonV = later(() => { if (model) model = fitOf(S.text, pref.how, sizeV()); draw(); }, 60);
        ta.addEventListener('input', () => { S.text = clean(ta.value, MAX); soon(); });
        ph.addEventListener('input', () => { S.phrase = clean(ph.value, PH); draw(); });
        const how = seg(X.how, HOWS.map((k) => [k, X.hows[k]]), () => pref.how, (v) => { pref.how = v; save(); retrain(); });
        function drawRange() {
          if (!model) { range1.replaceChildren(); return; }
          sl = MC.fig.slider({ label: X.size, min: range[0], max: range[1], step: 1, value: sizeV(), fmt: (v) => String(v), oninput: (v) => { pref.size = (v - range[0]) / (range[1] - range[0]); save(); soonV(); } });
          sl.el.classList.add('rl-sl');
          range1.replaceChildren(sl.el);
        }
        function draw() {
          if (!model) { out.replaceChildren(H('p', { class: 'tr-msg' }, X.short)); return; }
          if (!S.phrase.trim()) { out.replaceChildren(H('p', { class: 'tr-msg' }, X.noPhrase)); return; }
          const t = inPhrase(model, S.phrase);
          const ro = H('div', { class: 'readout rl-ro tk-ro' });
          const r = MC.fig.readout(ro, Object.entries(X.ro).map(([key, label]) => ({ key, label })));
          const ok = backOk(model, S.phrase, t);
          r.set('n', String(t.length));
          r.set('c', num(E.chars(S.phrase).length / t.length, lang, 2));
          r.set('unk', String(t.filter((q) => q.unk).length));
          r.set('back', ok ? X.same : X.lost);
          const chk = MC.fig.check(X.numbers, pref.ids, (v) => { pref.ids = v; save(); draw(); });
          const mg = model.how === 'uni'
            ? [H('h3', null, X.uniT), H('ol', { class: 'tk-ml', translate: 'no' }, model.vocab.filter((q) => E.chars(q).length > 1).sort((a, b) => model.p.get(b) - model.p.get(a)).slice(0, 24).map((q) => H('li', null, H('b', null, MC.tokViews.show(q)), H('small', null, num(100 * model.p.get(q), lang, 2) + (lang === 'en' ? '%' : '\u00a0%')))))]
            : model.merges.length ? [H('h3', null, X.merges, H('small', { class: 'tr-note-small' }, ' — ' + X.mergesN(Math.min(24, model.merges.length), model.merges.length))), H('ol', { class: 'tk-ml', translate: 'no' }, model.merges.slice(0, 24).map(([a, b, n]) => { const f = model.how === 'byte' ? E.showBytes : (q) => q; return H('li', null, H('b', null, MC.tokViews.show(f(a)) + ' + ' + MC.tokViews.show(f(b))), H('small', null, '×' + n)); }))] : [];
          const cv = H('div', { class: 'tk-plot' });
          out.replaceChildren(ro, H('h3', null, X.toks), toksEl(model, t, pref.ids), chk.el, ...mg, ...(model.hist && model.hist.length > 2 ? [H('h3', null, X.curve), cv] : []), concl(textReport(model, S.phrase, lang)));
          if (cv.isConnected) curve(cv, model.hist);
        }
        const el = H('div', { class: 'rl-part' },
          H('div', { class: 'rl-set' }, H('label', { class: 'ct-lbl' }, X.text), ta, H('p', { class: 'tr-note-small' }, X.textHint),
            H('div', { class: 'ct-acts' }, [STORY, REPEAT].map((t, i) => btn(X.samples[i], null, () => { S.text = ta.value = t[ix(lang)]; retrain(); }))), how.el, range1, H('label', { class: 'ct-lbl' }, X.phrase), ph), out);
        return { el, show() { if (!model) train(); drawRange(); draw(); }, sync() { ta.value = S.text; ph.value = S.phrase; how.draw(); retrain(); } };
      },
      cmp() {
        const out = H('div', { class: 'rl-out' });
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.cmpIntro), out), show() {
          if (!model) train();
          if (!model || !S.phrase.trim()) { out.replaceChildren(H('p', { class: 'tr-msg' }, model ? X.noPhrase : X.short)); return; }
          const R = compare(S.text, S.phrase, Math.max(1, sizeV() - range[0]));
          out.replaceChildren(H('p', null, H('b', null, X.cmpK(R[0].m.vocab.length - R[0].m.base))), table(X.th, R.map((r) => H('tr', null, H('td', null, X.hows[r.how]), H('td', null, String(r.m.base)), H('td', null, String(r.m.vocab.length)), H('td', null, String(r.n)), H('td', null, String(r.unk)), H('td', null, r.ok ? X.same : X.lost)))),
            ...R.map((r) => H('div', { class: 'tk-cmp' }, H('h3', null, X.hows[r.how]), toksEl(r.m, r.t, false))), concl(cmpReport(R, lang)));
        } };
      },
      lang() {
        const out = H('div', { class: 'rl-out' });
        const draw = () => {
          const R = langTax(pref.share, pref.vl);
          const mx = Math.max(...R.rows.map((r) => r.n));
          out.replaceChildren(...R.rows.map((r) => H('div', { class: 'tk-tax' }, H('div', { class: 'tk-taxh' }, H('b', null, X.langs[r.i]), H('span', null, X.chars(r.chars) + ', ' + X.bytes(r.bytes)), H('span', { class: 'tk-taxn' }, X.tokens(r.n) + (r.i === 1 ? '' : ', ×' + num(r.n / R.rows[1].n, lang, 2) + ' ' + X.ofEn))),
            H('div', { class: 'rl-tr' }, H('i', { class: r.i === 1 ? '' : 'on', style: 'width:' + (100 * r.n) / mx + '%' })), toksEl(R.m, r.t, false))), concl(langReport(R, lang)));
        };
        const go = later(draw, 80);
        const s1 = MC.fig.slider({ label: X.enShare, min: 0, max: 100, step: 5, value: Math.round(pref.share * 100), fmt: (v) => v + (lang === 'en' ? '%' : '\u00a0%'), oninput: (v) => { pref.share = v / 100; save(); go(); } });
        const s2 = MC.fig.slider({ label: X.size, min: 256, max: 700, step: 4, value: pref.vl, fmt: (v) => String(v), oninput: (v) => { pref.vl = v; save(); go(); } });
        [s1, s2].forEach((s) => s.el.classList.add('rl-sl'));
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.langIntro), H('div', { class: 'rl-set' }, s1.el, s2.el), out), show: draw };
      },
      edge() {
        const list = H('div', { class: 'rl-out' });
        const draw = () => {
          if (!model) train();
          if (!model) { list.replaceChildren(H('p', { class: 'tr-msg' }, X.short)); return; }
          list.replaceChildren(...X.cases.map(([name, , , why], i) => {
            const cnt = H('span', { class: 'tk-taxn' });
            const fine = H('p', { class: 'tk-fine' });
            /** Пояснение примера — пока строки не правили; итог — всегда по посчитанным токенам. */
            const note = () => { const [a, b] = S.cases[i]; fine.textContent = (a === X.cases[i][1] && b === X.cases[i][2] ? why + ' ' : '') + (a && b ? edgeReport(model, a, b, lang) : ''); };
            const rows = [0, 1].map((k) => {
              const inp = H('input', { class: 'tk-txt', type: 'text', maxlength: '60', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', value: S.cases[i][k], 'aria-label': name + ' ' + (k + 1) });
              const t = H('div');
              const upd = () => { t.replaceChildren(toksEl(model, S.cases[i][k] ? E.encode(model, S.cases[i][k]) : [], false)); cnt.textContent = X.pairN(E.encode(model, S.cases[i][0]).length, X.tokens(E.encode(model, S.cases[i][1]).length)); note(); };
              inp.addEventListener('input', () => { S.cases[i][k] = clean(inp.value, 60); upd(); });
              return { el: H('div', { class: 'tk-er' }, inp, t), upd };
            });
            rows.forEach((r) => r.upd());
            return H('div', { class: 'tk-edge' }, H('div', { class: 'tk-taxh' }, H('b', null, name), cnt), rows.map((r) => r.el), fine);
          }), H('div', { class: 'ct-acts' }, btn(X.reset, 'reset', () => { S.cases = X.cases.map((c) => [c[1], c[2]]); draw(); })));
        };
        const how = seg(X.how, HOWS.map((k) => [k, X.hows[k]]), () => pref.how, (v) => { pref.how = v; save(); train(); draw(); });
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.edgeIntro), how.el, list), show() { how.draw(); draw(); } };
      },
      size() {
        const out = H('div', { class: 'rl-out' });
        const draw = () => {
          const how = pref.how === 'uni' ? 'bpe' : pref.how;
          if (E.chars(S.text.trim()).length < 12) { out.replaceChildren(H('p', { class: 'tr-msg' }, X.short)); return; }
          const m = E.fit(S.text, rangeOf(S.text, how)[1], how);
          const cv = H('div', { class: 'tk-plot' });
          out.replaceChildren(H('h3', null, X.curve, H('small', { class: 'tr-note-small' }, ' — ' + X.hows[how])), cv, table(X.sth, sizeTable(m, pref.d).map((r) => H('tr', null, [r.V, r.N, r.par, r.sq].map((v) => H('td', null, big(v)))))), concl(sizeReport(m, lang)));
          curve(cv, m.hist);
        };
        const d = seg(X.d, [64, 512, 4096].map((v) => [String(v), String(v)]), () => String(pref.d), (v) => { pref.d = +v; save(); draw(); });
        return { el: H('div', { class: 'rl-part' }, H('p', null, X.sizeIntro), d.el, out), show: draw };
      },
    };
    function curve(cv, hist) {
      const w = Math.max(280, Math.min(720, cv.clientWidth || 640));
      const [a, b] = [hist[0], hist[hist.length - 1]];
      const p = new MC.Plot(cv, { width: w, height: 240, x: [a[0], b[0]], y: [0, a[1] * 1.18], label: X.curve });
      p.axes({ xLabel: X.cx, yLabel: X.cy });
      p.path(hist, 'curve accent');
      p.dot(b[0], b[1], 'accent', 4.5);
    }
    function show(k) {
      pref.tab = k;
      save();
      tabs.querySelectorAll('button').forEach((b) => { const on = b.dataset.k === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      if (!parts[k]) { parts[k] = BUILD[k](); parts[k].el.id = uid + k; parts[k].el.setAttribute('role', 'tabpanel'); parts[k].el.setAttribute('aria-labelledby', uid + 't' + k); body.append(parts[k].el); }
      ids.forEach((q) => { if (parts[q]) parts[q].el.hidden = q !== k; });
      parts[k].show();
    }
    host.replaceChildren(box);
    show(pref.tab);
    const api = { useTask() {
      if (!task) return;
      const d = fromTask(task);
      if (d.text) S.text = d.text;
      S.phrase = d.phrase;
      pref.how = d.how;
      if (d.text) pref.size = 1;
      save();
      model = null;
      show('text');
      parts.text.sync();
    } };
    live.push(api);
    return api;
  }
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('tk-test')) return null;
    const b = MC.ui.button(TX((ctx && ctx.lang) || MC.lang).link, { small: true, icon: 'links', onclick: () => {
      task = p;
      autoMount();
      live.forEach((q) => q.useTask());
      doc.getElementById('tk-test').scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('tk-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, {});
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);

  MC.tokenizerLab = { TXT, STORY, SAME, REPEAT, HOWS, MAX, fitOf, rangeOf, backOk, compare, mix, langTax, sizeTable, textReport, cmpReport, langReport, sizeReport, edgeReport, fromTask, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);
