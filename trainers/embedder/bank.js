/* =====================================================================================
 * Тренажёр «Embedder»: встроенный набор задач. Числа проверяет embeddertrainer.test.js: каждая задача проходит validate на
 * трёх языках, решается эталоном, типичные ошибки действительно неверны. Слова — на языке страницы (by); числа векторов
 * учебные: подобраны для ручного счёта, а не взяты из настоящей модели.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  /** Данные по языку страницы: общие числа и слова ученика. words — тройка строк «a b c» или тройка объектов. */
  const by = (s, ...w) => { const f = (x) => Object.assign({}, s, x); return { ru: f(w[0]), en: f(w[1]), uz: f(w[2]) }; };
  const ws = (s) => s.split(' ');

  MC.embedderBank = [
    {
      key: 'em-cooc-cat', kind: 'cooc', level: 1, cooc: by({ m: 1 },
        { tokens: ws('кот пьёт молоко пёс пьёт воду'), a: 'кот', b: 'пёс' },
        { tokens: ws('cat drinks milk dog drinks water'), a: 'cat', b: 'dog' },
        { tokens: ws('mushuk ichadi sut it ichadi suv'), a: 'mushuk', b: 'it' }),
      title: t3('Кот и пёс: общий сосед', 'Cat and dog: a shared neighbour', 'Mushuk va it: umumiy qo‘shni'),
      story: t3('Текст из шести слов без знаков препинания. Два слова ни разу не стоят рядом, но у них есть общий сосед.', 'A text of six words without punctuation. Two words never stand side by side, but they share a neighbour.', 'Tinish belgilarisiz olti so‘zli matn. Ikki so‘z biror marta ham yonma-yon turmaydi, lekin umumiy qo‘shnisi bor.'),
      idea: t3('Похожие слова — это слова с похожими соседями.', 'Similar words are words with similar neighbours.', 'O‘xshash so‘zlar — qo‘shnilari o‘xshash so‘zlar.'),
    },
    {
      key: 'em-cooc-window', kind: 'cooc', level: 2, cooc: by({ m: 2 },
        { tokens: ws('чай горячий кофе горячий снег холодный лёд холодный'), a: 'чай', b: 'кофе' },
        { tokens: ws('tea hot coffee hot snow cold ice cold'), a: 'tea', b: 'coffee' },
        { tokens: ws('choy issiq qahva issiq qor sovuq muz sovuq'), a: 'choy', b: 'qahva' }),
      title: t3('Окно в два слова', 'A window of two words', 'Ikki so‘zli oyna'),
      story: t3('Теперь соседи — слова на расстоянии 1 и 2 в обе стороны.', 'Now the neighbours are the words at the distance 1 and 2 both ways.', 'Endi qo‘shnilar — ikki tomonga 1 va 2 masofadagi so‘zlar.'),
      idea: t3('Чем шире окно, тем больше общая тема и меньше — грамматика.', 'The wider the window, the more it is about the topic and the less about grammar.', 'Oyna qancha keng bo‘lsa, shuncha ko‘p mavzu va shuncha kam grammatika.'),
    },
    {
      key: 'em-lookup-first', kind: 'lookup', level: 1, lookup: by({ E: [[1, 0], [0.5, 1], [-1, 0.5], [0, -1]], ids: [2, 1], W: [[1], [0.5]], b: [0], y: 1, eta: 0.5, steps: 0 },
        { words: ws('фильм хороший плохой не'), classes: ['плохо', 'хорошо'] }, { words: ws('film good bad not'), classes: ['bad', 'good'] }, { words: ws('film yaxshi yomon emas'), classes: ['yomon', 'yaxshi'] }),
      title: t3('Отзыв из двух слов', 'A two-word review', 'Ikki so‘zli sharh'),
      story: t3('Модель читает отзыв и решает, хороший ли он. Проследите путь от номеров токенов до градиента таблицы.', 'The model reads a review and decides whether it is good. Follow the way from the token ids to the gradient of the table.', 'Model sharhni o‘qib, yaxshi yoki yomonligini hal qiladi. Token raqamlaridan jadval gradiyentigacha bo‘lgan yo‘lni kuzating.'),
      idea: t3('Слой эмбеддингов — это таблица: взять строку, а не умножить.', 'An embedding layer is a table: take a row, not multiply.', 'Embedding qatlami — jadval: ko‘paytirish emas, satrni olish.'),
    },
    {
      key: 'em-lookup-repeat', kind: 'lookup', level: 2, lookup: by({ E: [[1, 0], [0.5, 1], [-1, 0.5], [0, -1]], ids: [2, 2, 1], W: [[0.5], [1]], b: [-0.5], y: 0, eta: 1, steps: 1 },
        { words: ws('фильм очень скучный новый'), classes: ['плохо', 'хорошо'] }, { words: ws('film very boring new'), classes: ['bad', 'good'] }, { words: ws('film juda zerikarli yangi'), classes: ['yomon', 'yaxshi'] }),
      title: t3('Повторённый токен', 'A repeated token', 'Takrorlangan token'),
      story: t3('Одно слово стоит дважды. Его строка получит больший градиент.', 'One word stands twice. Its row will get a larger gradient.', 'Bitta so‘z ikki marta turadi. Uning satri kattaroq gradiyent oladi.'),
      idea: t3('Градиенты повторов складываются в одной строке таблицы.', 'The gradients of repetitions add up in one row of the table.', 'Takrorlar gradiyentlari jadvalning bitta satrida qo‘shiladi.'),
    },
    {
      key: 'em-lookup-softmax', kind: 'lookup', level: 3, lookup: by({ E: [[1, 0, 0.5], [0, 1, -0.5], [-1, 0.5, 0], [0.5, -1, 1], [0, 0.5, 1]], ids: [1, 4], W: [[1, 0, -1], [0, 1, 0.5], [0.5, -0.5, 1]], b: [0, 0.5, 0], y: 3, eta: 0.5, steps: 1 },
        { words: ws('матч вкусный суп гол рецепт'), classes: ['кухня', 'погода', 'спорт'] }, { words: ws('match tasty soup goal recipe'), classes: ['food', 'weather', 'sport'] }, { words: ws('o‘yin mazali sho‘rva gol retsept'), classes: ['oshxona', 'ob-havo', 'sport'] }),
      title: t3('Три темы и softmax', 'Three topics and a softmax', 'Uch mavzu va softmax'),
      story: t3('Два слова из заметки, три возможные темы. Векторы — из трёх чисел.', 'Two words of a note, three possible topics. The vectors have three numbers.', 'Maqoladan ikki so‘z, uchta mumkin bo‘lgan mavzu. Vektorlar uch sondan.'),
      idea: t3('Из пяти строк таблицы изменятся две — остальные градиента не видят.', 'Two of the five rows will change — the others see no gradient.', 'Besh satrdan ikkitasi o‘zgaradi — qolganlari gradiyentni ko‘rmaydi.'),
    },
    {
      key: 'em-sgns-first', kind: 'sgns', level: 1, sgns: by({ v: [1, 0.5], U: [[0.5, 1], [1, -1]], eta: 0.5, steps: 0 }, { words: ws('кот молоко самолёт') }, { words: ws('cat milk plane') }, { words: ws('mushuk sut samolyot') }),
      title: t3('Один сосед и одно слово шума', 'One neighbour and one noise word', 'Bitta qo‘shni va bitta shovqin so‘z'),
      story: t3('В тексте рядом со словом стоял настоящий сосед, а второе слово выбрано случайно.', 'The real neighbour stood next to the word in the text, the second word was drawn at random.', 'Matnda so‘z yonida haqiqiy qo‘shni turgan, ikkinchi so‘z esa tasodifan tanlangan.'),
      idea: t3('Соседа притягиваем, случайное слово отталкиваем.', 'Pull the neighbour closer, push the random word away.', 'Qo‘shnini tortamiz, tasodifiy so‘zni itaramiz.'),
    },
    {
      key: 'em-sgns-noise', kind: 'sgns', level: 2, sgns: by({ v: [0.5, 1], U: [[1, 0.5], [0.5, 0.5], [-1, 1]], eta: 0.5, steps: 1, counts: [81, 16, 1] }, { words: ws('чай сахар и мост') }, { words: ws('tea sugar and bridge') }, { words: ws('choy shakar va ko‘prik') }),
      title: t3('Степень 3/4 и шаг обучения', 'The power 3/4 and a training step', '3/4 daraja va o‘qitish qadami'),
      story: t3('Сначала посчитайте, с какими вероятностями слова попадают в шум, если их частоты — 81, 16 и 1. Затем сделайте шаг.', 'First compute the probabilities of getting into the noise for words with the frequencies 81, 16 and 1. Then make a step.', 'Avval chastotalari 81, 16 va 1 bo‘lgan so‘zlarning shovqinga tushish ehtimolliklarini hisoblang. Keyin qadam qiling.'),
      idea: t3('Редкие слова попадают в шум чаще, чем по своей доле в тексте.', 'Rare words get into the noise more often than their share in the text.', 'Kam uchraydigan so‘zlar shovqinga matndagi ulushidan ko‘proq tushadi.'),
    },
    {
      key: 'em-sgns-two', kind: 'sgns', level: 3, sgns: by({ v: [0.5, -0.5, 1], U: [[0.5, 1, 0], [1, 0, 0.5], [0, -1, 1]], eta: 1, steps: 2 }, { words: ws('король королева капуста трактор') }, { words: ws('king queen cabbage tractor') }, { words: ws('qirol qirolicha karam traktor') }),
      title: t3('Два шага skip-gram', 'Two steps of skip-gram', 'Skip-gramning ikki qadami'),
      story: t3('Вначале модель ошибается: шум кажется ей убедительнее соседа. Двух шагов достаточно, чтобы это исправить?', 'At first the model is wrong: the noise looks more convincing than the neighbour. Are two steps enough to fix it?', 'Avvaliga model xato qiladi: shovqin qo‘shnidan ishonarliroq ko‘rinadi. Buni tuzatishga ikki qadam yetadimi?'),
      idea: t3('Чем увереннее ошибка, тем больше сдвиг.', 'The more confident the mistake, the larger the shift.', 'Xato qancha ishonchli bo‘lsa, siljish shuncha katta.'),
    },
    {
      key: 'em-cbow-gap', kind: 'cbow', level: 1, cbow: by({ C: [[1, 0], [0, 1]], U: [[1, 1], [-1, 0.5], [0.5, -1]], y: 1, eta: 0.5, steps: 0 },
        { ctx: ['пьёт', 'молоко'], words: ws('кот стул дождь') }, { ctx: ['drinks', 'milk'], words: ws('cat chair rain') }, { ctx: ['sut', 'ichadi'], words: ws('mushuk stul yomg‘ir') }),
      title: t3('Угадать пропущенное слово', 'Guess the missing word', 'Tushib qolgan so‘zni topish'),
      story: t3('Два соседа известны, слово между ними закрыто. Какое слово словаря подходит?', 'Two neighbours are known, the word is hidden. Which word of the vocabulary fits?', 'Ikki qo‘shni ma’lum, so‘z yopiq. Lug‘atdagi qaysi so‘z mos?'),
      idea: t3('CBOW предсказывает слово по среднему его соседей.', 'CBOW predicts a word from the mean of its neighbours.', 'CBOW so‘zni qo‘shnilari o‘rtachasidan bashorat qiladi.'),
    },
    {
      key: 'em-cbow-step', kind: 'cbow', level: 2, cbow: by({ C: [[0.5, 1], [1.5, 0]], U: [[1, 0], [0, 1], [-0.5, 0.5]], y: 2, eta: 0.5, steps: 1 },
        { ctx: ['горячий', 'с сахаром'], words: ws('суп чай снег') }, { ctx: ['hot', 'with sugar'], words: ws('soup tea snow') }, { ctx: ['issiq', 'shakarli'], words: ws('sho‘rva choy qor') }),
      title: t3('Чай или суп?', 'Tea or soup?', 'Choymi yoki sho‘rva?'),
      story: t3('Модель выбирает не то слово. Один шаг обучения меняет и соседей, и словарь.', 'The model prefers the wrong word. One training step changes both the context words and the vocabulary.', 'Model noto‘g‘ri so‘zni tanlaydi. Bitta o‘qitish qadami qo‘shnilarni ham, lug‘atni ham o‘zgartiradi.'),
      idea: t3('Градиент среднего делится между соседями поровну.', 'The gradient of the mean is split equally among the context words.', 'O‘rtacha gradiyenti qo‘shnilar orasida teng bo‘linadi.'),
    },
    {
      key: 'em-glove-pair', kind: 'glove', level: 2, glove: by({ w: [1, 0.5], b: 0.5, C: [[1, 1], [0.5, -1]], B: [0, 0.5], X: [100, 6.25], xmax: 100, eta: 0.05, steps: 1 }, { words: ws('лёд холодный пар') }, { words: ws('ice cold steam') }, { words: ws('muz sovuq bug‘') }),
      title: t3('Частая и редкая пара', 'A frequent and a rare pair', 'Tez-tez va kam uchraydigan juftlik'),
      story: t3('Со словом «лёд» одна пара встречалась 100 раз, другая — 6,25 раза: GloVe считает далёких соседей с меньшим весом, поэтому счёт бывает дробным.', 'With the word “ice” one pair was met 100 times and the other 6.25 times: GloVe counts distant neighbours with a smaller weight, so a count can be fractional.', '«Muz» so‘zi bilan bir juftlik 100 marta, ikkinchisi 6,25 marta uchragan: GloVe uzoq qo‘shnilarni kichikroq vazn bilan sanaydi, shuning uchun son kasr bo‘lishi mumkin.'),
      idea: t3('Вес $f(X)$ решает, насколько ошибка пары двигает векторы.', 'The weight $f(X)$ decides how much the error of a pair moves the vectors.', '$f(X)$ vazn juftlik xatosi vektorlarni qanchalik siljitishini hal qiladi.'),
    },
    {
      key: 'em-glove-first', kind: 'glove', level: 1, glove: by({ w: [1, 1], b: 0, C: [[1, 0.5]], B: [0.5], X: [16], xmax: 81, eta: 0.1, steps: 0 }, { words: ws('море волна') }, { words: ws('sea wave') }, { words: ws('dengiz to‘lqin') }),
      title: t3('Одна пара GloVe', 'One GloVe pair', 'GloVe ning bitta juftligi'),
      story: t3('Слова встретились рядом 16 раз. Насколько модель ошибается и куда сдвинутся векторы?', 'The words were met side by side 16 times. How wrong is the model and where will the vectors move?', 'So‘zlar yonma-yon 16 marta uchragan. Model qanchalik adashadi va vektorlar qayerga siljiydi?'),
      idea: t3('GloVe учит векторы угадывать логарифм числа соседств.', 'GloVe teaches the vectors to guess the logarithm of the count.', 'GloVe vektorlarga qo‘shniliklar soni logarifmini topishni o‘rgatadi.'),
    },
    {
      key: 'em-pos-sin2', kind: 'pos', level: 1, pos: { mode: 'sin', d: 2, base: 100, pos: [1, 3], e: [0.5, -0.5] },
      title: t3('Позиции на окружности', 'Positions on a circle', 'Aylanadagi pozitsiyalar'),
      story: t3('При $d = 2$ вектор позиции — точка на единичной окружности: каждое следующее место поворачивает её на один радиан.', 'For $d = 2$ a position vector is a point on the unit circle: every next place turns it by one radian.', '$d = 2$ da pozitsiya vektori — birlik aylanadagi nuqta: har bir keyingi o‘rin uni bir radianga buradi.'),
      idea: t3('Произведение двух позиций зависит только от расстояния между ними.', 'The product of two positions depends only on the distance between them.', 'Ikki pozitsiya ko‘paytmasi faqat ular orasidagi masofaga bog‘liq.'),
    },
    {
      key: 'em-pos-rope2', kind: 'pos', level: 2, pos: { mode: 'rope', d: 2, base: 100, pos: [2, 5], q: [1, 0], k: [0.5, 1] },
      title: t3('Повернуть вместо прибавить', 'Rotate instead of adding', 'Qo‘shish o‘rniga burish'),
      story: t3('RoPE не меняет эмбеддинг слова — он поворачивает запрос и ключ внимания.', 'RoPE does not change the word embedding — it rotates the query and the key of attention.', 'RoPE so‘z embeddingini o‘zgartirmaydi — u diqqatning so‘rovi va kalitini buradi.'),
      idea: t3('После поворота в оценке остаётся только расстояние между словами.', 'After the rotation only the distance between the words stays in the score.', 'Burishdan keyin bahoda faqat so‘zlar orasidagi masofa qoladi.'),
    },
    {
      key: 'em-pos-sin4', kind: 'pos', level: 3, pos: { mode: 'sin', d: 4, base: 100, pos: [2, 6], e: [0.5, 0, -0.5, 1] },
      title: t3('Быстрая и медленная стрелки', 'The fast and the slow hand', 'Tez va sekin mil'),
      story: t3('Две частоты: 1 и 0,1. Первая пара координат меняется от места к месту резко, вторая — плавно.', 'Two frequencies: 1 and 0.1. The first pair of coordinates changes sharply from place to place, the second one smoothly.', 'Ikki chastota: 1 va 0,1. Birinchi koordinatalar juftligi o‘rindan o‘ringa keskin, ikkinchisi silliq o‘zgaradi.'),
      idea: t3('Разные частоты вместе отличают и близкие, и далёкие места.', 'Different frequencies together tell both close and distant places apart.', 'Turli chastotalar birga yaqin o‘rinlarni ham, uzoqlarni ham ajratadi.'),
    },
    {
      key: 'em-pos-rope4', kind: 'pos', level: 3, pos: { mode: 'rope', d: 4, base: 100, pos: [1, 4], q: [1, 0.5, 0, 1], k: [0.5, -0.5, 1, 1] },
      title: t3('RoPE с двумя частотами', 'RoPE with two frequencies', 'Ikki chastotali RoPE'),
      story: t3('Запрос стоит на месте 1, ключ — на месте 4. У каждой пары координат своя скорость поворота.', 'The query stands at the place 1, the key — at the place 4. Every pair of coordinates has its own rotation speed.', 'So‘rov 1-o‘rinda, kalit 4-o‘rinda turadi. Har bir koordinatalar juftligining burilish tezligi o‘ziniki.'),
      idea: t3('Поворот не меняет длины векторов, только их взаимный угол.', 'A rotation does not change the lengths, only the angle between the vectors.', 'Burish vektorlar uzunligini o‘zgartirmaydi, faqat ular orasidagi burchakni.'),
    },
    {
      key: 'em-sent-mean', kind: 'sent', level: 1, sent: by({ E: [[1, 0.5], [0.5, 1], [-1, 0.5], [0, -1]], texts: [[1, 2], [2, 0], [3, 4]], pool: 'mean', sim: 'cos' }, { words: ws('щенок пёс счёт банк') }, { words: ws('puppy dog bill bank') }, { words: ws('kuchukcha it hisob bank') }),
      title: t3('Поиск по смыслу', 'Search by meaning', 'Ma’no bo‘yicha qidiruv'),
      story: t3('Запрос из двух слов и два коротких текста. Один дополнен до длины 2 пустым местом PAD.', 'A query of two words and two short texts. One is filled up to the length 2 with an empty place PAD.', 'Ikki so‘zli so‘rov va ikki qisqa matn. Bittasi PAD bo‘sh joyi bilan 2 uzunlikka to‘ldirilgan.'),
      idea: t3('PAD в среднем не участвует — иначе вектор короткого текста сожмётся.', 'PAD takes no part in the mean — otherwise the vector of a short text would shrink.', 'PAD o‘rtachada qatnashmaydi — aks holda qisqa matn vektori siqiladi.'),
    },
    {
      key: 'em-sent-length', kind: 'sent', level: 2, sent: by({ E: [[1, 0.5], [0.5, 0.5], [2, 3], [1, 0], [-0.5, 1]], texts: [[1], [2, 4], [3], [5, 1]], pool: 'mean', sim: 'cos' }, { words: ws('погода дождь всё сегодня зонт') }, { words: ws('weather rain everything today umbrella') }, { words: ws('ob-havo yomg‘ir hammasi bugun soyabon') }),
      title: t3('Длинный вектор обманывает', 'A long vector misleads', 'Uzun vektor aldaydi'),
      story: t3('У одного текста вектор намного длиннее остальных. Выберет ли его косинус?', 'One text has a vector much longer than the others. Will the cosine choose it?', 'Bitta matn vektori boshqalardan ancha uzun. Kosinus uni tanlaydimi?'),
      idea: t3('Скалярное произведение растёт с длиной вектора, косинус — нет.', 'The dot product grows with the length of the vector, the cosine does not.', 'Skalyar ko‘paytma vektor uzunligi bilan o‘sadi, kosinus esa yo‘q.'),
    },
    {
      key: 'em-sent-cut', kind: 'sent', level: 3, sent: by({ E: [[1, 0.5, -1], [0.5, 1, 0.5], [-0.5, 1.5, 1], [0.8, -0.5, 0.5], [0, -1, 1]], texts: [[1, 2], [4, 1], [3, 2, 0], [5, 4, 0]], pool: 'max', sim: 'cos', cut: 2 }, { words: ws('поезд билет гость вокзал музыка') }, { words: ws('train ticket guest station music') }, { words: ws('poyezd chipta mehmon vokzal musiqa') }),
      title: t3('Matryoshka: хватит и двух чисел', 'Matryoshka: two numbers are enough', 'Matryoshka: ikki son ham yetadi'),
      story: t3('Векторы укорочены до двух первых координат, а тексты свёрнуты максимумом.', 'The vectors are shortened to the first two coordinates and the texts are folded with the maximum.', 'Vektorlar dastlabki ikki koordinatagacha qisqartirilgan, matnlar maksimum bilan yig‘ilgan.'),
      idea: t3('Если модель обучена так, что главное — в начале вектора, его можно обрезать и сэкономить память.', 'If the model is trained to keep the main things at the start of the vector, it can be cut to save memory.', 'Model asosiysini vektor boshida saqlashga o‘qitilgan bo‘lsa, uni qirqib xotirani tejash mumkin.'),
    },
    {
      key: 'em-nce-first', kind: 'contrast', level: 1, contrast: by({ a: [[1, 0], [0, 1]], b: [[1, 0.5], [0.5, 0.5]], tau: 0.5, norm: false, sym: false, eta: 0.5, steps: 0 }, { words: ['сбросить пароль', 'вернуть товар'], pos: ['забыл пароль', 'возврат денег'] }, { words: ['reset password', 'return goods'], pos: ['forgot password', 'money back'] }, { words: ['parolni tiklash', 'tovarni qaytarish'], pos: ['parolni unutdim', 'pulni qaytarish'] }),
      title: t3('Узнать свою пару', 'Recognise your pair', 'O‘z juftini tanish'),
      story: t3('Два запроса и два ответа. Ответ на чужой запрос служит отрицательным примером.', 'Two queries and two answers. The answer to the other query serves as a negative sample.', 'Ikki so‘rov va ikki javob. Begona so‘rov javobi manfiy misol bo‘ladi.'),
      idea: t3('Температура меньше единицы усиливает разницу между сходствами.', 'A temperature below one amplifies the difference between the similarities.', 'Birdan kichik harorat o‘xshashliklar farqini kuchaytiradi.'),
    },
    {
      key: 'em-nce-batch', kind: 'contrast', level: 2, contrast: by({ a: [[1, 0], [0, 1], [-1, 0.5]], b: [[1, 0.5], [0.5, 1], [-0.5, 1]], tau: 1, norm: false, sym: false, eta: 0.5, steps: 1 }, { words: ws('яблоко груша гайка'), pos: ws('фрукт дюшес болт') }, { words: ws('apple pear nut'), pos: ws('fruit conference bolt') }, { words: ws('olma nok gayka'), pos: ws('meva nashvati bolt') }),
      title: t3('Пакет из трёх пар', 'A batch of three pairs', 'Uch juftlikli paket'),
      story: t3('Чем больше пакет, тем больше отрицательных примеров у каждого запроса: здесь их по два.', 'The larger the batch, the more negative samples every query has: here there are two for each.', 'Paket qancha katta bo‘lsa, har bir so‘rovning manfiy misollari shuncha ko‘p: bu yerda ikkitadan.'),
      idea: t3('Сильнее всего отталкивается чужая пара, похожая на запрос.', 'The strongest push goes to a stranger that looks like the query.', 'So‘rovga o‘xshash begona juft eng kuchli itariladi.'),
    },
    {
      key: 'em-nce-clip', kind: 'contrast', level: 3, contrast: by({ a: [[3, 4], [4, -3]], b: [[4, 3], [0, 2]], tau: 0.5, norm: true, sym: true, eta: 1, steps: 1 }, { words: ['фото кота', 'фото моря'], pos: ['«кот спит»', '«волны»'] }, { words: ['cat photo', 'sea photo'], pos: ['“a cat sleeps”', '“waves”'] }, { words: ['mushuk surati', 'dengiz surati'], pos: ['«mushuk uxlayapti»', '«to‘lqinlar»'] }),
      title: t3('Картинки и подписи: симметричные потери', 'Images and captions: a symmetric loss', 'Rasmlar va izohlar: simmetrik yo‘qotish'),
      story: t3('Векторы картинок и подписей приводят к длине 1, а потери считают в обе стороны — как в CLIP.', 'The vectors of images and captions are scaled to the length 1 and the loss is computed both ways, as in CLIP.', 'Rasmlar va izohlar vektorlari 1 uzunlikka keltiriladi, yo‘qotish esa ikki tomonga hisoblanadi — CLIP dagidek.'),
      idea: t3('Градиент через нормировку только поворачивает вектор.', 'A gradient through the normalisation only rotates the vector.', 'Normallash orqali gradiyent vektorni faqat buradi.'),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
