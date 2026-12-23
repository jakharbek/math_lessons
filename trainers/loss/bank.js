/* =====================================================================================
 * Тренажёр «Функции потерь»: встроенный набор задач. Числа проверяет losstrainer.test.js: каждая задача проходит validate
 * на трёх языках, решается эталоном, типичные ошибки действительно неверны. Слова — на языке страницы (by); числа учебные:
 * подобраны для ручного счёта. В задачах с MAE, Huber, hinge и тройками нет точек излома: производная в них существует.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  /** Данные по языку страницы: общие числа и слова ученика. */
  const by = (s, ...w) => { const f = (x) => Object.assign({}, s, x); return { ru: f(w[0]), en: f(w[1]), uz: f(w[2]) }; };

  MC.lossBank = [
    /* ---------------- куда растёт loss ---------------- */
    {
      key: 'ls-grow-right', kind: 'grow', level: 1, grow: { f: 'quad', a: [1], c: [0], d: 0, w: [3], h: 0.01, eta: 0.1, steps: 1 },
      title: t3('Справа от минимума: loss растёт в «+»', 'Right of the minimum: the loss grows towards “+”', 'Minimumdan o‘ngda: loss «+» tomonga o‘sadi'),
      story: t3('$L(w) = w^2$, вес $w = 3$. Сдвиньте вес чуть вправо и посмотрите, что стало с потерями.', '$L(w) = w^2$, the weight is $w = 3$. Move the weight slightly to the right and see what happens to the loss.', '$L(w) = w^2$, og‘irlik $w = 3$. Og‘irlikni biroz o‘ngga siljitib, yo‘qotish qanday o‘zgarishini ko‘ring.'),
      idea: t3('Плюс у градиента означает: при увеличении веса потери растут — значит, вес уменьшают.', 'A plus sign of the gradient means: the loss grows when the weight increases, so the weight is decreased.', 'Gradiyentdagi plyus: og‘irlik oshsa, yo‘qotish o‘sadi — demak, og‘irlik kamaytiriladi.'),
    },
    {
      key: 'ls-grow-left', kind: 'grow', level: 1, grow: { f: 'quad', a: [1], c: [0], d: 0, w: [-3], h: 0.01, eta: 0.1, steps: 1 },
      title: t3('Слева от минимума: loss растёт в «−»', 'Left of the minimum: the loss grows towards “−”', 'Minimumdan chapda: loss «−» tomonga o‘sadi'),
      story: t3('Та же чаша $L(w) = w^2$, но вес стоит с другой стороны: $w = -3$.', 'The same bowl $L(w) = w^2$, but the weight is on the other side: $w = -3$.', 'O‘sha $L(w) = w^2$ kosa, lekin og‘irlik boshqa tomonda: $w = -3$.'),
      idea: t3('Минус у градиента — потери растут при уменьшении веса. Формула шага та же, а вес идёт вправо.', 'A minus sign of the gradient: the loss grows when the weight decreases. The step formula is the same, yet the weight goes right.', 'Gradiyentdagi minus — og‘irlik kamaysa, yo‘qotish o‘sadi. Qadam formulasi o‘sha, og‘irlik esa o‘ngga yuradi.'),
    },
    {
      key: 'ls-grow-descent', kind: 'grow', level: 2, grow: { f: 'quad', a: [1], c: [2], d: 1, w: [4], h: 0.001, eta: 0.25, steps: 2 },
      title: t3('Спуск к минимуму, где loss не ноль', 'A descent to a minimum where the loss is not zero', 'Loss nol bo‘lmagan minimumga tushish'),
      story: t3('$L(w) = (w - 2)^2 + 1$. Наименьшее значение потерь — единица, а не ноль.', '$L(w) = (w - 2)^2 + 1$. The smallest value of the loss is one, not zero.', '$L(w) = (w - 2)^2 + 1$. Yo‘qotishning eng kichik qiymati — nol emas, bir.'),
      idea: t3('К нулю стремится градиент, а не потери: потери приближаются к своему минимуму.', 'It is the gradient that tends to zero, not the loss: the loss approaches its own minimum.', 'Nolga yo‘qotish emas, gradiyent intiladi: yo‘qotish o‘z minimumiga yaqinlashadi.'),
    },
    {
      key: 'ls-grow-same-formula', kind: 'grow', level: 2, grow: { f: 'quad', a: [1], c: [2], d: 1, w: [1], h: -0.1, eta: 0.25, steps: 2 },
      title: t3('Отрицательная проба h — ответ тот же', 'A negative probe h — the same answer', 'Sinov h manfiy — javob o‘sha'),
      story: t3('Вес стоит левее минимума, и пробный сдвиг тоже сделан влево: $h = -0{,}1$.', 'The weight is left of the minimum, and the trial shift is also to the left: $h = -0.1$.', 'Og‘irlik minimumdan chapda, sinov siljishi ham chapga: $h = -0{,}1$.'),
      idea: t3('Производная — свойство точки, а не направления пробного сдвига.', 'The derivative is a property of the point, not of the direction of the trial shift.', 'Hosila — nuqtaning xossasi, sinov siljishi yo‘nalishiniki emas.'),
    },
    {
      key: 'ls-grow-far', kind: 'grow', level: 2, grow: { f: 'quad', a: [1], c: [0], d: 0, w: [3], h: 0.1, eta: 1.5, steps: 1 },
      title: t3('Слишком длинный шаг', 'A step that is too long', 'Juda uzun qadam'),
      story: t3('Сторона роста найдена верно, но темп обучения $\\eta = 1{,}5$.', 'The growth side is found correctly, but the learning rate is $\\eta = 1.5$.', 'O‘sish tomoni to‘g‘ri topilgan, lekin o‘qitish tezligi $\\eta = 1{,}5$.'),
      idea: t3('Градиент даёт направление, а длину шага — темп обучения: слишком длинный перепрыгивает минимум.', 'The gradient gives the direction, the learning rate — the length of the step: a step that is too long jumps over the minimum.', 'Gradiyent yo‘nalishni, o‘qitish tezligi qadam uzunligini beradi: juda uzun qadam minimumdan sakrab o‘tadi.'),
    },
    {
      key: 'ls-grow-well', kind: 'grow', level: 3, grow: { f: 'well', a: [1], c: [1], d: 0, w: [0.5], h: 0.1, eta: 0.2, steps: 1 },
      title: t3('Две ямы: в какую скатится вес', 'Two wells: which one the weight rolls into', 'Ikki chuqur: og‘irlik qaysi biriga tushadi'),
      story: t3('$L(w) = (w^2 - 1)^2$: минимумы при $w = 1$ и $w = -1$, между ними бугор.', '$L(w) = (w^2 - 1)^2$: minima at $w = 1$ and $w = -1$ with a hump between them.', '$L(w) = (w^2 - 1)^2$: minimumlar $w = 1$ va $w = -1$ da, orasida do‘nglik.'),
      idea: t3('Градиент видит только наклон под ногами: вес идёт в ближайшую яму.', 'The gradient sees only the slope underfoot: the weight goes into the nearest well.', 'Gradiyent faqat oyoq ostidagi qiyalikni ko‘radi: og‘irlik eng yaqin chuqurga boradi.'),
    },
    {
      key: 'ls-grow-two', kind: 'grow', level: 2, grow: { f: 'quad2', a: [1, 2], c: [1, -1], d: 0, w: [3, -2], eta: 0.1, steps: 1 },
      title: t3('Два веса — две стороны', 'Two weights — two sides', 'Ikki og‘irlik — ikki tomon'),
      story: t3('Потери зависят от двух весов. У каждого своя сторона роста, а формула шага одна.', 'The loss depends on two weights. Each has its own growth side, while the step formula is the same.', 'Yo‘qotish ikki og‘irlikka bog‘liq. Har birining o‘sish tomoni o‘ziniki, qadam formulasi esa bitta.'),
      idea: t3('Каждый вес сдвигается против своей частной производной: один влево, другой вправо.', 'Every weight moves against its own partial derivative: one to the left, the other to the right.', 'Har bir og‘irlik o‘z xususiy hosilasiga qarshi siljiydi: biri chapga, ikkinchisi o‘ngga.'),
    },
    /* ---------------- регрессия ---------------- */
    {
      key: 'ls-reg-mse', kind: 'reg', level: 1, reg: { loss: 'mse', x: [1, 2], y: [3, 5], w: 1, b: 0, eta: 0.1, steps: 1 },
      title: t3('MSE по двум точкам', 'MSE over two points', 'Ikki nuqta bo‘yicha MSE'),
      story: t3('Прямая $\\hat y = wx + b$ проходит ниже обеих точек.', 'The line $\\hat y = wx + b$ passes below both points.', '$\\hat y = wx + b$ to‘g‘ri chiziq ikkala nuqtadan pastda o‘tadi.'),
      idea: t3('У MSE сила сигнала пропорциональна ошибке: чем дальше точка, тем сильнее она тянет.', 'With MSE the signal is proportional to the error: the farther the point, the harder it pulls.', 'MSE da signal kuchi xatoga proporsional: nuqta qancha uzoq bo‘lsa, shuncha kuchli tortadi.'),
    },
    {
      key: 'ls-reg-mae', kind: 'reg', level: 1, reg: { loss: 'mae', x: [1, 2, 3], y: [2, 3, 12], w: 1, b: 0.5, eta: 0.3, steps: 1 },
      title: t3('MAE и выброс', 'MAE and an outlier', 'MAE va chetga chiqqan nuqta'),
      story: t3('Третья точка — ошибка в данных: она намного выше остальных.', 'The third point is a data error: it is far above the others.', 'Uchinchi nuqta — ma’lumotdagi xato: u qolganlaridan ancha baland.'),
      idea: t3('У MAE каждая точка тянет одинаково: важен знак ошибки, а не её величина.', 'With MAE every point pulls equally: only the sign of the error matters, not its size.', 'MAE da har bir nuqta bir xil tortadi: xatoning kattaligi emas, ishorasi muhim.'),
    },
    {
      key: 'ls-reg-outlier', kind: 'reg', level: 2, reg: { loss: 'mse', x: [1, 2, 3], y: [2, 3, 12], w: 1, b: 0.5, eta: 0.05, steps: 1 },
      title: t3('Тот же выброс у MSE', 'The same outlier with MSE', 'O‘sha nuqta MSE da'),
      story: t3('Точки те же, что в задаче про MAE. Сравните, какую долю градиента даёт третья.', 'The points are the same as in the MAE problem. Compare what share of the gradient the third one gives.', 'Nuqtalar MAE masalasidagi bilan bir xil. Uchinchisi gradiyentning qancha ulushini berishini solishtiring.'),
      idea: t3('Квадрат усиливает большие ошибки: один выброс управляет всей прямой.', 'The square amplifies large errors: one outlier controls the whole line.', 'Kvadrat katta xatolarni kuchaytiradi: bitta nuqta butun chiziqni boshqaradi.'),
    },
    {
      key: 'ls-reg-huber', kind: 'reg', level: 2, reg: { loss: 'huber', kappa: 1, x: [1, 2, 3], y: [2, 3, 12], w: 1, b: 0.5, eta: 0.3, steps: 1 },
      title: t3('Huber: квадрат вблизи, модуль вдали', 'Huber: a square nearby, a modulus far away', 'Huber: yaqinda kvadrat, uzoqda modul'),
      story: t3('Снова те же точки, порог $\\kappa = 1$. Определите, в какой ветви каждая ошибка.', 'The same points again, the threshold is $\\kappa = 1$. Find which branch every error falls into.', 'Yana o‘sha nuqtalar, chegara $\\kappa = 1$. Har bir xato qaysi tarmoqda ekanini aniqlang.'),
      idea: t3('Huber ограничивает силу выброса порогом $\\kappa$ и остаётся гладкой возле нуля.', 'Huber caps the pull of an outlier at $\\kappa$ and stays smooth near zero.', 'Huber chetki nuqta kuchini $\\kappa$ bilan cheklaydi va nol yaqinida silliq qoladi.'),
    },
    {
      key: 'ls-reg-quantile', kind: 'reg', level: 2, reg: { loss: 'quantile', tau: 0.9, x: [1, 2], y: [4, 2], w: 1, b: 1, eta: 0.5, steps: 1 },
      title: t3('Квантильные потери: недооценка дороже', 'Quantile loss: underestimating costs more', 'Kvantil yo‘qotish: kam baholash qimmatroq'),
      story: t3('Склад предсказывает спрос. Нехватка товара в девять раз дороже излишка: $\\tau = 0{,}9$.', 'A warehouse predicts demand. A shortage costs nine times as much as a surplus: $\\tau = 0.9$.', 'Ombor talabni bashorat qiladi. Tovar yetishmasligi ortiqchasidan to‘qqiz marta qimmat: $\\tau = 0{,}9$.'),
      idea: t3('Функция потерь задаёт цель: здесь предсказание ляжет выше большинства точек, на 90-й перцентиль.', 'The loss defines the goal: here the prediction settles above most points, at the 90th percentile.', 'Yo‘qotish funksiyasi maqsadni belgilaydi: bu yerda bashorat ko‘p nuqtalardan yuqorida, 90-persentilda bo‘ladi.'),
    },
    {
      key: 'ls-reg-logcosh', kind: 'reg', level: 3, reg: { loss: 'logcosh', x: [1, -1], y: [2, 1], w: 1, b: 0.5, eta: 1, steps: 1 },
      title: t3('Гладкая замена модуля: log-cosh', 'A smooth substitute for the modulus: log-cosh', 'Modulning silliq o‘rinbosari: log-cosh'),
      story: t3('Возле нуля эта функция ведёт себя как $e^2/2$, вдали — как $|e| - \\ln 2$.', 'Near zero this function behaves like $e^2/2$, far away — like $|e| - \\ln 2$.', 'Nol yaqinida bu funksiya $e^2/2$ kabi, uzoqda $|e| - \\ln 2$ kabi.'),
      idea: t3('Производная $\\tanh e$ сама ограничивает силу сигнала числами от −1 до 1.', 'The derivative $\\tanh e$ keeps the signal between −1 and 1 by itself.', '$\\tanh e$ hosilasi signal kuchini o‘zi −1 dan 1 gacha cheklaydi.'),
    },
    /* ---------------- нейрон «да / нет» ---------------- */
    {
      key: 'ls-bin-bce', kind: 'bin', level: 1, bin: { loss: 'bce', x: [2], w: [-0.5], b: 0, y: 1, eta: 0.5, steps: 1 },
      title: t3('BCE: модель сказала «нет», а ответ «да»', 'BCE: the model says “no”, the answer is “yes”', 'BCE: model «yo‘q» dedi, javob esa «ha»'),
      story: t3('Письмо — спам ($y = 1$), но нейрон в этом сомневается.', 'The e-mail is spam ($y = 1$), but the neuron doubts it.', 'Xat — spam ($y = 1$), lekin neyron shubhalanadi.'),
      idea: t3('У BCE вся цепочка сворачивается в $a - y$: ошибка доходит до весов без потерь силы.', 'With BCE the whole chain collapses into $a - y$: the error reaches the weights at full strength.', 'BCE da butun zanjir $a - y$ ga aylanadi: xato og‘irliklarga kuchini yo‘qotmay yetadi.'),
    },
    {
      key: 'ls-bin-mse', kind: 'bin', level: 1, bin: { loss: 'mse', x: [2], w: [-0.5], b: 0, y: 1, eta: 0.5, steps: 1 },
      title: t3('Тот же нейрон с MSE', 'The same neuron with MSE', 'O‘sha neyron MSE bilan'),
      story: t3('Нейрон и письмо те же, что в задаче про BCE. Поменялась только функция потерь.', 'The neuron and the e-mail are the same as in the BCE problem. Only the loss has changed.', 'Neyron ham, xat ham BCE masalasidagi bilan bir xil. Faqat yo‘qotish funksiyasi o‘zgardi.'),
      idea: t3('Направление то же, но множитель $a(1 - a)$ ослабляет сигнал.', 'The direction is the same, but the factor $a(1 - a)$ weakens the signal.', 'Yo‘nalish o‘sha, lekin $a(1 - a)$ ko‘paytuvchi signalni zaiflashtiradi.'),
    },
    {
      key: 'ls-bin-weighted', kind: 'bin', level: 2, bin: { loss: 'wbce', omega: 9, x: [1, 2], w: [0.5, -1], b: 0, y: 1, eta: 0.1, steps: 1 },
      title: t3('Редкий класс с весом 9', 'A rare class with the weight 9', 'Vazni 9 bo‘lgan noyob sinf'),
      story: t3('Мошеннических платежей в девять раз меньше обычных. Чтобы модель их не забыла, их ошибку умножают на $\\omega = 9$.', 'Fraudulent payments are nine times rarer than ordinary ones. To keep the model from ignoring them, their error is multiplied by $\\omega = 9$.', 'Firibgar to‘lovlar oddiylaridan to‘qqiz marta kam. Model ularni unutmasligi uchun xatosi $\\omega = 9$ ga ko‘paytiriladi.'),
      idea: t3('Вес класса меняет цель: иначе выгодно всегда отвечать «обычный платёж».', 'A class weight changes the goal: otherwise it pays to always answer “ordinary”.', 'Sinf vazni maqsadni o‘zgartiradi: aks holda doim «oddiy to‘lov» deyish foydali.'),
    },
    {
      key: 'ls-bin-focal', kind: 'bin', level: 3, bin: { loss: 'focal', alpha: 1, gamma: 2, x: [1], w: [1], b: 0.5, y: 1, eta: 0.5, steps: 1 },
      title: t3('Focal loss: лёгкий пример почти молчит', 'Focal loss: an easy example is almost silent', 'Focal loss: oson misol deyarli jim'),
      story: t3('Модель и так уверена в верном ответе. Посмотрите, какой сигнал она получит.', 'The model is already confident in the right answer. See what signal it receives.', 'Model to‘g‘ri javobga shundoq ham ishonadi. U qanday signal olishini ko‘ring.'),
      idea: t3('Множитель $(1 - p_t)^\\gamma$ гасит лёгкие примеры, чтобы редкие трудные были слышны.', 'The factor $(1 - p_t)^\\gamma$ damps easy examples so that the rare hard ones can be heard.', '$(1 - p_t)^\\gamma$ ko‘paytuvchi oson misollarni so‘ndiradi, kam uchraydigan qiyinlari eshitilsin uchun.'),
    },
    {
      key: 'ls-bin-smooth', kind: 'bin', level: 2, bin: { loss: 'smooth', eps: 0.1, x: [1], w: [3], b: 1, y: 1, eta: 1, steps: 1 },
      title: t3('Сглаженный ответ: loss растёт от лишней уверенности', 'A smoothed answer: the loss grows from overconfidence', 'Silliqlangan javob: ortiqcha ishonch lossni oshiradi'),
      story: t3('Вместо $y = 1$ цель чуть меньше единицы. Модель увереннее, чем нужно.', 'Instead of $y = 1$ the target is slightly below one. The model is more confident than it should be.', '$y = 1$ o‘rniga maqsad birdan sal kichik. Model kerakligidan ortiq ishonadi.'),
      idea: t3('Ответ верный, а сторона роста — вправо: сглаживание наказывает и за излишнюю уверенность.', 'The answer is right, yet the loss grows to the right: smoothing punishes overconfidence too.', 'Javob to‘g‘ri, o‘sish tomoni esa o‘ngda: silliqlash ortiqcha ishonch uchun ham jazolaydi.'),
    },
    {
      key: 'ls-bin-hinge', kind: 'bin', level: 2, bin: { loss: 'hinge', x: [1, -1], w: [0.5, 0.25], b: 0, y: 1, eta: 0.5, steps: 2 },
      title: t3('Hinge: до отступа и после него', 'Hinge: before and beyond the margin', 'Hinge: chegaragacha va undan keyin'),
      story: t3('Ответ уже верный по знаку, но до отступа не дотягивает. Сделайте два шага.', 'The sign of the answer is already right, but the margin is not reached. Make two steps.', 'Javob ishorasi to‘g‘ri, lekin chegaraga yetmaydi. Ikki qadam qiling.'),
      idea: t3('За отступом потери и градиент точно равны нулю: такой пример больше не учит.', 'Beyond the margin the loss and the gradient are exactly zero: such an example teaches nothing more.', 'Chegaradan keyin yo‘qotish ham, gradiyent ham aniq nol: bunday misol endi o‘rgatmaydi.'),
    },
    /* ---------------- MSE против BCE ---------------- */
    {
      key: 'ls-versus-75', kind: 'versus', level: 2, versus: { z: -5, y: 1, eta: 1 },
      title: t3('Уверенная ошибка: сигнал слабее в 75 раз', 'A confident mistake: a signal 75 times weaker', 'Ishonchli xato: signal 75 marta zaif'),
      story: t3('Ответ «да», а нейрон почти уверен в «нет»: $z = -5$. Сравните две функции потерь.', 'The answer is “yes”, but the neuron is almost sure of “no”: $z = -5$. Compare the two loss functions.', 'Javob «ha», neyron esa «yo‘q»qa deyarli ishonadi: $z = -5$. Ikki yo‘qotish funksiyasini solishtiring.'),
      idea: t3('Градиент MSE верен, но мал: сигмоида насыщена. Знак тот же, сила — нет.', 'The MSE gradient is correct but small: the sigmoid is saturated. The sign is the same, the strength is not.', 'MSE gradiyenti to‘g‘ri, lekin kichik: sigmoida to‘yingan. Ishora o‘sha, kuch esa boshqa.'),
    },
    {
      key: 'ls-versus-mild', kind: 'versus', level: 1, versus: { z: 1, y: 0, eta: 0.5 },
      title: t3('Небольшая ошибка: разница невелика', 'A small mistake: little difference', 'Kichik xato: farq katta emas'),
      story: t3('Ответ «нет», нейрон слегка склоняется к «да».', 'The answer is “no”, the neuron leans slightly to “yes”.', 'Javob «yo‘q», neyron biroz «ha» tomonga og‘gan.'),
      idea: t3('Пока сигмоида не насыщена, обе функции потерь учат с похожей силой.', 'While the sigmoid is not saturated, both losses teach with similar strength.', 'Sigmoida to‘yinmaguncha ikkala yo‘qotish ham o‘xshash kuch bilan o‘qitadi.'),
    },
    /* ---------------- softmax ---------------- */
    {
      key: 'ls-multi-first', kind: 'multi', level: 2, multi: by({ x: [1, 2], W: [[0.5, 0, -0.5], [0, 0.5, 0]], b: [0, 0, 0.5], y: 1, eta: 0.5, steps: 1 },
        { classes: ['кот', 'пёс', 'лиса'] }, { classes: ['cat', 'dog', 'fox'] }, { classes: ['mushuk', 'it', 'tulki'] }),
      title: t3('Три класса и перекрёстная энтропия', 'Three classes and the cross-entropy', 'Uch sinf va kross-entropiya'),
      story: t3('Модель сильнее всего верит в пса, а на фотографии кот.', 'The model believes most in the dog, but the photo shows a cat.', 'Model ko‘proq itga ishonadi, suratda esa mushuk.'),
      idea: t3('Ошибки оценок в сумме дают ноль: сколько прибавить верному классу, столько забрать у остальных.', 'The errors of the scores add up to zero: what the right class gains the others lose.', 'Baholar xatolari yig‘indisi nol: to‘g‘ri sinfga qancha qo‘shilsa, qolganlaridan shuncha olinadi.'),
    },
    {
      key: 'ls-multi-smooth', kind: 'multi', level: 3, multi: by({ x: [1], W: [[2, 0, -1]], b: [0, 0, 0], y: 1, eta: 0.5, eps: 0.3, steps: 1 },
        { classes: ['да', 'нет', 'не знаю'] }, { classes: ['yes', 'no', 'unsure'] }, { classes: ['ha', 'yo‘q', 'bilmayman'] }),
      title: t3('Сглаживание меток в softmax', 'Label smoothing in softmax', 'Softmaxda belgilarni silliqlash'),
      story: t3('Доля $\\varepsilon = 0{,}3$ раздана всем классам поровну, верному осталось больше всех.', 'The share $\\varepsilon = 0.3$ is spread equally over all classes, the right one keeps the most.', '$\\varepsilon = 0{,}3$ ulush barcha sinflarga teng bo‘lingan, to‘g‘risiga eng ko‘pi qolgan.'),
      idea: t3('Минимум потерь теперь не ноль, а энтропия сглаженного ответа.', 'The minimum of the loss is no longer zero but the entropy of the smoothed target.', 'Yo‘qotish minimumi endi nol emas, silliqlangan javob entropiyasi.'),
    },
    {
      key: 'ls-multi-weights', kind: 'multi', level: 2, multi: by({ x: [1], W: [[1, 0]], b: [0, 0], y: 2, omega: [0.5, 3], eta: 0.2, steps: 1 },
        { classes: ['здоров', 'болен'] }, { classes: ['healthy', 'ill'] }, { classes: ['sog‘lom', 'kasal'] }),
      title: t3('Веса классов: пропустить больного дороже', 'Class weights: missing an ill patient costs more', 'Sinf vaznlari: kasalni o‘tkazib yuborish qimmatroq'),
      story: t3('Больных мало, и пропустить их опасно: вес класса «болен» — 3, «здоров» — 0,5.', 'Ill patients are few and missing them is dangerous: the weight of “ill” is 3, of “healthy” — 0.5.', 'Kasallar kam va ularni o‘tkazib yuborish xavfli: «kasal» sinfi vazni 3, «sog‘lom»niki 0,5.'),
      idea: t3('Вес верного класса умножает и потери, и все градиенты примера.', 'The weight of the right class multiplies both the loss and all gradients of the example.', 'To‘g‘ri sinf vazni yo‘qotishni ham, misolning barcha gradiyentlarini ham ko‘paytiradi.'),
    },
    /* ---------------- распределения ---------------- */
    {
      key: 'ls-dist-coin', kind: 'dist', level: 1, dist: by({ p: [0.5, 0.5], q: [0.8, 0.2] },
        { labels: ['орёл', 'решка'] }, { labels: ['heads', 'tails'] }, { labels: ['gerb', 'raqam'] }),
      title: t3('Честная монета и ошибочная модель', 'A fair coin and a wrong model', 'Halol tanga va xato model'),
      story: t3('Монета честная, а модель думает, что орёл выпадает в 80 % бросков.', 'The coin is fair, but the model thinks that heads come up in 80% of the tosses.', 'Tanga halol, model esa gerb 80 % hollarda tushadi deb o‘ylaydi.'),
      idea: t3('Перекрёстная энтропия не опускается ниже энтропии данных; лишнее — это KL.', 'The cross-entropy never falls below the entropy of the data; the excess is the KL.', 'Kross-entropiya ma’lumotlar entropiyasidan pastga tushmaydi; ortiqchasi — KL.'),
    },
    {
      key: 'ls-dist-asym', kind: 'dist', level: 2, dist: by({ p: [0.7, 0.2, 0.1], q: [0.4, 0.4, 0.2] },
        { labels: ['солнце', 'дождь', 'снег'] }, { labels: ['sun', 'rain', 'snow'] }, { labels: ['quyosh', 'yomg‘ir', 'qor'] }),
      title: t3('KL в одну сторону и в другую', 'KL one way and the other', 'KL bir tomonga va ikkinchi tomonga'),
      story: t3('$p$ — настоящая погода, $q$ — прогноз. Посчитайте расхождение в обе стороны.', '$p$ is the real weather, $q$ is the forecast. Compute the divergence both ways.', '$p$ — haqiqiy ob-havo, $q$ — prognoz. Farqni ikki tomonga hisoblang.'),
      idea: t3('KL — не расстояние: от $p$ к $q$ и от $q$ к $p$ получаются разные числа.', 'KL is not a distance: from $p$ to $q$ and from $q$ to $p$ it gives different numbers.', 'KL — masofa emas: $p$ dan $q$ ga va $q$ dan $p$ ga turli sonlar chiqadi.'),
    },
    /* ---------------- Dice ---------------- */
    {
      key: 'ls-dice-rare', kind: 'dice', level: 3, dice: { x: [2, 0, -1, -1], y: [1, 0, 0, 0], w: 0.5, b: -1, eps: 1, eta: 1, steps: 1 },
      title: t3('Один пиксель опухоли из четырёх', 'One tumour pixel out of four', 'To‘rttadan bitta o‘sma pikseli'),
      story: t3('На снимке опухоль занимает один пиксель. Ответ «везде фон» верен на 75 %, но бесполезен.', 'The tumour takes one pixel of the image. The answer “all background” is 75% correct but useless.', 'Suratda o‘sma bitta pikselni egallaydi. «Hammasi fon» javobi 75 % to‘g‘ri, lekin foydasiz.'),
      idea: t3('Dice смотрит на пересечение с нужной областью, поэтому фон не заглушает редкий класс.', 'Dice looks at the overlap with the target area, so the background does not drown the rare class.', 'Dice kerakli soha bilan kesishmaga qaraydi, shuning uchun fon noyob sinfni bosib ketmaydi.'),
    },
    {
      key: 'ls-dice-two', kind: 'dice', level: 2, dice: { x: [1, -1], y: [1, 0], w: 1, b: 0, eps: 1, eta: 1, steps: 0 },
      title: t3('Dice на двух пикселях', 'Dice on two pixels', 'Ikki pikselda Dice'),
      story: t3('Первый пиксель принадлежит объекту, второй — фону.', 'The first pixel belongs to the object, the second one — to the background.', 'Birinchi piksel obyektga, ikkinchisi fonga tegishli.'),
      idea: t3('Потери считают по всей картинке сразу: пиксели связаны через общие суммы.', 'The loss is computed over the whole picture: the pixels are linked by common sums.', 'Yo‘qotish butun surat bo‘yicha hisoblanadi: piksellar umumiy yig‘indilar orqali bog‘langan.'),
    },
    /* ---------------- тройки ---------------- */
    {
      key: 'ls-triplet-pull', kind: 'triplet', level: 2, triplet: by({ a: [0, 0], p: [2, 0], n: [1, 1], m: 1, eta: 0.1, steps: 1 },
        { labels: ['Анна', 'Анна 2', 'Борис'] }, { labels: ['Anna', 'Anna 2', 'Boris'] }, { labels: ['Anna', 'Anna 2', 'Boris'] }),
      title: t3('Два снимка Анны и один Бориса', 'Two photos of Anna and one of Boris', 'Annaning ikki surati va Borisniki'),
      story: t3('Чужой вектор оказался ближе к якорю, чем свой. Подтяните своего и оттолкните чужого.', 'The other person’s vector is closer to the anchor than the same person’s. Pull one in and push the other away.', 'Begona vektor langarga o‘zinikidan yaqinroq. O‘zinikini torting, begonani itaring.'),
      idea: t3('Здесь нет верного числа: потери задают только, что свой должен быть ближе чужого на отступ.', 'There is no right number here: the loss only demands that the same is closer than the other by the margin.', 'Bu yerda to‘g‘ri son yo‘q: yo‘qotish faqat o‘ziniki begonadan chegara miqdorida yaqin bo‘lishini talab qiladi.'),
    },
    {
      key: 'ls-triplet-zero', kind: 'triplet', level: 1, triplet: by({ a: [0, 0], p: [1, 0], n: [2, 1], m: 1, eta: 0.5, steps: 1 },
        { labels: ['якорь', 'свой', 'чужой'] }, { labels: ['anchor', 'same', 'other'] }, { labels: ['langar', 'o‘zi', 'begona'] }),
      title: t3('Лёгкая тройка: учиться нечему', 'An easy triplet: nothing to learn', 'Oson uchlik: o‘rganadigan narsa yo‘q'),
      story: t3('Чужой и так далеко. Что будет с градиентами?', 'The other one is already far away. What happens to the gradients?', 'Begona shundoq ham uzoq. Gradiyentlar bilan nima bo‘ladi?'),
      idea: t3('Нулевые потери — нулевой градиент: поэтому для обучения отбирают трудные тройки.', 'A zero loss means a zero gradient: this is why hard triplets are mined for training.', 'Nol yo‘qotish — nol gradiyent: shuning uchun o‘qitishga qiyin uchliklar tanlanadi.'),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
