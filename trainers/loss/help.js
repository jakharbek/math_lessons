/* =====================================================================================
 * Тренажёр «Функции потерь»: справка каждого поля ответа и «что проверить» при неузнанной ошибке — на трёх языках.
 * Запись: rule — формула, exIn (строка или [ru, en, uz]) и ex — пример на своих числах, ru | en | uz — [название, что это,
 * [как считать], частая ошибка, что проверить]. ALIAS — поля с одинаковой справкой. Подключается после loss.js, до texts.js.
 * TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const F = {
    /* ---------------- куда растёт loss ---------------- */
    shift: {
      rule: R`s = w - c \quad\text{или}\quad s = w^2 - c`, ruleEn: R`s = w - c \quad\text{or}\quad s = w^2 - c`, ruleUz: R`s = w - c \quad\text{yoki}\quad s = w^2 - c`, exIn: R`$w = 5,\ c = 2$`, ex: [R`s = 5 - 2 = 3`],
      ru: ['Отступ $s$', 'Насколько вес отошёл от центра чаши. Знак показывает сторону: минус — левее, плюс — правее.', ['Подставьте вес в формулу из условия.', 'Вычтите $c$.'], 'Порядок важен: из веса вычитают центр, а не наоборот.', 'Проверьте порядок вычитания и знак $c$.'],
      en: ['The distance $s$', 'How far the weight is from the centre of the bowl. The sign shows the side: minus — left of it, plus — right.', ['Substitute the weight into the formula of the problem.', 'Subtract $c$.'], 'The order matters: the centre is subtracted from the weight, not the other way round.', 'Check the order of the subtraction and the sign of $c$.'],
      uz: ['Masofa $s$', 'Og‘irlik kosa markazidan qancha uzoqlashgan. Ishora tomonni ko‘rsatadi: minus — chapda, plyus — o‘ngda.', ['Og‘irlikni shartdagi formulaga qo‘ying.', '$c$ ni ayiring.'], 'Tartib muhim: og‘irlikdan markaz ayiriladi, aksincha emas.', 'Ayirish tartibini va $c$ ishorasini tekshiring.'],
    },
    lgrow: {
      rule: R`L = a\,s^2 + d`, exIn: R`$a = 2,\ s = -3,\ d = 1$`, ex: [R`L = 2\cdot(-3)^2 + 1 = 19`],
      ru: ['Потери $L$', 'Одно число: насколько плохо работает модель при этих весах.', ['Возведите отступ в квадрат: знак пропадёт.', 'Умножьте на $a$ и прибавьте $d$.', 'Если весов два — сложите слагаемые обоих.'], 'Квадрат отрицательного числа положителен.', 'Проверьте квадрат, множитель и свободное слагаемое.'],
      en: ['The loss $L$', 'One number: how badly the model works with these weights.', ['Square the distance: the sign disappears.', 'Multiply by $a$ and add $d$.', 'If there are two weights, add the terms of both.'], 'The square of a negative number is positive.', 'Check the square, the factor and the constant term.'],
      uz: ['Yo‘qotish $L$', 'Bitta son: model shu og‘irliklar bilan qanchalik yomon ishlaydi.', ['Masofani kvadratga oshiring: ishora yo‘qoladi.', '$a$ ga ko‘paytirib, $d$ ni qo‘shing.', 'Og‘irlik ikkita bo‘lsa, ikkala hadni qo‘shing.'], 'Manfiy son kvadrati musbat.', 'Kvadratni, ko‘paytuvchini va ozod hadni tekshiring.'],
    },
    moved: {
      rule: R`w_h = w + h`, exIn: R`$w = 2,\ h = -0{,}1$`, ex: [R`w_h = 2 + (-0{,}1) = 1{,}9`],
      ru: ['Сдвинутый вес', 'Пробный сдвиг: веса ещё не меняют, а только спрашивают «что было бы, если».', ['Прибавьте $h$ вместе со знаком.'], '$h$ бывает и отрицательным: тогда сдвиг влево.', 'Прибавьте $h$ со своим знаком.'],
      en: ['The shifted weight', 'A trial shift: the weights do not change yet, we only ask “what if”.', ['Add $h$ together with its sign.'], '$h$ may be negative: then the shift is to the left.', 'Add $h$ with its own sign.'],
      uz: ['Siljitilgan og‘irlik', 'Sinov siljishi: og‘irlik hali o‘zgarmaydi, faqat «agar shunday bo‘lsa-chi» deb so‘raymiz.', ['$h$ ni ishorasi bilan qo‘shing.'], '$h$ manfiy bo‘lishi mumkin: unda siljish chapga.', '$h$ ni o‘z ishorasi bilan qo‘shing.'],
    },
    lossh: {
      rule: R`L_h = L(w + h)`, exIn: R`$L(w) = w^2,\ w_h = 1{,}9$`, ex: [R`L_h = 1{,}9^2 = 3{,}61`],
      ru: ['Потери после сдвига', 'Та же функция потерь, но в соседней точке.', ['Подставьте $w_h$ вместо $w$ в формулу потерь.'], 'Прибавляют $h$ к весу, а не к потерям. Здесь нужны все знаки после запятой.', 'Подставьте сдвинутый вес в ту же формулу и не округляйте.'],
      en: ['The loss after the shift', 'The same loss function at the neighbouring point.', ['Substitute $w_h$ for $w$ in the formula of the loss.'], '$h$ is added to the weight, not to the loss. All decimals are needed here.', 'Substitute the shifted weight into the same formula and do not round.'],
      uz: ['Siljishdan keyingi yo‘qotish', 'O‘sha yo‘qotish funksiyasi, faqat qo‘shni nuqtada.', ['Yo‘qotish formulasida $w$ o‘rniga $w_h$ ni qo‘ying.'], '$h$ yo‘qotishga emas, og‘irlikka qo‘shiladi. Bu yerda verguldan keyingi barcha raqamlar kerak.', 'Siljitilgan og‘irlikni o‘sha formulaga qo‘ying va yaxlitlamang.'],
    },
    quot: {
      rule: R`k = \frac{L(w + h) - L(w)}{h}`, exIn: R`$L = 4,\ L_h = 3{,}61,\ h = -0{,}1$`, ex: [R`k = \frac{3{,}61 - 4}{-0{,}1} = 3{,}9`],
      ru: ['Скорость изменения потерь', 'На сколько изменились бы потери при сдвиге веса на единицу, если бы скорость не менялась.', ['Найдите разность: новые потери минус старые.', 'Разделите на $h$ вместе со знаком.'], 'Это скорость, а не само изменение. При $h < 0$ минус в знаменателе возвращает верный знак.', 'Проверьте порядок разности и знак $h$ в знаменателе.'],
      en: ['The rate of change of the loss', 'How much the loss would change per unit of the weight if the rate stayed the same.', ['Find the difference: the new loss minus the old one.', 'Divide by $h$ together with its sign.'], 'This is a rate, not the change itself. For $h < 0$ the minus in the denominator restores the right sign.', 'Check the order of the difference and the sign of $h$ in the denominator.'],
      uz: ['Yo‘qotishning o‘zgarish tezligi', 'Tezlik o‘zgarmasa, og‘irlik birga siljiganda yo‘qotish qancha o‘zgarar edi.', ['Ayirmani toping: yangi yo‘qotish minus eskisi.', '$h$ ga ishorasi bilan bo‘ling.'], 'Bu tezlik, o‘zgarishning o‘zi emas. $h < 0$ da maxrajdagi minus to‘g‘ri ishorani qaytaradi.', 'Ayirma tartibini va maxrajdagi $h$ ishorasini tekshiring.'],
    },
    dloss: {
      rule: R`\Delta L = L_{\text{нов}} - L_{\text{стар}}`, ruleEn: R`\Delta L = L_{\text{new}} - L_{\text{old}}`, ruleUz: R`\Delta L = L_{\text{yangi}} - L_{\text{eski}}`, exIn: ['было 5, стало 3', 'it was 5, now it is 3', '5 edi, 3 bo‘ldi'], ex: [R`\Delta L = 3 - 5 = -2`],
      ru: ['Как изменились потери', 'Настоящее изменение потерь после шага.', ['Из новых потерь вычтите прежние.'], 'Минус — это успех: потери уменьшились.', 'Новое значение минус прежнее.'],
      en: ['How the loss changed', 'The real change of the loss after the step.', ['Subtract the previous loss from the new one.'], 'A minus is a success: the loss went down.', 'The new value minus the previous one.'],
      uz: ['Yo‘qotish qanday o‘zgardi', 'Qadamdan keyin yo‘qotishning haqiqiy o‘zgarishi.', ['Yangi yo‘qotishdan avvalgisini ayiring.'], 'Minus — bu muvaffaqiyat: yo‘qotish kamaydi.', 'Yangi qiymat minus avvalgisi.'],
    },
    dpred: {
      rule: R`\Delta L \approx \frac{\partial L}{\partial w}\cdot\Delta w = -\eta\left(\frac{\partial L}{\partial w}\right)^2`, exIn: R`$\eta = 0{,}1,\ \frac{\partial L}{\partial w} = -4$`, ex: [R`-0{,}1\cdot(-4)^2 = -1{,}6`],
      ru: ['Что обещала производная', 'Оценка изменения потерь по наклону. Квадрат не бывает отрицательным, поэтому результат никогда не положителен — при любом знаке градиента.', ['Возведите градиент в квадрат.', 'Умножьте на $-\\eta$.', 'Если весов два — сложите квадраты.'], 'Оценка точна только для маленького шага.', 'Проверьте квадрат градиента и минус перед $\\eta$.'],
      en: ['What the derivative promised', 'An estimate of the change by the slope. A square is never negative, so the result is never positive — for any sign of the gradient.', ['Square the gradient.', 'Multiply by $-\\eta$.', 'If there are two weights, add the squares.'], 'The estimate is accurate only for a small step.', 'Check the square of the gradient and the minus before $\\eta$.'],
      uz: ['Hosila nima va’da qilgan edi', 'O‘zgarishni qiyalik bo‘yicha baholash. Kvadrat manfiy bo‘lmaydi, shuning uchun natija hech qachon musbat emas — gradiyent ishorasi qanday bo‘lmasin.', ['Gradiyentni kvadratga oshiring.', '$-\\eta$ ga ko‘paytiring.', 'Og‘irlik ikkita bo‘lsa, kvadratlarni qo‘shing.'], 'Baho faqat kichik qadamda aniq.', 'Gradiyent kvadratini va $\\eta$ oldidagi minusni tekshiring.'],
    },
    gshift: {
      rule: R`\frac{\partial L}{\partial s} = 2a\,s`, exIn: R`$a = 2,\ s = -3$`, ex: [R`\frac{\partial L}{\partial s} = 2\cdot 2\cdot(-3) = -12`],
      ru: ['Производная по отступу', 'Внешнее звено цепочки: производная квадрата.', ['Умножьте отступ на 2 и на $a$.'], 'Знак отступа сохраняется: слева от центра производная отрицательна.', 'Проверьте двойку и множитель $a$.'],
      en: ['The derivative with respect to the distance', 'The outer link of the chain: the derivative of a square.', ['Multiply the distance by 2 and by $a$.'], 'The sign of the distance stays: left of the centre the derivative is negative.', 'Check the two and the factor $a$.'],
      uz: ['Masofa bo‘yicha hosila', 'Zanjirning tashqi bo‘g‘ini: kvadrat hosilasi.', ['Masofani 2 ga va $a$ ga ko‘paytiring.'], 'Masofa ishorasi saqlanadi: markazdan chapda hosila manfiy.', '2 ni va $a$ ko‘paytuvchini tekshiring.'],
    },
    gwgrow: {
      rule: R`\frac{\partial L}{\partial w} = \frac{\partial L}{\partial s}\cdot\frac{\partial s}{\partial w}`, exIn: R`$s = w^2 - 1,\ w = 2,\ \frac{\partial L}{\partial s} = 6$`, ex: [R`\frac{\partial L}{\partial w} = 6\cdot 2\cdot 2 = 24`],
      ru: ['Градиент по весу', 'Наклон потерь в текущей точке: насколько быстро они растут, если вес увеличивать.', ['Возьмите производную внешнего квадрата.', 'Умножьте на производную отступа по весу: 1 для $w - c$ или $2w$ для $w^2 - c$.'], 'Плюс — потери растут вправо, минус — растут влево.', 'Сравните с разностным отношением: числа должны почти совпасть.'],
      en: ['The gradient with respect to the weight', 'The slope of the loss at the current point: how fast it grows if the weight increases.', ['Take the derivative of the outer square.', 'Multiply by the derivative of the distance: 1 for $w - c$ or $2w$ for $w^2 - c$.'], 'Plus — the loss grows to the right, minus — to the left.', 'Compare with the difference quotient: the numbers must almost coincide.'],
      uz: ['Og‘irlik bo‘yicha gradiyent', 'Joriy nuqtadagi qiyalik: og‘irlik oshirilsa, yo‘qotish qanchalik tez o‘sadi.', ['Tashqi kvadrat hosilasini oling.', 'Masofaning og‘irlik bo‘yicha hosilasiga ko‘paytiring: $w - c$ uchun 1, $w^2 - c$ uchun $2w$.'], 'Plyus — yo‘qotish o‘ngga, minus — chapga o‘sadi.', 'Ayirmali nisbat bilan solishtiring: sonlar deyarli teng bo‘lishi kerak.'],
    },
    side: {
      rule: R`\frac{\partial L}{\partial w} > 0:\ \text{вправо},\qquad \frac{\partial L}{\partial w} < 0:\ \text{влево}`, ruleEn: R`\frac{\partial L}{\partial w} > 0:\ \text{right},\qquad \frac{\partial L}{\partial w} < 0:\ \text{left}`, ruleUz: R`\frac{\partial L}{\partial w} > 0:\ \text{o‘ngga},\qquad \frac{\partial L}{\partial w} < 0:\ \text{chapga}`, exIn: R`$\frac{\partial L}{\partial w} = -4$`, ex: [R`L(w - 0{,}1) > L(w) > L(w + 0{,}1)`],
      ru: ['Куда растут потери', 'Сторона, в которую нужно сдвинуть вес, чтобы стало хуже. Её отсчитывают от самого веса, а не от нуля на оси.', ['Посмотрите на знак градиента.', 'Плюс — хуже справа, минус — хуже слева, ноль — ровно.'], 'Шаг обучения всегда идёт в другую сторону — сам, без проверки условия.', 'Посмотрите на знак градиента этого веса: он отвечает на вопрос «что будет, если увеличить».'],
      en: ['Which way the loss grows', 'The side to move the weight to in order to make things worse. It is counted from the weight itself, not from zero on the axis.', ['Look at the sign of the gradient.', 'Plus — worse on the right, minus — worse on the left, zero — flat.'], 'The training step always goes the other way — by itself, without checking a condition.', 'Look at the sign of the gradient of this weight: it answers the question “what if it increases”.'],
      uz: ['Yo‘qotish qaysi tomonga o‘sadi', 'Yomonroq bo‘lishi uchun og‘irlikni siljitish kerak bo‘lgan tomon. U o‘qdagi noldan emas, og‘irlikning o‘zidan hisoblanadi.', ['Gradiyent ishorasiga qarang.', 'Plyus — o‘ngda yomonroq, minus — chapda yomonroq, nol — tekis.'], 'O‘qitish qadami doim boshqa tomonga boradi — o‘zi, shart tekshirmasdan.', 'Shu og‘irlik gradiyenti ishorasiga qarang: u «oshirilsa nima bo‘ladi» degan savolga javob beradi.'],
    },
    newAll: {
      rule: R`\theta_{\text{нов}} = \theta + \left(-\eta\,\frac{\partial L}{\partial\theta}\right)`, ruleEn: R`\theta_{\text{new}} = \theta + \left(-\eta\,\frac{\partial L}{\partial\theta}\right)`, ruleUz: R`\theta_{\text{yangi}} = \theta + \left(-\eta\,\frac{\partial L}{\partial\theta}\right)`, exIn: R`$\theta = 0{,}5,\ \eta = 0{,}1,\ \frac{\partial L}{\partial\theta} = -2$`, ex: [R`\theta_1 = 0{,}5 + (-0{,}1\cdot(-2)) = 0{,}5 + 0{,}2 = 0{,}7`],
      ru: ['Новое значение параметра', 'Старое значение плюс сдвиг. Сдвиг всегда направлен против роста потерь.', ['Посчитайте сдвиг: $-\\eta$, умноженное на градиент.', 'Прибавьте его к старому значению вместе со знаком.'], 'При отрицательном градиенте сдвиг положителен: минус на минус. Никакого «если» не нужно.', 'Сначала посчитайте сдвиг со знаком, потом прибавьте.'],
      en: ['The new value of the parameter', 'The old value plus the shift. The shift always points against the growth of the loss.', ['Compute the shift: $-\\eta$ times the gradient.', 'Add it to the old value together with its sign.'], 'For a negative gradient the shift is positive: minus times minus. No “if” is needed.', 'First compute the shift with its sign, then add it.'],
      uz: ['Parametrning yangi qiymati', 'Eski qiymat plyus siljish. Siljish doim yo‘qotish o‘sishiga qarshi yo‘nalgan.', ['Siljishni hisoblang: $-\\eta$ gradiyentga ko‘paytiriladi.', 'Uni ishorasi bilan eski qiymatga qo‘shing.'], 'Gradiyent manfiy bo‘lsa, siljish musbat: minus karra minus. Hech qanday «agar» kerak emas.', 'Avval siljishni ishorasi bilan hisoblang, keyin qo‘shing.'],
    },
    /* ---------------- регрессия ---------------- */
    pred: {
      rule: R`\hat y_i = w\,x_i + b`, exIn: R`$w = 2,\ x_i = 3,\ b = -1$`, ex: [R`\hat y_i = 2\cdot 3 - 1 = 5`],
      ru: ['Предсказание $\\hat y_i$', 'Что модель отвечает для точки $x_i$.', ['Умножьте вес на $x_i$.', 'Прибавьте сдвиг $b$.'], 'Вес и сдвиг общие для всех точек.', 'Проверьте произведение и сдвиг.'],
      en: ['The prediction $\\hat y_i$', 'What the model answers for the point $x_i$.', ['Multiply the weight by $x_i$.', 'Add the bias $b$.'], 'The weight and the bias are shared by all points.', 'Check the product and the bias.'],
      uz: ['Bashorat $\\hat y_i$', 'Model $x_i$ nuqta uchun nima javob beradi.', ['Og‘irlikni $x_i$ ga ko‘paytiring.', '$b$ siljishni qo‘shing.'], 'Og‘irlik va siljish barcha nuqtalar uchun umumiy.', 'Ko‘paytmani va siljishni tekshiring.'],
    },
    err: {
      rule: R`e_i = \hat y_i - y_i`, exIn: R`$\hat y_i = 5,\ y_i = 7$`, ex: [R`e_i = 5 - 7 = -2`],
      ru: ['Ошибка $e_i$', 'Предсказание минус верное значение. Минус — недооценка, плюс — переоценка.', ['Вычтите верное значение из предсказания.'], 'В обратном порядке знак всех градиентов перевернётся.', 'Из предсказания вычитают верное значение.'],
      en: ['The error $e_i$', 'The prediction minus the true value. Minus — too low, plus — too high.', ['Subtract the true value from the prediction.'], 'In the reverse order all gradients change their signs.', 'The true value is subtracted from the prediction.'],
      uz: ['Xato $e_i$', 'Bashorat minus haqiqiy qiymat. Minus — kam baholangan, plyus — ortiqcha.', ['Bashoratdan haqiqiy qiymatni ayiring.'], 'Teskari tartibda barcha gradiyentlar ishorasi almashadi.', 'Bashoratdan haqiqiy qiymat ayiriladi.'],
    },
    pt_mse: {
      rule: R`\ell_i = e_i^2`, exIn: R`$e_i = -3$`, ex: [R`\ell_i = (-3)^2 = 9`],
      ru: ['Квадрат ошибки', 'Штраф одной точки в MSE.', ['Возведите ошибку в квадрат.'], 'Ошибка вдвое больше стоит вчетверо дороже.', 'Проверьте квадрат: результат не бывает отрицательным.'],
      en: ['The squared error', 'The penalty of one point in MSE.', ['Square the error.'], 'An error twice as large costs four times as much.', 'Check the square: the result is never negative.'],
      uz: ['Xato kvadrati', 'MSE da bitta nuqta jarimasi.', ['Xatoni kvadratga oshiring.'], 'Ikki baravar katta xato to‘rt baravar qimmat.', 'Kvadratni tekshiring: natija manfiy bo‘lmaydi.'],
    },
    pt_mae: {
      rule: R`\ell_i = |e_i|`, exIn: R`$e_i = -3$`, ex: [R`\ell_i = |-3| = 3`],
      ru: ['Модуль ошибки', 'Штраф одной точки в MAE.', ['Отбросьте знак ошибки.'], 'Штраф растёт равномерно: ошибка вдвое больше — вдвое дороже.', 'Нужен модуль: без знака и без квадрата.'],
      en: ['The absolute error', 'The penalty of one point in MAE.', ['Drop the sign of the error.'], 'The penalty grows evenly: twice the error costs twice as much.', 'The absolute value is needed: no sign and no square.'],
      uz: ['Xato moduli', 'MAE da bitta nuqta jarimasi.', ['Xato ishorasini tashlang.'], 'Jarima tekis o‘sadi: xato ikki baravar bo‘lsa, narxi ham ikki baravar.', 'Modul kerak: ishorasiz va kvadratsiz.'],
    },
    pt_huber: {
      rule: R`\ell_i = \begin{cases}\tfrac12 e_i^2, & |e_i| \le \kappa\\ \kappa\left(|e_i| - \tfrac{\kappa}{2}\right), & |e_i| > \kappa\end{cases}`, exIn: R`$\kappa = 2,\ e_i = -5$`, ex: [R`|-5| > 2:\quad \ell_i = 2\cdot(5 - 1) = 8`],
      ru: ['Потери Huber', 'Вблизи нуля — квадрат, вдали — прямая. Куски сшиты без излома.', [R`Сравните $|e_i|$ с $\kappa$.`, 'Выберите строку формулы и подставьте.'], 'У квадрата здесь множитель ½: иначе куски не сойдутся.', R`Сначала сравните $|e_i|$ с $\kappa$, потом берите формулу.`],
      en: ['The Huber loss', 'A square near zero, a straight line far away. The pieces join without a kink.', [R`Compare $|e_i|$ with $\kappa$.`, 'Choose the line of the formula and substitute.'], 'The square has the factor ½ here: otherwise the pieces do not meet.', R`First compare $|e_i|$ with $\kappa$, then take the formula.`],
      uz: ['Huber yo‘qotishi', 'Nol yaqinida kvadrat, uzoqda to‘g‘ri chiziq. Bo‘laklar sinmasdan ulanadi.', [R`$|e_i|$ ni $\kappa$ bilan solishtiring.`, 'Formula satrini tanlab, qo‘ying.'], 'Bu yerda kvadratda ½ ko‘paytuvchi bor: aks holda bo‘laklar uchrashmaydi.', R`Avval $|e_i|$ ni $\kappa$ bilan solishtiring, keyin formulani oling.`],
    },
    pt_logcosh: {
      rule: R`\ell_i = \ln\cosh e_i,\quad \cosh e = \frac{e^{e} + e^{-e}}{2}`, exIn: R`$e_i = 1$`, ex: [R`\ln\cosh 1 = \ln 1{,}5431 = 0{,}4338`],
      ru: ['Потери log-cosh', 'Гладкая функция: возле нуля почти $e^2/2$, вдали почти $|e| - \\ln 2$.', ['Найдите гиперболический косинус ошибки.', 'Возьмите натуральный логарифм.'], 'Гиперболический косинус чётный: знак ошибки не важен.', 'Проверьте, что взят cosh, а не cos, и затем ln.'],
      en: ['The log-cosh loss', 'A smooth function: almost $e^2/2$ near zero and almost $|e| - \\ln 2$ far away.', ['Find the hyperbolic cosine of the error.', 'Take the natural logarithm.'], 'The hyperbolic cosine is even: the sign of the error does not matter.', 'Check that it is cosh, not cos, and then ln.'],
      uz: ['Log-cosh yo‘qotishi', 'Silliq funksiya: nol yaqinida deyarli $e^2/2$, uzoqda deyarli $|e| - \\ln 2$.', ['Xatoning giperbolik kosinusini toping.', 'Natural logarifmini oling.'], 'Giperbolik kosinus juft: xato ishorasi muhim emas.', 'cos emas, cosh olinganini, keyin ln ni tekshiring.'],
    },
    pt_quantile: {
      rule: R`\ell_i = \begin{cases}-\tau\,e_i, & e_i < 0\\ (1 - \tau)\,e_i, & e_i > 0\end{cases}`, exIn: R`$\tau = 0{,}8,\ e_i = -2$`, ex: [R`\ell_i = -0{,}8\cdot(-2) = 1{,}6`],
      ru: ['Квантильные потери', 'Недооценка и переоценка стоят по-разному.', ['Посмотрите на знак ошибки.', R`Недооценка ($e_i < 0$) — множитель $\tau$, переоценка — $1 - \tau$.`], 'Штраф всегда положителен: у недооценки минус гасит знак ошибки.', R`По знаку ошибки выберите множитель: $\tau$ или $1 - \tau$.`],
      en: ['The quantile loss', 'Underestimating and overestimating cost differently.', ['Look at the sign of the error.', R`Too low ($e_i < 0$) — the factor $\tau$, too high — $1 - \tau$.`], 'The penalty is always positive: for a low prediction the minus cancels the sign of the error.', R`Choose the factor by the sign of the error: $\tau$ or $1 - \tau$.`],
      uz: ['Kvantil yo‘qotish', 'Kam va ortiqcha baholash narxi turlicha.', ['Xato ishorasiga qarang.', R`Kam baholash ($e_i < 0$) — $\tau$ ko‘paytuvchi, ortiqcha — $1 - \tau$.`], 'Jarima doim musbat: kam baholashda minus xato ishorasini yo‘qotadi.', R`Xato ishorasiga ko‘ra ko‘paytuvchini tanlang: $\tau$ yoki $1 - \tau$.`],
    },
    lmean: {
      rule: R`L = \frac1m\sum_{i=1}^{m}\ell_i`, exIn: R`$\ell = (4;\ 1;\ 1)$`, ex: [R`L = \frac{4 + 1 + 1}{3} = 2`],
      ru: ['Потери по всем точкам', 'Средний штраф: одно число на весь набор.', ['Сложите штрафы точек.', 'Разделите на число точек.'], 'Среднее, а не сумма: иначе потери зависели бы от размера набора.', 'Проверьте деление на число точек.'],
      en: ['The loss over all points', 'The mean penalty: one number for the whole set.', ['Add the penalties of the points.', 'Divide by the number of points.'], 'A mean, not a sum: otherwise the loss would depend on the size of the set.', 'Check the division by the number of points.'],
      uz: ['Barcha nuqtalar bo‘yicha yo‘qotish', 'O‘rtacha jarima: butun to‘plamga bitta son.', ['Nuqtalar jarimalarini qo‘shing.', 'Nuqtalar soniga bo‘ling.'], 'Yig‘indi emas, o‘rtacha: aks holda yo‘qotish to‘plam hajmiga bog‘liq bo‘lardi.', 'Nuqtalar soniga bo‘linganini tekshiring.'],
    },
    dreg: {
      rule: R`\delta_i = \frac{\partial L}{\partial\hat y_i} = \frac1m\,\ell'(e_i):\quad \begin{array}{l|l}\text{MSE} & 2e\\ \text{MAE} & \operatorname{sign} e\\ \text{Huber} & e\ \ (|e| \le \kappa),\ \ \kappa\operatorname{sign} e\\ \ln\cosh & \tanh e\\ \text{quantile} & -\tau\ \ (e < 0),\ \ 1 - \tau\end{array}`, exIn: R`$\text{MSE},\ m = 2,\ e_i = -3$`, ex: [R`\delta_i = \frac{2\cdot(-3)}{2} = -3`],
      ru: ['Сигнал точки $\\delta_i$', 'Как потери отвечают на увеличение предсказания этой точки. Это и есть «голос» точки в обучении.', ['Возьмите производную штрафа по ошибке — по строке своей функции потерь.', 'Разделите на число точек.'], 'Знак тот же, что у ошибки, а величина зависит от функции потерь.', 'Проверьте строку таблицы и деление на число точек.'],
      en: ['The signal of a point $\\delta_i$', 'How the loss responds when the prediction of this point grows. This is the “voice” of the point in training.', ['Take the derivative of the penalty — the line of your loss.', 'Divide by the number of points.'], 'The sign is the sign of the error, and the size depends on the loss.', 'Check the line of the table and the division by the number of points.'],
      uz: ['Nuqta signali $\\delta_i$', 'Shu nuqta bashorati oshsa, yo‘qotish qanday javob beradi. Bu — nuqtaning o‘qitishdagi «ovozi».', ['Jarima hosilasini oling — o‘z yo‘qotish funksiyangiz satridan.', 'Nuqtalar soniga bo‘ling.'], 'Ishora xatoniki bilan bir xil, kattaligi esa yo‘qotish funksiyasiga bog‘liq.', 'Jadval satrini va nuqtalar soniga bo‘lishni tekshiring.'],
    },
    gwreg: {
      rule: R`\frac{\partial L}{\partial w} = \sum_i \delta_i\,x_i`, exIn: R`$\delta = (-3;\ 1),\ x = (1;\ 2)$`, ex: [R`\frac{\partial L}{\partial w} = -3\cdot 1 + 1\cdot 2 = -1`],
      ru: ['Градиент по весу', 'Вес участвует во всех предсказаниях, поэтому голоса точек складываются.', ['Умножьте сигнал каждой точки на её $x_i$.', 'Сложите.'], 'Точка с большим $x$ тянет вес сильнее.', 'Каждый сигнал умножают на свой $x_i$; потом сумма.'],
      en: ['The gradient with respect to the weight', 'The weight takes part in all predictions, so the voices of the points add up.', ['Multiply the signal of every point by its $x_i$.', 'Add.'], 'A point with a large $x$ pulls the weight harder.', 'Every signal is multiplied by its own $x_i$; then the sum.'],
      uz: ['Og‘irlik bo‘yicha gradiyent', 'Og‘irlik barcha bashoratlarda qatnashadi, shuning uchun nuqtalar ovozlari qo‘shiladi.', ['Har bir nuqta signalini o‘z $x_i$ siga ko‘paytiring.', 'Qo‘shing.'], '$x$ i katta nuqta og‘irlikni kuchliroq tortadi.', 'Har bir signal o‘z $x_i$ siga ko‘paytiriladi; keyin yig‘indi.'],
    },
    gbsum: {
      rule: R`\frac{\partial L}{\partial b} = \sum_i \delta_i`, exIn: R`$\delta = (-3;\ 1)$`, ex: [R`\frac{\partial L}{\partial b} = -3 + 1 = -2`],
      ru: ['Градиент по сдвигу', 'Сдвиг прибавляется к каждому предсказанию с множителем 1.', ['Сложите сигналы всех точек.'], 'На $x_i$ здесь не умножают.', 'Просто сумма сигналов, без $x_i$.'],
      en: ['The gradient with respect to the bias', 'The bias is added to every prediction with the factor 1.', ['Add the signals of all points.'], 'There is no multiplication by $x_i$ here.', 'Just the sum of the signals, without $x_i$.'],
      uz: ['Siljish bo‘yicha gradiyent', 'Siljish har bir bashoratga 1 ko‘paytuvchi bilan qo‘shiladi.', ['Barcha nuqtalar signallarini qo‘shing.'], 'Bu yerda $x_i$ ga ko‘paytirilmaydi.', 'Faqat signallar yig‘indisi, $x_i$ siz.'],
    },
    /* ---------------- нейрон ---------------- */
    score: {
      rule: R`z = \sum_j w_j x_j + b`, exIn: R`$w = 2,\ x = -1,\ b = 0{,}5$`, ex: [R`z = 2\cdot(-1) + 0{,}5 = -1{,}5`],
      ru: ['Оценка $z$', 'Взвешенная сумма входов до превращения в вероятность.', ['Умножьте каждый вход на его вес.', 'Сложите и прибавьте сдвиг.'], 'Оценка может быть любым числом: это ещё не вероятность.', 'Проверьте все произведения и сдвиг.'],
      en: ['The score $z$', 'The weighted sum of the inputs before it becomes a probability.', ['Multiply every input by its weight.', 'Add them up and add the bias.'], 'A score may be any number: it is not a probability yet.', 'Check all products and the bias.'],
      uz: ['Baho $z$', 'Ehtimollikka aylanishidan oldingi kirishlarning vaznli yig‘indisi.', ['Har bir kirishni og‘irligiga ko‘paytiring.', 'Qo‘shib, siljishni qo‘shing.'], 'Baho istalgan son bo‘lishi mumkin: bu hali ehtimollik emas.', 'Barcha ko‘paytmalarni va siljishni tekshiring.'],
    },
    sig: {
      rule: R`a = \sigma(z) = \frac{1}{1 + e^{-z}}`, exIn: R`$z = -2$`, ex: [R`\sigma(-2) = \frac{1}{1 + e^{2}} = \frac{1}{8{,}3891} = 0{,}1192`],
      ru: ['Вероятность', 'Сигмоида превращает оценку в число от 0 до 1 — вероятность ответа «да».', ['Найдите $e^{-z}$.', 'Прибавьте 1.', 'Разделите 1 на результат.'], 'Знак в показателе — минус.', 'Проверьте знак в показателе: при $z > 0$ вероятность больше 0,5.'],
      en: ['The probability', 'The sigmoid turns the score into a number from 0 to 1 — the probability of “yes”.', ['Find $e^{-z}$.', 'Add 1.', 'Divide 1 by the result.'], 'The exponent has a minus.', 'Check the sign of the exponent: for $z > 0$ the probability is above 0.5.'],
      uz: ['Ehtimollik', 'Sigmoida bahoni 0 dan 1 gacha songa — «ha» javobi ehtimolligiga aylantiradi.', ['$e^{-z}$ ni toping.', '1 ni qo‘shing.', '1 ni natijaga bo‘ling.'], 'Ko‘rsatkichda minus bor.', 'Ko‘rsatkich ishorasini tekshiring: $z > 0$ da ehtimollik 0,5 dan katta.'],
    },
    smo: {
      rule: R`t = y\,(1 - \varepsilon) + \frac{\varepsilon}{2}`, exIn: R`$y = 1,\ \varepsilon = 0{,}2$`, ex: [R`t = 1 - 0{,}2 + 0{,}1 = 0{,}9`],
      ru: ['Сглаженный ответ', R`Долю $\varepsilon$ отняли у верного ответа и раздали обоим поровну.`, [R`От $y$ оставьте долю $1 - \varepsilon$.`, R`Прибавьте $\varepsilon/2$.`], 'Верный ответ тоже получает свою половину доли.', R`Проверьте слагаемое $\varepsilon/2$.`],
      en: ['The smoothed target', R`A share $\varepsilon$ is taken from the right answer and split equally between the two.`, [R`Keep the share $1 - \varepsilon$ of $y$.`, R`Add $\varepsilon/2$.`], 'The right answer also gets its half of the share.', R`Check the term $\varepsilon/2$.`],
      uz: ['Silliqlangan javob', R`$\varepsilon$ ulush to‘g‘ri javobdan olinib, ikkalasiga teng bo‘lingan.`, [R`$y$ ning $1 - \varepsilon$ ulushini qoldiring.`, R`$\varepsilon/2$ ni qo‘shing.`], 'To‘g‘ri javob ham ulushning yarmini oladi.', R`$\varepsilon/2$ hadni tekshiring.`],
    },
    pt: {
      rule: R`p_t = \begin{cases}a, & y = 1\\ 1 - a, & y = 0\end{cases}`, exIn: R`$y = 0,\ a = 0{,}3$`, ex: [R`p_t = 1 - 0{,}3 = 0{,}7`],
      ru: ['Вероятность верного ответа', 'Сколько модель дала тому ответу, который на самом деле верен.', ['Если верный ответ «да» — возьмите $a$.', 'Если «нет» — возьмите $1 - a$.'], 'Чем ближе $p_t$ к 1, тем легче пример.', 'Посмотрите, какой ответ верный.'],
      en: ['The probability of the right answer', 'How much the model gave to the answer that is actually right.', ['If the right answer is “yes”, take $a$.', 'If it is “no”, take $1 - a$.'], 'The closer $p_t$ is to 1, the easier the example.', 'See which answer is right.'],
      uz: ['To‘g‘ri javob ehtimolligi', 'Model aslida to‘g‘ri bo‘lgan javobga qancha bergan.', ['To‘g‘ri javob «ha» bo‘lsa — $a$ ni oling.', '«Yo‘q» bo‘lsa — $1 - a$ ni.'], '$p_t$ 1 ga qancha yaqin bo‘lsa, misol shuncha oson.', 'Qaysi javob to‘g‘ri ekaniga qarang.'],
    },
    marg: {
      rule: R`m = 1 - t\,z,\quad t = \pm 1`, exIn: R`$t = -1,\ z = 0{,}4$`, ex: [R`m = 1 + 0{,}4 = 1{,}4`],
      ru: ['Сколько не хватает до отступа', R`У hinge ответы кодируют как $t = +1$ и $t = -1$. Отступ достигнут, когда $t z \ge 1$.`, ['Умножьте оценку на $t$: знак ответа.', 'Вычтите из 1.'], 'Верного знака мало: нужен ещё запас в единицу.', 'Проверьте знак: для ответа «да» вычитают $z$, для «нет» прибавляют.'],
      en: ['How much is missing to the margin', R`Hinge encodes the answers as $t = +1$ and $t = -1$. The margin is reached when $t z \ge 1$.`, ['Multiply the score by $t$: the sign of the answer.', 'Subtract from 1.'], 'The right sign is not enough: a reserve of one is needed too.', 'Check the sign: for “yes” $z$ is subtracted, for “no” it is added.'],
      uz: ['Chegaragacha qancha yetmaydi', R`Hinge da javoblar $t = +1$ va $t = -1$ bilan yoziladi. $t z \ge 1$ bo‘lganda chegaraga yetiladi.`, ['Bahoni $t$ ga ko‘paytiring: javob ishorasi.', '1 dan ayiring.'], 'To‘g‘ri ishoraning o‘zi kam: yana bir birlik zaxira kerak.', 'Ishorani tekshiring: «ha» uchun $z$ ayiriladi, «yo‘q» uchun qo‘shiladi.'],
    },
    lbce: {
      rule: R`L = \begin{cases}-\ln a, & y = 1\\ -\ln(1 - a), & y = 0\end{cases}`, exIn: R`$y = 1,\ a = 0{,}25$`, ex: [R`L = -\ln 0{,}25 = 1{,}3863`],
      ru: ['Бинарная перекрёстная энтропия (BCE)', 'Удивление модели верному ответу: чем меньше вероятность она ему дала, тем больше потери.', ['Возьмите вероятность верного ответа.', 'Найдите натуральный логарифм и поменяйте знак.'], 'При уверенной ошибке потери растут без предела.', 'Проверьте, вероятность какого ответа стоит под логарифмом, и минус.'],
      en: ['Binary cross-entropy (BCE)', 'How surprised the model is by the right answer: the less probability it gave, the larger the loss.', ['Take the probability of the right answer.', 'Find the natural logarithm and change the sign.'], 'For a confident mistake the loss grows without a limit.', 'Check whose probability stands under the logarithm, and the minus.'],
      uz: ['Binar kross-entropiya (BCE)', 'Modelning to‘g‘ri javobdan hayratlanishi: unga qancha kam ehtimollik bergan bo‘lsa, yo‘qotish shuncha katta.', ['To‘g‘ri javob ehtimolligini oling.', 'Natural logarifmini topib, ishorasini almashtiring.'], 'Ishonchli xatoda yo‘qotish cheksiz o‘sadi.', 'Logarifm ostida qaysi javob ehtimolligi turganini va minusni tekshiring.'],
    },
    lmse: {
      rule: R`L = (a - y)^2`, exIn: R`$a = 0{,}3,\ y = 1$`, ex: [R`L = (0{,}3 - 1)^2 = 0{,}49`],
      ru: ['Квадрат ошибки (MSE)', 'Расстояние от вероятности до ответа 0 или 1, возведённое в квадрат.', ['Вычтите ответ из вероятности.', 'Возведите в квадрат.'], 'Больше единицы эти потери не бывают — даже при самой грубой ошибке.', 'Проверьте разность и квадрат.'],
      en: ['The squared error (MSE)', 'The distance from the probability to the answer 0 or 1, squared.', ['Subtract the answer from the probability.', 'Square it.'], 'This loss never exceeds one — even for the grossest mistake.', 'Check the difference and the square.'],
      uz: ['Xato kvadrati (MSE)', 'Ehtimollikdan 0 yoki 1 javobgacha masofa kvadrati.', ['Ehtimollikdan javobni ayiring.', 'Kvadratga oshiring.'], 'Bu yo‘qotish birdan oshmaydi — eng qo‘pol xatoda ham.', 'Ayirmani va kvadratni tekshiring.'],
    },
    lb_wbce: {
      rule: R`L = \begin{cases}-\omega\ln a, & y = 1\\ -\ln(1 - a), & y = 0\end{cases}`, exIn: R`$y = 1,\ \omega = 4,\ a = 0{,}5$`, ex: [R`L = -4\ln 0{,}5 = 2{,}7726`],
      ru: ['BCE с весом класса', R`Ошибка на редком классе «да» умножена на $\omega$, на частом — обычная.`, ['Посчитайте обычную BCE.', R`Если верный ответ «да», умножьте на $\omega$.`], 'Вес стоит только у класса «да».', R`Проверьте множитель $\omega$ и чью вероятность берёте.`],
      en: ['BCE with a class weight', R`The error on the rare class “yes” is multiplied by $\omega$, on the frequent one it is ordinary.`, ['Compute the ordinary BCE.', R`If the right answer is “yes”, multiply by $\omega$.`], 'Only the class “yes” has the weight.', R`Check the factor $\omega$ and whose probability you take.`],
      uz: ['Sinf vazni bilan BCE', R`Kam uchraydigan «ha» sinfidagi xato $\omega$ ga ko‘paytiriladi, ko‘p uchraydiganida — oddiy.`, ['Oddiy BCE ni hisoblang.', R`To‘g‘ri javob «ha» bo‘lsa, $\omega$ ga ko‘paytiring.`], 'Vazn faqat «ha» sinfida.', R`$\omega$ ko‘paytuvchini va kimning ehtimolligini olganingizni tekshiring.`],
    },
    lb_focal: {
      rule: R`L = -\alpha\,(1 - p_t)^{\gamma}\ln p_t`, exIn: R`$\alpha = 1,\ \gamma = 2,\ p_t = 0{,}5$`, ex: [R`L = -(0{,}5)^2\cdot\ln 0{,}5 = 0{,}1733`],
      ru: ['Focal loss', 'Перекрёстная энтропия, у которой лёгкие примеры приглушены.', ['Найдите $-\\ln p_t$.', R`Умножьте на $(1 - p_t)^{\gamma}$ и на $\alpha$.`], 'В множителе стоит $1 - p_t$, а не $p_t$: уверенный верный ответ почти не штрафуется.', 'Проверьте основание степени и порядок множителей.'],
      en: ['Focal loss', 'A cross-entropy that damps easy examples.', ['Find $-\\ln p_t$.', R`Multiply by $(1 - p_t)^{\gamma}$ and by $\alpha$.`], 'The factor contains $1 - p_t$, not $p_t$: a confident right answer is hardly punished.', 'Check the base of the power and the factors.'],
      uz: ['Focal loss', 'Oson misollar so‘ndirilgan kross-entropiya.', ['$-\\ln p_t$ ni toping.', R`$(1 - p_t)^{\gamma}$ ga va $\alpha$ ga ko‘paytiring.`], 'Ko‘paytuvchida $p_t$ emas, $1 - p_t$ turadi: ishonchli to‘g‘ri javob deyarli jazolanmaydi.', 'Daraja asosini va ko‘paytuvchilarni tekshiring.'],
    },
    lb_smooth: {
      rule: R`L = -t\ln a - (1 - t)\ln(1 - a)`, exIn: R`$t = 0{,}9,\ a = 0{,}5$`, ex: [R`L = -0{,}9\ln 0{,}5 - 0{,}1\ln 0{,}5 = 0{,}6931`],
      ru: ['BCE со сглаженным ответом', 'Теперь в потерях участвуют оба ответа, каждый со своей долей.', ['Умножьте $\\ln a$ на $t$.', 'Умножьте $\\ln(1 - a)$ на $1 - t$.', 'Сложите и поменяйте знак.'], 'Наименьшие потери — при $a = t$, и они не равны нулю.', 'Нужны оба слагаемых с долями $t$ и $1 - t$.'],
      en: ['BCE with a smoothed target', 'Both answers take part in the loss now, each with its share.', ['Multiply $\\ln a$ by $t$.', 'Multiply $\\ln(1 - a)$ by $1 - t$.', 'Add and change the sign.'], 'The loss is smallest at $a = t$, and it is not zero there.', 'Both terms are needed, with the shares $t$ and $1 - t$.'],
      uz: ['Silliqlangan javobli BCE', 'Endi yo‘qotishda ikkala javob ham o‘z ulushi bilan qatnashadi.', ['$\\ln a$ ni $t$ ga ko‘paytiring.', '$\\ln(1 - a)$ ni $1 - t$ ga ko‘paytiring.', 'Qo‘shib, ishorasini almashtiring.'], 'Yo‘qotish $a = t$ da eng kichik va u nolga teng emas.', '$t$ va $1 - t$ ulushli ikkala had ham kerak.'],
    },
    lb_hinge: {
      rule: R`L = \max(0,\ 1 - t\,z)`, exIn: R`$m = -0{,}3$`, ex: [R`L = \max(0;\ -0{,}3) = 0`],
      ru: ['Потери hinge', 'Штраф — столько, сколько не хватает до отступа. За отступом — ноль.', ['Сравните $m$ с нулём.', 'Запишите большее из двух.'], 'Отрицательными эти потери не бывают.', 'Сравните $m$ с нулём и возьмите большее.'],
      en: ['The hinge loss', 'The penalty is what is missing to the margin. Beyond the margin it is zero.', ['Compare $m$ with zero.', 'Write the larger of the two.'], 'This loss is never negative.', 'Compare $m$ with zero and take the larger one.'],
      uz: ['Hinge yo‘qotishi', 'Jarima — chegaragacha yetmagan miqdor. Chegaradan keyin — nol.', ['$m$ ni nol bilan solishtiring.', 'Ikkisidan kattasini yozing.'], 'Bu yo‘qotish manfiy bo‘lmaydi.', '$m$ ni nol bilan solishtirib, kattasini oling.'],
    },
    gab: {
      rule: R`\frac{\partial L}{\partial a} = \begin{cases}-\dfrac1a, & y = 1\\[2mm] \dfrac{1}{1 - a}, & y = 0\end{cases}`, exIn: R`$y = 1,\ a = 0{,}2$`, ex: [R`\frac{\partial L}{\partial a} = -\frac{1}{0{,}2} = -5`],
      ru: ['Производная BCE по вероятности', 'Первое звено обратного хода. При уверенной ошибке оно огромно.', ['Возьмите вероятность верного ответа.', 'Разделите 1 на неё.', 'Для ответа «да» поставьте минус: рост $a$ уменьшает потери.'], 'Знак: чтобы потери упали, вероятность верного ответа должна вырасти.', 'Проверьте знаменатель и знак.'],
      en: ['The derivative of BCE with respect to the probability', 'The first link of the backward pass. For a confident mistake it is huge.', ['Take the probability of the right answer.', 'Divide 1 by it.', 'For the answer “yes” put a minus: a growing $a$ lowers the loss.'], 'The sign: for the loss to fall the probability of the right answer must grow.', 'Check the denominator and the sign.'],
      uz: ['BCE ning ehtimollik bo‘yicha hosilasi', 'Teskari yo‘lning birinchi bo‘g‘ini. Ishonchli xatoda u ulkan.', ['To‘g‘ri javob ehtimolligini oling.', '1 ni unga bo‘ling.', '«Ha» javobi uchun minus qo‘ying: $a$ o‘ssa, yo‘qotish kamayadi.'], 'Ishora: yo‘qotish kamayishi uchun to‘g‘ri javob ehtimolligi oshishi kerak.', 'Maxrajni va ishorani tekshiring.'],
    },
    gam: {
      rule: R`\frac{\partial L}{\partial a} = 2(a - y)`, exIn: R`$a = 0{,}2,\ y = 1$`, ex: [R`\frac{\partial L}{\partial a} = 2(0{,}2 - 1) = -1{,}6`],
      ru: ['Производная MSE по вероятности', 'Производная квадрата: удвоенная разность.', ['Вычтите ответ из вероятности.', 'Умножьте на 2.'], 'По модулю не больше двух — какой бы грубой ни была ошибка.', 'Проверьте двойку и порядок вычитания.'],
      en: ['The derivative of MSE with respect to the probability', 'The derivative of a square: twice the difference.', ['Subtract the answer from the probability.', 'Multiply by 2.'], 'Its absolute value never exceeds two, however gross the mistake is.', 'Check the two and the order of the subtraction.'],
      uz: ['MSE ning ehtimollik bo‘yicha hosilasi', 'Kvadrat hosilasi: ikkilangan ayirma.', ['Ehtimollikdan javobni ayiring.', '2 ga ko‘paytiring.'], 'Xato qanchalik qo‘pol bo‘lmasin, moduli ikkidan oshmaydi.', '2 ni va ayirish tartibini tekshiring.'],
    },
    ga_wbce: {
      rule: R`\frac{\partial L}{\partial a} = \begin{cases}-\dfrac{\omega}{a}, & y = 1\\[2mm] \dfrac{1}{1 - a}, & y = 0\end{cases}`, exIn: R`$y = 1,\ \omega = 4,\ a = 0{,}5$`, ex: [R`\frac{\partial L}{\partial a} = -\frac{4}{0{,}5} = -8`],
      ru: ['Производная по вероятности', 'Как у BCE, но у класса «да» с весом.', ['Разделите вес на вероятность верного ответа.', 'Для «да» поставьте минус.'], R`Вес $\omega$ проходит через всю цепочку как множитель.`, R`Проверьте $\omega$, знаменатель и знак.`],
      en: ['The derivative with respect to the probability', 'As in BCE, but with the weight for the class “yes”.', ['Divide the weight by the probability of the right answer.', 'For “yes” put a minus.'], R`The weight $\omega$ passes through the whole chain as a factor.`, R`Check $\omega$, the denominator and the sign.`],
      uz: ['Ehtimollik bo‘yicha hosila', 'BCE dagidek, lekin «ha» sinfida vazn bilan.', ['Vaznni to‘g‘ri javob ehtimolligiga bo‘ling.', '«Ha» uchun minus qo‘ying.'], R`$\omega$ vazn butun zanjirdan ko‘paytuvchi bo‘lib o‘tadi.`, R`$\omega$ ni, maxrajni va ishorani tekshiring.`],
    },
    ga_smooth: {
      rule: R`\frac{\partial L}{\partial a} = \frac{a - t}{a\,(1 - a)}`, exIn: R`$a = 0{,}5,\ t = 0{,}9$`, ex: [R`\frac{\partial L}{\partial a} = \frac{0{,}5 - 0{,}9}{0{,}25} = -1{,}6`],
      ru: ['Производная по вероятности', R`Сумма двух дробей $-\frac{t}{a} + \frac{1 - t}{1 - a}$, приведённая к общему знаменателю.`, ['Вычтите сглаженный ответ из вероятности.', 'Разделите на $a(1 - a)$.'], 'Если $a > t$, знак плюс: модель слишком уверена.', 'Проверьте разность $a - t$ и знаменатель.'],
      en: ['The derivative with respect to the probability', R`The sum of two fractions $-\frac{t}{a} + \frac{1 - t}{1 - a}$ over a common denominator.`, ['Subtract the smoothed target from the probability.', 'Divide by $a(1 - a)$.'], 'If $a > t$, the sign is plus: the model is too confident.', 'Check the difference $a - t$ and the denominator.'],
      uz: ['Ehtimollik bo‘yicha hosila', R`Umumiy maxrajga keltirilgan $-\frac{t}{a} + \frac{1 - t}{1 - a}$ yig‘indi.`, ['Ehtimollikdan silliqlangan javobni ayiring.', '$a(1 - a)$ ga bo‘ling.'], '$a > t$ bo‘lsa, ishora plyus: model ortiqcha ishonadi.', '$a - t$ ayirmani va maxrajni tekshiring.'],
    },
    gpt: {
      rule: R`\frac{\partial L}{\partial p_t} = \alpha\left(\gamma(1 - p_t)^{\gamma - 1}\ln p_t - \frac{(1 - p_t)^{\gamma}}{p_t}\right)`, exIn: R`$\alpha = 1,\ \gamma = 2,\ p_t = 0{,}5$`, ex: [R`2\cdot 0{,}5\cdot\ln 0{,}5 - \frac{0{,}25}{0{,}5} = -1{,}1931`],
      ru: ['Производная по $p_t$', 'От $p_t$ зависят оба множителя, поэтому работает правило произведения.', [R`Производная степени: $\gamma(1 - p_t)^{\gamma - 1}\ln p_t$.`, R`Производная логарифма: $-(1 - p_t)^{\gamma}/p_t$.`, R`Сложите и умножьте на $\alpha$.`], 'Оба слагаемых отрицательны: рост $p_t$ всегда уменьшает потери.', 'Нужны оба слагаемых правила произведения.'],
      en: ['The derivative with respect to $p_t$', 'Both factors depend on $p_t$, so the product rule works.', [R`The derivative of the power: $\gamma(1 - p_t)^{\gamma - 1}\ln p_t$.`, R`The derivative of the logarithm: $-(1 - p_t)^{\gamma}/p_t$.`, R`Add and multiply by $\alpha$.`], 'Both terms are negative: a growing $p_t$ always lowers the loss.', 'Both terms of the product rule are needed.'],
      uz: ['$p_t$ bo‘yicha hosila', 'Ikkala ko‘paytuvchi ham $p_t$ ga bog‘liq, shuning uchun ko‘paytma qoidasi ishlaydi.', [R`Daraja hosilasi: $\gamma(1 - p_t)^{\gamma - 1}\ln p_t$.`, R`Logarifm hosilasi: $-(1 - p_t)^{\gamma}/p_t$.`, R`Qo‘shib, $\alpha$ ga ko‘paytiring.`], 'Ikkala had ham manfiy: $p_t$ o‘ssa, yo‘qotish doim kamayadi.', 'Ko‘paytma qoidasining ikkala hadi kerak.'],
    },
    gzb: {
      rule: R`\delta = \frac{\partial L}{\partial z} = a - y`, exIn: R`$a = 0{,}2,\ y = 1$`, ex: [R`\delta = 0{,}2 - 1 = -0{,}8`],
      ru: ['Сигнал BCE по оценке', R`Два звена цепочки, $-\frac1a$ и $a(1 - a)$, перемножаются, и насыщение сигмоиды сокращается.`, ['Вычтите верный ответ из вероятности.'], 'Поэтому уверенная ошибка даёт сигнал около −1 или 1, а не около нуля.', 'Вероятность минус верный ответ.'],
      en: ['The BCE signal with respect to the score', R`The two links of the chain, $-\frac1a$ and $a(1 - a)$, multiply, and the saturation of the sigmoid cancels.`, ['Subtract the right answer from the probability.'], 'So a confident mistake gives a signal near −1 or 1, not near zero.', 'The probability minus the right answer.'],
      uz: ['Baho bo‘yicha BCE signali', R`Zanjirning ikki bo‘g‘ini, $-\frac1a$ va $a(1 - a)$, ko‘paytiriladi va sigmoida to‘yinishi qisqaradi.`, ['Ehtimollikdan to‘g‘ri javobni ayiring.'], 'Shuning uchun ishonchli xato nolga emas, −1 yoki 1 ga yaqin signal beradi.', 'Ehtimollik minus to‘g‘ri javob.'],
    },
    gzm: {
      rule: R`\frac{\partial L}{\partial z} = \frac{\partial L}{\partial a}\cdot\sigma'(z) = 2(a - y)\,a\,(1 - a)`, exIn: R`$a = 0{,}2,\ y = 1$`, ex: [R`-1{,}6\cdot 0{,}2\cdot 0{,}8 = -0{,}256`],
      ru: ['Сигнал MSE по оценке', R`Производная по вероятности проходит через сигмоиду и умножается на её наклон $a(1 - a)$.`, ['Возьмите $\\partial L/\\partial a$.', 'Умножьте на $a(1 - a)$.'], 'Когда нейрон уверен, $a(1 - a)$ почти ноль — и сигнал исчезает, даже если он уверенно ошибся.', 'Не забудьте множитель $a(1 - a)$.'],
      en: ['The MSE signal with respect to the score', R`The derivative with respect to the probability goes through the sigmoid and is multiplied by its slope $a(1 - a)$.`, ['Take $\\partial L/\\partial a$.', 'Multiply by $a(1 - a)$.'], 'When the neuron is confident, $a(1 - a)$ is almost zero — and the signal vanishes even if it is confidently wrong.', 'Do not forget the factor $a(1 - a)$.'],
      uz: ['Baho bo‘yicha MSE signali', R`Ehtimollik bo‘yicha hosila sigmoidadan o‘tib, uning $a(1 - a)$ qiyaligiga ko‘paytiriladi.`, ['$\\partial L/\\partial a$ ni oling.', '$a(1 - a)$ ga ko‘paytiring.'], 'Neyron ishonganda $a(1 - a)$ deyarli nol — u ishonch bilan xato qilgan bo‘lsa ham signal yo‘qoladi.', '$a(1 - a)$ ko‘paytuvchini unutmang.'],
    },
    dz_wbce: {
      rule: R`\delta = \begin{cases}\omega\,(a - 1), & y = 1\\ a, & y = 0\end{cases}`, exIn: R`$y = 1,\ \omega = 4,\ a = 0{,}5$`, ex: [R`\delta = 4(0{,}5 - 1) = -2`],
      ru: ['Сигнал по оценке', 'Тот же $a - y$, но усиленный весом класса.', ['Вычтите ответ из вероятности.', R`Для «да» умножьте на $\omega$.`], 'Вес меняет силу сигнала, но не его знак.', R`Проверьте множитель $\omega$ и знак.`],
      en: ['The signal with respect to the score', 'The same $a - y$, amplified by the class weight.', ['Subtract the answer from the probability.', R`For “yes” multiply by $\omega$.`], 'The weight changes the strength of the signal, not its sign.', R`Check the factor $\omega$ and the sign.`],
      uz: ['Baho bo‘yicha signal', 'O‘sha $a - y$, sinf vazni bilan kuchaytirilgan.', ['Ehtimollikdan javobni ayiring.', R`«Ha» uchun $\omega$ ga ko‘paytiring.`], 'Vazn signal kuchini o‘zgartiradi, ishorasini emas.', R`$\omega$ ko‘paytuvchini va ishorani tekshiring.`],
    },
    dz_focal: {
      rule: R`\delta = \pm\frac{\partial L}{\partial p_t}\,a\,(1 - a)`, exIn: R`$y = 1,\ \frac{\partial L}{\partial p_t} = -1{,}2,\ a = 0{,}5$`, ex: [R`\delta = -1{,}2\cdot 0{,}25 = -0{,}3`],
      ru: ['Сигнал по оценке', 'Производная по $p_t$ проходит через сигмоиду. Плюс — если верный ответ «да», минус — если «нет».', ['Умножьте на $a(1 - a)$.', 'Для ответа «нет» поменяйте знак: $p_t = 1 - a$.'], 'У лёгкого примера сигнал во много раз меньше, чем у BCE.', 'Проверьте множитель $a(1 - a)$ и знак.'],
      en: ['The signal with respect to the score', 'The derivative with respect to $p_t$ goes through the sigmoid. Plus — if the right answer is “yes”, minus — if “no”.', ['Multiply by $a(1 - a)$.', 'For the answer “no” change the sign: $p_t = 1 - a$.'], 'For an easy example the signal is many times weaker than with BCE.', 'Check the factor $a(1 - a)$ and the sign.'],
      uz: ['Baho bo‘yicha signal', '$p_t$ bo‘yicha hosila sigmoidadan o‘tadi. To‘g‘ri javob «ha» bo‘lsa plyus, «yo‘q» bo‘lsa minus.', ['$a(1 - a)$ ga ko‘paytiring.', '«Yo‘q» javobi uchun ishorani almashtiring: $p_t = 1 - a$.'], 'Oson misolda signal BCE dagidan bir necha marta zaif.', '$a(1 - a)$ ko‘paytuvchini va ishorani tekshiring.'],
    },
    dz_smooth: {
      rule: R`\delta = a - t`, exIn: R`$a = 0{,}97,\ t = 0{,}9$`, ex: [R`\delta = 0{,}97 - 0{,}9 = 0{,}07`],
      ru: ['Сигнал по оценке', 'Как у BCE, но вместо строгого ответа — сглаженный.', ['Вычтите $t$ из вероятности.'], 'Знак меняется при $a = t$: дальше потери растут от лишней уверенности.', 'Вычитают $t$, а не $y$.'],
      en: ['The signal with respect to the score', 'As in BCE, but with the smoothed target instead of the hard one.', ['Subtract $t$ from the probability.'], 'The sign changes at $a = t$: beyond it the loss grows from overconfidence.', 'Subtract $t$, not $y$.'],
      uz: ['Baho bo‘yicha signal', 'BCE dagidek, faqat qat’iy javob o‘rnida silliqlangani.', ['Ehtimollikdan $t$ ni ayiring.'], '$a = t$ da ishora o‘zgaradi: keyin yo‘qotish ortiqcha ishonchdan o‘sadi.', '$y$ emas, $t$ ayiriladi.'],
    },
    dz_hinge: {
      rule: R`\delta = \begin{cases}-t, & t z < 1\\ 0, & t z > 1\end{cases}`, exIn: R`$t = -1,\ z = 0{,}4$`, ex: [R`t z = -0{,}4 < 1:\quad \delta = 1`],
      ru: ['Сигнал по оценке', 'До отступа сигнал постоянный, за отступом его нет.', ['Проверьте, достигнут ли отступ: $m > 0$ — ещё нет.', 'Если нет — минус знак ответа. Если да — 0.'], 'Величина не зависит от того, насколько велика ошибка.', 'Посмотрите на знак $m$ и на верный ответ.'],
      en: ['The signal with respect to the score', 'Before the margin the signal is constant, beyond it there is none.', ['Check whether the margin is reached: $m > 0$ means not yet.', 'If not — minus the sign of the answer. If it is — 0.'], 'The size does not depend on how large the mistake is.', 'Look at the sign of $m$ and at the right answer.'],
      uz: ['Baho bo‘yicha signal', 'Chegaragacha signal o‘zgarmas, undan keyin yo‘q.', ['Chegaraga yetilganini tekshiring: $m > 0$ — hali yo‘q.', 'Yetmagan bo‘lsa — javob ishorasining minusi. Yetgan bo‘lsa — 0.'], 'Kattaligi xato qanchalik katta ekaniga bog‘liq emas.', '$m$ ishorasiga va to‘g‘ri javobga qarang.'],
    },
    gwx: {
      rule: R`\frac{\partial L}{\partial w_j} = \delta\,x_j`, exIn: R`$\delta = -0{,}8,\ x_j = 2$`, ex: [R`\frac{\partial L}{\partial w_j} = -0{,}8\cdot 2 = -1{,}6`],
      ru: ['Градиент по весу', 'Последнее звено: вес умножался на вход, поэтому сигнал умножают на этот вход.', [R`Умножьте $\delta$ на вход этого веса.`], 'Отрицательный вход переворачивает сторону роста потерь.', R`Умножьте $\delta$ именно на свой вход.`],
      en: ['The gradient with respect to the weight', 'The last link: the weight was multiplied by the input, so the signal is multiplied by this input.', [R`Multiply $\delta$ by the input of this weight.`], 'A negative input flips the growth side of the loss.', R`Multiply $\delta$ by the weight’s own input.`],
      uz: ['Og‘irlik bo‘yicha gradiyent', 'Oxirgi bo‘g‘in: og‘irlik kirishga ko‘paytirilgan edi, shuning uchun signal shu kirishga ko‘paytiriladi.', [R`$\delta$ ni shu og‘irlik kirishiga ko‘paytiring.`], 'Manfiy kirish yo‘qotishning o‘sish tomonini teskari qiladi.', R`$\delta$ ni aynan o‘z kirishiga ko‘paytiring.`],
    },
    gbz: {
      rule: R`\frac{\partial L}{\partial b} = \delta`, exIn: R`$\delta = -0{,}8$`, ex: [R`\frac{\partial L}{\partial b} = -0{,}8`],
      ru: ['Градиент по сдвигу', 'Сдвиг прибавлялся с множителем 1, поэтому сигнал доходит до него без изменений.', [R`Перепишите $\delta$ своей оценки.`], 'Умножать на вход не нужно.', R`Это просто $\delta$ той оценки, куда вошёл сдвиг.`],
      en: ['The gradient with respect to the bias', 'The bias was added with the factor 1, so the signal reaches it unchanged.', [R`Copy $\delta$ of its score.`], 'No multiplication by the input.', R`It is just $\delta$ of the score the bias belongs to.`],
      uz: ['Siljish bo‘yicha gradiyent', 'Siljish 1 ko‘paytuvchi bilan qo‘shilgan, shuning uchun signal unga o‘zgarmay yetadi.', [R`O‘z bahosining $\delta$ sini ko‘chiring.`], 'Kirishga ko‘paytirish kerak emas.', R`Bu siljish kirgan bahoning $\delta$ si, xolos.`],
    },
    /* ---------------- MSE против BCE ---------------- */
    sder: {
      rule: R`\sigma'(z) = a\,(1 - a)`, exIn: R`$a = 0{,}1$`, ex: [R`\sigma' = 0{,}1\cdot 0{,}9 = 0{,}09`],
      ru: ['Наклон сигмоиды', 'Насколько вероятность отвечает на изменение оценки. Наибольший — 0,25 при $a = 0{,}5$.', ['Умножьте $a$ на $1 - a$.'], 'У уверенного нейрона наклон почти ноль: сигмоида насыщена.', 'Произведение $a$ и $1 - a$.'],
      en: ['The slope of the sigmoid', 'How the probability responds to a change of the score. The largest value is 0.25 at $a = 0.5$.', ['Multiply $a$ by $1 - a$.'], 'For a confident neuron the slope is almost zero: the sigmoid is saturated.', 'The product of $a$ and $1 - a$.'],
      uz: ['Sigmoida qiyaligi', 'Baho o‘zgarishiga ehtimollik qanday javob beradi. Eng kattasi — $a = 0{,}5$ da 0,25.', ['$a$ ni $1 - a$ ga ko‘paytiring.'], 'Ishongan neyronda qiyalik deyarli nol: sigmoida to‘yingan.', '$a$ va $1 - a$ ko‘paytmasi.'],
    },
    ratio: {
      rule: R`r = \frac{\partial L_{\mathrm{BCE}}/\partial z}{\partial L_{\mathrm{MSE}}/\partial z}`, exIn: R`$-0{,}8;\ -0{,}256$`, ex: [R`r = \frac{-0{,}8}{-0{,}256} = 3{,}125`],
      ru: ['Во сколько раз сигнал BCE сильнее', 'Отношение двух сигналов одного и того же нейрона на одном и том же примере.', ['Разделите сигнал BCE на сигнал MSE.'], 'Отношение положительно: обе функции потерь тянут в одну сторону.', 'BCE в числителе, MSE в знаменателе.'],
      en: ['How many times stronger the BCE signal is', 'The ratio of the two signals of the same neuron on the same example.', ['Divide the BCE signal by the MSE signal.'], 'The ratio is positive: both losses pull the same way.', 'BCE in the numerator, MSE in the denominator.'],
      uz: ['BCE signali necha marta kuchli', 'Bitta neyronning bitta misoldagi ikki signali nisbati.', ['BCE signalini MSE signaliga bo‘ling.'], 'Nisbat musbat: ikkala yo‘qotish ham bir tomonga tortadi.', 'Suratda BCE, maxrajda MSE.'],
    },
    stepz: {
      rule: R`\Delta z = -\eta\,\frac{\partial L}{\partial z}`, exIn: R`$\eta = 0{,}5,\ \frac{\partial L}{\partial z} = -0{,}8$`, ex: [R`\Delta z = -0{,}5\cdot(-0{,}8) = 0{,}4`],
      ru: ['Сдвиг оценки за один шаг', 'Насколько сдвинулась бы оценка, если шагнуть прямо по ней.', [R`Умножьте $-\eta$ на сигнал.`], 'Сдвиг направлен против роста потерь.', R`Проверьте минус и множитель $\eta$.`],
      en: ['The shift of the score in one step', 'How far the score would move if we made a step in it directly.', [R`Multiply $-\eta$ by the signal.`], 'The shift points against the growth of the loss.', R`Check the minus and the factor $\eta$.`],
      uz: ['Bir qadamda baho siljishi', 'To‘g‘ridan-to‘g‘ri baho bo‘yicha qadam qo‘yilsa, u qancha siljir edi.', [R`$-\eta$ ni signalga ko‘paytiring.`], 'Siljish yo‘qotish o‘sishiga qarshi yo‘nalgan.', R`Minusni va $\eta$ ko‘paytuvchini tekshiring.`],
    },
    /* ---------------- softmax ---------------- */
    soft: {
      rule: R`p_c = \frac{e^{z_c}}{\sum_k e^{z_k}}`, exIn: R`$z = (1;\ 0)$`, ex: [R`p_1 = \frac{e}{e + 1} = 0{,}7311`],
      ru: ['Вероятность класса', 'Softmax превращает оценки всех классов в вероятности с суммой 1.', ['Найдите экспоненты всех оценок.', 'Разделите свою на сумму.'], 'Прибавьте ко всем оценкам одно число — вероятности не изменятся.', 'Проверьте сумму экспонент в знаменателе; все вероятности дают 1.'],
      en: ['The probability of a class', 'Softmax turns the scores of all classes into probabilities that add up to 1.', ['Find the exponentials of all scores.', 'Divide its own one by the sum.'], 'Add one number to all scores — the probabilities stay the same.', 'Check the sum of exponentials in the denominator; all probabilities add up to 1.'],
      uz: ['Sinf ehtimolligi', 'Softmax barcha sinflar baholarini yig‘indisi 1 bo‘lgan ehtimolliklarga aylantiradi.', ['Barcha baholar eksponentalarini toping.', 'O‘zinikini yig‘indiga bo‘ling.'], 'Barcha baholarga bitta sonni qo‘shing — ehtimolliklar o‘zgarmaydi.', 'Maxrajdagi eksponentalar yig‘indisini tekshiring; barcha ehtimolliklar yig‘indisi 1.'],
    },
    smoc: {
      rule: R`t_c = (1 - \varepsilon)\,[c = y] + \frac{\varepsilon}{C}`, exIn: R`$\varepsilon = 0{,}2,\ C = 4,\ c = y$`, ex: [R`t_c = 0{,}8 + 0{,}05 = 0{,}85`],
      ru: ['Сглаженная цель класса', R`Долю $\varepsilon$ поделили поровну между всеми $C$ классами.`, [R`Каждому классу — $\varepsilon/C$.`, R`Верному — ещё $1 - \varepsilon$.`], 'Верный класс тоже участвует в делёжке. Сумма целей — 1.', 'Делят на число всех классов, а не только неверных.'],
      en: ['The smoothed target of a class', R`The share $\varepsilon$ is split equally among all $C$ classes.`, [R`Every class gets $\varepsilon/C$.`, R`The right one also gets $1 - \varepsilon$.`], 'The right class takes part in the split too. The targets add up to 1.', 'Divide by the number of all classes, not only of the wrong ones.'],
      uz: ['Sinfning silliqlangan maqsadi', R`$\varepsilon$ ulush barcha $C$ sinfga teng bo‘lingan.`, [R`Har bir sinfga — $\varepsilon/C$.`, R`To‘g‘risiga — yana $1 - \varepsilon$.`], 'To‘g‘ri sinf ham bo‘lishda qatnashadi. Maqsadlar yig‘indisi — 1.', 'Faqat noto‘g‘ri emas, barcha sinflar soniga bo‘linadi.'],
    },
    lce: {
      rule: R`L = -\omega_y\ln p_y`, exIn: R`$\omega_y = 1,\ p_y = 0{,}5$`, ex: [R`L = -\ln 0{,}5 = 0{,}6931`],
      ru: ['Перекрёстная энтропия', 'Минус логарифм вероятности верного класса; если заданы веса классов — ещё и вес верного.', ['Найдите вероятность верного класса.', 'Возьмите минус натуральный логарифм.', 'Если есть вес класса — умножьте.'], 'Вероятности остальных классов влияют только через знаменатель softmax.', 'Под логарифмом — вероятность верного класса.'],
      en: ['Cross-entropy', 'Minus the logarithm of the probability of the right class; times its weight if class weights are given.', ['Find the probability of the right class.', 'Take minus the natural logarithm.', 'If there is a class weight, multiply.'], 'The probabilities of the other classes matter only through the denominator of softmax.', 'The probability of the right class stands under the logarithm.'],
      uz: ['Kross-entropiya', 'To‘g‘ri sinf ehtimolligi logarifmining minusi; sinf vaznlari berilgan bo‘lsa — to‘g‘risining vazni ham.', ['To‘g‘ri sinf ehtimolligini toping.', 'Natural logarifmining minusini oling.', 'Sinf vazni bo‘lsa — ko‘paytiring.'], 'Qolgan sinflar ehtimolliklari faqat softmax maxraji orqali ta’sir qiladi.', 'Logarifm ostida — to‘g‘ri sinf ehtimolligi.'],
    },
    lsce: {
      rule: R`L = -\sum_c t_c\ln p_c`, exIn: R`$t = (0{,}9;\ 0{,}1),\ p = (0{,}5;\ 0{,}5)$`, ex: [R`L = -0{,}9\ln 0{,}5 - 0{,}1\ln 0{,}5 = 0{,}6931`],
      ru: ['Перекрёстная энтропия со сглаживанием', 'Теперь у каждого класса есть своя доля в ответе, поэтому слагаемых столько, сколько классов.', ['Умножьте логарифм каждой вероятности на цель класса.', 'Сложите и поменяйте знак.'], 'Наименьшее значение — при $p = t$, и оно больше нуля.', 'Нужны слагаемые всех классов.'],
      en: ['Cross-entropy with smoothing', 'Every class has a share in the target now, so there are as many terms as classes.', ['Multiply the logarithm of every probability by the target of the class.', 'Add and change the sign.'], 'The smallest value is at $p = t$, and it is above zero.', 'The terms of all classes are needed.'],
      uz: ['Silliqlangan kross-entropiya', 'Endi har bir sinfning javobda ulushi bor, shuning uchun hadlar soni sinflar soniga teng.', ['Har bir ehtimollik logarifmini sinf maqsadiga ko‘paytiring.', 'Qo‘shib, ishorasini almashtiring.'], 'Eng kichik qiymat $p = t$ da va u noldan katta.', 'Barcha sinflar hadlari kerak.'],
    },
    dsoft: {
      rule: R`\delta_c = \frac{\partial L}{\partial z_c} = \omega_y\,(p_c - t_c)`, exIn: R`$p = (0{,}6;\ 0{,}4),\ t = (0;\ 1),\ \omega_y = 1$`, ex: [R`\delta = (0{,}6;\ -0{,}6)`],
      ru: ['Сигнал класса', 'Вероятность минус цель: у верного класса отрицательна, у остальных положительна.', ['Вычтите цель класса из его вероятности: 1 у верного, 0 у остальных (или сглаженную).', 'Если есть вес верного класса — умножьте все сигналы на него.'], 'Сумма всех сигналов равна нулю — удобная проверка.', 'Вероятность минус цель; сумма сигналов — ноль.'],
      en: ['The signal of a class', 'The probability minus the target: negative for the right class, positive for the others.', ['Subtract the target of the class from its probability: 1 for the right one, 0 for the others (or the smoothed one).', 'If the right class has a weight, multiply all signals by it.'], 'The signals add up to zero — a handy check.', 'The probability minus the target; the signals add up to zero.'],
      uz: ['Sinf signali', 'Ehtimollik minus maqsad: to‘g‘ri sinfda manfiy, qolganlarida musbat.', ['Ehtimollikdan sinf maqsadini ayiring: to‘g‘risida 1, qolganlarida 0 (yoki silliqlangani).', 'To‘g‘ri sinf vazni bo‘lsa — barcha signallarni unga ko‘paytiring.'], 'Barcha signallar yig‘indisi nol — qulay tekshiruv.', 'Ehtimollik minus maqsad; signallar yig‘indisi — nol.'],
    },
    gwm: {
      rule: R`\frac{\partial L}{\partial w_{ic}} = \delta_c\,x_i`, exIn: R`$\delta_c = -0{,}6,\ x_i = 2$`, ex: [R`\frac{\partial L}{\partial w_{ic}} = -0{,}6\cdot 2 = -1{,}2`],
      ru: ['Градиент веса матрицы', 'Первый номер — вход, второй — класс.', ['Возьмите сигнал класса (второй номер).', 'Умножьте на вход (первый номер).'], 'Столбец верного класса и остальные столбцы получают градиенты разных знаков.', 'Проверьте номера: класс — второй, вход — первый.'],
      en: ['The gradient of a matrix weight', 'The first index is the input, the second one is the class.', ['Take the signal of the class (the second index).', 'Multiply by the input (the first index).'], 'The column of the right class and the other columns get gradients of different signs.', 'Check the indices: the class is the second, the input is the first.'],
      uz: ['Matritsa og‘irligi gradiyenti', 'Birinchi raqam — kirish, ikkinchisi — sinf.', ['Sinf signalini oling (ikkinchi raqam).', 'Kirishga ko‘paytiring (birinchi raqam).'], 'To‘g‘ri sinf ustuni va qolgan ustunlar turli ishorali gradiyent oladi.', 'Raqamlarni tekshiring: sinf — ikkinchi, kirish — birinchi.'],
    },
    /* ---------------- распределения ---------------- */
    hterm: {
      rule: R`h_c = -p_c\ln p_c`, exIn: R`$p_c = 0{,}25$`, ex: [R`h_c = -0{,}25\cdot\ln 0{,}25 = 0{,}3466`],
      ru: ['Слагаемое энтропии', 'Удивление от исхода, взятое с его долей.', ['Найдите $-\\ln p_c$.', 'Умножьте на $p_c$.'], 'Логарифм вероятности отрицателен, минус делает слагаемое положительным.', 'Проверьте множитель $p_c$ и минус.'],
      en: ['A term of the entropy', 'The surprise of an outcome taken with its share.', ['Find $-\\ln p_c$.', 'Multiply by $p_c$.'], 'The logarithm of a probability is negative, the minus makes the term positive.', 'Check the factor $p_c$ and the minus.'],
      uz: ['Entropiya hadi', 'Natijadan hayrat, uning ulushi bilan olingan.', ['$-\\ln p_c$ ni toping.', '$p_c$ ga ko‘paytiring.'], 'Ehtimollik logarifmi manfiy, minus hadni musbat qiladi.', '$p_c$ ko‘paytuvchini va minusni tekshiring.'],
    },
    ent: {
      rule: R`H(p) = -\sum_c p_c\ln p_c`, exIn: R`$p = (0{,}5;\ 0{,}5)$`, ex: [R`H = \ln 2 = 0{,}6931`],
      ru: ['Энтропия данных', 'Среднее удивление того, кто знает настоящие вероятности. Меньше не бывает ни у какой модели.', ['Сложите слагаемые всех исходов.'], 'Это свойство данных: обучением её не уменьшить.', 'Сумма по всем исходам.'],
      en: ['The entropy of the data', 'The mean surprise of someone who knows the true probabilities. No model can do better.', ['Add the terms of all outcomes.'], 'It is a property of the data: training cannot reduce it.', 'The sum over all outcomes.'],
      uz: ['Ma’lumotlar entropiyasi', 'Haqiqiy ehtimolliklarni biladigan odamning o‘rtacha hayrati. Hech bir modelda bundan kam bo‘lmaydi.', ['Barcha natijalar hadlarini qo‘shing.'], 'Bu ma’lumot xossasi: o‘qitish uni kamaytirmaydi.', 'Barcha natijalar bo‘yicha yig‘indi.'],
    },
    cterm: {
      rule: R`c_c = -p_c\ln q_c`, exIn: R`$p_c = 0{,}5,\ q_c = 0{,}25$`, ex: [R`c_c = -0{,}5\cdot\ln 0{,}25 = 0{,}6931`],
      ru: ['Слагаемое перекрёстной энтропии', 'Удивляется модель (по своим $q$), а случаются исходы по настоящим $p$.', ['Логарифм берите от $q_c$.', 'Доля — $p_c$.'], 'Если поменять $p$ и $q$ местами, получится другая величина.', 'Под логарифмом — модель $q$, снаружи — данные $p$.'],
      en: ['A term of the cross-entropy', 'The model is surprised (by its own $q$), while outcomes happen by the true $p$.', ['Take the logarithm of $q_c$.', 'The share is $p_c$.'], 'Swapping $p$ and $q$ gives a different quantity.', 'The model $q$ stands under the logarithm, the data $p$ — outside.'],
      uz: ['Kross-entropiya hadi', 'Model o‘z $q$ si bo‘yicha hayratlanadi, natijalar esa haqiqiy $p$ bo‘yicha yuz beradi.', ['Logarifmni $q_c$ dan oling.', 'Ulush — $p_c$.'], '$p$ va $q$ o‘rni almashsa, boshqa kattalik chiqadi.', 'Logarifm ostida — model $q$, tashqarida — ma’lumot $p$.'],
    },
    xent: {
      rule: R`\mathrm{CE}(p, q) = -\sum_c p_c\ln q_c`, exIn: R`$c = (0{,}3;\ 0{,}8)$`, ex: [R`\mathrm{CE} = 0{,}3 + 0{,}8 = 1{,}1`],
      ru: ['Перекрёстная энтропия', 'Среднее удивление модели настоящим данным — это и есть потери классификатора.', ['Сложите слагаемые всех исходов.'], 'Не бывает меньше энтропии $H(p)$.', 'Сумма по всем исходам; результат не меньше $H$.'],
      en: ['The cross-entropy', 'The mean surprise of the model by the real data — this is the loss of a classifier.', ['Add the terms of all outcomes.'], 'It is never below the entropy $H(p)$.', 'The sum over all outcomes; the result is not below $H$.'],
      uz: ['Kross-entropiya', 'Modelning haqiqiy ma’lumotdan o‘rtacha hayrati — klassifikator yo‘qotishi shu.', ['Barcha natijalar hadlarini qo‘shing.'], '$H(p)$ entropiyadan kichik bo‘lmaydi.', 'Barcha natijalar bo‘yicha yig‘indi; natija $H$ dan kichik emas.'],
    },
    kl: {
      rule: R`\mathrm{KL}(p\,\|\,q) = \mathrm{CE} - H`, exIn: R`$\mathrm{CE} = 1{,}1,\ H = 0{,}9$`, ex: [R`\mathrm{KL} = 1{,}1 - 0{,}9 = 0{,}2`],
      ru: ['Расхождение KL', 'Лишнее удивление: цена того, что модель пользуется $q$ вместо $p$.', ['Вычтите энтропию из перекрёстной.'], 'Не бывает отрицательным; ноль — только при $q = p$.', 'Перекрёстная энтропия минус энтропия.'],
      en: ['The KL divergence', 'The extra surprise: the price of using $q$ instead of $p$.', ['Subtract the entropy from the cross-entropy.'], 'It is never negative; zero only when $q = p$.', 'The cross-entropy minus the entropy.'],
      uz: ['KL farqi', 'Ortiqcha hayrat: model $p$ o‘rniga $q$ dan foydalangani narxi.', ['Kross-entropiyadan entropiyani ayiring.'], 'Manfiy bo‘lmaydi; nol — faqat $q = p$ da.', 'Kross-entropiya minus entropiya.'],
    },
    rterm: {
      rule: R`r_c = q_c\ln\frac{q_c}{p_c}`, exIn: R`$q_c = 0{,}5,\ p_c = 0{,}25$`, ex: [R`r_c = 0{,}5\cdot\ln 2 = 0{,}3466`],
      ru: ['Слагаемое обратного KL', 'Теперь доли берут у модели.', ['Разделите $q_c$ на $p_c$ и возьмите логарифм.', 'Умножьте на $q_c$.'], 'Отдельное слагаемое может быть отрицательным, сумма — нет.', 'В дроби сверху $q_c$, снизу $p_c$; множитель — $q_c$.'],
      en: ['A term of the reverse KL', 'The shares are taken from the model now.', ['Divide $q_c$ by $p_c$ and take the logarithm.', 'Multiply by $q_c$.'], 'A single term may be negative, the sum may not.', 'In the fraction $q_c$ is on top, $p_c$ below; the factor is $q_c$.'],
      uz: ['Teskari KL hadi', 'Endi ulushlar modeldan olinadi.', ['$q_c$ ni $p_c$ ga bo‘lib, logarifmini oling.', '$q_c$ ga ko‘paytiring.'], 'Alohida had manfiy bo‘lishi mumkin, yig‘indi — yo‘q.', 'Kasrda tepada $q_c$, pastda $p_c$; ko‘paytuvchi — $q_c$.'],
    },
    klr: {
      rule: R`\mathrm{KL}(q\,\|\,p) = \sum_c q_c\ln\frac{q_c}{p_c}`, exIn: R`$r = (0{,}35;\ -0{,}2)$`, ex: [R`\mathrm{KL}_{\leftarrow} = 0{,}35 - 0{,}2 = 0{,}15`],
      ru: ['KL в обратную сторону', 'Расхождение, посчитанное с точки зрения модели.', ['Сложите слагаемые всех исходов вместе со знаками.'], 'С прямым KL не совпадает: это не расстояние.', 'Сложите слагаемые со знаками.'],
      en: ['KL the other way', 'The divergence seen from the side of the model.', ['Add the terms of all outcomes with their signs.'], 'It differs from the direct KL: this is not a distance.', 'Add the terms with their signs.'],
      uz: ['Teskari tomonga KL', 'Model nuqtai nazaridan hisoblangan farq.', ['Barcha natijalar hadlarini ishoralari bilan qo‘shing.'], 'To‘g‘ri KL bilan mos kelmaydi: bu masofa emas.', 'Hadlarni ishoralari bilan qo‘shing.'],
    },
    /* ---------------- Dice ---------------- */
    inter: {
      rule: R`I = \sum_i p_i\,y_i`, exIn: R`$p = (0{,}8;\ 0{,}3),\ y = (1;\ 0)$`, ex: [R`I = 0{,}8\cdot 1 + 0{,}3\cdot 0 = 0{,}8`],
      ru: ['Пересечение', 'Сколько вероятности модель положила на пиксели объекта.', ['Возьмите вероятности только тех пикселей, где $y_i = 1$.', 'Сложите.'], 'Пиксели фона в пересечение не входят.', 'Складывают только пиксели объекта.'],
      en: ['The overlap', 'How much probability the model put on the pixels of the object.', ['Take only the probabilities of the pixels with $y_i = 1$.', 'Add.'], 'Background pixels do not enter the overlap.', 'Only the pixels of the object are added.'],
      uz: ['Kesishma', 'Model obyekt piksellariga qancha ehtimollik qo‘ygan.', ['Faqat $y_i = 1$ bo‘lgan piksellar ehtimolliklarini oling.', 'Qo‘shing.'], 'Fon piksellari kesishmaga kirmaydi.', 'Faqat obyekt piksellari qo‘shiladi.'],
    },
    sums: {
      rule: R`S = \sum_i p_i + \sum_i y_i`, exIn: R`$p = (0{,}8;\ 0{,}3),\ y = (1;\ 0)$`, ex: [R`S = 1{,}1 + 1 = 2{,}1`],
      ru: ['Общая сумма', 'Размер предсказанной области плюс размер настоящей.', ['Сложите вероятности всех пикселей.', 'Прибавьте число пикселей объекта.'], 'Здесь участвуют все пиксели: лишний фон увеличивает $S$ и потери.', 'Сложите все вероятности и число пикселей объекта.'],
      en: ['The total sum', 'The size of the predicted area plus the size of the real one.', ['Add the probabilities of all pixels.', 'Add the number of object pixels.'], 'All pixels take part here: extra background makes $S$ and the loss larger.', 'Add all probabilities and the number of object pixels.'],
      uz: ['Umumiy yig‘indi', 'Bashorat qilingan soha o‘lchami plyus haqiqiysi.', ['Barcha piksellar ehtimolliklarini qo‘shing.', 'Obyekt piksellari sonini qo‘shing.'], 'Bu yerda barcha piksellar qatnashadi: ortiqcha fon $S$ ni va yo‘qotishni oshiradi.', 'Barcha ehtimolliklarni va obyekt piksellari sonini qo‘shing.'],
    },
    ldice: {
      rule: R`L = 1 - \frac{2I + \varepsilon}{S + \varepsilon}`, exIn: R`$I = 0{,}8,\ S = 2{,}1,\ \varepsilon = 1$`, ex: [R`L = 1 - \frac{2{,}6}{3{,}1} = 0{,}1613`],
      ru: ['Потери Dice', 'Единица минус доля совпадения двух областей.', [R`Числитель: $2I + \varepsilon$.`, R`Знаменатель: $S + \varepsilon$.`, 'Вычтите дробь из 1.'], R`Добавка $\varepsilon$ стоит и сверху, и снизу.`, 'Проверьте двойку, обе добавки и вычитание из единицы.'],
      en: ['The Dice loss', 'One minus the share of coincidence of the two areas.', [R`The numerator: $2I + \varepsilon$.`, R`The denominator: $S + \varepsilon$.`, 'Subtract the fraction from 1.'], R`The addition $\varepsilon$ stands both above and below.`, 'Check the two, both additions and the subtraction from one.'],
      uz: ['Dice yo‘qotishi', 'Bir minus ikki sohaning mos kelish ulushi.', [R`Surat: $2I + \varepsilon$.`, R`Maxraj: $S + \varepsilon$.`, 'Kasrni 1 dan ayiring.'], R`$\varepsilon$ qo‘shimcha tepada ham, pastda ham bor.`, '2 ni, ikkala qo‘shimchani va birdan ayirishni tekshiring.'],
    },
    gI: {
      rule: R`\frac{\partial L}{\partial I} = -\frac{2}{S + \varepsilon}`, exIn: R`$S = 3,\ \varepsilon = 1$`, ex: [R`\frac{\partial L}{\partial I} = -\frac{2}{4} = -0{,}5`],
      ru: ['Производная по пересечению', 'Чем больше пересечение, тем меньше потери — поэтому минус.', [R`Разделите 2 на $S + \varepsilon$.`, 'Поставьте минус.'], '$I$ стоит только в числителе.', R`Проверьте двойку, $\varepsilon$ и минус.`],
      en: ['The derivative with respect to the overlap', 'The larger the overlap, the smaller the loss — hence the minus.', [R`Divide 2 by $S + \varepsilon$.`, 'Put a minus.'], '$I$ stands only in the numerator.', R`Check the two, $\varepsilon$ and the minus.`],
      uz: ['Kesishma bo‘yicha hosila', 'Kesishma qancha katta bo‘lsa, yo‘qotish shuncha kichik — shuning uchun minus.', [R`2 ni $S + \varepsilon$ ga bo‘ling.`, 'Minus qo‘ying.'], '$I$ faqat suratda turadi.', R`2 ni, $\varepsilon$ ni va minusni tekshiring.`],
    },
    gS: {
      rule: R`\frac{\partial L}{\partial S} = \frac{2I + \varepsilon}{(S + \varepsilon)^2}`, exIn: R`$I = 0{,}5,\ S = 3,\ \varepsilon = 1$`, ex: [R`\frac{\partial L}{\partial S} = \frac{2}{16} = 0{,}125`],
      ru: ['Производная по сумме', 'Знаменатель растёт — дробь уменьшается, а потери увеличиваются.', [R`Числитель — $2I + \varepsilon$.`, 'Знаменатель — в квадрате.'], 'Минус от производной дроби и минус перед дробью дают плюс.', 'Проверьте квадрат знаменателя и знак плюс.'],
      en: ['The derivative with respect to the sum', 'The denominator grows — the fraction falls and the loss rises.', [R`The numerator is $2I + \varepsilon$.`, 'The denominator is squared.'], 'The minus of the derivative of the fraction and the minus before it give a plus.', 'Check the squared denominator and the plus sign.'],
      uz: ['Yig‘indi bo‘yicha hosila', 'Maxraj o‘ssa, kasr kamayadi, yo‘qotish esa oshadi.', [R`Surat — $2I + \varepsilon$.`, 'Maxraj — kvadratda.'], 'Kasr hosilasidagi minus va kasr oldidagi minus plyus beradi.', 'Maxraj kvadratini va plyus ishorani tekshiring.'],
    },
    ddice: {
      rule: R`\delta_i = \left(\frac{\partial L}{\partial I}\,y_i + \frac{\partial L}{\partial S}\right)p_i\,(1 - p_i)`, exIn: R`$y_i = 1,\ \frac{\partial L}{\partial I} = -0{,}5,\ \frac{\partial L}{\partial S} = 0{,}125,\ p_i = 0{,}5$`, ex: [R`\delta_i = (-0{,}5 + 0{,}125)\cdot 0{,}25 = -0{,}0938`],
      ru: ['Сигнал пикселя', 'Пиксель объекта влияет и на $I$, и на $S$; пиксель фона — только на $S$.', ['Сложите нужные производные.', 'Умножьте на наклон сигмоиды $p_i(1 - p_i)$.'], 'У объекта сигнал отрицательный (поднять), у фона положительный (опустить).', 'Проверьте, входит ли пиксель в пересечение, и множитель $p_i(1 - p_i)$.'],
      en: ['The signal of a pixel', 'An object pixel affects both $I$ and $S$; a background one — only $S$.', ['Add the derivatives needed.', 'Multiply by the slope of the sigmoid $p_i(1 - p_i)$.'], 'For the object the signal is negative (raise it), for the background — positive (lower it).', 'Check whether the pixel enters the overlap, and the factor $p_i(1 - p_i)$.'],
      uz: ['Piksel signali', 'Obyekt pikseli $I$ ga ham, $S$ ga ham ta’sir qiladi; fon pikseli — faqat $S$ ga.', ['Kerakli hosilalarni qo‘shing.', 'Sigmoida qiyaligi $p_i(1 - p_i)$ ga ko‘paytiring.'], 'Obyektda signal manfiy (ko‘tarish), fonda musbat (tushirish).', 'Piksel kesishmaga kirishini va $p_i(1 - p_i)$ ko‘paytuvchini tekshiring.'],
    },
    /* ---------------- тройки ---------------- */
    diff: {
      rule: R`u = a - p,\qquad v = a - n`, exIn: R`$a_1 = 1,\ p_1 = 3$`, ex: [R`u_1 = 1 - 3 = -2`],
      ru: ['Разность координат', 'На сколько якорь отстоит от своего ($u$) и от чужого ($v$) по этой оси.', ['Вычтите координату второго вектора из координаты якоря.'], 'Из якоря вычитают, а не наоборот: знак понадобится в градиенте.', 'Якорь минус второй вектор.'],
      en: ['The difference of coordinates', 'How far the anchor is from the same one ($u$) and from the other one ($v$) along this axis.', ['Subtract the coordinate of the second vector from the anchor’s.'], 'Subtract from the anchor, not the other way round: the gradient needs the sign.', 'The anchor minus the second vector.'],
      uz: ['Koordinatalar ayirmasi', 'Langar shu o‘q bo‘yicha o‘zinikidan ($u$) va begonadan ($v$) qancha uzoq.', ['Langar koordinatasidan ikkinchi vektornikini ayiring.'], 'Langardan ayiriladi, aksincha emas: ishora gradiyentda kerak bo‘ladi.', 'Langar minus ikkinchi vektor.'],
    },
    dist2: {
      rule: R`D = u_1^2 + u_2^2`, exIn: R`$u = (-2;\ 1)$`, ex: [R`D = 4 + 1 = 5`],
      ru: ['Квадрат расстояния', 'Насколько далеки два вектора. Квадрат берут, чтобы обойтись без корня.', ['Возведите обе разности в квадрат.', 'Сложите.'], 'Корень здесь не извлекают.', 'Сумма квадратов, без корня.'],
      en: ['The squared distance', 'How far the two vectors are. The square is used to avoid a root.', ['Square both differences.', 'Add.'], 'No root is taken here.', 'The sum of squares, without a root.'],
      uz: ['Masofa kvadrati', 'Ikki vektor qanchalik uzoq. Ildizsiz ishlash uchun kvadrat olinadi.', ['Ikkala ayirmani kvadratga oshiring.', 'Qo‘shing.'], 'Bu yerda ildiz olinmaydi.', 'Kvadratlar yig‘indisi, ildizsiz.'],
    },
    slack: {
      rule: R`t = D_p - D_n + m`, exIn: R`$D_p = 5,\ D_n = 3,\ m = 1$`, ex: [R`t = 5 - 3 + 1 = 3`],
      ru: ['Нарушение отступа', 'Свой должен быть ближе чужого хотя бы на $m$. Плюс — условие нарушено.', ['Вычтите расстояние до чужого из расстояния до своего.', 'Прибавьте отступ $m$.'], 'Даже если свой ближе, запаса может не хватить.', 'Свой минус чужой плюс отступ.'],
      en: ['The violation of the margin', 'The same one must be closer than the other by at least $m$. Plus — the condition is violated.', ['Subtract the distance to the other from the distance to the same.', 'Add the margin $m$.'], 'Even if the same one is closer, the reserve may be too small.', 'The same minus the other plus the margin.'],
      uz: ['Chegaraning buzilishi', 'O‘ziniki begonadan kamida $m$ ga yaqin bo‘lishi kerak. Plyus — shart buzilgan.', ['O‘zinikigacha masofadan begonagacha masofani ayiring.', '$m$ chegarani qo‘shing.'], 'O‘ziniki yaqinroq bo‘lsa ham, zaxira yetmasligi mumkin.', 'O‘ziniki minus begona plyus chegara.'],
    },
    ltri: {
      rule: R`L = \max(0,\ D_p - D_n + m)`, exIn: R`$t = -2$`, ex: [R`L = \max(0;\ -2) = 0`],
      ru: ['Потери тройки', 'Штраф только за нарушение; если отступ есть — ноль.', ['Сравните $t$ с нулём и возьмите большее.'], 'Отрицательными потери не бывают.', 'Большее из $t$ и нуля.'],
      en: ['The triplet loss', 'A penalty only for a violation; with the margin kept it is zero.', ['Compare $t$ with zero and take the larger one.'], 'The loss is never negative.', 'The larger of $t$ and zero.'],
      uz: ['Uchlik yo‘qotishi', 'Faqat buzilish uchun jarima; chegara saqlansa — nol.', ['$t$ ni nol bilan solishtirib, kattasini oling.'], 'Yo‘qotish manfiy bo‘lmaydi.', '$t$ va noldan kattasi.'],
    },
    gD: {
      rule: R`\frac{\partial L}{\partial D_p} = 1,\quad \frac{\partial L}{\partial D_n} = -1\ \ (t > 0);\qquad 0,\ 0\ \ (t < 0)`, exIn: R`$t = 3$`, ex: [R`\frac{\partial L}{\partial D_p} = 1,\quad \frac{\partial L}{\partial D_n} = -1`],
      ru: ['Производная по расстоянию', 'Растёт расстояние до своего — потери растут; растёт до чужого — падают.', ['Посмотрите на знак $t$.', 'Плюс — 1 и −1. Минус — оба нуля.'], 'За отступом тройка молчит: все градиенты нулевые.', 'Проверьте знак $t$.'],
      en: ['The derivative with respect to a distance', 'A growing distance to the same raises the loss; to the other — lowers it.', ['Look at the sign of $t$.', 'Plus — 1 and −1. Minus — both zeros.'], 'Beyond the margin the triplet is silent: all gradients are zero.', 'Check the sign of $t$.'],
      uz: ['Masofa bo‘yicha hosila', 'O‘zinikigacha masofa o‘ssa — yo‘qotish oshadi; begonagacha o‘ssa — kamayadi.', ['$t$ ishorasiga qarang.', 'Plyus — 1 va −1. Minus — ikkalasi nol.'], 'Chegaradan keyin uchlik jim: barcha gradiyentlar nol.', '$t$ ishorasini tekshiring.'],
    },
    ganc: {
      rule: R`\frac{\partial L}{\partial a_i} = 2u_i\,\frac{\partial L}{\partial D_p} + 2v_i\,\frac{\partial L}{\partial D_n}`, exIn: R`$u_i = -2,\ v_i = 1,\ (1;\ -1)$`, ex: [R`2\cdot(-2)\cdot 1 + 2\cdot 1\cdot(-1) = -6`],
      ru: ['Градиент якоря', 'Якорь входит в оба расстояния — вклады складываются.', ['Умножьте $2u_i$ на производную по $D_p$.', 'Умножьте $2v_i$ на производную по $D_n$.', 'Сложите.'], 'Шаг тянет якорь к своему и отталкивает от чужого.', 'Нужны оба вклада с их знаками.'],
      en: ['The gradient of the anchor', 'The anchor enters both distances — the contributions add up.', ['Multiply $2u_i$ by the derivative with respect to $D_p$.', 'Multiply $2v_i$ by the derivative with respect to $D_n$.', 'Add.'], 'The step pulls the anchor to the same one and pushes it from the other.', 'Both contributions are needed with their signs.'],
      uz: ['Langar gradiyenti', 'Langar ikkala masofaga kiradi — hissalar qo‘shiladi.', ['$2u_i$ ni $D_p$ bo‘yicha hosilaga ko‘paytiring.', '$2v_i$ ni $D_n$ bo‘yicha hosilaga ko‘paytiring.', 'Qo‘shing.'], 'Qadam langarni o‘zinikiga tortadi va begonadan itaradi.', 'Ishoralari bilan ikkala hissa ham kerak.'],
    },
    gvec: {
      rule: R`\frac{\partial L}{\partial p_i} = -2u_i\,\frac{\partial L}{\partial D_p},\qquad \frac{\partial L}{\partial n_i} = -2v_i\,\frac{\partial L}{\partial D_n}`, exIn: R`$v_i = 1,\ \frac{\partial L}{\partial D_n} = -1$`, ex: [R`\frac{\partial L}{\partial n_i} = -2\cdot 1\cdot(-1) = 2`],
      ru: ['Градиент второго вектора', 'Он входит в разность с минусом, поэтому перед произведением минус.', ['Удвойте разность координат.', 'Умножьте на производную по своему расстоянию.', 'Поменяйте знак.'], 'У чужого два минуса дают плюс.', 'Проверьте минус от разности и своё расстояние.'],
      en: ['The gradient of the second vector', 'It enters the difference with a minus, so there is a minus before the product.', ['Double the difference of the coordinates.', 'Multiply by the derivative with respect to its distance.', 'Change the sign.'], 'For the other one two minuses give a plus.', 'Check the minus from the difference and the right distance.'],
      uz: ['Ikkinchi vektor gradiyenti', 'U ayirmaga minus bilan kiradi, shuning uchun ko‘paytma oldida minus.', ['Koordinatalar ayirmasini ikkilang.', 'O‘z masofasi bo‘yicha hosilaga ko‘paytiring.', 'Ishorasini almashtiring.'], 'Begonada ikki minus plyus beradi.', 'Ayirmadan kelgan minusni va o‘z masofasini tekshiring.'],
    },
  };
  // поля с одинаковой справкой
  const ALIAS = { lb_bce: 'lbce', lb_mse: 'lmse', ga_bce: 'gab', ga_mse: 'gam', dz_bce: 'gzb', dz_mse: 'gzm' };
  Object.keys(ALIAS).forEach((k) => { F[k] = F[ALIAS[k]]; });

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
  MC.lossTexts = MC.lossTexts || {};
  Object.assign(MC.lossTexts, { FHELP, NUDGE, ALIAS });
})(typeof window !== 'undefined' ? window : globalThis);
