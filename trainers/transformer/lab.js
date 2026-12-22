/* =====================================================================================
 * Тренажёр «Трансформер», раздел «Тест Transformer» (MC.transformerLab) — лаборатория поверх движка MC.miniTransformer (mini.js):
 *   «Обучить на тексте» — посимвольная модель на тексте ученика: потери против ln V, дописанный текст, карты внимания голов,
 *     чем занята каждая голова и сколько она стоит (потери без неё);
 *   «Свои слова» — одно внимание на словах ученика или на токенах задачи: порядок, позиции, маска;
 *   «Что убрать» — четыре варианта сети (полная, без позиций, один блок, без остаточных связей) решают одну задачу;
 *   «Зачем √d_k» — разброс оценок и насыщение softmax; «Кэш и цена» — умножения при порождении с кэшем и без.
 *
 * Чистая часть работает в Node (tests/js/transformertrainer.test.js): wordsOf, exper, *Report — выводы собираются из посчитанных
 * чисел. Интерфейс — mount(host); раздел <div id="tf-test"> подключается по pageready, карточка задачи получает кнопку
 * cardLink(p, ctx). Текст ученика не покидает браузер и не сохраняется.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;
  const E = () => MC.miniTransformer;
  const { tr3, L3 } = MC.nnArch.transformer;
  const CLS = { full: 'curve accent', nopos: 'curve warm', one: 'curve teal', nores: 'curve' };
  const times = (n) => (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 > 20) ? 'раза' : 'раз');

  const TXT = tr3({
    link: ['Тест Transformer', 'Transformer Test', 'Transformer testi'],
    tabs: { text: ['Обучить на тексте', 'Train on a text', 'Matnda o‘qitish'], words: ['Свои слова', 'Your own words', 'O‘z so‘zlaringiz'], race: ['Что убрать', 'What to remove', 'Nimani olib tashlash'], scale: ['Зачем √d_k', 'Why √d_k', '√d_k nega kerak'], cost: ['Кэш и цена', 'Cache and cost', 'Kesh va narx'] },
    tabsL: ['Части лаборатории', 'Parts of the laboratory', 'Laboratoriya qismlari'],
    start: ['Обучать', 'Train', 'O‘qitish'], pause: ['Пауза', 'Pause', 'Pauza'], again: ['Начать заново', 'Start over', 'Qaytadan boshlash'], one: ['Один шаг', 'One step', 'Bir qadam'], ask: ['Спросить наставника', 'Ask the tutor', 'Ustozdan so‘rash'], updates: ['обновления', 'updates', 'yangilanishlar'], concl: ['Вывод', 'Conclusion', 'Xulosa'],
    text: ['Ваш текст', 'Your text', 'Matningiz'], textHint: [(n, v) => 'До ' + n + ' символов, не больше ' + v + ' разных. Текст остаётся в браузере и никуда не отправляется.', (n, v) => 'Up to ' + n + ' characters, at most ' + v + ' different ones. The text stays in the browser and is not sent anywhere.', (n, v) => n + ' tagacha belgi, ko‘pi bilan ' + v + ' xil. Matn brauzerda qoladi, hech qayerga yuborilmaydi.'],
    samples: [
      [['Стихи', 'Мороз и солнце; день чудесный! Ещё ты дремлешь, друг прелестный — пора, красавица, проснись: открой сомкнуты негой взоры навстречу северной Авроры, звездою севера явись!'], ['Повторы', 'мама мыла раму, папа мыл окно, мама мыла окно, папа мыл раму, мама мыла раму, папа мыл окно, мама мыла окно, папа мыл раму'], ['Код', 'for i in range(3): print(i) for j in range(5): print(j) for k in range(7): print(k) for n in range(9): print(n)']],
      [['A poem', 'Twinkle, twinkle, little star, how I wonder what you are! Up above the world so high, like a diamond in the sky.'], ['Repeats', 'the cat sat on the mat, the dog sat on the log, the cat sat on the log, the dog sat on the mat, the cat sat on the mat'], ['Code', 'for i in range(3): print(i) for j in range(5): print(j) for k in range(7): print(k) for n in range(9): print(n)']],
      [['Maqollar', 'Yaxshi so‘z — jon ozig‘i, yomon so‘z — bosh qozig‘i. Bilim olish — igna bilan quduq qazish. Mehnat qilsang rohat ko‘rasan.'], ['Takrorlar', 'ona non yopdi, ota suv keltirdi, ona suv keltirdi, ota non yopdi, ona non yopdi, ota suv keltirdi, ona suv keltirdi'], ['Kod', 'for i in range(3): print(i) for j in range(5): print(j) for k in range(7): print(k) for n in range(9): print(n)']],
    ],
    err: { short: ['Нужно хотя бы 12 символов.', 'At least 12 characters are needed.', 'Kamida 12 ta belgi kerak.'], vocab: ['Слишком много разных символов: оставьте не больше 48.', 'Too many different characters: keep at most 48.', 'Turli belgilar juda ko‘p: ko‘pi bilan 48 tasini qoldiring.'], same: ['Нужны хотя бы два разных символа.', 'At least two different characters are needed.', 'Kamida ikki xil belgi kerak.'] },
    cut: ['Взяты первые 400 символов.', 'The first 400 characters are used.', 'Birinchi 400 ta belgi olindi.'],
    L: ['Блоков', 'Blocks', 'Bloklar'], h: ['Голов', 'Heads', 'Boshlar'], ctx: ['Окно, символов', 'Window, characters', 'Oyna, belgi'], pos: ['Позиции', 'Positions', 'Pozitsiyalar'], posO: { learned: ['обучаемые', 'learned', 'o‘rganiladigan'], none: ['нет', 'none', 'yo‘q'] }, lr: ['Темп $\\eta$', 'Rate $\\eta$', 'Tezlik $\\eta$'],
    loss: ['потери на символ', 'loss per character', 'belgiga yo‘qotish'], base: ['наугад, ln V', 'guessing, ln V', 'tavakkal, ln V'], acc: ['верных символов', 'correct characters', 'to‘g‘ri belgilar'], gn: ['норма градиента', 'gradient norm', 'gradiyent normasi'], par: ['параметров', 'parameters', 'parametrlar'],
    lossT: ['Потери на символ по обновлениям', 'Loss per character by updates', 'Yangilanishlar bo‘yicha belgiga yo‘qotish'], gen: ['Сеть дописывает сама', 'The network continues by itself', 'Tarmoq o‘zi davom ettiradi'], temp: ['Температура', 'Temperature', 'Harorat'], other: ['Ещё вариант', 'Another version', 'Yana variant'],
    genHint: ['Первые символы — ваши. Дальше сеть выбирает следующий символ, дописывает его и читает всё сначала: ключи и значения прошлых символов берёт из кэша, пока они помещаются в окно.', 'The first characters are yours. Then the network chooses the next character, appends it and reads on: the keys and values of the past characters come from the cache while they fit into the window.', 'Birinchi belgilar — sizniki. Keyin tarmoq navbatdagi belgini tanlaydi, uni qo‘shadi va o‘qishda davom etadi: o‘tgan belgilar kalit va qiymatlari oynaga sig‘guncha keshdan olinadi.'],
    att: ['Куда смотрят головы', 'Where the heads look', 'Boshlar qayerga qaraydi'], attHint: ['Каждая карта — одна голова: строка — смотрящий символ, столбец — тот, на кого он смотрит, цвет — вес. Верхний правый угол пуст: маска закрывает будущее. Щёлкните карту, чтобы выбрать голову и символ.', 'Each map is one head: a row is the looking character, a column is the one it looks at, the colour is the weight. The upper right corner is empty: the mask hides the future. Click a map to choose a head and a character.', 'Har xarita — bitta bosh: satr — qarayotgan belgi, ustun — u qarayotgan belgi, rang — vazn. Yuqori o‘ng burchak bo‘sh: niqob kelajakni yopadi. Bosh va belgini tanlash uchun xaritani bosing.'],
    win: ['Место в тексте', 'Place in the text', 'Matndagi joy'], head: [(l, e) => 'блок ' + l + ', голова ' + e, (l, e) => 'block ' + l + ', head ' + e, (l, e) => l + '-blok, ' + e + '-bosh'], stripHint: ['Выбранный символ обведён, цвет остальных — сколько внимания он им отдаёт.', 'The chosen character is outlined; the colour of the others is how much attention it gives them.', 'Tanlangan belgi hoshiyalangan, boshqalarining rangi — u ularga qancha diqqat berishi.'],
    next: [(c) => 'После «' + c + '» сеть ждёт', (c) => 'After “' + c + '” the network expects', (c) => '«' + c + '» dan keyin tarmoq kutadi'], right: ['в тексте', 'in the text', 'matnda'], sp: ['пробел', 'space', 'probel'],
    heads: ['Чем занята каждая голова', 'What each head does', 'Har bosh nima bilan band'], headsTh: [['Голова', 'На себя', 'На предыдущий', 'После такого же', 'Потери без неё'], ['Head', 'At itself', 'At the previous one', 'After the same one', 'Loss without it'], ['Bosh', 'O‘ziga', 'Oldingisiga', 'Xuddi shundaydan keyingisiga', 'Usiz yo‘qotish']],
    headsHint: ['Средний вес по всему тексту. «После такого же» — на символ, который в прошлый раз шёл следом за таким же, как сейчас: по нему удобно угадать продолжение. Последний столбец — на сколько вырастут потери, если голову выключить.', 'The mean weight over the whole text. “After the same one” is the character that followed the same character the previous time: it helps to guess what comes next. The last column is how much the loss grows if the head is switched off.', 'Butun matn bo‘yicha o‘rtacha vazn. «Xuddi shundaydan keyingisiga» — o‘tgan safar xuddi shu belgidan keyin kelgan belgi: davomini taxmin qilishga yordam beradi. Oxirgi ustun — bosh o‘chirilsa, yo‘qotish qancha oshadi.'],
    headsWait: ['Таблица появится на паузе.', 'The table appears on pause.', 'Jadval pauzada chiqadi.'],
    textR: [
      (o) => (o.bad ? 'Потери стали бесконечными: шаг слишком велик. Уменьшите темп и начните заново.' : !o.it ? 'Сеть ещё не обучалась: все символы для неё почти равновероятны. Нажмите «Обучать».' : 'После ' + o.it + ' обновлений потери на всём тексте ' + o.L + ' против ' + o.base + ' наугад. Следующий символ сеть угадывает в ' + o.acc + ' случаев.' + (o.memo ? ' Это заучивание: текст короткий, и сеть его запомнила. На другом тексте такая точность не сохранится.' : '')),
      (o) => (o.bad ? 'The loss became infinite: the step is too large. Reduce the rate and start over.' : !o.it ? 'The network has not been trained yet: all characters are almost equally likely for it. Press “Train”.' : 'After ' + o.it + ' updates the loss over the whole text is ' + o.L + ' against ' + o.base + ' for guessing. The network guesses the next character in ' + o.acc + ' of cases.' + (o.memo ? ' This is memorization: the text is short and the network has learned it by heart. On another text this accuracy will not hold.' : '')),
      (o) => (o.bad ? 'Yo‘qotish cheksiz bo‘lib ketdi: qadam juda katta. Tezlikni kamaytiring va qaytadan boshlang.' : !o.it ? 'Tarmoq hali o‘qitilmagan: uning uchun barcha belgilar deyarli teng ehtimolli. «O‘qitish»ni bosing.' : o.it + ' ta yangilashdan keyin butun matndagi yo‘qotish ' + o.L + ', tavakkalda ' + o.base + '. Tarmoq keyingi belgini ' + o.acc + ' hollarda topadi.' + (o.memo ? ' Bu yodlash: matn qisqa va tarmoq uni eslab qolgan. Boshqa matnda bunday aniqlik saqlanmaydi.' : '')),
    ],
    headR: [
      (o) => ' Дороже всего сети обходится потеря головы «' + o.top + '»: без неё потери вырастут на ' + o.d + '.' + (o.free ? ' Без головы «' + o.free + '» почти ничего не изменится.' : ''),
      (o) => ' The most expensive head to lose is “' + o.top + '”: without it the loss grows by ' + o.d + '.' + (o.free ? ' Without the head “' + o.free + '” almost nothing changes.' : ''),
      (o) => ' Tarmoq uchun eng qimmat yo‘qotish — «' + o.top + '»: usiz yo‘qotish ' + o.d + ' ga oshadi.' + (o.free ? ' «' + o.free + '» o‘chirilsa, deyarli hech narsa o‘zgarmaydi.' : ''),
    ],
    src: ['Токены', 'Tokens', 'Tokenlar'], srcO: { words: ['свои слова', 'my own words', 'o‘z so‘zlarim'], task: ['из задачи', 'from the problem', 'masaladan'] }, taskOff: ['Нажмите «Тест Transformer» в карточке задачи — здесь появится её внимание.', 'Press “Transformer Test” on a problem card — its attention will appear here.', 'Masala kartasida «Transformer testi»ni bosing — bu yerda uning diqqati paydo bo‘ladi.'],
    words: ['Предложение', 'A sentence', 'Gap'], sample: ['кошка увидела собаку и убежала', 'the cat saw a dog and ran', 'mushuk itni ko‘rib qochib ketdi'], wordsHint: ['От 2 до 8 слов через пробел. Вектор слова зависит только от самого слова; веса матриц случайные: сеть не обучена, и смысла в её внимании пока нет. Зато видно, от чего оно зависит.', 'From 2 to 8 words separated by spaces. The vector of a word depends only on the word itself; the matrices are random: the network is not trained and its attention has no meaning yet. But one can see what it depends on.', 'Probel bilan ajratilgan 2 tadan 8 tagacha so‘z. So‘z vektori faqat so‘zning o‘ziga bog‘liq; matritsalar tasodifiy: tarmoq o‘qitilmagan, diqqatida hali ma’no yo‘q. Lekin u nimaga bog‘liqligi ko‘rinadi.'], wordsBad: ['Нужно от 2 до 8 слов.', 'From 2 to 8 words are needed.', '2 tadan 8 tagacha so‘z kerak.'],
    wpos: ['Позиции', 'Positions', 'Pozitsiyalar'], wposO: { none: ['нет', 'none', 'yo‘q'], sin: ['синусы и косинусы', 'sines and cosines', 'sinus va kosinuslar'] }, mask: ['Маска', 'Mask', 'Niqob'], maskO: { none: ['смотрят на всех', 'look at everyone', 'hammaga qaraydi'], causal: ['только прошлое', 'only the past', 'faqat o‘tmish'] },
    exp: ['Опыт', 'Experiment', 'Tajriba'], exps: { rev: ['обратный порядок', 'reverse order', 'teskari tartib'], swap: ['поменять первые два', 'swap the first two', 'birinchi ikkitasini almashtirish'], last: ['изменить последний', 'change the last one', 'oxirgisini o‘zgartirish'] }, seed: ['Другие случайные веса', 'Other random weights', 'Boshqa tasodifiy vaznlar'],
    before: ['Было', 'Before', 'Avval'], after: ['Стало', 'After', 'Keyin'], tok: [(i) => 'токен ' + i, (i) => 'token ' + i, (i) => i + '-token'], other1: ['другой токен', 'another token', 'boshqa token'], shiftT: ['На сколько изменился выход внимания у каждого токена', 'How much the attention output of each token changed', 'Har tokenning diqqat chiqishi qancha o‘zgardi'], shiftTh: [['Токен', 'Место было → стало', 'Сдвиг выхода'], ['Token', 'Place before → after', 'Shift of the output'], ['Token', 'Joyi avval → keyin', 'Chiqish siljishi']],
    wordsR: {
      zero: ['Порядок поменялся, а выход каждого токена остался прежним. Внимание без позиций и без маски видит набор токенов, а не последовательность: строки и столбцы карты только переставились.', 'The order changed, but the output of every token stayed the same. Attention without positions and without a mask sees a set of tokens, not a sequence: the rows and columns of the map were only rearranged.', 'Tartib o‘zgardi, har tokenning chiqishi esa avvalgicha qoldi. Pozitsiyasiz va niqobsiz diqqat ketma-ketlikni emas, tokenlar to‘plamini ko‘radi: xarita satr va ustunlari faqat joy almashdi.'],
      pos: [(d) => 'Выходы изменились, самый большой сдвиг — ' + d + '. К вектору токена прибавлен вектор его места, поэтому то же слово на другом месте задаёт другой запрос и другой ключ.', (d) => 'The outputs changed, the largest shift is ' + d + '. The vector of its place is added to the token vector, so the same word in another place gives another query and another key.', (d) => 'Chiqishlar o‘zgardi, eng katta siljish — ' + d + '. Token vektoriga uning joyi vektori qo‘shilgan, shuning uchun o‘sha so‘z boshqa joyda boshqa so‘rov va boshqa kalit beradi.'],
      mask: [(d) => 'Выходы изменились, самый большой сдвиг — ' + d + ', хотя позиций нет. Порядок выдаёт маска: токену видно только прошлое, а прошлое у него теперь другое.', (d) => 'The outputs changed, the largest shift is ' + d + ', although there are no positions. The mask gives the order away: a token sees only the past, and its past is now different.', (d) => 'Pozitsiyalar yo‘q bo‘lsa ham, chiqishlar o‘zgardi, eng katta siljish — ' + d + '. Tartibni niqob oshkor qiladi: token faqat o‘tmishni ko‘radi, o‘tmishi esa endi boshqa.'],
      same: ['Перестановка ничего не изменила: переставленные токены одинаковы или их веса совпали.', 'The rearrangement changed nothing: the tokens that moved are the same or their weights coincide.', 'O‘rin almashtirish hech narsani o‘zgartirmadi: joy almashgan tokenlar bir xil yoki vaznlari teng.'],
      lastC: [(d) => 'Изменился только последний токен, его выход сдвинулся на ' + d + '. У остальных сдвиг ровно ноль: маска не даёт им заглянуть в будущее. Поэтому при порождении прошлое не нужно пересчитывать.', (d) => 'Only the last token changed; its output moved by ' + d + '. The others have a shift of exactly zero: the mask does not let them look into the future. That is why the past need not be recomputed during generation.', (d) => 'Faqat oxirgi token o‘zgardi, uning chiqishi ' + d + ' ga siljidi. Qolganlarida siljish aynan nol: niqob ularga kelajakka qarashga yo‘l qo‘ymaydi. Shuning uchun matn yaratishda o‘tmishni qayta hisoblash shart emas.'],
      lastA: [(d) => 'Изменился один последний токен, а выход сдвинулся и у других — не больше чем на ' + d + '. Без маски каждый смотрит на всех, в том числе на будущее: предсказывать следующее слово так нельзя, ответ уже виден.', (d) => 'Only the last token changed, but the outputs of the others moved too — by at most ' + d + '. Without a mask everyone looks at everyone, the future included: the next word cannot be predicted this way, the answer is already visible.', (d) => 'Faqat oxirgi token o‘zgardi, lekin boshqalarning chiqishi ham siljidi — ko‘pi bilan ' + d + ' ga. Niqobsiz har kim hammaga, jumladan kelajakka ham qaraydi: keyingi so‘zni bunday bashorat qilib bo‘lmaydi, javob ko‘rinib turibdi.'],
      memP: [() => 'Токены памяти переставлены, а выход не изменился: своих позиций у этой памяти нет, и для внимания она — набор, а не последовательность.', () => 'The memory tokens were rearranged, but the output did not change: this memory has no positions of its own, and for attention it is a set, not a sequence.', () => 'Xotira tokenlari joy almashdi, chiqish esa o‘zgarmadi: bu xotiraning o‘z pozitsiyalari yo‘q va diqqat uchun u ketma-ketlik emas, to‘plam.'],
      memL: [(d) => 'Последний токен памяти стал другим, и выход сдвинулся не больше чем на ' + d + ': на память смотрят все токены.', (d) => 'The last memory token became different and the output moved by at most ' + d + ': all the tokens look at the memory.', (d) => 'Xotiraning oxirgi tokeni boshqa bo‘ldi va chiqish ko‘pi bilan ' + d + ' ga siljidi: xotiraga barcha tokenlar qaraydi.'],
    },
    task: ['Задача', 'Task', 'Masala'], tasks: { first: ['первый символ', 'the first symbol', 'birinchi belgi'], major: ['какой символ чаще', 'the most frequent symbol', 'qaysi belgi ko‘proq'], after: ['что шло после такого же', 'what followed the same one', 'shundaydan keyin nima kelgan'] },
    taskD: {
      first: [(T) => 'Строка из ' + T + ' символов A, B, C, D. С последней позиции нужно назвать первый символ: для этого надо знать, где кто стоит.', (T) => 'A row of ' + T + ' symbols A, B, C, D. From the last position one must name the first symbol: this requires knowing who stands where.', (T) => 'A, B, C, D belgilaridan ' + T + ' talik satr. Oxirgi pozitsiyadan birinchi belgini aytish kerak: buning uchun kim qayerda turganini bilish lozim.'],
      major: [(T) => 'Строка из ' + T + ' символов A, B, C, D, один встречается чаще всех. Нужно назвать его: порядок не важен.', (T) => 'A row of ' + T + ' symbols A, B, C, D, one of them is the most frequent. Name it: the order does not matter.', (T) => 'A, B, C, D belgilaridan ' + T + ' talik satr, bittasi eng ko‘p uchraydi. Uni ayting: tartib muhim emas.'],
      after: [(T) => 'Строка из ' + T + ' символов. Последний уже встречался один раз: нужно назвать символ, который шёл сразу за ним. Пример: B C A D C → A.', (T) => 'A row of ' + T + ' symbols. The last one has occurred once before: name the symbol that came right after it. Example: B C A D C → A.', (T) => T + ' ta belgidan iborat satr. Oxirgisi avval bir marta uchragan: undan keyin darhol kelgan belgini ayting. Misol: B C A D C → A.'],
    },
    T: ['Символов $T$', 'Symbols $T$', 'Belgilar $T$'], vars: { full: ['полная: 2 блока', 'full: 2 blocks', 'to‘liq: 2 blok'], nopos: ['без позиций', 'no positions', 'pozitsiyasiz'], one: ['один блок', 'one block', 'bitta blok'], nores: ['без остаточных связей', 'no residual connections', 'qoldiq bog‘lanishsiz'] },
    raceT: ['Доля верных ответов на 200 новых примерах', 'Share of correct answers on 200 new examples', '200 ta yangi misolda to‘g‘ri javoblar ulushi'], raceTh: [['Сеть', 'Параметров', 'Верных ответов', 'Научилась'], ['Network', 'Parameters', 'Correct answers', 'Learned'], ['Tarmoq', 'Parametrlar', 'To‘g‘ri javoblar', 'O‘rgandi']], at2: [(n) => 'на обновлении ' + n, (n) => 'at update ' + n, (n) => n + '-yangilashda'], notYet: ['пока нет', 'not yet', 'hali yo‘q'], raceEnd: [(n) => ' Пройдено ' + n + ' обновлений.', (n) => ' ' + n + ' updates are done.', (n) => ' ' + n + ' ta yangilash bajarildi.'],
    raceR: [
      (o) => (!o.it ? 'Угадывание даёт около 25 %. Запустите обучение: все сети получают одни и те же примеры.' : (o.done.length ? 'Научились: ' + o.done.map((q) => q[0] + ' (обновление ' + q[1] + ')').join(', ') + '. ' : 'Пока ни одна сеть не держит 95 %. ') + (o.rest.length ? 'Ещё нет: ' + o.rest.map((q) => q[0] + ' (' + q[1] + ')').join(', ') + '. ' : '') + o.why.join(' ')),
      (o) => (!o.it ? 'Guessing gives about 25%. Start the training: all the networks get the same examples.' : (o.done.length ? 'Learned: ' + o.done.map((q) => q[0] + ' (update ' + q[1] + ')').join(', ') + '. ' : 'So far no network holds 95%. ') + (o.rest.length ? 'Not yet: ' + o.rest.map((q) => q[0] + ' (' + q[1] + ')').join(', ') + '. ' : '') + o.why.join(' ')),
      (o) => (!o.it ? 'Tavakkal 25 % atrofida beradi. O‘qitishni boshlang: barcha tarmoqlar bir xil misollarni oladi.' : (o.done.length ? 'O‘rgandi: ' + o.done.map((q) => q[0] + ' (' + q[1] + '-yangilash)').join(', ') + '. ' : 'Hozircha hech bir tarmoq 95 % ni ushlab turmayapti. ') + (o.rest.length ? 'Hali yo‘q: ' + o.rest.map((q) => q[0] + ' (' + q[1] + ')').join(', ') + '. ' : '') + o.why.join(' ')),
    ],
    why: {
      nopos: ['Без позиций строка для сети — набор символов: переставьте их, и ответ с последнего места не изменится, а верный ответ изменится.', 'Without positions the row is a set of symbols for the network: rearrange them and the answer from the last place stays the same, while the correct answer changes.', 'Pozitsiyasiz satr tarmoq uchun belgilar to‘plami: ularni almashtiring — oxirgi joydan javob o‘zgarmaydi, to‘g‘ri javob esa o‘zgaradi.'],
      one: ['Здесь нужны два взгляда подряд: сначала каждый символ узнаёт, кто стоит слева от него, потом последний ищет того, у кого слева такой же, как он сам. У одного блока только один взгляд.', 'Two looks in a row are needed here: first each symbol learns who stands to its left, then the last one looks for the symbol whose left neighbour is the same as itself. One block has only one look.', 'Bu yerda ketma-ket ikki qarash kerak: avval har belgi chap tomonida kim turganini biladi, keyin oxirgisi chap qo‘shnisi o‘ziga o‘xshash belgini izlaydi. Bitta blokda faqat bitta qarash bor.'],
      nores: ['Без остаточных связей символ после первого блока теряет себя: дальше идёт только смесь чужих значений, и собрать ответ труднее.', 'Without residual connections a symbol loses itself after the first block: only a mixture of other symbols’ values goes on, and it is harder to put the answer together.', 'Qoldiq bog‘lanishsiz belgi birinchi blokdan keyin o‘zini yo‘qotadi: keyin faqat boshqalar qiymatlarining aralashmasi boradi va javobni yig‘ish qiyinroq.'],
      all: ['Справились все, даже сеть без позиций: здесь важно, сколько каких символов, а не где они стоят.', 'All of them coped, even the network without positions: what matters here is how many symbols there are, not where they stand.', 'Hammasi uddaladi, hatto pozitsiyasiz tarmoq ham: bu yerda belgilar qayerdaligi emas, nechtaligi muhim.'],
    },
    n: ['Ключей $n$', 'Keys $n$', 'Kalitlar $n$'], more: ['Другие случайные числа', 'Other random numbers', 'Boshqa tasodifiy sonlar'], raw: ['без деления', 'without the division', 'bo‘lishsiz'], sc: ['с делением на √d_k', 'divided by √d_k', '√d_k ga bo‘lingan'], maxT: ['Средний наибольший вес в строке', 'The mean largest weight in a row', 'Satrdagi eng katta vaznning o‘rtachasi'], gT: ['Сколько градиента проходит через softmax: $\\sum_j\\alpha_j(1 - \\alpha_j)$', 'How much gradient passes through softmax: $\\sum_j\\alpha_j(1 - \\alpha_j)$', 'Softmax orqali qancha gradiyent o‘tadi: $\\sum_j\\alpha_j(1 - \\alpha_j)$'],
    scaleHint: ['Запрос и ключи — случайные числа со средним 0 и дисперсией 1. Скалярное произведение складывает $d_k$ таких произведений, его дисперсия равна $d_k$. Среднее по 200 запросам.', 'The query and the keys are random numbers with mean 0 and variance 1. The dot product adds up $d_k$ such products, its variance is $d_k$. The mean over 200 queries.', 'So‘rov va kalitlar — o‘rtachasi 0, dispersiyasi 1 bo‘lgan tasodifiy sonlar. Skalyar ko‘paytma $d_k$ ta shunday ko‘paytmani qo‘shadi, dispersiyasi $d_k$ ga teng. 200 ta so‘rov bo‘yicha o‘rtacha.'], scaleTh: [['d_k', 'Разброс оценок', 'Наибольший вес без деления', 'Наибольший вес с делением', 'Градиент без деления', 'Градиент с делением'], ['d_k', 'Spread of the scores', 'Largest weight, no division', 'Largest weight, divided', 'Gradient, no division', 'Gradient, divided'], ['d_k', 'Baholar tarqoqligi', 'Eng katta vazn, bo‘lishsiz', 'Eng katta vazn, bo‘lingan', 'Gradiyent, bo‘lishsiz', 'Gradiyent, bo‘lingan']],
    scaleR: [
      (o) => 'При d_k = ' + o.dk + ' оценки без деления разбросаны примерно на ±' + o.std + ' (√d_k = ' + o.root + '). Один ключ в среднем забирает ' + o.raw + ' внимания, остальные почти не участвуют, и градиента проходит в ' + o.k + ' ' + o.w + ' меньше, чем с делением. После деления на √d_k разброс не зависит от d_k, наибольший вес — ' + o.sc + '.',
      (o) => 'At d_k = ' + o.dk + ' the scores without the division spread by about ±' + o.std + ' (√d_k = ' + o.root + '). One key takes ' + o.raw + ' of the attention on average, the others hardly take part, and the gradient that passes is ' + o.k + ' times smaller than with the division. After dividing by √d_k the spread does not depend on d_k, the largest weight is ' + o.sc + '.',
      (o) => 'd_k = ' + o.dk + ' da bo‘lishsiz baholar taxminan ±' + o.std + ' ga tarqaladi (√d_k = ' + o.root + '). Bitta kalit o‘rtacha diqqatning ' + o.raw + ' qismini oladi, qolganlari deyarli qatnashmaydi va gradiyent bo‘lingandagidan ' + o.k + ' marta kam o‘tadi. √d_k ga bo‘lgach, tarqoqlik d_k ga bog‘liq emas, eng katta vazn — ' + o.sc + '.',
    ],
    cT: ['Токенов $T$', 'Tokens $T$', 'Tokenlar $T$'], cd: ['Ширина $d$', 'Width $d$', 'Kenglik $d$'], cL: ['Блоков $L$', 'Blocks $L$', 'Bloklar $L$'], costT: ['Умножений на каждый новый токен', 'Multiplications per new token', 'Har yangi tokenga ko‘paytirishlar'], tokN: ['номер токена', 'token number', 'token raqami'], cached: ['с кэшем', 'with the cache', 'kesh bilan'], full: ['без кэша', 'without the cache', 'keshsiz'],
    costTh: [['Величина', 'Значение'], ['Quantity', 'Value'], ['Kattalik', 'Qiymati']], costRows: [['Умножений на весь текст с кэшем', 'Умножений на весь текст без кэша', 'Чисел в кэше к концу', 'Доля внимания в проходе целиком'], ['Multiplications for the whole text with the cache', 'Multiplications for the whole text without the cache', 'Numbers in the cache at the end', 'Share of attention in a full pass'], ['Butun matnga ko‘paytirishlar, kesh bilan', 'Butun matnga ko‘paytirishlar, keshsiz', 'Oxirida keshdagi sonlar', 'To‘liq o‘tishda diqqat ulushi']],
    costHint: ['Считаются умножения в матричных произведениях блоков с FFN шириной $4d$: на токен $12d^{2}$ в матрицах и $2td$ на оценки и смесь значений у токена $t$. Движок лаборатории считает так же, и тест сверяет формулу со счётчиком.', 'Counted are the multiplications in the matrix products of the blocks with an FFN of width $4d$: $12d^{2}$ per token in the matrices and $2td$ for the scores and the mixture of values of token $t$. The engine of the laboratory counts the same way, and a test checks the formula against the counter.', 'FFN kengligi $4d$ bo‘lgan bloklar matritsa ko‘paytmalaridagi ko‘paytirishlar sanaladi: har tokenga matritsalarda $12d^{2}$ va $t$-token baholari hamda qiymatlar aralashmasiga $2td$. Laboratoriya dvigateli ham shunday sanaydi, test esa formulani hisoblagich bilan solishtiradi.'],
    costR: [
      (o) => 'Кэш сберегает умножения в ' + o.k + ' ' + o.w + ': без него каждый новый токен заставляет пересчитать всё прошлое. Плата — память: ' + o.kv + ' чисел. ' + (o.quad ? 'При такой длине внимание дороже матриц и FFN: ' + o.att + ' умножений. Дальше цена растёт почти как T².' : 'Пока почти всё время уходит на матрицы и FFN: внимание — ' + o.att + ' умножений. Сравняются они при T ≈ ' + o.cross + ', дальше цена растёт почти как T².'),
      (o) => 'The cache makes ' + o.k + ' times fewer multiplications: without it every new token forces the whole past to be recomputed. The price is memory: ' + o.kv + ' numbers. ' + (o.quad ? 'At this length attention costs more than the matrices and the FFN: ' + o.att + ' of the multiplications. From here the cost grows almost like T².' : 'So far almost all the time goes into the matrices and the FFN: attention is ' + o.att + ' of the multiplications. They become equal at T ≈ ' + o.cross + ', after that the cost grows almost like T².'),
      (o) => 'Kesh ko‘paytirishlarni ' + o.k + ' marta kamaytiradi: usiz har yangi token butun o‘tmishni qayta hisoblashga majbur qiladi. Buning narxi — xotira: ' + o.kv + ' ta son. ' + (o.quad ? 'Bunday uzunlikda diqqat matritsalar va FFN dan qimmatroq: ko‘paytirishlarning ' + o.att + ' qismi. Bundan keyin narx deyarli T² kabi o‘sadi.' : 'Hozircha deyarli hamma vaqt matritsalar va FFN ga ketadi: diqqat — ko‘paytirishlarning ' + o.att + ' qismi. Ular T ≈ ' + o.cross + ' da tenglashadi, keyin narx deyarli T² kabi o‘sadi.'),
    ],
  });
  const TX = (l) => TXT[L3(l)];

  /* ------------------------------------------------------------------ числа и выводы (чистая часть) */
  function num(v, lang, d = 3) {
    if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
    const a = Math.abs(v);
    let s;
    if (v !== 0 && (a < 10 ** -d || a >= 1e6)) {
      const [m, e] = v.toExponential(1).split('e');
      s = m + '·10' + String(+e).replace(/[0-9-]/g, (q) => (q === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+q]));
    } else s = a >= 1e4 ? String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : String(+v.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : d));
    s = s.replace('-', '−');
    return lang === 'en' ? s : s.replace('.', ',');
  }
  const pct = (v, lang) => (v > 0 && v < 0.01 ? (lang === 'en' ? '<1%' : '<\u00a01\u00a0%') : Math.round(v * 100) + (lang === 'en' ? '%' : '\u00a0%'));
  const D8 = 8; // ширина вектора слова
  /** Слова → векторы: число зависит только от слова. */
  function wordsOf(s) {
    const w = String(s).trim().split(/\s+/).filter(Boolean).map((q) => q.slice(0, 18));
    return w.length < 2 || w.length > 8 ? null : w;
  }
  function embed(w) {
    let h = 2166136261;
    for (const c of w.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    const r = E().mulberry32(h);
    return Array.from({ length: D8 }, () => E().gauss(r));
  }
  const PERM = { rev: (n) => Array.from({ length: n }, (_, i) => n - 1 - i), swap: (n) => Array.from({ length: n }, (_, i) => (i < 2 ? 1 - i : i)), last: (n) => Array.from({ length: n }, (_, i) => i) };
  /** Внимание задачи с другими токенами — движком тренажёра: по голове {al, H}. */
  function taskAttn(p, x, mem, posOn, mask) {
    const A = MC.nnArch.transformer;
    const s = JSON.parse(JSON.stringify(p.transformer));
    Object.assign(s, { x, mem, mask: mem ? 'none' : mask, read: 'all', steps: 0, y: x.map(() => s.y[0]), pos: posOn ? s.pos || A.sinPos(x.length, x[0].length) : null });
    const M = A.runOf({ kind: 'transformer', transformer: s }, 0)[0];
    const d = A.dims(s);
    return d.heads.map((h) => ({ al: d.rows.map((i) => d.keys.map((j) => (M.BY['a' + h + '.' + i + '.' + j] ? M.g['a' + h + '.' + i + '.' + j] : 0))), H: d.rows.map((i) => Array.from({ length: d.dk }, (_, k) => M.g['h' + h + '.' + i + '.' + (k + 1)])) }));
  }
  /** Опыт: что было, что стало, на сколько сдвинулся выход каждого токена. o: {words | p, pos, mask, exp, seed}. */
  function exper(o) {
    const cross = !!(o.p && o.p.transformer.mem);
    let rows; // токены, которые переставляются
    let names;
    if (o.p) {
      const s = o.p.transformer;
      rows = cross ? s.mem : s.x;
      names = (s.labels && s.labels[cross ? 'm' : 'x']) || null;
    } else {
      rows = o.words.map(embed);
      names = o.words;
    }
    const n = rows.length;
    const perm = PERM[o.exp](n);
    const r2 = perm.map((i) => rows[i].slice());
    if (o.exp === 'last') r2[n - 1] = o.p ? rows[n - 1].map((v, j) => (j ? -v : 1 - v)) : embed('·' + o.words[n - 1]);
    let run;
    if (o.p) {
      const s = o.p.transformer;
      run = (x) => (cross ? taskAttn(o.p, s.x, x, !!s.pos, 'none') : taskAttn(o.p, x, null, o.pos === 'sin', o.mask));
    } else {
      const r = E().mulberry32(o.seed || 1);
      const M = () => Array.from({ length: D8 }, () => Array.from({ length: 4 }, () => E().gauss(r) / 2));
      const [Q, K, V] = [M(), M(), M()];
      const pos = o.pos === 'sin' ? MC.nnArch.transformer.sinPos(n, D8) : null;
      run = (x) => [E().attend({ x, pos, Q, K, V, mask: o.mask })];
    }
    const a = run(rows);
    const b = run(r2);
    const m = a[0].H.length;
    // строка b с номером t — токен, который раньше стоял на месте from[t]
    const from = cross ? Array.from({ length: m }, (_, i) => i) : perm;
    const shift = from.map((i, t) => Math.sqrt(a.reduce((s, h, e) => s + h.H[i].reduce((q, v, k) => q + (v - b[e].H[t][k]) ** 2, 0), 0)));
    return { a, b, perm, from, shift: shift.map((v) => (v < 1e-9 ? 0 : v)), names, n, cross };
  }
  function wordsReport(R, o, lang) {
    const W = TX(lang).wordsR;
    const mx = num(Math.max(...R.shift), lang);
    if (R.cross) return o.exp === 'last' ? W.memL(mx) : W.memP();
    if (o.exp === 'last') return o.mask === 'causal' ? W.lastC(num(R.shift[R.n - 1], lang)) : W.lastA(num(Math.max(...R.shift.slice(0, -1)), lang));
    const still = R.shift.every((v) => v === 0);
    if (o.pos === 'none' && o.mask === 'none') return W.zero;
    if (still) return W.same;
    return o.pos === 'sin' ? W.pos(mx) : W.mask(mx);
  }
  function textReport(L, lang, heads) {
    const X = TX(lang);
    const e = L.it && !L.bad ? L.evalAll() : { L: 0, acc: 0 };
    let s = X.textR({ bad: L.bad, it: L.it, L: num(e.L, lang, 2), base: num(L.base, lang, 2), acc: pct(e.acc, lang), memo: e.acc > 0.9 });
    if (heads && heads.length > 1 && L.it && !L.bad) {
      const q = heads.slice().sort((a, b) => b.dL - a.dL);
      const last = q[q.length - 1];
      if (q[0].dL > 0.005) s += X.headR({ top: X.head(q[0].l + 1, q[0].e + 1), d: num(q[0].dL, lang, 2), free: Math.abs(last.dL) < 0.05 && last.dL < q[0].dL / 4 ? X.head(last.l + 1, last.e + 1) : null });
    }
    return s;
  }
  const RACE_MAX = 1000;
  function raceReport(R, lang) {
    const X = TX(lang);
    const done = R.runs.filter((r) => r.done != null).map((r) => [X.vars[r.id], r.done]);
    const rest = R.runs.filter((r) => r.done == null);
    const why = [];
    // объяснения — только когда полная сеть научилась, а вариант за то же время заметно отстал
    if (R.runs[0].done != null) {
      rest.forEach((r) => { if (r.acc < 0.9 && (r.id !== 'one' || R.task === 'after') && (r.id !== 'nopos' || R.task !== 'major')) why.push(X.why[r.id]); });
      if (!rest.length && R.task === 'major') why.push(X.why.all);
    }
    return X.raceR({ it: R.it, done, rest: rest.map((r) => [X.vars[r.id], pct(r.acc, lang)]), why });
  }
  function scaleReport(list, lang) {
    const o = list[list.length - 1];
    const k = Math.max(1, Math.round(o.sc.g / o.raw.g));
    return TX(lang).scaleR({ dk: o.dk, std: num(o.std, lang, 1), root: num(Math.sqrt(o.dk), lang, 1), raw: pct(o.raw.max, lang), sc: pct(o.sc.max, lang), k, w: times(k) });
  }
  function costReport(o, C, lang) {
    const k = Math.round(C.sumF / C.sumC);
    const share = C.att / (C.att + C.rest);
    return TX(lang).costR({ k, w: times(k), kv: num(C.kv, lang), att: pct(share, lang), quad: share >= 0.5, cross: num(C.cross, lang) });
  }

  /* ------------------------------------------------------------------ интерфейс */
  let task = null;
  const live = [];
  const DEF = { tab: 'text', L: 2, h: 2, ctx: 24, pos: 'learned', lr: 0.005, temp: 0.5, src: 'words', wpos: 'none', mask: 'none', exp: 'rev', rTask: 'after', rT: 6, n: 8, cT: 256, cd: 64, cL: 4 };
  function mount(host, o = {}) {
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const pref = Object.assign({}, DEF, MC.storage.get('transformer-lab', {}) || {});
    const save = () => MC.storage.set('transformer-lab', pref);
    const btn = (t, icon, fn, primary) => MC.ui.button(t, { small: true, icon, onclick: fn, kind: primary ? 'primary' : null });
    const rich = (t) => MC.fig.rich(t);
    const seg = (label, opts, get, set) => {
      const g = H('div', { class: 'tr-seg ct-seg', role: 'radiogroup', 'aria-label': label.replace(/[$\\]/g, '') });
      const draw = () => {
        const had = g.contains(doc.activeElement);
        g.replaceChildren(...opts.map(([v, t, off]) => {
          const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(get() === v), disabled: off || null }, t);
          b.addEventListener('click', () => { if (get() !== v) { set(v); save(); draw(); } });
          return b;
        }));
        const cur = had && g.querySelector('[aria-checked="true"]'); // кнопки новые — фокус остаётся на выбранной
        if (cur) cur.focus();
      };
      draw();
      const w = H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, rich(label)), g);
      w.redraw = (list) => { if (list) opts = list; draw(); };
      return w;
    };
    const slide = (label, min, max, step, key, on, fmt, map) => {
      const s = MC.fig.slider({ label, min, max, step, value: pref[key], fmt: fmt || ((v) => num(map ? map(v) : v, lang, 2)), oninput: (v) => { pref[key] = v; save(); on(); } });
      s.el.classList.add('rl-sl');
      return s.el;
    };
    const chart = (box, h, x, y, ax, draw, label) => {
      const w = Math.max(280, Math.min(720, box.clientWidth || 640));
      box.replaceChildren();
      const p = new MC.Plot(box, { width: w, height: h, x, y, label });
      p.axes(ax);
      draw(p);
      return p;
    };
    const legend = (items) => H('div', { class: 'rl-leg' }, items.map(([cls, t]) => H('span', null, H('i', { class: cls.replace(/curve ?/, '') || 'ink' }), t)));
    const table = (th, body) => H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, th.map((t) => H('th', null, t)))), body));
    const row = (...c) => H('tr', null, c.map((v) => H('td', null, v)));
    const concl = (getText) => {
      const p = H('p');
      const el = H('div', { class: 'rl-con' }, H('span', { class: 'ct-lbl' }, X.concl), p, MC.assistant ? btn(X.ask, 'chat', () => MC.assistant.ask(X.ask, p.textContent)) : null);
      return { el, set: () => { p.textContent = getText(); } };
    };
    /** Обучение по кадрам: шаги укладываются в бюджет времени кадра, рисунки — не чаще раза в 250 мс. */
    function loop(stepOne, paint) {
      let id = null;
      let last = 0;
      const tick = (t) => {
        id = null;
        if (!box.isConnected) return;
        const t0 = root.performance.now();
        let go = true;
        while (go && root.performance.now() - t0 < 12) go = stepOne();
        if (go) id = root.requestAnimationFrame(tick);
        if (!go || t - last > 250) { last = t; paint(); }
      };
      return {
        on: () => id != null,
        start() { if (id == null) id = root.requestAnimationFrame(tick); },
        stop() { if (id != null) root.cancelAnimationFrame(id); id = null; },
      };
    }
    const playLabel = (b, on) => b.replaceChildren(MC.ui.icon(on ? 'pause' : 'play'), on ? X.pause : X.start);
    /** Карта внимания на canvas: строка — смотрящий, столбец — на кого; sel — выделенная строка. */
    function heat(cv, al, n, m, side, sel) {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      const c = side / Math.max(n, m);
      cv.style.width = m * c + 'px';
      cv.style.height = n * c + 'px';
      cv.width = m * c * dpr;
      cv.height = n * c * dpr;
      const g = cv.getContext('2d');
      const css = root.getComputedStyle(cv);
      g.scale(dpr, dpr);
      g.fillStyle = css.getPropertyValue('--accent').trim();
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        g.globalAlpha = Math.sqrt(al(i, j)); // корень: малые веса тоже видны
        g.fillRect(j * c, i * c, c, c);
      }
      g.globalAlpha = 1;
      if (sel != null) {
        g.strokeStyle = css.getPropertyValue('--fg').trim();
        g.strokeRect(0.5, sel * c + 0.5, m * c - 1, c - 1);
      }
      return c;
    }

    const box = H('div', { class: 'rl tf-lab' });
    const ids = Object.keys(X.tabs);
    if (!ids.includes(pref.tab)) pref.tab = 'text';
    const parts = {};
    const uid = MC.util.uid('tl');
    const tabs = H('div', { class: 'tr-seg rl-tabs', role: 'tablist', 'aria-label': X.tabsL }, ids.map((k) => {
      const b = H('button', { type: 'button', role: 'tab', id: uid + 't' + k, 'aria-controls': uid + k, 'data-k': k }, X.tabs[k]);
      b.addEventListener('click', () => show(k));
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = ids[(ids.indexOf(k) + d + ids.length) % ids.length];
        show(n);
        tabs.querySelector('[data-k="' + n + '"]').focus();
      });
      return b;
    }));
    const body = H('div', { class: 'rl-body' });
    box.append(tabs, body);
    host.replaceChildren(box);
    const MAKE = { text: textTab, words: wordsTab, race: raceTab, scale: scaleTab, cost: costTab };
    function show(k) {
      Object.entries(parts).forEach(([q, p]) => { if (q !== k) { p.el.hidden = true; if (p.stop) p.stop(); } });
      pref.tab = k;
      save();
      tabs.querySelectorAll('button').forEach((b) => {
        const on = b.dataset.k === k;
        b.setAttribute('aria-selected', String(on));
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (!parts[k]) {
        const el = H('div', { class: 'rl-part', role: 'tabpanel', id: uid + k, 'aria-labelledby': uid + 't' + k });
        body.append(el);
        parts[k] = MAKE[k](el) || {};
        parts[k].el = el;
      }
      parts[k].el.hidden = false;
      parts[k].paint();
    }

    /* ---- обучение на тексте */
    function textTab(el) {
      let L = null;
      let P = null;
      let head = [0, 0];
      let place = 0;
      let at = 5;
      let genSeed = 1;
      let heads = null;
      let slow = 0; // когда в последний раз пересчитывали дорогое
      const ta = H('textarea', { class: 'rl-ta', rows: '4', spellcheck: 'false', 'aria-label': X.text, maxlength: '2000' });
      ta.value = X.samples[0][1];
      const msg = H('p', { class: 'ct-msg', role: 'status' });
      const run = loop(() => { L.step(); return !L.bad && L.it < 3000; }, paint);
      const go = btn(X.start, 'play', () => { if (run.on()) run.stop(); else if (L && !L.bad && L.it < 3000) run.start(); paint(); }, true);
      const reset = () => {
        run.stop();
        P = E().prepText(ta.value);
        msg.textContent = P.err ? X.err[P.err] : P.cut ? X.cut : '';
        L = P.err ? null : new (E().TextLab)(P, { L: pref.L, h: pref.h, ctx: pref.ctx, pos: pref.pos, lr: pref.lr });
        head = [0, 0];
        heads = null;
        place = 0;
        if (L) { win.input.max = Math.max(0, P.ids.length - 1 - L.k); win.set(0); at = Math.min(at, L.k - 1); }
        out.hidden = !L;
        go.disabled = !L;
        paint();
      };
      ta.addEventListener('input', () => { root.clearTimeout(ta._t); ta._t = root.setTimeout(reset, 400); });
      const ro = H('div', { class: 'readout rl-ro' });
      const R = MC.fig.readout(ro, [['it', X.updates], ['L', X.loss], ['base', X.base], ['acc', X.acc], ['gn', X.gn], ['par', X.par]].map(([key, label]) => ({ key, label })));
      const lossBox = H('div', { class: 'fig-plot' });
      const gen = H('p', { class: 'rl-gen' });
      const maps = H('div', { class: 'tl-maps' });
      const strip = H('div', { class: 'rl-strip' });
      const guess = H('div', { class: 'rl-guess', 'aria-live': 'polite' });
      const cap = H('p', { class: 'ct-muted' });
      const win = MC.fig.slider({ label: X.win, min: 0, max: 100, step: 1, value: 0, fmt: (v) => String(v + 1), oninput: (v) => { place = v; paintAtt(); } });
      win.el.classList.add('rl-sl');
      const hb = H('tbody');
      const wait = H('p', { class: 'ct-muted' }, X.headsWait);
      const htab = table(X.headsTh, hb);
      const con = concl(() => (L ? textReport(L, lang, heads) : ''));
      const vis = (c) => (c === ' ' ? '␣' : c);
      const out = H('div', { class: 'rl-out' }, ro, H('h3', null, X.lossT), lossBox, con.el,
        H('h3', null, X.gen), H('p', { class: 'ct-muted' }, X.genHint), gen, H('div', { class: 'ct-acts' }, slide(X.temp, 0, 1.5, 0.1, 'temp', () => paintGen()), btn(X.other, 'reset', () => { genSeed++; paintGen(); })),
        H('h3', null, X.att), H('p', { class: 'ct-muted' }, X.attHint), win.el, maps, cap, strip, guess,
        H('h3', null, X.heads), H('p', { class: 'ct-muted' }, X.headsHint), wait, htab);
      function paintGen() {
        if (!L) return;
        const pr = [...P.text].slice(0, 5).join('');
        gen.replaceChildren(H('b', null, pr), L.bad ? '…' : [...L.sample(120, pref.temp, pr, genSeed)].slice(5).join(''));
      }
      function paintAtt() {
        if (!L || L.bad) return;
        const r = L.read(place);
        const { L: nL, h } = L.net.c;
        const side = Math.min(200, Math.max(130, Math.floor((out.clientWidth || 600) / Math.min(4, Math.max(2, h))) - 16));
        if (maps.childNodes.length !== nL * h) {
          maps.replaceChildren(...Array.from({ length: nL * h }, (_, k) => {
            const [l, e] = [Math.floor(k / h), k % h];
            const cv = H('canvas', { role: 'img', 'aria-label': X.head(l + 1, e + 1) });
            const b = H('div', { class: 'tl-map', 'data-k': k }, H('button', { type: 'button', class: 'tl-cap' }, X.head(l + 1, e + 1)), cv);
            b.firstChild.addEventListener('click', () => { head = [l, e]; paintAtt(); });
            cv.addEventListener('click', (ev) => {
              const q = cv.getBoundingClientRect();
              head = [l, e];
              at = Math.max(0, Math.min(L.k - 1, Math.floor(((ev.clientY - q.top) / q.height) * L.k)));
              paintAtt();
            });
            return b;
          }));
          maps.style.setProperty('--n', h);
        }
        maps.childNodes.forEach((b, k) => {
          const [l, e] = [Math.floor(k / h), k % h];
          const on = l === head[0] && e === head[1];
          b.classList.toggle('on', on);
          b.firstChild.setAttribute('aria-pressed', String(on));
          const a = r.al[l][e];
          heat(b.lastChild, (i, j) => a[i * r.T + j], r.T, r.T, side, at);
        });
        const a = r.al[head[0]][head[1]];
        const ch = r.ids.map((q) => P.vocab[q]);
        cap.textContent = X.head(head[0] + 1, head[1] + 1) + '. ' + X.stripHint;
        const had = strip.contains(doc.activeElement);
        strip.replaceChildren(...ch.map((c, j) => {
          const w = j <= at ? a[at * r.T + j] : 0;
          const b = H('button', { type: 'button', 'aria-pressed': String(j === at), tabindex: j === at ? '0' : '-1', 'aria-label': (c === ' ' ? X.sp : c) + ', ' + pct(w, lang), title: pct(w, lang), style: 'background:color-mix(in srgb, var(--accent) ' + Math.round(w * 80) + '%, transparent)' }, vis(c));
          b.addEventListener('click', () => { at = j; paintAtt(); strip.children[at].focus({ preventScroll: true }); });
          return b;
        }));
        if (had && strip.children[at]) strip.children[at].focus({ preventScroll: true });
        const top = r.p[at].map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]).slice(0, 6);
        const y = r.next[at];
        if (y != null && !top.some((x) => x[1] === y)) top[top.length - 1] = [r.p[at][y], y];
        guess.replaceChildren(H('span', { class: 'ct-lbl' }, X.next(ch.slice(Math.max(0, at - 9), at + 1).join(''))),
          H('div', { class: 'rl-bars' }, top.map(([v, i]) => H('div', { class: 'rl-bar' + (i === y ? ' ok' : '') }, H('b', null, vis(P.vocab[i])), H('span', { class: 'rl-tr' }, H('i', { style: 'width:' + (v * 100).toFixed(1) + '%' })), H('span', null, pct(v, lang)), H('em', null, i === y ? X.right : '')))));
      }
      strip.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d || !L) return;
        e.preventDefault();
        at = Math.max(0, Math.min(L.k - 1, at + d));
        paintAtt();
      });
      function paint() {
        playLabel(go, run.on());
        if (!L) return;
        const l = L.last;
        R.set('it', String(L.it));
        R.set('L', L.bad ? '∞' : L.smooth == null ? '—' : num(L.smooth, lang, 2), 'accent');
        R.set('base', num(L.base, lang, 2));
        R.set('gn', l ? num(l.gn, lang, 2) : '—', l && l.gn > L.clip ? 'warm' : '');
        R.set('par', num(L.net.size, lang));
        const h = L.hist;
        const nx = Math.max(50, L.it);
        chart(lossBox, 220, [0, nx], [0, Math.max(L.base * 1.15, ...h.map((q) => Math.min(q[1], L.base * 1.6)))], { zero: true, xLabel: X.updates }, (p) => {
          p.seg(0, L.base, nx, L.base, 'guide');
          p.text(nx, L.base, X.base, 'lbl', { anchor: 'end', dy: -6 });
          if (h.length > 1) p.path(h, 'curve accent');
        }, X.lossT);
        const idle = !run.on();
        // дописанный текст, точность и карты во время обучения — раз в секунду
        if (idle || root.performance.now() - slow > 1000) {
          slow = root.performance.now();
          R.set('acc', L.it && !L.bad ? pct(L.evalAll().acc, lang) : '—');
          paintGen();
          paintAtt();
          heads = idle && L.it && !L.bad ? L.heads(L.evalAll().L) : null;
          con.set();
          slow = root.performance.now();
        }
        wait.hidden = !!heads;
        htab.hidden = !heads;
        if (heads) hb.replaceChildren(...heads.map((q) => row(X.head(q.l + 1, q.e + 1), pct(q.self, lang), pct(q.prev, lang), pct(q.ind, lang), (q.dL >= 0 ? '+' : '') + num(q.dL, lang, 2))));
      }
      el.append(H('div', { class: 'rl-set' },
        H('span', { class: 'ct-lbl' }, X.text), H('div', { class: 'ct-acts' }, X.samples.map(([t, s]) => btn(t, null, () => { ta.value = s; reset(); }))), ta, H('p', { class: 'ct-muted' }, X.textHint(E().TEXT_MAX, E().VOCAB_MAX)), msg,
        H('div', { class: 'ct-row' }, seg(X.L, [[1, '1'], [2, '2']], () => pref.L, (v) => { pref.L = v; reset(); }), seg(X.h, [[1, '1'], [2, '2'], [4, '4']], () => pref.h, (v) => { pref.h = v; reset(); }),
          seg(X.ctx, [[8, '8'], [16, '16'], [24, '24'], [32, '32']], () => pref.ctx, (v) => { pref.ctx = v; reset(); }), seg(X.pos, Object.entries(X.posO), () => pref.pos, (v) => { pref.pos = v; reset(); }), seg(X.lr, [0.002, 0.005, 0.01, 0.05].map((v) => [v, num(v, lang)]), () => pref.lr, (v) => { pref.lr = v; reset(); })),
        H('div', { class: 'ct-acts' }, go, btn(X.one, 'step', () => { if (L) { run.stop(); L.step(); paint(); } }), btn(X.again, 'reset', reset))), out);
      reset();
      return { paint, stop: run.stop };
    }

    /* ---- свои слова */
    function wordsTab(el) {
      if (pref.src === 'task' && !task) pref.src = 'words';
      let words = wordsOf(X.sample);
      let seed = 1;
      let txt = '';
      const inp = H('input', { type: 'text', class: 'rl-in', 'aria-label': X.words, spellcheck: 'false', autocomplete: 'off', value: X.sample });
      const msg = H('p', { class: 'ct-msg', role: 'alert' });
      const own = H('div', null, H('span', { class: 'ct-lbl' }, X.words), inp, H('p', { class: 'ct-muted' }, X.wordsHint), msg);
      const off = H('p', { class: 'ct-muted' }, task ? '' : X.taskOff);
      const maps = H('div', { class: 'tl-pair' });
      const tb = H('tbody');
      const con = concl(() => txt);
      const srcO = () => [['words', X.srcO.words], ['task', X.srcO.task, !task]];
      const src = seg(X.src, srcO(), () => pref.src, (v) => { pref.src = v; paint(); });
      const pos = seg(X.wpos, Object.entries(X.wposO), () => pref.wpos, (v) => { pref.wpos = v; paint(); });
      const mask = seg(X.mask, Object.entries(X.maskO), () => pref.mask, (v) => { pref.mask = v; paint(); });
      const other = btn(X.seed, 'reset', () => { seed += 7; paint(); });
      inp.addEventListener('input', () => {
        const w = wordsOf(inp.value);
        msg.textContent = w ? '' : X.wordsBad;
        if (w) { words = w; paint(); }
      });
      const grid = (title, al, rowN, colN) => H('div', { class: 'tl-att' }, H('h4', null, title), H('div', { class: 'tl-scroll' }, H('table', { class: 'tl-grid' }, H('thead', null, H('tr', null, H('td'), colN.map((t) => H('th', { scope: 'col' }, H('span', null, t))))),
        H('tbody', null, al.map((r, i) => H('tr', null, H('th', { scope: 'row' }, rowN[i]), r.map((v) => H('td', { style: 'background:color-mix(in srgb, var(--accent) ' + Math.round(v * 70) + '%, transparent)' }, !v ? '·' : v < 0.005 ? '<' + num(0.01, lang, 2) : num(v, lang, 2)))))))));
      function paint() {
        const isTask = pref.src === 'task' && task;
        own.hidden = other.hidden = !!isTask;
        const o2 = { words, p: isTask ? task : null, pos: pref.wpos, mask: pref.mask, exp: pref.exp, seed };
        const r = exper(o2);
        pos.hidden = mask.hidden = r.cross;
        const nm = r.names || r.perm.map((_, i) => X.tok(i + 1));
        const nm2 = r.perm.map((i, t) => (pref.exp === 'last' && t === r.n - 1 ? X.other1 : nm[i]));
        const own2 = r.cross ? r.from.map((i) => X.tok(i + 1)) : null;
        maps.replaceChildren(...r.a.flatMap((h, e) => {
          const t = r.a.length > 1 ? ' · ' + 'AB'[e] : '';
          return [grid(X.before + t, h.al, own2 || nm, nm), grid(X.after + t, r.b[e].al, own2 || nm2, nm2)];
        }));
        tb.replaceChildren(...r.from.map((i, t) => row(own2 ? own2[t] : nm2[t], (i + 1) + ' → ' + (t + 1), r.shift[t] === 0 ? '0' : num(r.shift[t], lang))));
        txt = wordsReport(r, o2, lang);
        con.set();
      }
      el.append(H('div', { class: 'rl-set' }, src, off, own, H('div', { class: 'ct-row' }, pos, mask), seg(X.exp, Object.entries(X.exps), () => pref.exp, (v) => { pref.exp = v; paint(); }), H('div', { class: 'ct-acts' }, other)),
        H('div', { class: 'rl-out' }, maps, con.el, H('h3', null, X.shiftT), table(X.shiftTh, tb)));
      return { paint, useTask() { off.textContent = ''; pref.src = 'task'; pref.wpos = task.transformer.pos ? 'sin' : 'none'; pref.mask = task.transformer.mask; save(); src.redraw(srcO()); pos.redraw(); mask.redraw(); paint(); } };
    }

    /* ---- что убрать */
    function raceTab(el) {
      let R = null;
      const desc = H('p', { class: 'ct-muted' });
      const cBox = H('div', { class: 'fig-plot' });
      const tb = H('tbody');
      const con = concl(() => raceReport(R, lang) + (R.it >= RACE_MAX ? X.raceEnd(RACE_MAX) : ''));
      const run = loop(() => {
        R.step();
        if (R.it % 10 === 0) R.measure();
        return R.it < RACE_MAX && !(R.it % 10 === 0 && R.runs.every((r) => r.done != null));
      }, paint);
      const go = btn(X.start, 'play', () => { if (run.on()) run.stop(); else if (R.it < RACE_MAX) run.start(); paint(); }, true);
      const reset = () => { run.stop(); R = new (E().Race)({ task: pref.rTask, T: pref.rT }); paint(); };
      function paint() {
        playLabel(go, run.on());
        desc.textContent = X.taskD[pref.rTask](pref.rT);
        const nx = Math.max(100, R.it);
        chart(cBox, 260, [0, nx], [0, 1.05], { zero: true, xLabel: X.updates }, (p) => {
          p.seg(0, 0.25, nx, 0.25, 'guide');
          R.runs.forEach((r) => p.path(r.hist, CLS[r.id]));
        }, X.raceT);
        tb.replaceChildren(...R.runs.map((r) => row(X.vars[r.id], num(r.net.size, lang), pct(r.acc, lang), r.done == null ? X.notYet : X.at2(r.done))));
        con.set();
      }
      el.append(H('div', { class: 'rl-set' }, seg(X.task, Object.entries(X.tasks), () => pref.rTask, (v) => { pref.rTask = v; reset(); }), desc, slide(X.T, 5, 12, 1, 'rT', reset, String), H('div', { class: 'ct-acts' }, go, btn(X.again, 'reset', reset))),
        H('div', { class: 'rl-out' }, H('h3', null, X.raceT), legend(Object.keys(CLS).map((k) => [CLS[k], X.vars[k]])), cBox, table(X.raceTh, tb), con.el));
      reset();
      return { paint, stop: run.stop };
    }

    /* ---- зачем √d_k */
    function scaleTab(el) {
      let seed = 1;
      let list = null;
      const a = H('div', { class: 'fig-plot' });
      const b = H('div', { class: 'fig-plot' });
      const tb = H('tbody');
      const con = concl(() => scaleReport(list, lang));
      const calc = () => { list = E().scaleRun({ n: pref.n, seed }); paint(); };
      function paint() {
        if (!list) { calc(); return; }
        const draw = (bx, k, t) => chart(bx, 220, [0, 8], [0, 1.05], { zero: true, xLabel: 'log₂ d_k' }, (p) => {
          p.path(list.map((o2) => [Math.log2(o2.dk), o2.raw[k]]), 'curve warm');
          p.path(list.map((o2) => [Math.log2(o2.dk), o2.sc[k]]), 'curve accent');
        }, t);
        draw(a, 'max', X.maxT);
        draw(b, 'g', X.gT);
        tb.replaceChildren(...list.map((q) => row(String(q.dk), num(q.std, lang, 2), pct(q.raw.max, lang), pct(q.sc.max, lang), num(q.raw.g, lang, 2), num(q.sc.g, lang, 2))));
        con.set();
      }
      const lg = () => legend([['curve warm', X.raw], ['curve accent', X.sc]]);
      el.append(H('div', { class: 'rl-set' }, H('p', { class: 'ct-muted' }, rich(X.scaleHint)), slide(X.n, 2, 32, 1, 'n', calc, String), H('div', { class: 'ct-acts' }, btn(X.more, 'reset', () => { seed += 7; calc(); }))),
        H('div', { class: 'rl-out' }, H('h3', null, X.maxT), lg(), a, con.el, H('h3', null, rich(X.gT)), lg(), b, table(X.scaleTh, tb)));
      return { paint };
    }

    /* ---- кэш и цена */
    function costTab(el) {
      const bx = H('div', { class: 'fig-plot' });
      const tb = H('tbody');
      let C = null;
      const con = concl(() => costReport(pref, C, lang));
      function paint() {
        C = E().cost({ T: pref.cT, d: pref.cd, L: pref.cL });
        const mx = C.full[pref.cT - 1];
        const e = Math.floor(Math.log10(mx));
        const k = 10 ** e;
        const sup = String(e).replace(/\d/g, (q) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+q]);
        const thin = (l) => l.map((v, i) => [i + 1, v / k]).filter((_, i) => i % Math.ceil(l.length / 200) === 0 || i === l.length - 1);
        chart(bx, 260, [1, pref.cT], [0, (mx / k) * 1.05], { zero: true, xLabel: X.tokN, yLabel: '×10' + sup }, (p) => {
          p.path(thin(C.full), 'curve warm');
          p.path(thin(C.cached), 'curve accent');
        }, X.costT);
        const v = [num(C.sumC, lang), num(C.sumF, lang), num(C.kv, lang), pct(C.att / (C.att + C.rest), lang)];
        tb.replaceChildren(...X.costRows.map((t, i) => row(t, v[i])));
        con.set();
      }
      el.append(H('div', { class: 'rl-set' }, H('p', { class: 'ct-muted' }, rich(X.costHint)), slide(X.cT, 16, 2048, 16, 'cT', paint, String), slide(X.cd, 16, 512, 16, 'cd', paint, String), slide(X.cL, 1, 12, 1, 'cL', paint, String)),
        H('div', { class: 'rl-out' }, H('h3', null, X.costT), legend([['curve warm', X.full], ['curve accent', X.cached]]), bx, table(X.costTh, tb), con.el));
      return { paint };
    }

    show(pref.tab);
    let lw = box.clientWidth;
    if (root.ResizeObserver) new root.ResizeObserver(() => {
      if (Math.abs(box.clientWidth - lw) < 8) return;
      lw = box.clientWidth;
      parts[pref.tab].paint();
    }).observe(box);
    if (MC.bus) MC.bus.on('themechange', () => root.setTimeout(() => box.isConnected && parts[pref.tab].paint(), 30));
    const api = { el: box, show, useTask() { show('words'); parts.words.useTask(); } };
    live.push(api);
    return api;
  }

  /** Кнопка «Тест Transformer» в карточке задачи: токены и матрицы задачи — во вкладке «Свои слова». */
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('tf-test')) return null;
    const b = MC.ui.button(TX((ctx && ctx.lang) || MC.lang).link, { small: true, icon: 'links', onclick: () => {
      task = p;
      autoMount();
      live.forEach((q) => q.useTask());
      doc.getElementById('tf-test').scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('tf-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, {});
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);

  MC.transformerLab = { TXT, num, pct, wordsOf, embed, exper, taskAttn, wordsReport, textReport, raceReport, scaleReport, costReport, RACE_MAX, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);
