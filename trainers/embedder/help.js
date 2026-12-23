/* =====================================================================================
 * Тренажёр «Embedder»: справка каждого поля ответа и «что проверить» при неузнанной ошибке — на трёх языках.
 * Запись: rule — формула, exIn (строка или [ru, en, uz]) и ex — пример на своих числах, ru | en | uz — [название, что это,
 * [как считать], частая ошибка, что проверить]. Подключается после emb.js, до texts.js. TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const F = {
    /* ---------------- соседства и PPMI ---------------- */
    cnt: {
      rule: R`n_{a,c} = \#\{\text{пары } (i,j):\ t_i = a,\ t_j = c,\ 0 < |i-j| \le m\}`, ruleEn: R`n_{a,c} = \#\{\text{pairs } (i,j):\ t_i = a,\ t_j = c,\ 0 < |i-j| \le m\}`, ruleUz: R`n_{a,c} = \#\{(i,j)\ \text{juftliklar}:\ t_i = a,\ t_j = c,\ 0 < |i-j| \le m\}`,
      exIn: ['текст «а б в а», окно 1', 'the text “x y z x”, window 1', '«a b d a» matni, oyna 1'], ex: [R`n_{1,2} = 1`],
      ru: ['Сколько раз слова соседствуют', 'Сколько раз слово $c$ стоит в окне вокруг слова $a$ — и слева, и справа.', ['Найдите в тексте каждое место слова $a$.', 'От него отступите на $m$ слов влево и вправо.', 'Посчитайте, сколько раз там встретилось $c$.'], 'Считают обе стороны окна, а не только слова справа.', 'Пройдите по всем местам слова и посчитайте соседей с обеих сторон в пределах окна.'],
      en: ['How many times the words are neighbours', 'How many times the word $c$ stands in the window around the word $a$ — on the left and on the right.', ['Find every place of the word $a$ in the text.', 'Go $m$ words to the left and to the right of it.', 'Count how many times $c$ occurs there.'], 'Both sides of the window count, not only the words on the right.', 'Go through all places of the word and count the neighbours on both sides within the window.'],
      uz: ['So‘zlar necha marta qo‘shni bo‘ladi', '$c$ so‘zi $a$ so‘zi atrofidagi oynada necha marta turadi — chapda ham, o‘ngda ham.', ['Matnda $a$ so‘zining har bir joyini toping.', 'Undan $m$ so‘z chapga va o‘ngga yuring.', 'U yerda $c$ necha marta uchraganini sanang.'], 'Oynaning ikkala tomoni sanaladi, faqat o‘ngdagi so‘zlar emas.', 'So‘zning barcha joylarini ko‘rib, oyna ichida ikkala tomondagi qo‘shnilarni sanang.'],
    },
    marg: {
      rule: R`N_c = \sum_{a} n_{a,c}`, exIn: R`$n_{\cdot,c} = (2,\ 0,\ 3)$`, ex: [R`N_c = 2 + 0 + 3 = 5`],
      ru: ['Всего соседей у слова', 'Сколько всего пар «слово — сосед» приходится на слово $c$.', ['Обойдите все места слова $c$ в тексте.', 'Сложите число соседей в окне каждого места.'], 'Это не частота слова в тексте: у слова в середине текста соседей больше, чем у крайнего.', 'Сложите число соседей по всем местам этого слова; у края текста окно неполное.'],
      en: ['Neighbours of a word in total', 'How many “word — neighbour” pairs fall on the word $c$ in total.', ['Go through all places of the word $c$ in the text.', 'Add up the number of neighbours in the window of every place.'], 'This is not the frequency of the word: a word in the middle has more neighbours than one at the edge.', 'Add up the neighbours over all places of this word; the window is incomplete at the edges of the text.'],
      uz: ['So‘zning jami qo‘shnilari', '$c$ so‘ziga jami nechta «so‘z — qo‘shni» juftligi to‘g‘ri keladi.', ['Matnda $c$ so‘zining barcha joylarini ko‘rib chiqing.', 'Har bir joy oynasidagi qo‘shnilar sonini qo‘shing.'], 'Bu so‘zning matndagi chastotasi emas: o‘rtadagi so‘zning qo‘shnisi chetdagidan ko‘p.', 'Shu so‘zning barcha joylari bo‘yicha qo‘shnilarni qo‘shing; matn chetida oyna to‘liq emas.'],
    },
    total: {
      rule: R`D = \sum_c N_c`, exIn: R`$N = (3,\ 5,\ 2)$`, ex: [R`D = 3 + 5 + 2 = 10`],
      ru: ['Всего пар $D$', 'Сколько всего пар «слово — сосед» в тексте.', ['Сложите $N_c$ по всем словам словаря.'], 'Каждая соседняя пара посчитана дважды: от первого слова и от второго.', 'Это сумма всех $N_c$, а не длина текста.'],
      en: ['The total number of pairs $D$', 'How many “word — neighbour” pairs the text has.', ['Add $N_c$ over all words of the vocabulary.'], 'Every neighbouring pair is counted twice: from the first word and from the second.', 'It is the sum of all $N_c$, not the length of the text.'],
      uz: ['Jami juftliklar $D$', 'Matnda jami nechta «so‘z — qo‘shni» juftligi bor.', ['$N_c$ ni lug‘atning barcha so‘zlari bo‘yicha qo‘shing.'], 'Har bir qo‘shni juftlik ikki marta sanalgan: birinchi va ikkinchi so‘zdan.', 'Bu matn uzunligi emas, barcha $N_c$ lar yig‘indisi.'],
    },
    pmi: {
      rule: R`\mathrm{PMI}(a,c) = \ln\frac{n_{a,c}\,D}{N_a\,N_c}`, exIn: R`$n = 2,\ D = 20,\ N_a = 4,\ N_c = 5$`, ex: [R`\mathrm{PMI} = \ln\frac{2\cdot 20}{4\cdot 5} = \ln 2 = 0{,}6931`],
      ru: ['Поточечная взаимная информация (PMI)', 'Во сколько раз пара встречается чаще, чем если бы слова соседствовали случайно, — и логарифм этого отношения.', ['Умножьте $n_{a,c}$ на $D$.', 'Разделите на $N_a N_c$.', 'Возьмите натуральный логарифм.'], 'Логарифм натуральный; отрицательное значение означает «реже случайного».', 'Проверьте множитель $D$ в числителе и то, что взят $\\ln$ от всей дроби.'],
      en: ['Pointwise mutual information (PMI)', 'How many times more often the pair occurs than it would if the words were neighbours by chance, and the logarithm of this ratio.', ['Multiply $n_{a,c}$ by $D$.', 'Divide by $N_a N_c$.', 'Take the natural logarithm.'], 'The logarithm is natural; a negative value means “less often than by chance”.', 'Check the factor $D$ in the numerator and that $\\ln$ is taken of the whole fraction.'],
      uz: ['Nuqtaviy o‘zaro axborot (PMI)', 'Juftlik so‘zlar tasodifan qo‘shni bo‘lgandagidan necha marta ko‘p uchraydi — va shu nisbatning logarifmi.', ['$n_{a,c}$ ni $D$ ga ko‘paytiring.', '$N_a N_c$ ga bo‘ling.', 'Natural logarifmini oling.'], 'Logarifm natural; manfiy qiymat «tasodifdan kamroq» degani.', 'Suratdagi $D$ ko‘paytuvchini va $\\ln$ butun kasrdan olinganini tekshiring.'],
    },
    ppmi: {
      rule: R`\mathrm{PPMI} = \max(0,\ \mathrm{PMI})`, exIn: R`$\mathrm{PMI} = -0{,}4$`, ex: [R`\mathrm{PPMI} = 0`],
      ru: ['Положительная PMI (PPMI)', 'PMI, у которой отрицательные значения заменены нулём.', ['Если PMI больше нуля — оставьте её.', 'Если меньше — запишите 0.'], 'Ноль ставят и там, где слова не соседствовали ни разу.', 'Отрицательная PMI превращается в 0, положительная не меняется.'],
      en: ['Positive PMI (PPMI)', 'PMI with negative values replaced by zero.', ['If PMI is above zero, keep it.', 'If it is below, write 0.'], 'Zero is also used where the words were never neighbours.', 'A negative PMI becomes 0, a positive one does not change.'],
      uz: ['Musbat PMI (PPMI)', 'Manfiy qiymatlari nol bilan almashtirilgan PMI.', ['PMI noldan katta bo‘lsa — qoldiring.', 'Kichik bo‘lsa — 0 yozing.'], 'So‘zlar biror marta ham qo‘shni bo‘lmagan joyga ham nol qo‘yiladi.', 'Manfiy PMI 0 ga aylanadi, musbati o‘zgarmaydi.'],
    },
    vlen: {
      rule: R`\|x\| = \sqrt{x_1^2 + x_2^2 + \dots}`, exIn: R`$x = (3;\ 4)$`, ex: [R`\|x\| = \sqrt{9 + 16} = 5`],
      ru: ['Длина вектора', 'Евклидова длина: корень из суммы квадратов координат.', ['Возведите координаты в квадрат и сложите.', 'Извлеките корень.'], 'Без корня получается квадрат длины.', 'Сложите квадраты всех координат и не забудьте корень.'],
      en: ['The length of a vector', 'The Euclidean length: the root of the sum of squared coordinates.', ['Square the coordinates and add them.', 'Take the root.'], 'Without the root you get the squared length.', 'Add the squares of all coordinates and do not forget the root.'],
      uz: ['Vektor uzunligi', 'Yevklid uzunligi: koordinatalar kvadratlari yig‘indisidan ildiz.', ['Koordinatalarni kvadratga oshirib qo‘shing.', 'Ildiz chiqaring.'], 'Ildizsiz uzunlik kvadrati chiqadi.', 'Barcha koordinatalar kvadratlarini qo‘shing va ildizni unutmang.'],
    },
    vdot: {
      rule: R`x\cdot y = \sum_i x_i\,y_i`, exIn: R`$x = (1;\ 2),\ y = (3;\ -1)$`, ex: [R`x\cdot y = 1\cdot 3 + 2\cdot(-1) = 1`],
      ru: ['Скалярное произведение', 'Сумма произведений одноимённых координат.', ['Перемножьте первые координаты, вторые и так далее.', 'Сложите произведения с их знаками.'], 'Произведение растёт и от сходства направлений, и от длины векторов.', 'Перемножьте координаты с одинаковыми номерами и сложите.'],
      en: ['The dot product', 'The sum of products of the matching coordinates.', ['Multiply the first coordinates, the second ones and so on.', 'Add the products with their signs.'], 'The product grows both with the similarity of directions and with the lengths.', 'Multiply the coordinates with equal numbers and add.'],
      uz: ['Skalyar ko‘paytma', 'Mos koordinatalar ko‘paytmalari yig‘indisi.', ['Birinchi koordinatalarni, ikkinchilarini va hokazo ko‘paytiring.', 'Ko‘paytmalarni ishoralari bilan qo‘shing.'], 'Ko‘paytma yo‘nalishlar o‘xshashligidan ham, uzunliklardan ham o‘sadi.', 'Bir xil raqamli koordinatalarni ko‘paytirib qo‘shing.'],
    },
    cos: {
      rule: R`\cos(x,y) = \frac{x\cdot y}{\|x\|\,\|y\|}`, exIn: R`$x\cdot y = 6,\ \|x\| = 3,\ \|y\| = 4$`, ex: [R`\cos = \frac{6}{3\cdot 4} = 0{,}5`],
      ru: ['Косинусное сходство', 'Косинус угла между векторами: 1 — одно направление, 0 — под прямым углом, −1 — противоположны.', ['Возьмите скалярное произведение.', 'Разделите на произведение длин.'], 'Делят на обе длины; ответ всегда от −1 до 1.', 'Проверьте, что разделили на обе длины и что длины — с корнем.'],
      en: ['Cosine similarity', 'The cosine of the angle between the vectors: 1 — the same direction, 0 — a right angle, −1 — opposite.', ['Take the dot product.', 'Divide by the product of the lengths.'], 'Divide by both lengths; the answer is always between −1 and 1.', 'Check that you divided by both lengths and that the lengths have the root.'],
      uz: ['Kosinus o‘xshashligi', 'Vektorlar orasidagi burchak kosinusi: 1 — bir yo‘nalish, 0 — to‘g‘ri burchak, −1 — qarama-qarshi.', ['Skalyar ko‘paytmani oling.', 'Uzunliklar ko‘paytmasiga bo‘ling.'], 'Ikkala uzunlikka bo‘linadi; javob doim −1 dan 1 gacha.', 'Ikkala uzunlikka bo‘lganingizni va uzunliklarda ildiz borligini tekshiring.'],
    },
    /* ---------------- слой эмбеддингов, вероятности, потери ---------------- */
    erow: {
      rule: R`e_t = E_{\mathrm{id}_t}`, exIn: R`$\mathrm{id} = (3;\ 1),\ E_3 = (0{,}4;\ -1)$`, ex: [R`e_1 = E_3 = (0{,}4;\ -1)`],
      ru: ['Строка таблицы эмбеддингов', 'Вектор токена на месте $t$: строка таблицы $E$ с номером этого токена.', ['Посмотрите номер токена на месте $t$.', 'Перепишите строку $E$ с этим номером.'], 'Берут строку по номеру токена, а не по месту в тексте.', 'Номер строки — это номер токена, номер числа в строке — вторая цифра индекса.'],
      en: ['A row of the embedding table', 'The vector of the token at place $t$: the row of the table $E$ with the id of this token.', ['Look at the token id at place $t$.', 'Copy the row of $E$ with this number.'], 'The row is chosen by the token id, not by the place in the text.', 'The row number is the token id, the position in the row is the second digit of the index.'],
      uz: ['Embeddinglar jadvali satri', '$t$-o‘rindagi token vektori: $E$ jadvalining shu token raqamidagi satri.', ['$t$-o‘rindagi token raqamiga qarang.', '$E$ ning shu raqamli satrini ko‘chiring.'], 'Satr matndagi o‘rin emas, token raqami bo‘yicha olinadi.', 'Satr raqami — token raqami, satrdagi son raqami — indeksning ikkinchi raqami.'],
    },
    mean: {
      rule: R`h_i = \frac{1}{T}\sum_{t=1}^{T} e_{t,i}`, exIn: R`$e_{1,1} = 1,\ e_{2,1} = 0{,}4$`, ex: [R`h_1 = \frac{1 + 0{,}4}{2} = 0{,}7`],
      ru: ['Среднее векторов', 'Одна координата среднего вектора: сумма этой координаты по всем словам, делённая на их число.', ['Сложите координату $i$ всех векторов.', 'Разделите на число векторов; повтор слова считается столько раз, сколько встретился.'], 'Без деления получается сумма: она растёт с длиной текста.', 'Сложите одну и ту же координату всех векторов и разделите на их число.'],
      en: ['The mean of the vectors', 'One coordinate of the mean vector: the sum of this coordinate over all words divided by their number.', ['Add the coordinate $i$ of all vectors.', 'Divide by the number of vectors; a repeated word counts as many times as it occurs.'], 'Without the division you get a sum that grows with the text length.', 'Add the same coordinate of all vectors and divide by their number.'],
      uz: ['Vektorlar o‘rtachasi', 'O‘rtacha vektorning bitta koordinatasi: shu koordinataning barcha so‘zlar bo‘yicha yig‘indisi, so‘zlar soniga bo‘lingan.', ['Barcha vektorlarning $i$-koordinatasini qo‘shing.', 'Vektorlar soniga bo‘ling; takrorlangan so‘z necha marta uchrasa, shuncha sanaladi.'], 'Bo‘lmasangiz, matn uzunligi bilan o‘sadigan yig‘indi chiqadi.', 'Barcha vektorlarning bir xil koordinatasini qo‘shib, ularning soniga bo‘ling.'],
    },
    logit: {
      rule: R`o_c = \sum_i h_i\,W_{i,c} + b_c`, exIn: R`$h = (1;\ 2),\ W_{\cdot,1} = (0{,}5;\ 1),\ b_1 = -1$`, ex: [R`o_1 = 1\cdot 0{,}5 + 2\cdot 1 + (-1) = 1{,}5`],
      ru: ['Выход классификатора до softmax', 'Насколько вектор текста похож на столбец весов класса, плюс сдвиг.', ['Умножьте координаты $h$ на столбец $c$ матрицы $W$.', 'Сложите и прибавьте $b_c$.'], 'Берут столбец класса $c$ и не забывают сдвиг.', 'Столбец $W$ с номером класса, сумма произведений, затем сдвиг.'],
      en: ['The classifier output before softmax', 'How similar the text vector is to the weight column of the class, plus the bias.', ['Multiply the coordinates of $h$ by the column $c$ of the matrix $W$.', 'Add and then add $b_c$.'], 'Take the column of the class $c$ and do not forget the bias.', 'The column of $W$ with the class number, the sum of products, then the bias.'],
      uz: ['Klassifikatorning softmax gacha chiqishi', 'Matn vektori sinf og‘irliklari ustuniga qanchalik o‘xshash, ustiga siljish.', ['$h$ koordinatalarini $W$ matritsaning $c$-ustuniga ko‘paytiring.', 'Qo‘shing va $b_c$ ni qo‘shing.'], '$c$ sinf ustuni olinadi, siljish unutilmaydi.', '$W$ ning sinf raqamidagi ustuni, ko‘paytmalar yig‘indisi, keyin siljish.'],
    },
    score: {
      rule: R`s_j = \sum_i v_i\,u_{j,i}`, exIn: R`$v = (1;\ 2),\ u_1 = (0{,}5;\ -1)$`, ex: [R`s_1 = 1\cdot 0{,}5 + 2\cdot(-1) = -1{,}5`],
      ru: ['Оценка пары слов', 'Скалярное произведение входного вектора ($v$ или среднего $h$) и выходного вектора слова $j$.', ['Перемножьте координаты с одинаковыми номерами.', 'Сложите.'], 'У каждого слова два вектора: здесь входной умножают на выходной.', 'Проверьте строку: нужен вектор $u$ именно слова $j$.'],
      en: ['The score of a word pair', 'The dot product of the input vector ($v$ or the mean $h$) and the output vector of the word $j$.', ['Multiply the coordinates with equal numbers.', 'Add.'], 'Every word has two vectors: here the input one is multiplied by the output one.', 'Check the row: the vector $u$ of exactly the word $j$ is needed.'],
      uz: ['So‘zlar juftligi bahosi', 'Kirish vektori ($v$ yoki o‘rtacha $h$) va $j$ so‘zning chiqish vektori skalyar ko‘paytmasi.', ['Bir xil raqamli koordinatalarni ko‘paytiring.', 'Qo‘shing.'], 'Har bir so‘zning ikkita vektori bor: bu yerda kirish vektori chiqish vektoriga ko‘paytiriladi.', 'Satrni tekshiring: aynan $j$ so‘zning $u$ vektori kerak.'],
    },
    sig: {
      rule: R`p = \sigma(s) = \frac{1}{1 + e^{-s}}`, exIn: '$s = 0$', ex: [R`p = \frac{1}{1 + 1} = 0{,}5`],
      ru: ['Вероятность через сигмоиду', 'Вероятность ответа «да»: пара настоящая (или текст относится к классу).', ['Посчитайте $e^{-s}$.', 'Прибавьте 1 и разделите единицу на результат.'], R`Ответ — от 0 до 1; при $s > 0$ он больше 0,5.`, R`Проверьте знак в показателе: $e^{-s}$, а не $e^{s}$.`],
      en: ['The probability through the sigmoid', 'The probability of “yes”: the pair is real (or the text belongs to the class).', ['Compute $e^{-s}$.', 'Add 1 and divide one by the result.'], R`The answer is between 0 and 1; for $s > 0$ it is above 0.5.`, R`Check the sign in the exponent: $e^{-s}$, not $e^{s}$.`],
      uz: ['Sigmoida orqali ehtimollik', '«Ha» ehtimolligi: juftlik haqiqiy (yoki matn sinfga tegishli).', ['$e^{-s}$ ni hisoblang.', '1 qo‘shing va birni natijaga bo‘ling.'], R`Javob 0 dan 1 gacha; $s > 0$ bo‘lsa, 0,5 dan katta.`, R`Ko‘rsatkichdagi ishorani tekshiring: $e^{s}$ emas, $e^{-s}$.`],
    },
    soft: {
      rule: R`p_j = \frac{e^{s_j}}{\sum_k e^{s_k}}`, exIn: R`$s = (0;\ \ln 3)$`, ex: [R`p_1 = \frac{1}{1 + 3} = 0{,}25`],
      ru: ['Вероятность softmax', 'Доля экспоненты этой оценки в сумме экспонент всех оценок строки.', ['Посчитайте экспоненты всех оценок.', 'Разделите нужную на их сумму.'], 'В знаменателе — все оценки, включая свою; сумма вероятностей равна 1.', 'Проверьте, что в сумму вошли все оценки этой строки.'],
      en: ['A softmax probability', 'The share of the exponential of this score in the sum of the exponentials of all scores in the row.', ['Compute the exponentials of all scores.', 'Divide the needed one by their sum.'], 'The denominator has all scores, including its own; the probabilities add up to 1.', 'Check that all scores of this row are in the sum.'],
      uz: ['Softmax ehtimolligi', 'Shu baho eksponentasining satrdagi barcha baholar eksponentalari yig‘indisidagi ulushi.', ['Barcha baholar eksponentalarini hisoblang.', 'Keraklisini ularning yig‘indisiga bo‘ling.'], 'Maxrajda barcha baholar, o‘ziniki ham; ehtimolliklar yig‘indisi 1.', 'Yig‘indiga shu satrning barcha baholari kirganini tekshiring.'],
    },
    softc: {
      rule: R`q_{i,j} = \frac{e^{s_{i,j}}}{\sum_k e^{s_{k,j}}}`, exIn: R`$s_{1,1} = 0,\ s_{2,1} = \ln 3$`, ex: [R`q_{1,1} = \frac{1}{1 + 3} = 0{,}25`],
      ru: ['Softmax по столбцу', 'То же в обратную сторону: для пары $j$ выбирается запрос $i$.', ['Возьмите столбец $j$ матрицы оценок.', 'Экспонента своей оценки — на сумму экспонент столбца.'], 'Складывают по столбцу, а не по строке.', 'Знаменатель — экспоненты одного столбца.'],
      en: ['Softmax over a column', 'The same in the other direction: for the pair $j$ a query $i$ is chosen.', ['Take the column $j$ of the score matrix.', 'The exponential of its own score over the sum of the exponentials of the column.'], 'The sum goes over the column, not over the row.', 'The denominator is the exponentials of one column.'],
      uz: ['Ustun bo‘yicha softmax', 'Xuddi shu, teskari tomonga: $j$ juft uchun $i$ so‘rov tanlanadi.', ['Baholar matritsasining $j$-ustunini oling.', 'O‘z bahosi eksponentasi — ustun eksponentalari yig‘indisiga.'], 'Yig‘indi satr emas, ustun bo‘yicha.', 'Maxraj — bitta ustun eksponentalari.'],
    },
    loss: {
      rule: R`L = -\ln p_{y}`, exIn: R`$p_y = 0{,}5$`, ex: [R`L = -\ln 0{,}5 = 0{,}6931`],
      ru: ['Потери: перекрёстная энтропия', 'Штраф за малую вероятность верного ответа.', ['Возьмите вероятность верного ответа.', 'Посчитайте её натуральный логарифм и поменяйте знак.'], R`При ответе «нет» ($y = 0$) у сигмоиды берут $1 - p$.`, 'Нужна вероятность именно верного ответа; потери всегда больше нуля.'],
      en: ['The loss: cross-entropy', 'A penalty for a small probability of the right answer.', ['Take the probability of the right answer.', 'Compute its natural logarithm and change the sign.'], R`With the answer “no” ($y = 0$) the sigmoid uses $1 - p$.`, 'The probability of exactly the right answer is needed; the loss is always above zero.'],
      uz: ['Yo‘qotish: kross-entropiya', 'To‘g‘ri javob ehtimolligi kichikligi uchun jarima.', ['To‘g‘ri javob ehtimolligini oling.', 'Natural logarifmini hisoblab, ishorasini almashtiring.'], R`«Yo‘q» javobida ($y = 0$) sigmoida uchun $1 - p$ olinadi.`, 'Aynan to‘g‘ri javob ehtimolligi kerak; yo‘qotish doim noldan katta.'],
    },
    nsl: {
      rule: R`L = -\ln p_1 - \sum_{j \ge 2}\ln(1 - p_j)`, exIn: R`$p_1 = 0{,}5,\ p_2 = 0{,}2$`, ex: [R`L = -\ln 0{,}5 - \ln 0{,}8 = 0{,}9163`],
      ru: ['Потери с отрицательными примерами', 'Настоящая пара должна получить вероятность около 1, шумовые — около 0.', [R`Для настоящего соседа — $-\ln p_1$.`, R`Для каждого шумового слова — $-\ln(1 - p_j)$.`, 'Сложите.'], R`Для шума берут $1 - p$, а не $p$.`, R`Первое слагаемое — с $p_1$, все остальные — с $1 - p_j$.`],
      en: ['The loss with negative samples', 'The real pair must get a probability near 1, the noise pairs — near 0.', [R`For the real neighbour — $-\ln p_1$.`, R`For every noise word — $-\ln(1 - p_j)$.`, 'Add them up.'], R`For the noise use $1 - p$, not $p$.`, R`The first term has $p_1$, all the others have $1 - p_j$.`],
      uz: ['Manfiy misollar bilan yo‘qotish', 'Haqiqiy juftlik 1 ga yaqin, shovqin juftliklari 0 ga yaqin ehtimollik olishi kerak.', [R`Haqiqiy qo‘shni uchun — $-\ln p_1$.`, R`Har bir shovqin so‘z uchun — $-\ln(1 - p_j)$.`, 'Qo‘shing.'], R`Shovqin uchun $p$ emas, $1 - p$ olinadi.`, R`Birinchi qo‘shiluvchi $p_1$ bilan, qolganlari $1 - p_j$ bilan.`],
    },
    delta: {
      rule: R`\delta_j = \frac{\partial L}{\partial s_j} = p_j - y_j`, exIn: R`$p = 0{,}7,\ y = 1$`, ex: [R`\delta = 0{,}7 - 1 = -0{,}3`],
      ru: ['Ошибка оценки $\\delta$', 'Производная потерь по оценке: вероятность минус верный ответ (1 — для верного, 0 — для остальных).', ['Возьмите вероятность.', 'Вычтите 1, если это верный ответ, иначе 0.'], 'У верного ответа ошибка отрицательна: оценку нужно увеличить.', 'Проверьте, какой ответ верный: 1 вычитают только у него.'],
      en: ['The error of the score $\\delta$', 'The derivative of the loss with respect to the score: the probability minus the right answer (1 for the right one, 0 for the others).', ['Take the probability.', 'Subtract 1 if this is the right answer, otherwise 0.'], 'The error of the right answer is negative: its score must grow.', 'Check which answer is right: 1 is subtracted only there.'],
      uz: ['Baho xatosi $\\delta$', 'Yo‘qotishning baho bo‘yicha hosilasi: ehtimollik minus to‘g‘ri javob (to‘g‘risi uchun 1, qolganlari uchun 0).', ['Ehtimollikni oling.', 'To‘g‘ri javob bo‘lsa 1 ni, aks holda 0 ni ayiring.'], 'To‘g‘ri javob xatosi manfiy: bahosini oshirish kerak.', 'Qaysi javob to‘g‘riligini tekshiring: 1 faqat undan ayiriladi.'],
    },
    gdx: {
      rule: R`\frac{\partial L}{\partial u_{j,i}} = \delta_j\,v_i`, exIn: R`$\delta_1 = -0{,}3,\ v_1 = 2$`, ex: [R`\frac{\partial L}{\partial u_{1,1}} = -0{,}3\cdot 2 = -0{,}6`],
      ru: ['Градиент выходного вектора', 'Ошибка оценки, умноженная на входное число, которое этот параметр умножал.', ['Найдите ошибку $\\delta$ своей оценки.', 'Умножьте на координату входного вектора с тем же номером.'], 'Умножают на чужой вектор, а не на сам параметр.', 'Производная произведения по одному множителю — это второй множитель.'],
      en: ['The gradient of the output vector', 'The error of the score times the input number this parameter was multiplied by.', ['Find the error $\\delta$ of its score.', 'Multiply by the coordinate of the input vector with the same number.'], 'Multiply by the other vector, not by the parameter itself.', 'The derivative of a product with respect to one factor is the other factor.'],
      uz: ['Chiqish vektori gradiyenti', 'Baho xatosi, shu parametr ko‘paytirilgan kirish soniga ko‘paytirilgan.', ['O‘z bahosining $\\delta$ xatosini toping.', 'Kirish vektorining shu raqamli koordinatasiga ko‘paytiring.'], 'Parametrning o‘ziga emas, boshqa vektorga ko‘paytiriladi.', 'Ko‘paytmaning bitta ko‘paytuvchi bo‘yicha hosilasi — ikkinchi ko‘paytuvchi.'],
    },
    gb: {
      rule: R`\frac{\partial L}{\partial b} = \sum \delta`, exIn: R`$\delta = 0{,}4$`, ex: [R`\frac{\partial L}{\partial b} = 0{,}4`],
      ru: ['Градиент сдвига', 'Сдвиг прибавляется к оценке, поэтому получает её ошибку без множителя.', ['Возьмите ошибки всех оценок, в которые входит сдвиг.', 'Сложите их.'], 'Умножать на вход не нужно.', 'Производная оценки по сдвигу равна 1.'],
      en: ['The gradient of the bias', 'The bias is added to the score, so it gets its error without a factor.', ['Take the errors of all scores the bias enters.', 'Add them.'], 'There is nothing to multiply by.', 'The derivative of the score with respect to the bias is 1.'],
      uz: ['Siljish gradiyenti', 'Siljish bahoga qo‘shiladi, shuning uchun xatoni ko‘paytuvchisiz oladi.', ['Siljish kiradigan barcha baholar xatolarini oling.', 'Qo‘shing.'], 'Kirishga ko‘paytirish kerak emas.', 'Bahoning siljish bo‘yicha hosilasi 1 ga teng.'],
    },
    gvec: {
      rule: R`\frac{\partial L}{\partial v_i} = \sum_j \delta_j\,u_{j,i}`, exIn: R`$\delta = (-0{,}5;\ 0{,}2),\ u_{\cdot,1} = (1;\ 3)$`, ex: [R`\frac{\partial L}{\partial v_1} = -0{,}5\cdot 1 + 0{,}2\cdot 3 = 0{,}1`],
      ru: ['Градиент входного вектора', 'Вектор участвует во всех оценках, поэтому вклады всех ошибок складываются.', ['Умножьте ошибку каждой оценки на координату $i$ её выходного вектора.', 'Сложите по всем оценкам.'], 'Нельзя взять только верный ответ: остальные оценки тоже зависят от этого вектора.', 'Сложите вклады всех оценок, а не одной.'],
      en: ['The gradient of the input vector', 'The vector takes part in all scores, so the contributions of all errors are added.', ['Multiply the error of every score by the coordinate $i$ of its output vector.', 'Add over all scores.'], 'Taking only the right answer is wrong: the other scores depend on this vector too.', 'Add the contributions of all scores, not of one.'],
      uz: ['Kirish vektori gradiyenti', 'Vektor barcha baholarda qatnashadi, shuning uchun barcha xatolar hissasi qo‘shiladi.', ['Har bir baho xatosini uning chiqish vektorining $i$-koordinatasiga ko‘paytiring.', 'Barcha baholar bo‘yicha qo‘shing.'], 'Faqat to‘g‘ri javobni olish mumkin emas: boshqa baholar ham shu vektorga bog‘liq.', 'Bitta emas, barcha baholar hissasini qo‘shing.'],
    },
    gemb: {
      rule: R`\frac{\partial L}{\partial E_{r,i}} = \frac{k_r}{T}\,\frac{\partial L}{\partial h_i}`, exIn: R`$k_r = 2,\ T = 4,\ \frac{\partial L}{\partial h_1} = 0{,}6$`, ex: [R`\frac{\partial L}{\partial E_{r,1}} = \frac{2}{4}\cdot 0{,}6 = 0{,}3`],
      ru: ['Градиент строки таблицы', 'Строка получает градиент от каждого места, где стоит её токен; $k_r$ — сколько раз токен встретился.', ['Возьмите градиент среднего.', 'Разделите на число токенов $T$.', 'Умножьте на число повторов токена.'], 'Повтор токена — это несколько путей к одной строке: вклады складываются.', 'Проверьте деление на $T$ и число повторов этого токена.'],
      en: ['The gradient of a table row', 'The row gets a gradient from every place where its token stands; $k_r$ is how many times the token occurs.', ['Take the gradient of the mean.', 'Divide by the number of tokens $T$.', 'Multiply by the number of repetitions of the token.'], 'A repeated token means several paths to one row: the contributions are added.', 'Check the division by $T$ and the number of repetitions of this token.'],
      uz: ['Jadval satri gradiyenti', 'Satr o‘z tokeni turgan har bir o‘rindan gradiyent oladi; $k_r$ — token necha marta uchragani.', ['O‘rtacha gradiyentini oling.', 'Tokenlar soni $T$ ga bo‘ling.', 'Token takrorlari soniga ko‘paytiring.'], 'Tokenning takrori — bitta satrga bir necha yo‘l: hissalar qo‘shiladi.', '$T$ ga bo‘lishni va shu token takrorlari sonini tekshiring.'],
    },
    zrow: {
      rule: R`n_0 = V - |\{\mathrm{id}_1, \dots, \mathrm{id}_T\}|`, exIn: R`$V = 5,\ \mathrm{id} = (2;\ 3;\ 2)$`, ex: [R`n_0 = 5 - 2 = 3`],
      ru: ['Строки с нулевым градиентом', 'Сколько строк таблицы этот пример не трогает.', ['Выпишите разные токены примера.', 'Вычтите их число из размера словаря.'], 'Повторы считаются один раз.', 'Нужны токены, которых в примере нет.'],
      en: ['Rows with a zero gradient', 'How many rows of the table this example does not touch.', ['List the different tokens of the example.', 'Subtract their number from the vocabulary size.'], 'Repetitions count once.', 'Count the tokens that do not occur in the example.'],
      uz: ['Gradiyenti nol satrlar', 'Shu misol jadvalning nechta satriga tegmaydi.', ['Misoldagi turli tokenlarni yozing.', 'Ularning sonini lug‘at hajmidan ayiring.'], 'Takrorlar bir marta sanaladi.', 'Misolda uchramagan tokenlar kerak.'],
    },
    /* ---------------- шум, CBOW, GloVe ---------------- */
    pw: {
      rule: R`r_k = c_k^{3/4}`, exIn: '$c = 16$', ex: [R`r = 16^{3/4} = 8`],
      ru: ['Сглаженная частота', 'Частота в степени $3/4$: редкие слова получают больше шансов, частые — меньше.', ['Извлеките из частоты корень четвёртой степени.', 'Возведите в куб.'], 'Это степень, а не умножение на 0,75.', R`Проверьте: $16^{3/4} = 8$, а не 12.`],
      en: ['The smoothed frequency', 'The frequency to the power $3/4$: rare words get more chances, frequent ones — fewer.', ['Take the fourth root of the frequency.', 'Raise it to the third power.'], 'It is a power, not a multiplication by 0.75.', R`Check: $16^{3/4} = 8$, not 12.`],
      uz: ['Silliqlangan chastota', 'Chastota $3/4$ darajada: kam uchraydigan so‘zlar ko‘proq, ko‘p uchraydiganlari kamroq imkon oladi.', ['Chastotadan to‘rtinchi darajali ildiz oling.', 'Kubga oshiring.'], 'Bu 0,75 ga ko‘paytirish emas, daraja.', R`Tekshiring: $16^{3/4} = 8$, 12 emas.`],
    },
    noise: {
      rule: R`q_k = \frac{c_k^{3/4}}{\sum_j c_j^{3/4}}`, exIn: '$r = (8;\\ 1;\\ 1)$', ex: [R`q_1 = \frac{8}{8 + 1 + 1} = 0{,}8`],
      ru: ['Вероятность взять слово как шум', 'С такой вероятностью слово попадает в отрицательные примеры.', ['Возьмите сглаженные частоты всех слов.', 'Разделите нужную на их сумму.'], 'Доля обычных частот дала бы слишком много частых слов.', 'В дроби — степени $3/4$, а не сами частоты.'],
      en: ['The probability to take a word as noise', 'With this probability a word gets into the negative samples.', ['Take the smoothed frequencies of all words.', 'Divide the needed one by their sum.'], 'The share of the plain frequencies would give too many frequent words.', 'The fraction has the powers $3/4$, not the frequencies themselves.'],
      uz: ['So‘zni shovqin sifatida olish ehtimolligi', 'So‘z shu ehtimollik bilan manfiy misollarga tushadi.', ['Barcha so‘zlarning silliqlangan chastotalarini oling.', 'Keraklisini ularning yig‘indisiga bo‘ling.'], 'Oddiy chastotalar ulushi ko‘p uchraydigan so‘zlarni haddan ortiq berardi.', 'Kasrda chastotalarning o‘zi emas, $3/4$ darajalari turadi.'],
    },
    gshare: {
      rule: R`\frac{\partial L}{\partial c_{k,i}} = \frac{1}{C}\,\frac{\partial L}{\partial h_i}`, exIn: R`$C = 2,\ \frac{\partial L}{\partial h_1} = 0{,}8$`, ex: [R`\frac{\partial L}{\partial c_{1,1}} = 0{,}8 : 2 = 0{,}4`],
      ru: ['Доля соседа в градиенте', 'Среднее делит градиент поровну: каждый сосед получает одну и ту же долю.', ['Возьмите градиент среднего.', 'Разделите на число соседей.'], 'Без деления шаг был бы в $C$ раз больше.', 'У всех соседей градиент одинаковый.'],
      en: ['The share of a context word', 'The mean splits the gradient equally: every context word gets the same share.', ['Take the gradient of the mean.', 'Divide by the number of context words.'], 'Without the division the step would be $C$ times larger.', 'All context words have the same gradient.'],
      uz: ['Qo‘shnining gradiyentdagi ulushi', 'O‘rtacha gradiyentni teng bo‘ladi: har bir qo‘shni bir xil ulush oladi.', ['O‘rtacha gradiyentini oling.', 'Qo‘shnilar soniga bo‘ling.'], 'Bo‘lmasangiz, qadam $C$ marta katta bo‘lardi.', 'Barcha qo‘shnilarning gradiyenti bir xil.'],
    },
    lnx: {
      rule: R`\ell_j = \ln X_j`, exIn: '$X = 20$', ex: [R`\ell = \ln 20 = 2{,}9957`],
      ru: ['Логарифм счёта', 'К этому числу GloVe подгоняет оценку пары.', ['Возьмите натуральный логарифм числа соседств.'], 'Логарифм натуральный, не десятичный.', R`Это $\ln$, а не $\lg$.`],
      en: ['The logarithm of the count', 'GloVe fits the score of the pair to this number.', ['Take the natural logarithm of the co-occurrence count.'], 'The logarithm is natural, not decimal.', R`It is $\ln$, not $\lg$.`],
      uz: ['Son logarifmi', 'GloVe juftlik bahosini shu songa moslaydi.', ['Qo‘shnilik sonining natural logarifmini oling.'], 'Logarifm o‘nli emas, natural.', R`Bu $\lg$ emas, $\ln$.`],
    },
    fw: {
      rule: R`f(X) = \min\Bigl(1,\ \Bigl(\frac{X}{x_{\max}}\Bigr)^{3/4}\Bigr)`, exIn: R`$X = 1,\ x_{\max} = 16$`, ex: [R`f = \Bigl(\frac{1}{16}\Bigr)^{3/4} = 0{,}125`],
      ru: ['Вес пары $f(X)$', 'Насколько важна пара: редкие весят меньше, а вес частых не больше 1.', ['Разделите счёт на $x_{\\max}$.', 'Возведите в степень $3/4$.', 'Если получилось больше 1 — запишите 1.'], 'Потолок 1 не даёт самым частым парам захватить обучение.', R`Степень $3/4$ от отношения; при $X \ge x_{\max}$ вес равен 1.`],
      en: ['The weight of the pair $f(X)$', 'How important the pair is: rare ones weigh less, and the weight of frequent ones is at most 1.', ['Divide the count by $x_{\\max}$.', 'Raise to the power $3/4$.', 'If the result is above 1, write 1.'], 'The ceiling of 1 keeps the most frequent pairs from taking over the training.', R`The power $3/4$ of the ratio; for $X \ge x_{\max}$ the weight is 1.`],
      uz: ['Juftlik vazni $f(X)$', 'Juftlik qanchalik muhim: kam uchraydiganlari kamroq, ko‘p uchraydiganlari ko‘pi bilan 1 vaznga ega.', ['Sonni $x_{\\max}$ ga bo‘ling.', '$3/4$ darajaga oshiring.', '1 dan katta chiqsa — 1 yozing.'], '1 chegarasi eng ko‘p uchraydigan juftliklar o‘qitishni egallab olishiga yo‘l qo‘ymaydi.', R`Nisbatning $3/4$ darajasi; $X \ge x_{\max}$ bo‘lsa, vazn 1.`],
    },
    gsc: {
      rule: R`s_j = w\cdot\tilde w_j + b + \tilde b_j`, exIn: R`$w\cdot\tilde w = 1{,}5,\ b = 0{,}2,\ \tilde b = -0{,}1$`, ex: [R`s = 1{,}5 + 0{,}2 - 0{,}1 = 1{,}6`],
      ru: ['Предсказание GloVe', 'Скалярное произведение двух векторов и два сдвига: слова и соседа.', ['Посчитайте скалярное произведение.', 'Прибавьте оба сдвига.'], 'Сдвигов два: они поглощают частоту каждого слова.', 'Скалярное произведение плюс $b$ плюс $\\tilde b_j$.'],
      en: ['The GloVe prediction', 'The dot product of two vectors and two biases: of the word and of the context word.', ['Compute the dot product.', 'Add both biases.'], 'There are two biases: they absorb the frequency of each word.', 'The dot product plus $b$ plus $\\tilde b_j$.'],
      uz: ['GloVe bashorati', 'Ikki vektorning skalyar ko‘paytmasi va ikkita siljish: so‘zniki va qo‘shniniki.', ['Skalyar ko‘paytmani hisoblang.', 'Ikkala siljishni qo‘shing.'], 'Siljish ikkita: ular har bir so‘z chastotasini o‘ziga oladi.', 'Skalyar ko‘paytma plyus $b$ plyus $\\tilde b_j$.'],
    },
    gerr: {
      rule: R`e_j = s_j - \ln X_j`, exIn: R`$s = 1{,}6,\ \ln X = 2$`, ex: [R`e = 1{,}6 - 2 = -0{,}4`],
      ru: ['Ошибка предсказания', 'Насколько оценка отличается от логарифма счёта.', ['Из предсказания вычтите $\\ln X_j$.'], 'Из предсказания вычитают цель, а не наоборот.', 'Проверьте порядок и то, что взят логарифм.'],
      en: ['The prediction error', 'How much the score differs from the logarithm of the count.', ['Subtract $\\ln X_j$ from the prediction.'], 'The target is subtracted from the prediction, not the other way round.', 'Check the order and that the logarithm is taken.'],
      uz: ['Bashorat xatosi', 'Baho son logarifmidan qancha farq qiladi.', ['Bashoratdan $\\ln X_j$ ni ayiring.'], 'Bashoratdan maqsad ayiriladi, aksincha emas.', 'Tartibni va logarifm olinganini tekshiring.'],
    },
    gloss: {
      rule: R`L = \sum_j f_j\,e_j^2`, exIn: R`$f = (1;\ 0{,}5),\ e = (0{,}2;\ -2)$`, ex: [R`L = 1\cdot 0{,}04 + 0{,}5\cdot 4 = 2{,}04`],
      ru: ['Потери GloVe', 'Сумма квадратов ошибок, где у каждой пары свой вес.', ['Возведите ошибку в квадрат.', 'Умножьте на вес пары.', 'Сложите.'], R`Множителя $\tfrac12$ здесь нет — так записано в статье о GloVe.`, 'Квадрат ошибки, умноженный на вес, затем сумма.'],
      en: ['The GloVe loss', 'The sum of squared errors with a weight for every pair.', ['Square the error.', 'Multiply by the weight of the pair.', 'Add.'], R`There is no factor $\tfrac12$ here — this is how the GloVe paper writes it.`, 'The squared error times the weight, then the sum.'],
      uz: ['GloVe yo‘qotishi', 'Xatolar kvadratlari yig‘indisi, har bir juftlikning o‘z vazni bor.', ['Xatoni kvadratga oshiring.', 'Juftlik vazniga ko‘paytiring.', 'Qo‘shing.'], R`Bu yerda $\tfrac12$ ko‘paytuvchi yo‘q — GloVe maqolasida shunday yozilgan.`, 'Xato kvadrati vaznga ko‘paytiriladi, keyin yig‘indi.'],
    },
    gdel: {
      rule: R`\delta_j = \frac{\partial L}{\partial s_j} = 2\,f_j\,e_j`, exIn: R`$f = 0{,}5,\ e = -0{,}4$`, ex: [R`\delta = 2\cdot 0{,}5\cdot(-0{,}4) = -0{,}4`],
      ru: ['Ошибка оценки в GloVe', 'Производная $f e^2$ по предсказанию.', ['Удвойте ошибку.', 'Умножьте на вес пары.'], 'Производная квадрата даёт множитель 2.', 'Нужны множитель 2 и вес $f_j$.'],
      en: ['The error of the score in GloVe', 'The derivative of $f e^2$ with respect to the prediction.', ['Double the error.', 'Multiply by the weight of the pair.'], 'The derivative of the square gives the factor 2.', 'The factor 2 and the weight $f_j$ are both needed.'],
      uz: ['GloVe da baho xatosi', '$f e^2$ ning bashorat bo‘yicha hosilasi.', ['Xatoni ikkilang.', 'Juftlik vazniga ko‘paytiring.'], 'Kvadrat hosilasi 2 ko‘paytuvchini beradi.', '2 ko‘paytuvchi va $f_j$ vazn kerak.'],
    },
    /* ---------------- позиции ---------------- */
    omega: {
      rule: R`\omega_k = \frac{1}{B^{2(k-1)/d}}`, exIn: R`$B = 100,\ d = 4,\ k = 2$`, ex: [R`\omega_2 = \frac{1}{100^{2/4}} = 0{,}1`],
      ru: ['Частота пары координат', 'Скорость, с которой поворачивается пара координат номер $k$. Первая пара крутится быстрее всех.', ['Посчитайте показатель $2(k-1)/d$.', 'Возведите в него основание $B$.', 'Разделите единицу на результат.'], 'Номер пары — с нуля: у первой пары показатель 0 и частота 1.', 'Показатель — $2(k-1)/d$; частоты убывают.'],
      en: ['The frequency of a coordinate pair', 'The speed at which the coordinate pair number $k$ rotates. The first pair is the fastest.', ['Compute the exponent $2(k-1)/d$.', 'Raise the base $B$ to it.', 'Divide one by the result.'], 'Pairs are numbered from zero in the exponent: the first pair has the exponent 0 and the frequency 1.', 'The exponent is $2(k-1)/d$; the frequencies go down.'],
      uz: ['Koordinatalar juftligi chastotasi', '$k$-raqamli koordinatalar juftligi aylanish tezligi. Birinchi juftlik eng tez aylanadi.', ['$2(k-1)/d$ ko‘rsatkichni hisoblang.', '$B$ asosni shu darajaga oshiring.', 'Birni natijaga bo‘ling.'], 'Ko‘rsatkichda juftliklar noldan sanaladi: birinchisining ko‘rsatkichi 0, chastotasi 1.', 'Ko‘rsatkich — $2(k-1)/d$; chastotalar kamayib boradi.'],
    },
    angle: {
      rule: R`\theta_{m,k} = m\,\omega_k`, exIn: R`$m = 3,\ \omega_2 = 0{,}1$`, ex: [R`\theta = 3\cdot 0{,}1 = 0{,}3`],
      ru: ['Угол поворота', 'Угол пары $k$ на позиции $m$, в радианах.', ['Умножьте номер позиции на частоту.'], 'Позиции считают с нуля: у первого слова текста угол 0.', 'Позиция уже дана в условии — прибавлять 1 не нужно.'],
      en: ['The rotation angle', 'The angle of the pair $k$ at the position $m$, in radians.', ['Multiply the position number by the frequency.'], 'Positions start from zero: the first word of a text has the angle 0.', 'The position is given in the statement — do not add 1.'],
      uz: ['Burilish burchagi', '$m$ pozitsiyadagi $k$ juftlik burchagi, radianda.', ['Pozitsiya raqamini chastotaga ko‘paytiring.'], 'Pozitsiyalar noldan sanaladi: matnning birinchi so‘zi burchagi 0.', 'Pozitsiya shartda berilgan — 1 qo‘shish kerak emas.'],
    },
    pe: {
      rule: R`p_{m,2k-1} = \sin\theta_{m,k},\quad p_{m,2k} = \cos\theta_{m,k}`, exIn: R`$\theta = 0$`, ex: [R`(\sin 0;\ \cos 0) = (0;\ 1)`],
      ru: ['Координата позиции', 'Нечётные координаты — синусы, чётные — косинусы того же угла.', ['Возьмите угол своей пары.', 'Нечётный номер — синус, чётный — косинус.'], 'Угол — в радианах; калькулятор в градусах даст другое число.', 'Проверьте чётность номера координаты и радианы.'],
      en: ['A coordinate of the position', 'Odd coordinates are sines, even ones are cosines of the same angle.', ['Take the angle of its pair.', 'An odd number — sine, an even one — cosine.'], 'The angle is in radians; a calculator in degrees gives another number.', 'Check the parity of the coordinate number and the radians.'],
      uz: ['Pozitsiya koordinatasi', 'Toq koordinatalar — sinuslar, juftlari — shu burchak kosinuslari.', ['O‘z juftligi burchagini oling.', 'Toq raqam — sinus, juft raqam — kosinus.'], 'Burchak radianda; gradusdagi kalkulyator boshqa son beradi.', 'Koordinata raqamining toq-juftligini va radianlarni tekshiring.'],
    },
    addpe: {
      rule: R`x_i = e_i + p_{m,i}`, exIn: R`$e_1 = 0{,}5,\ p_{m,1} = 0{,}8$`, ex: [R`x_1 = 0{,}5 + 0{,}8 = 1{,}3`],
      ru: ['Эмбеддинг с позицией', 'Вектор слова плюс вектор его места.', ['Сложите координаты с одинаковыми номерами.'], 'Векторы складывают, а не умножают и не склеивают.', 'Берите вектор позиции $m$, а не $n$.'],
      en: ['The embedding with the position', 'The word vector plus the vector of its place.', ['Add the coordinates with equal numbers.'], 'The vectors are added, not multiplied or concatenated.', 'Use the vector of the position $m$, not $n$.'],
      uz: ['Pozitsiyali embedding', 'So‘z vektori plyus uning o‘rni vektori.', ['Bir xil raqamli koordinatalarni qo‘shing.'], 'Vektorlar ko‘paytirilmaydi va ulanmaydi, qo‘shiladi.', '$n$ emas, $m$ pozitsiya vektorini oling.'],
    },
    shift: {
      rule: R`p_m\cdot p_n = \sum_k \cos\bigl((n - m)\,\omega_k\bigr)`, exIn: R`$n - m = 0,\ d = 4$`, ex: [R`\cos 0 + \cos 0 = 2`],
      ru: ['Произведение по одному сдвигу', R`$\sin\alpha\sin\beta + \cos\alpha\cos\beta = \cos(\beta - \alpha)$, поэтому произведение зависит только от расстояния между позициями.`, ['Найдите разность позиций.', 'Умножьте её на каждую частоту и сложите косинусы.'], 'В аргументе — разность позиций, а не сумма.', 'Ответ должен совпасть с $p_m\\cdot p_n$ выше.'],
      en: ['The product from the shift alone', R`$\sin\alpha\sin\beta + \cos\alpha\cos\beta = \cos(\beta - \alpha)$, so the product depends only on the distance between the positions.`, ['Find the difference of the positions.', 'Multiply it by every frequency and add the cosines.'], 'The argument has the difference of positions, not the sum.', 'The answer must equal $p_m\\cdot p_n$ above.'],
      uz: ['Faqat siljish bo‘yicha ko‘paytma', R`$\sin\alpha\sin\beta + \cos\alpha\cos\beta = \cos(\beta - \alpha)$, shuning uchun ko‘paytma faqat pozitsiyalar orasidagi masofaga bog‘liq.`, ['Pozitsiyalar ayirmasini toping.', 'Uni har bir chastotaga ko‘paytirib, kosinuslarni qo‘shing.'], 'Argumentda yig‘indi emas, pozitsiyalar ayirmasi.', 'Javob yuqoridagi $p_m\\cdot p_n$ bilan bir xil chiqishi kerak.'],
    },
    rot: {
      rule: R`\begin{aligned}q'_1 &= q_1\cos\theta - q_2\sin\theta\\ q'_2 &= q_1\sin\theta + q_2\cos\theta\end{aligned}`, exIn: R`$q = (1;\ 0),\ \theta = \tfrac{\pi}{2}$`, ex: [R`q' = (0;\ 1)`],
      ru: ['Повёрнутая координата', 'Пара координат поворачивается на угол своей позиции против часовой стрелки.', ['Возьмите пару координат и её угол.', 'Первая: $\\cos$ минус $\\sin$; вторая: $\\sin$ плюс $\\cos$.'], 'Поворот не меняет длину пары — это удобная проверка.', 'Проверьте знак перед синусом: минус — у первой координаты пары.'],
      en: ['A rotated coordinate', 'A pair of coordinates is rotated by the angle of its position counter-clockwise.', ['Take the pair of coordinates and its angle.', 'The first one: $\\cos$ minus $\\sin$; the second one: $\\sin$ plus $\\cos$.'], 'A rotation does not change the length of the pair — a handy check.', 'Check the sign before the sine: the minus is in the first coordinate of the pair.'],
      uz: ['Burilgan koordinata', 'Koordinatalar juftligi o‘z pozitsiyasi burchagiga soat miliga qarshi buriladi.', ['Koordinatalar juftligini va uning burchagini oling.', 'Birinchisi: $\\cos$ minus $\\sin$; ikkinchisi: $\\sin$ plyus $\\cos$.'], 'Burish juftlik uzunligini o‘zgartirmaydi — qulay tekshiruv.', 'Sinus oldidagi ishorani tekshiring: minus juftlikning birinchi koordinatasida.'],
    },
    shiftr: {
      rule: R`q'\cdot k' = \sum_k (q\cdot k)\cos\varphi_k + (q_2k_1 - q_1k_2)\sin\varphi_k,\quad \varphi_k = (n-m)\,\omega_k`, exIn: R`$n = m$`, ex: [R`\varphi = 0 \Rightarrow q'\cdot k' = q\cdot k`],
      ru: ['Оценка по одному сдвигу', 'То же произведение без отдельных поворотов: в формуле остаётся только разность позиций.', ['Найдите угол разности $(n-m)\\,\\omega_k$.', 'В каждой паре координат сложите два слагаемых.', 'Сложите пары.'], 'Порядок в разности важен: позиция ключа минус позиция запроса.', 'Ответ должен совпасть с $q\'\\cdot k\'$ выше.'],
      en: ['The score from the shift alone', 'The same product without separate rotations: only the difference of positions stays in the formula.', ['Find the angle of the difference $(n-m)\\,\\omega_k$.', 'Add two terms in every pair of coordinates.', 'Add the pairs.'], 'The order in the difference matters: the key position minus the query position.', 'The answer must equal $q\'\\cdot k\'$ above.'],
      uz: ['Faqat siljish bo‘yicha baho', 'Alohida burishlarsiz o‘sha ko‘paytma: formulada faqat pozitsiyalar ayirmasi qoladi.', ['Ayirma burchagini toping: $(n-m)\\,\\omega_k$.', 'Har bir koordinatalar juftligida ikki qo‘shiluvchini qo‘shing.', 'Juftliklarni qo‘shing.'], 'Ayirmadagi tartib muhim: kalit pozitsiyasi minus so‘rov pozitsiyasi.', 'Javob yuqoridagi $q\'\\cdot k\'$ bilan bir xil chiqishi kerak.'],
    },
    /* ---------------- тексты и InfoNCE ---------------- */
    pool: {
      rule: R`m_i = \frac{1}{L}\sum_{t \le L} E_{\mathrm{id}_t,i}`, exIn: R`$E_{1,1} = 1,\ E_{2,1} = 0{,}4,\ \text{PAD}$`, ex: [R`m_1 = \frac{1 + 0{,}4}{2} = 0{,}7`],
      ru: ['Вектор текста: пулинг', 'Векторы токенов сворачивают в один: средним, первым токеном или максимумом по каждой координате.', ['Посмотрите в условии, какой пулинг выбран.', 'Пропустите PAD: это заполнитель, а не слово.', 'Посчитайте каждую координату отдельно.'], 'При среднем делят на число настоящих токенов, а не на длину строки с PAD.', 'Проверьте вид пулинга и то, что PAD не участвует.'],
      en: ['The text vector: pooling', 'The token vectors are folded into one: by the mean, by the first token or by the maximum of every coordinate.', ['See which pooling the statement asks for.', 'Skip PAD: it is a filler, not a word.', 'Compute every coordinate separately.'], 'The mean divides by the number of real tokens, not by the length of the row with PAD.', 'Check the kind of pooling and that PAD does not take part.'],
      uz: ['Matn vektori: pooling', 'Token vektorlari bittaga yig‘iladi: o‘rtacha, birinchi token yoki har bir koordinata maksimumi bilan.', ['Shartda qaysi pooling so‘ralganini qarang.', 'PAD ni o‘tkazib yuboring: u so‘z emas, to‘ldiruvchi.', 'Har bir koordinatani alohida hisoblang.'], 'O‘rtachada PAD li satr uzunligiga emas, haqiqiy tokenlar soniga bo‘linadi.', 'Pooling turini va PAD qatnashmaganini tekshiring.'],
    },
    best: {
      rule: R`j^{*} = \arg\max_j\ \mathrm{sim}(q, d_j)`, exIn: R`$\cos = (0{,}2;\ 0{,}9)$`, ex: ['j^{*} = 2'],
      ru: ['Самый близкий текст', 'Текст, у которого сходство с запросом наибольшее, — первый в выдаче поиска.', ['Сравните сходства всех текстов.', 'Выберите наибольшее.'], 'Большое скалярное произведение ещё не значит близкое направление, если сравнивают косинусом.', 'Сравните числа последнего столбца.'],
      en: ['The closest text', 'The text with the largest similarity to the query — the first one in the search results.', ['Compare the similarities of all texts.', 'Choose the largest.'], 'A large dot product does not mean a close direction when the cosine is used.', 'Compare the numbers of the last column.'],
      uz: ['Eng yaqin matn', 'So‘rovga o‘xshashligi eng katta matn — qidiruv natijalarida birinchi.', ['Barcha matnlar o‘xshashliklarini solishtiring.', 'Eng kattasini tanlang.'], 'Kosinus bilan solishtirilganda katta skalyar ko‘paytma hali yaqin yo‘nalish degani emas.', 'Oxirgi ustundagi sonlarni solishtiring.'],
    },
    unit: {
      rule: R`\hat a_i = \frac{a_i}{\|a\|}`, exIn: R`$a = (3;\ 4),\ \|a\| = 5$`, ex: [R`\hat a = (0{,}6;\ 0{,}8)`],
      ru: ['Единичный вектор', 'Тот же вектор, сжатый или растянутый до длины 1: остаётся только направление.', ['Разделите каждую координату на длину вектора.'], 'Сумма квадратов координат должна получиться 1.', 'Делите на длину, а не на её квадрат.'],
      en: ['The unit vector', 'The same vector shrunk or stretched to the length 1: only the direction stays.', ['Divide every coordinate by the length of the vector.'], 'The sum of the squared coordinates must be 1.', 'Divide by the length, not by its square.'],
      uz: ['Birlik vektor', 'Uzunligi 1 ga keltirilgan o‘sha vektor: faqat yo‘nalish qoladi.', ['Har bir koordinatani vektor uzunligiga bo‘ling.'], 'Koordinatalar kvadratlari yig‘indisi 1 chiqishi kerak.', 'Uzunlik kvadratiga emas, uzunlikka bo‘ling.'],
    },
    sim: {
      rule: R`s_{i,j} = \frac{a_i\cdot b_j}{\tau}`, exIn: R`$a\cdot b = 0{,}6,\ \tau = 0{,}5$`, ex: [R`s = \frac{0{,}6}{0{,}5} = 1{,}2`],
      ru: ['Сходство с температурой', 'Скалярное произведение запроса $i$ и пары $j$, делённое на температуру $\\tau$.', ['Посчитайте скалярное произведение.', 'Разделите на $\\tau$.'], 'Маленькая температура увеличивает разницу между сходствами.', 'Строка — запрос, столбец — пара; делить на $\\tau$, а не умножать.'],
      en: ['The similarity with a temperature', 'The dot product of the query $i$ and the pair $j$ divided by the temperature $\\tau$.', ['Compute the dot product.', 'Divide by $\\tau$.'], 'A small temperature makes the differences between similarities larger.', 'A row is a query, a column is a pair; divide by $\\tau$, do not multiply.'],
      uz: ['Haroratli o‘xshashlik', '$i$ so‘rov va $j$ juftning skalyar ko‘paytmasi, $\\tau$ haroratga bo‘lingan.', ['Skalyar ko‘paytmani hisoblang.', '$\\tau$ ga bo‘ling.'], 'Kichik harorat o‘xshashliklar orasidagi farqni oshiradi.', 'Satr — so‘rov, ustun — juft; $\\tau$ ga ko‘paytirmang, bo‘ling.'],
    },
    nce: {
      rule: R`L = -\frac{1}{B}\sum_i \ln p_{i,i}`, exIn: R`$p_{1,1} = 0{,}5,\ p_{2,2} = 0{,}8$`, ex: [R`L = -\frac{\ln 0{,}5 + \ln 0{,}8}{2} = 0{,}4581`],
      ru: ['Потери InfoNCE', 'Средний штраф за то, что запрос не узнал свою пару среди всех пар пакета.', ['Возьмите вероятности на диагонали: это верные пары.', 'Сложите их логарифмы, поменяйте знак.', 'Разделите на число слагаемых.'], 'Верные ответы — диагональ матрицы; в симметричном варианте слагаемых вдвое больше.', 'Проверьте диагональ, знак и деление на число слагаемых.'],
      en: ['The InfoNCE loss', 'The mean penalty for a query not recognising its pair among all pairs of the batch.', ['Take the probabilities on the diagonal: these are the right pairs.', 'Add their logarithms and change the sign.', 'Divide by the number of terms.'], 'The right answers are the diagonal of the matrix; the symmetric version has twice as many terms.', 'Check the diagonal, the sign and the division by the number of terms.'],
      uz: ['InfoNCE yo‘qotishi', 'So‘rov o‘z juftini paketdagi barcha juftlar ichidan tanimagani uchun o‘rtacha jarima.', ['Diagonaldagi ehtimolliklarni oling: bular to‘g‘ri juftlar.', 'Logarifmlarini qo‘shib, ishorasini almashtiring.', 'Qo‘shiluvchilar soniga bo‘ling.'], 'To‘g‘ri javoblar — matritsa diagonali; simmetrik variantda qo‘shiluvchilar ikki baravar ko‘p.', 'Diagonalni, ishorani va qo‘shiluvchilar soniga bo‘lishni tekshiring.'],
    },
    cdel: {
      rule: R`\delta_{i,j} = \frac{p_{i,j} - [i = j]}{B}`, exIn: R`$p_{1,1} = 0{,}6,\ B = 2$`, ex: [R`\delta_{1,1} = \frac{0{,}6 - 1}{2} = -0{,}2`],
      ru: ['Ошибка сходства', 'Производная потерь по $s_{i,j}$: на диагонали вычитают 1, потери усреднены по пакету.', ['Возьмите вероятность.', 'На диагонали вычтите 1.', 'Разделите на размер пакета; в симметричном варианте сложите ошибки строки и столбца и разделите на $2B$.'], 'Среднее в потерях делит на $B$ и каждую ошибку.', 'Проверьте единицу на диагонали и деление.'],
      en: ['The error of the similarity', 'The derivative of the loss with respect to $s_{i,j}$: 1 is subtracted on the diagonal, the loss is averaged over the batch.', ['Take the probability.', 'Subtract 1 on the diagonal.', 'Divide by the batch size; in the symmetric version add the row and column errors and divide by $2B$.'], 'The mean in the loss divides every error by $B$ too.', 'Check the one on the diagonal and the division.'],
      uz: ['O‘xshashlik xatosi', 'Yo‘qotishning $s_{i,j}$ bo‘yicha hosilasi: diagonalda 1 ayiriladi, yo‘qotish paket bo‘yicha o‘rtacha.', ['Ehtimollikni oling.', 'Diagonalda 1 ni ayiring.', 'Paket hajmiga bo‘ling; simmetrik variantda satr va ustun xatolarini qo‘shib, $2B$ ga bo‘ling.'], 'Yo‘qotishdagi o‘rtacha har bir xatoni ham $B$ ga bo‘ladi.', 'Diagonaldagi birni va bo‘lishni tekshiring.'],
    },
    gsim: {
      rule: R`\frac{\partial L}{\partial a_i} = \frac{1}{\tau}\sum_j \delta_{i,j}\,b_j`, exIn: R`$\delta = (-0{,}2;\ 0{,}2),\ b_{\cdot,1} = (1;\ 0{,}5),\ \tau = 0{,}5$`, ex: [R`\frac{-0{,}2\cdot 1 + 0{,}2\cdot 0{,}5}{0{,}5} = -0{,}2`],
      ru: ['Градиент вектора в матрице сходств', 'Вектор участвует во всей своей строке (или столбце) — вклады складываются.', ['Умножьте каждую ошибку на координату второго вектора.', 'Сложите.', 'Разделите на $\\tau$.'], 'Не забудьте $1/\\tau$: чем меньше температура, тем больше градиент.', 'Для запроса идут по строке, для пары — по столбцу; затем делят на $\\tau$.'],
      en: ['The gradient of a vector in the similarity matrix', 'The vector takes part in its whole row (or column), so the contributions are added.', ['Multiply every error by the coordinate of the other vector.', 'Add.', 'Divide by $\\tau$.'], 'Do not forget $1/\\tau$: the smaller the temperature, the larger the gradient.', 'For a query go along the row, for a pair — along the column; then divide by $\\tau$.'],
      uz: ['O‘xshashliklar matritsasidagi vektor gradiyenti', 'Vektor butun satrida (yoki ustunida) qatnashadi — hissalar qo‘shiladi.', ['Har bir xatoni ikkinchi vektor koordinatasiga ko‘paytiring.', 'Qo‘shing.', '$\\tau$ ga bo‘ling.'], '$1/\\tau$ ni unutmang: harorat qancha kichik bo‘lsa, gradiyent shuncha katta.', 'So‘rov uchun satr, juft uchun ustun bo‘yicha yuring; keyin $\\tau$ ga bo‘ling.'],
    },
    grad_r: {
      rule: R`\frac{\partial L}{\partial r} = -\sum_i \frac{\partial L}{\partial \hat a_i}\,\frac{a_i}{r^2}`, exIn: R`$\frac{\partial L}{\partial \hat a} = (1;\ 0),\ a = (2;\ 0),\ r = 2$`, ex: [R`\frac{\partial L}{\partial r} = -1\cdot\frac{2}{4} = -0{,}5`],
      ru: ['Градиент по длине', R`Длина стоит в знаменателе всех координат $\hat a_i = a_i/r$, поэтому вклады складываются со знаком минус.`, ['Умножьте градиент каждой единичной координаты на $a_i/r^2$.', 'Сложите и поменяйте знак.'], R`Производная $1/r$ — это $-1/r^2$: минус обязателен.`, 'Проверьте знак и квадрат длины.'],
      en: ['The gradient with respect to the length', R`The length stands in the denominator of all coordinates $\hat a_i = a_i/r$, so the contributions are added with a minus.`, ['Multiply the gradient of every unit coordinate by $a_i/r^2$.', 'Add and change the sign.'], R`The derivative of $1/r$ is $-1/r^2$: the minus is required.`, 'Check the sign and the squared length.'],
      uz: ['Uzunlik bo‘yicha gradiyent', R`Uzunlik barcha $\hat a_i = a_i/r$ koordinatalar maxrajida, shuning uchun hissalar minus bilan qo‘shiladi.`, ['Har bir birlik koordinata gradiyentini $a_i/r^2$ ga ko‘paytiring.', 'Qo‘shing va ishorasini almashtiring.'], R`$1/r$ hosilasi $-1/r^2$: minus shart.`, 'Ishorani va uzunlik kvadratini tekshiring.'],
    },
    gthru: {
      rule: R`\frac{\partial L}{\partial a_i} = \frac{1}{r}\,\frac{\partial L}{\partial \hat a_i} + \frac{a_i}{r}\,\frac{\partial L}{\partial r}`, exIn: R`$\frac{\partial L}{\partial \hat a_1} = 1,\ a_1 = 2,\ r = 2,\ \frac{\partial L}{\partial r} = -0{,}5$`, ex: [R`\frac{1}{2}\cdot 1 + \frac{2}{2}\cdot(-0{,}5) = 0`],
      ru: ['Градиент через нормировку', 'Координата влияет двумя путями: сама и через длину вектора.', [R`Первый путь: градиент $\hat a_i$, делённый на длину.`, R`Второй путь: градиент длины, умноженный на $a_i/r$.`, 'Сложите.'], 'Градиент получается перпендикулярен вектору: шаг поворачивает его, а не растягивает.', 'Оба пути нужны; проверка — скалярное произведение градиента и вектора равно 0.'],
      en: ['The gradient through the normalisation', 'A coordinate acts in two ways: by itself and through the length of the vector.', [R`The first path: the gradient of $\hat a_i$ divided by the length.`, R`The second path: the gradient of the length times $a_i/r$.`, 'Add.'], 'The gradient is perpendicular to the vector: the step rotates it and does not stretch it.', 'Both paths are needed; a check — the dot product of the gradient and the vector is 0.'],
      uz: ['Normallash orqali gradiyent', 'Koordinata ikki yo‘l bilan ta’sir qiladi: o‘zi va vektor uzunligi orqali.', [R`Birinchi yo‘l: $\hat a_i$ gradiyenti uzunlikka bo‘lingan.`, R`Ikkinchi yo‘l: uzunlik gradiyenti $a_i/r$ ga ko‘paytirilgan.`, 'Qo‘shing.'], 'Gradiyent vektorga perpendikulyar: qadam uni cho‘zmaydi, buradi.', 'Ikkala yo‘l ham kerak; tekshiruv — gradiyent va vektor skalyar ko‘paytmasi 0.'],
    },
  };

  const FHELP = { ru: {}, en: {}, uz: {} };
  const NUDGE = { ru: {}, en: {}, uz: {} };
  const dotEn = (lg, s) => (lg === 'en' ? String(s).replace(/\{,\}/g, '.').replace(/;\\ /g, ',\\ ') : s);
  Object.keys(F).forEach((k) => LG.forEach((lg, i) => {
    const q = F[k];
    const [t, what, how, err, nudge] = q[lg];
    const rule = (lg === 'en' && q.ruleEn) || (lg === 'uz' && q.ruleUz) || q.rule;
    FHELP[lg][k] = { t, what, rule: dotEn(lg, rule), how, exIn: dotEn(lg, Array.isArray(q.exIn) ? q.exIn[i] : q.exIn), ex: q.ex.map((x) => dotEn(lg, x)), err };
    NUDGE[lg][k] = nudge;
  }));
  MC.embTexts = MC.embTexts || {};
  Object.assign(MC.embTexts, { FHELP, NUDGE });
})(typeof window !== 'undefined' ? window : globalThis);
