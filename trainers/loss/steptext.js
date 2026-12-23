/* =====================================================================================
 * Тренажёр «Функции потерь»: шаги и ошибки на трёх языках — название, вступление, подсказка и смысл каждого шага,
 * типичные ошибки и их группы, сообщения проверки задачи. Подключается после help.js, до texts.js.
 * Строка таблицы — тройка [ru, en, uz]; TeX — только в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  /** {ключ: [ru, en, uz]} → {ru: {ключ: …}, en: …, uz: …}. */
  const split = (o) => { const r = { ru: {}, en: {}, uz: {} }; Object.keys(o).forEach((k) => LG.forEach((l, i) => { r[l][k] = o[k][i]; })); return r; };

  /* ------------------------------------ шаги: название, вступление, подсказка, смысл ------------------------------------ */
  // одинаковый для нескольких форматов шаг — функция от формата; смысл null — его собирает explain (texts.js) из чисел
  const S = {
    /* куда растёт loss */
    value: [['Потери в текущей точке', 'The loss at the current point', 'Joriy nuqtadagi yo‘qotish'],
      ['Подставьте текущие веса в функцию потерь: сначала отступ от центра, затем квадрат.', 'Substitute the current weights into the loss: first the distance from the centre, then the square.', 'Joriy og‘irliklarni yo‘qotish funksiyasiga qo‘ying: avval markazdan masofa, keyin kvadrat.'],
      ['Знак отступа показывает, с какой стороны от центра стоит вес. В потерях он исчезнет: квадрат положителен.', 'The sign of the distance shows on which side of the centre the weight is. It disappears in the loss: a square is positive.', 'Masofa ishorasi og‘irlik markazning qaysi tomonida turganini ko‘rsatadi. Yo‘qotishda u yo‘qoladi: kvadrat musbat.'], null],
    quotient: [['Скорость роста: попробуйте сдвинуть вес', 'The growth rate: try moving the weight', 'O‘sish tezligi: og‘irlikni siljitib ko‘ring'],
      [R`Мысленно сдвиньте вес на $h$ и посмотрите, как изменятся потери. Настоящий вес пока остаётся на месте.`, R`Move the weight by $h$ in your mind and see how the loss changes. The real weight stays where it is.`, R`Og‘irlikni xayolan $h$ ga siljiting va yo‘qotish qanday o‘zgarishini ko‘ring. Haqiqiy og‘irlik joyida qoladi.`],
      [R`Изменение потерь делят на $h$ вместе с его знаком. Поэтому сдвиг влево и сдвиг вправо дают почти одно и то же число.`, R`The change of the loss is divided by $h$ together with its sign. That is why a shift to the left and a shift to the right give almost the same number.`, R`Yo‘qotish o‘zgarishi $h$ ga ishorasi bilan bo‘linadi. Shuning uchun chapga va o‘ngga siljish deyarli bir xil son beradi.`], null],
    grad: [['Градиент и сторона роста', 'The gradient and the growth side', 'Gradiyent va o‘sish tomoni'],
      ['Найдите точный наклон в текущей точке и скажите, в какую сторону от неё потери растут.', 'Find the exact slope at the current point and say which way from it the loss grows.', 'Joriy nuqtadagi aniq qiyalikni toping va undan qaysi tomonga yo‘qotish o‘sishini ayting.'],
      ['Плюс — потери растут, если вес увеличивать, то есть вправо. Минус — если уменьшать, то есть влево.', 'Plus — the loss grows when the weight increases, that is to the right. Minus — when it decreases, to the left.', 'Plyus — og‘irlik oshsa, ya’ni o‘ngga yo‘qotish o‘sadi. Minus — kamaysa, ya’ni chapga.'], null],
    upd: [['Шаг обучения', 'The training step', 'O‘qitish qadami'],
      [R`Прибавьте к каждому параметру его сдвиг $-\eta\,\partial L/\partial\theta$.`, R`Add its shift $-\eta\,\partial L/\partial\theta$ to every parameter.`, R`Har bir parametrga uning $-\eta\,\partial L/\partial\theta$ siljishini qo‘shing.`],
      ['Сдвиг противоположен по знаку градиенту: проверять условие «если плюс, то вычесть» не нужно.', 'The shift has the opposite sign to the gradient: there is no need to check “if it is plus, subtract”.', 'Siljish ishorasi gradiyentga qarama-qarshi: «plyus bo‘lsa, ayir» shartini tekshirish kerak emas.'], null],
    change: [['Обещание производной и что вышло', 'The promise of the derivative and the outcome', 'Hosila va’dasi va natija'],
      ['Сравните настоящее изменение потерь с тем, что предсказывал наклон в прежней точке.', 'Compare the real change of the loss with what the slope at the previous point predicted.', 'Yo‘qotishning haqiqiy o‘zgarishini avvalgi nuqtadagi qiyalik bashorati bilan solishtiring.'],
      [R`Настоящее: новые потери минус прежние. Обещанное: $-\eta$ на квадрат прежнего градиента.`, R`The real one: the new loss minus the previous. The promised one: $-\eta$ times the square of the previous gradient.`, R`Haqiqiysi: yangi yo‘qotish minus avvalgisi. Va’da qilingani: $-\eta$ karra avvalgi gradiyent kvadrati.`], null],
    /* регрессия */
    pred: [['Предсказания', 'Predictions', 'Bashoratlar'],
      ['Для каждой точки найдите ответ модели.', 'Find the answer of the model for every point.', 'Har bir nuqta uchun model javobini toping.'],
      [R`$\hat y_i = w x_i + b$: вес и сдвиг одни и те же, меняется только $x_i$.`, R`$\hat y_i = w x_i + b$: the weight and the bias are the same, only $x_i$ changes.`, R`$\hat y_i = w x_i + b$: og‘irlik va siljish bir xil, faqat $x_i$ o‘zgaradi.`],
      ['Пока это просто ответы. Хорошие они или плохие, решает функция потерь.', 'So far these are just answers. Whether they are good is decided by the loss.', 'Hozircha bular shunchaki javoblar. Yaxshi yoki yomonligini yo‘qotish funksiyasi hal qiladi.']],
    err: [['Ошибки', 'Errors', 'Xatolar'],
      ['Насколько каждое предсказание отличается от верного значения и в какую сторону.', 'How far every prediction is from the true value, and in which direction.', 'Har bir bashorat haqiqiy qiymatdan qancha va qaysi tomonga farq qiladi.'],
      ['Предсказание минус верное значение, а не наоборот.', 'The prediction minus the true value, not the other way round.', 'Bashorat minus haqiqiy qiymat, aksincha emas.'], null],
    loss: [['Потери', 'The loss', 'Yo‘qotish'],
      ['Превратите ответ модели в одно число: насколько он плох.', 'Turn the answer of the model into one number: how bad it is.', 'Model javobini bitta songa aylantiring: u qanchalik yomon.'],
      ['Возьмите формулу своей функции потерь из условия и подставьте числа с предыдущих шагов.', 'Take the formula of your loss from the statement and substitute the numbers of the previous steps.', 'Shartdan o‘z yo‘qotish funksiyangiz formulasini olib, avvalgi qadamlar sonlarini qo‘ying.'], null],
    delta: [['Сигнал ошибки', 'The error signal', 'Xato signali'],
      ['Начало обратного хода: как потери отвечают на увеличение ответа модели.', 'The start of the backward pass: how the loss responds when the answer of the model grows.', 'Teskari yo‘l boshi: model javobi oshsa, yo‘qotish qanday javob beradi.'],
      ['Возьмите производную функции потерь. Если между потерями и оценкой стоит сигмоида, умножьте на её наклон.', 'Take the derivative of the loss. If there is a sigmoid between the loss and the score, multiply by its slope.', 'Yo‘qotish funksiyasi hosilasini oling. Yo‘qotish bilan baho orasida sigmoida tursa, uning qiyaligiga ko‘paytiring.'], null],
    gwb: [['Градиенты и сторона роста', 'The gradients and the growth side', 'Gradiyentlar va o‘sish tomoni'],
      ['Доведите сигнал до весов и сдвига, затем скажите, в какую сторону от веса растут потери.', 'Bring the signal to the weights and the bias, then say which way from the weight the loss grows.', 'Signalni og‘irliklar va siljishgacha yetkazing, keyin og‘irlikdan qaysi tomonga yo‘qotish o‘sishini ayting.'],
      ['Вес умножался на вход — и сигнал умножают на вход. Сдвиг ни на что не умножался. Производную по входам не считают: их не обучают.', 'The weight was multiplied by the input, so the signal is multiplied by the input. The bias was not multiplied by anything. There is no derivative with respect to the inputs: they are not trained.', 'Og‘irlik kirishga ko‘paytirilgan edi — signal ham kirishga ko‘paytiriladi. Siljish hech narsaga ko‘paytirilmagan. Kirishlar bo‘yicha hosila olinmaydi: ular o‘qitilmaydi.'], null],
    /* нейрон */
    score: [['Оценка', 'The score', 'Baho'],
      ['Взвешенная сумма входов плюс сдвиг.', 'The weighted sum of the inputs plus the bias.', 'Kirishlarning vaznli yig‘indisi plyus siljish.'],
      ['Каждый вход умножьте на его вес, сложите и прибавьте сдвиг.', 'Multiply every input by its weight, add them up and add the bias.', 'Har bir kirishni og‘irligiga ko‘paytiring, qo‘shing va siljishni qo‘shing.'],
      ['Оценка бывает любым числом: чем она больше, тем сильнее модель склоняется к этому ответу.', 'A score may be any number: the larger it is, the more the model leans towards this answer.', 'Baho istalgan son bo‘ladi: u qancha katta bo‘lsa, model shu javobga shuncha moyil.']],
    prob: [['Вероятность', 'The probability', 'Ehtimollik'],
      ['Сигмоида сжимает оценку в число от 0 до 1.', 'The sigmoid squeezes the score into a number from 0 to 1.', 'Sigmoida bahoni 0 dan 1 gacha songa siqadi.'],
      [R`$\sigma(z) = 1/(1 + e^{-z})$. При $z = 0$ получается 0,5, при большом минусе — почти 0.`, R`$\sigma(z) = 1/(1 + e^{-z})$. At $z = 0$ it is 0.5, for a large minus it is almost 0.`, R`$\sigma(z) = 1/(1 + e^{-z})$. $z = 0$ da 0,5, katta minusda deyarli 0.`], null],
    target: [['Сглаженная цель', 'The smoothed target', 'Silliqlangan maqsad'],
      ['Вместо строгих 0 и 1 модель учат на чуть менее уверенном ответе.', 'Instead of hard 0 and 1 the model learns from a slightly less certain answer.', 'Qat’iy 0 va 1 o‘rniga model biroz kamroq ishonchli javobda o‘qiydi.'],
      [R`Доля $\varepsilon$ отнимается у верного ответа и делится поровну между всеми, включая его самого.`, R`The share $\varepsilon$ is taken from the right answer and split equally among all of them, itself included.`, R`$\varepsilon$ ulush to‘g‘ri javobdan olinib, hammaga, o‘ziga ham, teng bo‘linadi.`],
      ['Теперь полная уверенность тоже наказывается: наименьшие потери — там, где вероятность равна цели.', 'Now full certainty is punished too: the loss is smallest where the probability equals the target.', 'Endi to‘liq ishonch ham jazolanadi: eng kichik yo‘qotish ehtimollik maqsadga teng bo‘lgan joyda.']],
    /* MSE против BCE */
    neuron: [['Нейрон: вероятность и её наклон', 'The neuron: the probability and its slope', 'Neyron: ehtimollik va uning qiyaligi'],
      ['Посчитайте вероятность и то, как быстро она отвечает на изменение оценки.', 'Compute the probability and how fast it responds to a change of the score.', 'Ehtimollikni va u baho o‘zgarishiga qanchalik tez javob berishini hisoblang.'],
      [R`Наклон сигмоиды — $a(1 - a)$. Держите не меньше четырёх значащих цифр.`, R`The slope of the sigmoid is $a(1 - a)$. Keep at least four significant digits.`, R`Sigmoida qiyaligi — $a(1 - a)$. Kamida to‘rtta qiymatli raqam saqlang.`], null],
    both: [['Две функции потерь на одном примере', 'Two losses on the same example', 'Bitta misolda ikki yo‘qotish funksiyasi'],
      ['Оцените один и тот же ответ двумя способами.', 'Judge the same answer in two ways.', 'Bitta javobni ikki usulda baholang.'],
      [R`MSE — квадрат разности $a - y$, BCE — минус логарифм вероятности верного ответа.`, R`MSE is the square of the difference $a - y$, BCE is minus the logarithm of the probability of the right answer.`, R`MSE — $a - y$ ayirma kvadrati, BCE — to‘g‘ri javob ehtimolligi logarifmining minusi.`], null],
    bya: [['Производные по вероятности', 'Derivatives with respect to the probability', 'Ehtimollik bo‘yicha hosilalar'],
      ['Первое звено обратного хода — у каждой функции потерь своё.', 'The first link of the backward pass — each loss has its own.', 'Teskari yo‘lning birinchi bo‘g‘ini — har bir yo‘qotishda o‘ziniki.'],
      [R`У MSE это $2(a - y)$. У BCE — $-1/a$ для ответа «да» и $1/(1 - a)$ для «нет».`, R`For MSE it is $2(a - y)$. For BCE it is $-1/a$ for the answer “yes” and $1/(1 - a)$ for “no”.`, R`MSE da $2(a - y)$. BCE da «ha» javobi uchun $-1/a$, «yo‘q» uchun $1/(1 - a)$.`], null],
    byz: [['Сигнал, который дойдёт до весов', 'The signal that reaches the weights', 'Og‘irliklargacha yetadigan signal'],
      ['Пройдите назад через сигмоиду.', 'Go back through the sigmoid.', 'Sigmoida orqali orqaga o‘ting.'],
      [R`Умножьте производную по $a$ на наклон $\sigma'$. У BCE множители сокращаются: остаётся $a - y$.`, R`Multiply the derivative with respect to $a$ by the slope $\sigma'$. For BCE the factors cancel: $a - y$ is left.`, R`$a$ bo‘yicha hosilani $\sigma'$ qiyalikka ko‘paytiring. BCE da ko‘paytuvchilar qisqaradi: $a - y$ qoladi.`], null],
    compare: [['Сравнение сигналов', 'Comparing the signals', 'Signallarni solishtirish'],
      ['Во сколько раз один сигнал сильнее другого и насколько сдвинется оценка за один шаг.', 'How many times one signal is stronger than the other and how far the score moves in one step.', 'Bir signal ikkinchisidan necha marta kuchli va bir qadamda baho qancha siljiydi.'],
      [R`Разделите сигнал BCE на сигнал MSE. Сдвиг оценки — $-\eta$ на сигнал.`, R`Divide the BCE signal by the MSE signal. The shift of the score is $-\eta$ times the signal.`, R`BCE signalini MSE signaliga bo‘ling. Baho siljishi — $-\eta$ karra signal.`], null],
    /* softmax */
    softmax: [['Вероятности классов', 'Class probabilities', 'Sinflar ehtimolliklari'],
      ['Softmax превращает оценки в вероятности с суммой 1.', 'Softmax turns the scores into probabilities that add up to 1.', 'Softmax baholarni yig‘indisi 1 bo‘lgan ehtimolliklarga aylantiradi.'],
      ['Экспонента своей оценки, делённая на сумму экспонент всех оценок.', 'The exponential of its own score divided by the sum of the exponentials of all scores.', 'O‘z bahosi eksponentasi barcha baholar eksponentalari yig‘indisiga bo‘linadi.'], null],
    gwc: [['Градиенты по классам и сторона роста', 'Gradients by class and the growth side', 'Sinflar bo‘yicha gradiyentlar va o‘sish tomoni'],
      ['Каждый столбец матрицы получает сигнал своего класса. Скажите и сторону роста потерь для первого веса.', 'Every column of the matrix gets the signal of its class. Also say the growth side of the loss for the first weight.', 'Matritsaning har bir ustuni o‘z sinfi signalini oladi. Birinchi og‘irlik uchun yo‘qotishning o‘sish tomonini ham ayting.'],
      [R`$\partial L/\partial w_{ic} = \delta_c x_i$: второй номер — класс, первый — вход. У сдвигов — просто $\delta_c$.`, R`$\partial L/\partial w_{ic} = \delta_c x_i$: the second index is the class, the first is the input. For the biases it is just $\delta_c$.`, R`$\partial L/\partial w_{ic} = \delta_c x_i$: ikkinchi raqam — sinf, birinchisi — kirish. Siljishlarda — faqat $\delta_c$.`], null],
    /* распределения */
    entropy: [['Энтропия: неизбежное удивление', 'Entropy: the unavoidable surprise', 'Entropiya: muqarrar hayrat'],
      ['Сколько в среднем удивляется тот, кто знает настоящие вероятности.', 'How surprised, on average, is someone who knows the true probabilities.', 'Haqiqiy ehtimolliklarni bilgan kishi o‘rtacha qancha hayratlanadi.'],
      [R`Для каждого исхода — $-p_c\ln p_c$, затем сумма. Логарифм натуральный.`, R`For every outcome — $-p_c\ln p_c$, then the sum. The logarithm is natural.`, R`Har bir natija uchun — $-p_c\ln p_c$, keyin yig‘indi. Logarifm natural.`],
      ['Это нижняя граница: никакая модель не получит на этих данных перекрёстную энтропию меньше.', 'This is the lower bound: no model can get a smaller cross-entropy on these data.', 'Bu quyi chegara: hech bir model bu ma’lumotda bundan kichik kross-entropiya ololmaydi.']],
    cross: [['Перекрёстная энтропия', 'Cross-entropy', 'Kross-entropiya'],
      ['Сколько в среднем удивляется модель, у которой свои вероятности.', 'How surprised, on average, is the model with its own probabilities.', 'O‘z ehtimolliklariga ega model o‘rtacha qancha hayratlanadi.'],
      [R`Логарифм — от модели $q$, доля — от данных $p$: $-p_c\ln q_c$.`, R`The logarithm is of the model $q$, the share is of the data $p$: $-p_c\ln q_c$.`, R`Logarifm — model $q$ dan, ulush — ma’lumot $p$ dan: $-p_c\ln q_c$.`], null],
    kl: [['Расхождение KL', 'The KL divergence', 'KL farqi'],
      ['Лишнее удивление — то, что можно убрать обучением.', 'The extra surprise — what training can remove.', 'Ortiqcha hayrat — o‘qitish bilan yo‘qotsa bo‘ladigan qismi.'],
      ['Перекрёстная энтропия минус энтропия.', 'The cross-entropy minus the entropy.', 'Kross-entropiya minus entropiya.'], null],
    reverse: [['KL в другую сторону', 'KL the other way round', 'Boshqa tomonga KL'],
      [R`Поменяйте ролями данные и модель: теперь исходы случаются с вероятностями $q$.`, R`Swap the roles of the data and the model: now the outcomes happen with the probabilities $q$.`, R`Ma’lumot va model o‘rnini almashtiring: endi natijalar $q$ ehtimollik bilan yuz beradi.`],
      [R`Слагаемое — $q_c\ln(q_c/p_c)$. Некоторые слагаемые отрицательны, это нормально.`, R`A term is $q_c\ln(q_c/p_c)$. Some of the terms are negative, this is fine.`, R`Had — $q_c\ln(q_c/p_c)$. Ba’zi hadlar manfiy, bu normal.`], null],
    /* Dice */
    probs: [['Вероятности пикселей', 'Pixel probabilities', 'Piksellar ehtimolliklari'],
      ['Оценка каждого пикселя и вероятность, что он принадлежит объекту.', 'The score of every pixel and the probability that it belongs to the object.', 'Har bir piksel bahosi va uning obyektga tegishli bo‘lish ehtimolligi.'],
      [R`$z_i = w x_i + b$, затем сигмоида. Вес и сдвиг общие для всех пикселей.`, R`$z_i = w x_i + b$, then the sigmoid. The weight and the bias are shared by all pixels.`, R`$z_i = w x_i + b$, keyin sigmoida. Og‘irlik va siljish barcha piksellar uchun umumiy.`],
      ['Каждый пиксель получил свою вероятность, но потери будут одни на всё изображение.', 'Every pixel has got its own probability, but there will be one loss for the whole image.', 'Har bir piksel o‘z ehtimolligini oldi, lekin yo‘qotish butun tasvirga bitta bo‘ladi.']],
    overlap: [['Пересечение и общая сумма', 'The overlap and the total sum', 'Kesishma va umumiy yig‘indi'],
      [R`$I$ — вероятность, попавшая на объект, $S$ — вся предсказанная вероятность плюс размер объекта.`, R`$I$ is the probability that fell on the object, $S$ is all the predicted probability plus the size of the object.`, R`$I$ — obyektga tushgan ehtimollik, $S$ — butun bashorat ehtimolligi plyus obyekt o‘lchami.`],
      [R`В $I$ складывают только пиксели с $y_i = 1$. В $S$ — все вероятности и все $y_i$.`, R`Only the pixels with $y_i = 1$ are added in $I$. In $S$ — all probabilities and all $y_i$.`, R`$I$ da faqat $y_i = 1$ piksellar qo‘shiladi. $S$ da — barcha ehtimolliklar va barcha $y_i$.`], null],
    gis: [['Производные по пересечению и сумме', 'Derivatives with respect to the overlap and the sum', 'Kesishma va yig‘indi bo‘yicha hosilalar'],
      [R`Потери — дробь, где $I$ стоит сверху, а $S$ — снизу.`, R`The loss is a fraction with $I$ on top and $S$ at the bottom.`, R`Yo‘qotish — kasr: $I$ suratda, $S$ maxrajda.`],
      [R`По $I$ — производная линейного числителя, по $S$ — производная $1/(S + \varepsilon)$.`, R`With respect to $I$ it is the derivative of a linear numerator, with respect to $S$ — of $1/(S + \varepsilon)$.`, R`$I$ bo‘yicha — chiziqli surat hosilasi, $S$ bo‘yicha — $1/(S + \varepsilon)$ hosilasi.`],
      ['Знаки говорят сами: больше пересечения — потери меньше, больше лишней площади — потери больше.', 'The signs speak for themselves: more overlap — less loss, more extra area — more loss.', 'Ishoralar o‘zi aytadi: kesishma ko‘p — yo‘qotish kam, ortiqcha yuza ko‘p — yo‘qotish ko‘p.']],
    /* тройки */
    dist: [['Расстояния', 'The distances', 'Masofalar'],
      ['Насколько якорь далёк от своего и от чужого.', 'How far the anchor is from the same one and from the other one.', 'Langar o‘zinikidan va begonadan qancha uzoq.'],
      ['Разности координат, затем сумма их квадратов. Корень не нужен.', 'The differences of the coordinates, then the sum of their squares. No root is needed.', 'Koordinatalar ayirmalari, keyin kvadratlari yig‘indisi. Ildiz kerak emas.'], null],
    gdist: [['Производные по расстояниям', 'Derivatives with respect to the distances', 'Masofalar bo‘yicha hosilalar'],
      ['Работает ли эта тройка: нарушен ли отступ.', 'Does this triplet work: is the margin violated.', 'Bu uchlik ishlaydimi: chegara buzilganmi.'],
      [R`Если $t > 0$ — единица и минус единица, если $t < 0$ — два нуля.`, R`If $t > 0$ — one and minus one, if $t < 0$ — two zeros.`, R`$t > 0$ bo‘lsa — bir va minus bir, $t < 0$ bo‘lsa — ikki nol.`], null],
    gvec: [['Градиенты векторов', 'The gradients of the vectors', 'Vektorlar gradiyentlari'],
      ['Доведите сигнал до координат всех трёх векторов и скажите сторону роста для первой координаты якоря.', 'Bring the signal to the coordinates of all three vectors and say the growth side for the first coordinate of the anchor.', 'Signalni uchala vektor koordinatalariga yetkazing va langarning birinchi koordinatasi uchun o‘sish tomonini ayting.'],
      ['Производная квадрата — удвоенная разность. Второй вектор входит в разность с минусом, якорь — в оба расстояния.', 'The derivative of a square is twice the difference. The second vector enters the difference with a minus, the anchor enters both distances.', 'Kvadrat hosilasi — ikkilangan ayirma. Ikkinchi vektor ayirmaga minus bilan, langar esa ikkala masofaga kiradi.'], null],
  };

  /* ------------------------------------ типичные ошибки ------------------------------------ */
  const WRONG = split({
    lsLin: ['Это доля самой оценки. В softmax делят экспоненты.', 'This is the share of the score itself. Softmax divides exponentials.', 'Bu bahoning o‘z ulushi. Softmax da eksponentalar bo‘linadi.'],
    lsRaw: ['Это оценка. Её ещё нужно превратить в вероятность.', 'This is the score. It still has to become a probability.', 'Bu baho. Uni hali ehtimollikka aylantirish kerak.'],
    lsNoSum: ['Это одна экспонента. Нужна дробь: разделите на полный знаменатель.', 'This is a single exponential. A fraction is needed: divide by the full denominator.', 'Bu bitta eksponenta. Kasr kerak: to‘liq maxrajga bo‘ling.'],
    lsOther: ['Посчитано для другого ответа. Посмотрите, какой ответ верный.', 'This is computed for the other answer. See which answer is right.', 'Boshqa javob uchun hisoblangan. Qaysi javob to‘g‘riligiga qarang.'],
    lsNotFlat: ['Ровно бывает только при нулевом градиенте, а здесь он не ноль.', 'It is flat only when the gradient is zero, and here it is not.', 'Tekislik faqat gradiyent nol bo‘lganda bo‘ladi, bu yerda esa u nol emas.'],
    lsIsFlat: ['Градиент равен нулю: малый сдвиг в любую сторону потери почти не меняет.', 'The gradient is zero: a small shift either way hardly changes the loss.', 'Gradiyent nolga teng: istalgan tomonga kichik siljish yo‘qotishni deyarli o‘zgartirmaydi.'],
    lsOtherSide: ['В эту сторону потери убывают. Знак градиента отвечает на вопрос «что будет, если вес увеличить»: плюс — рост вправо, минус — рост влево.', 'The loss falls this way. The sign of the gradient answers “what happens if the weight increases”: plus — growth to the right, minus — growth to the left.', 'Bu tomonga yo‘qotish kamayadi. Gradiyent ishorasi «og‘irlik oshirilsa nima bo‘ladi» savoliga javob beradi: plyus — o‘ngga, minus — chapga o‘sish.'],
    lsTwice: ['Удвоение вместо квадрата: $s^2 = s\\cdot s$.', 'Doubling instead of squaring: $s^2 = s\\cdot s$.', 'Kvadrat o‘rniga ikkilash: $s^2 = s\\cdot s$.'],
    lsPlusC: ['Центр вычитают, а не прибавляют.', 'The centre is subtracted, not added.', 'Markaz ayiriladi, qo‘shilmaydi.'],
    lsNoSquare: ['Забыт квадрат.', 'The square is forgotten.', 'Kvadrat unutilgan.'],
    lsNoD: ['Забыто слагаемое $d$: оно поднимает всю чашу, но наклон не меняет.', 'The term $d$ is forgotten: it lifts the whole bowl but does not change the slope.', '$d$ had unutilgan: u butun kosani ko‘taradi, lekin qiyalikni o‘zgartirmaydi.'],
    lsMinusH: ['Сдвиг прибавляют вместе с его знаком, а не вычитают.', 'The shift is added together with its sign, not subtracted.', 'Siljish ishorasi bilan qo‘shiladi, ayirilmaydi.'],
    lsAddH: ['$h$ прибавлено к потерям. Сдвигать нужно вес, а потери считать заново.', '$h$ is added to the loss. The weight must be shifted, and the loss computed again.', '$h$ yo‘qotishga qo‘shilgan. Og‘irlikni siljitib, yo‘qotishni qayta hisoblash kerak.'],
    lsNoDivH: ['Это изменение потерь. Чтобы получить скорость, разделите его на $h$.', 'This is the change of the loss. To get the rate divide it by $h$.', 'Bu yo‘qotish o‘zgarishi. Tezlikni olish uchun uni $h$ ga bo‘ling.'],
    lsAbsH: ['Делите на $h$ вместе с минусом, а не на его модуль: иначе знак скорости перевернётся.', 'Divide by $h$ together with its minus, not by its absolute value: otherwise the sign of the rate flips.', 'Moduliga emas, $h$ ga minusi bilan bo‘ling: aks holda tezlik ishorasi teskari bo‘ladi.'],
    lsNoGSquare: ['Градиент нужно возвести в квадрат: один раз он входит в сдвиг, второй — в скорость.', 'The gradient must be squared: once it is in the shift, once in the rate.', 'Gradiyentni kvadratga oshirish kerak: bir marta u siljishda, yana bir marta tezlikda.'],
    lsNoTwo: ['Потеряна двойка из производной квадрата.', 'The two from the derivative of the square is lost.', 'Kvadrat hosilasidan chiqqan 2 yo‘qolgan.'],
    lsLNotG: ['Это сами потери. Градиент — скорость их роста, а не величина.', 'This is the loss itself. The gradient is the rate of its growth, not its size.', 'Bu yo‘qotishning o‘zi. Gradiyent — uning o‘sish tezligi, kattaligi emas.'],
    lsNoInner: ['Это производная внешнего квадрата. Умножьте её на производную внутреннего выражения.', 'This is the derivative of the outer square. Multiply it by the derivative of the inner expression.', 'Bu tashqi kvadrat hosilasi. Uni ichki ifoda hosilasiga ko‘paytiring.'],
    lsNoAbs: ['Штраф не бывает отрицательным: нужен модуль.', 'A penalty is never negative: the absolute value is needed.', 'Jarima manfiy bo‘lmaydi: modul kerak.'],
    lsIsMse: ['Это формула MSE. В этой задаче другая функция потерь.', 'This is the formula of MSE. The problem uses another loss.', 'Bu MSE formulasi. Bu masalada boshqa yo‘qotish funksiyasi.'],
    lsOtherBranch: [R`Взята другая строка формулы. Сначала сравните $|e|$ с $\kappa$.`, R`The other line of the formula is taken. First compare $|e|$ with $\kappa$.`, R`Formulaning boshqa satri olingan. Avval $|e|$ ni $\kappa$ bilan solishtiring.`],
    lsNoLn: ['Это гиперболический косинус. Осталось взять логарифм.', 'This is the hyperbolic cosine. The logarithm is still to be taken.', 'Bu giperbolik kosinus. Endi logarifmini olish qoldi.'],
    lsIsDer: ['Это производная (tanh), а нужны сами потери.', 'This is the derivative (tanh), but the loss itself is needed.', 'Bu hosila (tanh), yo‘qotishning o‘zi kerak.'],
    lsOtherTau: [R`Множители перепутаны: у недооценки — $\tau$, у переоценки — $1 - \tau$.`, R`The factors are mixed up: $\tau$ for a low prediction, $1 - \tau$ for a high one.`, R`Ko‘paytuvchilar almashgan: kam baholashda — $\tau$, ortiqchada — $1 - \tau$.`],
    lsSumNotMean: ['Это сумма. Потери — среднее: разделите на число точек.', 'This is the sum. The loss is a mean: divide by the number of points.', 'Bu yig‘indi. Yo‘qotish — o‘rtacha: nuqtalar soniga bo‘ling.'],
    lsNoMean: ['Забыто деление на число точек.', 'The division by the number of points is forgotten.', 'Nuqtalar soniga bo‘lish unutilgan.'],
    lsWithX: ['Это градиент веса. У сдвига множителя $x$ нет.', 'This is the gradient of the weight. The bias has no factor $x$.', 'Bu og‘irlik gradiyenti. Siljishda $x$ ko‘paytuvchi yo‘q.'],
    lsNoOmega: ['Забыт вес класса.', 'The class weight is forgotten.', 'Sinf vazni unutilgan.'],
    lsOmegaZero: ['Вес класса стоит только у ответа «да».', 'Only the answer “yes” has the class weight.', 'Sinf vazni faqat «ha» javobida.'],
    lsNoShare: [R`Верный ответ тоже получает свою часть доли $\varepsilon$, а остальные — не всю долю.`, R`The right answer also gets its part of the share $\varepsilon$, and the others do not get all of it.`, R`To‘g‘ri javob ham $\varepsilon$ ulushdan o‘z qismini oladi, qolganlar esa butun ulushni olmaydi.`],
    lsShareRest: [R`Долю $\varepsilon$ делят на все классы, а не только на неверные.`, R`The share $\varepsilon$ is split among all classes, not only the wrong ones.`, R`$\varepsilon$ ulush faqat noto‘g‘ri emas, barcha sinflarga bo‘linadi.`],
    lsNoSmooth: ['Это потери без сглаживания. Нужны слагаемые всех ответов с их долями.', 'This is the loss without smoothing. The terms of all answers with their shares are needed.', 'Bu silliqlashsiz yo‘qotish. Barcha javoblar hadlari ulushlari bilan kerak.'],
    lsNoFocus: [R`Это обычная перекрёстная энтропия. Нужен ещё множитель $\alpha(1 - p_t)^{\gamma}$.`, R`This is the ordinary cross-entropy. The factor $\alpha(1 - p_t)^{\gamma}$ is missing.`, R`Bu oddiy kross-entropiya. Yana $\alpha(1 - p_t)^{\gamma}$ ko‘paytuvchi kerak.`],
    lsFocusP: ['В степень возводят $1 - p_t$, а не $p_t$: приглушить нужно лёгкие примеры.', '$1 - p_t$ is raised to the power, not $p_t$: it is the easy examples that must be damped.', 'Darajaga $p_t$ emas, $1 - p_t$ oshiriladi: oson misollarni so‘ndirish kerak.'],
    lsNoAlpha: [R`Забыт множитель $\alpha$.`, R`The factor $\alpha$ is forgotten.`, R`$\alpha$ ko‘paytuvchi unutilgan.`],
    lsMaxSide: ['Взята не та ветвь: сравните выражение с нулём ещё раз.', 'The wrong branch is taken: compare the expression with zero again.', 'Noto‘g‘ri tarmoq olingan: ifodani nol bilan yana solishtiring.'],
    lsOneTerm: ['Учтён только логарифм. Множитель $(1 - p_t)^{\\gamma}$ тоже зависит от $p_t$.', 'Only the logarithm is used. The factor $(1 - p_t)^{\\gamma}$ depends on $p_t$ too.', 'Faqat logarifm hisobga olingan. $(1 - p_t)^{\\gamma}$ ko‘paytuvchi ham $p_t$ ga bog‘liq.'],
    lsNoSigma: ['Это производная по вероятности. Нужно ещё пройти через сигмоиду: умножить на $a(1 - a)$.', 'This is the derivative with respect to the probability. Go through the sigmoid too: multiply by $a(1 - a)$.', 'Bu ehtimollik bo‘yicha hosila. Yana sigmoidadan o‘tish kerak: $a(1 - a)$ ga ko‘paytiring.'],
    lsBceForm: ['$a - y$ получается у перекрёстной энтропии: у MSE множители не сокращаются.', '$a - y$ belongs to the cross-entropy: with MSE the factors do not cancel.', '$a - y$ kross-entropiyada chiqadi: MSE da ko‘paytuvchilar qisqarmaydi.'],
    lsHalfSigma: ['Не хватает множителя $a$: наклон сигмоиды — $a(1 - a)$.', 'The factor $a$ is missing: the slope of the sigmoid is $a(1 - a)$.', '$a$ ko‘paytuvchi yetishmayapti: sigmoida qiyaligi — $a(1 - a)$.'],
    lsFlip: ['Дробь перевёрнута: сигнал BCE — в числителе.', 'The fraction is upside down: the BCE signal is in the numerator.', 'Kasr teskari: BCE signali suratda.'],
    lsRatioL: ['Это отношение потерь. Обучением движут их производные — сравните сигналы.', 'This is the ratio of the losses. Training is driven by their derivatives — compare the signals.', 'Bu yo‘qotishlar nisbati. O‘qitishni hosilalar harakatlantiradi — signallarni solishtiring.'],
    lsAllLn: ['Сложены логарифмы всех классов. В потери входит только верный.', 'The logarithms of all classes are added. Only the right one enters the loss.', 'Barcha sinflar logarifmlari qo‘shilgan. Yo‘qotishga faqat to‘g‘risi kiradi.'],
    lsOneHot: ['Единица вычтена не у того класса: цель 1 — только у верного.', 'The one is subtracted from the wrong class: only the right class has the target 1.', 'Bir boshqa sinfdan ayirilgan: 1 maqsad faqat to‘g‘risida.'],
    lsNoWeight: ['Это удивление без его доли: умножьте на вероятность исхода.', 'This is the surprise without its share: multiply by the probability of the outcome.', 'Bu ulushsiz hayrat: natija ehtimolligiga ko‘paytiring.'],
    lsSwapPQ: ['Распределения поменялись ролями: проверьте, что стоит под логарифмом, а что — снаружи.', 'The distributions swapped their roles: check what stands under the logarithm and what is outside.', 'Taqsimotlar o‘rni almashgan: logarifm ostida va tashqarida nima turishini tekshiring.'],
    lsSameKL: ['Это прямой KL. В обратную сторону число другое.', 'This is the direct KL. The other way the number is different.', 'Bu to‘g‘ri KL. Teskari tomonga son boshqa.'],
    lsAllP: ['Сложены все пиксели. В пересечение входят только пиксели объекта.', 'All pixels are added. Only the pixels of the object enter the overlap.', 'Barcha piksellar qo‘shilgan. Kesishmaga faqat obyekt piksellari kiradi.'],
    lsNoY: ['Забыт размер объекта: прибавьте число пикселей с $y = 1$.', 'The size of the object is forgotten: add the number of pixels with $y = 1$.', 'Obyekt o‘lchami unutilgan: $y = 1$ piksellar sonini qo‘shing.'],
    lsNoOne: ['Это доля совпадения. Потери — единица минус она.', 'This is the share of coincidence. The loss is one minus it.', 'Bu mos kelish ulushi. Yo‘qotish — bir minus shu.'],
    lsNoTwoI: ['Пересечение входит в формулу с множителем 2.', 'The overlap enters the formula with the factor 2.', 'Kesishma formulaga 2 ko‘paytuvchi bilan kiradi.'],
    lsNoSqS: ['Знаменатель при производной возводят в квадрат.', 'In the derivative the denominator is squared.', 'Hosilada maxraj kvadratga oshiriladi.'],
    lsForgetS: ['Пиксель объекта влияет и на сумму $S$: прибавьте вторую производную.', 'A pixel of the object also affects the sum $S$: add the second derivative.', 'Obyekt pikseli $S$ yig‘indiga ham ta’sir qiladi: ikkinchi hosilani qo‘shing.'],
    lsExtraI: ['Пиксель фона в пересечение не входит: остаётся только производная по $S$.', 'A background pixel does not enter the overlap: only the derivative with respect to $S$ remains.', 'Fon pikseli kesishmaga kirmaydi: faqat $S$ bo‘yicha hosila qoladi.'],
    lsRooted: ['Корень не нужен: в задаче квадраты расстояний.', 'No root is needed: the problem uses squared distances.', 'Ildiz kerak emas: masalada masofalar kvadratlari.'],
    lsNoMargin: ['Забыт отступ $m$.', 'The margin $m$ is forgotten.', '$m$ chegara unutilgan.'],
  });
  const CATS = ['side', 'form', 'prob', 'grad', 'mean', 'branch', 'step', 'round'];
  const CAT_OF = {};
  const cat = (c, s) => s.split(' ').forEach((k) => { CAT_OF[k] = c; });
  cat('side', 'lsNotFlat lsIsFlat lsOtherSide lsNoDivH lsAbsH lsMinusH lsAddH lsLNotG sign order pMinus');
  cat('form', 'lsTwice lsPlusC lsNoSquare lsNoD lsIsMse lsIsDer lsNoLn lsNoAbs lsNoOne lsNoTwoI lsRooted lsNoMargin lsNoOmega lsOmegaZero lsNoAlpha lsNoFocus lsFocusP noBias');
  cat('prob', 'lsLin lsRaw lsNoSum lsOther lsAllLn lsNoWeight lsSwapPQ lsSameKL lsNoShare lsShareRest lsNoSmooth noAct');
  cat('grad', 'lsNoTwo lsNoInner lsOneTerm lsNoSigma lsBceForm lsHalfSigma lsFlip lsRatioL lsOneHot lsNoSqS lsForgetS lsExtraI lsWithX gwNoX');
  cat('mean', 'lsSumNotMean lsNoMean lsAllP lsNoY');
  cat('branch', 'lsOtherBranch lsOtherTau lsMaxSide');
  cat('step', 'upHill noEta shiftOnly lsNoGSquare');
  cat('round', 'precision');
  const CAT_TEXT = split({
    side: [['знак и сторона роста', 'Больше задач на знак градиента: куда растут потери и куда идёт шаг.'], ['the sign and the growth side', 'More problems on the sign of the gradient: which way the loss grows and where the step goes.'], ['ishora va o‘sish tomoni', 'Gradiyent ishorasiga ko‘proq masala: yo‘qotish qaysi tomonga o‘sadi va qadam qayerga boradi.']],
    form: [['формула потерь', 'Больше задач на прямой расчёт разных функций потерь.'], ['the formula of the loss', 'More problems on computing different losses.'], ['yo‘qotish formulasi', 'Turli yo‘qotish funksiyalarini hisoblashga ko‘proq masala.']],
    prob: [['вероятности и логарифмы', 'Больше задач на сигмоиду, softmax, логарифм и энтропию.'], ['probabilities and logarithms', 'More problems on the sigmoid, softmax, logarithms and entropy.'], ['ehtimolliklar va logarifmlar', 'Sigmoida, softmax, logarifm va entropiyaga ko‘proq masala.']],
    grad: [['цепочка производных', 'Больше задач с обратным проходом: от потерь до весов.'], ['the chain of derivatives', 'More problems with a backward pass: from the loss to the weights.'], ['hosilalar zanjiri', 'Teskari o‘tishli masalalar ko‘proq: yo‘qotishdan og‘irliklargacha.']],
    mean: [['среднее и суммы', 'Больше задач с несколькими точками или пикселями.'], ['means and sums', 'More problems with several points or pixels.'], ['o‘rtacha va yig‘indilar', 'Bir nechta nuqta yoki pikselli masalalar ko‘proq.']],
    branch: [['выбор ветви формулы', 'Больше задач на Huber, hinge, квантильные потери и тройки.'], ['choosing the branch', 'More problems on Huber, hinge, the quantile loss and triplets.'], ['formula tarmog‘ini tanlash', 'Huber, hinge, kvantil yo‘qotish va uchliklarga ko‘proq masala.']],
    step: [['шаг обучения', 'Больше задач с обновлением весов и проверкой потерь.'], ['the training step', 'More problems with weight updates and a check of the loss.'], ['o‘qitish qadami', 'Og‘irliklarni yangilash va yo‘qotishni tekshirish masalalari ko‘proq.']],
    round: [['округление', 'Больше задач, где нужно держать 4 знака после запятой.'], ['rounding', 'More problems that need four decimals.'], ['yaxlitlash', 'Verguldan keyin 4 raqam kerak bo‘lgan masalalar ko‘proq.']],
  });

  /* ------------------------------------ проверка задачи ------------------------------------ */
  const fn = (a) => a.map((t) => (LIM) => t.replace(/#/g, LIM.num));
  const V = split({
    grow: fn(['grow: f — quad, well или quad2; scale (больше 0), center и w — по одному числу (у quad2 — по два), shift — число, h — сдвиг от −1 до 1, не ноль (кроме quad2), eta > 0, steps 0–2; числа до #.', 'grow: f — quad, well or quad2; scale (above 0), center and w — one number each (two for quad2), shift — a number, h — a shift from −1 to 1, not zero (except quad2), eta > 0, steps 0–2; numbers up to #.', 'grow: f — quad, well yoki quad2; scale (0 dan katta), center va w — bittadan son (quad2 da ikkitadan), shift — son, h — −1 dan 1 gacha siljish, nol emas (quad2 dan tashqari), eta > 0, steps 0–2; sonlar # gacha.']),
    reg: fn(['reg: loss — mse, mae, huber, logcosh или quantile; x и ys — от 1 до 4 чисел, w и bias — по одному, kappa > 0 для huber, tau от 0 до 1 для quantile, eta > 0, steps 0–2; числа до #.', 'reg: loss — mse, mae, huber, logcosh or quantile; x and ys — 1 to 4 numbers, w and bias — one each, kappa > 0 for huber, tau between 0 and 1 for quantile, eta > 0, steps 0–2; numbers up to #.', 'reg: loss — mse, mae, huber, logcosh yoki quantile; x va ys — 1 dan 4 gacha son, w va bias — bittadan, huber uchun kappa > 0, quantile uchun tau 0 va 1 orasida, eta > 0, steps 0–2; sonlar # gacha.']),
    bin: fn(['bin: loss — bce, mse, wbce, focal, smooth или hinge; x и w — по 1–2 числа, bias — одно, y — 0 или 1; для wbce — omega > 0, для focal — alpha > 0 и gamma от 1 до 5, для smooth — eps от 0 до 0,5; eta > 0, steps 0–2.', 'bin: loss — bce, mse, wbce, focal, smooth or hinge; x and w — 1–2 numbers each, bias — one, y — 0 or 1; wbce needs omega > 0, focal needs alpha > 0 and gamma from 1 to 5, smooth needs eps between 0 and 0.5; eta > 0, steps 0–2.', 'bin: loss — bce, mse, wbce, focal, smooth yoki hinge; x va w — 1–2 tadan son, bias — bitta, y — 0 yoki 1; wbce uchun omega > 0, focal uchun alpha > 0 va 1 dan 5 gacha gamma, smooth uchun eps 0 va 0,5 orasida; eta > 0, steps 0–2.']),
    versus: fn(['versus: z от −8 до 8, y — 0 или 1, eta > 0.', 'versus: z from −8 to 8, y — 0 or 1, eta > 0.', 'versus: z −8 dan 8 gacha, y — 0 yoki 1, eta > 0.']),
    multi: fn(['multi: x — 1–2 числа, W — строка на каждый вход, в строке — число на каждый класс (2–4 класса), bias — по числу на класс, y — номер верного класса с 1; eps (меньше 0,5) или omega (вес на класс) — не вместе; eta > 0, steps 0–2.', 'multi: x — 1–2 numbers, W — a row for every input with a number for every class (2–4 classes), bias — one number per class, y — the number of the right class from 1; eps (below 0.5) or omega (a weight per class), not both; eta > 0, steps 0–2.', 'multi: x — 1–2 son, W — har bir kirishga satr, satrda har bir sinfga son (2–4 sinf), bias — har sinfga bittadan, y — to‘g‘ri sinf raqami 1 dan; eps (0,5 dan kichik) yoki omega (sinf vazni) — birga emas; eta > 0, steps 0–2.']),
    dist: fn(['dist: p и q — по 2–4 положительных числа одинаковой длины, сумма каждого набора — 1.', 'dist: p and q — 2–4 positive numbers each, of the same length, each adding up to 1.', 'dist: p va q — bir xil uzunlikda 2–4 tadan musbat son, har birining yig‘indisi 1.']),
    dice: fn(['dice: x и ys — по 2–4 числа, ys из 0 и 1 и хотя бы одна единица, w и bias — по одному, eps больше 0 и не больше 2, eta > 0, steps 0–2.', 'dice: x and ys — 2–4 numbers each, ys of 0 and 1 with at least one 1, w and bias — one each, eps above 0 and at most 2, eta > 0, steps 0–2.', 'dice: x va ys — 2–4 tadan son, ys 0 va 1 dan, kamida bitta 1, w va bias — bittadan, eps 0 dan katta va 2 dan oshmaydi, eta > 0, steps 0–2.']),
    triplet: fn(['triplet: anchor, positive и negative — по 2 числа, margin > 0, eta > 0, steps 0–2; числа до #.', 'triplet: anchor, positive and negative — 2 numbers each, margin > 0, eta > 0, steps 0–2; numbers up to #.', 'triplet: anchor, positive va negative — 2 tadan son, margin > 0, eta > 0, steps 0–2; sonlar # gacha.']),
    blow: ['Числа слишком велики или не определены: уменьшите веса или шаг.', 'The numbers are too large or undefined: use smaller weights or a smaller step.', 'Sonlar juda katta yoki aniqlanmagan: og‘irliklarni yoki qadamni kichraytiring.'],
    sat: ['Вероятность почти 0 или 1: вручную такое не посчитать. Уменьшите веса.', 'A probability is almost 0 or 1: this cannot be done by hand. Use smaller weights.', 'Ehtimollik deyarli 0 yoki 1: buni qo‘lda hisoblab bo‘lmaydi. Og‘irliklarni kichraytiring.'],
    kink: ['Точка попала на излом функции потерь: производная там не определена. Немного измените числа.', 'The point is exactly on a kink of the loss: the derivative is undefined there. Change the numbers a little.', 'Nuqta yo‘qotish funksiyasi sinig‘iga tushgan: u yerda hosila aniqlanmagan. Sonlarni biroz o‘zgartiring.'],
  });
  MC.lossTexts = MC.lossTexts || {};
  Object.assign(MC.lossTexts, { S, V, WRONG, CATS, CAT_OF, CAT_TEXT, split });
})(typeof window !== 'undefined' ? window : globalThis);
