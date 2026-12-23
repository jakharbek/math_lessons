/* =====================================================================================
 * Тренажёр «Токенизатор»: «Разбор по шагам» задачи (MC.nnWalkP, trainers/neural-net/walkp.js) и раздел #walk страницы.
 *
 *   walkOf(p, lang) — шаги для тетради: условие и по шагу на каждый шаг ленты, с формулами листа, пояснением и вопросами.
 * Число шагов задаёт сама задача. Рисунок шага — MC.tokViews.netSvg в состоянии после этого шага.
 * Раздел страницы: переключатель алгоритма (BPE, кодирование, WordPiece, Unigram, UTF-8) — задачи KEYS, без закрытых шагов.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const WP = MC.nnWalkP;
  const TK = MC.tok;
  const T = MC.tokTexts;
  const ix = T.ix;
  const R = String.raw;
  const KEYS = [['bpe', 'tk-bpe-hug'], ['bpeenc', 'tk-enc-hugs'], ['wptrain', 'tk-wp-first'], ['wpenc', 'tk-wpe-hugs'], ['unigram', 'tk-uni-hug'], ['utf8', 'tk-u8-two']];
  const ruSteps = (n) => { const a = n % 100; const b = n % 10; return a > 10 && a < 20 ? 'шагов' : b === 1 ? 'шага' : 'шагов'; };
  const PH = {
    bpe: [{ given: 'Условие', fw: 'Подсчёт', bw: 'Слияние', check: 'Итог' }, { given: 'Statement', fw: 'Counting', bw: 'Merge', check: 'Result' }, { given: 'Shart', fw: 'Sanoq', bw: 'Birlashtirish', check: 'Natija' }],
    bpeenc: [{ given: 'Условие', fw: 'Правило', check: 'Номера' }, { given: 'Statement', fw: 'Rule', check: 'Ids' }, { given: 'Shart', fw: 'Qoida', check: 'Raqamlar' }],
    wpenc: [{ given: 'Условие', fw: 'Поиск куска', check: 'Номера' }, { given: 'Statement', fw: 'Piece search', check: 'Ids' }, { given: 'Shart', fw: 'Bo‘lak qidirish', check: 'Raqamlar' }],
    unigram: [{ given: 'Условие', fw: 'Вероятности', bw: 'Витерби', up: 'Обучение EM', check: 'Ответ' }, { given: 'Statement', fw: 'Probabilities', bw: 'Viterbi', up: 'EM training', check: 'Answer' }, { given: 'Shart', fw: 'Ehtimolliklar', bw: 'Viterbi', up: 'EM o‘qitish', check: 'Javob' }],
    utf8: [{ given: 'Условие', fw: 'Символ', check: 'Итог' }, { given: 'Statement', fw: 'Character', check: 'Result' }, { given: 'Shart', fw: 'Belgi', check: 'Natija' }],
  };
  PH.wptrain = PH.bpe;
  const NAME = { bpe: ['Обучение BPE', 'Training BPE', 'BPE o‘qitish'], bpeenc: ['Кодирование BPE', 'Encoding with BPE', 'BPE bilan kodlash'], wptrain: ['Обучение WordPiece', 'Training WordPiece', 'WordPiece o‘qitish'], wpenc: ['Кодирование WordPiece', 'Encoding with WordPiece', 'WordPiece bilan kodlash'], unigram: ['Unigram', 'Unigram', 'Unigram'], utf8: ['UTF-8', 'UTF-8', 'UTF-8'] };
  const GIVEN = ['Условие', 'The statement', 'Shart'];
  const SOLVE = ['Решать эту задачу в тренажёре', 'Solve this problem in the trainer', 'Bu masalani trenajyorda yechish'];
  const PICK = ['Алгоритм', 'Algorithm', 'Algoritm'];

  /** Вопросы к шагам: вид задачи → начало ключа шага → [[вопрос, ответ…] × 3 языка]. Вопрос стоит у первого такого шага. */
  const QA = {
    bpe: {
      s: [[
        ['Почему слово берут с частотой, а не один раз?', R`Мы сокращаем текст, а не список слов. Пара в слове, которое встретилось 12 раз, сэкономит 12 токенов, а в слове, встреченном однажды, — один.`],
        ['Почему $V_0$ — это не число букв в словах?', R`$V_0$ — число разных символов. Буква $\texttt{u}$ может стоять в каждом слове, но в словаре она одна.`]], [
        ['Why is a word taken with its frequency and not once?', R`We shorten the text, not the list of words. A pair in a word that occurs 12 times saves 12 tokens, and in a word seen once it saves one.`],
        ['Why is $V_0$ not the number of letters in the words?', R`$V_0$ is the number of different symbols. The letter $\texttt{u}$ may stand in every word, but the vocabulary has it once.`]], [
        ['Nega so‘z bir marta emas, chastotasi bilan olinadi?', R`Biz so‘zlar ro‘yxatini emas, matnni qisqartiramiz. 12 marta uchragan so‘zdagi juftlik 12 ta token tejaydi, bir marta uchraganida esa bitta.`],
        ['Nega $V_0$ so‘zlardagi harflar soni emas?', R`$V_0$ — turli belgilar soni. $\texttt{u}$ harfi har bir so‘zda turishi mumkin, lekin lug‘atda u bitta.`]]],
      p1: [[
        ['Что делать, если две пары набрали поровну?', 'Нужно правило, одинаковое всегда. Здесь берут пару, которая раньше встретилась при чтении слов слева направо. В библиотеках правило может быть другим, поэтому словари, обученные разными программами, немного отличаются.'],
        ['Считаются ли пары через границу слов?', 'Нет. Каждое слово обрабатывается отдельно, поэтому токен никогда не склеит конец одного слова с началом другого.']], [
        ['What if two pairs have equal counts?', 'A rule that is always the same is needed. Here the pair met earlier when reading the words from left to right is taken. Libraries may use another rule, so vocabularies trained by different programs differ slightly.'],
        ['Are pairs across a word boundary counted?', 'No. Every word is processed separately, so a token never joins the end of one word with the beginning of another.']], [
        ['Ikki juftlik teng chiqsa nima qilinadi?', 'Doim bir xil qoida kerak. Bu yerda so‘zlarni chapdan o‘ngga o‘qiganda oldinroq uchragan juftlik olinadi. Kutubxonalarda qoida boshqacha bo‘lishi mumkin, shuning uchun turli dasturlar o‘qitgan lug‘atlar biroz farq qiladi.'],
        ['So‘z chegarasidan o‘tuvchi juftliklar sanaladimi?', 'Yo‘q. Har bir so‘z alohida ko‘riladi, shuning uchun token hech qachon bir so‘z oxirini boshqasining boshi bilan yopishtirmaydi.']]],
      m1: [[
        ['Почему длину не нужно пересчитывать заново?', R`Каждая замена убирает ровно один токен: было два, стал один. Замен столько, какова частота пары, поэтому $N_t = N_{t-1} - f_t$. Исключение — перекрытия вроде «ааа»: там склеек меньше, чем пар.`],
        ['Удаляются ли из словаря старые токены?', 'Нет. Буквы остаются: они нужны другим словам и новым текстам. Поэтому словарь растёт ровно на один токен.']], [
        ['Why need we not recount the length?', R`Every replacement removes exactly one token: there were two, now there is one. There are as many replacements as the pair count, so $N_t = N_{t-1} - f_t$. The exception is overlaps like “aaa”: there are fewer joins than pairs.`],
        ['Are the old tokens removed from the vocabulary?', 'No. The letters stay: other words and new texts need them. So the vocabulary grows by exactly one token.']], [
        ['Nega uzunlikni qaytadan sanash shart emas?', R`Har bir almashtirish roppa-rosa bitta tokenni olib tashlaydi: ikkita edi, bitta bo‘ldi. Almashtirishlar juftlik chastotasicha, shuning uchun $N_t = N_{t-1} - f_t$. Istisno — «aaa» kabi ustma-ust tushishlar: u yerda yopishtirishlar juftliklardan kam.`],
        ['Eski tokenlar lug‘atdan o‘chiriladimi?', 'Yo‘q. Harflar qoladi: ular boshqa so‘zlar va yangi matnlarga kerak. Shuning uchun lug‘at roppa-rosa bitta tokenga o‘sadi.']]],
      p2: [[['Почему показаны не все пары?', 'Слияние меняет только соседей новой пары. Частоты остальных остались прежними: их берут из прошлой таблицы. Так же поступают быстрые программы — иначе обучение на большом тексте шло бы очень долго.']], [['Why are not all pairs shown?', 'A merge changes only the neighbours of the new pair. The counts of the others stay the same and are taken from the previous table. Fast programs do the same — otherwise training on a large text would take very long.']], [['Nega barcha juftliklar ko‘rsatilmagan?', 'Birlashtirish faqat yangi juftlikning qo‘shnilarini o‘zgartiradi. Qolganlarining chastotasi avvalgidek, ular oldingi jadvaldan olinadi. Tez dasturlar ham shunday qiladi — aks holda katta matnda o‘qitish juda uzoq davom etardi.']]],
      e: [[['Когда остановиться?', 'Когда словарь достиг заранее выбранного размера. Правильного числа нет: больше токенов — короче текст, но больше таблица эмбеддингов и выходной слой, а редкие токены модель почти не видит при обучении.']], [['When should we stop?', 'When the vocabulary reaches the size chosen in advance. There is no single right number: more tokens make the text shorter but the embedding table and the output layer larger, and the model hardly sees rare tokens in training.']], [['Qachon to‘xtash kerak?', 'Lug‘at oldindan tanlangan hajmga yetganda. Yagona to‘g‘ri son yo‘q: token ko‘p bo‘lsa matn qisqaroq, lekin embeddinglar jadvali va chiqish qatlami kattaroq, kam uchraydigan tokenlarni esa model o‘qitishda deyarli ko‘rmaydi.']]],
    },
    wptrain: {
      s: [[['Почему $\\texttt{g}$ и $\\texttt{\\#\\#g}$ — разные символы?', 'WordPiece различает букву в начале слова и внутри него. Поэтому алфавит почти вдвое больше, зато по токенам сразу видно, где слово началось.']], [['Why are $\\texttt{g}$ and $\\texttt{\\#\\#g}$ different symbols?', 'WordPiece tells a letter at the start of a word from one inside it. So the alphabet is almost twice as large, but the tokens show at once where a word started.']], [['Nega $\\texttt{g}$ va $\\texttt{\\#\\#g}$ turli belgilar?', 'WordPiece so‘z boshidagi harfni uning ichidagisidan farqlaydi. Shuning uchun alifbo deyarli ikki baravar katta, lekin tokenlardan so‘z qayerda boshlangani darhol ko‘rinadi.']]],
      p1: [[['Почему побеждает не самая частая пара?', R`Частоту делят на частоты частей. Если токен и так стоит везде, соседство с ним ничего не значит. Выигрывает пара, чьи части почти не встречаются порознь.`]], [['Why does the most frequent pair not win?', 'The count is divided by the counts of the parts. If a token stands everywhere anyway, being next to it means nothing. The pair whose parts hardly occur apart wins.']], [['Nega eng ko‘p uchragan juftlik yutmaydi?', 'Chastota qismlar chastotalariga bo‘linadi. Token shusiz ham hamma joyda tursa, u bilan yonma-yonlik hech narsani anglatmaydi. Qismlari alohida deyarli uchramaydigan juftlik yutadi.']]],
      m1: [[['Куда девается ## при слиянии?', R`У склеенного токена остаётся знак первой части: $\texttt{h} + \texttt{\#\#u} \to \texttt{hu}$, $\texttt{\#\#g} + \texttt{\#\#s} \to \texttt{\#\#gs}$. Внутренние ## убирают.`]], [['Where does ## go in a merge?', R`The joined token keeps the mark of the first part: $\texttt{h} + \texttt{\#\#u} \to \texttt{hu}$, $\texttt{\#\#g} + \texttt{\#\#s} \to \texttt{\#\#gs}$. The inner ## is dropped.`]], [['Birlashtirishda ## qayerga ketadi?', R`Yopishgan token birinchi qismning belgisini saqlaydi: $\texttt{h} + \texttt{\#\#u} \to \texttt{hu}$, $\texttt{\#\#g} + \texttt{\#\#s} \to \texttt{\#\#gs}$. Ichki ## olib tashlanadi.`]]],
    },
    bpeenc: {
      e: [[
        ['Почему не слева направо?', 'При обучении слияния шли по списку. Если менять порядок, слово разобьётся не так, как в обучающем тексте, и модель увидит непривычные токены.'],
        ['Что, если пара встретилась в слове дважды?', 'Правило применяют ко всем местам сразу, слева направо и без перекрытий.']], [
        ['Why not from left to right?', 'In training the merges went by the list. With another order the word splits differently from the training text, and the model sees unusual tokens.'],
        ['What if a pair occurs in the word twice?', 'The rule is applied to all places at once, from left to right and without overlaps.']], [
        ['Nega chapdan o‘ngga emas?', 'O‘qitishda birlashtirishlar ro‘yxat bo‘yicha borgan. Tartib o‘zgarsa, so‘z o‘quv matnidagidan boshqacha bo‘linadi va model g‘ayrioddiy tokenlarni ko‘radi.'],
        ['Juftlik so‘zda ikki marta uchrasa-chi?', 'Qoida barcha joylarga birdan, chapdan o‘ngga va ustma-ust tushmasdan qo‘llanadi.']]],
      d: [[['Почему номер слитого токена — $A + r$?', 'Словарь — это сначала алфавит, номера $0 \\dots A-1$, затем токены слияний в том порядке, в котором их выучили. Правило 0 создало токен номер $A$.']], [['Why is the id of a merged token $A + r$?', 'The vocabulary is first the alphabet with ids $0 \\dots A-1$, then the merged tokens in the order they were learned. Rule 0 created the token with id $A$.']], [['Nega birlashtirilgan token raqami $A + r$?', 'Lug‘at avval alifbodan iborat, raqamlari $0 \\dots A-1$, keyin birlashtirish tokenlari o‘rganilgan tartibda. 0-qoida $A$ raqamli tokenni yaratgan.']]],
    },
    wpenc: {
      w: [[
        ['Почему берут самый длинный кусок?', 'Длинный токен несёт больше смысла и занимает одно место вместо нескольких. Правило простое и быстрое, но жадное: оно не проверяет, удобно ли разобьётся остаток.'],
        ['Зачем ставить ## при поиске внутри слова?', R`В словаре куски начала и продолжения хранятся отдельно. Искать внутри слова $\texttt{gs}$ бесполезно: нужен $\texttt{\#\#gs}$.`]], [
        ['Why is the longest piece taken?', 'A long token carries more meaning and takes one place instead of several. The rule is simple and fast but greedy: it does not check whether the rest splits well.'],
        ['Why put ## when searching inside a word?', R`The vocabulary keeps the pieces of the start and of the continuation separately. Searching for $\texttt{gs}$ inside a word is useless: $\texttt{\#\#gs}$ is needed.`]], [
        ['Nega eng uzun bo‘lak olinadi?', 'Uzun token ko‘proq ma’no beradi va bir nechta o‘rniga bitta joy egallaydi. Qoida sodda va tez, lekin ochko‘z: qoldiq qulay bo‘linishini tekshirmaydi.'],
        ['So‘z ichida qidirganda nega ## qo‘yiladi?', R`Lug‘atda bosh va davom bo‘laklari alohida saqlanadi. So‘z ichida $\texttt{gs}$ ni qidirish befoyda: $\texttt{\#\#gs}$ kerak.`]]],
      d: [[['Можно ли по токенам восстановить слова?', R`Да, если нет $\texttt{[UNK]}$: токены с ## приклеивают к предыдущему, остальные начинают новое слово. На месте $\texttt{[UNK]}$ восстановить нечего.`]], [['Can the words be restored from the tokens?', R`Yes, if there is no $\texttt{[UNK]}$: tokens with ## are glued to the previous one, the others start a new word. Nothing can be restored in place of $\texttt{[UNK]}$.`]], [['Tokenlardan so‘zlarni tiklash mumkinmi?', R`Ha, $\texttt{[UNK]}$ bo‘lmasa: ## li tokenlar oldingisiga yopishtiriladi, qolganlari yangi so‘zni boshlaydi. $\texttt{[UNK]}$ o‘rnida tiklaydigan narsa yo‘q.`]]],
    },
    unigram: {
      z: [[['Почему все логарифмы отрицательные?', 'Вероятность меньше 1, а $\\ln 1 = 0$. Чем меньше вероятность, тем дальше логарифм от нуля. Наибольшая сумма — это сумма, ближайшая к нулю.']], [['Why are all the logarithms negative?', 'A probability is less than 1, and $\\ln 1 = 0$. The smaller the probability, the farther the logarithm is from zero. The largest sum is the one closest to zero.']], [['Nega barcha logarifmlar manfiy?', 'Ehtimollik 1 dan kichik, $\\ln 1 = 0$. Ehtimollik qancha kichik bo‘lsa, logarifm noldan shuncha uzoq. Eng katta yig‘indi — nolga eng yaqini.']]],
      v: [[['Почему хватает одного лучшего значения на место?', 'Всё, что идёт дальше, не зависит от того, как разбито начало. Поэтому худший вариант начала не станет лучше потом: его можно забыть.']], [['Why is one best value per place enough?', 'Whatever comes next does not depend on how the beginning was split. So a worse version of the beginning cannot become better later: it can be forgotten.']], [['Nega har joyga bitta eng yaxshi qiymat yetarli?', 'Keyingi hamma narsa so‘z boshi qanday bo‘linganiga bog‘liq emas. Shuning uchun boshning yomonroq varianti keyin yaxshilanmaydi: uni unutish mumkin.']]],
      b: [[['Почему ответ читают с конца?', 'Для каждого места мы запомнили только последний токен. От конца слова он ведёт к месту, где начался, а там записан свой последний токен — и так до начала.']], [['Why is the answer read from the end?', 'For every place we remembered only the last token. From the end of the word it leads to the place where it started, and that place has its own last token — and so on to the beginning.']], [['Nega javob oxiridan o‘qiladi?', 'Har bir joy uchun faqat oxirgi tokenni eslab qoldik. So‘z oxiridan u o‘zi boshlangan joyga olib boradi, u yerda esa o‘z oxirgi tokeni yozilgan — va boshigacha shunday.']]],
      f: [[['Чем это отличается от Витерби?', 'Витерби на каждом месте берёт максимум, а здесь — сумму. Максимум отвечает «какое разбиение лучшее», сумма — «насколько вероятно слово при любом разбиении».']], [['How does this differ from Viterbi?', 'Viterbi takes the maximum at every place, and here we take the sum. The maximum answers “which segmentation is the best”, the sum — “how probable is the word with any segmentation”.']], [['Bu Viterbidan nimasi bilan farq qiladi?', 'Viterbi har joyda maksimumni oladi, bu yerda esa yig‘indi. Maksimum «qaysi bo‘linish eng yaxshi» degan savolga, yig‘indi «so‘z istalgan bo‘linishda qanchalik ehtimolli» degan savolga javob beradi.']]],
      n: [[['Почему один шаг, а не сразу ответ?', 'Новые вероятности меняют и доли разбиений, поэтому счёт нужно повторить. С каждым повтором вероятность текста не убывает, и обычно хватает нескольких раз.']], [['Why one step and not the answer at once?', 'The new probabilities change the shares of the segmentations too, so the count must be repeated. The probability of the text never decreases with a repetition, and a few of them are usually enough.']], [['Nega birdan javob emas, bitta qadam?', 'Yangi ehtimolliklar bo‘linishlar ulushini ham o‘zgartiradi, shuning uchun hisobni takrorlash kerak. Har takrorda matn ehtimolligi kamaymaydi, odatda bir necha marta yetarli.']]],
    },
    utf8: {
      c: [[
        ['Почему делим именно на 64?', 'В байте продолжения 8 бит, но два заняты приставкой 10. Остаётся 6 бит, а $2^6 = 64$: остаток от деления на 64 — это последние шесть двоичных цифр.'],
        ['Зачем приставки?', 'По первым битам программа понимает, начало это символа или продолжение и сколько байтов ждать. Поэтому текст можно читать с любого места, не теряя границ символов.']], [
        ['Why do we divide by 64?', 'A continuation byte has 8 bits, but two are taken by the prefix 10. Six bits remain, and $2^6 = 64$: the remainder of the division by 64 is the last six binary digits.'],
        ['What are the prefixes for?', 'From the first bits a program knows whether this is the start of a character or a continuation and how many bytes to expect. So a text can be read from any place without losing the character boundaries.']], [
        ['Nega aynan 64 ga bo‘lamiz?', 'Davom baytida 8 bit bor, lekin ikkitasini 10 old qo‘shimchasi egallaydi. 6 bit qoladi, $2^6 = 64$: 64 ga bo‘lish qoldig‘i — oxirgi olti ikkilik raqam.'],
        ['Old qo‘shimchalar nima uchun?', 'Birinchi bitlardan dastur bu belgi boshimi yoki davomimi, nechta bayt kutish kerakligini biladi. Shuning uchun matnni istalgan joydan, belgilar chegarasini yo‘qotmasdan o‘qish mumkin.']]],
      e: [[['Как это связано с токенами?', 'Байтовый BPE (GPT-2 и многие модели после него) начинает с этих байтов: алфавит — 256 значений, а дальше те же слияния. Поэтому он не знает незнакомых символов.']], [['How is this related to tokens?', 'Byte-level BPE (GPT-2 and many later models) starts from these bytes: the alphabet is 256 values, and then the same merges follow. So it has no unknown characters.']], [['Bu tokenlar bilan qanday bog‘liq?', 'Baytli BPE (GPT-2 va undan keyingi ko‘p modellar) shu baytlardan boshlaydi: alifbo — 256 qiymat, keyin o‘sha birlashtirishlar. Shuning uchun unda notanish belgilar yo‘q.']]],
    },
  };
  const phaseOf = (k, key) => {
    if (k === 'bpe' || k === 'wptrain') return key === 'e' ? 'check' : key[0] === 'm' ? 'bw' : 'fw';
    if (k === 'unigram') return key === 'b' ? 'check' : key[0] === 'v' ? 'bw' : key === 'z' ? 'fw' : 'up';
    return key === 'd' || key === 'e' ? 'check' : 'fw';
  };

  function walkOf(p, lang) {
    const G = MC.tokenizerTrainer._pure;
    const i = ix(lang);
    const D = TK.dataOf(p);
    const S = G.statement(p, lang);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const used = new Set();
    const qa = (key) => Object.entries(QA[p.kind]).filter(([k]) => (/\d$/.test(k) ? key === k : /^[a-z]/.test(key) && key.replace(/\d.*$/, '') === k) && !used.has(k)).flatMap(([k, v]) => { used.add(k); return v[i].map(([q, ...a]) => ({ q, a })); });
    const steps = [{ id: 'given', phase: 'given', title: GIVEN[i], tex: [S.formula], text: [S.task].concat(S.extra || []), qa: [], round: [], keys: [], hl: null, gphase: D.steps[0].key }];
    D.steps.forEach((s) => {
      const st = plan.get(s.key);
      const ex = T.explain(p, { key: s.key }, lang, G.KIT);
      steps.push({
        id: s.key, phase: phaseOf(p.kind, s.key), title: st.title, tex: MC.tokSheet.linesOf(p, s.key, lang).filter((l) => l.tex).map((l) => l.tex),
        text: [G.stepIntro(p, st, lang, 'guided')].concat(ex ? [ex] : []), qa: qa(s.key), round: [], keys: [s.key], hl: null, gphase: s.key,
      });
    });
    steps.forEach((x, k) => { x.n = k + 1; x.of = steps.length; });
    return { t: 0, count: steps.length, steps, table: null, arch: NAME[p.kind][i], nt: (v) => G.ntex(v, lang, 4), gv: (v) => G.ntex(v, lang, 8) };
  }
  const TXOF = (k) => ({
    ru: {
      about: (n, a) => 'Ваша задача целиком (' + a + ') — разбор из ' + n + ' ' + ruSteps(n) + '. Число шагов задают сами данные. Шаги, которые вы ещё не решили, закрыты.',
      aboutSolo: (n) => 'Каждый шаг — формулы для тетради, рисунок в этом состоянии и вопросы, которые обычно возникают. Всего шагов: ' + n + '.',
      phase: PH[k][0], solve: SOLVE[0], printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Токенизатор»',
    },
    en: {
      about: (n, a) => 'Your whole problem (' + a + ') in ' + n + ' steps. The data set the number of steps. The steps you have not solved yet are closed.',
      aboutSolo: (n) => 'Every step has formulas for your notebook, the figure in this state and the questions that usually come up. Steps in total: ' + n + '.',
      phase: PH[k][1], solve: SOLVE[1], printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · practice “Tokenizer”',
    },
    uz: {
      about: (n, a) => 'Masalangiz to‘liq (' + a + ') — ' + n + ' qadamli tahlil. Qadamlar sonini ma’lumotlarning o‘zi belgilaydi. Hali yechmagan qadamlaringiz yopiq.',
      aboutSolo: (n) => 'Har bir qadamda daftar uchun formulalar, shu holatdagi rasm va odatda tug‘iladigan savollar bor. Jami qadamlar: ' + n + '.',
      phase: PH[k][2], solve: SOLVE[2], printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Tokenizator» mashqi',
    },
  });
  TK.KINDS.forEach((k) => { WP.ADAPT[k] = { single: true, walkOf, views: () => MC.tokViews, TX: TXOF(k), core: () => MC.tokenizerTrainer._pure }; });

  function mountPage() {
    const host = root.document && root.document.getElementById('tk-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.tokenizerTrainer._pure;
    const lang = MC.lang || 'ru';
    const bank = G.bankProblems(lang);
    const box = MC.h('div', {});
    let cur = (MC.storage.get('tk-walk', null) || {}).k;
    if (!KEYS.some(([k]) => k === cur)) cur = 'bpe';
    let w = null;
    const seg = MC.h('div', { class: 'tr-seg tk-algs', role: 'radiogroup', 'aria-label': PICK[ix(lang)] }, KEYS.map(([k]) => {
      const b = MC.h('button', { type: 'button', role: 'radio', 'data-k': k }, NAME[k][ix(lang)]);
      b.addEventListener('click', () => { cur = k; MC.storage.set('tk-walk', { k }); draw(); });
      return b;
    }));
    function draw() {
      if (w && w.destroy) w.destroy();
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === cur)));
      const p = bank.find((q) => q.key === KEYS.find(([k]) => k === cur)[1]);
      w = WP.mount(p, { lang, G, solo: true, mode: 'guided', ask: MC.assistant && MC.assistant.ask ? (t) => MC.assistant.ask(t) : null });
      const b = MC.ui.button(SOLVE[ix(lang)], { small: true, icon: 'arrow' });
      b.addEventListener('click', () => { root.location.hash = 'share=' + G.encodeShare([p], 'train'); });
      box.replaceChildren(w.el, MC.h('p', { class: 'nn-wk-solve' }, b));
    }
    draw();
    host.append(seg, box);
  }
  MC.tokWalk = { KEYS, QA, walkOf, mountPage, NAME };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);
