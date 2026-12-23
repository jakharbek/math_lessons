/* =====================================================================================
 * Тренажёр «Токенизатор»: тексты на трёх языках — названия форматов и шагов, вступления, подсказки, типичные ошибки,
 * проверка задачи, условие, памятка, смысл шага и таблица итога. Подключается после help.js, до toktr.js.
 * Строка таблицы — тройка [ru, en, uz]; TeX — только в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.tokEngine;
  const TK = MC.tok;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const { tt, segTex, trainable } = TK;
  const ix = (lang) => Math.max(0, LG.indexOf(lang));
  const m$ = (s) => '$' + s + '$';
  /** {ключ: [ru, en, uz]} → {ru: {ключ: …}, en: …, uz: …}. */
  const split = (o) => { const r = { ru: {}, en: {}, uz: {} }; Object.keys(o).forEach((k) => LG.forEach((l, i) => { r[l][k] = o[k][i]; })); return r; };

  /* ------------------------------------ названия ------------------------------------ */
  const KIND = split({
    bpe: ['Обучение BPE', 'Training BPE', 'BPE ni o‘qitish'],
    bpeenc: ['Кодирование BPE', 'Encoding with BPE', 'BPE bilan kodlash'],
    wptrain: ['Обучение WordPiece', 'Training WordPiece', 'WordPiece ni o‘qitish'],
    wpenc: ['Кодирование WordPiece', 'Encoding with WordPiece', 'WordPiece bilan kodlash'],
    unigram: ['Unigram и Витерби', 'Unigram and Viterbi', 'Unigram va Viterbi'],
    utf8: ['Байты UTF-8', 'UTF-8 bytes', 'UTF-8 baytlari'],
  });
  const KDESC = split({
    bpe: [R`Частоты пар $f(a,b)$, самое частое слияние, новые разбиения, длина текста $N_t$ и словарь $V_t$.`, R`Pair counts $f(a,b)$, the most frequent merge, new segmentations, the text length $N_t$ and the vocabulary $V_t$.`, R`Juftliklar chastotalari $f(a,b)$, eng ko‘p uchragan birlashtirish, yangi bo‘linishlar, matn uzunligi $N_t$ va lug‘at $V_t$.`],
    bpeenc: ['Новое слово по готовому списку слияний: какое правило сейчас, что получилось, номера токенов.', 'A new word with a ready merge list: which rule applies now, what comes out, the token ids.', 'Tayyor birlashtirishlar ro‘yxati bo‘yicha yangi so‘z: hozir qaysi qoida, nima chiqdi, token raqamlari.'],
    wptrain: [R`Оценка $s = \frac{f(a,b)}{f(a)\,f(b)}$ вместо частоты: почему побеждает не самая частая пара.`, R`The score $s = \frac{f(a,b)}{f(a)\,f(b)}$ instead of the count: why the most frequent pair does not win.`, R`Chastota o‘rniga $s = \frac{f(a,b)}{f(a)\,f(b)}$ bahosi: nega eng ko‘p uchragan juftlik yutmaydi.`],
    wpenc: ['Жадный поиск самого длинного куска, знаки ## и [UNK].', 'Greedy search for the longest piece, the ## marks and [UNK].', 'Eng uzun bo‘lakni ochko‘z qidirish, ## belgilari va [UNK].'],
    unigram: [R`Вероятности токенов, лучшее разбиение алгоритмом Витерби; по желанию — шаг обучения EM.`, R`Token probabilities, the best segmentation by the Viterbi algorithm; optionally an EM training step.`, R`Token ehtimolliklari, Viterbi algoritmi bilan eng yaxshi bo‘linish; ixtiyoriy — EM o‘qitish qadami.`],
    utf8: ['Номер символа Юникода → байты: приставки, деление на 64, шестнадцатеричная запись.', 'A Unicode character number → bytes: prefixes, division by 64, hexadecimal form.', 'Unicode belgisi raqami → baytlar: old qo‘shimchalar, 64 ga bo‘lish, o‘n oltilik yozuv.'],
  });

  /* ------------------------------------ шаги ------------------------------------ */
  const T3 = {
    ru: {
      bpeS: 'Алфавит и начальная длина', wpS: 'Частоты символов', pairs: (t, wp) => (wp ? 'Слияние ' + t + ': частоты и оценки пар' : t === 1 ? 'Слияние 1: частоты всех пар' : 'Слияние ' + t + ': пары, частота которых изменилась'),
      merge: (t) => 'Слияние ' + t + ': выбор и новые разбиения', bpeE: 'Итог: токенов на слово и сжатие',
      enc: (i, w, n) => (n > 1 ? '«' + w + '», ' : '') + (n > 1 ? 'правило ' : 'Правило ') + i, ids: 'Номера токенов',
      wpw: (i, w) => '«' + w + '», кусок ' + i, wpd: 'Разбиения и номера токенов',
      uniZ: 'Вероятности токенов и логарифмы', uniV: (j, w) => 'Витерби, место ' + j + ': начало «' + w + '»', uniB: 'Разбиение с конца слова',
      uniF: R`Все разбиения: суммы слева $\alpha$`, uniG: R`Все разбиения: суммы справа $\beta$`, uniC: 'Ожидаемые числа токенов', uniN: 'Новые вероятности (шаг EM)',
      u8: (c, U) => 'Символ «' + c + '» (U = ' + U + ')', u8e: 'Длина строки в байтах',
    },
    en: {
      bpeS: 'The alphabet and the initial length', wpS: 'Symbol counts', pairs: (t, wp) => (wp ? 'Merge ' + t + ': pair counts and scores' : t === 1 ? 'Merge 1: counts of all pairs' : 'Merge ' + t + ': pairs whose count changed'),
      merge: (t) => 'Merge ' + t + ': the choice and the new segmentations', bpeE: 'Result: tokens per word and compression',
      enc: (i, w, n) => (n > 1 ? '“' + w + '”, ' : '') + (n > 1 ? 'rule ' : 'Rule ') + i, ids: 'Token ids',
      wpw: (i, w) => '“' + w + '”, piece ' + i, wpd: 'Segmentations and token ids',
      uniZ: 'Token probabilities and logarithms', uniV: (j, w) => 'Viterbi, place ' + j + ': the beginning “' + w + '”', uniB: 'The segmentation from the end of the word',
      uniF: R`All segmentations: sums from the left $\alpha$`, uniG: R`All segmentations: sums from the right $\beta$`, uniC: 'Expected token counts', uniN: 'New probabilities (an EM step)',
      u8: (c, U) => 'The character “' + c + '” (U = ' + U + ')', u8e: 'The length of the string in bytes',
    },
    uz: {
      bpeS: 'Alifbo va boshlang‘ich uzunlik', wpS: 'Belgilar chastotalari', pairs: (t, wp) => (wp ? t + '-birlashtirish: juftliklar chastotasi va bahosi' : t === 1 ? '1-birlashtirish: barcha juftliklar chastotalari' : t + '-birlashtirish: chastotasi o‘zgargan juftliklar'),
      merge: (t) => t + '-birlashtirish: tanlov va yangi bo‘linishlar', bpeE: 'Yakun: so‘zga tokenlar va siqish',
      enc: (i, w, n) => (n > 1 ? '«' + w + '», ' : '') + i + '-qoida', ids: 'Token raqamlari',
      wpw: (i, w) => '«' + w + '», ' + i + '-bo‘lak', wpd: 'Bo‘linishlar va token raqamlari',
      uniZ: 'Token ehtimolliklari va logarifmlar', uniV: (j, w) => 'Viterbi, ' + j + '-joy: «' + w + '» boshi', uniB: 'So‘z oxiridan bo‘linish',
      uniF: R`Barcha bo‘linishlar: chapdan yig‘indilar $\alpha$`, uniG: R`Barcha bo‘linishlar: o‘ngdan yig‘indilar $\beta$`, uniC: 'Tokenlarning kutilgan sonlari', uniN: 'Yangi ehtimolliklar (EM qadami)',
      u8: (c, U) => '«' + c + '» belgisi (U = ' + U + ')', u8e: 'Satrning baytlardagi uzunligi',
    },
  };

  /* ------------------------------------ вступления шагов ------------------------------------ */
  const INTRO = split({
    'bpe.s': [R`Пока каждый токен — один символ. Сколько разных символов в корпусе ($V_0$) и сколько токенов занимает весь текст ($N_0$)?`, R`So far every token is one symbol. How many different symbols does the corpus have ($V_0$) and how many tokens does the whole text take ($N_0$)?`, R`Hozircha har bir token — bitta belgi. Korpusda nechta turli belgi bor ($V_0$) va butun matn nechta token egallaydi ($N_0$)?`],
    'bpe.p': [R`Для каждой пары соседних токенов сложите частоты слов, в которых она стоит. Пишите выражением через $c_1, c_2, \dots$ — имена под полями. Если показаны не все пары, остальные не изменились с прошлого шага.`, R`For every pair of neighbouring tokens add the frequencies of the words that contain it. You may write an expression with $c_1, c_2, \dots$ — the names are under the boxes. If not all pairs are shown, the others have not changed since the previous step.`, R`Har bir qo‘shni tokenlar juftligi uchun u bor so‘zlar chastotalarini qo‘shing. $c_1, c_2, \dots$ orqali ifoda yozsa bo‘ladi — nomlar maydonlar ostida. Hamma juftliklar ko‘rsatilmagan bo‘lsa, qolganlari oldingi qadamdan beri o‘zgarmagan.`],
    'bpe.m': ['Самая частая пара становится новым токеном. Замените её во всех словах и пересчитайте длину текста.', 'The most frequent pair becomes a new token. Replace it in all words and recount the text length.', 'Eng ko‘p uchragan juftlik yangi tokenga aylanadi. Uni barcha so‘zlarda almashtiring va matn uzunligini qayta hisoblang.'],
    'bpe.e': ['Что дало обучение: сколько токенов теперь приходится на слово и во сколько раз текст короче посимвольного.', 'What the training gave: how many tokens a word takes now and how many times shorter the text is than symbol by symbol.', 'O‘qitish nima berdi: endi so‘zga nechta token to‘g‘ri keladi va matn belgilab yozilganidan necha marta qisqa.'],
    'wpt.s': [R`WordPiece делит слово на первую букву и продолжения с $\texttt{\#\#}$. Для оценок понадобится частота каждого такого символа.`, R`WordPiece splits a word into the first letter and continuations marked $\texttt{\#\#}$. The scores need the count of every such symbol.`, R`WordPiece so‘zni birinchi harf va $\texttt{\#\#}$ belgili davomlarga bo‘ladi. Baholar uchun har bir shunday belgi chastotasi kerak.`],
    'wpt.p': [R`Оценка пары — её частота, делённая на произведение частот её токенов. Если показаны не все пары, остальные не изменились.`, R`The score of a pair is its count divided by the product of the counts of its tokens. If not all pairs are shown, the others have not changed.`, R`Juftlik bahosi — uning chastotasi tokenlari chastotalari ko‘paytmasiga bo‘lingani. Hamma juftliklar ko‘rsatilmagan bo‘lsa, qolganlari o‘zgarmagan.`],
    'wpt.m': ['Сливается пара с наибольшей оценкой. Запишите новые разбиения и частоты токенов, которые изменились.', 'The pair with the largest score is merged. Write the new segmentations and the token counts that changed.', 'Bahosi eng katta juftlik birlashadi. Yangi bo‘linishlarni va o‘zgargan token chastotalarini yozing.'],
    'enc.r': ['Из соседних пар слова выберите ту, что стоит в списке слияний раньше всех, и склейте её.', 'Among the neighbouring pairs of the word choose the one that comes first in the merge list and join it.', 'So‘zning qo‘shni juftliklaridan birlashtirishlar ro‘yxatida eng oldin turganini tanlab, yopishtiring.'],
    'enc.d': [R`Больше ни одно правило не подходит. Замените токены номерами: символ — место в алфавите с нуля, слитый токен — $A + r$.`, R`No rule applies any more. Replace the tokens with numbers: a symbol — its place in the alphabet from zero, a merged token — $A + r$.`, R`Boshqa hech bir qoida mos kelmaydi. Tokenlarni raqamlar bilan almashtiring: belgi — alifbodagi o‘rni noldan, birlashtirilgan token — $A + r$.`],
    'wpe.w': ['С текущего места ищите в словаре самый длинный подходящий кусок. Внутри слова кусок ищут с ## впереди.', 'From the current place look for the longest matching piece in the vocabulary. Inside the word pieces are looked up with ## in front.', 'Joriy joydan lug‘atdagi eng uzun mos bo‘lakni qidiring. So‘z ichida bo‘lak oldida ## bilan qidiriladi.'],
    'wpe.d': ['Соберите токены каждого слова и найдите их номера в словаре (счёт с нуля).', 'Collect the tokens of every word and find their numbers in the vocabulary (counting from zero).', 'Har bir so‘z tokenlarini yig‘ing va ularning lug‘atdagi raqamlarini toping (noldan sanab).'],
    'uni.z': ['Unigram считает токены независимыми: вероятность разбиения — произведение вероятностей токенов. Начните с вероятностей и их логарифмов.', 'Unigram treats tokens as independent: the probability of a segmentation is the product of token probabilities. Start with the probabilities and their logarithms.', 'Unigram tokenlarni bog‘liqsiz deb oladi: bo‘linish ehtimolligi — token ehtimolliklari ko‘paytmasi. Ehtimolliklar va logarifmlaridan boshlang.'],
    'uni.v': ['Какой токен может быть последним в этом начале слова? Для каждого сложите лучшую сумму до него и его логарифм, затем возьмите наибольшее.', 'Which token can be the last in this beginning of the word? For each add the best sum before it and its logarithm, then take the largest.', 'So‘zning shu boshida qaysi token oxirgi bo‘lishi mumkin? Har biri uchun undan oldingi eng yaxshi yig‘indi va logarifmini qo‘shing, keyin eng kattasini oling.'],
    'uni.b': ['Пройдите по пометкам «последний токен» с конца слова к началу и запишите разбиение.', 'Follow the “last token” marks from the end of the word to the beginning and write the segmentation.', '«Oxirgi token» belgilari bo‘yicha so‘z oxiridan boshiga boring va bo‘linishni yozing.'],
    'uni.f': [R`Для обучения нужны все разбиения сразу. $\alpha_j$ — суммарная вероятность всех способов записать первые $j$ букв.`, R`Training needs all segmentations at once. $\alpha_j$ is the total probability of all ways to write the first $j$ letters.`, R`O‘qitish uchun barcha bo‘linishlar birdan kerak. $\alpha_j$ — birinchi $j$ harfni yozishning barcha usullari umumiy ehtimolligi.`],
    'uni.g': [R`То же с другой стороны: $\beta_i$ — вероятность дописать слово с места $i$ до конца.`, R`The same from the other side: $\beta_i$ is the probability of finishing the word from place $i$.`, R`Boshqa tomondan ham xuddi shunday: $\beta_i$ — so‘zni $i$ joydan oxirigacha yozib tugatish ehtimolligi.`],
    'uni.c': [R`Доля разбиений, в которых токен стоит на своём месте: слева $\alpha$, сам токен, справа $\beta$ — и всё делить на вероятность слова.`, R`The share of segmentations where the token stands at its place: $\alpha$ on the left, the token itself, $\beta$ on the right — all divided by the probability of the word.`, R`Token o‘z joyida turgan bo‘linishlar ulushi: chapda $\alpha$, tokenning o‘zi, o‘ngda $\beta$ — hammasi so‘z ehtimolligiga bo‘linadi.`],
    'uni.n': ['Новая вероятность токена — его доля среди ожидаемых токенов. Это один шаг алгоритма EM, которым учат Unigram.', 'The new probability of a token is its share among the expected tokens. This is one step of the EM algorithm used to train Unigram.', 'Tokenning yangi ehtimolligi — kutilgan tokenlar orasidagi ulushi. Bu Unigram o‘qitiladigan EM algoritmining bir qadami.'],
    'u8.c': ['По номеру символа узнайте число байтов, затем разрежьте номер на куски по 6 бит (деление на 64) и прибавьте приставки.', 'Use the character number to find the number of bytes, then cut the number into 6-bit pieces (division by 64) and add the prefixes.', 'Belgi raqamidan baytlar sonini toping, keyin raqamni 6 bitlik bo‘laklarga kesing (64 ga bo‘lish) va old qo‘shimchalarni qo‘shing.'],
    'u8.e': ['Сложите байты всех символов: такую длину видит байтовый токенизатор до слияний.', 'Add the bytes of all characters: this is the length a byte-level tokenizer sees before merges.', 'Barcha belgilar baytlarini qo‘shing: bayt darajasidagi tokenizator birlashtirishlargacha shu uzunlikni ko‘radi.'],
  });

  const HINT = split({
    'bpe.s': ['Выпишите все символы слов: без повторов — это словарь, с повторами и умноженные на частоту слова — длина текста.', 'Write out all symbols of the words: without repetitions they are the vocabulary, with repetitions times the word frequency — the text length.', 'So‘zlarning barcha belgilarini yozing: takrorsiz — lug‘at, takrorlari bilan so‘z chastotasiga ko‘paytirilsa — matn uzunligi.'],
    'bpe.p': ['Идите по словам: отметьте, в каких из них токены пары стоят рядом, и сложите частоты именно этих слов.', 'Go through the words: mark those where the tokens of the pair are neighbours and add the frequencies of exactly these words.', 'So‘zlarni ko‘rib chiqing: juftlik tokenlari yonma-yon turganlarini belgilang va aynan shu so‘zlar chastotalarini qo‘shing.'],
    'bpe.m': ['Сравните частоты всех пар этого шага. В словах замените только выбранную пару; каждая замена делает текст короче на один токен.', 'Compare the counts of all pairs of this step. Replace only the chosen pair in the words; each replacement makes the text one token shorter.', 'Shu qadamning barcha juftliklari chastotalarini solishtiring. So‘zlarda faqat tanlangan juftlikni almashtiring; har bir almashtirish matnni bitta tokenga qisqartiradi.'],
    'bpe.e': ['Слов в тексте — сумма частот. Сжатие — начальная длина, делённая на конечную.', 'The number of words in the text is the sum of the frequencies. Compression is the initial length divided by the final one.', 'Matndagi so‘zlar soni — chastotalar yig‘indisi. Siqish — boshlang‘ich uzunlik oxirgisiga bo‘lingani.'],
    'wpt.s': ['Символ с ## и символ без ## — разные. Для каждого сложите частоты слов, где он есть.', 'A symbol with ## and one without it are different. For each add the frequencies of the words that contain it.', '## li va ## siz belgi — turli. Har biri uchun u bor so‘zlar chastotalarini qo‘shing.'],
    'wpt.p': ['Сначала частота пары, потом разделите её на обе частоты токенов.', 'First the count of the pair, then divide it by both token counts.', 'Avval juftlik chastotasi, keyin uni ikkala token chastotasiga bo‘ling.'],
    'wpt.m': ['Наибольшая оценка бывает у редких токенов, которые почти всегда стоят вместе. После слияния частоты обоих токенов уменьшаются.', 'The largest score often belongs to rare tokens that nearly always stand together. After the merge the counts of both tokens go down.', 'Eng katta baho ko‘pincha deyarli doim birga turadigan kam uchraydigan tokenlarda bo‘ladi. Birlashtirishdan keyin ikkala token chastotasi kamayadi.'],
    'enc.r': ['Читайте список слияний сверху вниз и остановитесь на первом правиле, пара которого стоит в слове рядом.', 'Read the merge list from top to bottom and stop at the first rule whose pair stands together in the word.', 'Birlashtirishlar ro‘yxatini yuqoridan pastga o‘qing va juftligi so‘zda yonma-yon turgan birinchi qoidada to‘xtang.'],
    'enc.d': [R`Алфавит нумеруется с нуля и занимает номера от 0 до $A - 1$; первое слияние получает номер $A$.`, R`The alphabet is numbered from zero and takes the numbers from 0 to $A - 1$; the first merge gets the number $A$.`, R`Alifbo noldan raqamlanadi va 0 dan $A - 1$ gacha raqamlarni oladi; birinchi birlashtirish $A$ raqamini oladi.`],
    'wpe.w': ['Начните с самого длинного остатка слова и отбрасывайте буквы справа. Первое совпадение со словарём — ответ.', 'Start with the longest rest of the word and drop letters from the right. The first match with the vocabulary is the answer.', 'So‘zning eng uzun qoldig‘idan boshlab o‘ngdan harflarni tashlang. Lug‘at bilan birinchi moslik — javob.'],
    'wpe.d': ['Если хотя бы одно место слова осталось без куска, всё слово — [UNK]. Номер токена — сколько токенов стоит в словаре перед ним.', 'If at least one place of the word is left without a piece, the whole word is [UNK]. The token number is how many tokens stand before it in the vocabulary.', 'So‘zning biror joyi bo‘laksiz qolsa, butun so‘z — [UNK]. Token raqami — lug‘atda undan oldin turgan tokenlar soni.'],
    'uni.z': [R`Сложите частоты всего словаря, затем делите. Логарифмы можно писать прямо: ln(p3).`, R`Add the counts of the whole vocabulary, then divide. Logarithms can be written directly: ln(p3).`, R`Butun lug‘at chastotalarini qo‘shing, keyin bo‘ling. Logarifmlarni to‘g‘ridan-to‘g‘ri yozsa bo‘ladi: ln(p3).`],
    'uni.v': ['Числа отрицательные: наибольшее — то, что ближе к нулю. Один длинный токен часто выгоднее двух коротких: меньше слагаемых.', 'The numbers are negative: the largest is the closest to zero. One long token is often better than two short ones: fewer terms.', 'Sonlar manfiy: eng kattasi — nolga eng yaqini. Bitta uzun token ko‘pincha ikkita qisqadan foydali: qo‘shiluvchilar kam.'],
    'uni.b': ['Последний токен слова известен из последнего шага. Отступите на его длину и прочитайте пометку на этом месте.', 'The last token of the word is known from the last step. Step back by its length and read the mark at that place.', 'So‘zning oxirgi tokeni oxirgi qadamdan ma’lum. Uning uzunligicha orqaga qayting va o‘sha joydagi belgini o‘qing.'],
    'uni.f': [R`Как Витерби, только вместо максимума — сумма, а вместо логарифмов — сами вероятности. $\alpha_0 = 1$.`, R`Like Viterbi, but with a sum instead of the maximum and probabilities instead of logarithms. $\alpha_0 = 1$.`, R`Viterbi kabi, faqat maksimum o‘rniga yig‘indi, logarifmlar o‘rniga ehtimolliklarning o‘zi. $\alpha_0 = 1$.`],
    'uni.g': [R`Начинайте с предпоследнего места: $\beta_L = 1$, дальше — к началу слова.`, R`Start from the last but one place: $\beta_L = 1$, then go to the beginning of the word.`, R`Oxirgidan oldingi joydan boshlang: $\beta_L = 1$, keyin so‘z boshiga qarab.`],
    'uni.c': [R`Найдите все места токена в слове. Для каждого перемножьте $\alpha$ слева, $p$ и $\beta$ справа; крайние $\alpha_0$ и $\beta_L$ равны 1.`, R`Find all places of the token in the word. For each multiply $\alpha$ on the left, $p$ and $\beta$ on the right; the outer $\alpha_0$ and $\beta_L$ equal 1.`, R`Tokenning so‘zdagi barcha joylarini toping. Har biri uchun chapdagi $\alpha$, $p$ va o‘ngdagi $\beta$ ni ko‘paytiring; chetdagi $\alpha_0$ va $\beta_L$ 1 ga teng.`],
    'uni.n': ['Разделите каждое ожидаемое число на их сумму: новые вероятности складываются в 1.', 'Divide every expected count by their sum: the new probabilities add up to 1.', 'Har bir kutilgan sonni ularning yig‘indisiga bo‘ling: yangi ehtimolliklar yig‘indisi 1.'],
    'u8.c': ['Последний байт хранит младшие 6 бит — остаток от деления на 64. Приставки: 128 у продолжений, 192, 224 или 240 у первого байта.', 'The last byte keeps the lowest 6 bits — the remainder of the division by 64. Prefixes: 128 for continuations; 192, 224 or 240 for the first byte.', 'Oxirgi bayt kichik 6 bitni — 64 ga bo‘lishdagi qoldiqni saqlaydi. Old qo‘shimchalar: davom baytlarida 128, birinchi baytda 192, 224 yoki 240.'],
    'u8.e': ['Сложите числа байтов по символам и разделите на число символов.', 'Add the byte counts of the characters and divide by the number of characters.', 'Belgilarning baytlar sonini qo‘shing va belgilar soniga bo‘ling.'],
  });

  const WRONG = split({
    notUnique: ['Посчитаны все символы подряд, а нужны разные: повторы не считаются.', 'All symbols were counted, but only different ones are needed: repetitions do not count.', 'Barcha belgilar sanalgan, kerak esa turlilari: takrorlar sanalmaydi.'],
    noFreq: ['Похоже, частоты слов не учтены: слово, которое встретилось 10 раз, даёт 10 вхождений.', 'The word frequencies seem to be ignored: a word that occurs 10 times gives 10 occurrences.', 'So‘z chastotalari hisobga olinmagan ko‘rinadi: 10 marta uchragan so‘z 10 ta uchrash beradi.'],
    noEnd: ['Забыт знак конца слова: он тоже занимает один токен в каждом слове.', 'The end-of-word mark is forgotten: it also takes one token in every word.', 'So‘z oxiri belgisi unutilgan: u ham har bir so‘zda bitta token egallaydi.'],
    oncePer: ['В одном из слов это встречается больше одного раза: каждое вхождение считается.', 'In one of the words this occurs more than once: every occurrence counts.', 'So‘zlardan birida bu bir necha marta uchraydi: har bir uchrash sanaladi.'],
    stale: ['Это частота до прошлого слияния. Посмотрите на новые разбиения: часть вхождений уже исчезла.', 'This is the count before the previous merge. Look at the new segmentations: some occurrences are gone.', 'Bu oldingi birlashtirishgacha bo‘lgan chastota. Yangi bo‘linishlarga qarang: uchrashlarning bir qismi yo‘qolgan.'],
    sumDen: ['В знаменателе — произведение частот токенов, а не сумма.', 'The denominator is the product of the token counts, not the sum.', 'Maxrajda token chastotalarining yig‘indisi emas, ko‘paytmasi.'],
    oneDen: ['Делить нужно на частоты обоих токенов, а не одного.', 'Divide by the counts of both tokens, not just one.', 'Bitta emas, ikkala token chastotasiga bo‘lish kerak.'],
    noDen: ['Это частота пары. Оценку WordPiece получают делением на частоты её токенов.', 'This is the count of the pair. The WordPiece score is obtained by dividing by the counts of its tokens.', 'Bu juftlik chastotasi. WordPiece bahosi uni tokenlari chastotalariga bo‘lib olinadi.'],
    tie: ['Здесь равенство. По условию берут пару, которая встретилась раньше при чтении слов слева направо.', 'This is a tie. By the statement the pair met earlier when reading the words from left to right is taken.', 'Bu yerda tenglik. Shartga ko‘ra so‘zlarni chapdan o‘ngga o‘qiganda oldinroq uchragan juftlik olinadi.'],
    notMax: ['Есть пара чаще этой. Сравните все частоты шага, включая те, что не изменились.', 'There is a more frequent pair. Compare all counts of the step, including those that did not change.', 'Bundan ko‘proq uchraydigan juftlik bor. Qadamning barcha chastotalarini, o‘zgarmaganlarini ham, solishtiring.'],
    notMaxS: ['У другой пары оценка больше.', 'Another pair has a larger score.', 'Boshqa juftlikning bahosi kattaroq.'],
    maxFreq: ['Это самая частая пара — её выбрал бы BPE. WordPiece сравнивает оценки, а не частоты.', 'This is the most frequent pair — BPE would choose it. WordPiece compares scores, not counts.', 'Bu eng ko‘p uchraydigan juftlik — BPE uni tanlagan bo‘lardi. WordPiece chastotalarni emas, baholarni solishtiradi.'],
    segOld: ['Это разбиение до слияния: выбранную пару нужно заменить одним токеном.', 'This is the segmentation before the merge: the chosen pair must be replaced with one token.', 'Bu birlashtirishgacha bo‘lgan bo‘linish: tanlangan juftlikni bitta token bilan almashtirish kerak.'],
    segMore: ['Слито лишнее: за один шаг сливается только выбранная пара.', 'Too much was merged: one step merges only the chosen pair.', 'Ortiqcha birlashtirilgan: bir qadamda faqat tanlangan juftlik birlashadi.'],
    hashes: ['Токены те же, но знаки ## расставлены неверно: они стоят у каждого токена, который продолжает слово, и только в его начале.', 'The tokens are the same, but the ## marks are wrong: they stand at every token that continues the word, only at its start.', 'Tokenlar o‘sha, lekin ## belgilari noto‘g‘ri: ular so‘zni davom ettiruvchi har bir tokenning faqat boshida turadi.'],
    letters: ['Буквы не сходятся со словом: если склеить токены, должно получиться исходное слово.', 'The letters do not match the word: joining the tokens must give the original word.', 'Harflar so‘zga mos emas: tokenlar yopishtirilsa, dastlabki so‘z chiqishi kerak.'],
    twoGone: ['Каждая замена убирает один токен, а не два: вместо двух появляется один новый.', 'Every replacement removes one token, not two: one new token appears instead of two.', 'Har bir almashtirish ikkita emas, bitta tokenni kamaytiradi: ikkitasi o‘rniga bitta yangisi paydo bo‘ladi.'],
    grow: ['Слияние укорачивает текст, а не удлиняет.', 'A merge makes the text shorter, not longer.', 'Birlashtirish matnni uzaytirmaydi, qisqartiradi.'],
    minusOne: ['Пара слита во всём тексте, а не в одном месте: вычитается её частота.', 'The pair is merged in the whole text, not in one place: subtract its count.', 'Juftlik bir joyda emas, butun matnda birlashgan: uning chastotasi ayiriladi.'],
    vDrop: ['Токены $a$ и $b$ остаются в словаре: словарь растёт на один, а не уменьшается.', 'Tokens $a$ and $b$ stay in the vocabulary: it grows by one and does not shrink.', '$a$ va $b$ tokenlar lug‘atda qoladi: lug‘at kamaymaydi, bittaga o‘sadi.'],
    vSame: ['Новый токен добавлен в словарь: размер вырос на один.', 'A new token has been added to the vocabulary: the size grew by one.', 'Lug‘atga yangi token qo‘shildi: hajm bittaga o‘sdi.'],
    perType: ['Разделено на число разных слов. Нужны все слова текста — сумма частот.', 'You divided by the number of different words. All words of the text are needed — the sum of the frequencies.', 'Turli so‘zlar soniga bo‘lingan. Matnning barcha so‘zlari — chastotalar yig‘indisi kerak.'],
    flip: ['Дробь перевёрнута: поменяйте числитель и знаменатель.', 'The fraction is upside down: swap the numerator and the denominator.', 'Kasr teskari: surat va maxrajni almashtiring.'],
    notMin: ['Такое правило тоже подходит, но есть правило с меньшим номером: оно выучено раньше.', 'This rule also applies, but there is one with a smaller number: it was learned earlier.', 'Bu qoida ham mos, lekin raqami kichikrog‘i bor: u oldinroq o‘rganilgan.'],
    fromOne: ['Похоже, счёт начат с единицы, а номера идут с нуля.', 'It looks like you counted from one, while the numbers start from zero.', 'Sanoq birdan boshlangan ko‘rinadi, raqamlar esa noldan boshlanadi.'],
    noBase: [R`Это номер слияния. В словаре перед слияниями стоят символы алфавита: прибавьте $A$.`, R`This is the merge number. The symbols of the alphabet stand before the merges in the vocabulary: add $A$.`, R`Bu birlashtirish raqami. Lug‘atda birlashtirishlardan oldin alifbo belgilari turadi: $A$ ni qo‘shing.`],
    charsNot: ['Посчитаны буквы (символы), а не единицы, которые нужны здесь.', 'Letters (characters) were counted, not the units needed here.', 'Bu yerda kerakli birliklar emas, harflar (belgilar) sanalgan.'],
    short: ['Такой кусок есть в словаре, но есть и длиннее: WordPiece берёт самый длинный.', 'Such a piece is in the vocabulary, but there is a longer one: WordPiece takes the longest.', 'Bunday bo‘lak lug‘atda bor, lekin uzunrog‘i ham bor: WordPiece eng uzunini oladi.'],
    hashLen: ['Знаки ## не входят в длину: считаются только буквы слова.', 'The ## marks do not count in the length: only the letters of the word do.', '## belgilari uzunlikka kirmaydi: faqat so‘z harflari sanaladi.'],
    noHash: ['Кусок стоит не в начале слова, поэтому в словаре он записан с ## впереди.', 'The piece does not start the word, so in the vocabulary it is written with ## in front.', 'Bo‘lak so‘z boshida emas, shuning uchun lug‘atda oldida ## bilan yozilgan.'],
    badHash: ['Кусок стоит в начале слова — знаки ## здесь не нужны.', 'The piece starts the word — the ## marks are not needed here.', 'Bo‘lak so‘z boshida — bu yerda ## belgilari kerak emas.'],
    needUnk: ['Подходящего куска в словаре нет — тогда ставят [UNK].', 'There is no matching piece in the vocabulary — then [UNK] is used.', 'Lug‘atda mos bo‘lak yo‘q — bunda [UNK] qo‘yiladi.'],
    noStart: ['Это длина куска. Прибавьте место, с которого он начался.', 'This is the length of the piece. Add the place where it started.', 'Bu bo‘lak uzunligi. U boshlangan joyni qo‘shing.'],
    unkAll: ['Один кусок не нашёлся, поэтому всё слово заменяется одним токеном [UNK].', 'One piece was not found, so the whole word is replaced with a single token [UNK].', 'Bitta bo‘lak topilmadi, shuning uchun butun so‘z bitta [UNK] token bilan almashtiriladi.'],
    onlyUsed: ['Сложены только токены этого слова. Нужна сумма по всему словарю.', 'Only the tokens of this word were added. The sum over the whole vocabulary is needed.', 'Faqat shu so‘z tokenlari qo‘shilgan. Butun lug‘at bo‘yicha yig‘indi kerak.'],
    sign: ['Перепутан знак.', 'The sign is wrong.', 'Ishora adashgan.'],
    log10: ['Похоже на десятичный логарифм. Здесь нужен натуральный: ln.', 'This looks like the decimal logarithm. The natural one is needed here: ln.', 'Bu o‘nli logarifmga o‘xshaydi. Bu yerda natural logarifm kerak: ln.'],
    log2: ['Похоже на двоичный логарифм. Здесь нужен натуральный: ln.', 'This looks like the binary logarithm. The natural one is needed here: ln.', 'Bu ikkilik logarifmga o‘xshaydi. Bu yerda natural logarifm kerak: ln.'],
    noPrev: [R`Это цена одного последнего токена. Прибавьте лучшую сумму $b_i$ букв перед ним.`, R`This is the price of the last token alone. Add the best sum $b_i$ of the letters before it.`, R`Bu faqat oxirgi tokenning narxi. Undan oldingi harflarning eng yaxshi $b_i$ yig‘indisini qo‘shing.`],
    notMaxP: ['Это другой кандидат, меньший. Из отрицательных чисел наибольшее — ближайшее к нулю.', 'This is another candidate, a smaller one. Of negative numbers the largest is the closest to zero.', 'Bu boshqa, kichikroq nomzod. Manfiy sonlardan eng kattasi — nolga eng yaqini.'],
    isLog: [R`Это логарифм вероятности. Возьмите экспоненту: $e^{b}$.`, R`This is the logarithm of the probability. Take the exponential: $e^{b}$.`, R`Bu ehtimollik logarifmi. Eksponentasini oling: $e^{b}$.`],
    maxNotSum: ['Взято наибольшее слагаемое, как у Витерби. Здесь складывают все пути.', 'You took the largest term, as in Viterbi. Here all paths are added.', 'Viterbidagi kabi eng katta qo‘shiluvchi olingan. Bu yerda barcha yo‘llar qo‘shiladi.'],
    noZ: [R`Не хватает деления на вероятность слова $\alpha_L$.`, R`The division by the probability of the word $\alpha_L$ is missing.`, R`So‘z ehtimolligi $\alpha_L$ ga bo‘lish yetishmayapti.`],
    noNorm: ['Это ожидаемое число. Разделите его на сумму всех ожидаемых чисел $E$.', 'This is the expected count. Divide it by the sum of all expected counts $E$.', 'Bu kutilgan son. Uni barcha kutilgan sonlar yig‘indisi $E$ ga bo‘ling.'],
    oneByte: ['Один байт занимают только символы с номером меньше 128.', 'Only characters with a number below 128 take one byte.', 'Bitta baytni faqat raqami 128 dan kichik belgilar egallaydi.'],
    noFloor: ['Дробную часть нужно отбросить: частное целое.', 'Drop the fractional part: the quotient is an integer.', 'Kasr qismini tashlash kerak: bo‘linma butun.'],
    remNot: ['Это остаток от деления на 64. Здесь нужно частное.', 'This is the remainder of the division by 64. The quotient is needed here.', 'Bu 64 ga bo‘lishdagi qoldiq. Bu yerda bo‘linma kerak.'],
    noPrefix: ['Биты верные, но забыта приставка байта.', 'The bits are right, but the prefix of the byte is forgotten.', 'Bitlar to‘g‘ri, lekin bayt old qo‘shimchasi unutilgan.'],
    contPrefix: ['Взята приставка 128 — она у байтов продолжения. У первого байта — 192, 224 или 240.', 'You used the prefix 128 — it belongs to continuation bytes. The first byte has 192, 224 or 240.', '128 old qo‘shimcha olingan — u davom baytlariniki. Birinchi baytda — 192, 224 yoki 240.'],
    leadPrefix: ['Взята приставка первого байта. У байтов продолжения приставка всегда 128.', 'You used the prefix of the first byte. Continuation bytes always have the prefix 128.', 'Birinchi bayt old qo‘shimchasi olingan. Davom baytlarida old qo‘shimcha doim 128.'],
    decNot: ['Это десятичная запись. Переведите каждый байт в шестнадцатеричную: две цифры.', 'This is the decimal form. Convert every byte to hexadecimal: two digits.', 'Bu o‘nli yozuv. Har bir baytni o‘n oltilikka o‘tkazing: ikki raqam.'],
    orderB: ['Байты записаны в обратном порядке: первым идёт байт с приставкой числа байтов.', 'The bytes are in reverse order: the byte with the length prefix comes first.', 'Baytlar teskari tartibda: baytlar soni old qo‘shimchasi bor bayt birinchi turadi.'],
  });

  const CATS = ['count', 'pick', 'cut', 'size', 'index', 'prob', 'bytes', 'round'];
  const CAT_OF = {};
  const cat = (c, s) => s.split(' ').forEach((k) => { CAT_OF[k] = c; });
  cat('count', 'noFreq oncePer stale notUnique noEnd sumDen oneDen noDen');
  cat('pick', 'tie notMax notMaxS maxFreq notMin notMaxP maxNotSum');
  cat('cut', 'segOld segMore hashes letters short hashLen noHash badHash needUnk noStart unkAll');
  cat('size', 'twoGone grow minusOne vDrop vSame perType flip charsNot');
  cat('index', 'fromOne noBase');
  cat('prob', 'onlyUsed sign log10 log2 noPrev isLog noZ noNorm');
  cat('bytes', 'oneByte noFloor remNot noPrefix contPrefix leadPrefix decNot orderB');
  cat('round', 'precision');
  const CAT_TEXT = split({
    count: [['счёт пар и частот', 'Больше задач на подсчёт пар: слова с разными частотами, повторы пары внутри слова, несколько слияний подряд.'], ['counting pairs', 'More problems on counting pairs: words with different frequencies, a pair repeated inside a word, several merges in a row.'], ['juftliklarni sanash', 'Juftliklarni sanashga ko‘proq masala: turli chastotali so‘zlar, so‘z ichida takrorlangan juftlik, ketma-ket bir necha birlashtirish.']],
    pick: [['какую пару выбрать', 'Больше задач, где важен выбор: равные частоты, порядок слияний, оценка WordPiece против частоты.'], ['which pair to choose', 'More problems where the choice matters: equal counts, the order of merges, the WordPiece score against the count.'], ['qaysi juftlikni tanlash', 'Tanlov muhim bo‘lgan masalalar ko‘proq: teng chastotalar, birlashtirishlar tartibi, WordPiece bahosi va chastota.']],
    cut: [['разбиение слова', 'Больше задач на разбиение: самый длинный кусок, знаки ##, слово целиком в [UNK].'], ['the segmentation', 'More problems on segmentation: the longest piece, the ## marks, a whole word turned into [UNK].'], ['so‘z bo‘linishi', 'Bo‘linishga ko‘proq masala: eng uzun bo‘lak, ## belgilari, butun so‘z [UNK] ga aylanishi.']],
    size: [['длина и словарь', 'Больше задач про длину текста, размер словаря, токены на слово и сжатие.'], ['length and vocabulary', 'More problems on the text length, the vocabulary size, tokens per word and compression.'], ['uzunlik va lug‘at', 'Matn uzunligi, lug‘at hajmi, so‘zga tokenlar va siqish haqida ko‘proq masala.']],
    index: [['номера токенов', 'Больше задач на номера токенов: алфавит с нуля, за ним слияния.'], ['token ids', 'More problems on token ids: the alphabet from zero, then the merges.'], ['token raqamlari', 'Token raqamlariga ko‘proq masala: noldan alifbo, keyin birlashtirishlar.']],
    prob: [['вероятности и логарифмы', 'Больше задач Unigram: вероятности, логарифмы, Витерби, ожидаемые числа.'], ['probabilities and logarithms', 'More Unigram problems: probabilities, logarithms, Viterbi, expected counts.'], ['ehtimolliklar va logarifmlar', 'Unigram masalalari ko‘proq: ehtimolliklar, logarifmlar, Viterbi, kutilgan sonlar.']],
    bytes: [['байты UTF-8', 'Больше задач на байты: символы из двух, трёх и четырёх байтов.'], ['UTF-8 bytes', 'More problems on bytes: characters of two, three and four bytes.'], ['UTF-8 baytlari', 'Baytlarga ko‘proq masala: ikki, uch va to‘rt baytli belgilar.']],
    round: [['округление', 'Больше задач, где нужно держать 4 знака после запятой.'], ['rounding', 'More problems that need four decimals.'], ['yaxlitlash', 'Verguldan keyin 4 raqam kerak bo‘lgan masalalar ko‘proq.']],
  });

  /* ------------------------------------ проверка задачи ------------------------------------ */
  const V = split({
    words: [(n, l) => 'words: от 1 до ' + n + ' разных слов до ' + l + ' букв без пробелов, у каждого частота — целое число от 1 до ' + TK.LIM.freq + '.', (n, l) => 'words: from 1 to ' + n + ' different words up to ' + l + ' letters without spaces, each with an integer frequency from 1 to ' + TK.LIM.freq + '.', (n, l) => 'words: 1 dan ' + n + ' gacha turli so‘z, bo‘sh joysiz ' + l + ' harfgacha, har birida 1 dan ' + TK.LIM.freq + ' gacha butun chastota.'],
    K: [(n) => 'K — число слияний от 1 до ' + n + '.', (n) => 'K is the number of merges from 1 to ' + n + '.', (n) => 'K — birlashtirishlar soni, 1 dan ' + n + ' gacha.'],
    noPairs: ['Слияний больше, чем пар: слова уже собраны целиком. Уменьшите K или добавьте слова.', 'More merges than pairs: the words are already whole. Decrease K or add words.', 'Birlashtirishlar juftliklardan ko‘p: so‘zlar allaqachon to‘liq yig‘ilgan. K ni kamaytiring yoki so‘z qo‘shing.'],
    pairs: [(n) => 'Слишком много разных пар (больше ' + n + '): считать вручную долго. Уберите слово или возьмите короче.', (n) => 'Too many different pairs (more than ' + n + '): counting by hand takes long. Remove a word or take shorter ones.', (n) => 'Turli juftliklar juda ko‘p (' + n + ' dan ortiq): qo‘lda sanash uzoq. So‘z olib tashlang yoki qisqaroqlarini oling.'],
    few: ['Нужно хотя бы две разные пары, иначе выбирать не из чего.', 'At least two different pairs are needed, otherwise there is nothing to choose from.', 'Kamida ikkita turli juftlik kerak, aks holda tanlov yo‘q.'],
    base: [(n) => 'base: алфавит — от 1 до ' + n + ' разных символов по одному; знак «_» нужен в алфавите ровно тогда, когда end = true.', (n) => 'base: the alphabet is 1 to ' + n + ' different single symbols; the mark “_” belongs to it exactly when end = true.', (n) => 'base: alifbo — 1 dan ' + n + ' gacha turli bittalik belgilar; «_» belgisi faqat end = true bo‘lganda kerak.'],
    merges: [(n) => 'merges: от 1 до ' + n + ' пар токенов.', (n) => 'merges: from 1 to ' + n + ' token pairs.', (n) => 'merges: 1 dan ' + n + ' gacha tokenlar juftligi.'],
    mergeBad: [(m) => 'Слияние «' + m + '»: оба токена должны уже быть в словаре, а результат — новым.', (m) => 'The merge “' + m + '”: both tokens must already be in the vocabulary and the result must be new.', (m) => '«' + m + '» birlashtirishi: ikkala token lug‘atda bo‘lishi, natija esa yangi bo‘lishi kerak.'],
    wordsE: [(l) => 'words: одно или два слова до ' + l + ' букв без пробелов.', (l) => 'words: one or two words up to ' + l + ' letters without spaces.', (l) => 'words: bo‘sh joysiz ' + l + ' harfgacha bir yoki ikki so‘z.'],
    unkChar: [(c) => 'Символа «' + c + '» нет в алфавите base.', (c) => 'The symbol “' + c + '” is not in the alphabet base.', (c) => '«' + c + '» belgisi base alifbosida yo‘q.'],
    encSteps: ['У каждого слова должно быть хотя бы одно действие, а всего — не слишком много шагов.', 'Every word needs at least one action, and there must not be too many steps in total.', 'Har bir so‘zda kamida bitta amal bo‘lsin, jami qadamlar esa juda ko‘p bo‘lmasin.'],
    vocab: [(n) => 'vocab: от 3 до ' + n + ' разных токенов, среди них [UNK]; продолжения слова — с ##.', (n) => 'vocab: from 3 to ' + n + ' different tokens including [UNK]; word continuations start with ##.', (n) => 'vocab: 3 dan ' + n + ' gacha turli token, ular orasida [UNK]; so‘z davomlari ## bilan.'],
    toks: [(n) => 'toks: от 2 до ' + n + ' разных токенов с целыми частотами.', (n) => 'toks: from 2 to ' + n + ' different tokens with integer counts.', (n) => 'toks: butun chastotali 2 dan ' + n + ' gacha turli token.'],
    uword: [(n) => 'word: слово от 2 до ' + n + ' букв.', (n) => 'word: a word of 2 to ' + n + ' letters.', (n) => 'word: 2 dan ' + n + ' harfgacha so‘z.'],
    single: [(c) => 'В словаре нет отдельной буквы «' + c + '»: без неё слово может не разобраться.', (c) => 'The vocabulary has no single letter “' + c + '”: without it the word may have no segmentation.', (c) => 'Lug‘atda alohida «' + c + '» harfi yo‘q: usiz so‘z bo‘linmasligi mumkin.'],
    fit: [(n) => 'Слишком много подходящих токенов (больше ' + n + ').', (n) => 'Too many matching tokens (more than ' + n + ').', (n) => 'Mos tokenlar juda ko‘p (' + n + ' dan ortiq).'],
    noChoice: ['Разбиение только одно: добавьте токен из двух или больше букв этого слова.', 'There is only one segmentation: add a token of two or more letters of this word.', 'Bo‘linish faqat bitta: shu so‘zning ikki yoki undan ko‘p harfidan token qo‘shing.'],
    tie: ['Два лучших кандидата почти равны: измените частоты, чтобы ответ был один.', 'The two best candidates are almost equal: change the counts so that the answer is unique.', 'Ikki eng yaxshi nomzod deyarli teng: javob yagona bo‘lishi uchun chastotalarni o‘zgartiring.'],
    text: [(n) => 'text: от 1 до ' + n + ' символов без пробелов и служебных знаков.', (n) => 'text: from 1 to ' + n + ' characters without spaces and control characters.', (n) => 'text: bo‘sh joy va xizmat belgilarisiz 1 dan ' + n + ' gacha belgi.'],
  });

  /* ------------------------------------ условие ------------------------------------ */
  const ST = split({
    endN: [R`Знак $\texttt{\_}$ — конец слова (в статье 2016 года — </w>).`, R`The mark $\texttt{\_}$ is the end of the word (</w> in the 2016 paper).`, R`$\texttt{\_}$ belgisi — so‘z oxiri (2016-yilgi maqolada — </w>).`],
    split0: ['Начальные разбиения', 'The initial segmentations', 'Boshlang‘ich bo‘linishlar'],
    tieN: ['При равенстве берите пару, которая встретилась первой при чтении слов слева направо.', 'On a tie take the pair met first when reading the words from left to right.', 'Teng bo‘lsa, so‘zlarni chapdan o‘ngga o‘qiganda birinchi uchragan juftlikni oling.'],
    bpe: [(k) => 'Обучите BPE: выполните ' + k + ' ' + (k === 1 ? 'слияние' : k < 5 ? 'слияния' : 'слияний') + ', найдите новые разбиения, длину текста и сжатие.', (k) => 'Train BPE: perform ' + k + ' merge' + (k === 1 ? '' : 's') + ', find the new segmentations, the text length and the compression.', (k) => 'BPE ni o‘qiting: ' + k + ' ta birlashtirish bajaring, yangi bo‘linishlar, matn uzunligi va siqishni toping.'],
    wptrain: [(k) => 'Обучите WordPiece: выполните ' + k + ' ' + (k === 1 ? 'слияние' : 'слияния') + ' по наибольшей оценке пары.', (k) => 'Train WordPiece: perform ' + k + ' merge' + (k === 1 ? '' : 's') + ' by the largest pair score.', (k) => 'WordPiece ni o‘qiting: eng katta juftlik bahosi bo‘yicha ' + k + ' ta birlashtirish bajaring.'],
    hashN: [R`Знаки $\texttt{\#\#}$ отмечают токен, который продолжает слово.`, R`The marks $\texttt{\#\#}$ show a token that continues a word.`, R`$\texttt{\#\#}$ belgilari so‘zni davom ettiruvchi tokenni bildiradi.`],
    alph: ['Алфавит (номера с нуля)', 'The alphabet (numbers from zero)', 'Alifbo (raqamlar noldan)'],
    merges: ['Слияния по порядку', 'The merges in order', 'Birlashtirishlar tartib bilan'],
    bpeenc: [(n) => 'Разбейте ' + (n > 1 ? 'слова' : 'слово') + ' на токены готовым списком слияний и найдите номера токенов.', (n) => 'Split the word' + (n > 1 ? 's' : '') + ' into tokens with the ready merge list and find the token ids.', (n) => (n > 1 ? 'So‘zlarni' : 'So‘zni') + ' tayyor birlashtirishlar ro‘yxati bilan tokenlarga bo‘ling va token raqamlarini toping.'],
    vocab: ['Словарь (номера с нуля)', 'The vocabulary (numbers from zero)', 'Lug‘at (raqamlar noldan)'],
    wpenc: [(n) => 'Разбейте ' + (n > 1 ? 'слова' : 'слово') + ' на токены WordPiece: на каждом месте — самый длинный кусок из словаря.', (n) => 'Split the word' + (n > 1 ? 's' : '') + ' into WordPiece tokens: at every place take the longest piece of the vocabulary.', (n) => (n > 1 ? 'So‘zlarni' : 'So‘zni') + ' WordPiece tokenlariga bo‘ling: har joyda lug‘atdagi eng uzun bo‘lak.'],
    counts: ['Словарь с частотами', 'The vocabulary with counts', 'Chastotali lug‘at'],
    unigram: [(em) => 'Найдите самое вероятное разбиение слова алгоритмом Витерби' + (em ? ', затем сделайте один шаг обучения EM.' : '.'), (em) => 'Find the most probable segmentation of the word by the Viterbi algorithm' + (em ? ', then make one EM training step.' : '.'), (em) => 'Viterbi algoritmi bilan so‘zning eng ehtimolli bo‘linishini toping' + (em ? ', keyin bitta EM o‘qitish qadamini bajaring.' : '.')],
    lnN: ['Логарифмы — натуральные. Ответы можно писать выражением: ln(p3), exp(b3).', 'Logarithms are natural. Answers may be expressions: ln(p3), exp(b3).', 'Logarifmlar — natural. Javoblarni ifoda bilan yozsa bo‘ladi: ln(p3), exp(b3).'],
    utf8: [(n) => (n > 1 ? 'Запишите каждый символ байтами UTF-8 и найдите длину строки.' : 'Запишите символ байтами UTF-8.'), (n) => (n > 1 ? 'Write every character in UTF-8 bytes and find the length of the string.' : 'Write the character in UTF-8 bytes.'), (n) => (n > 1 ? 'Har bir belgini UTF-8 baytlari bilan yozing va satr uzunligini toping.' : 'Belgini UTF-8 baytlari bilan yozing.')],
    code: ['Номера символов в Юникоде', 'Unicode numbers of the characters', 'Belgilarning Unicode raqamlari'],
    pref: ['Приставки первого байта: 192 (два байта), 224 (три), 240 (четыре); у байтов продолжения — 128.', 'Prefixes of the first byte: 192 (two bytes), 224 (three), 240 (four); continuation bytes have 128.', 'Birinchi bayt old qo‘shimchalari: 192 (ikki bayt), 224 (uch), 240 (to‘rt); davom baytlarida — 128.'],
  });
  const chTex = (c) => R`\text{` + c.replace(/[\\{}$&#^_~%]/g, (x) => ({ '\\': R`\textbackslash `, '^': R`\textasciicircum `, '~': R`\textasciitilde ` }[x] || '\\' + x)) + '}';
  function statement(p, lang) {
    const L = ST[lang] || ST.ru;
    const s = p[p.kind];
    const semi = lang === 'en' ? ', ' : '; ';
    if (trainable(p.kind)) {
      const wp = p.kind === 'wptrain';
      return {
        formula: s.words.map((x) => tt(x.w) + R`\times ` + x.n).join(R`,\quad `), short: (wp ? 'WordPiece' : 'BPE') + ': ' + s.words.map((x) => x.w).join(', '), task: L[p.kind](s.K),
        extra: [L.split0 + ': ' + s.words.map((x) => m$((wp ? E.splitWp(x.w) : E.split(x.w, s.end)).map(tt).join(R`\,|\,`))).join(semi) + '.', L.tieN].concat(wp ? [L.hashN] : s.end ? [L.endN] : []),
      };
    }
    if (p.kind === 'bpeenc') {
      return {
        formula: s.words.map((w) => segTex(E.split(w, s.end))).join(R`,\quad `) + R`\;\to\;?`, short: 'BPE: ' + s.words.join(', '), task: L.bpeenc(s.words.length),
        extra: [L.alph + ': ' + s.base.map((c, i) => i + ' — ' + m$(tt(c))).join(semi) + '.', L.merges + ': ' + s.merges.map((m, i) => i + ' — ' + m$(tt(m[0]) + R`\,+\,` + tt(m[1]))).join(semi) + '.'].concat(s.end ? [L.endN] : []),
      };
    }
    if (p.kind === 'wpenc') {
      return { formula: s.words.map(tt).join(R`,\quad `) + R`\;\to\;?`, short: 'WordPiece: ' + s.words.join(', '), task: L.wpenc(s.words.length), extra: [L.vocab + ': ' + s.vocab.map((t, i) => i + ' — ' + m$(tt(t))).join(semi) + '.', L.hashN] };
    }
    if (p.kind === 'unigram') {
      return { formula: R`S^{*} = \arg\max_S \prod_{t \in S} p(t),\quad ` + tt(s.word), short: 'Unigram: ' + s.word, task: L.unigram(s.em), extra: [L.counts + ': ' + s.toks.map((x) => m$(tt(x.t)) + ' — ' + x.n).join(semi) + '.', L.lnN] };
    }
    const ch = E.chars(s.text);
    return { formula: ch.map(chTex).join(R`\;\;`) + R`\;\to\;\texttt{UTF-8}`, short: 'UTF-8: ' + s.text, task: L.utf8(ch.length), extra: [L.code + ': ' + ch.map((c) => '«' + c + '» — ' + c.codePointAt(0)).join(semi).replace(/[«»]/g, (x) => (lang === 'en' ? (x === '«' ? '“' : '”') : x)) + '.', L.pref] };
  }

  /* ------------------------------------ памятка ------------------------------------ */
  const HOW = {
    bpe: split({
      title: ['Как обучают BPE', 'How BPE is trained', 'BPE qanday o‘qitiladi'],
      items: [[R`Разрежьте слова на символы. Текст занимает $N_0 = \sum c_w\,\ell_w$ токенов.`, R`Посчитайте частоту каждой соседней пары: $f(a,b) = \sum_w c_w\cdot\#_w(a\,b).$`, 'Самую частую пару слейте в новый токен и замените её во всех словах.', R`Текст стал короче на частоту пары: $N_t = N_{t-1} - f(m_t),$ словарь вырос на один.`, 'Повторяйте, пока словарь не достигнет нужного размера. Порядок слияний запоминают — им потом кодируют новые слова.'],
        [R`Cut the words into symbols. The text takes $N_0 = \sum c_w\,\ell_w$ tokens.`, R`Count every neighbouring pair: $f(a,b) = \sum_w c_w\cdot\#_w(a\,b).$`, 'Merge the most frequent pair into a new token and replace it in all words.', R`The text became shorter by the count of the pair: $N_t = N_{t-1} - f(m_t),$ the vocabulary grew by one.`, 'Repeat until the vocabulary reaches the required size. The order of merges is kept — new words are encoded with it.'],
        [R`So‘zlarni belgilarga kesing. Matn $N_0 = \sum c_w\,\ell_w$ token egallaydi.`, R`Har bir qo‘shni juftlik chastotasini sanang: $f(a,b) = \sum_w c_w\cdot\#_w(a\,b).$`, 'Eng ko‘p uchragan juftlikni yangi tokenga birlashtirib, barcha so‘zlarda almashtiring.', R`Matn juftlik chastotasicha qisqardi: $N_t = N_{t-1} - f(m_t),$ lug‘at bittaga o‘sdi.`, 'Lug‘at kerakli hajmga yetguncha takrorlang. Birlashtirishlar tartibi saqlanadi — yangi so‘zlar keyin shu bilan kodlanadi.']],
    }),
    bpeenc: split({
      title: ['Как BPE кодирует новое слово', 'How BPE encodes a new word', 'BPE yangi so‘zni qanday kodlaydi'],
      items: [['Разрежьте слово на символы.', 'Среди соседних пар найдите ту, у которой самый маленький номер в списке слияний, и слейте её везде.', 'Повторяйте, пока подходящие правила не кончатся.', R`Номера: символы — от 0 до $A-1,$ слитые токены — $A + r.$`],
        ['Cut the word into symbols.', 'Among the neighbouring pairs find the one with the smallest number in the merge list and merge it everywhere.', 'Repeat until no rule applies.', R`Ids: symbols — from 0 to $A-1,$ merged tokens — $A + r.$`],
        ['So‘zni belgilarga kesing.', 'Qo‘shni juftliklar ichidan birlashtirishlar ro‘yxatida raqami eng kichigini topib, hamma joyda birlashtiring.', 'Mos qoidalar tugaguncha takrorlang.', R`Raqamlar: belgilar — 0 dan $A-1$ gacha, birlashtirilgan tokenlar — $A + r.$`]],
    }),
    wptrain: split({
      title: ['Как обучают WordPiece', 'How WordPiece is trained', 'WordPiece qanday o‘qitiladi'],
      items: [[R`Разрежьте слова на символы: первый — как есть, остальные с $\texttt{\#\#}.$`, R`Посчитайте частоты токенов $f(a)$ и пар $f(a,b).$`, R`Оценка пары: $s = \frac{f(a,b)}{f(a)\,f(b)}.$ Сливается пара с наибольшей оценкой.`, 'После слияния частоты обоих токенов уменьшаются — оценки их пар нужно пересчитать.', 'Точный код обучения WordPiece не опубликован; эта формула — из описания BERT и курса Hugging Face.'],
        [R`Cut the words into symbols: the first one as it is, the others with $\texttt{\#\#}.$`, R`Count the tokens $f(a)$ and the pairs $f(a,b).$`, R`The pair score: $s = \frac{f(a,b)}{f(a)\,f(b)}.$ The pair with the largest score is merged.`, 'After the merge the counts of both tokens go down — the scores of their pairs must be recomputed.', 'The exact training code of WordPiece was not published; this formula comes from the descriptions of BERT and the Hugging Face course.'],
        [R`So‘zlarni belgilarga kesing: birinchisi o‘zicha, qolganlari $\texttt{\#\#}$ bilan.`, R`Tokenlar $f(a)$ va juftliklar $f(a,b)$ chastotalarini sanang.`, R`Juftlik bahosi: $s = \frac{f(a,b)}{f(a)\,f(b)}.$ Bahosi eng katta juftlik birlashadi.`, 'Birlashtirishdan keyin ikkala token chastotasi kamayadi — juftliklari baholarini qayta hisoblash kerak.', 'WordPiece o‘qitishning aniq kodi e’lon qilinmagan; bu formula — BERT tavsiflari va Hugging Face kursidan.']],
    }),
    wpenc: split({
      title: ['Как WordPiece кодирует слово', 'How WordPiece encodes a word', 'WordPiece so‘zni qanday kodlaydi'],
      items: [['Встаньте на первую букву и найдите в словаре самый длинный кусок, с которого начинается остаток слова.', 'Перейдите за него. Внутри слова куски ищут с ##.', 'Повторяйте до конца слова.', 'Не нашлось даже одной буквы — всё слово заменяется на [UNK].'],
        ['Stand at the first letter and find the longest piece of the vocabulary that starts the rest of the word.', 'Move past it. Inside the word pieces are looked up with ##.', 'Repeat until the end of the word.', 'Not even one letter found — the whole word is replaced with [UNK].'],
        ['Birinchi harfda turing va so‘z qoldig‘i boshlanadigan eng uzun lug‘at bo‘lagini toping.', 'Undan keyinga o‘ting. So‘z ichida bo‘laklar ## bilan qidiriladi.', 'So‘z oxirigacha takrorlang.', 'Bitta harf ham topilmasa — butun so‘z [UNK] bilan almashtiriladi.']],
    }),
    unigram: split({
      title: ['Как Unigram разбивает слово', 'How Unigram splits a word', 'Unigram so‘zni qanday bo‘ladi'],
      items: [[R`Вероятность токена — его доля: $p(t) = n_t/Z.$ Вероятность разбиения — произведение.`, R`Витерби: $b_0 = 0,$ $b_j = \max_i\,(b_i + \ln p(w_{i:j}))$ — лучшая запись первых $j$ букв.`, 'Запоминайте, каким токеном закончилась лучшая запись, и соберите ответ с конца.', R`Шаг EM: суммы по всем разбиениям слева $\alpha$ и справа $\beta$ дают ожидаемые числа $\bar c(t),$ а их доли — новые вероятности.`],
        [R`The probability of a token is its share: $p(t) = n_t/Z.$ The probability of a segmentation is the product.`, R`Viterbi: $b_0 = 0,$ $b_j = \max_i\,(b_i + \ln p(w_{i:j}))$ — the best record of the first $j$ letters.`, 'Remember which token ended the best record and collect the answer from the end.', R`An EM step: the sums over all segmentations from the left $\alpha$ and from the right $\beta$ give the expected counts $\bar c(t),$ and their shares are the new probabilities.`],
        [R`Token ehtimolligi — uning ulushi: $p(t) = n_t/Z.$ Bo‘linish ehtimolligi — ko‘paytma.`, R`Viterbi: $b_0 = 0,$ $b_j = \max_i\,(b_i + \ln p(w_{i:j}))$ — birinchi $j$ harfning eng yaxshi yozuvi.`, 'Eng yaxshi yozuv qaysi token bilan tugaganini eslab qoling va javobni oxiridan yig‘ing.', R`EM qadami: barcha bo‘linishlar bo‘yicha chapdan $\alpha$ va o‘ngdan $\beta$ yig‘indilar kutilgan sonlar $\bar c(t)$ ni beradi, ularning ulushlari — yangi ehtimolliklar.`]],
    }),
    utf8: split({
      title: ['Как символ превращается в байты', 'How a character becomes bytes', 'Belgi qanday baytlarga aylanadi'],
      items: [[R`По номеру $U$ найдите число байтов: до 128 — 1, до 2048 — 2, до 65536 — 3, дальше — 4.`, R`Делите номер на 64: остатки — младшие шесть бит, они уйдут в байты продолжения.`, 'К остаткам прибавьте 128, к последнему частному — приставку первого байта: 192, 224 или 240.', 'Токенизаторы GPT режут текст на байты, поэтому неизвестных символов у них нет.'],
        [R`Use the number $U$ to find the number of bytes: below 128 — 1, below 2048 — 2, below 65536 — 3, above — 4.`, R`Divide the number by 64: the remainders are the lowest six bits, they go to the continuation bytes.`, 'Add 128 to the remainders and the first-byte prefix — 192, 224 or 240 — to the last quotient.', 'GPT tokenizers cut the text into bytes, so they have no unknown characters.'],
        [R`$U$ raqamdan baytlar sonini toping: 128 gacha — 1, 2048 gacha — 2, 65536 gacha — 3, undan keyin — 4.`, R`Raqamni 64 ga bo‘ling: qoldiqlar — kichik olti bit, ular davom baytlariga ketadi.`, 'Qoldiqlarga 128 ni, oxirgi bo‘linmaga birinchi bayt old qo‘shimchasini qo‘shing: 192, 224 yoki 240.', 'GPT tokenizatorlari matnni baytlarga kesadi, shuning uchun ularda noma’lum belgilar yo‘q.']],
    }),
  };
  const HL = ['Урок', 'Lesson', 'Dars'];
  const howto = (p, lang) => {
    const h = HOW[p.kind][lang] || HOW[p.kind].ru;
    const items = p.kind === 'unigram' && !p.unigram.em ? h.items.slice(0, 3) : h.items;
    return { title: h.title, items: items.slice(), lesson: '8.3', anchor: null, link: HL[ix(lang)] + ' 8.3' };
  };

  /* ------------------------------------ смысл шага ------------------------------------ */
  const EX = {
    ru: {
      bpeS: (V0, N0) => 'Посимвольная запись: всего ' + V0 + ' разных токенов, зато текст длинный — ' + N0 + '. Каждое слияние меняет одно на другое: словарь больше, текст короче.',
      wpS: (a, b) => 'Самый частый символ — ' + a + ', самый редкий — ' + b + '. В оценке частоты стоят в знаменателе, поэтому частым символам победить труднее.',
      pairs: (a, n, k) => 'Чаще всего рядом стоят ' + a + ': ' + n + '. ' + (k ? 'Остальные пары сохранили прежние частоты: слияние меняет только соседей слитых токенов.' : 'Эта таблица — всё, что BPE знает о тексте: смысла слов он не видит.'),
      wpP: (a, n, b) => 'Наибольшая оценка у пары ' + a + ': ' + n + '.' + (b ? ' А самая частая пара — ' + b + ', но её токены часты и сами по себе.' : ''),
      merge: (t, a, b) => 'В словаре новый токен ' + t + ', текст сократился с ' + a + ' до ' + b + '.',
      wpM: (t) => 'В словаре новый токен ' + t + '. Частоты его частей упали: дальше их пары оцениваются иначе.',
      bpeE: (a, r) => 'Словарь вырос, зато слово занимает в среднем ' + a + ' токена: текст стал короче посимвольной записи в ' + r + ' раза.',
      enc: (a, b) => 'Сработало правило ' + a + '. Порядок важен: правила применяются так, как их выучили, а не слева направо. Теперь слово — ' + b + '.',
      ids: (n) => (n === 1 ? 'Это число — всё, что увидит модель: оно' : 'Эти ' + MC.util.plural(n, 'число', 'числа', 'чисел') + ' — всё, что увидит модель: каждое') + ' выбирает строку в таблице эмбеддингов.',
      wpw: (t, n) => 'Словарь проверили ' + MC.util.plural(n, 'раз', 'раза', 'раз') + ' и нашли ' + t + '.', wpUnk: 'Ни один кусок не подошёл. WordPiece не умеет записывать незнакомые буквы, и всё слово станет [UNK].',
      wpd: (u) => (u ? 'Из [UNK] исходное слово уже не восстановить: информация потеряна.' : 'Знаки ## позволяют собрать слова обратно без ошибок.'),
      uniZ: 'Чем реже токен, тем ниже его логарифм — тем «дороже» он в разбиении.', uniV: (t, v) => 'Лучшая запись этого начала заканчивается токеном ' + t + ', её сумма ' + v + '. Другие записи этого места больше не нужны.',
      uniB: (s, p, n) => (n === 1 ? 'Разбиение здесь единственное — ' : 'Из ' + n + ' возможных разбиений самое вероятное — ') + s + ', его вероятность ' + p + '.', uniF: (v) => 'Последнее число — вероятность слова по всем разбиениям сразу: ' + v + '.',
      uniG: 'Слева и справа получаются все пути через каждое место слова.', uniC: (n) => 'В среднем слово занимает ' + n + ' токена, если выбирать разбиения по их вероятности.', uniN: 'Токены из вероятных разбиений получили больше, редкие — меньше. Повторяя шаг, Unigram учит словарь.',
      u8: (n, h) => (n === 1 ? 'Один байт: ' + h + '. Латинский текст в UTF-8 ничем не отличается от ASCII.' : 'Байтов — ' + n + ': ' + h + '. По приставке программа видит, где символ начинается.'),
      u8e: (a) => 'На символ приходится ' + a + ' байта. Поэтому тексты не на латинице стоят байтовому токенизатору дороже, пока слияния не соберут частые куски.',
    },
    en: {
      bpeS: (V0, N0) => 'Symbol by symbol there are only ' + V0 + ' different tokens, but the text is long — ' + N0 + '. Every merge trades one for the other: a larger vocabulary, a shorter text.',
      wpS: (a, b) => 'The most frequent symbol is ' + a + ', the rarest is ' + b + '. The counts stand in the denominator of the score, so it is harder for frequent symbols to win.',
      pairs: (a, n, k) => 'The most frequent neighbours are ' + a + ': ' + n + '. ' + (k ? 'The other pairs kept their counts: a merge changes only the neighbours of the merged tokens.' : 'This table is all BPE knows about the text: it does not see the meaning of words.'),
      wpP: (a, n, b) => 'The largest score belongs to ' + a + ': ' + n + '.' + (b ? ' The most frequent pair is ' + b + ', but its tokens are frequent on their own.' : ''),
      merge: (t, a, b) => 'The vocabulary has a new token ' + t + ', the text went from ' + a + ' down to ' + b + '.',
      wpM: (t) => 'The vocabulary has a new token ' + t + '. The counts of its parts dropped: their pairs are scored differently from now on.',
      bpeE: (a, r) => 'The vocabulary grew, but a word now takes ' + a + ' tokens on average: the text is ' + r + ' times shorter than symbol by symbol.',
      enc: (a, b) => 'Rule ' + a + ' applied. The order matters: rules are applied as they were learned, not from left to right. The word is now ' + b + '.',
      ids: (n) => (n === 1 ? 'This number is all the model will see: it' : 'These ' + n + ' numbers are all the model will see: each') + ' selects a row of the embedding table.',
      wpw: (t, n) => 'The vocabulary was checked ' + n + (n === 1 ? ' time' : ' times') + ' and ' + t + ' was found.', wpUnk: 'No piece matched. WordPiece cannot write unknown letters, and the whole word will become [UNK].',
      wpd: (u) => (u ? 'The original word cannot be restored from [UNK]: information is lost.' : 'The ## marks let us put the words back together without errors.'),
      uniZ: 'The rarer the token, the lower its logarithm — the more “expensive” it is in a segmentation.', uniV: (t, v) => 'The best record of this beginning ends with the token ' + t + ', its sum is ' + v + '. The other records of this place are not needed any more.',
      uniB: (s, p, n) => 'Of ' + n + ' possible segmentations the most probable is ' + s + ' with probability ' + p + '.', uniF: (v) => 'The last number is the probability of the word over all segmentations: ' + v + '.',
      uniG: 'Left and right sums together cover all paths through every place of the word.', uniC: (n) => 'On average the word takes ' + n + ' tokens if segmentations are chosen by their probability.', uniN: 'Tokens of probable segmentations got more, rare ones less. By repeating this step Unigram trains its vocabulary.',
      u8: (n, h) => (n === 1 ? 'One byte: ' + h + '. Latin text in UTF-8 is the same as ASCII.' : 'Bytes: ' + n + ' — ' + h + '. The prefix shows a program where a character starts.'),
      u8e: (a) => 'A character takes ' + a + ' bytes. That is why non-Latin texts cost a byte-level tokenizer more until merges collect the frequent pieces.',
    },
    uz: {
      bpeS: (V0, N0) => 'Belgilab yozilganda atigi ' + V0 + ' ta turli token bor, lekin matn uzun — ' + N0 + '. Har bir birlashtirish birini ikkinchisiga almashtiradi: lug‘at katta, matn qisqa.',
      wpS: (a, b) => 'Eng ko‘p uchraydigan belgi — ' + a + ', eng kami — ' + b + '. Bahoda chastotalar maxrajda turadi, shuning uchun ko‘p uchraydigan belgilarga yutish qiyinroq.',
      pairs: (a, n, k) => 'Eng ko‘p yonma-yon turgani — ' + a + ': ' + n + '. ' + (k ? 'Qolgan juftliklar chastotasi o‘zgarmadi: birlashtirish faqat birlashgan tokenlarning qo‘shnilarini o‘zgartiradi.' : 'BPE matn haqida biladigan hamma narsa shu jadval: so‘z ma’nosini u ko‘rmaydi.'),
      wpP: (a, n, b) => 'Eng katta baho — ' + a + ' juftligida: ' + n + '.' + (b ? ' Eng ko‘p uchragan juftlik esa ' + b + ', lekin uning tokenlari o‘zi ham ko‘p.' : ''),
      merge: (t, a, b) => 'Lug‘atda yangi ' + t + ' token, matn ' + a + ' dan ' + b + ' ga qisqardi.',
      wpM: (t) => 'Lug‘atda yangi ' + t + ' token. Uning qismlari chastotasi kamaydi: endi ularning juftliklari boshqacha baholanadi.',
      bpeE: (a, r) => 'Lug‘at o‘sdi, lekin so‘z endi o‘rtacha ' + a + ' token egallaydi: matn belgilab yozilganidan ' + r + ' marta qisqa.',
      enc: (a, b) => a + '-raqamli qoida ishladi. Tartib muhim: qoidalar chapdan o‘ngga emas, o‘rganilgan tartibda qo‘llanadi. Endi so‘z — ' + b + '.',
      ids: (n) => 'Model ko‘radigan hamma narsa — shu ' + n + ' ta son: har biri embeddinglar jadvalidan satr tanlaydi.',
      wpw: (t, n) => 'Lug‘at ' + n + ' marta tekshirildi va ' + t + ' topildi.', wpUnk: 'Hech bir bo‘lak mos kelmadi. WordPiece notanish harflarni yoza olmaydi, butun so‘z [UNK] bo‘ladi.',
      wpd: (u) => (u ? '[UNK] dan dastlabki so‘zni tiklab bo‘lmaydi: axborot yo‘qoldi.' : '## belgilari so‘zlarni xatosiz qayta yig‘ishga imkon beradi.'),
      uniZ: 'Token qancha kam uchrasa, logarifmi shuncha past — bo‘linishda shuncha «qimmat».', uniV: (t, v) => 'Shu boshning eng yaxshi yozuvi ' + t + ' token bilan tugaydi, yig‘indisi ' + v + '. Bu joyning boshqa yozuvlari endi kerak emas.',
      uniB: (s, p, n) => n + ' ta mumkin bo‘linishdan eng ehtimollisi — ' + s + ', ehtimolligi ' + p + '.', uniF: (v) => 'Oxirgi son — so‘zning barcha bo‘linishlar bo‘yicha ehtimolligi: ' + v + '.',
      uniG: 'Chap va o‘ng yig‘indilar birga so‘zning har bir joyidan o‘tadigan barcha yo‘llarni qamraydi.', uniC: (n) => 'Bo‘linishlar ehtimolligi bo‘yicha tanlansa, so‘z o‘rtacha ' + n + ' token egallaydi.', uniN: 'Ehtimolli bo‘linishlardagi tokenlar ko‘proq, kamlari ozroq oldi. Shu qadamni takrorlab, Unigram lug‘atni o‘rganadi.',
      u8: (n, h) => (n === 1 ? 'Bitta bayt: ' + h + '. UTF-8 dagi lotin matni ASCII dan farq qilmaydi.' : 'Baytlar — ' + n + ' ta: ' + h + '. Dastur belgi qayerdan boshlanishini old qo‘shimchadan ko‘radi.'),
      u8e: (a) => 'Bitta belgiga ' + a + ' bayt to‘g‘ri keladi. Shuning uchun lotincha bo‘lmagan matnlar bayt tokenizatoriga qimmatroq, birlashtirishlar ko‘p uchraydigan bo‘laklarni yig‘maguncha.',
    },
  };
  const pairTex = (q) => m$('(' + tt(q.a) + ',\\ ' + tt(q.b) + ')');
  function explain(p, st, lang, K) {
    const X = EX[lang] || EX.ru;
    const D = TK.dataOf(p);
    const M = D.tok;
    const s = D.steps.find((q) => q.key === st.key) || st;
    const n = (x, q = 4) => m$(K.ntex(x, lang, q));
    const t = Number((/^[pm](\d+)$/.exec(s.key) || [])[1]);
    const t$ = (q) => m$(tt(q));
    switch (s.type) {
      case 'bpe.s': return X.bpeS(n(M.stages[0].V), n(M.stages[0].N));
      case 'wpt.s': { const q = M.stages[0].syms.slice().sort((a, b) => b.n - a.n); return X.wpS(t$(q[0].t), t$(q[q.length - 1].t)); }
      case 'bpe.p': { const S = M.stages[t - 1]; return X.pairs(pairTex(S.best), n(S.best.n), t > 1); }
      case 'wpt.p': { const S = M.stages[t - 1]; const f = S.pairs.reduce((a, q) => (q.n > a.n ? q : a)); return X.wpP(pairTex(S.best), n(S.best.score), f.n > S.best.n ? pairTex(f) : null); }
      case 'bpe.m': return X.merge(t$(M.stages[t - 1].best.token), n(M.stages[t - 1].N), n(M.stages[t].N));
      case 'wpt.m': return X.wpM(t$(M.stages[t - 1].best.token));
      case 'bpe.e': return X.bpeE(n(D.byName.A.value), n(D.byName.r.value));
      case 'enc.r': { const q = M.runs[s.tk.j].steps[s.tk.i]; return X.enc(n(q.r) + ' (' + m$(tt(M.merges[q.r][0]) + R`\,+\,` + tt(M.merges[q.r][1])) + ')', m$(segTex(q.to))); }
      case 'enc.d': return X.ids(M.ids.length);
      case 'wpe.w': { const q = M.runs[s.tk.j].steps[s.tk.i]; return q.l ? X.wpw(t$(q.t), q.tried.findIndex((z) => z.ok) + 1) : X.wpUnk; }
      case 'wpe.d': return X.wpd(M.runs.some((r) => r.unk));
      case 'uni.z': return X.uniZ;
      case 'uni.v': return X.uniV(t$(M.V.back[s.tk.j].t), n(M.V.best[s.tk.j]));
      case 'uni.b': return X.uniB(m$(segTex(M.V.path.map((a) => a.t))), n(Math.exp(M.V.best[M.lat.L])), countPaths(M.lat));
      case 'uni.f': return X.uniF(n(M.FB.Z));
      case 'uni.g': return X.uniG;
      case 'uni.c': return X.uniC(n(M.used.reduce((a, k) => a + M.FB.e[k], 0)));
      case 'uni.n': return X.uniN;
      case 'u8.c': { const u = M.chars[s.tk.k].u; return X.u8(u.n, m$(tt(u.hex))); }
      case 'u8.e': return X.u8e(n(D.byName.d.value));
      default: return '';
    }
  }
  const countPaths = (lat) => { const c = [1]; for (let j = 1; j <= lat.L; j++) c[j] = lat.arcs.filter((a) => a.j === j).reduce((s, a) => s + c[a.i], 0); return c[lat.L]; };

  /* ------------------------------------ таблица итога, шаги сверх условия ------------------------------------ */
  const SUM = split({
    pair: ['слияние', 'merge', 'birlashtirish'], word: ['слово', 'word', 'so‘z'], toks: ['токены', 'tokens', 'tokenlar'], ids: ['номера', 'ids', 'raqamlar'],
    beg: ['начало слова', 'beginning', 'so‘z boshi'], last: ['последний токен', 'last token', 'oxirgi token'], ch: ['символ', 'character', 'belgi'], bytes: ['байты', 'bytes', 'baytlar'],
  });
  function summary(p, lang, K) {
    const L = SUM[lang] || SUM.ru;
    const ok = (p.st && p.st.ok) || {};
    const D = TK.dataOf(p);
    const M = D.tok;
    const done = (k) => ok[k] === 1 || ok[k] === 2;
    const n = (x) => m$(K.ntex(x, lang, 4));
    const rows = [];
    if (trainable(p.kind)) {
      const wp = M.wp;
      if (!wp && done('s')) rows.push(['0', '—', '—', n(M.stages[0].N), n(M.stages[0].V)]);
      for (let t = 1; t <= M.U; t++) {
        if (!done('m' + t)) continue;
        const S = M.stages[t - 1];
        const a = [String(t), m$(tt(S.best.a) + R`\,+\,` + tt(S.best.b)), n(wp ? S.best.score : S.best.n)];
        rows.push(wp ? a.concat(m$(tt(S.best.token))) : a.concat(n(M.stages[t].N), n(M.stages[t].V)));
      }
      return { head: ['$t$', L.pair, wp ? '$s(m_t)$' : '$f(m_t)$'].concat(wp ? [L.toks] : ['$N_t$', '$V_t$']), rows };
    }
    if (p.kind === 'bpeenc' || p.kind === 'wpenc') {
      if (done('d')) M.words.forEach((w, j) => rows.push([m$(tt(w)), m$(segTex(M.runs[j].out)), M.ids.filter((x) => x.j === j).map((x) => x.v).join(', ')]));
      return { head: [L.word, L.toks, L.ids], rows };
    }
    if (p.kind === 'unigram') {
      const ch = E.chars(M.word);
      for (let j = 1; j <= M.lat.L; j++) if (done('v' + j)) rows.push([m$(tt(ch.slice(0, j).join(''))), m$(tt(M.V.back[j].t)), n(M.V.best[j])]);
      return { head: [L.beg, L.last, '$b_j$'], rows };
    }
    M.chars.forEach((x, k) => { if (done('c' + (k + 1))) rows.push([x.c, String(x.U), x.u.bytes.join(', '), m$(tt(x.u.hex))]); });
    return { head: [L.ch, '$U$', L.bytes, 'hex'], rows };
  }
  const moreNote = (p, lang) => {
    const k = p[p.kind].K;
    return [
      'По условию — ' + k + ' ' + (k === 1 ? 'слияние' : 'слияния') + '. Хотите учить словарь дальше — создайте следующее слияние: частоты пар, выбор, новые разбиения. На звёзды это не влияет.',
      'The statement asks for ' + k + ' merge' + (k === 1 ? '' : 's') + '. To train the vocabulary further, create the next merge: pair counts, the choice, new segmentations. It does not affect the stars.',
      'Shartga ko‘ra — ' + k + ' ta birlashtirish. Lug‘atni yana o‘qitmoqchi bo‘lsangiz, keyingi birlashtirishni yarating: juftliklar chastotasi, tanlov, yangi bo‘linishlar. Yulduzlarga ta’sir qilmaydi.',
    ][ix(lang)];
  };

  /* ------------------------------------ таблицы ядра ------------------------------------ */
  const STR = split({
    title: ['Токенизатор', 'Tokenizer', 'Tokenizator'],
    summary: ['Тренажёр: обучение BPE и WordPiece, кодирование слов, Unigram с алгоритмом Витерби и байты UTF-8 вручную; задачи от ИИ и встроенный набор.', 'Practice page: training BPE and WordPiece, encoding words, Unigram with the Viterbi algorithm and UTF-8 bytes by hand; problems from the AI and a built-in set.', 'Mashq: BPE va WordPiece ni o‘qitish, so‘zlarni kodlash, Viterbi algoritmli Unigram va UTF-8 baytlari qo‘lda; AI masalalari va tayyor to‘plam.'],
    levels: [
      [{ name: 'Простой', desc: 'Короткие слова, одно-два слияния, один-два байта; Витерби на трёх буквах.' }, { name: 'Средний', desc: 'Три слияния, равные частоты, конец слова, [UNK], WordPiece, символы из трёх байтов.' }, { name: 'Сложный', desc: 'Четыре слияния, повторы внутри слова, два слияния WordPiece, шаг EM, эмодзи.' }],
      [{ name: 'Easy', desc: 'Short words, one or two merges, one or two bytes; Viterbi on three letters.' }, { name: 'Medium', desc: 'Three merges, equal counts, the end of the word, [UNK], WordPiece, characters of three bytes.' }, { name: 'Hard', desc: 'Four merges, repetitions inside a word, two WordPiece merges, an EM step, emoji.' }],
      [{ name: 'Oson', desc: 'Qisqa so‘zlar, bir-ikki birlashtirish, bir-ikki bayt; uch harfda Viterbi.' }, { name: 'O‘rta', desc: 'Uchta birlashtirish, teng chastotalar, so‘z oxiri, [UNK], WordPiece, uch baytli belgilar.' }, { name: 'Qiyin', desc: 'To‘rtta birlashtirish, so‘z ichida takrorlar, ikki WordPiece birlashtirishi, EM qadami, emoji.' }],
    ],
    modesHint: [
      { guided: 'каждое промежуточное число отдельно: частоты пар, размер словаря, кандидаты Витерби, частные', free: 'только главное: оценки, выбор пары, новые разбиения, лучшие суммы, байты' },
      { guided: 'every intermediate number separately: pair counts, the vocabulary size, Viterbi candidates, quotients', free: 'only the main things: scores, the chosen pair, new segmentations, best sums, bytes' },
      { guided: 'har bir oraliq son alohida: juftliklar chastotasi, lug‘at hajmi, Viterbi nomzodlari, bo‘linmalar', free: 'faqat asosiysi: baholar, tanlangan juftlik, yangi bo‘linishlar, eng yaxshi yig‘indilar, baytlar' },
    ],
  });
  LG.forEach((l) => { STR[l].kinds = KIND[l]; STR[l].kindsDesc = KDESC[l]; STR[l].tk = { t: T3[l] }; });

  Object.assign(MC.tokTexts, {
    V, ST, HOW, KIND, statement, howto, explain, summary, moreNote, countPaths, chTex, CATS, split, ix,
    tables: { STR, INTRO, HINT, WRONG, NUDGE: MC.tokTexts.NUDGE, FHELP: MC.tokTexts.FHELP, CAT_OF, CAT_TEXT },
  });
})(typeof window !== 'undefined' ? window : globalThis);
