/* =====================================================================================
 * Тренажёр «Токенизатор»: справка каждого поля ответа и «что проверить» при неузнанной ошибке — на трёх языках.
 * Запись: rule — формула, exIn (строка или [ru, en, uz]) и ex — пример на своих числах, ru | en | uz — [название, что это,
 * [как считать], частая ошибка, что проверить]. Подключается после tok.js, до texts.js. TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];

  const F = {
    /* ---------------- обучение BPE ---------------- */
    v0: {
      rule: R`V_0 = |\{\text{символы всех слов}\}|`, ruleEn: R`V_0 = |\{\text{symbols of all words}\}|`, ruleUz: R`V_0 = |\{\text{barcha so‘zlar belgilari}\}|`,
      exIn: [R`слова $\texttt{hug}$ и $\texttt{pug}$`, R`the words $\texttt{hug}$ and $\texttt{pug}$`, R`$\texttt{hug}$ va $\texttt{pug}$ so‘zlari`], ex: [R`\{\texttt{h},\texttt{u},\texttt{g},\texttt{p}\} \Rightarrow V_0 = 4`],
      ru: [R`Начальный словарь $V_0$`, 'Сколько разных символов встречается в корпусе. С этих символов начинается словарь.', ['Выпишите символы всех слов.', R`Каждый посчитайте один раз; знак конца слова $\texttt{\_}$, если он есть, — тоже символ.`], 'Повторы не считаются: важны разные символы, а не длина текста.', 'Выпишите символы без повторов; конец слова — тоже символ, если он стоит в разбиении.'],
      en: [R`The initial vocabulary $V_0$`, 'How many different symbols occur in the corpus. The vocabulary starts from them.', ['Write out the symbols of all words.', R`Count each one once; the end-of-word mark $\texttt{\_}$, if present, is a symbol too.`], 'Repetitions do not count: different symbols matter, not the length of the text.', 'List the symbols without repetitions; the end-of-word mark is a symbol too when it stands in the segmentation.'],
      uz: [R`Boshlang‘ich lug‘at $V_0$`, 'Korpusda nechta turli belgi uchraydi. Lug‘at shu belgilardan boshlanadi.', ['Barcha so‘zlarning belgilarini yozib chiqing.', R`Har birini bir marta sanang; so‘z oxiri belgisi $\texttt{\_}$ bo‘lsa, u ham belgi.`], 'Takrorlar sanalmaydi: matn uzunligi emas, turli belgilar muhim.', 'Belgilarni takrorsiz yozing; bo‘linishda so‘z oxiri belgisi bo‘lsa, u ham sanaladi.'],
    },
    n0: {
      rule: R`N_0 = \sum_w c_w\,\ell_w`, exIn: R`$\texttt{hug}$ × 10, $\texttt{pugs}$ × 5`, ex: [R`N_0 = 3\cdot 10 + 4\cdot 5 = 50`],
      ru: [R`Длина корпуса $N_0$ в символах`, 'Сколько токенов занимает весь текст, пока каждый токен — один символ.', ['Посчитайте символы в каждом слове.', 'Умножьте на частоту слова и сложите.'], 'Слово встречается много раз — его длину умножают на частоту.', 'Длина слова в символах на его частоту, затем сумма по всем словам.'],
      en: [R`The corpus length $N_0$ in symbols`, 'How many tokens the whole text takes while every token is one symbol.', ['Count the symbols of every word.', 'Multiply by the frequency of the word and add.'], 'A word occurs many times, so its length is multiplied by its frequency.', 'The length of a word in symbols times its frequency, then the sum over all words.'],
      uz: [R`Korpusning belgilardagi uzunligi $N_0$`, 'Har bir token bitta belgi bo‘lganda butun matn nechta token egallashi.', ['Har bir so‘zdagi belgilarni sanang.', 'So‘z chastotasiga ko‘paytirib qo‘shing.'], 'So‘z ko‘p marta uchraydi — uzunligi chastotaga ko‘paytiriladi.', 'So‘zning belgilardagi uzunligi uning chastotasiga, keyin barcha so‘zlar yig‘indisi.'],
    },
    cnt: {
      rule: R`f(a,b) = \sum_w c_w\cdot\#_w(a\,b)`, exIn: R`$\texttt{h|u|g}$ × 10, $\texttt{p|u|g}$ × 5`, ex: [R`f(\texttt{u},\texttt{g}) = 10 + 5 = 15`],
      ru: [R`Частота пары $f(a,b)$`, 'Сколько раз токены $a$ и $b$ стоят рядом во всём корпусе, в этом порядке.', ['Найдите пару в текущих разбиениях слов.', 'Для каждого слова: число вхождений пары, умноженное на частоту слова.', 'Сложите по словам.'], R`Считают соседей внутри слова: через границу слов пара не идёт, а $(a,b)$ и $(b,a)$ — разные пары.`, 'Возьмите текущее разбиение (после прошлых слияний) и сложите частоты слов, где $a$ и $b$ стоят рядом.'],
      en: [R`The pair count $f(a,b)$`, 'How many times tokens $a$ and $b$ stand next to each other in the whole corpus, in this order.', ['Find the pair in the current segmentations of the words.', 'For every word: the number of occurrences of the pair times the frequency of the word.', 'Add over the words.'], R`Neighbours are counted inside a word: a pair never crosses a word boundary, and $(a,b)$ and $(b,a)$ are different pairs.`, 'Take the current segmentation (after the previous merges) and add the frequencies of the words where $a$ and $b$ are neighbours.'],
      uz: [R`Juftlik chastotasi $f(a,b)$`, '$a$ va $b$ tokenlar butun korpusda shu tartibda necha marta yonma-yon turadi.', ['So‘zlarning joriy bo‘linishidan juftlikni toping.', 'Har bir so‘z uchun: juftlik uchrashlari soni ko‘paytirilgan so‘z chastotasi.', 'So‘zlar bo‘yicha qo‘shing.'], R`Qo‘shnilar so‘z ichida sanaladi: juftlik so‘z chegarasidan o‘tmaydi, $(a,b)$ va $(b,a)$ esa turli juftliklar.`, 'Joriy bo‘linishni oling (oldingi birlashtirishlardan keyin) va $a$ bilan $b$ yonma-yon turgan so‘zlar chastotalarini qo‘shing.'],
    },
    best: {
      rule: R`m_t = \arg\max_{(a,b)} f_t(a,b)`, exIn: R`$f(\texttt{u},\texttt{g}) = 15$, $f(\texttt{h},\texttt{u}) = 10$`, ex: [R`m = (\texttt{u},\texttt{g})`],
      ru: [R`Слияние $m_t$`, 'Какую пару BPE превратит в новый токен.', ['Сравните частоты всех пар.', 'Возьмите самую частую; при равенстве — ту, что встретилась первой при чтении слов по порядку.'], 'Выбирают по частоте, а не по длине или «осмысленности» токена.', 'Найдите наибольшую частоту среди всех пар этого шага, включая посчитанные раньше.'],
      en: [R`The merge $m_t$`, 'Which pair BPE turns into a new token.', ['Compare the counts of all pairs.', 'Take the most frequent one; on a tie — the one met first when reading the words in order.'], 'The choice is by frequency, not by the length or the “meaning” of the token.', 'Find the largest count among all pairs of this step, including those counted earlier.'],
      uz: [R`Birlashtirish $m_t$`, 'BPE qaysi juftlikni yangi tokenga aylantiradi.', ['Barcha juftliklar chastotalarini solishtiring.', 'Eng ko‘p uchraganini oling; teng bo‘lsa — so‘zlarni tartib bilan o‘qiganda birinchi uchraganini.'], 'Tanlov token uzunligi yoki «ma’nosi» bo‘yicha emas, chastota bo‘yicha.', 'Shu qadamning barcha juftliklari ichidan (oldin sanalganlari ham) eng katta chastotani toping.'],
    },
    seg: {
      rule: R`a\,|\,b \;\to\; ab`, exIn: R`$\texttt{h|u|g|s}$, $m = (\texttt{u},\texttt{g})$`, ex: [R`\texttt{h}\,|\,\texttt{ug}\,|\,\texttt{s}`],
      ru: ['Новое разбиение слова', 'Слово после слияния: везде, где выбранные токены стояли рядом, теперь один токен.', ['Идите по слову слева направо.', 'Каждую соседнюю пару $a$, $b$ замените одним токеном $ab$; остальное не трогайте.', 'Запишите токены через пробел.'], 'Слияние применяют ко всем вхождениям пары в слове, но другие пары не сливают.', 'Замените только выбранную пару; буквы слова должны остаться те же и в том же порядке.'],
      en: ['The new segmentation of the word', 'The word after the merge: wherever the chosen tokens were neighbours, there is now one token.', ['Go through the word from left to right.', 'Replace every neighbouring pair $a$, $b$ with one token $ab$; leave the rest as it is.', 'Write the tokens separated by spaces.'], 'The merge applies to every occurrence of the pair in the word, but no other pairs are merged.', 'Replace only the chosen pair; the letters of the word must stay the same and in the same order.'],
      uz: ['So‘zning yangi bo‘linishi', 'Birlashtirishdan keyingi so‘z: tanlangan tokenlar yonma-yon turgan joyda endi bitta token.', ['So‘zni chapdan o‘ngga ko‘rib chiqing.', 'Har bir qo‘shni $a$, $b$ juftlikni bitta $ab$ token bilan almashtiring; qolganiga tegmang.', 'Tokenlarni bo‘sh joy bilan yozing.'], 'Birlashtirish so‘zdagi juftlikning barcha uchrashlariga qo‘llanadi, boshqa juftliklar esa birlashtirilmaydi.', 'Faqat tanlangan juftlikni almashtiring; so‘z harflari o‘sha tartibda qolishi kerak.'],
    },
    nt: {
      rule: R`N_t = N_{t-1} - f_t(m_t)`, exIn: R`$N_0 = 50$, $f(m_1) = 15$`, ex: [R`N_1 = 50 - 15 = 35`],
      ru: [R`Длина корпуса $N_t$ после слияния`, 'Сколько токенов занимает текст теперь. Каждое слияние двух токенов в один убирает один токен.', ['Возьмите длину до слияния.', 'Вычтите частоту слитой пары — столько раз два токена стали одним.', 'Проверка: сложите (токенов в слове) × (частота слова).'], 'Каждая замена убирает один токен, а не два: два исчезли, один появился.', 'Из прежней длины вычтите частоту выбранной пары или сложите длины слов по новым разбиениям.'],
      en: [R`The corpus length $N_t$ after the merge`, 'How many tokens the text takes now. Merging two tokens into one removes one token.', ['Take the length before the merge.', 'Subtract the count of the merged pair — that many times two tokens became one.', 'Check: add up (tokens in the word) × (frequency of the word).'], 'Every replacement removes one token, not two: two disappeared, one appeared.', 'Subtract the count of the chosen pair from the previous length, or add up the word lengths by the new segmentations.'],
      uz: [R`Birlashtirishdan keyingi korpus uzunligi $N_t$`, 'Matn endi nechta token egallaydi. Ikki tokenni bittaga birlashtirish bitta tokenni kamaytiradi.', ['Birlashtirishgacha bo‘lgan uzunlikni oling.', 'Birlashtirilgan juftlik chastotasini ayiring — shuncha marta ikki token bittaga aylandi.', 'Tekshirish: (so‘zdagi tokenlar) × (so‘z chastotasi) larni qo‘shing.'], 'Har bir almashtirish ikkita emas, bitta tokenni kamaytiradi: ikkitasi yo‘qoldi, bittasi paydo bo‘ldi.', 'Oldingi uzunlikdan tanlangan juftlik chastotasini ayiring yoki yangi bo‘linishlar bo‘yicha uzunliklarni qo‘shing.'],
    },
    vt: {
      rule: R`V_t = V_{t-1} + 1`, exIn: R`$V_0 = 7$`, ex: [R`V_1 = 7 + 1 = 8`],
      ru: [R`Размер словаря $V_t$`, 'Слияние добавляет в словарь один новый токен.', ['Прибавьте к прежнему размеру единицу.'], 'Старые токены из словаря не удаляют: они нужны, чтобы записать новые слова.', 'Один шаг обучения — один новый токен; прежние остаются.'],
      en: [R`The vocabulary size $V_t$`, 'A merge adds one new token to the vocabulary.', ['Add one to the previous size.'], 'The old tokens are not removed: they are needed to write new words.', 'One training step — one new token; the previous ones stay.'],
      uz: [R`Lug‘at hajmi $V_t$`, 'Birlashtirish lug‘atga bitta yangi token qo‘shadi.', ['Oldingi hajmga birni qo‘shing.'], 'Eski tokenlar lug‘atdan o‘chirilmaydi: ular yangi so‘zlarni yozish uchun kerak.', 'O‘qitishning bir qadami — bitta yangi token; oldingilari qoladi.'],
    },
    avg: {
      rule: R`\bar n = \frac{N_K}{\sum_w c_w}`, exIn: R`$N_K = 35$, $\sum c_w = 15$`, ex: [R`\bar n = \frac{35}{15} \approx 2{,}3333`],
      ru: [R`Токенов на слово $\bar n$`, 'Сколько токенов в среднем занимает одно слово текста.', ['Сложите частоты слов — столько слов в тексте.', 'Разделите длину корпуса на это число.'], 'Делят на число слов в тексте, а не на число разных слов.', 'В знаменателе — сумма частот всех слов.'],
      en: [R`Tokens per word $\bar n$`, 'How many tokens one word of the text takes on average.', ['Add up the word frequencies — that many words are in the text.', 'Divide the corpus length by this number.'], 'Divide by the number of words in the text, not by the number of different words.', 'The denominator is the sum of the frequencies of all words.'],
      uz: [R`So‘zga tokenlar $\bar n$`, 'Matnning bitta so‘zi o‘rtacha nechta token egallaydi.', ['So‘zlar chastotalarini qo‘shing — matnda shuncha so‘z bor.', 'Korpus uzunligini shu songa bo‘ling.'], 'Turli so‘zlar soniga emas, matndagi so‘zlar soniga bo‘linadi.', 'Maxrajda — barcha so‘zlar chastotalari yig‘indisi.'],
    },
    rho: {
      rule: R`\rho = \frac{N_0}{N_K}`, exIn: R`$N_0 = 50$, $N_K = 35$`, ex: [R`\rho = \frac{50}{35} \approx 1{,}4286`],
      ru: [R`Сжатие $\rho$`, 'Во сколько раз текст стал короче, чем посимвольная запись.', ['Разделите начальную длину на конечную.'], 'Сжатие больше единицы; если вышло меньше — дробь перевёрнута.', 'Начальная длина — в числителе.'],
      en: [R`Compression $\rho$`, 'How many times shorter the text became than its symbol-by-symbol form.', ['Divide the initial length by the final one.'], 'Compression is greater than one; if you got less, the fraction is upside down.', 'The initial length is in the numerator.'],
      uz: [R`Siqish $\rho$`, 'Matn belgilab yozilganiga qaraganda necha marta qisqardi.', ['Boshlang‘ich uzunlikni oxirgisiga bo‘ling.'], 'Siqish birdan katta; kichik chiqsa — kasr teskari.', 'Boshlang‘ich uzunlik — suratda.'],
    },
    /* ---------------- обучение WordPiece ---------------- */
    sf: {
      rule: R`f(a) = \sum_w c_w\cdot\#_w(a)`, exIn: R`$\texttt{h|\#\#u|\#\#g}$ × 10, $\texttt{p|\#\#u|\#\#g}$ × 5`, ex: [R`f(\texttt{\#\#u}) = 10 + 5 = 15`],
      ru: [R`Частота токена $f(a)$`, 'Сколько раз токен встречается в текущих разбиениях всего корпуса.', ['Найдите слова, где есть этот токен.', 'Сложите их частоты (два вхождения — частота дважды).'], R`$\texttt{g}$ и $\texttt{\#\#g}$ — разные токены: первый стоит в начале слова, второй — внутри.`, 'Сложите частоты слов, в разбиении которых есть именно этот токен, с тем же ##.'],
      en: [R`The token count $f(a)$`, 'How many times the token occurs in the current segmentations of the whole corpus.', ['Find the words that contain this token.', 'Add their frequencies (two occurrences — the frequency twice).'], R`$\texttt{g}$ and $\texttt{\#\#g}$ are different tokens: the first starts a word, the second stands inside.`, 'Add the frequencies of the words whose segmentation contains exactly this token, with the same ##.'],
      uz: [R`Token chastotasi $f(a)$`, 'Token butun korpusning joriy bo‘linishlarida necha marta uchraydi.', ['Shu token bor so‘zlarni toping.', 'Ularning chastotalarini qo‘shing (ikki marta uchrasa — chastota ikki marta).'], R`$\texttt{g}$ va $\texttt{\#\#g}$ — turli tokenlar: birinchisi so‘z boshida, ikkinchisi ichida turadi.`, 'Bo‘linishida aynan shu token (o‘sha ## bilan) bor so‘zlar chastotalarini qo‘shing.'],
    },
    score: {
      rule: R`s(a,b) = \frac{f(a,b)}{f(a)\,f(b)}`, exIn: R`$f(a,b) = 5$, $f(a) = 20$, $f(b) = 5$`, ex: [R`s = \frac{5}{20\cdot 5} = 0{,}05`],
      ru: [R`Оценка пары $s(a,b)$`, 'Насколько чаще токены стоят рядом, чем можно ждать по их собственным частотам. Редкие, но неразлучные соседи получают больше.', ['Возьмите частоту пары.', 'Разделите на произведение частот обоих токенов.'], 'Делят на произведение частот, а не на сумму.', 'В знаменателе — частоты обоих токенов, перемноженные; берите их после прошлых слияний.'],
      en: [R`The pair score $s(a,b)$`, 'How much more often the tokens are neighbours than their own counts suggest. Rare but inseparable neighbours get more.', ['Take the count of the pair.', 'Divide by the product of the counts of both tokens.'], 'Divide by the product of the counts, not by the sum.', 'The denominator is the product of the counts of both tokens; take the counts after the previous merges.'],
      uz: [R`Juftlik bahosi $s(a,b)$`, 'Tokenlar o‘z chastotalariga qaraganda qanchalik ko‘p yonma-yon turadi. Kam, lekin ajralmas qo‘shnilar ko‘proq oladi.', ['Juftlik chastotasini oling.', 'Ikkala token chastotalari ko‘paytmasiga bo‘ling.'], 'Yig‘indiga emas, chastotalar ko‘paytmasiga bo‘linadi.', 'Maxrajda — ikkala token chastotalari ko‘paytmasi; ularni oldingi birlashtirishlardan keyin oling.'],
    },
    bestS: {
      rule: R`m_t = \arg\max_{(a,b)} s_t(a,b)`, exIn: R`$s(\texttt{\#\#g},\texttt{\#\#s}) = 0{,}05$, $s(\texttt{\#\#u},\texttt{\#\#g}) = 0{,}0278$`, ex: [R`m = (\texttt{\#\#g},\texttt{\#\#s})`],
      ru: [R`Слияние $m_t$ в WordPiece`, 'Какую пару WordPiece превратит в новый токен.', ['Сравните оценки всех пар.', 'Возьмите наибольшую оценку; при равенстве — пару, встреченную первой.'], 'Самая частая пара часто проигрывает: её токены и без того часты.', 'Сравнивайте оценки $s$, а не частоты $f$.'],
      en: [R`The WordPiece merge $m_t$`, 'Which pair WordPiece turns into a new token.', ['Compare the scores of all pairs.', 'Take the largest score; on a tie — the pair met first.'], 'The most frequent pair often loses: its tokens are frequent anyway.', 'Compare the scores $s$, not the counts $f$.'],
      uz: [R`WordPiece birlashtirishi $m_t$`, 'WordPiece qaysi juftlikni yangi tokenga aylantiradi.', ['Barcha juftliklar baholarini solishtiring.', 'Eng katta bahoni oling; teng bo‘lsa — birinchi uchragan juftlikni.'], 'Eng ko‘p uchraydigan juftlik ko‘pincha yutqazadi: uning tokenlari shusiz ham ko‘p.', '$f$ chastotalarni emas, $s$ baholarni solishtiring.'],
    },
    segw: {
      rule: R`a\,|\,\texttt{\#\#}b \;\to\; ab`, exIn: R`$\texttt{h|\#\#u|\#\#g|\#\#s}$, $m = (\texttt{\#\#g},\texttt{\#\#s})$`, ex: [R`\texttt{h}\,|\,\texttt{\#\#u}\,|\,\texttt{\#\#gs}`],
      ru: ['Новое разбиение слова', R`Слово после слияния. Внутренние $\texttt{\#\#}$ у второго токена исчезают, у первого — остаются.`, ['Замените выбранную пару одним токеном.', R`Новый токен начинается с $\texttt{\#\#}$, только если с них начинался первый токен пары.`, 'Запишите токены через пробел.'], R`Из $\texttt{\#\#g}$ и $\texttt{\#\#s}$ получается $\texttt{\#\#gs}$, а не $\texttt{\#\#g\#\#s}$.`, 'Сливается только выбранная пара; ## стоит у каждого токена, который продолжает слово.'],
      en: ['The new segmentation of the word', R`The word after the merge. The $\texttt{\#\#}$ of the second token disappears, that of the first stays.`, ['Replace the chosen pair with one token.', R`The new token starts with $\texttt{\#\#}$ only if the first token of the pair did.`, 'Write the tokens separated by spaces.'], R`$\texttt{\#\#g}$ and $\texttt{\#\#s}$ give $\texttt{\#\#gs}$, not $\texttt{\#\#g\#\#s}$.`, 'Only the chosen pair is merged; ## stands at every token that continues a word.'],
      uz: ['So‘zning yangi bo‘linishi', R`Birlashtirishdan keyingi so‘z. Ikkinchi tokenning $\texttt{\#\#}$ belgisi yo‘qoladi, birinchisiniki qoladi.`, ['Tanlangan juftlikni bitta token bilan almashtiring.', R`Yangi token faqat juftlikning birinchi tokeni $\texttt{\#\#}$ bilan boshlangan bo‘lsa, shu belgi bilan boshlanadi.`, 'Tokenlarni bo‘sh joy bilan yozing.'], R`$\texttt{\#\#g}$ va $\texttt{\#\#s}$ dan $\texttt{\#\#g\#\#s}$ emas, $\texttt{\#\#gs}$ chiqadi.`, 'Faqat tanlangan juftlik birlashadi; ## so‘zni davom ettiruvchi har bir token oldida turadi.'],
    },
    /* ---------------- кодирование BPE ---------------- */
    rank: {
      rule: R`r = \min\{\mathrm{rank}(a,b) : a\,b \text{ — соседи}\}`, ruleEn: R`r = \min\{\mathrm{rank}(a,b) : a\,b \text{ are neighbours}\}`, ruleUz: R`r = \min\{\mathrm{rank}(a,b) : a\,b \text{ — qo‘shnilar}\}`,
      exIn: [R`$\texttt{b|u|g}$; слияния: 0 — $\texttt{u g}$, 1 — $\texttt{b u}$`, R`$\texttt{b|u|g}$; merges: 0 — $\texttt{u g}$, 1 — $\texttt{b u}$`, R`$\texttt{b|u|g}$; birlashtirishlar: 0 — $\texttt{u g}$, 1 — $\texttt{b u}$`], ex: [R`r = \min\{1, 0\} = 0`],
      ru: ['Номер слияния $r$', 'Какое правило из списка применить сейчас: среди соседних пар слова — то, что выучено раньше всех.', ['Выпишите соседние пары текущего разбиения.', 'Найдите их в списке слияний и возьмите наименьший номер (нумерация с нуля).'], 'Применяют не первую слева пару, а пару с наименьшим номером.', 'Пройдите список слияний сверху: первое правило, пара которого стоит рядом в слове, и есть ответ. Номера — с 0.'],
      en: ['The merge number $r$', 'Which rule of the list to apply now: among the neighbouring pairs of the word — the one learned first.', ['Write out the neighbouring pairs of the current segmentation.', 'Find them in the merge list and take the smallest number (counting from zero).'], 'It is not the leftmost pair that is applied but the pair with the smallest number.', 'Go down the merge list: the first rule whose pair stands together in the word is the answer. Numbers start from 0.'],
      uz: ['Birlashtirish raqami $r$', 'Hozir ro‘yxatdagi qaysi qoida qo‘llanadi: so‘zdagi qo‘shni juftliklar ichida eng oldin o‘rganilgani.', ['Joriy bo‘linishning qo‘shni juftliklarini yozing.', 'Ularni birlashtirishlar ro‘yxatidan topib, eng kichik raqamni oling (noldan boshlab).'], 'Chapdagi birinchi juftlik emas, eng kichik raqamli juftlik qo‘llanadi.', 'Ro‘yxatni yuqoridan ko‘ring: juftligi so‘zda yonma-yon turgan birinchi qoida — javob. Raqamlar 0 dan.'],
    },
    segenc: {
      rule: R`a\,|\,b \;\to\; ab`, exIn: R`$\texttt{b|u|g}$, $r = 0$: $\texttt{u g}$`, ex: [R`\texttt{b}\,|\,\texttt{ug}`],
      ru: ['Разбиение после слияния', 'Слово после того, как правило применили ко всем его вхождениям.', ['Склейте пару выбранного правила.', 'Остальные токены оставьте как есть и запишите всё через пробел.'], 'За один шаг применяется одно правило.', 'Склейте только пару правила с номером $r$.'],
      en: ['The segmentation after the merge', 'The word after the rule was applied to all its occurrences.', ['Join the pair of the chosen rule.', 'Leave the other tokens as they are and write everything separated by spaces.'], 'One step applies one rule.', 'Join only the pair of rule number $r$.'],
      uz: ['Birlashtirishdan keyingi bo‘linish', 'Qoida barcha uchrashlariga qo‘llanganidan keyingi so‘z.', ['Tanlangan qoida juftligini yopishtiring.', 'Qolgan tokenlarni o‘zgartirmay, hammasini bo‘sh joy bilan yozing.'], 'Bir qadamda bitta qoida qo‘llanadi.', 'Faqat $r$ raqamli qoida juftligini yopishtiring.'],
    },
    id: {
      rule: R`\mathrm{id}(t) = \begin{cases} \text{№ в алфавите} \\ A + r \end{cases}`, ruleEn: R`\mathrm{id}(t) = \begin{cases} \text{index in the alphabet} \\ A + r \end{cases}`, ruleUz: R`\mathrm{id}(t) = \begin{cases} \text{alifbodagi raqam} \\ A + r \end{cases}`,
      exIn: R`$A = 5$, $\texttt{ug}$: $r = 0$`, ex: [R`\mathrm{id}(\texttt{ug}) = 5 + 0 = 5`],
      ru: ['Номер токена (id)', 'Число, которое получает модель вместо токена: строка таблицы эмбеддингов.', ['Один символ — его номер в алфавите, с нуля.', 'Слитый токен — $A + r$: сначала идут $A$ символов, за ними токены в порядке слияний.'], 'Номера слияний начинаются с нуля, но в словаре перед ними стоят все символы алфавита.', 'Для слитого токена прибавьте к номеру слияния размер алфавита $A$; счёт — с нуля.'],
      en: ['The token number (id)', 'The number the model receives instead of the token: a row of the embedding table.', ['A single symbol — its index in the alphabet, from zero.', 'A merged token — $A + r$: first come the $A$ symbols, then the tokens in the order of merges.'], 'Merge numbers start from zero, but all symbols of the alphabet stand before them in the vocabulary.', 'For a merged token add the alphabet size $A$ to the merge number; counting starts from zero.'],
      uz: ['Token raqami (id)', 'Model token o‘rniga oladigan son: embeddinglar jadvalining satri.', ['Bitta belgi — alifbodagi raqami, noldan.', 'Birlashtirilgan token — $A + r$: avval $A$ ta belgi, keyin birlashtirish tartibidagi tokenlar.'], 'Birlashtirish raqamlari noldan boshlanadi, lekin lug‘atda ulardan oldin alifboning barcha belgilari turadi.', 'Birlashtirilgan token uchun raqamga alifbo hajmi $A$ ni qo‘shing; sanoq noldan.'],
    },
    ntok: {
      rule: R`T = \#\text{токенов}`, ruleEn: R`T = \#\text{tokens}`, ruleUz: R`T = \#\text{tokenlar}`, exIn: R`$\texttt{b|ug}$, $\texttt{h|ug|s}$`, ex: [R`T = 2 + 3 = 5`],
      ru: ['Число токенов $T$', 'Длина последовательности, которую увидит модель. За неё платят временем и памятью.', ['Сложите число токенов во всех словах задачи.'], 'Считают токены, а не буквы.', 'Посчитайте токены итоговых разбиений.'],
      en: ['The number of tokens $T$', 'The length of the sequence the model will see. It costs time and memory.', ['Add up the tokens of all words of the problem.'], 'Count tokens, not letters.', 'Count the tokens of the final segmentations.'],
      uz: ['Tokenlar soni $T$', 'Model ko‘radigan ketma-ketlik uzunligi. Uning uchun vaqt va xotira sarflanadi.', ['Masaladagi barcha so‘zlar tokenlari sonini qo‘shing.'], 'Harflar emas, tokenlar sanaladi.', 'Yakuniy bo‘linishlardagi tokenlarni sanang.'],
    },
    cpt: {
      rule: R`q = \frac{\text{букв}}{T}`, ruleEn: R`q = \frac{\text{letters}}{T}`, ruleUz: R`q = \frac{\text{harflar}}{T}`, exIn: ['7 букв, $T = 5$', '7 letters, $T = 5$', '7 harf, $T = 5$'], ex: [R`q = \frac{7}{5} = 1{,}4`],
      ru: ['Букв на токен $q$', 'Сколько букв в среднем несёт один токен: чем больше, тем короче запись.', ['Посчитайте буквы слов (знак конца слова — не буква).', 'Разделите на число токенов.'], 'Буквы — в числителе.', 'Число букв разделите на число токенов.'],
      en: ['Letters per token $q$', 'How many letters one token carries on average: the more, the shorter the record.', ['Count the letters of the words (the end-of-word mark is not a letter).', 'Divide by the number of tokens.'], 'The letters are in the numerator.', 'Divide the number of letters by the number of tokens.'],
      uz: ['Tokenga harflar $q$', 'Bitta token o‘rtacha nechta harf tashiydi: qancha ko‘p bo‘lsa, yozuv shuncha qisqa.', ['So‘zlar harflarini sanang (so‘z oxiri belgisi — harf emas).', 'Tokenlar soniga bo‘ling.'], 'Harflar — suratda.', 'Harflar sonini tokenlar soniga bo‘ling.'],
    },
    /* ---------------- кодирование WordPiece ---------------- */
    mlen: {
      rule: R`\ell = \max\{\ell : w_{i:i+\ell} \in \text{словарь}\}`, ruleEn: R`\ell = \max\{\ell : w_{i:i+\ell} \in \text{vocabulary}\}`, ruleUz: R`\ell = \max\{\ell : w_{i:i+\ell} \in \text{lug‘at}\}`,
      exIn: [R`$\texttt{hugs}$, в словаре $\texttt{h}$, $\texttt{hug}$, $\texttt{\#\#s}$`, R`$\texttt{hugs}$, the vocabulary has $\texttt{h}$, $\texttt{hug}$, $\texttt{\#\#s}$`, R`$\texttt{hugs}$, lug‘atda $\texttt{h}$, $\texttt{hug}$, $\texttt{\#\#s}$ bor`], ex: [R`\ell_1 = |\texttt{hug}| = 3`],
      ru: [R`Длина куска $\ell$`, 'Сколько букв забирает самый длинный кусок из словаря, начиная с текущего места.', ['Возьмите весь остаток слова и поищите его в словаре (не с начала слова — с ##).', 'Нет — отбрасывайте по одной букве справа, пока не найдётся.', 'Не нашлось даже одной буквы — ответ 0.'], 'Жадный поиск идёт от длинного к короткому; знаки ## в длину не входят.', 'Начинайте с самого длинного остатка и укорачивайте справа; ## не считайте.'],
      en: [R`The piece length $\ell$`, 'How many letters the longest piece of the vocabulary takes from the current place.', ['Take the whole rest of the word and look it up (not at the word start — with ##).', 'Not found — drop one letter from the right until something is found.', 'Not even one letter is found — the answer is 0.'], 'The greedy search goes from long to short; the ## marks do not count in the length.', 'Start with the longest rest and shorten it from the right; do not count ##.'],
      uz: [R`Bo‘lak uzunligi $\ell$`, 'Joriy joydan boshlab lug‘atdagi eng uzun bo‘lak nechta harf oladi.', ['So‘zning butun qolgan qismini lug‘atdan qidiring (so‘z boshi bo‘lmasa — ## bilan).', 'Yo‘q bo‘lsa — topilguncha o‘ngdan bittadan harf tashlang.', 'Bitta harf ham topilmasa — javob 0.'], 'Ochko‘z qidiruv uzundan qisqaga boradi; ## belgilari uzunlikka kirmaydi.', 'Eng uzun qoldiqdan boshlab o‘ngdan qisqartiring; ## ni sanamang.'],
    },
    piece: {
      rule: R`t = \begin{cases} w_{0:\ell}, & i = 0 \\ \texttt{\#\#}\,w_{i:i+\ell}, & i > 0 \end{cases}`, exIn: R`$\texttt{hugs}$, $i = 3$, $\ell = 1$`, ex: [R`t = \texttt{\#\#s}`],
      ru: ['Токен $t$', 'Найденный кусок в том виде, в каком он стоит в словаре.', ['В начале слова — как есть.', 'Внутри слова — с ## впереди.', 'Если кусок не нашёлся — [UNK].'], '## показывает, что токен продолжает слово: по нему слово потом собирают обратно.', 'Не с начала слова — допишите ##; ничего не нашлось — [UNK].'],
      en: ['The token $t$', 'The found piece in the form it has in the vocabulary.', ['At the start of the word — as it is.', 'Inside the word — with ## in front.', 'If no piece was found — [UNK].'], '## shows that the token continues a word: it is used to put the word back together.', 'Not at the word start — add ##; nothing found — [UNK].'],
      uz: ['$t$ token', 'Topilgan bo‘lak lug‘atdagi ko‘rinishida.', ['So‘z boshida — o‘zicha.', 'So‘z ichida — oldida ## bilan.', 'Bo‘lak topilmasa — [UNK].'], '## token so‘zni davom ettirishini bildiradi: keyin so‘z shu orqali qayta yig‘iladi.', 'So‘z boshi bo‘lmasa — ## qo‘shing; hech narsa topilmasa — [UNK].'],
    },
    pos: {
      rule: R`i_{k} = i_{k-1} + \ell_k`, exIn: R`$i_1 = 3$, $\ell_2 = 1$`, ex: [R`i_2 = 3 + 1 = 4`],
      ru: ['Следующее место $i$', 'Сколько букв слова уже разобрано. Дальше поиск начинается отсюда.', ['Прибавьте длину куска к прежнему месту.'], 'Считают буквы слова: ## длины не добавляет.', 'Прежнее место плюс длина найденного куска.'],
      en: ['The next place $i$', 'How many letters of the word are already taken. The next search starts here.', ['Add the piece length to the previous place.'], 'Count the letters of the word: ## adds no length.', 'The previous place plus the length of the found piece.'],
      uz: ['Keyingi joy $i$', 'So‘zning nechta harfi ajratib bo‘lindi. Keyingi qidiruv shu yerdan boshlanadi.', ['Bo‘lak uzunligini oldingi joyga qo‘shing.'], 'So‘z harflari sanaladi: ## uzunlik qo‘shmaydi.', 'Oldingi joy plyus topilgan bo‘lak uzunligi.'],
    },
    segwp: {
      rule: R`S(w) = t_1\,|\,t_2\,|\,\dots`, exIn: R`$t_1 = \texttt{hug}$, $t_2 = \texttt{\#\#s}$`, ex: [R`S(\texttt{hugs}) = \texttt{hug}\,|\,\texttt{\#\#s}`],
      ru: ['Разбиение слова', 'Все найденные токены по порядку.', ['Выпишите токены слова через пробел.', 'Если на каком-то месте кусок не нашёлся, всё слово — один токен [UNK].'], '[UNK] заменяет слово целиком, а не только непонятный хвост.', 'Соедините токены шагов этого слова; одно «не найдено» превращает всё слово в [UNK].'],
      en: ['The segmentation of the word', 'All found tokens in order.', ['Write the tokens of the word separated by spaces.', 'If at some place no piece was found, the whole word is one token [UNK].'], '[UNK] replaces the whole word, not only the unknown tail.', 'Join the tokens of the steps of this word; one “not found” turns the whole word into [UNK].'],
      uz: ['So‘z bo‘linishi', 'Topilgan barcha tokenlar tartib bilan.', ['So‘z tokenlarini bo‘sh joy bilan yozing.', 'Biror joyda bo‘lak topilmasa, butun so‘z — bitta [UNK] token.'], '[UNK] faqat noma’lum oxirini emas, butun so‘zni almashtiradi.', 'Shu so‘z qadamlari tokenlarini birlashtiring; bitta «topilmadi» butun so‘zni [UNK] ga aylantiradi.'],
    },
    idv: {
      rule: R`\mathrm{id}(t) = \text{№ в словаре}`, ruleEn: R`\mathrm{id}(t) = \text{index in the vocabulary}`, ruleUz: R`\mathrm{id}(t) = \text{lug‘atdagi raqam}`, exIn: [R`словарь: $\texttt{[UNK]}, \texttt{h}, \texttt{hug}$`, R`vocabulary: $\texttt{[UNK]}, \texttt{h}, \texttt{hug}$`, R`lug‘at: $\texttt{[UNK]}, \texttt{h}, \texttt{hug}$`], ex: [R`\mathrm{id}(\texttt{hug}) = 2`],
      ru: ['Номер токена (id)', 'Место токена в словаре, считая с нуля.', ['Найдите токен в списке.', 'Посчитайте, сколько токенов стоит перед ним.'], 'Первый токен словаря имеет номер 0.', 'Номер — это число токенов перед ним в списке; ## — часть токена.'],
      en: ['The token number (id)', 'The place of the token in the vocabulary, counting from zero.', ['Find the token in the list.', 'Count how many tokens stand before it.'], 'The first token of the vocabulary has number 0.', 'The number is how many tokens stand before it in the list; ## is a part of the token.'],
      uz: ['Token raqami (id)', 'Tokenning lug‘atdagi o‘rni, noldan sanab.', ['Tokenni ro‘yxatdan toping.', 'Undan oldin nechta token turganini sanang.'], 'Lug‘atning birinchi tokeni raqami — 0.', 'Raqam — ro‘yxatda undan oldin turgan tokenlar soni; ## — tokenning bir qismi.'],
    },
    /* ---------------- Unigram ---------------- */
    Z: {
      rule: R`Z = \sum_t n_t`, exIn: R`$n = 10, 5, 25$`, ex: [R`Z = 10 + 5 + 25 = 40`],
      ru: ['Сумма частот $Z$', 'На неё делят, чтобы из частот получились вероятности.', ['Сложите частоты всех токенов словаря.'], 'В сумму входят все токены, даже те, которых нет в слове.', 'Сложите весь словарь, а не только подходящие токены.'],
      en: ['The sum of counts $Z$', 'Counts are divided by it to become probabilities.', ['Add the counts of all tokens of the vocabulary.'], 'All tokens are in the sum, even those that do not occur in the word.', 'Add the whole vocabulary, not only the matching tokens.'],
      uz: ['Chastotalar yig‘indisi $Z$', 'Chastotalardan ehtimolliklar chiqishi uchun unga bo‘linadi.', ['Lug‘atning barcha tokenlari chastotalarini qo‘shing.'], 'Yig‘indiga barcha tokenlar kiradi, so‘zda uchramaydiganlari ham.', 'Faqat mos tokenlarni emas, butun lug‘atni qo‘shing.'],
    },
    p: {
      rule: R`p(t) = \frac{n_t}{Z}`, exIn: R`$n_t = 5$, $Z = 40$`, ex: [R`p = \frac{5}{40} = 0{,}125`],
      ru: ['Вероятность токена $p(t)$', 'Доля токена среди всех токенов словаря.', ['Разделите частоту токена на $Z$.'], 'Сумма всех вероятностей словаря равна 1.', 'Частота токена — в числителе, $Z$ — в знаменателе.'],
      en: ['The token probability $p(t)$', 'The share of the token among all tokens of the vocabulary.', ['Divide the count of the token by $Z$.'], 'All probabilities of the vocabulary add up to 1.', 'The count of the token is in the numerator, $Z$ in the denominator.'],
      uz: ['Token ehtimolligi $p(t)$', 'Tokenning lug‘atdagi barcha tokenlar orasidagi ulushi.', ['Token chastotasini $Z$ ga bo‘ling.'], 'Lug‘atning barcha ehtimolliklari yig‘indisi 1 ga teng.', 'Token chastotasi — suratda, $Z$ — maxrajda.'],
    },
    lnp: {
      rule: R`\ln p(t) = \ln\frac{n_t}{Z}`, exIn: R`$p = 0{,}125$`, ex: [R`\ln 0{,}125 \approx -2{,}0794`],
      ru: [R`Логарифм вероятности $\ln p(t)$`, 'Логарифм превращает произведение вероятностей в сумму: складывать проще и надёжнее.', ['Возьмите натуральный логарифм вероятности (в поле: ln(1/8)).'], 'Вероятность меньше 1, поэтому логарифм отрицательный.', R`Натуральный логарифм ($\ln$) от вероятности; знак — минус.`],
      en: [R`The log-probability $\ln p(t)$`, 'The logarithm turns a product of probabilities into a sum: adding is simpler and safer.', ['Take the natural logarithm of the probability (in the box: ln(1/8)).'], 'A probability is below 1, so its logarithm is negative.', R`The natural logarithm ($\ln$) of the probability; the sign is minus.`],
      uz: [R`Ehtimollik logarifmi $\ln p(t)$`, 'Logarifm ehtimolliklar ko‘paytmasini yig‘indiga aylantiradi: qo‘shish osonroq va ishonchliroq.', ['Ehtimollikning natural logarifmini oling (maydonda: ln(1/8)).'], 'Ehtimollik 1 dan kichik, shuning uchun logarifm manfiy.', R`Ehtimollikning natural logarifmi ($\ln$); ishorasi — minus.`],
    },
    cand: {
      rule: R`u_{i\to j} = b_i + \ln p(w_{i:j})`, exIn: R`$b_1 = -2$, $\ln p = -1{,}5$`, ex: [R`u = -2 + (-1{,}5) = -3{,}5`],
      ru: [R`Кандидат $u_{i\to j}$`, 'Лучшая запись первых $i$ букв плюс один токен, который доводит до места $j$.', ['Возьмите лучшую сумму $b_i$ для начала.', R`Прибавьте $\ln p$ последнего токена.`], R`Без $b_i$ получилась бы цена одного токена, а не всего начала слова.`, R`Сложите $b_i$ того места, где начинается токен, и $\ln p$ этого токена.`],
      en: [R`The candidate $u_{i\to j}$`, 'The best record of the first $i$ letters plus one token that brings us to place $j$.', ['Take the best sum $b_i$ for the beginning.', R`Add $\ln p$ of the last token.`], R`Without $b_i$ it would be the price of one token, not of the whole beginning of the word.`, R`Add $b_i$ of the place where the token starts and $\ln p$ of this token.`],
      uz: [R`Nomzod $u_{i\to j}$`, 'Birinchi $i$ harfning eng yaxshi yozuvi plyus $j$ joyga olib boradigan bitta token.', ['Boshi uchun eng yaxshi $b_i$ yig‘indini oling.', R`Oxirgi tokenning $\ln p$ sini qo‘shing.`], R`$b_i$ siz bu so‘z boshining emas, bitta tokenning narxi bo‘lar edi.`, R`Token boshlanadigan joyning $b_i$ si va shu tokenning $\ln p$ sini qo‘shing.`],
    },
    last: {
      rule: R`t_j = \arg\max_i\, u_{i\to j}`, exIn: R`$u_{0\to 2} = -2{,}1$, $u_{1\to 2} = -3{,}5$`, ex: [R`t_2 = w_{0:2}`],
      ru: ['Последний токен $t_j$', 'Каким токеном заканчивается лучшая запись первых $j$ букв. По этим пометкам потом восстановят разбиение.', ['Сравните кандидатов.', 'Возьмите наибольшего: ближе к нулю — вероятнее.'], 'Числа отрицательные: −2 больше, чем −3.', 'Больше то отрицательное число, которое ближе к нулю.'],
      en: ['The last token $t_j$', 'Which token ends the best record of the first $j$ letters. The segmentation is restored from these marks.', ['Compare the candidates.', 'Take the largest: closer to zero is more probable.'], 'The numbers are negative: −2 is greater than −3.', 'Of negative numbers the greater is the one closer to zero.'],
      uz: ['Oxirgi token $t_j$', 'Birinchi $j$ harfning eng yaxshi yozuvi qaysi token bilan tugaydi. Bo‘linish shu belgilar bo‘yicha tiklanadi.', ['Nomzodlarni solishtiring.', 'Eng kattasini oling: nolga yaqinroq — ehtimolliroq.'], 'Sonlar manfiy: −2 soni −3 dan katta.', 'Manfiy sonlardan nolga yaqinrog‘i katta.'],
    },
    bestj: {
      rule: R`b_j = \max_i\,\bigl(b_i + \ln p(w_{i:j})\bigr),\quad b_0 = 0`, exIn: R`$u_{0\to 2} = -2{,}1$, $u_{1\to 2} = -3{,}5$`, ex: [R`b_2 = \max\{-2{,}1;\ -3{,}5\} = -2{,}1`],
      ru: ['Лучшая сумма $b_j$', 'Наибольшая сумма логарифмов для первых $j$ букв. Дальше к ней будут прибавлять следующие токены.', ['Посчитайте всех кандидатов, которые заканчиваются на месте $j$.', 'Возьмите наибольшего.'], 'Берут максимум, а не сумму кандидатов.', 'Наибольший из кандидатов места $j$ — тот, что ближе к нулю.'],
      en: ['The best sum $b_j$', 'The largest sum of logarithms for the first $j$ letters. The next tokens will be added to it.', ['Compute all candidates that end at place $j$.', 'Take the largest.'], 'It is the maximum of the candidates, not their sum.', 'The largest of the candidates of place $j$ — the one closest to zero.'],
      uz: ['Eng yaxshi yig‘indi $b_j$', 'Birinchi $j$ harf uchun logarifmlarning eng katta yig‘indisi. Keyingi tokenlar unga qo‘shiladi.', ['$j$ joyda tugaydigan barcha nomzodlarni hisoblang.', 'Eng kattasini oling.'], 'Nomzodlar yig‘indisi emas, maksimumi olinadi.', '$j$ joy nomzodlarining eng kattasi — nolga eng yaqini.'],
    },
    segu: {
      rule: R`S = \dots\,|\,t_{j'}\,|\,t_j,\quad j' = j - |t_j|`, exIn: R`$\texttt{hug}$: $t_3 = \texttt{ug}$, $t_1 = \texttt{h}$`, ex: [R`S = \texttt{h}\,|\,\texttt{ug}`],
      ru: ['Лучшее разбиение', 'Токены восстанавливают с конца слова по пометкам «последний токен».', ['Начните с конца: возьмите последний токен.', 'Отступите на его длину и посмотрите пометку там; повторяйте до начала слова.', 'Запишите токены слева направо.'], 'Не каждая пометка попадёт в ответ: берут только те, куда привёл отступ.', 'Идите с конца слова назад, каждый раз отступая на длину токена.'],
      en: ['The best segmentation', 'The tokens are restored from the end of the word by the “last token” marks.', ['Start from the end: take the last token.', 'Step back by its length and look at the mark there; repeat until the beginning.', 'Write the tokens from left to right.'], 'Not every mark gets into the answer: only those reached by stepping back.', 'Go from the end of the word back, each time stepping by the length of the token.'],
      uz: ['Eng yaxshi bo‘linish', 'Tokenlar «oxirgi token» belgilari bo‘yicha so‘z oxiridan tiklanadi.', ['Oxiridan boshlang: oxirgi tokenni oling.', 'Uning uzunligicha orqaga qayting va u yerdagi belgiga qarang; so‘z boshigacha takrorlang.', 'Tokenlarni chapdan o‘ngga yozing.'], 'Har bir belgi javobga kirmaydi: faqat orqaga qaytishda uchraganlari.', 'So‘z oxiridan orqaga, har safar token uzunligicha qaytib boring.'],
    },
    P: {
      rule: R`P(S) = \prod_{t\in S} p(t) = e^{b_L}`, exIn: R`$b_L = -2{,}1$`, ex: [R`P = e^{-2{,}1} \approx 0{,}1225`],
      ru: ['Вероятность разбиения $P(S)$', 'Произведение вероятностей токенов лучшего разбиения.', ['Возьмите экспоненту лучшей суммы (в поле: exp(b3)).', 'Проверка: перемножьте вероятности токенов.'], 'Вероятность — от 0 до 1, логарифм — отрицательный: это разные числа.', 'Экспонента последней лучшей суммы.'],
      en: ['The segmentation probability $P(S)$', 'The product of the token probabilities of the best segmentation.', ['Take the exponential of the best sum (in the box: exp(b3)).', 'Check: multiply the probabilities of the tokens.'], 'A probability is between 0 and 1, a logarithm is negative: these are different numbers.', 'The exponential of the last best sum.'],
      uz: ['Bo‘linish ehtimolligi $P(S)$', 'Eng yaxshi bo‘linish tokenlari ehtimolliklari ko‘paytmasi.', ['Eng yaxshi yig‘indining eksponentasini oling (maydonda: exp(b3)).', 'Tekshirish: tokenlar ehtimolliklarini ko‘paytiring.'], 'Ehtimollik 0 dan 1 gacha, logarifm esa manfiy: bular turli sonlar.', 'Oxirgi eng yaxshi yig‘indining eksponentasi.'],
    },
    alpha: {
      rule: R`\alpha_j = \sum_i \alpha_i\,p(w_{i:j}),\quad \alpha_0 = 1`, exIn: R`$\alpha_1 = 0{,}2$, $p(w_{1:2}) = 0{,}5$, $p(w_{0:2}) = 0{,}1$`, ex: [R`\alpha_2 = 0{,}1 + 0{,}2\cdot 0{,}5 = 0{,}2`],
      ru: [R`Сумма слева $\alpha_j$`, 'Суммарная вероятность всех способов записать первые $j$ букв.', ['Найдите токены, которые заканчиваются на месте $j$.', R`Для каждого: $\alpha$ места, где он начинается, умножьте на его вероятность.`, 'Сложите.'], 'Здесь складывают все пути; у Витерби брали наибольший.', R`Сумма по всем токенам, которые заканчиваются здесь; $\alpha_0 = 1$.`],
      en: [R`The sum from the left $\alpha_j$`, 'The total probability of all ways to write the first $j$ letters.', ['Find the tokens that end at place $j$.', R`For each: multiply $\alpha$ of the place where it starts by its probability.`, 'Add.'], 'Here all paths are added; Viterbi took the largest one.', R`The sum over all tokens that end here; $\alpha_0 = 1$.`],
      uz: [R`Chapdan yig‘indi $\alpha_j$`, 'Birinchi $j$ harfni yozishning barcha usullari umumiy ehtimolligi.', ['$j$ joyda tugaydigan tokenlarni toping.', R`Har biri uchun: boshlanadigan joyining $\alpha$ sini ehtimolligiga ko‘paytiring.`, 'Qo‘shing.'], 'Bu yerda barcha yo‘llar qo‘shiladi; Viterbida eng kattasi olingan edi.', R`Shu yerda tugaydigan barcha tokenlar bo‘yicha yig‘indi; $\alpha_0 = 1$.`],
    },
    beta: {
      rule: R`\beta_i = \sum_j p(w_{i:j})\,\beta_j,\quad \beta_L = 1`, exIn: R`$p(w_{1:2}) = 0{,}5$, $\beta_2 = 0{,}4$, $p(w_{1:3}) = 0{,}1$, $L = 3$`, ex: [R`\beta_1 = 0{,}5\cdot 0{,}4 + 0{,}1 = 0{,}3`],
      ru: [R`Сумма справа $\beta_i$`, 'Суммарная вероятность всех способов дописать слово с места $i$ до конца.', ['Найдите токены, которые начинаются на месте $i$.', R`Вероятность каждого умножьте на $\beta$ места, где он заканчивается.`, 'Сложите.'], R`Идут с конца слова: $\beta_L = 1$.`, 'Сумма по всем токенам, которые начинаются здесь.'],
      en: [R`The sum from the right $\beta_i$`, 'The total probability of all ways to finish the word from place $i$.', ['Find the tokens that start at place $i$.', R`Multiply the probability of each by $\beta$ of the place where it ends.`, 'Add.'], R`Go from the end of the word: $\beta_L = 1$.`, 'The sum over all tokens that start here.'],
      uz: [R`O‘ngdan yig‘indi $\beta_i$`, 'So‘zni $i$ joydan oxirigacha yozishning barcha usullari umumiy ehtimolligi.', ['$i$ joyda boshlanadigan tokenlarni toping.', R`Har birining ehtimolligini tugaydigan joyining $\beta$ siga ko‘paytiring.`, 'Qo‘shing.'], R`So‘z oxiridan boshlanadi: $\beta_L = 1$.`, 'Shu yerda boshlanadigan barcha tokenlar bo‘yicha yig‘indi.'],
    },
    ecount: {
      rule: R`\bar c(t) = \sum_{(i,j):\,w_{i:j} = t}\frac{\alpha_i\,p(t)\,\beta_j}{\alpha_L}`, exIn: R`$\alpha_1 = 0{,}2$, $p = 0{,}5$, $\beta_2 = 0{,}4$, $\alpha_L = 0{,}1$`, ex: [R`\bar c = \frac{0{,}2\cdot 0{,}5\cdot 0{,}4}{0{,}1} = 0{,}4`],
      ru: [R`Ожидаемое число $\bar c(t)$`, 'Сколько раз токен встречается в слове в среднем по всем разбиениям, если считать их с их вероятностями.', [R`Для каждого места токена: $\alpha$ слева × $p(t)$ × $\beta$ справа.`, R`Сложите и разделите на $\alpha_L$ — вероятность слова.`], R`Без деления на $\alpha_L$ получится совместная вероятность, а не доля.`, R`Произведение «слева × токен × справа», делённое на $\alpha_L$.`],
      en: [R`The expected count $\bar c(t)$`, 'How many times the token occurs in the word on average over all segmentations, weighted by their probabilities.', [R`For every place of the token: $\alpha$ on the left × $p(t)$ × $\beta$ on the right.`, R`Add and divide by $\alpha_L$ — the probability of the word.`], R`Without dividing by $\alpha_L$ you get a joint probability, not a share.`, R`The product “left × token × right” divided by $\alpha_L$.`],
      uz: [R`Kutilgan son $\bar c(t)$`, 'Token so‘zda barcha bo‘linishlar bo‘yicha (ehtimolliklari bilan) o‘rtacha necha marta uchraydi.', [R`Tokenning har bir joyi uchun: chapdagi $\alpha$ × $p(t)$ × o‘ngdagi $\beta$.`, R`Qo‘shib, $\alpha_L$ ga — so‘z ehtimolligiga bo‘ling.`], R`$\alpha_L$ ga bo‘linmasa, ulush emas, birgalikdagi ehtimollik chiqadi.`, R`«Chap × token × o‘ng» ko‘paytmasi, $\alpha_L$ ga bo‘lingan.`],
    },
    esum: {
      rule: R`E = \sum_t \bar c(t)`, exIn: R`$\bar c = 0{,}4;\ 0{,}6;\ 1$`, ex: [R`E = 0{,}4 + 0{,}6 + 1 = 2`],
      ru: ['Сумма ожидаемых чисел $E$', 'Среднее число токенов в разбиении слова.', ['Сложите ожидаемые числа всех токенов.'], 'Число между 1 и длиной слова — удобная проверка.', 'Сложите все ожидаемые числа предыдущих полей.'],
      en: ['The sum of expected counts $E$', 'The average number of tokens in a segmentation of the word.', ['Add the expected counts of all tokens.'], 'It lies between 1 and the length of the word — a handy check.', 'Add all the expected counts of the previous boxes.'],
      uz: ['Kutilgan sonlar yig‘indisi $E$', 'So‘z bo‘linishidagi o‘rtacha tokenlar soni.', ['Barcha tokenlarning kutilgan sonlarini qo‘shing.'], '1 bilan so‘z uzunligi orasidagi son — qulay tekshiruv.', 'Oldingi maydonlardagi barcha kutilgan sonlarni qo‘shing.'],
    },
    newp: {
      rule: R`p'(t) = \frac{\bar c(t)}{E}`, exIn: R`$\bar c = 0{,}4$, $E = 2$`, ex: [R`p' = \frac{0{,}4}{2} = 0{,}2`],
      ru: ["Новая вероятность $p'(t)$", 'Шаг обучения EM: вероятность токена — его доля среди всех ожидаемых токенов.', ['Разделите ожидаемое число токена на сумму $E$.'], 'Новые вероятности снова складываются в 1.', 'Ожидаемое число токена разделите на $E$.'],
      en: ["The new probability $p'(t)$", 'The EM training step: the probability of a token is its share among all expected tokens.', ['Divide the expected count of the token by the sum $E$.'], 'The new probabilities add up to 1 again.', 'Divide the expected count of the token by $E$.'],
      uz: ["Yangi ehtimollik $p'(t)$", 'EM o‘qitish qadami: token ehtimolligi — uning barcha kutilgan tokenlar orasidagi ulushi.', ['Tokenning kutilgan sonini $E$ yig‘indiga bo‘ling.'], 'Yangi ehtimolliklar yig‘indisi yana 1 bo‘ladi.', 'Tokenning kutilgan sonini $E$ ga bo‘ling.'],
    },
    /* ---------------- UTF-8 ---------------- */
    nb: {
      rule: R`n = \begin{cases} 1, & U < 128 \\ 2, & U < 2048 \\ 3, & U < 65536 \\ 4 \end{cases}`, exIn: R`$U = 233$`, ex: [R`128 \le 233 < 2048 \Rightarrow n = 2`],
      ru: ['Число байтов $n$', 'Сколько байтов займёт символ: чем больше его номер, тем длиннее запись.', ['Найдите, в какой промежуток попадает номер $U$.'], 'Один байт — только у первых 128 символов: латиница, цифры, знаки.', 'Сравните номер с границами 128, 2048 и 65536.'],
      en: ['The number of bytes $n$', 'How many bytes the character takes: the larger its number, the longer the record.', ['Find the interval the number $U$ falls into.'], 'Only the first 128 characters take one byte: Latin letters, digits, punctuation.', 'Compare the number with the bounds 128, 2048 and 65536.'],
      uz: ['Baytlar soni $n$', 'Belgi nechta bayt egallaydi: raqami qancha katta bo‘lsa, yozuvi shuncha uzun.', ['$U$ raqam qaysi oraliqqa tushishini toping.'], 'Bitta bayt faqat birinchi 128 belgida: lotin harflari, raqamlar, tinish belgilari.', 'Raqamni 128, 2048 va 65536 chegaralari bilan solishtiring.'],
    },
    quot: {
      rule: R`q = \lfloor U/64 \rfloor`, exIn: R`$U = 233$`, ex: [R`\lfloor 233/64 \rfloor = \lfloor 3{,}64\ldots \rfloor = 3`],
      ru: ['Частное $q$', 'Номер режут на куски по 6 бит, то есть делят на 64. Частное — то, что останется старшим байтам.', ['Разделите на 64.', 'Отбросьте дробную часть.'], 'Нужна целая часть, без округления вверх.', 'Целая часть от деления на 64; остаток понадобится для байта продолжения.'],
      en: ['The quotient $q$', 'The number is cut into 6-bit pieces, that is, divided by 64. The quotient is what remains for the higher bytes.', ['Divide by 64.', 'Drop the fractional part.'], 'Take the integer part, do not round up.', 'The integer part of the division by 64; the remainder goes to the continuation byte.'],
      uz: ['Bo‘linma $q$', 'Raqam 6 bitlik bo‘laklarga kesiladi, ya’ni 64 ga bo‘linadi. Bo‘linma — katta baytlarga qoladigan qism.', ['64 ga bo‘ling.', 'Kasr qismini tashlang.'], 'Butun qism kerak, yuqoriga yaxlitlanmaydi.', '64 ga bo‘lishning butun qismi; qoldiq davom baytiga ketadi.'],
    },
    ascii: {
      rule: R`B = U,\quad U < 128`, exIn: R`$U = 65$`, ex: [R`B = 65`],
      ru: ['Единственный байт $B$', 'У символов с номером до 128 байт совпадает с номером: так UTF-8 совместим с ASCII.', ['Перепишите номер символа.'], 'Приставок и делений здесь нет.', 'Байт равен номеру символа.'],
      en: ['The only byte $B$', 'For characters below 128 the byte equals the number: this makes UTF-8 compatible with ASCII.', ['Copy the number of the character.'], 'There are no prefixes or divisions here.', 'The byte equals the number of the character.'],
      uz: ['Yagona bayt $B$', '128 gacha raqamli belgilarda bayt raqamga teng: UTF-8 shu tufayli ASCII bilan mos.', ['Belgi raqamini ko‘chiring.'], 'Bu yerda old qo‘shimcha ham, bo‘lish ham yo‘q.', 'Bayt belgi raqamiga teng.'],
    },
    lead: {
      rule: R`B_1 = \begin{cases} 192 + q, & n = 2 \\ 224 + q, & n = 3 \\ 240 + q, & n = 4 \end{cases}`, exIn: R`$n = 2$, $q = 3$`, ex: [R`B_1 = 192 + 3 = 195`],
      ru: ['Первый байт $B_1$', 'Приставка говорит, сколько байтов в символе: 110 — два, 1110 — три, 11110 — четыре. За ней — старшие биты номера.', ['Выберите приставку по $n$: 192, 224 или 240.', 'Прибавьте последнее частное.'], 'Приставка первого байта зависит от числа байтов.', 'Приставка по числу байтов плюс частное, которое осталось последним.'],
      en: ['The first byte $B_1$', 'The prefix tells how many bytes the character has: 110 — two, 1110 — three, 11110 — four. The high bits of the number follow.', ['Choose the prefix by $n$: 192, 224 or 240.', 'Add the last quotient.'], 'The prefix of the first byte depends on the number of bytes.', 'The prefix for the number of bytes plus the last remaining quotient.'],
      uz: ['Birinchi bayt $B_1$', 'Old qo‘shimcha belgida nechta bayt borligini bildiradi: 110 — ikki, 1110 — uch, 11110 — to‘rt. Undan keyin — raqamning katta bitlari.', ['$n$ bo‘yicha old qo‘shimchani tanlang: 192, 224 yoki 240.', 'Oxirgi bo‘linmani qo‘shing.'], 'Birinchi baytning old qo‘shimchasi baytlar soniga bog‘liq.', 'Baytlar soniga mos old qo‘shimcha plyus oxirgi qolgan bo‘linma.'],
    },
    cont: {
      rule: R`B = 128 + (U - 64\,q)`, exIn: R`$U = 233$, $q = 3$`, ex: [R`B_2 = 128 + (233 - 64\cdot 3) = 169`],
      ru: ['Байт продолжения $B$', 'Приставка 10 (это 128) и шесть бит номера — остаток от деления на 64.', ['Найдите остаток: делимое минус 64, умноженное на частное.', 'Прибавьте 128.'], 'Любой байт продолжения лежит между 128 и 191: по нему видно, что это не начало символа.', '128 плюс остаток от того деления, которое относится к этому байту.'],
      en: ['The continuation byte $B$', 'The prefix 10 (that is 128) and six bits of the number — the remainder of the division by 64.', ['Find the remainder: the dividend minus 64 times the quotient.', 'Add 128.'], 'Every continuation byte lies between 128 and 191: this shows it does not start a character.', '128 plus the remainder of the division that belongs to this byte.'],
      uz: ['Davom bayti $B$', '10 old qo‘shimcha (bu 128) va raqamning olti biti — 64 ga bo‘lishdagi qoldiq.', ['Qoldiqni toping: bo‘linuvchi minus 64 karra bo‘linma.', '128 ni qo‘shing.'], 'Har qanday davom bayti 128 va 191 orasida: undan belgi boshi emasligi ko‘rinadi.', '128 plyus shu baytga tegishli bo‘lishning qoldig‘i.'],
    },
    hex: {
      rule: R`B = 16\,h_1 + h_0`, exIn: ['байты 195 и 169', 'the bytes 195 and 169', '195 va 169 baytlar'], ex: [R`195 = 12\cdot 16 + 3 \Rightarrow \texttt{C3}`, R`169 = 10\cdot 16 + 9 \Rightarrow \texttt{A9}`],
      ru: ['Байты в шестнадцатеричной записи', 'Обычный вид байтов в документации и отладчиках: две цифры на байт.', ['Разделите байт на 16: частное — первая цифра, остаток — вторая.', '10–15 пишутся буквами A–F.', 'Запишите байты через пробел.'], 'На каждый байт — ровно две цифры, байты идут по порядку.', 'Каждый байт — две цифры: частное и остаток от деления на 16.'],
      en: ['The bytes in hexadecimal', 'The usual form of bytes in documentation and debuggers: two digits per byte.', ['Divide the byte by 16: the quotient is the first digit, the remainder the second.', '10–15 are written as the letters A–F.', 'Write the bytes separated by spaces.'], 'Exactly two digits per byte, the bytes stay in order.', 'Every byte is two digits: the quotient and the remainder of the division by 16.'],
      uz: ['Baytlar o‘n oltilik yozuvda', 'Hujjatlar va sozlagichlarda baytlarning odatiy ko‘rinishi: baytga ikki raqam.', ['Baytni 16 ga bo‘ling: bo‘linma — birinchi raqam, qoldiq — ikkinchisi.', '10–15 lar A–F harflari bilan yoziladi.', 'Baytlarni bo‘sh joy bilan yozing.'], 'Har bir baytga aniq ikki raqam, baytlar tartib bilan.', 'Har bir bayt — ikki raqam: 16 ga bo‘lishdagi bo‘linma va qoldiq.'],
    },
    btot: {
      rule: R`T = \sum_k n_k`, exIn: R`$n = 1, 2, 3$`, ex: [R`T = 1 + 2 + 3 = 6`],
      ru: ['Всего байтов $T$', 'Длина строки в байтах. Токенизатор GPT начинает именно с них.', ['Сложите число байтов всех символов.'], 'Символов меньше, чем байтов, если есть не только латиница.', 'Сложите $n$ всех символов.'],
      en: ['Total bytes $T$', 'The length of the string in bytes. The GPT tokenizer starts from them.', ['Add up the bytes of all characters.'], 'There are fewer characters than bytes unless the text is plain Latin.', 'Add $n$ of all characters.'],
      uz: ['Jami baytlar $T$', 'Satrning baytlardagi uzunligi. GPT tokenizatori aynan shulardan boshlaydi.', ['Barcha belgilar baytlari sonini qo‘shing.'], 'Faqat lotin yozuvi bo‘lmasa, belgilar baytlardan kam bo‘ladi.', 'Barcha belgilarning $n$ larini qo‘shing.'],
    },
    bpc: {
      rule: R`\bar n = \frac{T}{\text{символов}}`, ruleEn: R`\bar n = \frac{T}{\text{characters}}`, ruleUz: R`\bar n = \frac{T}{\text{belgilar}}`, exIn: ['6 байтов, 3 символа', '6 bytes, 3 characters', '6 bayt, 3 belgi'], ex: [R`\bar n = \frac{6}{3} = 2`],
      ru: [R`Байтов на символ $\bar n$`, 'Во сколько раз байтовая запись длиннее посимвольной.', ['Разделите число байтов на число символов.'], 'Ответ — от 1 до 4.', 'Байты — в числителе, символы — в знаменателе.'],
      en: [R`Bytes per character $\bar n$`, 'How many times longer the byte record is than the character one.', ['Divide the number of bytes by the number of characters.'], 'The answer is between 1 and 4.', 'Bytes are in the numerator, characters in the denominator.'],
      uz: [R`Belgiga baytlar $\bar n$`, 'Bayt yozuvi belgi yozuvidan necha marta uzun.', ['Baytlar sonini belgilar soniga bo‘ling.'], 'Javob — 1 dan 4 gacha.', 'Baytlar — suratda, belgilar — maxrajda.'],
    },
  };

  const FHELP = { ru: {}, en: {}, uz: {} };
  const NUDGE = { ru: {}, en: {}, uz: {} };
  const dotEn = (lg, s) => (lg === 'en' ? String(s).replace(/\{,\}/g, '.') : s);
  Object.keys(F).forEach((k) => LG.forEach((lg, i) => {
    const q = F[k];
    const [t, what, how, err, nudge] = q[lg];
    const rule = (lg === 'en' && q.ruleEn) || (lg === 'uz' && q.ruleUz) || q.rule;
    FHELP[lg][k] = { t, what, rule: dotEn(lg, rule), how, exIn: dotEn(lg, Array.isArray(q.exIn) ? q.exIn[i] : q.exIn), ex: q.ex.map((x) => dotEn(lg, x)), err };
    NUDGE[lg][k] = nudge;
  }));
  MC.tokTexts = MC.tokTexts || {};
  Object.assign(MC.tokTexts, { FHELP, NUDGE });
})(typeof window !== 'undefined' ? window : globalThis);
