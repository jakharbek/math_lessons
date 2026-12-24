/* =====================================================================================
 * Тренажёр «Предел»: справка каждого поля ответа и «что проверить» при неузнанной ошибке — на трёх языках.
 * Запись: rule — формула (или [ru, en, uz]), exIn и ex — пример на своих числах, ru | en | uz — [название, что это,
 * [как считать], частая ошибка, что проверить]. Подключается после steptext.js, до texts.js. TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const F = {
    form: {
      rule: R`\tfrac00,\ \tfrac{\infty}{\infty},\ 0\cdot\infty,\ \infty - \infty,\ 1^{\infty},\ 0^{0},\ \infty^{0}`, exIn: R`$\frac{x^2 - 1}{x - 1}$, $x \to 1$`, ex: [R`\frac{1 - 1}{1 - 1} \to \tfrac00`],
      ru: ['Что даёт подстановка', 'Вид выражения после подстановки точки. Семь видов — неопределённости: по ним одним ответ не узнать.', ['Посмотрите, к чему стремится каждая часть.', 'Если получилось обычное число — это и есть предел.', 'Если неопределённость — выражение нужно преобразовать.'], '$\\tfrac00$ — не ноль и не единица, а число, делённое на ноль, — не неопределённость: это бесконечность.', 'Проверьте верх и низ по отдельности.'],
      en: ['What the substitution gives', 'The form of the expression after substituting the point. Seven forms are indeterminate: they alone do not tell the answer.', ['See where every part tends.', 'If you get an ordinary number, it is the limit.', 'If the form is indeterminate, the expression must be transformed.'], '$\\tfrac00$ is neither zero nor one, and a number over zero is not indeterminate: it is infinity.', 'Check the top and the bottom separately.'],
      uz: ['Qo‘yish nima beradi', 'Nuqtani qo‘ygandan keyingi ko‘rinish. Yetti ko‘rinish — aniqmaslik: faqat ularga qarab javobni bilib bo‘lmaydi.', ['Har bir qism nimaga intilishiga qarang.', 'Oddiy son chiqsa — bu limitning o‘zi.', 'Aniqmaslik bo‘lsa — ifoda shaklini o‘zgartirish kerak.'], '$\\tfrac00$ nol ham, bir ham emas; nolga bo‘lingan son esa aniqmaslik emas: bu cheksizlik.', 'Surat va maxrajni alohida tekshiring.'],
    },
    near: {
      rule: R`f(a \pm h)`, exIn: R`$f(x) = \frac{x^2 - 1}{x - 1},\ a = 1,\ h = 0{,}1$`, ex: [R`f(1{,}1) = \frac{1{,}21 - 1}{0{,}1} = 2{,}1`],
      ru: ['Значение рядом с точкой', 'Функция в точке, сдвинутой от $a$ на маленький шаг.', ['Найдите аргумент: точка минус или плюс шаг.', 'Подставьте его в формулу.', 'Запишите не меньше четырёх знаков после запятой.'], 'Подставляют весь аргумент, а не один только шаг.', 'Проверьте аргумент и число знаков после запятой.'],
      en: ['The value near the point', 'The function at a point shifted from $a$ by a small step.', ['Find the argument: the point minus or plus the step.', 'Substitute it into the formula.', 'Write at least four decimals.'], 'The whole argument is substituted, not the step alone.', 'Check the argument and the number of decimals.'],
      uz: ['Nuqta yaqinidagi qiymat', '$a$ dan kichik qadamga siljigan nuqtadagi funksiya.', ['Argumentni toping: nuqta minus yoki plyus qadam.', 'Uni formulaga qo‘ying.', 'Verguldan keyin kamida to‘rt raqam yozing.'], 'Faqat qadam emas, butun argument qo‘yiladi.', 'Argumentni va verguldan keyingi raqamlar sonini tekshiring.'],
    },
    limL: {
      rule: R`\lim_{x \to a^{-}} f(x)`, exIn: R`$f(x) = \frac{|x|}{x},\ a = 0$`, ex: [R`x < 0:\ \frac{-x}{x} = -1`],
      ru: ['Предел слева', 'К чему идут значения, когда аргумент подходит к точке со стороны меньших чисел.', ['Возьмите формулу, которая действует при $x < a$.', 'Найдите, к чему она стремится.', 'Бесконечность пишут со знаком.'], 'Минус у $a^{-}$ — это сторона, а не знак числа.', 'Проверьте, что взяты точки левее $a$.'],
      en: ['The left limit', 'What the values tend to when the argument comes to the point from smaller numbers.', ['Take the formula that works for $x < a$.', 'Find what it tends to.', 'Infinity is written with a sign.'], 'The minus in $a^{-}$ is the side, not the sign of the number.', 'Check that the points to the left of $a$ are used.'],
      uz: ['Chap limit', 'Argument nuqtaga kichik sonlar tomondan yaqinlashganda qiymatlar nimaga boradi.', ['$x < a$ da ishlaydigan formulani oling.', 'U nimaga intilishini toping.', 'Cheksizlik ishorasi bilan yoziladi.'], '$a^{-}$ dagi minus — tomon, son ishorasi emas.', '$a$ dan chapdagi nuqtalar olinganini tekshiring.'],
    },
    limR: {
      rule: R`\lim_{x \to a^{+}} f(x)`, exIn: R`$f(x) = \frac{|x|}{x},\ a = 0$`, ex: [R`x > 0:\ \frac{x}{x} = 1`],
      ru: ['Предел справа', 'К чему идут значения, когда аргумент подходит к точке со стороны больших чисел.', ['Возьмите формулу, которая действует при $x > a$.', 'Найдите, к чему она стремится.', 'Бесконечность пишут со знаком.'], 'Значение в самой точке здесь не участвует.', 'Проверьте, что взяты точки правее $a$.'],
      en: ['The right limit', 'What the values tend to when the argument comes to the point from larger numbers.', ['Take the formula that works for $x > a$.', 'Find what it tends to.', 'Infinity is written with a sign.'], 'The value at the point itself does not take part.', 'Check that the points to the right of $a$ are used.'],
      uz: ['O‘ng limit', 'Argument nuqtaga katta sonlar tomondan yaqinlashganda qiymatlar nimaga boradi.', ['$x > a$ da ishlaydigan formulani oling.', 'U nimaga intilishini toping.', 'Cheksizlik ishorasi bilan yoziladi.'], 'Nuqtaning o‘zidagi qiymat bu yerda qatnashmaydi.', '$a$ dan o‘ngdagi nuqtalar olinganini tekshiring.'],
    },
    lim: {
      rule: R`\lim_{x \to a} f(x) = L \iff \lim_{x \to a^{-}} f(x) = \lim_{x \to a^{+}} f(x) = L`, exIn: [R`слева 2, справа 2`, 'left 2, right 2', 'chapda 2, o‘ngda 2'], ex: [R`\lim_{x \to a} f(x) = 2`],
      ru: ['Предел', 'Число, к которому подходят значения функции, когда аргумент подходит к точке с любой стороны.', ['Сравните пределы слева и справа.', 'Совпали — это и есть предел.', 'Разные — напишите «нет».'], 'Предел может существовать там, где функция не определена, и отличаться от её значения.', 'Сравните обе стороны.'],
      en: ['The limit', 'The number that the values of the function come close to when the argument comes to the point from either side.', ['Compare the left and the right limits.', 'If they coincide, this is the limit.', 'If they differ, write “none”.'], 'The limit may exist where the function is undefined, and it may differ from the value.', 'Compare both sides.'],
      uz: ['Limit', 'Argument nuqtaga istalgan tomondan yaqinlashganda funksiya qiymatlari yaqinlashadigan son.', ['Chap va o‘ng limitlarni solishtiring.', 'Teng bo‘lsa — bu limit.', 'Har xil bo‘lsa — «yo‘q» deb yozing.'], 'Limit funksiya aniqlanmagan joyda ham mavjud bo‘lishi va qiymatidan farq qilishi mumkin.', 'Ikkala tomonni solishtiring.'],
    },
    zeroTop: {
      rule: R`P(a)`, exIn: R`$P(x) = x^2 - 9,\ a = 3$`, ex: [R`P(3) = 9 - 9 = 0`],
      ru: ['Числитель в точке', 'Значение верхней части дроби при $x = a$.', ['Подставьте $a$ вместо каждого $x$.', 'Посчитайте.'], 'Квадрат отрицательного числа положителен.', 'Проверьте знаки при подстановке.'],
      en: ['The numerator at the point', 'The value of the top of the fraction at $x = a$.', ['Put $a$ in place of every $x$.', 'Compute.'], 'The square of a negative number is positive.', 'Check the signs in the substitution.'],
      uz: ['Nuqtadagi surat', '$x = a$ da kasr yuqorisining qiymati.', ['Har bir $x$ o‘rniga $a$ ni qo‘ying.', 'Hisoblang.'], 'Manfiy son kvadrati musbat.', 'Qo‘yishdagi ishoralarni tekshiring.'],
    },
    zeroBot: {
      rule: R`Q(a)`, exIn: R`$Q(x) = x - 3,\ a = 3$`, ex: [R`Q(3) = 3 - 3 = 0`],
      ru: ['Знаменатель в точке', 'Значение нижней части дроби при $x = a$. Ноль здесь и создаёт трудность.', ['Подставьте $a$ вместо каждого $x$.', 'Посчитайте.'], 'На ноль делить нельзя — но предел на саму точку и не смотрит.', 'Проверьте знаки при подстановке.'],
      en: ['The denominator at the point', 'The value of the bottom of the fraction at $x = a$. A zero here makes the difficulty.', ['Put $a$ in place of every $x$.', 'Compute.'], 'Division by zero is impossible — but the limit does not look at the point itself.', 'Check the signs in the substitution.'],
      uz: ['Nuqtadagi maxraj', '$x = a$ da kasr pastining qiymati. Bu yerdagi nol qiyinchilik tug‘diradi.', ['Har bir $x$ o‘rniga $a$ ni qo‘ying.', 'Hisoblang.'], 'Nolga bo‘lib bo‘lmaydi — lekin limit nuqtaning o‘ziga qaramaydi.', 'Qo‘yishdagi ishoralarni tekshiring.'],
    },
    quot: {
      rule: R`P(x) = (x - a)^{m}\,P_{1}(x)`, exIn: R`$P(x) = x^2 - x - 6,\ a = 3$`, ex: [R`x^2 - x - 6 = (x - 3)(x + 2)`, R`P_{1}(x) = x + 2`],
      ru: ['Что осталось после деления', 'Многочлен равен нулю в точке $a$, поэтому делится на $x - a$ без остатка.', ['Разложите многочлен на множители или разделите столбиком.', 'Уберите множитель с корнем $a$ в общей степени.', 'Проверьте умножением.'], 'Если $a$ отрицательное, множитель выглядит как $x + |a|$.', 'Перемножьте обратно и сравните с исходным многочленом.'],
      en: ['What remains after the division', 'The polynomial is zero at $a$, so it is divisible by $x - a$ without a remainder.', ['Factor the polynomial or use long division.', 'Remove the factor with the root $a$ in the common power.', 'Check by multiplying.'], 'If $a$ is negative, the factor looks like $x + |a|$.', 'Multiply back and compare with the original polynomial.'],
      uz: ['Bo‘lishdan keyin nima qoldi', 'Ko‘phad $a$ nuqtada nolga teng, shuning uchun $x - a$ ga qoldiqsiz bo‘linadi.', ['Ko‘phadni ko‘paytuvchilarga ajrating yoki ustun qilib bo‘ling.', 'Ildizi $a$ bo‘lgan ko‘paytuvchini umumiy darajada olib tashlang.', 'Ko‘paytirib tekshiring.'], '$a$ manfiy bo‘lsa, ko‘paytuvchi $x + |a|$ ko‘rinishida.', 'Qayta ko‘paytirib, dastlabki ko‘phad bilan solishtiring.'],
    },
    conj: {
      rule: R`u - v \;\longleftrightarrow\; u + v`, exIn: R`$\sqrt{x + 4} - 2$`, ex: [R`\sqrt{x + 4} + 2`],
      ru: ['Сопряжённое выражение', 'Те же два слагаемых, но с другим знаком между ними.', ['Найдите разность или сумму с корнем.', 'Поменяйте знак посередине.'], 'Под корнем ничего не меняют.', 'Меняется только знак между слагаемыми.'],
      en: ['The conjugate', 'The same two terms with the other sign between them.', ['Find the difference or the sum with the root.', 'Change the sign in the middle.'], 'Nothing changes under the root.', 'Only the sign between the terms changes.'],
      uz: ['Qo‘shma ifoda', 'O‘sha ikki had, faqat oradagi ishora boshqa.', ['Ildizli ayirma yoki yig‘indini toping.', 'O‘rtadagi ishorani almashtiring.'], 'Ildiz ostida hech narsa o‘zgarmaydi.', 'Faqat hadlar orasidagi ishora o‘zgaradi.'],
    },
    prod: {
      rule: R`(u - v)(u + v) = u^2 - v^2`, exIn: R`$(\sqrt{x + 4} - 2)(\sqrt{x + 4} + 2)$`, ex: [R`(x + 4) - 4 = x`],
      ru: ['Разность квадратов', 'Произведение разности на сумму: корни исчезают.', ['Возведите в квадрат первое слагаемое, затем второе.', 'Вычтите и приведите подобные.'], 'Квадрат корня — подкоренное выражение целиком, в скобках: перед ним может стоять минус.', 'Раскройте скобки со знаком минус ещё раз.'],
      en: ['The difference of squares', 'The product of the difference and the sum: the roots disappear.', ['Square the first term, then the second.', 'Subtract and collect like terms.'], 'The square of a root is the whole expression under it, in parentheses: there may be a minus before it.', 'Expand the parentheses with the minus once again.'],
      uz: ['Kvadratlar ayirmasi', 'Ayirmaning yig‘indiga ko‘paytmasi: ildizlar yo‘qoladi.', ['Avval birinchi, keyin ikkinchi hadni kvadratga oshiring.', 'Ayiring va o‘xshash hadlarni jamlang.'], 'Ildiz kvadrati — ildiz ostidagi butun ifoda, qavs ichida: oldida minus turishi mumkin.', 'Minusli qavslarni yana bir bor oching.'],
    },
    simp: {
      rule: R`g(x) = f(x)\ \text{,}\quad x \ne a`, exIn: R`$f(x) = \frac{(x - 3)(x + 2)}{x - 3}$`, ex: [R`g(x) = x + 2`],
      ru: ['Функция после сокращения', 'Та же функция, но без множителя, который давал ноль. Она отличается от прежней только в самой точке.', ['Запишите дробь с вынесенными множителями.', 'Сократите общий множитель.', 'Проверьте: при $x = a$ запись должна иметь смысл.'], 'Сокращают множители, а не слагаемые.', 'Проверьте сокращение подстановкой любого удобного числа.'],
      en: ['The function after cancelling', 'The same function without the factor that gave zero. It differs from the original only at the point itself.', ['Write the fraction with the factors taken out.', 'Cancel the common factor.', 'Check: at $x = a$ the expression must make sense.'], 'Factors are cancelled, not terms.', 'Check the cancelling by substituting any convenient number.'],
      uz: ['Qisqartirgandan keyingi funksiya', 'Nol bergan ko‘paytuvchisiz o‘sha funksiya. U dastlabkisidan faqat nuqtaning o‘zida farq qiladi.', ['Kasrni chiqarilgan ko‘paytuvchilar bilan yozing.', 'Umumiy ko‘paytuvchini qisqartiring.', 'Tekshiring: $x = a$ da yozuv ma’noga ega bo‘lishi kerak.'], 'Hadlar emas, ko‘paytuvchilar qisqartiriladi.', 'Istalgan qulay sonni qo‘yib, qisqartirishni tekshiring.'],
    },
    gval: {
      rule: R`\lim_{x \to a} f(x) = \lim_{x \to a} g(x) = g(a)`, exIn: R`$g(x) = x + 2,\ a = 3$`, ex: [R`g(3) = 5`],
      ru: ['Предел через упрощённую функцию', 'После сокращения функция непрерывна в точке, и предел равен её значению.', ['Подставьте $a$ в $g(x)$.', 'Посчитайте.'], 'Подставлять нужно в $g$, а не в исходную дробь.', 'Проверьте подстановку в $g$.'],
      en: ['The limit through the simplified function', 'After cancelling the function is continuous at the point, and the limit equals its value.', ['Put $a$ into $g(x)$.', 'Compute.'], 'Substitute into $g$, not into the original fraction.', 'Check the substitution into $g$.'],
      uz: ['Soddalashgan funksiya orqali limit', 'Qisqartirgandan keyin funksiya nuqtada uzluksiz va limit uning qiymatiga teng.', ['$a$ ni $g(x)$ ga qo‘ying.', 'Hisoblang.'], 'Dastlabki kasrga emas, $g$ ga qo‘yish kerak.', '$g$ ga qo‘yishni tekshiring.'],
    },
    chk: {
      rule: R`f(x_0) \approx L`, exIn: R`$f(x) = \frac{\sin x}{x},\ x_0 = 0{,}01$`, ex: [R`f(0{,}01) \approx 0{,}99998`],
      ru: ['Проверка числом', 'Настоящее значение функции рядом с точкой. Оно должно быть близко к найденному пределу.', ['Подставьте указанный аргумент в исходную функцию.', 'Угол синуса и косинуса — в радианах.', 'Запишите 4–5 значащих цифр.'], 'Калькулятор в режиме градусов даст неверное число.', 'Проверьте аргумент и число знаков; у синуса и косинуса — режим радиан.'],
      en: ['A numerical check', 'The real value of the function near the point. It must be close to the limit you have found.', ['Put the given argument into the original function.', 'The angle of the sine and the cosine is in radians.', 'Write 4–5 significant digits.'], 'A calculator in the degree mode gives a wrong number.', 'Check the argument and the number of digits; for a sine or a cosine, the radian mode.'],
      uz: ['Son bilan tekshirish', 'Nuqta yaqinidagi funksiyaning haqiqiy qiymati. U topilgan limitga yaqin bo‘lishi kerak.', ['Berilgan argumentni dastlabki funksiyaga qo‘ying.', 'Sinus va kosinus burchagi — radianda.', '4–5 qiymatli raqam yozing.'], 'Gradus rejimidagi kalkulyator noto‘g‘ri son beradi.', 'Argumentni va raqamlar sonini tekshiring; sinus va kosinusda — radian rejimini.'],
    },
    withK: {
      rule: R`\lim_{x \to a} (kx + c) = ka + c`, exIn: R`$kx + 1,\ a = 2$`, ex: [R`2k + 1`],
      ru: ['Предел с буквой', 'Предел той формулы, в которой стоит $k$. Ответ — выражение с $k$.', ['Подставьте $a$ вместо $x$.', 'Букву $k$ оставьте буквой.'], 'Число $k$ пока неизвестно, его найдут на следующем шаге.', 'В ответе должна остаться только буква $k$.'],
      en: ['The limit with a letter', 'The limit of the formula that contains $k$. The answer is an expression with $k$.', ['Put $a$ in place of $x$.', 'Leave $k$ as a letter.'], 'The number $k$ is still unknown; it is found at the next step.', 'Only the letter $k$ must remain in the answer.'],
      uz: ['Harfli limit', '$k$ turgan formulaning limiti. Javob — $k$ li ifoda.', ['$x$ o‘rniga $a$ ni qo‘ying.', '$k$ harfini harfligicha qoldiring.'], '$k$ hozircha noma’lum, u keyingi qadamda topiladi.', 'Javobda faqat $k$ harfi qolishi kerak.'],
    },
    kval: {
      rule: R`\lim_{x \to a^{-}} f(x) = \lim_{x \to a^{+}} f(x)`, exIn: R`$2k + 1 = 7$`, ex: [R`2k = 6`, R`k = 3`],
      ru: ['Значение $k$', 'Число, при котором две части графика сходятся в одной точке.', ['Приравняйте два предела.', 'Перенесите свободное число.', 'Разделите на коэффициент при $k$.'], 'Не перепутайте $k$ с самим пределом.', 'Подставьте найденное $k$ обратно: стороны должны совпасть.'],
      en: ['The value of $k$', 'The number for which the two parts of the graph meet at one point.', ['Set the two limits equal.', 'Move the constant.', 'Divide by the coefficient of $k$.'], 'Do not confuse $k$ with the limit itself.', 'Put the found $k$ back: the sides must coincide.'],
      uz: ['$k$ qiymati', 'Grafikning ikki qismi bitta nuqtada uchrashadigan son.', ['Ikki limitni tenglang.', 'Ozod sonni ko‘chiring.', '$k$ koeffitsiyentiga bo‘ling.'], '$k$ ni limitning o‘zi bilan adashtirmang.', 'Topilgan $k$ ni qayta qo‘ying: tomonlar teng bo‘lishi kerak.'],
    },
    fval: {
      rule: R`f(a)`, exIn: [R`$f(x) = 5$ при $x = 1$`, R`$f(x) = 5$ at $x = 1$`, R`$x = 1$ da $f(x) = 5$`], ex: [R`f(1) = 5`],
      ru: ['Значение в точке', 'То, что написано в условии для самой точки. Если там сказано «не определена», напишите «нет».', ['Найдите в условии строку «при $x = a$».', 'Перепишите число.'], 'Значение не обязано совпадать с пределом.', 'Посмотрите в условие, а не на соседние точки.'],
      en: ['The value at the point', 'What the statement says about the point itself. If it says “undefined”, write “none”.', ['Find the line “at $x = a$” in the statement.', 'Copy the number.'], 'The value need not coincide with the limit.', 'Look at the statement, not at the neighbouring points.'],
      uz: ['Nuqtadagi qiymat', 'Shartda nuqtaning o‘zi uchun yozilgan narsa. «Aniqlanmagan» deyilgan bo‘lsa, «yo‘q» deb yozing.', ['Shartdan «$x = a$ da» satrini toping.', 'Sonni ko‘chiring.'], 'Qiymat limitga teng bo‘lishi shart emas.', 'Qo‘shni nuqtalarga emas, shartga qarang.'],
    },
    type: {
      rule: [R`\text{слева} = \text{справа} = f(a)\ ?`, R`\text{left} = \text{right} = f(a)\ ?`, R`\text{chap} = \text{o‘ng} = f(a)\ ?`], exIn: ['слева 2, справа 2, значение 5', 'left 2, right 2, value 5', 'chapda 2, o‘ngda 2, qiymat 5'], ex: [R`2 = 2 \ne 5`],
      ru: ['Тип точки', 'Как ведёт себя функция в точке: гладко проходит или рвётся.', ['Сначала сравните стороны.', 'Затем сравните предел со значением.'], 'Дырка в графике — устранимый разрыв, а не скачок.', 'Сравните три числа по очереди.'],
      en: ['The type of the point', 'How the function behaves at the point: passes through or breaks.', ['Compare the sides first.', 'Then compare the limit with the value.'], 'A hole in the graph is a removable discontinuity, not a jump.', 'Compare the three numbers one by one.'],
      uz: ['Nuqta turi', 'Funksiya nuqtada o‘zini qanday tutadi: silliq o‘tadimi yoki uziladimi.', ['Avval tomonlarni solishtiring.', 'Keyin limitni qiymat bilan solishtiring.'], 'Grafikdagi teshik — sakrash emas, bartaraf etiladigan uzilish.', 'Uch sonni navbat bilan solishtiring.'],
    },
    deg: {
      rule: R`3x^2 - 5x + 1 \sim 3x^{2}`, exIn: R`$\sqrt{4x^2 + x}$`, ex: [R`\sqrt{4x^2 + x} \sim 2|x|`, R`p = 1`],
      ru: ['Старшая степень', 'Показатель самого быстрого слагаемого.', ['Найдите слагаемое с наибольшей степенью.', 'Если оно под квадратным корнем, разделите степень на 2.', 'Сравните с остальными слагаемыми.'], 'Порядок записи не важен: старший член может стоять в конце.', 'Просмотрите все слагаемые и учтите корень.'],
      en: ['The highest power', 'The exponent of the fastest term.', ['Find the term with the highest power.', 'If it is under a square root, divide the power by 2.', 'Compare with the other terms.'], 'The order of the terms does not matter: the leading one may stand last.', 'Look through all terms and take the root into account.'],
      uz: ['Eng yuqori daraja', 'Eng tez hadning ko‘rsatkichi.', ['Darajasi eng katta hadni toping.', 'U kvadrat ildiz ostida bo‘lsa, darajani 2 ga bo‘ling.', 'Boshqa hadlar bilan solishtiring.'], 'Yozilish tartibi muhim emas: bosh had oxirida turishi mumkin.', 'Barcha hadlarni ko‘rib chiqing va ildizni hisobga oling.'],
    },
    coef: {
      rule: R`x \to -\infty:\quad \sqrt{x^2} = |x| = -x`, exIn: R`$\sqrt{4x^2 + x},\ x \to -\infty$`, ex: [R`2|x| = -2x`, R`A = -2`],
      ru: ['Коэффициент старшего члена', 'Число перед $x$ в старшей степени.', ['Возьмите коэффициент старшего слагаемого.', 'Под корнем извлеките корень и из него.', 'При $x \\to -\\infty$ замените $|x|$ на $-x$.', 'Если старших слагаемых два, сложите их.'], 'При минус бесконечности корень положителен, а $x$ отрицателен — отсюда минус.', 'Проверьте корень из коэффициента и знак.'],
      en: ['The leading coefficient', 'The number before $x$ in the highest power.', ['Take the coefficient of the leading term.', 'Under a root take the root of it too.', 'For $x \\to -\\infty$ replace $|x|$ with $-x$.', 'If there are two leading terms, add them.'], 'At minus infinity the root is positive while $x$ is negative — hence the minus.', 'Check the root of the coefficient and the sign.'],
      uz: ['Bosh koeffitsiyent', 'Eng yuqori darajadagi $x$ oldidagi son.', ['Bosh had koeffitsiyentini oling.', 'Ildiz ostida bo‘lsa, undan ham ildiz chiqaring.', '$x \\to -\\infty$ da $|x|$ ni $-x$ ga almashtiring.', 'Bosh hadlar ikkita bo‘lsa, qo‘shing.'], 'Minus cheksizlikda ildiz musbat, $x$ esa manfiy — minus shundan.', 'Koeffitsiyent ildizini va ishorani tekshiring.'],
    },
    limInf: {
      rule: R`\frac{A x^{p}}{B x^{q}} = \frac{A}{B}\,x^{p - q}`, exIn: R`$\frac{6x^2}{3x^2}$`, ex: [R`\frac{6}{3} = 2`],
      ru: ['Предел на бесконечности', 'К чему идёт функция вдали от нуля.', ['Степени равны — ответ $A/B$.', 'Знаменатель быстрее — ответ 0.', 'Числитель быстрее — бесконечность со знаком.'], 'При $x \\to -\\infty$ нечётная степень меняет знак.', 'Сравните степени, затем знаки.'],
      en: ['The limit at infinity', 'Where the function goes far from zero.', ['Equal powers — the answer is $A/B$.', 'The denominator is faster — the answer is 0.', 'The numerator is faster — infinity with a sign.'], 'For $x \\to -\\infty$ an odd power changes the sign.', 'Compare the powers, then the signs.'],
      uz: ['Cheksizlikdagi limit', 'Noldan uzoqda funksiya qayerga boradi.', ['Darajalar teng — javob $A/B$.', 'Maxraj tezroq — javob 0.', 'Surat tezroq — ishorali cheksizlik.'], '$x \\to -\\infty$ da toq daraja ishorani o‘zgartiradi.', 'Avval darajalarni, keyin ishoralarni solishtiring.'],
    },
    eqv: {
      rule: [R`\sin u \sim u,\quad 1 - \cos u \sim \tfrac{u^2}{2},\quad e^{u} - 1 \sim u,\quad \ln(1 + u) \sim u`, R`\sin u \sim u,\quad 1 - \cos u \sim \tfrac{u^2}{2},\quad e^{u} - 1 \sim u,\quad \ln(1 + u) \sim u`, R`\sin u \sim u,\quad 1 - \cos u \sim \tfrac{u^2}{2},\quad e^{u} - 1 \sim u,\quad \ln(1 + u) \sim u`], exIn: R`$1 - \cos 3x$`, ex: [R`\frac{(3x)^2}{2} = \frac{9x^2}{2}`],
      ru: ['Эквивалентная степень', 'Простая степень, отношение к которой стремится к единице при $x \\to 0$.', ['Узнайте форму: $\\sin u$, $1 - \\cos u$, $e^u - 1$, $\\ln(1 + u)$.', 'Подставьте своё $u$ целиком.', 'Раскройте степень вместе с коэффициентом.'], 'В $(3x)^2$ в квадрат возводят и тройку.', 'Проверьте коэффициент и степень.'],
      en: ['The equivalent power', 'A simple power such that the ratio to it tends to one as $x \\to 0$.', ['Recognise the shape: $\\sin u$, $1 - \\cos u$, $e^u - 1$, $\\ln(1 + u)$.', 'Substitute your whole $u$.', 'Expand the power together with the coefficient.'], 'In $(3x)^2$ the three is squared too.', 'Check the coefficient and the power.'],
      uz: ['Ekvivalent daraja', '$x \\to 0$ da unga nisbati birga intiladigan oddiy daraja.', ['Shaklni taning: $\\sin u$, $1 - \\cos u$, $e^u - 1$, $\\ln(1 + u)$.', 'O‘z $u$ ingizni butunlay qo‘ying.', 'Darajani koeffitsiyent bilan oching.'], '$(3x)^2$ da uch ham kvadratga oshiriladi.', 'Koeffitsiyent va darajani tekshiring.'],
    },
    eqAll: {
      rule: R`\frac{\alpha}{\beta} \sim \frac{\alpha_1}{\beta_1}`, exIn: R`$\frac{9x^2/2}{3x^2}$`, ex: [R`\frac{9}{2\cdot 3} = \frac32`],
      ru: ['Вся функция одной степенью', 'Дробь, в которой каждый множитель заменён эквивалентным.', ['Перемножьте эквивалентные сверху и снизу.', 'Сократите степени $x$.', 'Запишите, что осталось.'], 'Не потеряйте множители, которые и так были степенями.', 'Проверьте степени: сверху складываются, снизу вычитаются.'],
      en: ['The whole function as one power', 'The fraction in which every factor is replaced with its equivalent.', ['Multiply the equivalents on the top and on the bottom.', 'Cancel the powers of $x$.', 'Write what remains.'], 'Do not lose the factors that were powers already.', 'Check the powers: they add on the top and subtract on the bottom.'],
      uz: ['Butun funksiya bitta daraja bilan', 'Har bir ko‘paytuvchi ekvivalentiga almashtirilgan kasr.', ['Yuqori va pastdagi ekvivalentlarni ko‘paytiring.', '$x$ darajalarini qisqartiring.', 'Qolganini yozing.'], 'Avvaldan daraja bo‘lgan ko‘paytuvchilarni yo‘qotmang.', 'Darajalarni tekshiring: yuqorida qo‘shiladi, pastda ayiriladi.'],
    },
    base1: {
      rule: R`u(x) \to 0 \;\Rightarrow\; 1 + u(x) \to 1`, exIn: R`$1 + \frac{3}{x},\ x \to \infty$`, ex: [R`1 + 0 = 1`],
      ru: ['Предел основания', 'К чему стремится выражение, которое возводят в степень.', ['Найдите предел основания отдельно от показателя.'], 'Равенство единице здесь только в пределе: при каждом $x$ основание чуть отличается от 1.', 'Найдите предел дроби в основании.'],
      en: ['The limit of the base', 'What the expression being raised to a power tends to.', ['Find the limit of the base separately from the exponent.'], 'It equals one only in the limit: for every $x$ the base differs from 1 a little.', 'Find the limit of the fraction in the base.'],
      uz: ['Asos limiti', 'Darajaga oshirilayotgan ifoda nimaga intiladi.', ['Asos limitini darajadan alohida toping.'], 'U faqat limitda birga teng: har bir $x$ da asos 1 dan biroz farq qiladi.', 'Asosdagi kasr limitini toping.'],
    },
    ux: {
      rule: R`u(x) = \text{base} - 1`, ruleT: [R`u(x) = f_{\text{осн}}(x) - 1`, R`u(x) = f_{\text{base}}(x) - 1`, R`u(x) = f_{\text{asos}}(x) - 1`], exIn: R`$\frac{x + 3}{x - 1}$`, ex: [R`\frac{x + 3}{x - 1} - 1 = \frac{4}{x - 1}`],
      ru: ['Добавка к единице', 'Насколько основание отличается от 1.', ['Вычтите из основания единицу.', 'Приведите к общему знаменателю.'], 'Единицу записывают как дробь с тем же знаменателем.', 'Проверьте вычитание единицы.'],
      en: ['The addition to one', 'How much the base differs from 1.', ['Subtract one from the base.', 'Bring to a common denominator.'], 'The one is written as a fraction with the same denominator.', 'Check the subtraction of one.'],
      uz: ['Birga qo‘shimcha', 'Asos 1 dan qancha farq qiladi.', ['Asosdan birni ayiring.', 'Umumiy maxrajga keltiring.'], 'Bir o‘sha maxrajli kasr qilib yoziladi.', 'Birni ayirishni tekshiring.'],
    },
    uv: {
      rule: R`c = \lim u(x)\,v(x)`, exIn: R`$u = \frac{4}{x - 1},\ v = 2x$`, ex: [R`\frac{8x}{x - 1} \to 8`],
      ru: ['Предел произведения $u\\,v$', 'Показатель, который получит число $e$.', ['Умножьте $u(x)$ на показатель $v(x)$.', 'Найдите предел: здесь неопределённость простая.'], 'Знак важен: отрицательное $c$ даёт число меньше единицы.', 'Проверьте знак и старшие коэффициенты.'],
      en: ['The limit of the product $u\\,v$', 'The exponent that the number $e$ will get.', ['Multiply $u(x)$ by the exponent $v(x)$.', 'Find the limit: the indeterminate form is simple here.'], 'The sign matters: a negative $c$ gives a number less than one.', 'Check the sign and the leading coefficients.'],
      uz: ['$u\\,v$ ko‘paytma limiti', '$e$ soni oladigan daraja.', ['$u(x)$ ni $v(x)$ darajaga ko‘paytiring.', 'Limitni toping: bu yerda aniqmaslik oddiy.'], 'Ishora muhim: manfiy $c$ birdan kichik son beradi.', 'Ishorani va bosh koeffitsiyentlarni tekshiring.'],
    },
    ec: {
      rule: R`\lim (1 + u)^{v} = e^{\lim u v}`, exIn: R`$c = 8$`, ex: [R`e^{8} \approx 2980{,}96`],
      ru: ['Предел степени', 'Второй замечательный предел в общем виде.', ['Возведите $e$ в найденную степень $c$.', 'Можно записать точно: e^8.'], '$1^{\\infty}$ редко равно единице.', 'Проверьте показатель $c$.'],
      en: ['The limit of the power', 'The second remarkable limit in the general form.', ['Raise $e$ to the power $c$ that you have found.', 'You may write it exactly: e^8.'], '$1^{\\infty}$ is rarely one.', 'Check the exponent $c$.'],
      uz: ['Daraja limiti', 'Ikkinchi ajoyib limit umumiy ko‘rinishda.', ['$e$ ni topilgan $c$ darajaga oshiring.', 'Aniq yozish mumkin: e^8.'], '$1^{\\infty}$ kamdan-kam birga teng.', '$c$ darajani tekshiring.'],
    },
    dTop: {
      rule: R`\lim \frac{P}{Q} = \lim \frac{P'}{Q'}`, exIn: R`$P(x) = e^{x} - 1 - x$`, ex: [R`P'(x) = e^{x} - 1`],
      ru: ['Производная числителя', 'Только верхняя часть дроби.', ['Продифференцируйте каждое слагаемое.', 'Не забудьте внутреннюю производную.'], 'Это не производная дроби: верх и низ — отдельно.', 'Проверьте производные слагаемых по одному.'],
      en: ['The derivative of the numerator', 'Only the top of the fraction.', ['Differentiate every term.', 'Do not forget the inner derivative.'], 'This is not the derivative of the fraction: the top and the bottom go separately.', 'Check the derivatives of the terms one by one.'],
      uz: ['Surat hosilasi', 'Kasrning faqat yuqori qismi.', ['Har bir hadni differensiallang.', 'Ichki hosilani unutmang.'], 'Bu kasr hosilasi emas: yuqori va past alohida.', 'Hadlar hosilalarini birma-bir tekshiring.'],
    },
    dBot: {
      rule: R`\lim \frac{P}{Q} = \lim \frac{P'}{Q'}`, exIn: R`$Q(x) = x^2$`, ex: [R`Q'(x) = 2x`],
      ru: ['Производная знаменателя', 'Только нижняя часть дроби.', ['Продифференцируйте каждое слагаемое.', 'Не забудьте внутреннюю производную.'], 'Квадрат знаменателя здесь не появляется.', 'Проверьте производные слагаемых по одному.'],
      en: ['The derivative of the denominator', 'Only the bottom of the fraction.', ['Differentiate every term.', 'Do not forget the inner derivative.'], 'No squared denominator appears here.', 'Check the derivatives of the terms one by one.'],
      uz: ['Maxraj hosilasi', 'Kasrning faqat pastki qismi.', ['Har bir hadni differensiallang.', 'Ichki hosilani unutmang.'], 'Bu yerda maxraj kvadrati paydo bo‘lmaydi.', 'Hadlar hosilalarini birma-bir tekshiring.'],
    },
    polyLim: {
      rule: R`L = f(a)`, exIn: R`$f(x) = 3x - 1,\ a = 2$`, ex: [R`L = 3\cdot 2 - 1 = 5`],
      ru: ['Предел $L$', 'Многочлен непрерывен, поэтому предел равен значению.', ['Подставьте $a$ в функцию.'], 'Доказать это — и есть задача шагов ниже.', 'Проверьте подстановку.'],
      en: ['The limit $L$', 'A polynomial is continuous, so the limit equals the value.', ['Put $a$ into the function.'], 'Proving this is the goal of the steps below.', 'Check the substitution.'],
      uz: ['$L$ limit', 'Ko‘phad uzluksiz, shuning uchun limit qiymatga teng.', ['$a$ ni funksiyaga qo‘ying.'], 'Buni isbotlash — quyidagi qadamlar vazifasi.', 'Qo‘yishni tekshiring.'],
    },
    gfac: {
      rule: R`f(x) - L = (x - a)\,g(x)`, exIn: R`$x^2 - 4,\ a = 2$`, ex: [R`(x - 2)(x + 2)`, R`g(x) = x + 2`],
      ru: ['Множитель $g(x)$', 'Показывает, во сколько раз расстояние по вертикали больше расстояния по горизонтали.', ['Вычтите $L$ из функции.', 'Разделите на $x - a$.'], 'Для прямой это просто её наклон.', 'Проверьте: $(x - a)\\,g(x) + L$ должно дать $f(x)$.'],
      en: ['The factor $g(x)$', 'It shows how many times the vertical distance is larger than the horizontal one.', ['Subtract $L$ from the function.', 'Divide by $x - a$.'], 'For a line it is simply its slope.', 'Check: $(x - a)\\,g(x) + L$ must give $f(x)$.'],
      uz: ['$g(x)$ ko‘paytuvchi', 'Vertikal masofa gorizontaldan necha marta kattaligini ko‘rsatadi.', ['Funksiyadan $L$ ni ayiring.', '$x - a$ ga bo‘ling.'], 'To‘g‘ri chiziq uchun bu uning qiyaligi.', 'Tekshiring: $(x - a)\\,g(x) + L$ $f(x)$ ni berishi kerak.'],
    },
    Mlin: {
      rule: R`M = |g|`, exIn: R`$g = -3$`, ex: [R`M = 3`],
      ru: ['Граница $M$', 'У прямой множитель $g$ постоянный, поэтому граница — его модуль.', ['Возьмите модуль наклона.'], 'Граница всегда положительна.', 'Модуль наклона прямой.'],
      en: ['The bound $M$', 'For a line the factor $g$ is constant, so the bound is its absolute value.', ['Take the absolute value of the slope.'], 'The bound is always positive.', 'The absolute value of the slope of the line.'],
      uz: ['$M$ chegara', 'To‘g‘ri chiziqda $g$ o‘zgarmas, shuning uchun chegara — uning moduli.', ['Qiyalik modulini oling.'], 'Chegara doim musbat.', 'To‘g‘ri chiziq qiyaligining moduli.'],
    },
    Mq: {
      rule: R`M = \max_{|x - a| \le 1} |g(x)|`, exIn: R`$g(x) = x + 2,\ a = 2$`, ex: [R`1 \le x \le 3`, R`M = 3 + 2 = 5`],
      ru: ['Граница $M$', 'Наибольшее значение $|g(x)|$, если отойти от точки не дальше чем на 1.', ['Посчитайте $|g|$ в точках $a - 1$ и $a + 1$.', 'Возьмите большее.'], 'Единица — договорённость: можно было взять и другое расстояние, тогда $M$ вышла бы другой.', 'Проверьте оба конца отрезка.'],
      en: ['The bound $M$', 'The largest value of $|g(x)|$ if we stay within 1 of the point.', ['Compute $|g|$ at $a - 1$ and $a + 1$.', 'Take the larger one.'], 'One is an agreement: another distance would do too, and then $M$ would be different.', 'Check both ends of the interval.'],
      uz: ['$M$ chegara', 'Nuqtadan 1 dan uzoqlashmaganda $|g(x)|$ ning eng katta qiymati.', ['$a - 1$ va $a + 1$ nuqtalarda $|g|$ ni hisoblang.', 'Kattasini oling.'], 'Bir — kelishuv: boshqa masofa ham bo‘lardi, unda $M$ boshqacha chiqardi.', 'Oraliqning ikkala uchini tekshiring.'],
    },
    delta: {
      rule: R`\delta = \min\left\{1,\ \frac{\varepsilon}{M}\right\}`, exIn: R`$\varepsilon = 0{,}5,\ M = 5$`, ex: [R`\delta = \frac{0{,}5}{5} = 0{,}1`],
      ru: ['Дельта', 'Ширина окна вокруг точки, внутри которого функция не выходит из полосы $L \\pm \\varepsilon$.', ['Разделите $\\varepsilon$ на $M$.', 'Если получилось больше 1, возьмите 1.', 'Можно ввести число или выражение: eps/M.'], 'Правильных ответов много: подходит любая положительная $\\delta$, которая не больше наибольшей.', 'Окно должно быть не шире $\\varepsilon/M$.'],
      en: ['Delta', 'The width of the window around the point inside which the function does not leave the band $L \\pm \\varepsilon$.', ['Divide $\\varepsilon$ by $M$.', 'If it is greater than 1, take 1.', 'You may enter a number or an expression: eps/M.'], 'There are many right answers: any positive $\\delta$ not greater than the largest one works.', 'The window must not be wider than $\\varepsilon/M$.'],
      uz: ['Delta', 'Funksiya $L \\pm \\varepsilon$ yo‘lagidan chiqmaydigan nuqta atrofidagi oyna kengligi.', ['$\\varepsilon$ ni $M$ ga bo‘ling.', '1 dan katta chiqsa, 1 ni oling.', 'Son yoki ifoda kiritish mumkin: eps/M.'], 'To‘g‘ri javoblar ko‘p: eng kattasidan oshmaydigan har qanday musbat $\\delta$ yaraydi.', 'Oyna $\\varepsilon/M$ dan keng bo‘lmasligi kerak.'],
    },
    dside: {
      rule: R`f(x_{1,2}) = L \pm \varepsilon`, exIn: R`$x^2 = 4 + 0{,}5,\ a = 2$`, ex: [R`x_2 = \sqrt{4{,}5} \approx 2{,}1213`, R`x_2 - a \approx 0{,}1213`],
      ru: ['Расстояние до края полосы', 'Как далеко от $a$ с этой стороны график доходит до края полосы.', ['Решите $f(x) = L + \\varepsilon$ и $f(x) = L - \\varepsilon$.', 'Возьмите ближайший к $a$ корень с нужной стороны.', 'Найдите расстояние до $a$.'], 'Растёт функция или падает — от этого зависит, какой край встретится с какой стороны.', 'Проверьте, что корень лежит с нужной стороны от $a$.'],
      en: ['The distance to the edge of the band', 'How far from $a$ on this side the graph reaches the edge of the band.', ['Solve $f(x) = L + \\varepsilon$ and $f(x) = L - \\varepsilon$.', 'Take the root nearest to $a$ on the proper side.', 'Find its distance to $a$.'], 'Whether the function grows or falls decides which edge is met on which side.', 'Check that the root lies on the proper side of $a$.'],
      uz: ['Yo‘lak chetigacha masofa', 'Shu tomonda grafik $a$ dan qancha uzoqda yo‘lak chetiga yetadi.', ['$f(x) = L + \\varepsilon$ va $f(x) = L - \\varepsilon$ ni yeching.', 'Kerakli tomonda $a$ ga eng yaqin ildizni oling.', '$a$ gacha masofani toping.'], 'Funksiya o‘sadimi yoki kamayadimi — qaysi chet qaysi tomonda uchrashi shunga bog‘liq.', 'Ildiz $a$ ning kerakli tomonida ekanini tekshiring.'],
    },
    dmax: {
      rule: R`\delta_{\max} = \min\{\delta_1,\ \delta_2\}`, exIn: R`$\delta_1 = 0{,}129,\ \delta_2 = 0{,}121$`, ex: [R`\delta_{\max} = 0{,}121`],
      ru: ['Наибольшая дельта', 'Самое широкое окно, которое ещё годится.', ['Сравните два расстояния.', 'Возьмите меньшее.'], 'Окно симметрично, поэтому его держит ближняя сторона.', 'Нужно меньшее из двух расстояний.'],
      en: ['The largest delta', 'The widest window that still works.', ['Compare the two distances.', 'Take the smaller one.'], 'The window is symmetric, so the nearer side limits it.', 'The smaller of the two distances is needed.'],
      uz: ['Eng katta delta', 'Hali yaraydigan eng keng oyna.', ['Ikki masofani solishtiring.', 'Kichigini oling.'], 'Oyna simmetrik, shuning uchun uni yaqin tomon cheklaydi.', 'Ikki masofadan kichigi kerak.'],
    },
    term: {
      rule: R`a_n`, exIn: R`$a_n = \frac{n}{n + 1},\ n = 3$`, ex: [R`a_3 = \frac34`],
      ru: ['Член последовательности', 'Число, стоящее на месте с этим номером.', ['Подставьте номер вместо каждого $n$.', 'Посчитайте.'], '$(-1)^n$ при нечётном $n$ — минус единица.', 'Проверьте номер и знак.'],
      en: ['A term of the sequence', 'The number at this place.', ['Put the number in place of every $n$.', 'Compute.'], '$(-1)^n$ is minus one for an odd $n$.', 'Check the number and the sign.'],
      uz: ['Ketma-ketlik hadi', 'Shu raqamli o‘rinda turgan son.', ['Har bir $n$ o‘rniga raqamni qo‘ying.', 'Hisoblang.'], 'Toq $n$ da $(-1)^n$ — minus bir.', 'Raqam va ishorani tekshiring.'],
    },
    subl: {
      rule: R`(-1)^{2k} = 1,\qquad (-1)^{2k + 1} = -1`, exIn: R`$a_n = (-1)^n\frac{n}{n + 1}$`, ex: [R`a_{2k} \to 1`, R`a_{2k + 1} \to -1`],
      ru: ['Предел подпоследовательности', 'Предел только чётных или только нечётных членов.', ['Замените $(-1)^n$ на 1 или −1.', 'Найдите обычный предел.'], 'Если две подпоследовательности идут к разным числам, общего предела нет.', 'Проверьте знак для чётных и нечётных номеров.'],
      en: ['The limit of a subsequence', 'The limit of the even terms only or of the odd terms only.', ['Replace $(-1)^n$ with 1 or −1.', 'Find the ordinary limit.'], 'If two subsequences go to different numbers, there is no common limit.', 'Check the sign for even and odd numbers.'],
      uz: ['Qism ketma-ketlik limiti', 'Faqat juft yoki faqat toq hadlar limiti.', ['$(-1)^n$ ni 1 yoki −1 ga almashtiring.', 'Oddiy limitni toping.'], 'Ikki qism ketma-ketlik har xil sonlarga borsa, umumiy limit yo‘q.', 'Juft va toq raqamlar uchun ishorani tekshiring.'],
    },
    limSeq: {
      rule: R`\lim_{n \to \infty} a_n = L`, exIn: R`$a_n = \frac{2n + 1}{n}$`, ex: [R`a_n = 2 + \frac1n \to 2`],
      ru: ['Предел последовательности', 'Число, рядом с которым в конце концов остаются все члены.', ['Разделите верх и низ на старшую степень $n$.', 'Отбросьте то, что стремится к нулю.', 'Если есть две разные подпоследовательности, напишите «нет».'], 'Предел не обязан быть членом последовательности.', 'Сравните с последним посчитанным членом: он ближе всех к пределу.'],
      en: ['The limit of the sequence', 'The number near which all terms stay in the end.', ['Divide the top and the bottom by the highest power of $n$.', 'Drop what tends to zero.', 'If there are two different subsequences, write “none”.'], 'The limit need not be a term of the sequence.', 'Compare with the last computed term: it is the closest to the limit.'],
      uz: ['Ketma-ketlik limiti', 'Oxir-oqibat barcha hadlar yonida qoladigan son.', ['Yuqori va pastni $n$ ning eng yuqori darajasiga bo‘ling.', 'Nolga intiladiganini tashlang.', 'Ikki xil qism ketma-ketlik bo‘lsa, «yo‘q» deb yozing.'], 'Limit ketma-ketlik hadi bo‘lishi shart emas.', 'Oxirgi hisoblangan had bilan solishtiring: u limitga eng yaqin.'],
    },
    dist: {
      rule: R`|a_n - L|`, exIn: R`$a_{100} = 1{,}98,\ L = 2$`, ex: [R`|1{,}98 - 2| = 0{,}02`],
      ru: ['Расстояние до предела', 'Насколько далёкий член отличается от предела.', ['Вычтите предел.', 'Возьмите модуль.'], 'Расстояние не бывает отрицательным.', 'Модуль разности члена и предела.'],
      en: ['The distance to the limit', 'How much a distant term differs from the limit.', ['Subtract the limit.', 'Take the absolute value.'], 'A distance is never negative.', 'The absolute value of the term minus the limit.'],
      uz: ['Limitgacha masofa', 'Uzoqdagi had limitdan qancha farq qiladi.', ['Limitni ayiring.', 'Modul oling.'], 'Masofa manfiy bo‘lmaydi.', 'Had va limit ayirmasining moduli.'],
    },
    Nmin: {
      rule: R`n \ge N \;\Rightarrow\; |a_n - L| < \varepsilon`, exIn: R`$|a_n - L| = \frac1n,\ \varepsilon = 0{,}01$`, ex: [R`\frac1n < 0{,}01 \iff n > 100`, R`N = 101`],
      ru: ['Номер $N$', 'Наименьший номер, начиная с которого все члены ближе $\\varepsilon$ к пределу.', ['Запишите $|a_n - L|$ и упростите.', 'Решите неравенство относительно $n$.', 'Возьмите наименьшее целое, для которого оно верно.'], 'Неравенство строгое: равенство ещё не годится.', 'Подставьте $N$ и $N - 1$: первый подходит, второй — нет.'],
      en: ['The number $N$', 'The smallest number from which all terms are closer than $\\varepsilon$ to the limit.', ['Write $|a_n - L|$ and simplify.', 'Solve the inequality for $n$.', 'Take the smallest integer for which it holds.'], 'The inequality is strict: equality does not count.', 'Substitute $N$ and $N - 1$: the first works, the second does not.'],
      uz: ['$N$ raqami', 'Barcha hadlar limitga $\\varepsilon$ dan yaqin bo‘ladigan eng kichik raqam.', ['$|a_n - L|$ ni yozib, soddalashtiring.', 'Tengsizlikni $n$ ga nisbatan yeching.', 'U bajariladigan eng kichik butun sonni oling.'], 'Tengsizlik qat’iy: tenglik hali yaramaydi.', '$N$ va $N - 1$ ni qo‘ying: birinchisi yaraydi, ikkinchisi yo‘q.'],
    },
    fa: {
      rule: R`f(a)`, exIn: R`$f(x) = x^2,\ a = 3$`, ex: [R`f(3) = 9`],
      ru: ['Значение в точке', 'Отсюда начинается прирост.', ['Подставьте $a$ в функцию.'], 'Квадрат отрицательного числа положителен.', 'Проверьте подстановку.'],
      en: ['The value at the point', 'The increment starts here.', ['Put $a$ into the function.'], 'The square of a negative number is positive.', 'Check the substitution.'],
      uz: ['Nuqtadagi qiymat', 'Orttirma shu yerdan boshlanadi.', ['$a$ ni funksiyaga qo‘ying.'], 'Manfiy son kvadrati musbat.', 'Qo‘yishni tekshiring.'],
    },
    fah: {
      rule: R`f(a + h)`, exIn: R`$f(x) = x^2,\ a = 3$`, ex: [R`(3 + h)^2 = 9 + 6h + h^2`],
      ru: ['Значение рядом, с буквой $h$', 'Функция в точке, сдвинутой на $h$.', ['Поставьте $(a + h)$ в скобках вместо каждого $x$.', 'Раскройте скобки.'], 'Квадрат суммы содержит удвоенное произведение.', 'Проверьте: при $h = 0$ должно получиться $f(a)$.'],
      en: ['The value nearby, with the letter $h$', 'The function at a point shifted by $h$.', ['Put $(a + h)$ in parentheses in place of every $x$.', 'Expand.'], 'The square of a sum contains twice the product.', 'Check: for $h = 0$ it must give $f(a)$.'],
      uz: ['Yonidagi qiymat, $h$ harfi bilan', '$h$ ga siljigan nuqtadagi funksiya.', ['Har bir $x$ o‘rniga qavsda $(a + h)$ ni qo‘ying.', 'Qavslarni oching.'], 'Yig‘indi kvadratida ikkilangan ko‘paytma bor.', 'Tekshiring: $h = 0$ da $f(a)$ chiqishi kerak.'],
    },
    dquo: {
      rule: R`\frac{f(a + h) - f(a)}{h}`, exIn: R`$f(x) = x^2,\ a = 3$`, ex: [R`\frac{6h + h^2}{h} = 6 + h`],
      ru: ['Разностное отношение', 'Наклон секущей через точки $a$ и $a + h$. Буква $h$ в знаменателе должна сократиться.', ['Вычтите $f(a)$.', 'Вынесите $h$ и сократите.', 'Для корня умножьте на сопряжённое.'], 'Сокращать $h$ можно: пока это не ноль.', 'Проверьте: при $h = 0$ запись должна иметь смысл.'],
      en: ['The difference quotient', 'The slope of the secant through $a$ and $a + h$. The letter $h$ in the denominator must cancel.', ['Subtract $f(a)$.', 'Take $h$ out and cancel.', 'For a root multiply by the conjugate.'], 'You may cancel $h$: so far it is not zero.', 'Check: for $h = 0$ the expression must make sense.'],
      uz: ['Ayirmali nisbat', '$a$ va $a + h$ nuqtalar orqali o‘tgan kesuvchi qiyaligi. Maxrajdagi $h$ qisqarishi kerak.', ['$f(a)$ ni ayiring.', '$h$ ni chiqarib qisqartiring.', 'Ildiz uchun qo‘shmasiga ko‘paytiring.'], '$h$ ni qisqartirish mumkin: hozircha u nol emas.', 'Tekshiring: $h = 0$ da yozuv ma’noga ega bo‘lishi kerak.'],
    },
    dqn: {
      rule: R`D(h) = \frac{f(a + h) - f(a)}{h}`, exIn: R`$D(h) = 6 + h,\ h = -0{,}01$`, ex: [R`6 + (-0{,}01) = 5{,}99`],
      ru: ['Наклон секущей', 'Число для конкретного сдвига $h$.', ['Подставьте $h$ в упрощённое отношение.', 'Сдвиг берите со знаком.'], 'При отрицательном $h$ делить нужно тоже на отрицательное число.', 'Проверьте знак $h$.'],
      en: ['The slope of the secant', 'The number for a particular shift $h$.', ['Put $h$ into the simplified quotient.', 'Take the shift with its sign.'], 'For a negative $h$ the division is by a negative number too.', 'Check the sign of $h$.'],
      uz: ['Kesuvchi qiyaligi', 'Aniq $h$ siljish uchun son.', ['$h$ ni soddalashgan nisbatga qo‘ying.', 'Siljishni ishorasi bilan oling.'], 'Manfiy $h$ da bo‘lish ham manfiy songa bo‘ladi.', '$h$ ishorasini tekshiring.'],
    },
    deriv: {
      rule: R`f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}`, exIn: R`$6 + h$`, ex: [R`f'(3) = 6`],
      ru: ['Производная', 'Предел наклонов секущих — наклон касательной.', ['Подставьте $h = 0$ в упрощённое отношение.'], 'Подставлять ноль можно только после сокращения.', 'Сравните с секущими при малых $h$: они уже близко.'],
      en: ['The derivative', 'The limit of the slopes of the secants is the slope of the tangent.', ['Put $h = 0$ into the simplified quotient.'], 'Zero may be substituted only after cancelling.', 'Compare with the secants for small $h$: they are already close.'],
      uz: ['Hosila', 'Kesuvchilar qiyaliklarining limiti — urinma qiyaligi.', ['Soddalashgan nisbatga $h = 0$ ni qo‘ying.'], 'Nolni faqat qisqartirgandan keyin qo‘yish mumkin.', 'Kichik $h$ dagi kesuvchilar bilan solishtiring: ular allaqachon yaqin.'],
    },
    tanb: {
      rule: R`b = f(a) - f'(a)\,a`, exIn: R`$f(3) = 9,\ f'(3) = 6$`, ex: [R`b = 9 - 6\cdot 3 = -9`],
      ru: ['Свободный член касательной', 'Где касательная $y = f\'(a)\\,x + b$ пересекает ось $y$.', ['Умножьте производную на $a$.', 'Вычтите из $f(a)$.'], 'Касательная проходит через точку графика — отсюда формула.', 'Проверьте: в точке $a$ прямая даёт $f(a)$.'],
      en: ['The intercept of the tangent', 'Where the tangent $y = f\'(a)\\,x + b$ crosses the $y$ axis.', ['Multiply the derivative by $a$.', 'Subtract from $f(a)$.'], 'The tangent passes through the point of the graph — hence the formula.', 'Check: at $a$ the line gives $f(a)$.'],
      uz: ['Urinmaning ozod hadi', '$y = f\'(a)\\,x + b$ urinma $y$ o‘qini qayerda kesadi.', ['Hosilani $a$ ga ko‘paytiring.', '$f(a)$ dan ayiring.'], 'Urinma grafik nuqtasidan o‘tadi — formula shundan.', 'Tekshiring: $a$ nuqtada to‘g‘ri chiziq $f(a)$ ni beradi.'],
    },
    along: {
      rule: R`g(t) = f\bigl(x(t),\ y(t)\bigr)`, exIn: R`$f = \frac{xy}{x^2 + y^2},\ x = t,\ y = 2t$`, ex: [R`\frac{2t^2}{t^2 + 4t^2} = \frac25`],
      ru: ['Функция вдоль пути', 'Функция одной переменной: какие значения мы увидим, идя по этому пути.', ['Подставьте $x(t)$ и $y(t)$ в формулу.', 'Возведите в степени.', 'Сократите общую степень $t$.'], '$(2t)^2 = 4t^2$: в квадрат возводят и коэффициент.', 'Проверьте степени и сокращение.'],
      en: ['The function along the path', 'A function of one variable: the values we see when walking along this path.', ['Put $x(t)$ and $y(t)$ into the formula.', 'Raise to the powers.', 'Cancel the common power of $t$.'], '$(2t)^2 = 4t^2$: the coefficient is squared too.', 'Check the powers and the cancelling.'],
      uz: ['Yo‘l bo‘ylab funksiya', 'Bitta o‘zgaruvchili funksiya: shu yo‘ldan yurib ko‘radigan qiymatlar.', ['$x(t)$ va $y(t)$ ni formulaga qo‘ying.', 'Darajalarga oshiring.', '$t$ ning umumiy darajasini qisqartiring.'], '$(2t)^2 = 4t^2$: koeffitsiyent ham kvadratga oshiriladi.', 'Darajalar va qisqartirishni tekshiring.'],
    },
    limPath: {
      rule: R`\lim_{t \to 0} g(t)`, exIn: R`$g(t) = \frac{t}{1 + t^2}$`, ex: [R`\frac{0}{1} = 0`],
      ru: ['Предел вдоль пути', 'К чему подходит функция, если идти к точке этой дорогой.', ['Подставьте $t = 0$ в упрощённую функцию.'], 'Постоянная функция равна своему пределу.', 'Проверьте, что степени $t$ сокращены.'],
      en: ['The limit along the path', 'What the function comes to if we go to the point along this road.', ['Put $t = 0$ into the simplified function.'], 'A constant function equals its limit.', 'Check that the powers of $t$ are cancelled.'],
      uz: ['Yo‘l bo‘ylab limit', 'Nuqtaga shu yo‘ldan borsak, funksiya nimaga yaqinlashadi.', ['Soddalashgan funksiyaga $t = 0$ ni qo‘ying.'], 'O‘zgarmas funksiya o‘z limitiga teng.', '$t$ darajalari qisqarganini tekshiring.'],
    },
    limTwo: {
      rule: R`\lim_{\substack{x \to 0\\ y \to 0}} f(x;\ y)`, exIn: ['на двух путях 0 и 0,5', 'along two paths 0 and 0.5', 'ikki yo‘lda 0 va 0,5'], ex: [R`0 \ne 0{,}5`],
      ru: ['Предел в точке плоскости', 'Одно число для всех дорог, ведущих в точку.', ['Сравните пределы на путях.', 'Разные — напишите «нет».', 'Одинаковые — запишите общее число.'], 'Одинаковый ответ на нескольких путях ещё не доказывает, что предел есть. В задачах тренажёра это проверено отдельно.', 'Сравните ответы на всех путях.'],
      en: ['The limit at a point of the plane', 'One number for all roads leading to the point.', ['Compare the limits along the paths.', 'Different — write “none”.', 'Equal — write the common number.'], 'The same answer along several paths does not prove yet that the limit exists. In the problems here it is checked separately.', 'Compare the answers along all paths.'],
      uz: ['Tekislik nuqtasidagi limit', 'Nuqtaga olib boradigan barcha yo‘llar uchun bitta son.', ['Yo‘llardagi limitlarni solishtiring.', 'Har xil — «yo‘q» deb yozing.', 'Bir xil — umumiy sonni yozing.'], 'Bir necha yo‘ldagi bir xil javob limit borligini hali isbotlamaydi. Mashq masalalarida bu alohida tekshirilgan.', 'Barcha yo‘llardagi javoblarni solishtiring.'],
    },
    range: {
      rule: R`-1 \le \sin u \le 1`, exIn: R`$2 + \cos u$`, ex: [R`2 - 1 = 1,\quad 2 + 1 = 3`],
      ru: ['Граница множителя', 'Наименьшее или наибольшее значение, которое принимает колеблющийся множитель.', ['Вспомните границы синуса или косинуса.', 'Учтите квадрат, множитель и прибавленное число.'], 'У квадрата нижняя граница 0, а не −1.', 'Проверьте, что граница действительно достигается.'],
      en: ['The bound of the factor', 'The smallest or the largest value of the oscillating factor.', ['Recall the bounds of the sine or the cosine.', 'Take the square, the factor and the added number into account.'], 'The lower bound of a square is 0, not −1.', 'Check that the bound is really reached.'],
      uz: ['Ko‘paytuvchi chegarasi', 'Tebranuvchi ko‘paytuvchining eng kichik yoki eng katta qiymati.', ['Sinus yoki kosinus chegaralarini eslang.', 'Kvadrat, ko‘paytuvchi va qo‘shilgan sonni hisobga oling.'], 'Kvadratning quyi chegarasi −1 emas, 0.', 'Chegaraga haqiqatan yetilishini tekshiring.'],
    },
    bound: {
      rule: R`\ell(x) \le f(x) \le u(x)`, exIn: R`$x^2\sin\frac1x$`, ex: [R`-x^2 \le x^2\sin\frac1x \le x^2`],
      ru: ['Функция-граница', 'Простая функция, выше или ниже которой $f$ не бывает.', ['Умножьте границу множителя на второй множитель.', 'Если он бывает отрицательным, возьмите его модуль: abs(x).'], 'Без модуля границы поменяются местами слева от нуля.', 'Проверьте знак второго множителя с обеих сторон точки.'],
      en: ['The bounding function', 'A simple function that $f$ never goes above or below.', ['Multiply the bound of the factor by the other factor.', 'If it may be negative, take its absolute value: abs(x).'], 'Without the absolute value the bounds swap to the left of zero.', 'Check the sign of the other factor on both sides of the point.'],
      uz: ['Chegara funksiya', '$f$ undan yuqori yoki past bo‘lmaydigan oddiy funksiya.', ['Ko‘paytuvchi chegarasini ikkinchi ko‘paytuvchiga ko‘paytiring.', 'U manfiy bo‘lishi mumkin bo‘lsa, modulini oling: abs(x).'], 'Modulsiz chegaralar noldan chapda o‘rin almashadi.', 'Ikkinchi ko‘paytuvchi ishorasini nuqtaning ikki tomonida tekshiring.'],
    },
    limB: {
      rule: R`\lim \ell(x),\qquad \lim u(x)`, exIn: R`$u(x) = x^2,\ x \to 0$`, ex: [R`0`],
      ru: ['Предел границы', 'К чему идёт граница: она простая, и предел находится подстановкой.', ['Подставьте точку в функцию-границу.'], 'Чтобы теорема сработала, обе границы должны идти к одному числу.', 'Проверьте подстановку.'],
      en: ['The limit of the bound', 'Where the bound goes: it is simple, and the limit is found by substitution.', ['Put the point into the bounding function.'], 'For the theorem to work both bounds must go to the same number.', 'Check the substitution.'],
      uz: ['Chegara limiti', 'Chegara qayerga boradi: u oddiy, limit qo‘yish bilan topiladi.', ['Nuqtani chegara funksiyaga qo‘ying.'], 'Teorema ishlashi uchun ikkala chegara bitta songa borishi kerak.', 'Qo‘yishni tekshiring.'],
    },
  };
  F.ux.rule = F.ux.ruleT;

  const FHELP = { ru: {}, en: {}, uz: {} };
  const NUDGE = { ru: {}, en: {}, uz: {} };
  const dotEn = (lg, s) => (lg === 'en' ? String(s).replace(/\{,\}/g, '.').replace(/;\\ /g, ',\\ ') : s);
  const pick = (v, i) => (Array.isArray(v) ? v[i] : v);
  Object.keys(F).forEach((k) => LG.forEach((lg, i) => {
    const q = F[k];
    const [t, what, how, err, nudge] = q[lg];
    FHELP[lg][k] = { t, what, rule: dotEn(lg, pick(q.rule, i)), how, exIn: dotEn(lg, pick(q.exIn, i)), ex: q.ex.map((x) => dotEn(lg, x)), err };
    NUDGE[lg][k] = nudge;
  }));
  MC.limitTexts = MC.limitTexts || {};
  Object.assign(MC.limitTexts, { FHELP, NUDGE });
})(typeof window !== 'undefined' ? window : globalThis);
